import {
  ALL_POWERUPS,
  ActiveEffect,
  EMPTY_INVENTORY,
  GameEvent,
  POWERUP_META,
  PowerupInventory,
  PowerupType,
  RocketSkin,
  Room,
  RoomLevel,
  RoomStatus,
  TOTAL_STARS,
  Team,
  TrailColor,
} from '../types/astro';
import { IS_SUPABASE_CONFIGURED, supabase } from './supabaseClient';

export const SINGLE_ROOM_CODE = 'MATES1';

const DEMO_STORE_KEY = 'orbix_demo_store_v2';
const BROADCAST_CHANNEL = 'orbix_realtime_v2';

interface DemoStore {
  rooms: Record<string, Room>;
  teams: Record<string, Team[]>;
  events: Record<string, GameEvent[]>;
  firstSolvers: Record<string, Record<number, string>>;
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
}

function sessionTeamKey(roomCode: string): string {
  return `orbix_team_${normalizeRoomCode(roomCode)}`;
}

export function getMyTeamId(roomCode: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(sessionTeamKey(roomCode));
  } catch {
    return null;
  }
}

export function setMyTeamId(roomCode: string, teamId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(sessionTeamKey(roomCode), teamId);
  } catch {
    /* ignore */
  }
}

export function clearMyTeamId(roomCode: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(sessionTeamKey(roomCode));
  } catch {
    /* ignore */
  }
}

/* ============================================================================
 *  DEMO LOCAL STORE (localStorage + BroadcastChannel cross-tab sync)
 * ============================================================================ */

function readDemoStore(): DemoStore {
  if (typeof window === 'undefined') {
    return { rooms: {}, teams: {}, events: {}, firstSolvers: {} };
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORE_KEY);
    if (!raw) return { rooms: {}, teams: {}, events: {}, firstSolvers: {} };
    const parsed = JSON.parse(raw) as Partial<DemoStore>;
    return {
      rooms: parsed.rooms ?? {},
      teams: parsed.teams ?? {},
      events: parsed.events ?? {},
      firstSolvers: parsed.firstSolvers ?? {},
    };
  } catch {
    return { rooms: {}, teams: {}, events: {}, firstSolvers: {} };
  }
}

let demoChannel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!demoChannel) {
    demoChannel = new BroadcastChannel(BROADCAST_CHANNEL);
  }
  return demoChannel;
}

const localListeners = new Set<(roomCode: string) => void>();

function writeDemoStore(store: DemoStore, notifyRoomCode: string): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
    } catch {
      /* ignore */
    }
  }
  const code = normalizeRoomCode(notifyRoomCode);
  localListeners.forEach((cb) => cb(code));
  try {
    getChannel()?.postMessage({ roomCode: code, ts: Date.now() });
  } catch {
    /* ignore */
  }
}

function broadcastPing(roomCode: string): void {
  if (!IS_SUPABASE_CONFIGURED || !supabase) return;
  const code = normalizeRoomCode(roomCode);
  try {
    supabase.channel(`orbix-live:${code}`).send({
      type: 'broadcast',
      event: 'sync',
      payload: { roomCode: code, ts: Date.now() },
    });
  } catch {
    /* ignore */
  }
}

function randomPowerup(): PowerupType {
  return ALL_POWERUPS[Math.floor(Math.random() * ALL_POWERUPS.length)];
}

function normalizeTeam(raw: Team): Team {
  return {
    ...raw,
    powerups: { ...EMPTY_INVENTORY, ...(raw.powerups ?? {}) },
    active_effect: raw.active_effect ?? null,
    shield_active: Boolean(raw.shield_active),
    errors_count: Number(raw.errors_count ?? 0),
    total_answer_ms: Number(raw.total_answer_ms ?? 0),
    answered_count: Number(raw.answered_count ?? 0),
  };
}

function sortTeams(list: Team[]): Team[] {
  return [...list].sort((a, b) => {
    if (b.current_node !== a.current_node) return b.current_node - a.current_node;
    if (b.score !== a.score) return b.score - a.score;
    return a.name.localeCompare(b.name);
  });
}

/* ============================================================================
 *  ROOMS
 * ============================================================================ */

export async function ensureRoom(rawCode: string = SINGLE_ROOM_CODE, activeLevel: RoomLevel = 'mix'): Promise<Room> {
  const code = normalizeRoomCode(rawCode) || SINGLE_ROOM_CODE;

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data: existing } = await supabase.from('rooms').select('*').eq('code', code).maybeSingle();
    if (existing) return existing as Room;
    const { data, error } = await supabase
      .from('rooms')
      .insert({ code, status: 'active', active_level: activeLevel })
      .select()
      .single();
    if (error) throw error;
    return data as Room;
  }

  const store = readDemoStore();
  if (!store.rooms[code]) {
    store.rooms[code] = {
      code,
      status: 'active',
      active_level: activeLevel,
      created_at: new Date().toISOString(),
    };
    store.teams[code] = store.teams[code] ?? [];
    store.events[code] = store.events[code] ?? [];
    store.firstSolvers[code] = store.firstSolvers[code] ?? {};
    writeDemoStore(store, code);
  }
  return store.rooms[code];
}

export async function listRooms(): Promise<Room[]> {
  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data } = await supabase.from('rooms').select('*').order('created_at', { ascending: false });
    return (data as Room[]) ?? [];
  }
  const store = readDemoStore();
  return Object.values(store.rooms).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function updateRoom(
  rawCode: string,
  patch: Partial<Pick<Room, 'status' | 'active_level'>>
): Promise<Room> {
  const code = normalizeRoomCode(rawCode);
  const room = await ensureRoom(code);

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data, error } = await supabase
      .from('rooms')
      .update(patch)
      .eq('code', code)
      .select()
      .single();
    if (error) throw error;
    if (patch.status === 'paused') {
      await logEvent(code, 'room_paused', { message: 'La profesora ha PAUSADO la expedición.' });
    } else if (patch.status === 'active' && room.status === 'paused') {
      await logEvent(code, 'room_resumed', { message: 'Expedición REANUDADA. ¡Adelante!' });
    } else if (patch.active_level) {
      await logEvent(code, 'level_changed', {
        message: `Nivel de sala cambiado a ${patch.active_level === 'mix' ? 'Mezcla 1.º–4.º' : `${patch.active_level}.º ESO`}.`,
      });
    }
    broadcastPing(code);
    return data as Room;
  }

  const store = readDemoStore();
  const next: Room = { ...store.rooms[code], ...patch };
  store.rooms[code] = next;
  if (patch.status === 'paused') {
    pushDemoEvent(store, code, 'room_paused', { message: 'La profesora ha PAUSADO la expedición.' });
  } else if (patch.status === 'active' && room.status === 'paused') {
    pushDemoEvent(store, code, 'room_resumed', { message: 'Expedición REANUDADA. ¡Adelante!' });
  } else if (patch.active_level) {
    pushDemoEvent(store, code, 'level_changed', {
      message: `Nivel de sala cambiado a ${patch.active_level === 'mix' ? 'Mezcla 1.º–4.º' : `${patch.active_level}.º ESO`}.`,
    });
  }
  writeDemoStore(store, code);
  return next;
}

export async function resetRoom(rawCode: string): Promise<void> {
  const code = normalizeRoomCode(rawCode);
  await ensureRoom(code);

  if (IS_SUPABASE_CONFIGURED && supabase) {
    await supabase
      .from('teams')
      .update({
        current_node: 0,
        score: 0,
        powerups: { ...EMPTY_INVENTORY },
        active_effect: null,
        shield_active: false,
        errors_count: 0,
        total_answer_ms: 0,
        answered_count: 0,
      })
      .eq('room_code', code);
    await supabase.from('rooms').update({ status: 'active' }).eq('code', code);
    await logEvent(code, 'room_reset', { message: 'Partida REINICIADA por la profesora.' });
    broadcastPing(code);
    return;
  }

  const store = readDemoStore();
  store.rooms[code] = { ...store.rooms[code], status: 'active' as RoomStatus };
  store.teams[code] = (store.teams[code] ?? []).map((t) => ({
    ...t,
    current_node: 0,
    score: 0,
    powerups: { ...EMPTY_INVENTORY },
    active_effect: null,
    shield_active: false,
    errors_count: 0,
    total_answer_ms: 0,
    answered_count: 0,
    updated_at: new Date().toISOString(),
  }));
  store.firstSolvers[code] = {};
  pushDemoEvent(store, code, 'room_reset', { message: 'Partida REINICIADA por la profesora.' });
  writeDemoStore(store, code);
}

/* ============================================================================
 *  TEAMS
 * ============================================================================ */

export async function getTeams(rawCode: string): Promise<Team[]> {
  const code = normalizeRoomCode(rawCode);

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data } = await supabase.from('teams').select('*').eq('room_code', code);
    return sortTeams(((data as Team[]) ?? []).map(normalizeTeam));
  }

  const store = readDemoStore();
  return sortTeams((store.teams[code] ?? []).map(normalizeTeam));
}

export async function joinTeam(
  rawCode: string,
  opts: { name: string; rocket_skin: RocketSkin; trail_color: TrailColor }
): Promise<Team> {
  const code = normalizeRoomCode(rawCode) || 'MATES1';
  await ensureRoom(code);

  const cleanName = opts.name.trim().slice(0, 28) || 'Tripulación OrbiX';
  const starterPowerups: PowerupInventory = {
    ...EMPTY_INVENTORY,
    shield: 1,
  };

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data, error } = await supabase
      .from('teams')
      .insert({
        room_code: code,
        name: cleanName,
        rocket_skin: opts.rocket_skin,
        trail_color: opts.trail_color,
        current_node: 0,
        score: 0,
        powerups: starterPowerups,
        active_effect: null,
        shield_active: false,
        errors_count: 0,
        total_answer_ms: 0,
        answered_count: 0,
      })
      .select()
      .single();
    if (error) throw error;
    const team = normalizeTeam(data as Team);
    setMyTeamId(code, team.id);
    await logEvent(code, 'team_joined', {
      teamId: team.id,
      teamName: team.name,
      message: `${team.name} se ha unido a la expedición OrbiX.`,
    });
    broadcastPing(code);
    return team;
  }

  const store = readDemoStore();
  const team: Team = {
    id: makeUuid(),
    room_code: code,
    name: cleanName,
    rocket_skin: opts.rocket_skin,
    trail_color: opts.trail_color,
    current_node: 0,
    score: 0,
    powerups: starterPowerups,
    active_effect: null,
    shield_active: false,
    errors_count: 0,
    total_answer_ms: 0,
    answered_count: 0,
    updated_at: new Date().toISOString(),
  };
  store.teams[code] = [...(store.teams[code] ?? []), team];
  pushDemoEvent(store, code, 'team_joined', {
    teamId: team.id,
    teamName: team.name,
    message: `${team.name} se ha unido a la expedición OrbiX.`,
  });
  setMyTeamId(code, team.id);
  writeDemoStore(store, code);
  return team;
}

export async function kickTeam(rawCode: string, teamId: string): Promise<void> {
  const code = normalizeRoomCode(rawCode);

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data: target } = await supabase.from('teams').select('name').eq('id', teamId).maybeSingle();
    await supabase.from('teams').delete().eq('id', teamId);
    await logEvent(code, 'team_kicked', {
      teamId,
      teamName: target?.name ?? 'Equipo',
      message: `${target?.name ?? 'Equipo'} fue expulsado de la sala.`,
    });
    broadcastPing(code);
    return;
  }

  const store = readDemoStore();
  const list = store.teams[code] ?? [];
  const target = list.find((t) => t.id === teamId);
  store.teams[code] = list.filter((t) => t.id !== teamId);
  pushDemoEvent(store, code, 'team_kicked', {
    teamId,
    teamName: target?.name ?? 'Equipo',
    message: `${target?.name ?? 'Equipo'} fue expulsado de la sala.`,
  });
  writeDemoStore(store, code);
}

export async function spawnDemoBotTeam(rawCode: string): Promise<Team> {
  const code = normalizeRoomCode(rawCode) || 'MATES1';
  await ensureRoom(code);

  const botNames = ['Los Cuánticos', 'Equipo Alfa', 'Nebulosa X', 'Píxeles 3.14', 'Gatos de Kepler', 'Cometa Sur'];
  const skins: RocketSkin[] = ['boy', 'girl', 'cat'];
  const trails: TrailColor[] = ['fire', 'plasma', 'rainbow', 'toxic', 'nebula'];
  const existing = await getTeams(code);
  const used = new Set(existing.map((t) => t.name));
  const name = botNames.find((n) => !used.has(n)) ?? `Tripulación ${existing.length + 1}`;
  const idx = existing.length;

  const botNode = Math.min(8, Math.floor(Math.random() * 5));
  const botPowerups: PowerupInventory = {
    ...EMPTY_INVENTORY,
    freeze: 1,
    asteroids: 1,
    gravity: 1,
  };

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data, error } = await supabase
      .from('teams')
      .insert({
        room_code: code,
        name,
        rocket_skin: skins[idx % skins.length],
        trail_color: trails[idx % trails.length],
        current_node: botNode,
        score: botNode * 110,
        powerups: botPowerups,
        errors_count: Math.floor(Math.random() * 2),
        total_answer_ms: botNode * 24000,
        answered_count: botNode,
      })
      .select()
      .single();
    if (error) throw error;
    await logEvent(code, 'team_joined', { message: `Tripulación de prueba ${name} conectada.` });
    broadcastPing(code);
    return normalizeTeam(data as Team);
  }

  const store = readDemoStore();
  const team: Team = {
    id: makeUuid(),
    room_code: code,
    name,
    rocket_skin: skins[idx % skins.length],
    trail_color: trails[idx % trails.length],
    current_node: botNode,
    score: botNode * 110,
    powerups: botPowerups,
    active_effect: null,
    shield_active: false,
    errors_count: Math.floor(Math.random() * 2),
    total_answer_ms: botNode * 24000,
    answered_count: botNode,
    updated_at: new Date().toISOString(),
  };
  store.teams[code] = [...(store.teams[code] ?? []), team];
  pushDemoEvent(store, code, 'team_joined', { message: `Tripulación de prueba ${name} conectada.` });
  writeDemoStore(store, code);
  return team;
}

/* ============================================================================
 *  GAMEPLAY MUTATIONS
 * ============================================================================ */

export async function submitCorrectAnswer(
  rawCode: string,
  teamId: string,
  starNumber: number,
  elapsedMs: number,
  basePoints: number
): Promise<{ team: Team; earnedPowerup: PowerupType | null; bonusReason: string | null }> {
  const code = normalizeRoomCode(rawCode);
  const speedBonus = elapsedMs < 180_000;
  const teams = await getTeams(code);
  const current = teams.find((t) => t.id === teamId);
  if (!current) throw new Error('Equipo no encontrado');

  const isFirstToStar = !teams.some((t) => t.id !== teamId && t.current_node >= starNumber);
  const nextNode = Math.min(TOTAL_STARS, Math.max(current.current_node, starNumber));
  const extraSpeedPts = speedBonus ? 40 : 0;
  const extraFirstPts = isFirstToStar ? 30 : 0;
  const nextScore = current.score + basePoints + extraSpeedPts + extraFirstPts;

  let earnedPowerup: PowerupType | null = null;
  let bonusReason: string | null = null;
  const nextPowerups = { ...current.powerups };

  // Guarantee reward on Star 1, speed bonus (<45s), or first solver so Layton dialogues shine!
  if (speedBonus || isFirstToStar || starNumber === 1) {
    earnedPowerup = randomPowerup();
    nextPowerups[earnedPowerup] = (nextPowerups[earnedPowerup] ?? 0) + 1;
    bonusReason =
      speedBonus && isFirstToStar
        ? '¡Rápidos y primeros en la estrella!'
        : speedBonus
          ? '¡Gran velocidad en este reto!'
          : isFirstToStar
            ? '¡Primer equipo en conquistar esta estrella!'
            : '¡Primera misión completada!';
  }

  const patch = {
    current_node: nextNode,
    score: nextScore,
    powerups: nextPowerups,
    total_answer_ms: current.total_answer_ms + Math.max(500, Math.round(elapsedMs)),
    answered_count: current.answered_count + 1,
    active_effect:
      current.active_effect?.type === 'gravity' || current.active_effect?.type === 'asteroids'
        ? current.active_effect
        : null,
    updated_at: new Date().toISOString(),
  };

  const msg =
    nextNode === TOTAL_STARS
      ? `🏆 ¡${current.name} ha alcanzado la Estrella 10 y completado OrbiX!`
      : earnedPowerup
        ? `${current.name} superó la Estrella ${starNumber} y ganó ${POWERUP_META[earnedPowerup].emoji} ${POWERUP_META[earnedPowerup].name}.`
        : `${current.name} conquistó la Estrella ${starNumber}.`;

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data, error } = await supabase.from('teams').update(patch).eq('id', teamId).select().single();
    if (error) throw error;
    await logEvent(code, nextNode === TOTAL_STARS ? 'team_finished' : 'star_solved', {
      teamId,
      teamName: current.name,
      star: starNumber,
      earnedPowerup,
      message: msg,
    });
    broadcastPing(code);
    return { team: normalizeTeam(data as Team), earnedPowerup, bonusReason };
  }

  const store = readDemoStore();
  store.firstSolvers[code] = store.firstSolvers[code] ?? {};
  if (!store.firstSolvers[code][starNumber]) {
    store.firstSolvers[code][starNumber] = teamId;
  }
  const updatedTeam = normalizeTeam({ ...current, ...patch });
  store.teams[code] = (store.teams[code] ?? []).map((t) => (t.id === teamId ? updatedTeam : t));
  pushDemoEvent(store, code, nextNode === TOTAL_STARS ? 'team_finished' : 'star_solved', {
    teamId,
    teamName: current.name,
    star: starNumber,
    earnedPowerup,
    message: msg,
  });
  writeDemoStore(store, code);
  return { team: updatedTeam, earnedPowerup, bonusReason };
}

export async function recordWrongAnswer(
  rawCode: string,
  teamId: string,
  starNumber: number
): Promise<void> {
  const code = normalizeRoomCode(rawCode);
  const teams = await getTeams(code);
  const current = teams.find((t) => t.id === teamId);
  if (!current) return;

  if (IS_SUPABASE_CONFIGURED && supabase) {
    await supabase
      .from('teams')
      .update({ errors_count: current.errors_count + 1 })
      .eq('id', teamId);
    await logEvent(code, 'answer_error', {
      teamId,
      teamName: current.name,
      star: starNumber,
      message: `${current.name} falló un intento en la Estrella ${starNumber}.`,
    });
    broadcastPing(code);
    return;
  }

  const store = readDemoStore();
  store.teams[code] = (store.teams[code] ?? []).map((t) =>
    t.id === teamId ? { ...t, errors_count: t.errors_count + 1, updated_at: new Date().toISOString() } : t
  );
  pushDemoEvent(store, code, 'answer_error', {
    teamId,
    teamName: current.name,
    star: starNumber,
    message: `${current.name} falló un intento en la Estrella ${starNumber}.`,
  });
  writeDemoStore(store, code);
}

export async function usePowerup(
  rawCode: string,
  attackerId: string,
  targetId: string | null,
  powerupType: PowerupType
): Promise<{ status: 'applied' | 'blocked' | 'self'; message: string }> {
  const code = normalizeRoomCode(rawCode);
  const teams = await getTeams(code);
  const attacker = teams.find((t) => t.id === attackerId);
  if (!attacker || (attacker.powerups[powerupType] ?? 0) <= 0) {
    return { status: 'self', message: 'No tienes ese objeto disponible.' };
  }

  const nextAttackerPowerups: PowerupInventory = {
    ...attacker.powerups,
    [powerupType]: Math.max(0, attacker.powerups[powerupType] - 1),
  };

  if (powerupType === 'hyperspace') {
    const nextNode = Math.min(TOTAL_STARS, attacker.current_node + 1);
    const patch = {
      powerups: nextAttackerPowerups,
      current_node: nextNode,
      score: attacker.score + 80,
      updated_at: new Date().toISOString(),
    };
    const msg = `${attacker.name} usó Salto Hiperespacial y avanzó a la Estrella ${nextNode}.`;
    if (IS_SUPABASE_CONFIGURED && supabase) {
      await supabase.from('teams').update(patch).eq('id', attackerId);
      await logEvent(code, 'powerup_hyperspace', {
        attackerId,
        attackerName: attacker.name,
        powerupType,
        powerupName: POWERUP_META[powerupType].name,
        message: msg,
      });
      broadcastPing(code);
    } else {
      const store = readDemoStore();
      store.teams[code] = (store.teams[code] ?? []).map((t) =>
        t.id === attackerId ? normalizeTeam({ ...t, ...patch }) : t
      );
      pushDemoEvent(store, code, 'powerup_hyperspace', {
        attackerId,
        attackerName: attacker.name,
        powerupType,
        powerupName: POWERUP_META[powerupType].name,
        message: msg,
      });
      writeDemoStore(store, code);
    }
    return { status: 'self', message: msg };
  }

  if (powerupType === 'shield') {
    const patch = {
      powerups: nextAttackerPowerups,
      shield_active: true,
      updated_at: new Date().toISOString(),
    };
    const msg = `${attacker.name} activó su Escudo Deflector.`;
    if (IS_SUPABASE_CONFIGURED && supabase) {
      await supabase.from('teams').update(patch).eq('id', attackerId);
      await logEvent(code, 'powerup_shield', {
        attackerId,
        attackerName: attacker.name,
        powerupType,
        powerupName: POWERUP_META[powerupType].name,
        message: msg,
      });
      broadcastPing(code);
    } else {
      const store = readDemoStore();
      store.teams[code] = (store.teams[code] ?? []).map((t) =>
        t.id === attackerId ? normalizeTeam({ ...t, ...patch }) : t
      );
      pushDemoEvent(store, code, 'powerup_shield', {
        attackerId,
        attackerName: attacker.name,
        powerupType,
        powerupName: POWERUP_META[powerupType].name,
        message: msg,
      });
      writeDemoStore(store, code);
    }
    return { status: 'self', message: msg };
  }

  const target = teams.find((t) => t.id === targetId && t.id !== attackerId);
  if (!target) {
    return { status: 'self', message: 'Elige un equipo rival válido.' };
  }

  if (target.shield_active) {
    const msg = `¡${target.name} bloqueó ${POWERUP_META[powerupType].name} de ${attacker.name} con su Escudo!`;
    const payload = {
      attackerId,
      attackerName: attacker.name,
      targetId: target.id,
      targetName: target.name,
      powerupType,
      powerupName: POWERUP_META[powerupType].name,
      blocked: true,
      message: msg,
    };
    if (IS_SUPABASE_CONFIGURED && supabase) {
      await supabase.from('teams').update({ powerups: nextAttackerPowerups }).eq('id', attackerId);
      await supabase.from('teams').update({ shield_active: false }).eq('id', target.id);
      await logEvent(code, 'sabotage_blocked', payload);
      broadcastPing(code);
    } else {
      const store = readDemoStore();
      store.teams[code] = (store.teams[code] ?? []).map((t) => {
        if (t.id === attackerId) return normalizeTeam({ ...t, powerups: nextAttackerPowerups });
        if (t.id === target.id) return normalizeTeam({ ...t, shield_active: false });
        return t;
      });
      pushDemoEvent(store, code, 'sabotage_blocked', payload);
      writeDemoStore(store, code);
    }
    return { status: 'blocked', message: msg };
  }

  const now = Date.now();
  const effect: ActiveEffect =
    powerupType === 'freeze'
      ? { type: 'freeze', byTeamName: attacker.name, byTeamId: attackerId, startedAt: now, expiresAt: now + 12_000 }
      : powerupType === 'gravity'
        ? { type: 'gravity', byTeamName: attacker.name, byTeamId: attackerId, startedAt: now, expiresAt: now + 10_000 }
        : { type: 'asteroids', byTeamName: attacker.name, byTeamId: attackerId, startedAt: now, asteroidsRemaining: 6 };

  const msg = `${attacker.name} lanzó ${POWERUP_META[powerupType].emoji} ${POWERUP_META[powerupType].name} contra ${target.name}.`;
  const payload = {
    attackerId,
    attackerName: attacker.name,
    targetId: target.id,
    targetName: target.name,
    powerupType,
    powerupName: POWERUP_META[powerupType].name,
    blocked: false,
    message: msg,
  };

  if (IS_SUPABASE_CONFIGURED && supabase) {
    await supabase.from('teams').update({ powerups: nextAttackerPowerups }).eq('id', attackerId);
    await supabase.from('teams').update({ active_effect: effect }).eq('id', target.id);
    await logEvent(code, 'sabotage_fired', payload);
    broadcastPing(code);
  } else {
    const store = readDemoStore();
    store.teams[code] = (store.teams[code] ?? []).map((t) => {
      if (t.id === attackerId) return normalizeTeam({ ...t, powerups: nextAttackerPowerups });
      if (t.id === target.id) return normalizeTeam({ ...t, active_effect: effect });
      return t;
    });
    pushDemoEvent(store, code, 'sabotage_fired', payload);
    writeDemoStore(store, code);
  }
  return { status: 'applied', message: msg };
}

export async function clearTeamEffect(rawCode: string, teamId: string): Promise<void> {
  const code = normalizeRoomCode(rawCode);
  if (IS_SUPABASE_CONFIGURED && supabase) {
    await supabase.from('teams').update({ active_effect: null }).eq('id', teamId);
    broadcastPing(code);
    return;
  }
  const store = readDemoStore();
  store.teams[code] = (store.teams[code] ?? []).map((t) =>
    t.id === teamId ? { ...t, active_effect: null, updated_at: new Date().toISOString() } : t
  );
  writeDemoStore(store, code);
}

export async function adminAdjustPowerup(
  rawCode: string,
  teamId: string,
  powerupType: PowerupType,
  delta: 'add' | 'remove'
): Promise<void> {
  const code = normalizeRoomCode(rawCode);
  const teams = await getTeams(code);
  const target = teams.find((t) => t.id === teamId);
  if (!target) return;

  const cur = target.powerups[powerupType] ?? 0;
  const nextVal = delta === 'add' ? cur + 1 : Math.max(0, cur - 1);
  const nextPowerups = { ...target.powerups, [powerupType]: nextVal };
  const msg =
    delta === 'add'
      ? `Profesora entregó ${POWERUP_META[powerupType].emoji} ${POWERUP_META[powerupType].name} a ${target.name}.`
      : `Profesora retiró ${POWERUP_META[powerupType].emoji} ${POWERUP_META[powerupType].name} a ${target.name}.`;

  if (IS_SUPABASE_CONFIGURED && supabase) {
    await supabase.from('teams').update({ powerups: nextPowerups }).eq('id', teamId);
    await logEvent(code, 'admin_powerup', { message: msg, teamId, targetName: target.name, powerupType, delta });
    broadcastPing(code);
    return;
  }
  const store = readDemoStore();
  store.teams[code] = (store.teams[code] ?? []).map((t) =>
    t.id === teamId ? { ...t, powerups: nextPowerups, updated_at: new Date().toISOString() } : t
  );
  pushDemoEvent(store, code, 'admin_powerup', { message: msg, teamId, targetName: target.name, powerupType, delta });
  writeDemoStore(store, code);
}

/* ============================================================================
 *  EVENTS & REALTIME SUBSCRIPTIONS (NO PAGE REFRESH NEEDED)
 * ============================================================================ */

function pushDemoEvent(
  store: DemoStore,
  code: string,
  type: string,
  payload: Record<string, unknown>
): void {
  const ev: GameEvent = {
    id: makeUuid(),
    room_code: code,
    type,
    payload,
    created_at: new Date().toISOString(),
  };
  const existing = store.events[code] ?? [];
  store.events[code] = [ev, ...existing].slice(0, 80);
}

export async function getEvents(rawCode: string): Promise<GameEvent[]> {
  const code = normalizeRoomCode(rawCode);
  if (IS_SUPABASE_CONFIGURED && supabase) {
    const { data } = await supabase
      .from('events')
      .select('*')
      .eq('room_code', code)
      .order('created_at', { ascending: false })
      .limit(80);
    return (data as GameEvent[]) ?? [];
  }
  const store = readDemoStore();
  return store.events[code] ?? [];
}

export async function logEvent(
  rawCode: string,
  type: string,
  payload: Record<string, unknown>
): Promise<void> {
  const code = normalizeRoomCode(rawCode);
  if (IS_SUPABASE_CONFIGURED && supabase) {
    await supabase.from('events').insert({ room_code: code, type, payload });
    return;
  }
  const store = readDemoStore();
  pushDemoEvent(store, code, type, payload);
  writeDemoStore(store, code);
}

export function subscribeRoom(rawCode: string, onChange: () => void): () => void {
  const code = normalizeRoomCode(rawCode);

  if (IS_SUPABASE_CONFIGURED && supabase) {
    const dbChannel = supabase
      .channel(`room:${code}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `code=eq.${code}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teams', filter: `room_code=eq.${code}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'events', filter: `room_code=eq.${code}` },
        onChange
      )
      .subscribe();

    const liveChannel = supabase
      .channel(`orbix-live:${code}`)
      .on('broadcast', { event: 'sync' }, onChange)
      .subscribe();

    return () => {
      supabase?.removeChannel(dbChannel);
      supabase?.removeChannel(liveChannel);
    };
  }

  const localCb = (changedCode: string) => {
    if (changedCode === code) onChange();
  };
  localListeners.add(localCb);

  const bc = getChannel();
  const onBc = (e: MessageEvent) => {
    if (e.data?.roomCode === code) onChange();
  };
  bc?.addEventListener('message', onBc);

  const onStorage = (e: StorageEvent) => {
    if (e.key === DEMO_STORE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);

  return () => {
    localListeners.delete(localCb);
    bc?.removeEventListener('message', onBc);
    window.removeEventListener('storage', onStorage);
  };
}
