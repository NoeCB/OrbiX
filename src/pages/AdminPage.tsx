import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Bot,
  Gift,
  Lock,
  Minus,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ALL_POWERUPS,
  GameEvent,
  LEVEL_LABELS,
  POWERUP_META,
  Room,
  RoomLevel,
  Team,
} from '../types/astro';
import { ADMIN_PIN, IS_SUPABASE_CONFIGURED } from '../services/supabaseClient';
import {
  adminAdjustPowerup,
  ensureRoom,
  getEvents,
  getTeams,
  kickTeam,
  listRooms,
  normalizeRoomCode,
  resetRoom,
  spawnDemoBotTeam,
  subscribeRoom,
  updateRoom,
} from '../services/gameBackend';
import { astroSound } from '../utils/sound';
import { StarMap } from '../components/StarMap';
import { RocketAvatar } from '../components/RocketAvatar';

const ROOM_LEVELS: RoomLevel[] = ['1', '2', '3', '4', 'mix'];

export function AdminPage() {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(
    () => typeof window !== 'undefined' && window.sessionStorage.getItem('astro_admin_ok') === '1'
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [roomCodeInput, setRoomCodeInput] = useState('MATES1');
  const [activeCode, setActiveCode] = useState('MATES1');
  const [knownRooms, setKnownRooms] = useState<Room[]>([]);
  const [room, setRoom] = useState<Room | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [giftOpenFor, setGiftOpenFor] = useState<string | null>(null);

  const refresh = useCallback(async (code: string) => {
    const [r, t, ev, all] = await Promise.all([
      ensureRoom(code),
      getTeams(code),
      getEvents(code),
      listRooms(),
    ]);
    setRoom(r);
    setTeams(t);
    setEvents(ev);
    setKnownRooms(all);
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    refresh(activeCode);
    const unsub = subscribeRoom(activeCode, () => refresh(activeCode));
    return () => unsub();
  }, [unlocked, activeCode, refresh]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      astroSound.playSuccess();
      setUnlocked(true);
      setPinError(false);
      window.sessionStorage.setItem('astro_admin_ok', '1');
    } else {
      astroSound.playError();
      setPinError(true);
    }
  };

  if (!unlocked) {
    return (
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center px-4">
        <form
          onSubmit={handlePinSubmit}
          className="glass-panel neon-border-violet w-full max-w-sm rounded-3xl p-6 text-center"
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/40 bg-violet-500/15">
            <Lock className="h-7 w-7 text-violet-300" />
          </div>
          <h1 className="font-orbitron text-xl font-bold text-white">Panel Administradora</h1>
          <p className="mt-1 text-xs text-slate-300">
            Introduce el PIN docente (por defecto <code className="text-amber-300">2026</code>).
          </p>
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(false);
            }}
            placeholder="PIN"
            autoFocus
            className="mt-4 h-12 w-full rounded-2xl border border-violet-400/40 bg-slate-950/85 px-4 text-center font-orbitron text-lg font-bold tracking-[0.35em] text-white focus:border-violet-300 focus:outline-none"
          />
          {pinError && (
            <p className="mt-2 text-xs font-semibold text-rose-300">PIN incorrecto.</p>
          )}
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="h-11 flex-1 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200"
            >
              Volver
            </button>
            <button
              type="submit"
              className="h-11 flex-1 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 font-orbitron text-xs font-bold text-slate-950"
            >
              Entrar
            </button>
          </div>
        </form>
      </div>
    );
  }

  const handleOpenRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(roomCodeInput);
    if (!code) return;
    astroSound.playClick();
    await ensureRoom(code);
    setActiveCode(code);
  };

  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-7xl flex-col gap-4 px-3 py-4 sm:px-5">
      {/* Header */}
      <header className="glass-panel neon-border-violet flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/40 bg-violet-500/15">
            <ShieldCheck className="h-6 w-6 text-violet-300" />
          </div>
          <div>
            <h1 className="font-orbitron text-lg font-extrabold text-white sm:text-xl">
              Centro de Control Docente · ASTRO-ESO
            </h1>
            <p className="font-mono text-[11px] text-slate-300">
              {IS_SUPABASE_CONFIGURED ? '🟢 Supabase Realtime' : '🟡 Modo Demo Local (BroadcastChannel)'} · Sala activa:{' '}
              <strong className="text-cyan-300">{activeCode}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 text-xs font-bold text-slate-200 active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
          Lobby
        </button>
      </header>

      {/* Room Controls */}
      <section className="glass-panel grid grid-cols-1 gap-4 rounded-2xl p-4 lg:grid-cols-[1.1fr_1fr_auto]">
        {/* Create / Switch Room */}
        <form onSubmit={handleOpenRoom} className="flex flex-wrap items-end gap-2">
          <div className="min-w-[160px] flex-1">
            <label htmlFor="admin-room" className="mb-1 block font-mono text-[10px] font-bold uppercase text-slate-400">
              Crear o abrir sala
            </label>
            <input
              id="admin-room"
              type="text"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
              className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 font-orbitron text-sm font-bold uppercase text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 rounded-xl bg-cyan-500 px-4 font-orbitron text-xs font-bold text-slate-950 active:scale-95"
          >
            Abrir
          </button>
          {knownRooms.length > 1 && (
            <div className="flex w-full flex-wrap gap-1 pt-1">
              {knownRooms.map((kr) => (
                <button
                  key={kr.code}
                  type="button"
                  onClick={() => {
                    setRoomCodeInput(kr.code);
                    setActiveCode(kr.code);
                  }}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                    kr.code === activeCode
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {kr.code}
                </button>
              ))}
            </div>
          )}
        </form>

        {/* Active Level Selector */}
        <div>
          <span className="mb-1 block font-mono text-[10px] font-bold uppercase text-slate-400">
            Nivel activo de la sala
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ROOM_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  astroSound.playClick();
                  updateRoom(activeCode, { active_level: lvl });
                }}
                className={`min-h-[42px] rounded-xl border px-3 text-xs font-bold active:scale-95 ${
                  room?.active_level === lvl
                    ? 'border-violet-400 bg-violet-500/25 text-white'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300'
                }`}
              >
                {LEVEL_LABELS[lvl]}
              </button>
            ))}
          </div>
        </div>

        {/* Global Pause / Reset / Demo Bot */}
        <div className="flex flex-wrap items-end gap-2">
          <button
            type="button"
            onClick={() => {
              astroSound.playClick();
              updateRoom(activeCode, {
                status: room?.status === 'paused' ? 'active' : 'paused',
              });
            }}
            className={`flex h-11 items-center gap-2 rounded-xl border px-4 text-xs font-bold active:scale-95 ${
              room?.status === 'paused'
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                : 'border-amber-400/50 bg-amber-500/20 text-amber-100'
            }`}
          >
            {room?.status === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            {room?.status === 'paused' ? 'Reanudar' : 'Pausar'}
          </button>

          <button
            type="button"
            onClick={() => {
              astroSound.playClick();
              spawnDemoBotTeam(activeCode);
            }}
            title="Añadir equipo de prueba para verificar el radar"
            className="flex h-11 items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 text-xs font-bold text-cyan-200 active:scale-95"
          >
            <Bot className="h-4 w-4" />
            + Bot
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm(`¿Reiniciar el progreso de todos los equipos en ${activeCode}?`)) {
                astroSound.playError();
                resetRoom(activeCode);
              }
            }}
            className="flex h-11 items-center gap-1.5 rounded-xl border border-rose-400/45 bg-rose-500/15 px-3 text-xs font-bold text-rose-200 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            Reiniciar
          </button>
        </div>
      </section>

      {/* Main Content: Live Radar + Console Events */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {/* Mini-map Radar */}
          <div>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
                Mini-mapa en directo ({teams.length} equipos)
              </span>
              <button
                type="button"
                onClick={() => refresh(activeCode)}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 hover:text-cyan-300"
              >
                <RefreshCw className="h-3 w-3" /> Actualizar
              </button>
            </div>
            <StarMap teams={teams} compact />
          </div>

          {/* Teams Live Radar Table */}
          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-xs">
                <thead className="border-b border-slate-700/70 bg-slate-950/75 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Equipo / Skin</th>
                    <th className="px-3 py-3 text-center">Estrella</th>
                    <th className="px-3 py-3 text-center">Puntos</th>
                    <th className="px-3 py-3 text-center">T. medio</th>
                    <th className="px-3 py-3 text-center">Fallos</th>
                    <th className="px-3 py-3">Power-ups</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {teams.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        Ningún equipo conectado todavía en <strong>{activeCode}</strong>. Abre otra pestaña en <code>/</code> o pulsa <strong>+ Bot</strong>.
                      </td>
                    </tr>
                  ) : (
                    teams.map((t) => {
                      const avgSec =
                        t.answered_count > 0
                          ? (t.total_answer_ms / t.answered_count / 1000).toFixed(1) + 's'
                          : '—';
                      const totalPow = ALL_POWERUPS.reduce((acc, k) => acc + (t.powerups[k] ?? 0), 0);
                      return (
                        <tr key={t.id} className="bg-slate-900/35">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <RocketAvatar
                                skin={t.rocket_skin}
                                trail={t.trail_color}
                                size={34}
                                withTrail={false}
                                shielded={t.shield_active}
                              />
                              <div>
                                <div className="font-heading text-sm font-bold text-white">{t.name}</div>
                                <div className="font-mono text-[10px] text-slate-400">
                                  {t.active_effect ? `Afectado: ${t.active_effect.type}` : t.shield_active ? 'Escudo activo' : 'En órbita'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono text-sm font-bold text-amber-300">
                            {t.current_node}/10
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono text-sm font-bold text-emerald-300">
                            {t.score}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono text-slate-200">{avgSec}</td>
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 font-mono font-bold ${
                                t.errors_count >= 3
                                  ? 'bg-rose-500/25 text-rose-200'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {t.errors_count}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap items-center gap-1">
                              {ALL_POWERUPS.filter((p) => (t.powerups[p] ?? 0) > 0).map((p) => (
                                <span
                                  key={p}
                                  className="rounded border border-slate-700 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px]"
                                  title={POWERUP_META[p].name}
                                >
                                  {POWERUP_META[p].emoji}{t.powerups[p]}
                                </span>
                              ))}
                              {totalPow === 0 && <span className="text-slate-500">—</span>}
                            </div>
                            {giftOpenFor === t.id && (
                              <div className="mt-2 flex flex-wrap gap-1 rounded-lg border border-slate-700 bg-slate-950/90 p-1.5">
                                {ALL_POWERUPS.map((p) => (
                                  <div key={p} className="flex items-center gap-0.5 rounded bg-slate-900 px-1 py-0.5">
                                    <button
                                      type="button"
                                      onClick={() => adminAdjustPowerup(activeCode, t.id, p, 'add')}
                                      title={`Regalar ${POWERUP_META[p].name}`}
                                      className="px-1 text-[11px] hover:scale-110"
                                    >
                                      +{POWERUP_META[p].emoji}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => adminAdjustPowerup(activeCode, t.id, p, 'remove')}
                                      title={`Quitar ${POWERUP_META[p].name}`}
                                      className="px-0.5 text-rose-400"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setGiftOpenFor(giftOpenFor === t.id ? null : t.id)}
                                title="Regalar o quitar power-ups"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/15 text-cyan-200 active:scale-95"
                              >
                                <Gift className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`¿Expulsar a ${t.name}?`)) {
                                    kickTeam(activeCode, t.id);
                                  }
                                }}
                                title="Expulsar equipo"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-400/35 bg-rose-500/15 text-rose-200 active:scale-95"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Live Console Event Feed */}
        <aside className="glass-panel flex max-h-[540px] flex-col rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between border-b border-slate-700/70 pb-2">
            <span className="flex items-center gap-2 font-orbitron text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Activity className="h-4 w-4" />
              Consola de Eventos
            </span>
            <span className="font-mono text-[10px] text-slate-400">{events.length} logs</span>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1 font-mono text-[11px]">
            {events.length === 0 ? (
              <p className="text-slate-500">Esperando actividad en la sala…</p>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-slate-200"
                >
                  <div className="mb-0.5 text-[9px] text-slate-500">
                    {new Date(ev.created_at).toLocaleTimeString('es-ES')} · {ev.type}
                  </div>
                  <div>{String(ev.payload?.message ?? JSON.stringify(ev.payload))}</div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
