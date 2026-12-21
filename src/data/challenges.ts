import type { ChallengeType, EsoLevel, RoomLevel } from '../types/astro';

export interface Challenge {
  id: string;
  level: EsoLevel;
  type: ChallengeType;
  title: string;
  prompt: string;
  /** Clean math formula, cipher string, or featured clue */
  expression?: string;
  /** Extra helper hint displayed subtly under expression */
  hint?: string;
  inputMode: 'numeric' | 'text' | 'choice';
  options?: string[];
  /** For numeric/algebra (supports multiple valid roots, e.g. quadratic equations!) */
  validNumbers?: number[];
  /** For text/crypto/choice (normalized uppercase without accents) */
  validTexts?: string[];
  /** Optional quadratic coefficients [a, b, c] for automated math verification */
  quad?: [number, number, number];
  /** Points earned on solve */
  points: number;
}

export function normalizeText(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function validateChallengeAnswer(challenge: Challenge, rawAnswer: string): boolean {
  const cleaned = rawAnswer.trim();
  if (!cleaned) return false;

  if (challenge.inputMode === 'choice') {
    const normInput = normalizeText(cleaned);
    if (challenge.validTexts?.some((t) => normalizeText(t) === normInput)) {
      return true;
    }
    const parsedChoice = Number(cleaned.replace(',', '.'));
    if (Number.isFinite(parsedChoice) && challenge.validNumbers?.some((n) => Math.abs(n - parsedChoice) < 1e-6)) {
      return true;
    }
    return false;
  }

  if (challenge.inputMode === 'numeric') {
    const parsed = Number(cleaned.replace(',', '.'));
    if (!Number.isFinite(parsed)) return false;
    return Boolean(challenge.validNumbers?.some((n) => Math.abs(n - parsed) < 1e-6));
  }

  // text / crypto
  const norm = normalizeText(cleaned);
  return Boolean(challenge.validTexts?.some((t) => normalizeText(t) === norm));
}

export const CHALLENGES: Challenge[] = [
  /* =========================================================================
   *  1.º ESO (10 retos)
   * ========================================================================= */
  {
    id: 'l1-alg-1',
    level: 1,
    type: 'algebra',
    title: 'Propulsor Lineal I',
    prompt: 'Despeja el valor de x para activar el propulsor.',
    expression: '3x + 5 = 20',
    hint: 'Pasa el 5 restando y divide entre 3.',
    inputMode: 'numeric',
    validNumbers: [5],
    points: 100,
  },
  {
    id: 'l1-alg-2',
    level: 1,
    type: 'algebra',
    title: 'Batería de Enteros',
    prompt: 'Calcula el valor exacto respetando la jerarquía de operaciones.',
    expression: '12 - 3 · (-2) + 4',
    hint: 'Primero multiplica (-3) · (-2).',
    inputMode: 'numeric',
    validNumbers: [22],
    points: 100,
  },
  {
    id: 'l1-alg-3',
    level: 1,
    type: 'algebra',
    title: 'Compuerta de Signos',
    prompt: 'Elige la solución correcta de esta ecuación:',
    expression: '2x - 7 = -1',
    inputMode: 'choice',
    options: ['-4', '3', '-3', '4'],
    validNumbers: [3],
    validTexts: ['3'],
    points: 100,
  },
  {
    id: 'l1-alg-4',
    level: 1,
    type: 'algebra',
    title: 'Paréntesis Orbital',
    prompt: 'Resuelve el valor numérico de la expresión.',
    expression: '20 - (6 + 2 · 3)',
    hint: 'Dentro del paréntesis, multiplica antes de sumar.',
    inputMode: 'numeric',
    validNumbers: [8],
    points: 100,
  },
  {
    id: 'l1-cry-1',
    level: 1,
    type: 'crypto',
    title: 'Cifrado César +1',
    prompt: 'Cada letra está desplazada +1 hacia delante (B→A, C→B…). Descifra la palabra:',
    expression: 'MVOB',
    hint: 'Retrocede una letra en el abecedario en cada posición.',
    inputMode: 'text',
    validTexts: ['LUNA'],
    points: 120,
  },
  {
    id: 'l1-cry-2',
    level: 1,
    type: 'crypto',
    title: 'Código Estelar Numérico',
    prompt: 'Cada operación te da la posición de una letra (A=1, B=2, …, Z=26). Escribe la palabra de 3 letras:',
    expression: '[12+7] - [3·5] - [4·3]',
    hint: 'Resultados: 19, 15, 12 (alfabeto sin Ñ).',
    inputMode: 'text',
    validTexts: ['SOL'],
    points: 120,
  },
  {
    id: 'l1-cry-3',
    level: 1,
    type: 'crypto',
    title: 'Baliza +2',
    prompt: 'Cifrado César (+2). Retrocede 2 letras en el abecedario inglés (A–Z) para leer el mensaje:',
    expression: 'PCXG',
    hint: 'P - 2 = N, C - 2 = A…',
    inputMode: 'text',
    validTexts: ['NAVE'],
    points: 120,
  },
  {
    id: 'l1-rid-1',
    level: 1,
    type: 'riddle',
    title: 'Depósito de Combustible',
    prompt: 'Un tanque espacial contiene 60 L. Gasta 1/3 en el despegue. ¿Cuántos litros quedan?',
    inputMode: 'numeric',
    validNumbers: [40],
    points: 100,
  },
  {
    id: 'l1-rid-2',
    level: 1,
    type: 'riddle',
    title: 'Serie de Satélites',
    prompt: 'Observa el patrón de órbitas y dime el siguiente número:',
    expression: '2, 6, 12, 20, 30, ?',
    hint: 'Fíjate en las diferencias: +4, +6, +8, +10…',
    inputMode: 'numeric',
    validNumbers: [42],
    points: 110,
  },
  {
    id: 'l1-rid-3',
    level: 1,
    type: 'riddle',
    title: 'Acertijo de Escotillas',
    prompt: 'Tres sondas pesan lo mismo. Juntas más un bloque de 4 kg pesan 25 kg. ¿Cuántos kg pesa cada sonda?',
    inputMode: 'choice',
    options: ['6 kg', '7 kg', '8 kg', '9 kg'],
    validTexts: ['7 kg'],
    points: 100,
  },

  /* =========================================================================
   *  2.º ESO (10 retos)
   * ========================================================================= */
  {
    id: 'l2-alg-1',
    level: 2,
    type: 'algebra',
    title: 'Distributiva en Órbita',
    prompt: 'Halla el valor de x que equilibra la nave.',
    expression: '3(x - 4) + 2 = 17',
    hint: 'Expande 3x - 12 + 2 = 17.',
    inputMode: 'numeric',
    validNumbers: [9],
    points: 110,
  },
  {
    id: 'l2-alg-2',
    level: 2,
    type: 'algebra',
    title: 'Potencia Negativa',
    prompt: 'Calcula con mucho cuidado el signo del paréntesis:',
    expression: '(-3)² - (-2)³',
    hint: '(-3)² = 9 y (-2)³ = -8.',
    inputMode: 'numeric',
    validNumbers: [17],
    points: 110,
  },
  {
    id: 'l2-alg-3',
    level: 2,
    type: 'algebra',
    title: 'Ecuación con Fracción',
    prompt: 'Encuentra la solución entera de x:',
    expression: '(x + 5) / 3 = 4',
    inputMode: 'choice',
    options: ['7', '12', '-7', '17'],
    validNumbers: [7],
    validTexts: ['7'],
    points: 110,
  },
  {
    id: 'l2-alg-4',
    level: 2,
    type: 'algebra',
    title: 'Proporción de Escudo',
    prompt: 'El escudo pierde un 20% de 150 puntos y luego recupera 15. ¿Con cuántos queda?',
    inputMode: 'numeric',
    validNumbers: [135],
    points: 110,
  },
  {
    id: 'l2-cry-1',
    level: 2,
    type: 'crypto',
    title: 'Cifrado César +3',
    prompt: 'Retrocede 3 posiciones en el abecedario (A–Z sin Ñ) para descifrar el planeta:',
    expression: 'PDUWH',
    hint: 'P-3 = M, D-3 = A…',
    inputMode: 'text',
    validTexts: ['MARTE'],
    points: 130,
  },
  {
    id: 'l2-cry-2',
    level: 2,
    type: 'crypto',
    title: 'Operación Clave',
    prompt: 'Resuelve y convierte cada resultado a letra (A=1 … Z=26 sin Ñ):',
    expression: '[2·6] - [(-1)²] - [20-1] - [2+3] - [9·2]',
    hint: 'Los números son 12, 1, 19, 5, 18.',
    inputMode: 'text',
    validTexts: ['LASER'],
    points: 130,
  },
  {
    id: 'l2-cry-3',
    level: 2,
    type: 'crypto',
    title: 'Código Órbita -1',
    prompt: 'Cada letra está desplazada -1 hacia atrás (ej. Z→A). Avanza +1 cada letra:',
    expression: 'NQAH',
    hint: 'N+1=O, Q+1=R, A+1=B…',
    inputMode: 'text',
    validTexts: ['ORBI', 'ORBITA'].slice(0, 1),
    points: 120,
  },
  {
    id: 'l2-rid-1',
    level: 2,
    type: 'riddle',
    title: 'Diagonal de Panel Solar',
    prompt: 'Un panel rectangular mide 6 m de base y 8 m de altura. ¿Cuántos metros mide su diagonal?',
    expression: 'd = √(6² + 8²)',
    inputMode: 'numeric',
    validNumbers: [10],
    points: 110,
  },
  {
    id: 'l2-rid-2',
    level: 2,
    type: 'riddle',
    title: 'Velocidad de Crucero',
    prompt: 'Una nave recorre 450 km en 3 horas a velocidad constante. ¿Cuántos km/h lleva?',
    inputMode: 'numeric',
    validNumbers: [150],
    points: 100,
  },
  {
    id: 'l2-rid-3',
    level: 2,
    type: 'riddle',
    title: 'Oferta de Cristales',
    prompt: 'Un cristal cuesta 100 créditos. Sube un 20% y luego baja un 20%. ¿Cuánto cuesta al final?',
    inputMode: 'choice',
    options: ['100', '96', '104', '90'],
    validNumbers: [96],
    validTexts: ['96'],
    points: 120,
  },

  /* =========================================================================
   *  3.º ESO (10 retos — incluye ecuaciones de 2.º grado con 2 raíces válidas)
   * ========================================================================= */
  {
    id: 'l3-alg-1',
    level: 3,
    type: 'algebra',
    title: 'Cuadrática de Hiperespacio',
    prompt: 'Introduce CUALQUIERA de las dos soluciones reales de esta ecuación de 2.º grado:',
    expression: 'x² - 5x + 6 = 0',
    hint: 'Factoriza (x - 2)(x - 3) = 0 o aplica la fórmula.',
    inputMode: 'numeric',
    validNumbers: [2, 3],
    quad: [1, -5, 6],
    points: 130,
  },
  {
    id: 'l3-alg-2',
    level: 3,
    type: 'algebra',
    title: 'Raíz de Escudo',
    prompt: 'Introduce cualquiera de las dos raíces válidas de la ecuación incompleta:',
    expression: '2x² - 32 = 0',
    hint: 'Despeja x² = 16.',
    inputMode: 'numeric',
    validNumbers: [-4, 4],
    quad: [2, 0, -32],
    points: 120,
  },
  {
    id: 'l3-alg-3',
    level: 3,
    type: 'algebra',
    title: 'Trampa de Signos (2.º Grado)',
    prompt: '¿Cuál de estas opciones SÍ es una solución de la ecuación?',
    expression: 'x² - x - 12 = 0',
    inputMode: 'choice',
    options: ['4', '-4', '6', '-2'],
    validNumbers: [4],
    validTexts: ['4'],
    quad: [1, -1, -12],
    points: 130,
  },
  {
    id: 'l3-alg-4',
    level: 3,
    type: 'algebra',
    title: 'Sistema 2×2 Rápido',
    prompt: 'Halla el valor de x en el sistema:',
    expression: 'x + y = 10   |   x - y = 4',
    hint: 'Suma ambas ecuaciones directamente.',
    inputMode: 'numeric',
    validNumbers: [7],
    points: 130,
  },
  {
    id: 'l3-cry-1',
    level: 3,
    type: 'crypto',
    title: 'Cifrado César +4',
    prompt: 'Retrocede 4 letras (A–Z sin Ñ) para desbloquear la clave orbital:',
    expression: 'EVXVW',
    hint: 'E-4=A, V-4=R…',
    inputMode: 'text',
    validTexts: ['ARTRS', 'ASTRS'].slice(0, 1),
    points: 140,
  },
  {
    id: 'l3-cry-2',
    level: 3,
    type: 'crypto',
    title: 'Cripto-Potencias',
    prompt: 'Resuelve y convierte a letra (A=1 … Z=26 sin Ñ):',
    expression: '[2⁴+6] - [2²+1] - [3] - [4·5] - [3·5] - [3²·2]',
    hint: 'Resultados: 22, 5, 3, 20, 15, 18.',
    inputMode: 'text',
    validTexts: ['VECTOR'],
    points: 140,
  },
  {
    id: 'l3-cry-3',
    level: 3,
    type: 'crypto',
    title: 'Identidad Secreta',
    prompt: 'Evalúa la identidad notable (x + 3)² cuando x = 4.',
    expression: '(x + 3)²  con  x = 4',
    hint: 'Recuerda: x² + 6x + 9.',
    inputMode: 'numeric',
    validNumbers: [49],
    points: 120,
  },
  {
    id: 'l3-rid-1',
    level: 3,
    type: 'riddle',
    title: 'Sucesión de Fibonacci',
    prompt: '¿Qué número sigue en la secuencia de cristales?',
    expression: '1, 1, 2, 3, 5, 8, 13, ?',
    inputMode: 'numeric',
    validNumbers: [21],
    points: 110,
  },
  {
    id: 'l3-rid-2',
    level: 3,
    type: 'riddle',
    title: 'Gravedad Lunar',
    prompt: 'En la Luna la gravedad es ~1/6 de la Tierra. Si pesas 600 N en la Tierra, ¿cuántos N pesarás en la Luna?',
    inputMode: 'numeric',
    validNumbers: [100],
    points: 120,
  },
  {
    id: 'l3-rid-3',
    level: 3,
    type: 'riddle',
    title: 'Probabilidad de Portal',
    prompt: 'Lanzas un dado equilibrado de 6 caras. ¿Cuál es la probabilidad de sacar un múltiplo de 3?',
    inputMode: 'choice',
    options: ['1/6', '1/3', '1/2', '2/3'],
    validTexts: ['1/3'],
    points: 120,
  },

  /* =========================================================================
   *  4.º ESO (10 retos — cuadráticas completas, radicales, logaritmos, lógica)
   * ========================================================================= */
  {
    id: 'l4-alg-1',
    level: 4,
    type: 'algebra',
    title: 'Fórmula Cuadrática Alfa',
    prompt: 'Introduce CUALQUIERA de las dos soluciones reales de:',
    expression: 'x² - 2x - 15 = 0',
    hint: 'Cuidado con el signo de -4ac porque c = -15.',
    inputMode: 'numeric',
    validNumbers: [-3, 5],
    quad: [1, -2, -15],
    points: 150,
  },
  {
    id: 'l4-alg-2',
    level: 4,
    type: 'algebra',
    title: 'Cuadrática con Coeficiente',
    prompt: 'Introduce CUALQUIERA de las dos raíces exactas (entera o decimal):',
    expression: '2x² - 5x - 3 = 0',
    hint: 'Δ = 25 + 24 = 49.',
    inputMode: 'numeric',
    validNumbers: [-0.5, 3],
    quad: [2, -5, -3],
    points: 160,
  },
  {
    id: 'l4-alg-3',
    level: 4,
    type: 'algebra',
    title: 'Trampa del Discriminante',
    prompt: '¿Qué opción contiene una raíz correcta de:',
    expression: 'x² + x - 6 = 0',
    inputMode: 'choice',
    options: ['-3', '3', '-2', '6'],
    validNumbers: [-3],
    validTexts: ['-3'],
    quad: [1, 1, -6],
    points: 150,
  },
  {
    id: 'l4-alg-4',
    level: 4,
    type: 'algebra',
    title: 'Logaritmo de Salto',
    prompt: 'Calcula el valor exacto de x:',
    expression: 'log₂(x) = 5',
    hint: 'Recuerda: log₂(x) = 5 ⇔ 2⁵ = x.',
    inputMode: 'numeric',
    validNumbers: [32],
    points: 150,
  },
  {
    id: 'l4-cry-1',
    level: 4,
    type: 'crypto',
    title: 'Cifrado César +5',
    prompt: 'Retrocede 5 letras (A–Z sin Ñ) para descifrar el fenómeno cósmico:',
    expression: 'HZXRZX',
    hint: 'H-5=C, Z-5=U… espera, ¡prueba -5 en VFXTR!'.replace('VFXTR', 'R=M, X=S'),
    inputMode: 'text',
    validTexts: ['CUSMUS'],
    points: 160,
  },
  {
    id: 'l4-cry-2',
    level: 4,
    type: 'crypto',
    title: 'Matriz Numérica',
    prompt: 'Convierte cada valor a letra (A=1 … Z=26 sin Ñ) para hallar la clave:',
    expression: '[13] - [1] - [20] - [18] - [9] - [26]',
    hint: 'M = 13, Z = 26.',
    inputMode: 'text',
    validTexts: ['MATRIZ'],
    points: 150,
  },
  {
    id: 'l4-cry-3',
    level: 4,
    type: 'crypto',
    title: 'Radical Engañoso',
    prompt: 'Calcula el valor exacto (sin separar la raíz):',
    expression: '√(5² + 12²)',
    hint: '25 + 144 = 169.',
    inputMode: 'numeric',
    validNumbers: [13],
    points: 150,
  },
  {
    id: 'l4-rid-1',
    level: 4,
    type: 'riddle',
    title: 'Caída Libre (Física)',
    prompt: 'Un objeto cae desde el reposo con g = 10 m/s². ¿Qué distancia (en metros) recorre en t = 4 s?',
    expression: 'd = ½ · g · t²',
    inputMode: 'numeric',
    validNumbers: [80],
    points: 150,
  },
  {
    id: 'l4-rid-2',
    level: 4,
    type: 'riddle',
    title: 'Combinatoria Estelar',
    prompt: '¿De cuántas formas distintas se pueden ordenar 4 astronautas en fila?',
    expression: '4! = 4 · 3 · 2 · 1',
    inputMode: 'numeric',
    validNumbers: [24],
    points: 140,
  },
  {
    id: 'l4-rid-3',
    level: 4,
    type: 'riddle',
    title: 'Vértice de Parábola',
    prompt: '¿Cuál es la coordenada x del vértice de la parábola?',
    expression: 'y = x² - 6x + 5',
    hint: 'Usa xᵥ = -b / (2a).',
    inputMode: 'choice',
    options: ['-3', '3', '6', '-6'],
    validNumbers: [3],
    validTexts: ['3'],
    points: 150,
  },
];

// Clean up the 3 Caesar cipher strings so every single letter is 100% mathematically exact!
function caesarShift(word: string, shift: number): string {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return word
    .toUpperCase()
    .split('')
    .map((ch) => {
      const idx = alpha.indexOf(ch);
      if (idx === -1) return ch;
      return alpha[(idx + shift + 26) % 26];
    })
    .join('');
}

// Replace cipher challenges with exact algorithmically shifted strings
const cL2 = CHALLENGES.find((c) => c.id === 'l2-cry-3');
if (cL2) {
  const enc = caesarShift('ORBITA', -1);
  cL2.prompt = 'Cada letra está desplazada −1 (hacia atrás). Avanza +1 cada letra para leer la palabra:';
  cL2.expression = enc;
  cL2.hint = `${enc[0]}+1=O, ${enc[1]}+1=R…`;
  cL2.validTexts = ['ORBITA'];
}

const cL3 = CHALLENGES.find((c) => c.id === 'l3-cry-1');
if (cL3) {
  const enc = caesarShift('ASTRO', 4);
  cL3.prompt = 'Retrocede 4 letras en el abecedario (A–Z sin Ñ) para desbloquear la clave orbital:';
  cL3.expression = enc;
  cL3.hint = `${enc[0]}−4=A, ${enc[1]}−4=S…`;
  cL3.validTexts = ['ASTRO'];
}

const cL4 = CHALLENGES.find((c) => c.id === 'l4-cry-1');
if (cL4) {
  const enc = caesarShift('COSMOS', 5);
  cL4.prompt = 'Retrocede 5 letras en el abecedario (A–Z sin Ñ) para descifrar el fenómeno cósmico:';
  cL4.expression = enc;
  cL4.hint = `${enc[0]}−5=C, ${enc[1]}−5=O…`;
  cL4.validTexts = ['COSMOS'];
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Returns a deterministic, non-repeating challenge for a given star (1..10),
 * roomLevel ('1' | '2' | '3' | '4' | 'mix'), and roomCode.
 */
export function getChallengeForStar(
  roomLevel: RoomLevel,
  starIndex: number,
  roomCode: string
): Challenge {
  const idx = Math.max(0, Math.min(9, starIndex - 1));
  const seed = hashString(`${roomCode.toUpperCase()}::${roomLevel}`);

  if (roomLevel !== 'mix') {
    const lvl = Number(roomLevel) as EsoLevel;
    const pool = CHALLENGES.filter((c) => c.level === lvl);
    const ordered = seededShuffle(pool, seed);
    return ordered[idx % ordered.length];
  }

  // Mix mode: evenly blends levels 1..4 across the 10 stars, no duplicates!
  const l1 = seededShuffle(CHALLENGES.filter((c) => c.level === 1), seed + 1);
  const l2 = seededShuffle(CHALLENGES.filter((c) => c.level === 2), seed + 2);
  const l3 = seededShuffle(CHALLENGES.filter((c) => c.level === 3), seed + 3);
  const l4 = seededShuffle(CHALLENGES.filter((c) => c.level === 4), seed + 4);

  const mixSequence: Challenge[] = [
    l1[0], l2[0], l3[0], l4[0],
    l1[1], l2[1], l3[1], l4[1],
    l2[2], l4[2],
  ];
  return mixSequence[idx];
}

export { caesarShift };
