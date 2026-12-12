import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  Clock,
  Edit3,
  MapPin,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  TennisMatch,
  TennisPlayer,
  TennisSurface,
  TennisTournament,
} from '../../types';
import {
  TENNIS_SURFACE_META,
} from '../../data/tennisSeedData';
import { formatItalianDate } from '../MatchHistoryView';

interface TennisHistoryViewProps {
  matches: TennisMatch[];
  players: TennisPlayer[];
  tournaments: TennisTournament[];
  onEditMatch: (m: TennisMatch) => void;
  onDeleteMatch: (matchId: string) => void;
  onLoadSampleMatches: () => void;
}

export const TennisHistoryView: React.FC<TennisHistoryViewProps> = ({
  matches,
  players,
  tournaments,
  onEditMatch,
  onDeleteMatch,
  onLoadSampleMatches,
}) => {
  const [search, setSearch] = useState('');
  const [filterTourId, setFilterTourId] = useState('ALL');
  const [filterSurface, setFilterSurface] = useState<TennisSurface | 'ALL'>('ALL');
  const [filterPlayerId, setFilterPlayerId] = useState('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const playerMap = useMemo(() => {
    const map = new Map<string, TennisPlayer>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  const favoriteIds = useMemo(
    () => new Set(players.filter((p) => p.isFavorite).map((p) => p.id)),
    [players]
  );

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (Boolean(a.isFavorite) !== Boolean(b.isFavorite)) {
        return a.isFavorite ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'it');
    });
  }, [players]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...matches]
      .filter((m) => {
        if (filterTourId !== 'ALL' && m.tournamentId !== filterTourId) return false;
        if (filterSurface !== 'ALL' && m.surface !== filterSurface) return false;
        if (filterPlayerId === 'FAVORITES') {
          if (
            !favoriteIds.has(m.player1Id) &&
            !favoriteIds.has(m.player2Id)
          ) {
            return false;
          }
        } else if (
          filterPlayerId !== 'ALL' &&
          m.player1Id !== filterPlayerId &&
          m.player2Id !== filterPlayerId
        ) {
          return false;
        }
        if (!q) return true;
        return (
          m.player1Name.toLowerCase().includes(q) ||
          m.player2Name.toLowerCase().includes(q) ||
          m.tournamentName.toLowerCase().includes(q) ||
          m.round.toLowerCase().includes(q) ||
          (m.court || '').toLowerCase().includes(q) ||
          (m.notes || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [matches, search, filterTourId, filterSurface, filterPlayerId, favoriteIds]);

  return (
    <div className="space-y-5 pb-12">
      {/* Filters Bar */}
      <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca tennista, torneo, turno, campo o nota..."
              className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300">
            🎾 {filtered.length} incontri trovati
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={filterTourId}
            onChange={(e) => setFilterTourId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          >
            <option value="ALL">🏆 Tutti i Tornei</option>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {TENNIS_SURFACE_META[t.surface].emoji} {t.name}
              </option>
            ))}
          </select>

          <select
            value={filterSurface}
            onChange={(e) => setFilterSurface(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          >
            <option value="ALL">🌍 Tutte le Superfici</option>
            {(Object.keys(TENNIS_SURFACE_META) as TennisSurface[]).map((sk) => (
              <option key={sk} value={sk}>
                {TENNIS_SURFACE_META[sk].emoji} {TENNIS_SURFACE_META[sk].label}
              </option>
            ))}
          </select>

          <select
            value={filterPlayerId}
            onChange={(e) => setFilterPlayerId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          >
            <option value="ALL">👤 Tutti i Tennisti</option>
            <option value="FAVORITES">⭐ Solo Tennisti Preferiti</option>
            {sortedPlayers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.isFavorite ? '⭐ ' : ''}
                {p.countryFlag} {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Matches List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-studio-card border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 mx-auto flex items-center justify-center text-3xl">
            🎾
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white">
            {matches.length === 0
              ? 'Archivio Tennis pronto per il primo incontro!'
              : 'Nessun incontro corrisponde ai filtri selezionati'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {matches.length === 0
              ? 'Registra la tua prima partita di tennis dalla scheda "Nuova Partita" oppure compila direttamente il Tabellone di un torneo!'
              : 'Prova a cambiare torneo, superficie o tennista nei filtri qui sopra.'}
          </p>
          {matches.length === 0 && (
            <button
              type="button"
              onClick={onLoadSampleMatches}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-xs font-extrabold border border-slate-200 dark:border-slate-700 transition cursor-pointer"
            >
              Carica 2 finali Slam di esempio (Sinner / Alcaraz)
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => {
            const sm = TENNIS_SURFACE_META[m.surface];
            const p1 = playerMap.get(m.player1Id);
            const p2 = playerMap.get(m.player2Id);
            const isP1Win = m.winnerId === m.player1Id;
            const isP2Win = m.winnerId === m.player2Id;

            return (
              <div
                key={m.id}
                className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs hover:border-emerald-500/60 transition"
              >
                {/* Header Meta Strip */}
                <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] ${sm.badgeClass}`}
                    >
                      {sm.emoji} {sm.label}
                    </span>
                    <span className="font-black text-slate-900 dark:text-white">
                      {m.tournamentName}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700 text-[11px] font-bold">
                      {m.round}
                    </span>
                    {m.discipline === 'doubles' && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-black">
                        👥 DOPPIO
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-slate-500 font-medium capitalize">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatItalianDate(m.date)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {m.rating && m.rating > 0 ? (
                      <div className="flex items-center gap-0.5 text-amber-400 mr-1">
                        {Array.from({ length: m.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onEditMatch(m)}
                      className="px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-700 hover:bg-emerald-600 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Modifica
                    </button>
                    {confirmDeleteId === m.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMatch(m.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Elimina
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(m.id)}
                        className="p-1.5 rounded-lg bg-slate-200/70 dark:bg-slate-700 hover:bg-rose-600 hover:text-white text-slate-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Broadcast Tennis Scoreboard Table */}
                <div className="p-5">
                  <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-2.5 border border-slate-800">
                    {/* Player 1 Row */}
                    <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl">{p1?.countryFlag || '🎾'}</span>
                        {m.player1Seed && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 text-[10px] font-black">
                            [{m.player1Seed}]
                          </span>
                        )}
                        <span
                          className={`text-base sm:text-lg font-black truncate ${
                            isP1Win ? 'text-emerald-400' : 'text-slate-300'
                          }`}
                        >
                          {m.player1Name}
                          {m.player1PartnerName ? ` / ${m.player1PartnerName}` : ''}
                        </span>
                        {isP1Win && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
                            ✓ VINCITORE
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {m.outcome === 'WO' ? (
                          <span className="text-xs font-black text-amber-400">
                            {isP1Win ? 'W/O' : '-'}
                          </span>
                        ) : (
                          m.sets.map((s, idx) => (
                            <span
                              key={idx}
                              className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg font-black tabular-nums ${
                                s.p1 > s.p2
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {s.p1}
                              {s.tiebreakP1 !== undefined &&
                                s.tiebreakP2 !== undefined && (
                                  <sup className="text-[10px] ml-0.5 opacity-80">
                                    {s.tiebreakP1}
                                  </sup>
                                )}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Player 2 Row */}
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl">{p2?.countryFlag || '🎾'}</span>
                        {m.player2Seed && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 text-[10px] font-black">
                            [{m.player2Seed}]
                          </span>
                        )}
                        <span
                          className={`text-base sm:text-lg font-black truncate ${
                            isP2Win ? 'text-emerald-400' : 'text-slate-300'
                          }`}
                        >
                          {m.player2Name}
                          {m.player2PartnerName ? ` / ${m.player2PartnerName}` : ''}
                        </span>
                        {isP2Win && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
                            ✓ VINCITORE
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {m.outcome === 'WO' ? (
                          <span className="text-xs font-black text-amber-400">
                            {isP2Win ? 'W/O' : '-'}
                          </span>
                        ) : (
                          m.sets.map((s, idx) => (
                            <span
                              key={idx}
                              className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg font-black tabular-nums ${
                                s.p2 > s.p1
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {s.p2}
                              {s.tiebreakP1 !== undefined &&
                                s.tiebreakP2 !== undefined && (
                                  <sup className="text-[10px] ml-0.5 opacity-80">
                                    {s.tiebreakP2}
                                  </sup>
                                )}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Stats, Court, Attendance & Notes Footer */}
                  {(m.stats || m.court || m.attendance || m.notes) && (
                    <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex flex-wrap items-center gap-3">
                        {m.stats?.duration && (
                          <span className="inline-flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200">
                            <Clock className="w-3.5 h-3.5 text-emerald-500" />
                            {m.stats.duration}
                          </span>
                        )}
                        {(m.stats?.p1Aces !== undefined ||
                          m.stats?.p2Aces !== undefined) && (
                          <span className="inline-flex items-center gap-1 font-bold">
                            <Activity className="w-3.5 h-3.5 text-amber-500" />
                            Ace: {m.stats?.p1Aces ?? 0} - {m.stats?.p2Aces ?? 0}
                          </span>
                        )}
                        {(m.stats?.p1Winners !== undefined ||
                          m.stats?.p2Winners !== undefined) && (
                          <span className="font-bold">
                            Vincenti: {m.stats?.p1Winners ?? 0} -{' '}
                            {m.stats?.p2Winners ?? 0}
                          </span>
                        )}
                        {m.court && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                            {m.court}
                          </span>
                        )}
                        {m.attendance && m.attendance > 0 && (
                          <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                            <Users className="w-3.5 h-3.5 text-sky-500" />
                            {m.attendance.toLocaleString('it-IT')} spettatori
                          </span>
                        )}
                      </div>
                      {m.notes && (
                        <p className="italic font-medium text-slate-700 dark:text-slate-300">
                          “{m.notes}”
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
