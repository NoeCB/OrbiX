import type { ChallengeType, RoomLevel } from '../types/astro';

export interface ChallengeStage {
  id: string;
  type: ChallengeType;
  title: string;
  prompt: string;
  expression?: string;
  hint?: string;
  inputMode: 'numeric' | 'text';
  validNumbers?: number[];
  validTexts?: string[];
  /** Optional quadratic coefficients [a, b, c] for automated verification */
  quad?: [number, number, number];
  /** Optional Caesar word/shift metadata for automated verification */
  caesar?: { word: string; shift: number };
  /** Optional numeric A=1..Z=26 key array for automated verification */
  numericKey?: number[];
}

export interface Challenge {
  id: string;
  star: number;
  title: string;
  points: number;
  stages: [ChallengeStage, ChallengeStage, ChallengeStage];
}

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function caesarShift(word: string, shift: number): string {
  return word
    .toUpperCase()
    .split('')
    .map((ch) => {
      const idx = ALPHA.indexOf(ch);
      if (idx === -1) return ch;
      return ALPHA[(idx + shift + 260) % 26];
    })
    .join('');
}

export function numericKeyToWord(nums: readonly number[]): string {
  return nums.map((n) => ALPHA[n - 1] ?? '?').join('');
}

export function wordToNumericKey(word: string): number[] {
  return word
    .toUpperCase()
    .split('')
    .map((ch) => ALPHA.indexOf(ch) + 1);
}

export function normalizeText(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function validateStageAnswer(stage: ChallengeStage, rawAnswer: string): boolean {
  const cleaned = rawAnswer.trim();
  if (!cleaned) return false;

  if (stage.inputMode === 'numeric') {
    const parsed = Number(cleaned.replace(',', '.'));
    if (!Number.isFinite(parsed)) return false;
    return Boolean(stage.validNumbers?.some((n) => Math.abs(n - parsed) < 1e-6));
  }

  const norm = normalizeText(cleaned);
  return Boolean(stage.validTexts?.some((t) => normalizeText(t) === norm));
}

/**
 * 10 multi-stage Star Missions (3 phases each = 30 verified challenges).
 * Paced for a ~45-minute classroom session (~4 min/star):
 *   Fase 1: Álgebra / Ecuaciones / Sistemas / Cuadráticas
 *   Fase 2: Criptograma largo (César o código numérico A=1..Z=26)
 *   Fase 3: Acertijo multi-paso de lógica, geometría o física
 */
export const STAR_MISSIONS: Challenge[] = [
  /* ============================== ESTRELLA 1 ============================== */
  {
    id: 'star-1',
    star: 1,
    title: 'Luna de los Signos',
    points: 150,
    stages: [
      {
        id: 's1-alg',
        type: 'algebra',
        title: 'Doble Paréntesis Orbital',
        prompt: 'Resuelve la ecuación paso a paso en papel y escribe el valor exacto de x:',
        expression: '4(x - 2) - 2(x + 3) = 2x - (x - 5)',
        hint: 'Desarrolla ambos lados: 2x - 14 = x + 5.',
        inputMode: 'numeric',
        validNumbers: [19],
      },
      {
        id: 's1-cry',
        type: 'crypto',
        title: 'Transmisión César +4',
        prompt: 'Cada letra se ha desplazado +4 posiciones hacia delante (A–Z sin Ñ). Descifra la palabra de 6 letras:',
        expression: caesarShift('COMETA', 4),
        hint: 'Retrocede 4 letras en cada posición (G−4 = C, S−4 = O…).',
        inputMode: 'text',
        validTexts: ['COMETA'],
        caesar: { word: 'COMETA', shift: 4 },
      },
      {
        id: 's1-rid',
        type: 'riddle',
        title: 'Depósitos de la Base',
        prompt: 'Un tanque tiene 180 L de combustible. Primero se gasta 1/3 en el despegue y luego 1/4 de LO QUE QUEDA en maniobras. ¿Cuántos litros sobran al final?',
        hint: 'Tras gastar 1/3 de 180 quedan 120 L. Ahora quita 1/4 de 120.',
        inputMode: 'numeric',
        validNumbers: [90],
      },
    ],
  },

  /* ============================== ESTRELLA 2 ============================== */
  {
    id: 'star-2',
    star: 2,
    title: 'Planeta Coral',
    points: 160,
    stages: [
      {
        id: 's2-alg',
        type: 'algebra',
        title: 'Ecuación con Denominadores',
        prompt: 'Quita denominadores con el m.c.m. y calcula el valor entero de x:',
        expression: '(x + 2)/3 + (x - 1)/2 = 6',
        hint: 'Multiplica toda la ecuación por 6: 2(x+2) + 3(x-1) = 36.',
        inputMode: 'numeric',
        validNumbers: [7],
      },
      {
        id: 's2-cry',
        type: 'crypto',
        title: 'Código de 6 Cálculos',
        prompt: 'Calcula cada corchete y pásalo a letra (A=1, B=2, …, Z=26 sin Ñ) para leer la palabra:',
        expression: '[3²+2] · [2+3] · [4²] · [3·4] · [20÷4] · [6·3]',
        hint: 'Los números son: 11, 5, 16, 12, 5, 18.',
        inputMode: 'text',
        validTexts: ['KEPLER'],
        numericKey: wordToNumericKey('KEPLER'),
      },
      {
        id: 's2-rid',
        type: 'riddle',
        title: 'Rebajas Encadenadas',
        prompt: 'Un visor espacial cuesta 200 €. Primero sube un 20% por escasez y después le aplican un 25% de descuento sobre el nuevo precio. ¿Cuánto cuesta al final (en €)?',
        hint: 'Tras subir 20% vale 240 €. Ahora quita el 25% de 240 €.',
        inputMode: 'numeric',
        validNumbers: [180],
      },
    ],
  },

  /* ============================== ESTRELLA 3 ============================== */
  {
    id: 'star-3',
    star: 3,
    title: 'Estrella Dorada',
    points: 170,
    stages: [
      {
        id: 's3-alg',
        type: 'algebra',
        title: 'Potencias y Jerarquía',
        prompt: 'Calcula el valor exacto respetando signos y exponentes:',
        expression: '(-3)³ + 2 · [5² - (-4) · 3] - (-7)',
        hint: '(-3)³ = -27 y dentro del corchete 25 + 12 = 37.',
        inputMode: 'numeric',
        validNumbers: [54],
      },
      {
        id: 's3-cry',
        type: 'crypto',
        title: 'Baliza César −3',
        prompt: 'Este mensaje retrocedió 3 letras (A–Z sin Ñ). Avanza +3 en cada letra para leer el planeta:',
        expression: caesarShift('SATURNO', -3),
        hint: 'P+3 = S, X+3 = A, Q+3 = T…',
        inputMode: 'text',
        validTexts: ['SATURNO'],
        caesar: { word: 'SATURNO', shift: -3 },
      },
      {
        id: 's3-rid',
        type: 'riddle',
        title: 'Secuencia de Balizas',
        prompt: 'Una serie de satélites emite estos pulsos. Halla el siguiente número exacto:',
        expression: '3, 5, 9, 17, 33, 65, ?',
        hint: 'Mira las diferencias: +2, +4, +8, +16, +32…',
        inputMode: 'numeric',
        validNumbers: [129],
      },
    ],
  },

  /* ============================== ESTRELLA 4 ============================== */
  {
    id: 'star-4',
    star: 4,
    title: 'Anillos de Turquesa',
    points: 180,
    stages: [
      {
        id: 's4-alg',
        type: 'algebra',
        title: 'Sistema 2×2 de Órbita',
        prompt: 'Resuelve el sistema y escribe cuánto vale la suma  x + y :',
        expression: '3x + 2y = 16   |   2x - y = 6',
        hint: 'Despeja y = 2x - 6 en la segunda y sustituye en la primera (x = 4, y = 2).',
        inputMode: 'numeric',
        validNumbers: [6],
      },
      {
        id: 's4-cry',
        type: 'crypto',
        title: 'Clave Numérica de 7 Letras',
        prompt: 'Resuelve cada operación y tradúcela a letra (A=1 … Z=26 sin Ñ):',
        expression: '[2·3+1] · [(-1)²] · [3·4] · [1] · [3·8] · [9] · [4÷4]',
        hint: 'Números: 7, 1, 12, 1, 24, 9, 1.',
        inputMode: 'text',
        validTexts: ['GALAXIA'],
        numericKey: wordToNumericKey('GALAXIA'),
      },
      {
        id: 's4-rid',
        type: 'riddle',
        title: 'Doble Pitágoras',
        prompt: 'Una antena rectangular mide 9 m de ancho y 12 m de alto. Sobre su techo se instala otra barra perpendicular de 8 m de longitud desde una esquina hasta la punta. ¿Cuántos metros mide el cable recto desde la esquina opuesta del suelo hasta la punta superior?',
        expression: 'd = √(9² + 12² + 8²)',
        hint: 'Diagonal del suelo: √(81+144) = 15 m. Luego √(15² + 8²).',
        inputMode: 'numeric',
        validNumbers: [17],
      },
    ],
  },

  /* ============================== ESTRELLA 5 ============================== */
  {
    id: 'star-5',
    star: 5,
    title: 'Satélite Relé',
    points: 190,
    stages: [
      {
        id: 's5-alg',
        type: 'algebra',
        title: 'Cuadrática Desordenada I',
        prompt: 'Ordena la ecuación de 2.º grado e introduce CUALQUIERA de sus dos soluciones reales:',
        expression: 'x² + 12 = 7x',
        hint: 'Pasa todo a la izquierda: x² - 7x + 12 = 0.',
        inputMode: 'numeric',
        validNumbers: [3, 4],
        quad: [1, -7, 12],
      },
      {
        id: 's5-cry',
        type: 'crypto',
        title: 'Cifrado César +5',
        prompt: 'Descifra este fenómeno astronómico retrocediendo 5 letras (A–Z sin Ñ):',
        expression: caesarShift('ECLIPSE', 5),
        hint: 'J−5 = E, H−5 = C, Q−5 = L…',
        inputMode: 'text',
        validTexts: ['ECLIPSE'],
        caesar: { word: 'ECLIPSE', shift: 5 },
      },
      {
        id: 's5-rid',
        type: 'riddle',
        title: 'Dos Naves en Encuentro',
        prompt: 'Dos naves salen al mismo tiempo desde dos bases separadas 720 km, una hacia la otra. La Nave A viaja a 100 km/h y la Nave B a 140 km/h. ¿Cuántos kilómetros habrá recorrido la Nave B cuando se crucen?',
        hint: 'Juntas se acercan a 240 km/h → tardan 3 horas. Multiplica 140 × 3.',
        inputMode: 'numeric',
        validNumbers: [420],
      },
    ],
  },

  /* ============================== ESTRELLA 6 ============================== */
  {
    id: 'star-6',
    star: 6,
    title: 'Luna Violeta',
    points: 200,
    stages: [
      {
        id: 's6-alg',
        type: 'algebra',
        title: 'Identidad Notable Completa',
        prompt: 'Desarrolla, simplifica y halla el valor exacto de x:',
        expression: '(x + 3)² - (x - 2)² = 35',
        hint: 'Al restar se va x²: (6x+9) - (-4x+4) = 10x + 5 = 35.',
        inputMode: 'numeric',
        validNumbers: [3],
      },
      {
        id: 's6-cry',
        type: 'crypto',
        title: 'Código de 7 Operaciones',
        prompt: 'Convierte cada resultado en letra (A=1 … Z=26 sin Ñ):',
        expression: '[3·5] · [2·9] · [4÷2] · [3²] · [4·5] · [1] · [2·6]',
        hint: 'Resultados: 15, 18, 2, 9, 20, 1, 12.',
        inputMode: 'text',
        validTexts: ['ORBITAL'],
        numericKey: wordToNumericKey('ORBITAL'),
      },
      {
        id: 's6-rid',
        type: 'riddle',
        title: 'Edades en la Tripulación',
        prompt: 'El Comandante tiene ahora el triple de edad que Leo. Dentro de 12 años, el Comandante solo tendrá el doble de edad que Leo. ¿Cuántos años tiene Leo actualmente?',
        hint: 'Plantea: 3x + 12 = 2(x + 12).',
        inputMode: 'numeric',
        validNumbers: [12],
      },
    ],
  },

  /* ============================== ESTRELLA 7 ============================== */
  {
    id: 'star-7',
    star: 7,
    title: 'Supernova Ámbar',
    points: 210,
    stages: [
      {
        id: 's7-alg',
        type: 'algebra',
        title: 'Cuadrática con Signo Trampa',
        prompt: 'Introduce CUALQUIERA de las dos soluciones reales de la ecuación:',
        expression: 'x² - 2x - 24 = 0',
        hint: 'Ojo con c = -24: Δ = (-2)² - 4·1·(-24) = 100.',
        inputMode: 'numeric',
        validNumbers: [-4, 6],
        quad: [1, -2, -24],
      },
      {
        id: 's7-cry',
        type: 'crypto',
        title: 'Cifrado César +6',
        prompt: 'Cada letra avanzó +6 posiciones (A–Z sin Ñ). Retrocede 6 para revelar el objeto:',
        expression: caesarShift('PLANETA', 6),
        hint: 'V−6 = P, R−6 = L, G−6 = A…',
        inputMode: 'text',
        validTexts: ['PLANETA'],
        caesar: { word: 'PLANETA', shift: 6 },
      },
      {
        id: 's7-rid',
        type: 'riddle',
        title: 'Combinaciones de Laboratorio',
        prompt: 'En un cofre hay 4 cápsulas rojas y 2 azules. Para abrir una compuerta hay que elegir 2 astronautas distintos de un equipo de 6, y luego ordenarlos como Piloto y Copiloto. ¿De cuántas formas distintas se pueden asignar esos 2 puestos?',
        expression: 'V₆,₂ = 6 · 5',
        hint: 'Hay 6 opciones para Piloto y 5 restantes para Copiloto.',
        inputMode: 'numeric',
        validNumbers: [30],
      },
    ],
  },

  /* ============================== ESTRELLA 8 ============================== */
  {
    id: 'star-8',
    star: 8,
    title: 'Mundo de Hielo',
    points: 220,
    stages: [
      {
        id: 's8-alg',
        type: 'algebra',
        title: 'Sistema 2×2 con Negativos',
        prompt: 'Resuelve el sistema y escribe el valor exacto de  2x - y :',
        expression: '2x + 3y = 1   |   4x - y = 9',
        hint: 'Multiplica la segunda por 3 y suma: 14x = 28 → x = 2, y = -1.',
        inputMode: 'numeric',
        validNumbers: [5],
      },
      {
        id: 's8-cry',
        type: 'crypto',
        title: 'Código de 8 Letras',
        prompt: 'Descifra las 8 operaciones y pásalas a letras (A=1 … Z=26 sin Ñ):',
        expression: '[2·7] · [2+3] · [4÷2] · [3·7] · [2²·3] · [3·5] · [19] · [1]',
        hint: 'Números: 14, 5, 2, 21, 12, 15, 19, 1.',
        inputMode: 'text',
        validTexts: ['NEBULOSA'],
        numericKey: wordToNumericKey('NEBULOSA'),
      },
      {
        id: 's8-rid',
        type: 'riddle',
        title: 'Área de Vela Solar',
        prompt: 'Una vela solar es un trapecio cuyas bases miden 18 m y 10 m, y su altura es 9 m. Si se recubre el 50% con material reflectante de 4 €/m², ¿cuántos euros cuesta ese recubrimiento?',
        hint: 'Área = (18 + 10)/2 · 9 = 126 m². Halla la mitad y multiplica por 4.',
        inputMode: 'numeric',
        validNumbers: [252],
      },
    ],
  },

  /* ============================== ESTRELLA 9 ============================== */
  {
    id: 'star-9',
    star: 9,
    title: 'Estela del Cometa',
    points: 230,
    stages: [
      {
        id: 's9-alg',
        type: 'algebra',
        title: 'Cuadrática con Coeficiente',
        prompt: 'Introduce CUALQUIERA de las dos soluciones reales (entera o decimal):',
        expression: '2x² - 7x + 3 = 0',
        hint: 'Δ = 49 - 24 = 25 → √Δ = 5. Aplica (-b ± 5) / 4.',
        inputMode: 'numeric',
        validNumbers: [0.5, 3],
        quad: [2, -7, 3],
      },
      {
        id: 's9-cry',
        type: 'crypto',
        title: 'Cifrado César −5',
        prompt: 'El texto ha retrocedido 5 letras (A–Z sin Ñ). Avanza +5 en cada letra para leerlo:',
        expression: caesarShift('GRAVEDAD', -5),
        hint: 'B+5 = G, M+5 = R, V+5 = A…',
        inputMode: 'text',
        validTexts: ['GRAVEDAD'],
        caesar: { word: 'GRAVEDAD', shift: -5 },
      },
      {
        id: 's9-rid',
        type: 'riddle',
        title: 'Lanzamiento Vertical',
        prompt: 'Una sonda lanza una baliza hacia arriba con velocidad inicial v₀ = 40 m/s bajo g = 10 m/s². Su altura viene dada por h(t) = 40t - 5t². ¿Qué altura máxima (en metros) alcanza?',
        hint: 'El máximo ocurre en el vértice t = 4 s. Sustituye t = 4 en h(t).',
        inputMode: 'numeric',
        validNumbers: [80],
      },
    ],
  },

  /* ============================== ESTRELLA 10 (KEPLER-X) ============================== */
  {
    id: 'star-10',
    star: 10,
    title: 'Portal Kepler-X',
    points: 260,
    stages: [
      {
        id: 's10-alg',
        type: 'algebra',
        title: 'Cerradura Logarítmica',
        prompt: 'Calcula el valor exacto de la expresión combinando logaritmos y potencias:',
        expression: 'log₂(64) + log₃(81) - √(8² + 6²)',
        hint: '2⁶=64, 3⁴=81 y √100 = 10.',
        inputMode: 'numeric',
        validNumbers: [0],
      },
      {
        id: 's10-cry',
        type: 'crypto',
        title: 'Última Clave de 8 Letras',
        prompt: 'Traduce cada valor a su letra (A=1 … Z=26 sin Ñ) para abrir el agujero de gusano:',
        expression: '[10÷2] · [20-1] · [4·5] · [1] · [3] · [3²] · [3·5] · [2·7]',
        hint: 'Números: 5, 19, 20, 1, 3, 9, 15, 14.',
        inputMode: 'text',
        validTexts: ['ESTACION'],
        numericKey: wordToNumericKey('ESTACION'),
      },
      {
        id: 's10-rid',
        type: 'riddle',
        title: 'Gran Enigma Final del Comandante',
        prompt: 'En el portal hay un panel con un número entero positivo N. Al multiplicarlo por 3, sumarle 15, dividir el resultado entre 3 y finalmente restarle el propio N inicial… espera, ¡esa prueba era trampa! Mejor resuelve esto: el triple de N más su mitad suma 42. ¿Cuánto vale N?',
        expression: '3N + N/2 = 42',
        hint: 'Multiplica todo por 2: 6N + N = 84.',
        inputMode: 'numeric',
        validNumbers: [12],
      },
    ],
  },
];

/**
 * Returns the 3-stage challenge mission for a given star (1..10).
 * Keeps the legacy signature for compatibility across the app.
 */
export function getChallengeForStar(
  _roomLevel: RoomLevel,
  starIndex: number,
  _roomCode: string
): Challenge {
  const idx = Math.max(0, Math.min(STAR_MISSIONS.length - 1, starIndex - 1));
  return STAR_MISSIONS[idx];
}
