export type EsoLevel = 1 | 2 | 3 | 4;

export type RoomLevel = '1' | '2' | '3' | '4' | 'mix';

export type RoomStatus = 'waiting' | 'active' | 'paused' | 'finished';

export type CharacterId = 'boy' | 'girl' | 'cat';

/** Compatible with legacy skin IDs stored in older DB rows */
export type RocketSkin = CharacterId | 'retro' | 'alien' | 'pixel' | 'neon';

export type TrailColor = 'fire' | 'plasma' | 'rainbow' | 'toxic' | 'nebula';

export type PowerupType = 'freeze' | 'asteroids' | 'gravity' | 'hyperspace' | 'shield';

export type ChallengeType = 'algebra' | 'crypto' | 'riddle';

export type PowerupInventory = Record<PowerupType, number>;

export interface ActiveEffect {
  type: 'freeze' | 'asteroids' | 'gravity';
  byTeamName: string;
  byTeamId?: string;
  startedAt: number;
  expiresAt?: number;
  asteroidsRemaining?: number;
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

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  title: string;
  img: string;
  greeting: string;
  accent: string;
  accentDark: string;
  badgeBg: string;
}

export const OFFICIAL_ASSETS = {
  boy: '/characters/boy.png',
  girl: '/characters/girl.png',
  cat: '/characters/cat.png',
  commander: '/characters/commander.png',
  commanderAlert: '/characters/commander-alert.png',
  rocket: '/characters/rocket.png',
} as const;

export const CHARACTERS: CharacterMeta[] = [
  {
    id: 'boy',
    name: 'Leo',
    title: 'Chico Astronauta',
    img: OFFICIAL_ASSETS.boy,
    greeting: '¡Ey, hola! ¿Listos para despegar?',
    accent: '#3B82F6',
    accentDark: '#1D4ED8',
    badgeBg: '#DBEAFE',
  },
  {
    id: 'girl',
    name: 'Nova',
    title: 'Chica Astronauta',
    img: OFFICIAL_ASSETS.girl,
    greeting: '¡Ey, hola! ¿Listos para despegar?',
    accent: '#FF6B6B',
    accentDark: '#C94242',
    badgeBg: '#FFE4E4',
  },
  {
    id: 'cat',
    name: 'Misi',
    title: 'Gato Astronauta',
    img: OFFICIAL_ASSETS.cat,
    greeting: '¡Miau! ¡A por las estrellas!',
    accent: '#FFD166',
    accentDark: '#C99A2E',
    badgeBg: '#FEF3C7',
  },
];

export function resolveCharacter(skin: RocketSkin | string | undefined): CharacterMeta {
  if (skin === 'girl' || skin === 'alien' || skin === 'neon') return CHARACTERS[1];
  if (skin === 'cat') return CHARACTERS[2];
  return CHARACTERS[0];
}

export interface TrailColorMeta {
  id: TrailColor;
  name: string;
  colors: [string, string, string];
  solid: string;
  dark: string;
}

export const TRAIL_COLORS: TrailColorMeta[] = [
  { id: 'fire', name: 'Fuego Solar', colors: ['#FFF3B0', '#FF9F1C', '#FF6B6B'], solid: '#FF9F1C', dark: '#C76D00' },
  { id: 'plasma', name: 'Turquesa', colors: ['#E0FBF7', '#2EC4B6', '#168AAD'], solid: '#2EC4B6', dark: '#1B8278' },
  { id: 'rainbow', name: 'Arcoíris', colors: ['#FF6B6B', '#FFD166', '#2EC4B6'], solid: '#7B61FF', dark: '#5239CC' },
  { id: 'toxic', name: 'Menta Ácida', colors: ['#ECFCCB', '#84CC16', '#2EC4B6'], solid: '#84CC16', dark: '#4D7C0F' },
  { id: 'nebula', name: 'Violeta', colors: ['#F3E8FF', '#9B87F5', '#7B61FF'], solid: '#7B61FF', dark: '#4C33BF' },
];

export interface PowerupMeta {
  id: PowerupType;
  name: string;
  shortName: string;
  emoji: string;
  description: string;
  offensive: boolean;
  bgColor: string;
  borderDark: string;
  textColor: string;
}

export const POWERUP_META: Record<PowerupType, PowerupMeta> = {
  freeze: {
    id: 'freeze',
    name: 'Rayo Congelador',
    shortName: 'Congelar',
    emoji: '❄️',
    description: 'Congela la pantalla del rival 12 s',
    offensive: true,
    bgColor: '#72DDF7',
    borderDark: '#1E6091',
    textColor: '#0F2A44',
  },
  asteroids: {
    id: 'asteroids',
    name: 'Lluvia de Asteroides',
    shortName: 'Asteroides',
    emoji: '☄️',
    description: '6 rocas bloquean su respuesta',
    offensive: true,
    bgColor: '#FFB703',
    borderDark: '#9A5B00',
    textColor: '#2B1B05',
  },
  gravity: {
    id: 'gravity',
    name: 'Gravedad Invertida',
    shortName: 'Gravedad',
    emoji: '🔄',
    description: 'Gira su pizarra 180° durante 10 s',
    offensive: true,
    bgColor: '#9B87F5',
    borderDark: '#4C33BF',
    textColor: '#1E1540',
  },
  hyperspace: {
    id: 'hyperspace',
    name: 'Salto Hiperespacial',
    shortName: 'Salto +1',
    emoji: '⚡',
    description: 'Avanza 1 estrella al instante',
    offensive: false,
    bgColor: '#2EC4B6',
    borderDark: '#157A70',
    textColor: '#0C2D2A',
  },
  shield: {
    id: 'shield',
    name: 'Escudo Deflector',
    shortName: 'Escudo',
    emoji: '🛡️',
    description: 'Bloquea el próximo sabotaje',
    offensive: false,
    bgColor: '#FFD166',
    borderDark: '#B3801A',
    textColor: '#2E2105',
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
