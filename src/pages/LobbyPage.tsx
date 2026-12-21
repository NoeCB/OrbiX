import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Rocket,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  ROCKET_SKINS,
  RocketSkin,
  TRAIL_COLORS,
  TrailColor,
} from '../types/astro';
import { joinTeam, normalizeRoomCode } from '../services/gameBackend';
import { IS_SUPABASE_CONFIGURED } from '../services/supabaseClient';
import { astroSound } from '../utils/sound';
import { RocketAvatar } from '../components/RocketAvatar';

export function LobbyPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [roomCode, setRoomCode] = useState(
    () => normalizeRoomCode(searchParams.get('room') || '') || 'MATES1'
  );
  const [teamName, setTeamName] = useState('');
  const [skin, setSkin] = useState<RocketSkin>('retro');
  const [trail, setTrail] = useState<TrailColor>('fire');
  const [muted, setMuted] = useState(() => astroSound.isMuted());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSkinMeta = ROCKET_SKINS.find((s) => s.id === skin)!;
  const selectedTrailMeta = TRAIL_COLORS.find((t) => t.id === trail)!;

  const handleToggleMute = () => {
    setMuted(astroSound.toggleMute());
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(roomCode);
    const cleanName = teamName.trim();

    if (code.length < 2) {
      setError('Introduce un código de sala válido (mín. 2 caracteres).');
      astroSound.playError();
      return;
    }
    if (!cleanName) {
      setError('¡Ponle un nombre épico a vuestro grupo!');
      astroSound.playError();
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await joinTeam(code, {
        name: cleanName,
        rocket_skin: skin,
        trail_color: trail,
      });
      astroSound.playLaunch();
      navigate(`/play/${code}`);
    } catch (err) {
      console.error(err);
      setError('No se pudo conectar a la sala. Revisa la configuración o prueba en Modo Demo.');
      astroSound.playError();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 py-8">
      {/* Top corner controls */}
      <div className="fixed right-4 top-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/75 text-slate-200 backdrop-blur-md active:scale-95"
        >
          {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
        </button>

        <button
          type="button"
          onClick={() => {
            astroSound.playClick();
            navigate('/admin');
          }}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-950/60 px-3 text-xs font-semibold text-violet-200 backdrop-blur-md active:scale-95"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Admin</span>
        </button>
      </div>

      {/* Brand Header */}
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 text-center"
      >
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          1.º a 4.º ESO · Multijugador en Tiempo Real
        </div>
        <h1 className="font-orbitron text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          ASTRO<span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300 bg-clip-text text-transparent">-ESO</span>
        </h1>
        <p className="mt-2 max-w-lg text-sm text-slate-300 sm:text-base">
          Álgebra, criptogramas, lógica y sabotajes espaciales entre equipos en directo.
        </p>

        <div className="mt-2.5 flex items-center justify-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold ${
              IS_SUPABASE_CONFIGURED
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-400/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            {IS_SUPABASE_CONFIGURED ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {IS_SUPABASE_CONFIGURED
              ? 'Conectado a Supabase Realtime'
              : 'Modo Demo Local activo (BroadcastChannel entre pestañas)'}
          </span>
        </div>
      </motion.div>

      {/* Main Split Card */}
      <motion.form
        onSubmit={handleLaunch}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="glass-panel neon-border-cyan grid w-full max-w-4xl grid-cols-1 gap-6 rounded-3xl p-5 sm:p-7 lg:grid-cols-[1.15fr_0.85fr]"
      >
        {/* Left: Form & Customization */}
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="room-code" className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Código de sala
              </label>
              <input
                id="room-code"
                type="text"
                maxLength={20}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="MATES1"
                className="h-12 w-full rounded-2xl border border-cyan-400/35 bg-slate-950/80 px-4 font-orbitron text-base font-bold uppercase tracking-wider text-white placeholder:text-slate-500 focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>

            <div>
              <label htmlFor="team-name" className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-violet-300">
                Nombre del grupo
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
                className="h-12 w-full rounded-2xl border border-violet-400/35 bg-slate-950/80 px-4 font-heading text-base font-semibold text-white placeholder:text-slate-500 focus:border-violet-300 focus:outline-none focus:ring-2 focus:ring-violet-400/25"
              />
            </div>
          </div>

          {/* 5 SVG Skins Selector */}
          <div>
            <span className="mb-2 block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Skin del cohete ({ROCKET_SKINS.length} diseños)
            </span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {ROCKET_SKINS.map((s) => {
                const active = skin === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      astroSound.playClick();
                      setSkin(s.id);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-2 text-center transition-all active:scale-95 ${
                      active
                        ? 'border-cyan-300 bg-cyan-500/20 shadow-[0_0_20px_-6px_rgba(34,211,238,0.65)]'
                        : 'border-slate-700/80 bg-slate-900/60 hover:border-slate-500'
                    }`}
                  >
                    <RocketAvatar skin={s.id} trail={trail} size={44} withTrail={false} />
                    <span className="line-clamp-1 font-heading text-[10px] font-bold text-slate-100">
                      {s.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exhaust Trail Selector */}
          <div>
            <span className="mb-2 block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Color de estela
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
                    className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all active:scale-95 ${
                      active
                        ? 'border-white bg-slate-800 text-white'
                        : 'border-slate-700/80 bg-slate-900/60 text-slate-300'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${t.colors[0]}, ${t.colors[1]}, ${t.colors[2]})`,
                        boxShadow: active ? `0 0 10px ${t.glow}` : undefined,
                      }}
                    />
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/45 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 font-orbitron text-base font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_0_32px_-4px_rgba(34,211,238,0.65)] transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            <Rocket className="h-5 w-5" />
            {loading ? 'Encendiendo motores…' : 'DESPEGAR'}
          </button>
        </div>

        {/* Right: Live Animated Rocket Preview Stage */}
        <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-700/70 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.16),rgba(7,11,25,0.92)_72%)] p-6 text-center">
          <div className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-cyan-400/20" />
          <motion.div
            animate={{ y: [-8, 8, -8], rotate: [-2, 2, -2] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10"
          >
            <RocketAvatar skin={skin} trail={trail} size={156} withTrail />
          </motion.div>
          <div className="relative z-10 mt-3">
            <div className="font-orbitron text-lg font-bold text-white">
              {teamName.trim() || 'Tu Tripulación'}
            </div>
            <div className="mt-0.5 font-mono text-xs text-cyan-300">
              {selectedSkinMeta.name} · {selectedTrailMeta.name}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {selectedSkinMeta.tagline} · Sala {normalizeRoomCode(roomCode) || 'MATES1'}
            </p>
          </div>
        </div>
      </motion.form>
    </div>
  );
}
