export type EsoLevel = 1 | 2 | 3 | 4;

export type RoomLevel = '1' | '2' | '3' | '4' | 'mix';

export type RoomStatus = 'waiting' | 'active' | 'paused' | 'finished';

export type RocketSkin = 'retro' | 'alien' | 'pixel' | 'neon' | 'cat';

export type TrailColor = 'fire' | 'plasma' | 'rainbow' | 'toxic' | 'nebula';

export type PowerupType = 'freeze' | 'asteroids' | 'gravity' | 'hyperspace' | 'shield';

export type ChallengeType = 'algebra' | 'crypto' | 'riddle';

export type PowerupInventory = Record<PowerupType, number>;

export interface ActiveEffect {
  type: 'freeze' | 'asteroids' | 'gravity';
  byTeamName: string;
  byTeamId?: string;
  startedAt: number;
  expiresAt?: number; // used by freeze (12s) and gravity (10s)
  asteroidsRemaining?: number; // used by asteroids (6)
}

export interface Room {
  code: string;
  status: RoomStatus;
  active_level: RoomLevel;
  created_at: string;
}

export interface Team {
  id: string;
  room_code: string;
  name: string;
  rocket_skin: RocketSkin;
  trail_color: TrailColor;
  current_node: number; // 0 (base) .. 10 (meta)
  score: number;
  powerups: PowerupInventory;
  active_effect: ActiveEffect | null;
  shield_active: boolean;
  errors_count: number;
  total_answer_ms: number;
  answered_count: number;
  updated_at: string;
}

export interface GameEvent {
  id: string;
  room_code: string;
  type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface RocketSkinMeta {
  id: RocketSkin;
  name: string;
  tagline: string;
  accent: string;
}

export const ROCKET_SKINS: RocketSkinMeta[] = [
  { id: 'retro', name: 'Clásico Retro', tagline: 'Aleta cromada vintage', accent: '#f97316' },
  { id: 'alien', name: 'Nave Alien', tagline: 'Platillo de plasma', accent: '#34d399' },
  { id: 'pixel', name: 'Pixel-Art 8-bit', tagline: 'Gloria arcade', accent: '#38bdf8' },
  { id: 'neon', name: 'Caza Neón', tagline: 'Interceptor synth', accent: '#c084fc' },
  { id: 'cat', name: 'Gato Astral', tagline: 'Bigotes cósmicos', accent: '#fb7185' },
];

export interface TrailColorMeta {
  id: TrailColor;
  name: string;
  colors: [string, string, string];
  glow: string;
}

export const TRAIL_COLORS: TrailColorMeta[] = [
  { id: 'fire', name: 'Fuego Solar', colors: ['#fef08a', '#f97316', '#ef4444'], glow: 'rgba(249,115,22,0.75)' },
  { id: 'plasma', name: 'Plasma Azul', colors: ['#e0f2fe', '#22d3ee', '#2563eb'], glow: 'rgba(34,211,238,0.75)' },
  { id: 'rainbow', name: 'Arcoíris', colors: ['#fb7185', '#fbbf24', '#34d399'], glow: 'rgba(167,139,250,0.75)' },
  { id: 'toxic', name: 'Verde Tóxico', colors: ['#ecfccb', '#84cc16', '#10b981'], glow: 'rgba(132,204,22,0.75)' },
  { id: 'nebula', name: 'Nebulosa Violeta', colors: ['#f5d0fe', '#c084fc', '#6366f1'], glow: 'rgba(192,132,252,0.75)' },
];

export interface PowerupMeta {
  id: PowerupType;
  name: string;
  shortName: string;
  emoji: string;
  description: string;
  offensive: boolean;
  colorClass: string;
}

export const POWERUP_META: Record<PowerupType, PowerupMeta> = {
  freeze: {
    id: 'freeze',
    name: 'Rayo Congelador',
    shortName: 'Congelar',
    emoji: '❄️',
    description: 'Congela la pantalla rival 12 s',
    offensive: true,
    colorClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
  },
  asteroids: {
    id: 'asteroids',
    name: 'Lluvia de Asteroides',
    shortName: 'Asteroides',
    emoji: '☄️',
    description: '6 asteroides bloquean su respuesta',
    offensive: true,
    colorClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  },
  gravity: {
    id: 'gravity',
    name: 'Gravedad Invertida',
    shortName: 'Gravedad',
    emoji: '🔄',
    description: 'Gira su reto 180° durante 10 s',
    offensive: true,
    colorClass: 'border-violet-400/50 bg-violet-500/15 text-violet-200',
  },
  hyperspace: {
    id: 'hyperspace',
    name: 'Salto Hiperespacial',
    shortName: 'Salto +1',
    emoji: '⚡',
    description: 'Avanza 1 estrella al instante',
    offensive: false,
    colorClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
  },
  shield: {
    id: 'shield',
    name: 'Escudo Deflector',
    shortName: 'Escudo',
    emoji: '🛡️',
    description: 'Bloquea el próximo sabotaje',
    offensive: false,
    colorClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
  },
};

export const ALL_POWERUPS: PowerupType[] = ['freeze', 'asteroids', 'gravity', 'hyperspace', 'shield'];

export const LEVEL_LABELS: Record<RoomLevel, string> = {
  '1': '1.º ESO',
  '2': '2.º ESO',
  '3': '3.º ESO',
  '4': '4.º ESO',
  mix: 'Mezcla 1.º–4.º',
};

export const EMPTY_INVENTORY: PowerupInventory = {
  freeze: 0,
  asteroids: 0,
  gravity: 0,
  hyperspace: 0,
  shield: 0,
};

export const TOTAL_STARS = 10;
