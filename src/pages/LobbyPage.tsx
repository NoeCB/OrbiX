import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  GraduationCap,
  Rocket,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  CHARACTERS,
  CharacterId,
  TRAIL_COLORS,
  TrailColor,
} from '../types/astro';
import { joinTeam, normalizeRoomCode } from '../services/gameBackend';
import { IS_SUPABASE_CONFIGURED } from '../services/supabaseClient';
import { astroSound } from '../utils/sound';
import { LaunchCinematic } from '../components/LaunchCinematic';

export function LobbyPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [roomCode, setRoomCode] = useState(
    () => normalizeRoomCode(searchParams.get('room') || '') || 'MATES1'
  );
  const [teamName, setTeamName] = useState('');
  const [character, setCharacter] = useState<CharacterId>('boy');
  const [waveTick, setWaveTick] = useState(0);
  const [trail, setTrail] = useState<TrailColor>('fire');
  const [muted, setMuted] = useState(() => astroSound.isMuted());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCinematic, setShowCinematic] = useState(false);
  const [pendingRoom, setPendingRoom] = useState<string | null>(null);

  const handleSelectChar = (id: CharacterId) => {
    setCharacter(id);
    setWaveTick((w) => w + 1);
    astroSound.playSelectChar(id === 'cat');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(roomCode);
    const cleanName = teamName.trim();

    if (code.length < 2) {
      setError('Escribe un código de sala válido (mín. 2 letras).');
      astroSound.playError();
      return;
    }
    if (!cleanName) {
      setError('¡Poned un nombre chulo a vuestro equipo!');
      astroSound.playError();
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await joinTeam(code, {
        name: cleanName,
        rocket_skin: character,
        trail_color: trail,
      });
      setPendingRoom(code);
      setShowCinematic(true);
    } catch (err) {
      console.error(err);
      setError('No se pudo conectar a la sala. Comprueba la conexión o la sala.');
      astroSound.playError();
    } finally {
      setLoading(false);
    }
  };

  const finishCinematic = () => {
    setShowCinematic(false);
    if (pendingRoom) {
      navigate(`/play/${pendingRoom}`);
    }
  };

  return (
    <div className="relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-8">
      {/* Top-right Controls: Sound & Modo Profe (NO password hint!) */}
      <div className="fixed right-3 top-3 z-20 flex items-center gap-2 sm:right-4 sm:top-4">
        <button
          type="button"
          onClick={() => setMuted(astroSound.toggleMute())}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="btn-juicy btn-slate flex h-11 w-11 items-center justify-center rounded-xl"
        >
          {muted ? <VolumeX className="h-4 w-4 text-[#FF6B6B]" /> : <Volume2 className="h-4 w-4 text-[#FFD166]" />}
        </button>

        <button
          type="button"
          onClick={() => {
            astroSound.playClick();
            navigate('/admin');
          }}
          className="btn-juicy btn-violet flex h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
        >
          <GraduationCap className="h-4 w-4" />
          <span>Modo Profe</span>
        </button>
      </div>

      {/* Title Banner */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-5 text-center sm:mb-6"
      >
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border-2 border-[#1F1B2E] bg-[#FFD166] px-4 py-1 font-game text-xs font-bold text-[#1F1B2E] shadow-[0_3px_0_#B58112]">
          {IS_SUPABASE_CONFIGURED ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {IS_SUPABASE_CONFIGURED ? 'Multijugador en vivo' : 'Modo Demo Local'}
        </div>

        <h1
          className="font-game text-5xl font-bold tracking-tight text-[#FFF8EB] sm:text-6xl"
          style={{ textShadow: '0 6px 0 #0A0C1B' }}
        >
          Orbi<span className="text-[#FFD166]">X</span>
        </h1>
        <p className="mt-1 text-sm font-bold text-[#C9D2F2] sm:text-base">
          ¡Elige tu astronauta y conquista la Ruta de Kepler!
        </p>
      </motion.div>

      {/* Main Illustrated Card */}
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card-cream w-full max-w-3xl space-y-5 rounded-[30px] p-5 sm:p-7"
      >
        {/* 3 Official Illustrated Characters Selector */}
        <div>
          <span className="mb-3 block text-center font-game text-sm font-bold uppercase tracking-wide text-[#5C5368]">
            1. Elige vuestro protagonista
          </span>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {CHARACTERS.map((ch) => {
              const active = character === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChar(ch.id)}
                  className={`relative flex flex-col items-center rounded-3xl border-[3px] p-2 pt-4 text-center transition-colors sm:p-3 sm:pt-5 ${
                    active
                      ? 'border-[#1F1B2E] shadow-[0_6px_0_#1F1B2E]'
                      : 'border-[#E0D2B8] bg-[#FFFDF8] opacity-85 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: active ? ch.badgeBg : undefined,
                  }}
                >
                  {/* Comic Speech Bubble on Selected Character */}
                  <AnimatePresence>
                    {active && (
                      <motion.div
                        key={`bubble-${ch.id}-${waveTick}`}
                        initial={{ opacity: 0, y: 10, scale: 0.7 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                        className="pointer-events-none absolute -top-9 left-1/2 z-20 hidden w-44 -translate-x-1/2 rounded-2xl border-2 border-[#1F1B2E] bg-white px-2.5 py-1.5 text-[11px] font-extrabold leading-tight text-[#1F1B2E] shadow-[0_3px_0_#1F1B2E] sm:block"
                      >
                        {ch.greeting}
                        <span className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#1F1B2E] bg-white" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Animated Official PNG */}
                  <motion.div
                    key={active ? `${ch.id}-wave-${waveTick}` : `${ch.id}-idle`}
                    animate={
                      active
                        ? {
                            y: [0, -10, 0, -5, 0],
                            rotate: [0, -6, 6, -3, 0],
                            scale: [1, 1.07, 1.02],
                          }
                        : {
                            y: [0, -5, 0],
                            scaleY: [1, 1.02, 1],
                          }
                    }
                    transition={
                      active
                        ? { duration: 0.65, ease: 'easeInOut' }
                        : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
                    }
                    className="h-24 w-24 sm:h-36 sm:w-36"
                  >
                    <img
                      src={ch.img}
                      alt={ch.title}
                      className="char-sticker h-full w-full object-contain"
                    />
                  </motion.div>

                  <span className="mt-1 font-game text-sm font-bold text-[#1F1B2E] sm:text-base">
                    {ch.name}
                  </span>
                  <span className="text-[10px] font-bold text-[#5C5368] sm:text-xs">
                    {ch.title.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
          {/* Mobile speech bubble below cards for small screens */}
          <div className="mt-2.5 text-center sm:hidden">
            <span className="inline-block rounded-2xl border-2 border-[#1F1B2E] bg-white px-3 py-1 text-xs font-extrabold text-[#1F1B2E]">
              «{CHARACTERS.find((c) => c.id === character)?.greeting}»
            </span>
          </div>
        </div>

        {/* Inputs: Room Code & Team Name */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="room-code" className="mb-1 block font-game text-xs font-bold uppercase text-[#5C5368]">
              2. Código de sala
            </label>
            <input
              id="room-code"
              type="text"
              maxLength={20}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="MATES1"
              className="input-illustrated h-12 w-full rounded-2xl px-4 font-game text-base font-bold uppercase tracking-wider"
            />
          </div>

          <div>
            <label htmlFor="team-name" className="mb-1 block font-game text-xs font-bold uppercase text-[#5C5368]">
              3. Nombre del equipo
            </label>
            <input
              id="team-name"
              type="text"
              maxLength={28}
              value={teamName}
              onChange={(e) => {
                setTeamName(e.target.value);
                setError(null);
              }}
              placeholder="Ej: Los Cuánticos"
              className="input-illustrated h-12 w-full rounded-2xl px-4 font-bold text-base"
            />
          </div>
        </div>

        {/* Exhaust Trail Color Picker */}
        <div>
          <span className="mb-2 block font-game text-xs font-bold uppercase text-[#5C5368]">
            4. Color de estela del cohete
          </span>
          <div className="flex flex-wrap gap-2">
            {TRAIL_COLORS.map((t) => {
              const active = trail === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    astroSound.playClick();
                    setTrail(t.id);
                  }}
                  className={`btn-juicy flex min-h-[42px] items-center gap-2 rounded-xl px-3 text-xs font-bold ${
                    active ? 'bg-[#1B2040] text-[#FFF8EB]' : 'btn-cream'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border-2 border-[#1F1B2E]"
                    style={{
                      background: `linear-gradient(135deg, ${t.colors[0]}, ${t.colors[1]}, ${t.colors[2]})`,
                    }}
                  />
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border-2 border-[#1F1B2E] bg-[#FF6B6B] px-4 py-2.5 text-center font-game text-xs font-bold text-white">
            {error}
          </div>
        )}

        {/* Big Juicy Launch CTA */}
        <button
          type="submit"
          disabled={loading}
          className="btn-juicy btn-gold flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl text-lg font-bold tracking-wide"
        >
          <Rocket className="h-5 w-5" />
          {loading ? 'Abriendo escotilla…' : '¡A LA NAVE!'}
        </button>
      </motion.form>

      {/* Launch Cinematic Overlay */}
      <AnimatePresence>
        {showCinematic && (
          <LaunchCinematic
            characterId={character}
            trailColor={trail}
            teamName={teamName.trim() || 'Tripulación OrbiX'}
            onComplete={finishCinematic}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
