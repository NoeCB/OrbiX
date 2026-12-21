import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Bot,
  Check,
  Copy,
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
  OFFICIAL_ASSETS,
  POWERUP_META,
  Room,
  Team,
  resolveCharacter,
} from '../types/astro';
import { ADMIN_PIN, IS_SUPABASE_CONFIGURED } from '../services/supabaseClient';
import {
  SINGLE_ROOM_CODE,
  adminAdjustPowerup,
  ensureRoom,
  getEvents,
  getTeams,
  kickTeam,
  resetRoom,
  spawnDemoBotTeam,
  subscribeRoom,
  updateRoom,
} from '../services/gameBackend';
import { astroSound } from '../utils/sound';
import { StarMap } from '../components/StarMap';

type EventFilter = 'all' | 'sabotage' | 'progress';

export function AdminPage() {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(
    () => typeof window !== 'undefined' && window.sessionStorage.getItem('orbix_admin_ok') === '1'
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [room, setRoom] = useState<Room | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');
  const [giftOpenFor, setGiftOpenFor] = useState<string | null>(null);
  const [copiedLogs, setCopiedLogs] = useState(false);

  const refresh = useCallback(async () => {
    const [r, t, ev] = await Promise.all([
      ensureRoom(SINGLE_ROOM_CODE),
      getTeams(SINGLE_ROOM_CODE),
      getEvents(SINGLE_ROOM_CODE),
    ]);
    setRoom(r);
    setTeams(t);
    setEvents(ev);
  }, []);

  // Zero-refresh Realtime subscription
  useEffect(() => {
    if (!unlocked) return;
    refresh();
    const unsub = subscribeRoom(SINGLE_ROOM_CODE, refresh);
    return () => unsub();
  }, [unlocked, refresh]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      astroSound.playSuccess();
      setUnlocked(true);
      setPinError(false);
      window.sessionStorage.setItem('orbix_admin_ok', '1');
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
          className="card-cream w-full max-w-sm rounded-[28px] p-6 text-center"
        >
          <img
            src={OFFICIAL_ASSETS.commander}
            alt="Comandante Kepler"
            className="char-sticker mx-auto -mt-20 mb-2 h-28 w-28 object-contain"
          />
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border-2 border-[#1F1B2E] bg-[#7B61FF] px-3 py-0.5 font-game text-[11px] font-bold text-white">
            <Lock className="h-3 w-3" /> Acceso Docente
          </div>
          <h1 className="font-game text-2xl font-bold text-[#1F1B2E]">Estación de Control</h1>
          <p className="mt-1 text-xs font-bold text-[#5C5368]">
            Introduce la contraseña de profesora para continuar.
          </p>
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(false);
            }}
            placeholder="••••"
            autoFocus
            className="input-illustrated mt-4 h-12 w-full rounded-2xl px-4 text-center font-game text-xl font-bold tracking-[0.35em]"
          />
          {pinError && (
            <p className="mt-2 font-game text-xs font-bold text-[#C94242]">
              Contraseña incorrecta.
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-juicy btn-cream h-11 flex-1 rounded-xl text-xs font-bold"
            >
              Volver
            </button>
            <button
              type="submit"
              className="btn-juicy btn-turquoise h-11 flex-1 rounded-xl text-xs font-bold"
            >
              Entrar
            </button>
          </div>
        </form>
      </div>
    );
  }

  const filteredEvents = events.filter((ev) => {
    if (eventFilter === 'all') return true;
    if (eventFilter === 'sabotage') {
      return ev.type === 'sabotage_fired' || ev.type === 'sabotage_blocked';
    }
    return (
      ev.type === 'star_solved' ||
      ev.type === 'team_finished' ||
      ev.type === 'powerup_hyperspace' ||
      ev.type === 'powerup_shield'
    );
  });

  const handleCopyLogs = async () => {
    const text = filteredEvents
      .map(
        (ev) =>
          `[${new Date(ev.created_at).toLocaleTimeString('es-ES')}] (${ev.type}) ${String(ev.payload?.message ?? '')}`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(text || 'Sin eventos registrados.');
      setCopiedLogs(true);
      setTimeout(() => setCopiedLogs(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-7xl flex-col gap-4 px-3 py-4 sm:px-5">
      {/* Header — Retro-Illustrated Control Deck (single shared room) */}
      <header className="card-slate flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#1F1B2E] bg-[#7B61FF]">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="font-game text-xl font-bold text-[#FFF8EB]">
              Estación de Control · OrbiX
            </h1>
            <p className="font-mono text-[11px] font-bold text-[#A5B4FC]">
              {IS_SUPABASE_CONFIGURED ? '● LIVE Supabase Realtime' : '● LIVE Modo Demo Local'} · {teams.length} equipos
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              astroSound.playClick();
              updateRoom(SINGLE_ROOM_CODE, {
                status: room?.status === 'paused' ? 'active' : 'paused',
              });
            }}
            className={`btn-juicy flex h-11 items-center gap-1.5 rounded-xl px-4 text-xs font-bold ${
              room?.status === 'paused' ? 'btn-turquoise' : 'btn-gold'
            }`}
          >
            {room?.status === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            {room?.status === 'paused' ? 'Reanudar' : 'Pausar'}
          </button>

          <button
            type="button"
            onClick={() => {
              astroSound.playClick();
              spawnDemoBotTeam(SINGLE_ROOM_CODE);
            }}
            className="btn-juicy btn-violet flex h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
          >
            <Bot className="h-4 w-4" />
            + Bot
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Reiniciar el progreso de todos los equipos?')) {
                astroSound.playError();
                resetRoom(SINGLE_ROOM_CODE);
              }
            }}
            className="btn-juicy btn-coral flex h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
          >
            <RotateCcw className="h-4 w-4" />
            Reiniciar
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-juicy btn-cream flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4" />
            Lobby
          </button>
        </div>
      </header>

      {/* Main Content: Mini-map + Table + Realtime Console */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_390px]">
        <div className="space-y-4">
          <div className="card-slate rounded-2xl p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="font-game text-sm font-bold text-[#FFD166]">
                Mini-mapa en directo ({teams.length} equipos)
              </span>
              <button
                type="button"
                onClick={refresh}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#A5B4FC]"
              >
                <RefreshCw className="h-3 w-3" /> Sincronizar
              </button>
            </div>
            <StarMap teams={teams} compact />
          </div>

          <div className="card-slate overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-xs">
                <thead className="border-b-2 border-[#2E3668] bg-[#13162E] font-mono text-[10px] uppercase tracking-wider text-[#A5B4FC]">
                  <tr>
                    <th className="px-4 py-3">Equipo / Astronauta</th>
                    <th className="px-3 py-3 text-center">Estrella</th>
                    <th className="px-3 py-3 text-center">Puntos</th>
                    <th className="px-3 py-3 text-center">T. medio</th>
                    <th className="px-3 py-3 text-center">Fallos</th>
                    <th className="px-3 py-3">Chetos</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E3668]">
                  {teams.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center font-bold text-[#A5B4FC]">
                        Aún no hay equipos conectados. Abre otra pestaña o pulsa <strong>+ Bot</strong>.
                      </td>
                    </tr>
                  ) : (
                    teams.map((t) => {
                      const ch = resolveCharacter(t.rocket_skin);
                      const avgSec =
                        t.answered_count > 0
                          ? (t.total_answer_ms / t.answered_count / 1000).toFixed(1) + 's'
                          : '—';
                      return (
                        <tr key={t.id} className="bg-[#1B2040]">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={ch.img}
                                alt={ch.title}
                                className="h-10 w-10 shrink-0 rounded-xl border-2 border-[#1F1B2E] object-contain"
                                style={{ backgroundColor: ch.badgeBg }}
                              />
                              <div>
                                <div className="font-game text-sm font-bold text-[#FFF8EB]">{t.name}</div>
                                <div className="font-mono text-[10px] text-[#A5B4FC]">
                                  {ch.name} ·{' '}
                                  {t.active_effect
                                    ? `¡Bajo ${t.active_effect.type}!`
                                    : t.shield_active
                                      ? 'Escudo activo'
                                      : 'En órbita'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center font-game text-sm font-bold text-[#FFD166]">
                            {t.current_node}/10
                          </td>
                          <td className="px-3 py-2.5 text-center font-game text-sm font-bold text-[#2EC4B6]">
                            {t.score}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono text-[#FFF8EB]">{avgSec}</td>
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`inline-block rounded-lg border-2 border-[#1F1B2E] px-2 py-0.5 font-mono font-bold ${
                                t.errors_count >= 3
                                  ? 'bg-[#FF6B6B] text-white'
                                  : 'bg-[#13162E] text-[#FFF8EB]'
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
                                  className="rounded-md border border-[#3C4682] bg-[#13162E] px-1.5 py-0.5 font-mono text-[10px]"
                                  title={POWERUP_META[p].name}
                                >
                                  {POWERUP_META[p].emoji}{t.powerups[p]}
                                </span>
                              ))}
                            </div>
                            {giftOpenFor === t.id && (
                              <div className="mt-2 flex flex-wrap gap-1 rounded-xl border-2 border-[#3C4682] bg-[#13162E] p-1.5">
                                {ALL_POWERUPS.map((p) => (
                                  <div key={p} className="flex items-center gap-0.5 rounded bg-[#242B54] px-1 py-0.5">
                                    <button
                                      type="button"
                                      onClick={() => adminAdjustPowerup(SINGLE_ROOM_CODE, t.id, p, 'add')}
                                      title={`Regalar ${POWERUP_META[p].name}`}
                                      className="px-1 text-[11px]"
                                    >
                                      +{POWERUP_META[p].emoji}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => adminAdjustPowerup(SINGLE_ROOM_CODE, t.id, p, 'remove')}
                                      title={`Quitar ${POWERUP_META[p].name}`}
                                      className="px-0.5 text-[#FF6B6B]"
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
                                title="Regalar o quitar chetos"
                                className="btn-juicy btn-gold flex h-9 w-9 items-center justify-center rounded-lg"
                              >
                                <Gift className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`¿Expulsar a ${t.name}?`)) {
                                    kickTeam(SINGLE_ROOM_CODE, t.id);
                                  }
                                }}
                                title="Expulsar equipo"
                                className="btn-juicy btn-coral flex h-9 w-9 items-center justify-center rounded-lg"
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

        {/* Realtime Activity & Sabotage Logs Console */}
        <aside className="card-slate flex max-h-[580px] flex-col rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[#2E3668] pb-2.5">
            <span className="flex items-center gap-2 font-game text-sm font-bold text-[#2EC4B6]">
              <Activity className="h-4 w-4" />
              Logs en Tiempo Real
            </span>
            <button
              type="button"
              onClick={handleCopyLogs}
              className="btn-juicy btn-slate flex h-8 items-center gap-1 rounded-lg px-2.5 text-[10px] font-bold"
            >
              {copiedLogs ? <Check className="h-3 w-3 text-[#2EC4B6]" /> : <Copy className="h-3 w-3" />}
              {copiedLogs ? 'Copiado' : 'Copiar'}
            </button>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-1.5">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'sabotage', label: 'Sabotajes' },
              { id: 'progress', label: 'Logros' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEventFilter(tab.id as EventFilter)}
                className={`rounded-lg border-2 py-1 font-game text-[11px] font-bold ${
                  eventFilter === tab.id
                    ? 'border-[#1F1B2E] bg-[#FFD166] text-[#1F1B2E]'
                    : 'border-[#2E3668] bg-[#13162E] text-[#A5B4FC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1 font-mono text-[11px]">
            {filteredEvents.length === 0 ? (
              <p className="text-center font-bold text-[#6E7AB5]">Sin registros en esta vista.</p>
            ) : (
              filteredEvents.map((ev) => {
                const isSab = ev.type === 'sabotage_fired' || ev.type === 'sabotage_blocked';
                return (
                  <div
                    key={ev.id}
                    className={`rounded-xl border-2 px-3 py-2 ${
                      isSab
                        ? 'border-[#FF6B6B] bg-[#361C34] text-[#FFE4E4]'
                        : ev.type === 'star_solved' || ev.type === 'team_finished'
                          ? 'border-[#2EC4B6] bg-[#13323B] text-[#E0FBF7]'
                          : 'border-[#2E3668] bg-[#13162E] text-[#FFF8EB]'
                    }`}
                  >
                    <div className="mb-0.5 flex items-center justify-between text-[9px] font-bold opacity-75">
                      <span>{new Date(ev.created_at).toLocaleTimeString('es-ES')}</span>
                      <span>{ev.type.toUpperCase()}</span>
                    </div>
                    <div className="font-sans text-xs font-bold leading-snug">
                      {String(ev.payload?.message ?? JSON.stringify(ev.payload))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
