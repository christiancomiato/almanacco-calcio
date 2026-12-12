import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Edit3,
  Plus,
  Star,
  Swords,
  Trash2,
  Trophy,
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
  formatTennisScoreLine,
  TENNIS_CATEGORY_META,
  TENNIS_COUNTRY_PRESETS,
  TENNIS_SURFACE_META,
} from '../../data/tennisSeedData';
import { formatItalianDate } from '../MatchHistoryView';

interface TennisStatsAndPlayersViewProps {
  mode: 'stats' | 'players';
  matches: TennisMatch[];
  players: TennisPlayer[];
  tournaments: TennisTournament[];
  onSavePlayer: (player: TennisPlayer) => void;
  onDeletePlayer: (playerId: string) => void;
  onDeleteTournament: (tournamentId: string) => void;
}

export const TennisStatsAndPlayersView: React.FC<
  TennisStatsAndPlayersViewProps
> = ({
  mode,
  matches,
  players,
  tournaments,
  onSavePlayer,
  onDeletePlayer,
  onDeleteTournament,
}) => {
  const [statsSubTab, setStatsSubTab] = useState<'ranking' | 'h2h'>('ranking');
  const [filterSurface, setFilterSurface] = useState<TennisSurface | 'ALL'>('ALL');

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (Boolean(a.isFavorite) !== Boolean(b.isFavorite)) {
        return a.isFavorite ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'it');
    });
  }, [players]);

  const [h2hAId, setH2hAId] = useState(sortedPlayers[0]?.id || '');
  const [h2hBId, setH2hBId] = useState(
    sortedPlayers[1]?.id || sortedPlayers[0]?.id || ''
  );

  // Add/Edit Player State
  const [newName, setNewName] = useState('');
  const [newCountryIdx, setNewCountryIdx] = useState(0);
  const [newTour, setNewTour] = useState<'ATP' | 'WTA'>('ATP');
  const [newHand, setNewHand] = useState<'right' | 'left'>('right');
  const [newBackhand, setNewBackhand] = useState<'one' | 'two'>('two');

  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const playerMap = useMemo(() => {
    const map = new Map<string, TennisPlayer>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  // Compute Leaderboard & Surface Stats
  const playerLeaderboard = useMemo(() => {
    interface Row {
      playerId: string;
      name: string;
      flag: string;
      isFavorite: boolean;
      wins: number;
      losses: number;
      titles: number;
      aces: number;
      clayW: number;
      clayL: number;
      grassW: number;
      grassL: number;
      hardW: number;
      hardL: number;
    }

    const map = new Map<string, Row>();
    const ensure = (id: string, fallbackName: string): Row => {
      if (!map.has(id)) {
        const pl = playerMap.get(id);
        map.set(id, {
          playerId: id,
          name: pl?.name || fallbackName,
          flag: pl?.countryFlag || '🎾',
          isFavorite: Boolean(pl?.isFavorite),
          wins: 0,
          losses: 0,
          titles: 0,
          aces: 0,
          clayW: 0,
          clayL: 0,
          grassW: 0,
          grassL: 0,
          hardW: 0,
          hardL: 0,
        });
      }
      return map.get(id)!;
    };

    for (const m of matches) {
      if (filterSurface !== 'ALL' && m.surface !== filterSurface) continue;
      const r1 = ensure(m.player1Id, m.player1Name);
      const r2 = ensure(m.player2Id, m.player2Name);

      r1.aces += m.stats?.p1Aces || 0;
      r2.aces += m.stats?.p2Aces || 0;

      if (m.winnerId === m.player1Id) {
        r1.wins += 1;
        r2.losses += 1;
        if (m.round.toLowerCase() === 'finale') r1.titles += 1;
        if (m.surface === 'clay') {
          r1.clayW += 1;
          r2.clayL += 1;
        } else if (m.surface === 'grass') {
          r1.grassW += 1;
          r2.grassL += 1;
        } else {
          r1.hardW += 1;
          r2.hardL += 1;
        }
      } else if (m.winnerId === m.player2Id) {
        r2.wins += 1;
        r1.losses += 1;
        if (m.round.toLowerCase() === 'finale') r2.titles += 1;
        if (m.surface === 'clay') {
          r2.clayW += 1;
          r1.clayL += 1;
        } else if (m.surface === 'grass') {
          r2.grassW += 1;
          r1.grassL += 1;
        } else {
          r2.hardW += 1;
          r1.hardL += 1;
        }
      }
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.titles - a.titles ||
        b.wins - a.wins ||
        a.losses - b.losses ||
        a.name.localeCompare(b.name, 'it')
    );
  }, [matches, filterSurface, playerMap]);

  // Compute Head-to-Head with Surface Breakdown!
  const h2hData = useMemo(() => {
    const h2hMatches = matches
      .filter(
        (m) =>
          (m.player1Id === h2hAId && m.player2Id === h2hBId) ||
          (m.player1Id === h2hBId && m.player2Id === h2hAId)
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    const bySurface: Record<
      TennisSurface,
      { winsA: number; winsB: number }
    > = {
      clay: { winsA: 0, winsB: 0 },
      grass: { winsA: 0, winsB: 0 },
      hard: { winsA: 0, winsB: 0 },
      indoor: { winsA: 0, winsB: 0 },
    };

    let winsA = 0;
    let winsB = 0;

    for (const m of h2hMatches) {
      if (m.winnerId === h2hAId) {
        winsA += 1;
        bySurface[m.surface].winsA += 1;
      } else if (m.winnerId === h2hBId) {
        winsB += 1;
        bySurface[m.surface].winsB += 1;
      }
    }

    return { h2hMatches, winsA, winsB, bySurface };
  }, [matches, h2hAId, h2hBId]);

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const country =
      TENNIS_COUNTRY_PRESETS[newCountryIdx] || TENNIS_COUNTRY_PRESETS[0];
    onSavePlayer({
      id: `tp-${Date.now()}`,
      name: newName.trim(),
      countryCode: country.code,
      countryFlag: country.flag,
      tour: newTour,
      hand: newHand,
      backhand: newBackhand,
      isFavorite: false,
    });
    setNewName('');
  };

  if (mode === 'players') {
    return (
      <div className="space-y-8 pb-12">
        {/* 1. PLAYERS ROSTER & FAVORITES */}
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-500" />
                Anagrafica Tennisti & Preferiti ({players.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aggiungi nuovi tennisti, modifica i nomi e clicca la stellina ⭐ per tenere i tuoi preferiti sempre in cima!
              </p>
            </div>

            <form
              onSubmit={handleAddPlayer}
              className="flex flex-wrap items-center gap-2 bg-slate-50 dark:bg-slate-800/70 p-2 rounded-2xl border border-slate-200 dark:border-slate-700"
            >
              <select
                value={newCountryIdx}
                onChange={(e) => setNewCountryIdx(Number(e.target.value))}
                className="px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                {TENNIS_COUNTRY_PRESETS.map((c, i) => (
                  <option key={c.code} value={i}>
                    {c.flag} {c.code}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome e Cognome tennista..."
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              />
              <select
                value={newTour}
                onChange={(e) => setNewTour(e.target.value as 'ATP' | 'WTA')}
                className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                <option value="ATP">ATP</option>
                <option value="WTA">WTA</option>
              </select>
              <select
                value={newHand}
                onChange={(e) => setNewHand(e.target.value as 'right' | 'left')}
                className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                <option value="right">Destro</option>
                <option value="left">Mancino</option>
              </select>
              <select
                value={newBackhand}
                onChange={(e) =>
                  setNewBackhand(e.target.value as 'one' | 'two')
                }
                className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                <option value="two">Rovescio 2 mani</option>
                <option value="one">Rovescio 1 mano</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Aggiungi
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {sortedPlayers.map((pl) => {
              const isEd = editingPlayerId === pl.id;
              return (
                <div
                  key={pl.id}
                  className={`p-3.5 rounded-xl border transition ${
                    pl.isFavorite
                      ? 'border-amber-400/60 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                  }`}
                >
                  {isEd ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editName.trim()) {
                            onSavePlayer({ ...pl, name: editName.trim() });
                            setEditingPlayerId(null);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-500 bg-white dark:bg-slate-900 text-xs font-black"
                        autoFocus
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingPlayerId(null)}
                          className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-xs font-bold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editName.trim()) {
                              onSavePlayer({ ...pl, name: editName.trim() });
                            }
                            setEditingPlayerId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl shrink-0">
                          {pl.countryFlag}
                        </span>
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                            {pl.name}
                          </div>
                          <div className="text-[10px] font-bold text-slate-500">
                            {pl.tour || 'ATP'} •{' '}
                            {pl.hand === 'left' ? 'Mancino' : 'Destro'} • Rov.{' '}
                            {pl.backhand === 'one' ? '1 mano' : '2 mani'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onSavePlayer({ ...pl, isFavorite: !pl.isFavorite })
                          }
                          className={`p-1 rounded-lg cursor-pointer ${
                            pl.isFavorite
                              ? 'text-amber-400'
                              : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'
                          }`}
                          title="Segna come Tennista Preferito"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              pl.isFavorite ? 'fill-current' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlayerId(pl.id);
                            setEditName(pl.name);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-sky-500 cursor-pointer"
                          title="Modifica nome"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlayer(pl.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Elimina tennista"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. TOURNAMENTS & HALL OF FAME */}
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            Tornei Tennis & Albo d&apos;Oro ({tournaments.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tournaments.map((t) => {
              const sm = TENNIS_SURFACE_META[t.surface];
              const cm = TENNIS_CATEGORY_META[t.category];
              const hofEntries = Object.values(t.hallOfFame || {});
              return (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black mb-1 ${sm.badgeClass}`}
                      >
                        {sm.emoji} {sm.label} • {cm.shortLabel}
                      </span>
                      <div className="font-black text-base text-slate-900 dark:text-white">
                        {t.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {t.location} • Al meglio dei {t.bestOf} set
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTournament(t.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Elimina torneo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {hofEntries.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1 text-xs">
                      <div className="text-[10px] font-extrabold uppercase text-amber-600 dark:text-amber-400">
                        Albo d&apos;Oro Registrato:
                      </div>
                      {hofEntries.map((h) => {
                        const wp = playerMap.get(h.winnerPlayerId);
                        return (
                          <div
                            key={h.season}
                            className="font-bold text-slate-700 dark:text-slate-200"
                          >
                            🏆 {h.season}: {wp?.countryFlag} {wp?.name || 'Vincitore'}
                            {h.finalScoreText ? ` (${h.finalScoreText})` : ''}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // STATS & H2H MODE
  return (
    <div className="space-y-6 pb-12">
      <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setStatsSubTab('ranking')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 cursor-pointer ${
              statsSubTab === 'ranking'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Award className="w-4 h-4" />
            Classifica Vittorie, Titoli & Superfici
          </button>
          <button
            type="button"
            onClick={() => setStatsSubTab('h2h')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 cursor-pointer ${
              statsSubTab === 'h2h'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Swords className="w-4 h-4" />
            Testa a Testa (H2H per Superficie)
          </button>
        </div>

        {statsSubTab === 'ranking' && (
          <select
            value={filterSurface}
            onChange={(e) => setFilterSurface(e.target.value as any)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          >
            <option value="ALL">🌍 Tutte le Superfici</option>
            {(Object.keys(TENNIS_SURFACE_META) as TennisSurface[]).map((sk) => (
              <option key={sk} value={sk}>
                {TENNIS_SURFACE_META[sk].emoji} Solo {TENNIS_SURFACE_META[sk].label}
              </option>
            ))}
          </select>
        )}
      </div>

      {statsSubTab === 'ranking' ? (
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          {playerLeaderboard.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              Registra almeno una partita di tennis per generare la classifica vittorie, titoli e statistiche per superficie!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Tennista</th>
                    <th className="py-3 px-3 text-center bg-amber-500/10 text-amber-700 dark:text-amber-300">
                      🏆 Titoli
                    </th>
                    <th className="py-3 px-3 text-center bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                      Vittorie
                    </th>
                    <th className="py-3 px-3 text-center">Sconfitte</th>
                    <th className="py-3 px-3 text-center">% Win</th>
                    <th className="py-3 px-3 text-center">🟠 Terra</th>
                    <th className="py-3 px-3 text-center">🟢 Erba</th>
                    <th className="py-3 px-3 text-center">🔵 Cemento</th>
                    <th className="py-3 px-3 text-center">⚡ Ace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {playerLeaderboard.map((row, idx) => {
                    const tot = row.wins + row.losses;
                    const pct = tot > 0 ? Math.round((row.wins / tot) * 100) : 0;
                    return (
                      <tr
                        key={row.playerId}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                      >
                        <td className="py-3 px-4 text-center font-black text-xs text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-extrabold text-slate-900 dark:text-white">
                          <span className="mr-2">{row.flag}</span>
                          {row.isFavorite && (
                            <span className="mr-1 text-amber-400">⭐</span>
                          )}
                          {row.name}
                        </td>
                        <td className="py-3 px-3 text-center bg-amber-500/5 font-black text-amber-600 dark:text-amber-400 tabular-nums">
                          {row.titles > 0 ? row.titles : '-'}
                        </td>
                        <td className="py-3 px-3 text-center bg-emerald-500/5 font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.wins}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-rose-500 tabular-nums">
                          {row.losses}
                        </td>
                        <td className="py-3 px-3 text-center font-black tabular-nums">
                          {pct}%
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold tabular-nums text-orange-600 dark:text-orange-400">
                          {row.clayW}-{row.clayL}
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {row.grassW}-{row.grassL}
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold tabular-nums text-sky-600 dark:text-sky-400">
                          {row.hardW}-{row.hardL}
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold tabular-nums text-slate-500">
                          {row.aces > 0 ? row.aces : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* HEAD-TO-HEAD PER SUPERFICIE */
        <div className="space-y-5">
          <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-11 gap-5 items-center">
              <div className="md:col-span-4">
                <select
                  value={h2hAId}
                  onChange={(e) => setH2hAId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-black"
                >
                  {sortedPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.isFavorite ? '⭐ ' : ''}
                      {p.countryFlag} {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 text-center">
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Bilancio Testa a Testa
                </div>
                <div className="mt-1 flex items-center justify-center gap-4">
                  <span className="text-4xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {h2hData.winsA}
                  </span>
                  <span className="text-xl font-black text-slate-400">-</span>
                  <span className="text-4xl font-black text-sky-600 dark:text-sky-400 tabular-nums">
                    {h2hData.winsB}
                  </span>
                </div>
              </div>

              <div className="md:col-span-4">
                <select
                  value={h2hBId}
                  onChange={(e) => setH2hBId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-black"
                >
                  {sortedPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.isFavorite ? '⭐ ' : ''}
                      {p.countryFlag} {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Surface Breakdown Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              {(Object.keys(TENNIS_SURFACE_META) as TennisSurface[]).map((sk) => {
                const sm = TENNIS_SURFACE_META[sk];
                const rec = h2hData.bySurface[sk];
                return (
                  <div
                    key={sk}
                    className={`p-3 rounded-2xl text-center ${sm.badgeClass}`}
                  >
                    <div className="text-xs font-extrabold">
                      {sm.emoji} {sm.label}
                    </div>
                    <div className="text-2xl font-black tabular-nums mt-1">
                      {rec.winsA} - {rec.winsB}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {h2hData.h2hMatches.length === 0 ? (
            <div className="bg-white dark:bg-studio-card border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-400">
              Nessun precedente registrato in archivio tra questi due tennisti.
            </div>
          ) : (
            <div className="bg-white dark:bg-studio-card border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 px-2">
                Tutti i Precedenti ({h2hData.h2hMatches.length})
              </div>
              {h2hData.h2hMatches.map((m) => {
                const sm = TENNIS_SURFACE_META[m.surface];
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full font-extrabold ${sm.badgeClass}`}>
                        {sm.emoji} {sm.shortLabel}
                      </span>
                      <span className="font-bold">{formatItalianDate(m.date)}</span>
                      <span>•</span>
                      <span className="font-extrabold text-slate-700 dark:text-slate-200">
                        {m.tournamentName} ({m.round})
                      </span>
                    </div>
                    <div className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <span
                        className={
                          m.winnerId === m.player1Id ? 'text-emerald-600 dark:text-emerald-400' : ''
                        }
                      >
                        {m.player1Name}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white tabular-nums">
                        {formatTennisScoreLine(m.sets, m.outcome)}
                      </span>
                      <span
                        className={
                          m.winnerId === m.player2Id ? 'text-emerald-600 dark:text-emerald-400' : ''
                        }
                      >
                        {m.player2Name}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
