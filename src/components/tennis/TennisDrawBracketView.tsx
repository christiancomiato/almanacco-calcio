import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronRight,
  Crown,
  Edit3,
  GitMerge,
  MapPin,
  Plus,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  TennisDrawTie,
  TennisMatch,
  TennisPlayer,
  TennisRoundType,
  TennisSetScore,
  TennisSurface,
  TennisTournament,
  TennisTournamentCategory,
} from '../../types';
import {
  computeTennisWinnerFromSets,
  formatTennisScoreLine,
  TENNIS_CATEGORY_META,
  TENNIS_ROUND_META,
  TENNIS_SURFACE_META,
} from '../../data/tennisSeedData';

interface TennisDrawBracketViewProps {
  tournaments: TennisTournament[];
  players: TennisPlayer[];
  matches: TennisMatch[];
  selectedTournamentId: string;
  onSelectTournamentId: (id: string) => void;
  onSaveTournament: (t: TennisTournament) => void;
  onUpsertMatch: (m: TennisMatch) => void;
  onOpenMatchInEditor: (m: TennisMatch) => void;
}

const CANONICAL_ROUNDS: TennisRoundType[] = ['R32', 'R16', 'QF', 'SF', 'F'];

export const TennisDrawBracketView: React.FC<TennisDrawBracketViewProps> = ({
  tournaments,
  players,
  matches,
  selectedTournamentId,
  onSelectTournamentId,
  onSaveTournament,
  onUpsertMatch,
  onOpenMatchInEditor,
}) => {
  const tournament = useMemo(
    () =>
      tournaments.find((t) => t.id === selectedTournamentId) || tournaments[0],
    [tournaments, selectedTournamentId]
  );

  const [season, setSeason] = useState(tournament?.season || '2026');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Create Tournament Form State
  const [newName, setNewName] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newSurface, setNewSurface] = useState<TennisSurface>('clay');
  const [newCategory, setNewCategory] =
    useState<TennisTournamentCategory>('masters_1000');
  const [newBestOf, setNewBestOf] = useState<3 | 5>(3);
  const [newSeason, setNewSeason] = useState('2026');
  const [newDrawRounds, setNewDrawRounds] = useState<TennisRoundType[]>([
    'R16',
    'QF',
    'SF',
    'F',
  ]);

  const playerMap = useMemo(() => {
    const map = new Map<string, TennisPlayer>();
    for (const p of players) map.set(p.id, p);
    return map;
  }, [players]);

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (Boolean(a.isFavorite) !== Boolean(b.isFavorite)) {
        return a.isFavorite ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'it');
    });
  }, [players]);

  const activeRounds: TennisRoundType[] = useMemo(() => {
    if (!tournament) return ['R16', 'QF', 'SF', 'F'];
    const base =
      tournament.drawRounds && tournament.drawRounds.length > 0
        ? tournament.drawRounds
        : (['R16', 'QF', 'SF', 'F'] as TennisRoundType[]);
    return CANONICAL_ROUNDS.filter((r) => base.includes(r));
  }, [tournament]);

  // Synchronize bracket ties with saved TennisMatches
  const drawTies = useMemo(() => {
    if (!tournament) return [];
    const savedList = tournament.brackets?.[season] || [];
    const savedMap = new Map<string, TennisDrawTie>();
    for (const t of savedList) savedMap.set(t.id, t);

    const matchByTieId = new Map<string, TennisMatch>();
    const matchById = new Map<string, TennisMatch>();
    for (const m of matches) {
      matchById.set(m.id, m);
      if (m.bracketTieId) matchByTieId.set(m.bracketTieId, m);
    }

    const ties: TennisDrawTie[] = [];
    for (const r of activeRounds) {
      const count = TENNIS_ROUND_META[r].tiesCount;
      for (let i = 0; i < count; i++) {
        const tieId = `ttie-${tournament.id}-${season}-${r}-${i}`;
        const saved = savedMap.get(tieId);
        const linkedMatch =
          (saved?.matchId && matchById.get(saved.matchId)) ||
          matchByTieId.get(tieId);

        const sets =
          linkedMatch && linkedMatch.sets.length > 0
            ? linkedMatch.sets
            : saved?.sets || [];
        const p1Id = linkedMatch?.player1Id || saved?.player1Id || '';
        const p2Id = linkedMatch?.player2Id || saved?.player2Id || '';
        const autoWinner =
          linkedMatch?.winnerId ||
          saved?.winnerId ||
          computeTennisWinnerFromSets(sets, tournament.bestOf, p1Id, p2Id);

        ties.push({
          id: tieId,
          round: r,
          slotIndex: i,
          player1Id: p1Id,
          player1Seed: linkedMatch?.player1Seed ?? saved?.player1Seed,
          player2Id: p2Id,
          player2Seed: linkedMatch?.player2Seed ?? saved?.player2Seed,
          sets,
          outcome: linkedMatch?.outcome || saved?.outcome || 'NORMAL',
          winnerId: autoWinner,
          matchId: linkedMatch?.id || saved?.matchId,
        });
      }
    }
    return ties;
  }, [tournament, season, activeRounds, matches]);

  if (!tournament) return null;

  const surfaceMeta = TENNIS_SURFACE_META[tournament.surface];
  const catMeta = TENNIS_CATEGORY_META[tournament.category];

  const persistDraw = (updatedTies: TennisDrawTie[], syncMatch?: TennisMatch) => {
    const map = new Map<string, TennisDrawTie>();
    for (const t of updatedTies) map.set(t.id, { ...t });

    // Auto-advance winners to next round (binary tree)
    for (let rIdx = 0; rIdx < activeRounds.length - 1; rIdx++) {
      const currR = activeRounds[rIdx];
      const nextR = activeRounds[rIdx + 1];
      const currTies = updatedTies
        .filter((t) => t.round === currR)
        .sort((a, b) => a.slotIndex - b.slotIndex);
      const nextTies = updatedTies
        .filter((t) => t.round === nextR)
        .sort((a, b) => a.slotIndex - b.slotIndex);

      if (currTies.length === nextTies.length * 2) {
        for (let i = 0; i < currTies.length; i++) {
          const tie = map.get(currTies[i].id)!;
          const winnerId =
            tie.winnerId ||
            computeTennisWinnerFromSets(
              tie.sets,
              tournament.bestOf,
              tie.player1Id,
              tie.player2Id
            );
          if (!winnerId) continue;
          const nextSlotIdx = Math.floor(i / 2);
          const isFirst = i % 2 === 0;
          const nextTieId = nextTies[nextSlotIdx]?.id;
          if (!nextTieId) continue;
          const nextTie = map.get(nextTieId)!;
          const winnerSeed =
            winnerId === tie.player1Id ? tie.player1Seed : tie.player2Seed;
          if (isFirst && !nextTie.player1Id) {
            nextTie.player1Id = winnerId;
            nextTie.player1Seed = winnerSeed;
          } else if (!isFirst && !nextTie.player2Id) {
            nextTie.player2Id = winnerId;
            nextTie.player2Seed = winnerSeed;
          }
        }
      }
    }

    const finalList = Array.from(map.values());
    const finalTie = finalList.find((t) => t.round === 'F' && t.slotIndex === 0);
    const nextHof = { ...(tournament.hallOfFame || {}) };
    if (finalTie?.winnerId) {
      const runnerUpId =
        finalTie.winnerId === finalTie.player1Id
          ? finalTie.player2Id
          : finalTie.player1Id;
      nextHof[season] = {
        season,
        winnerPlayerId: finalTie.winnerId,
        runnerUpPlayerId: runnerUpId || undefined,
        finalScoreText: formatTennisScoreLine(
          finalTie.sets,
          finalTie.outcome || 'NORMAL'
        ),
      };
    }

    if (syncMatch) {
      onUpsertMatch(syncMatch);
    }

    onSaveTournament({
      ...tournament,
      brackets: {
        ...(tournament.brackets || {}),
        [season]: finalList,
      },
      hallOfFame: nextHof,
    });
  };

  const buildMatchFromTie = (tie: TennisDrawTie): TennisMatch | null => {
    if (!tie.player1Id || !tie.player2Id) return null;
    const p1 = playerMap.get(tie.player1Id);
    const p2 = playerMap.get(tie.player2Id);
    if (!p1 || !p2) return null;

    const existing = matches.find(
      (m) => m.id === tie.matchId || m.bracketTieId === tie.id
    );
    const nowIso = new Date().toISOString();
    const winnerId =
      tie.winnerId ||
      computeTennisWinnerFromSets(
        tie.sets,
        tournament.bestOf,
        tie.player1Id,
        tie.player2Id
      );

    return {
      id: existing?.id || `tmatch-${tie.id}`,
      date: existing?.date || nowIso.slice(0, 10),
      season,
      tournamentId: tournament.id,
      tournamentName: tournament.name,
      surface: tournament.surface,
      round: TENNIS_ROUND_META[tie.round].label,
      bestOf: tournament.bestOf,
      player1Id: p1.id,
      player1Name: p1.name,
      player1Seed: tie.player1Seed,
      player2Id: p2.id,
      player2Name: p2.name,
      player2Seed: tie.player2Seed,
      sets: tie.sets,
      winnerId,
      outcome: tie.outcome || 'NORMAL',
      court: existing?.court || tournament.location,
      attendance: existing?.attendance,
      stats: existing?.stats,
      notes: existing?.notes,
      rating: existing?.rating,
      bracketTieId: tie.id,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };
  };

  const updateTie = (
    tieId: string,
    updater: (prev: TennisDrawTie) => TennisDrawTie
  ) => {
    let syncMatch: TennisMatch | undefined;
    const nextList = drawTies.map((t) => {
      if (t.id !== tieId) return t;
      const updated = updater(t);
      updated.winnerId = computeTennisWinnerFromSets(
        updated.sets,
        tournament.bestOf,
        updated.player1Id,
        updated.player2Id
      );
      if (updated.player1Id && updated.player2Id && updated.sets.length > 0) {
        const m = buildMatchFromTie(updated);
        if (m) {
          updated.matchId = m.id;
          syncMatch = m;
        }
      }
      return updated;
    });
    persistDraw(nextList, syncMatch);
  };

  const handleSetScoreQuickChange = (
    tie: TennisDrawTie,
    setIdx: number,
    side: 'p1' | 'p2',
    rawVal: string
  ) => {
    const cleaned = rawVal.replace(/\D/g, '').slice(0, 1);
    updateTie(tie.id, (prev) => {
      const nextSets: TennisSetScore[] = [...prev.sets];
      while (nextSets.length <= setIdx) {
        nextSets.push({ p1: 0, p2: 0 });
      }
      const num = cleaned === '' ? 0 : Math.min(7, parseInt(cleaned, 10));
      nextSets[setIdx] = {
        ...nextSets[setIdx],
        [side]: num,
      };
      // Trim trailing 0-0 sets
      while (
        nextSets.length > 0 &&
        nextSets[nextSets.length - 1].p1 === 0 &&
        nextSets[nextSets.length - 1].p2 === 0
      ) {
        nextSets.pop();
      }
      return { ...prev, sets: nextSets };
    });
  };

  const handleCreateTournamentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: TennisTournament = {
      id: `tour-${Date.now()}`,
      name: newName.trim(),
      shortName: newName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 4)
        .toUpperCase(),
      location: newLocation.trim() || 'Internazionale',
      surface: newSurface,
      category: newCategory,
      bestOf: newBestOf,
      season: newSeason.trim() || '2026',
      drawRounds:
        newDrawRounds.length > 0 ? newDrawRounds : ['R16', 'QF', 'SF', 'F'],
    };
    onSaveTournament(created);
    onSelectTournamentId(created.id);
    setSeason(created.season);
    setNewName('');
    setNewLocation('');
    setIsCreateModalOpen(false);
  };

  const finalTie = drawTies.find((t) => t.round === 'F' && t.slotIndex === 0);
  const championId =
    finalTie?.winnerId || tournament.hallOfFame?.[season]?.winnerPlayerId;
  const championPlayer = championId ? playerMap.get(championId) : undefined;
  const maxSetsToShow = tournament.bestOf === 5 ? 5 : 3;

  return (
    <div className="space-y-5 pb-12">
      {/* SURFACE-THEMED TOURNAMENT HEADER */}
      <div
        className={`rounded-3xl bg-gradient-to-r ${surfaceMeta.headerGradient} text-white p-5 sm:p-6 shadow-lg border border-white/15`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 flex-1 min-w-[280px]">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center text-3xl shadow-md">
              🎾
            </div>
            <div className="flex-1 max-w-md">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-black uppercase tracking-wider">
                  {surfaceMeta.emoji} {surfaceMeta.label}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-black/25 text-[11px] font-extrabold">
                  {catMeta.label} • Al meglio dei {tournament.bestOf} set
                </span>
              </div>

              <select
                value={tournament.id}
                onChange={(e) => onSelectTournamentId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/20 border border-white/30 text-white text-lg font-black focus:outline-none cursor-pointer"
              >
                {tournaments.map((t) => (
                  <option
                    key={t.id}
                    value={t.id}
                    className="text-slate-900 bg-white font-bold"
                  >
                    {TENNIS_SURFACE_META[t.surface].emoji} {t.name} ({t.location})
                  </option>
                ))}
              </select>
            </div>

            <div className="w-28">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-white/80 mb-1">
                Edizione
              </label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/15 border border-white/30 text-white text-sm font-black cursor-pointer"
              >
                {['2026', '2025', '2024', '2023', '2022'].map((y) => (
                  <option
                    key={y}
                    value={y}
                    className="text-slate-900 bg-white font-bold"
                  >
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 bg-black/20 p-1 rounded-xl border border-white/15">
              {CANONICAL_ROUNDS.map((rKey) => {
                const isAct = activeRounds.includes(rKey);
                return (
                  <button
                    key={rKey}
                    type="button"
                    onClick={() => {
                      if (isAct && activeRounds.length <= 1) return;
                      const next = isAct
                        ? activeRounds.filter((r) => r !== rKey)
                        : [...activeRounds, rKey];
                      onSaveTournament({
                        ...tournament,
                        drawRounds: CANONICAL_ROUNDS.filter((r) =>
                          next.includes(r)
                        ),
                      });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                      isAct
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {isAct ? '✓ ' : '+ '}
                    {TENNIS_ROUND_META[rKey].shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-black flex items-center gap-1.5 shadow-md transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              Nuovo Torneo Tennis
            </button>
          </div>
        </div>
      </div>

      {/* CHAMPION HALL OF FAME BANNER */}
      {championPlayer && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-emerald-500/20 border-2 border-amber-400/60 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md">
              <Trophy className="w-8 h-8" />
            </div>
            <div className="text-4xl">{championPlayer.countryFlag}</div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider">
                <Crown className="w-3 h-3" />
                Campione {tournament.name} {season}
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                {championPlayer.name}
              </h2>
              {tournament.hallOfFame?.[season]?.finalScoreText && (
                <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                  Punteggio Finale:{' '}
                  {tournament.hallOfFame[season].finalScoreText}
                </div>
              )}
            </div>
          </div>

          <div className="px-4 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-amber-400/40 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-500" />
            {tournament.location} • {surfaceMeta.emoji} {surfaceMeta.label}
          </div>
        </div>
      )}

      {/* HORIZONTAL TENNIS MAIN DRAW BRACKET */}
      <div className="overflow-x-auto pb-4">
        <div className="min-w-max flex items-stretch gap-5">
          {activeRounds.map((roundKey, colIdx) => {
            const rMeta = TENNIS_ROUND_META[roundKey];
            const roundTies = drawTies
              .filter((t) => t.round === roundKey)
              .sort((a, b) => a.slotIndex - b.slotIndex);

            return (
              <div key={roundKey} className="w-[360px] shrink-0 flex flex-col">
                <div
                  className={`p-3 rounded-2xl border mb-3 flex items-center justify-between ${
                    roundKey === 'F'
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-white border-amber-400 shadow-sm'
                      : `bg-gradient-to-r ${surfaceMeta.headerGradient} text-white border-white/10`
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {roundKey === 'F' ? (
                      <Trophy className="w-4 h-4" />
                    ) : (
                      <Award className="w-4 h-4 text-white/80" />
                    )}
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider">
                        {rMeta.label}
                      </div>
                      <div className="text-[10px] opacity-80">
                        {roundTies.length}{' '}
                        {roundTies.length === 1 ? 'Incontro' : 'Incontri'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded bg-black/25">
                    SET 1..{maxSetsToShow}
                  </span>
                </div>

                <div className="flex-1 flex flex-col justify-around gap-3">
                  {roundTies.map((tie, idx) => {
                    const p1 = playerMap.get(tie.player1Id);
                    const p2 = playerMap.get(tie.player2Id);
                    const isP1Win =
                      Boolean(tie.winnerId) && tie.winnerId === tie.player1Id;
                    const isP2Win =
                      Boolean(tie.winnerId) && tie.winnerId === tie.player2Id;

                    return (
                      <div key={tie.id} className="relative flex items-center">
                        <div
                          className={`w-full rounded-2xl border shadow-xs overflow-hidden ${
                            roundKey === 'F'
                              ? 'bg-gradient-to-b from-amber-50/90 to-white dark:from-slate-900 dark:to-slate-900 border-amber-400/80 ring-2 ring-amber-400/20'
                              : 'bg-white dark:bg-studio-card border-slate-200/90 dark:border-slate-800'
                          }`}
                        >
                          {/* Top Strip */}
                          <div className="px-3 py-1 bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-[10px] font-extrabold text-slate-500 dark:text-slate-400">
                            <span>
                              {rMeta.shortLabel} #{idx + 1}
                            </span>
                            {tie.sets.length > 0 && (
                              <span className="text-slate-700 dark:text-slate-300 tabular-nums">
                                {formatTennisScoreLine(
                                  tie.sets,
                                  tie.outcome || 'NORMAL'
                                )}
                              </span>
                            )}
                          </div>

                          {/* Player 1 Row */}
                          <div
                            className={`px-2.5 py-2 flex items-center justify-between gap-1.5 border-b border-slate-100 dark:border-slate-800/70 ${
                              isP1Win
                                ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                                : ''
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="#"
                                value={tie.player1Seed ?? ''}
                                onChange={(e) => {
                                  const d = e.target.value.replace(/\D/g, '').slice(0, 2);
                                  updateTie(tie.id, (prev) => ({
                                    ...prev,
                                    player1Seed: d ? parseInt(d, 10) : undefined,
                                  }));
                                }}
                                title="Testa di Serie (es. 1)"
                                className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-center text-slate-500 focus:outline-none shrink-0"
                              />
                              <span className="text-sm shrink-0">
                                {p1?.countryFlag || '🎾'}
                              </span>
                              <select
                                value={tie.player1Id}
                                onChange={(e) =>
                                  updateTie(tie.id, (prev) => ({
                                    ...prev,
                                    player1Id: e.target.value,
                                  }))
                                }
                                className={`w-full bg-transparent text-xs font-extrabold truncate focus:outline-none cursor-pointer ${
                                  isP1Win
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                <option value="">— Giocatore 1 —</option>
                                {sortedPlayers.map((pl) => (
                                  <option key={pl.id} value={pl.id}>
                                    {pl.isFavorite ? '⭐ ' : ''}
                                    {pl.countryFlag} {pl.name}
                                  </option>
                                ))}
                              </select>
                              {isP1Win && (
                                <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>

                            {/* Inline Set Score Boxes for P1 */}
                            <div className="flex items-center gap-1 shrink-0">
                              {Array.from({ length: maxSetsToShow }).map(
                                (_, sIdx) => {
                                  const s = tie.sets[sIdx];
                                  return (
                                    <input
                                      key={sIdx}
                                      type="text"
                                      inputMode="numeric"
                                      placeholder="-"
                                      value={s !== undefined ? String(s.p1) : ''}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) =>
                                        handleSetScoreQuickChange(
                                          tie,
                                          sIdx,
                                          'p1',
                                          e.target.value
                                        )
                                      }
                                      className={`w-6 h-7 rounded-md border text-center text-xs font-black tabular-nums ${
                                        s && s.p1 > s.p2
                                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                          : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                                      }`}
                                      title={`Set ${sIdx + 1}`}
                                    />
                                  );
                                }
                              )}
                            </div>
                          </div>

                          {/* Player 2 Row */}
                          <div
                            className={`px-2.5 py-2 flex items-center justify-between gap-1.5 ${
                              isP2Win
                                ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                                : ''
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="#"
                                value={tie.player2Seed ?? ''}
                                onChange={(e) => {
                                  const d = e.target.value.replace(/\D/g, '').slice(0, 2);
                                  updateTie(tie.id, (prev) => ({
                                    ...prev,
                                    player2Seed: d ? parseInt(d, 10) : undefined,
                                  }));
                                }}
                                title="Testa di Serie (es. 2)"
                                className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-center text-slate-500 focus:outline-none shrink-0"
                              />
                              <span className="text-sm shrink-0">
                                {p2?.countryFlag || '🎾'}
                              </span>
                              <select
                                value={tie.player2Id}
                                onChange={(e) =>
                                  updateTie(tie.id, (prev) => ({
                                    ...prev,
                                    player2Id: e.target.value,
                                  }))
                                }
                                className={`w-full bg-transparent text-xs font-extrabold truncate focus:outline-none cursor-pointer ${
                                  isP2Win
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                <option value="">— Giocatore 2 —</option>
                                {sortedPlayers.map((pl) => (
                                  <option key={pl.id} value={pl.id}>
                                    {pl.isFavorite ? '⭐ ' : ''}
                                    {pl.countryFlag} {pl.name}
                                  </option>
                                ))}
                              </select>
                              {isP2Win && (
                                <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>

                            {/* Inline Set Score Boxes for P2 */}
                            <div className="flex items-center gap-1 shrink-0">
                              {Array.from({ length: maxSetsToShow }).map(
                                (_, sIdx) => {
                                  const s = tie.sets[sIdx];
                                  return (
                                    <input
                                      key={sIdx}
                                      type="text"
                                      inputMode="numeric"
                                      placeholder="-"
                                      value={s !== undefined ? String(s.p2) : ''}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) =>
                                        handleSetScoreQuickChange(
                                          tie,
                                          sIdx,
                                          'p2',
                                          e.target.value
                                        )
                                      }
                                      className={`w-6 h-7 rounded-md border text-center text-xs font-black tabular-nums ${
                                        s && s.p2 > s.p1
                                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                          : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                                      }`}
                                      title={`Set ${sIdx + 1}`}
                                    />
                                  );
                                }
                              )}
                            </div>
                          </div>

                          {/* Open Full Match Stats & Tie-Break Editor */}
                          {tie.player1Id && tie.player2Id && (
                            <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[10px]">
                              <button
                                type="button"
                                onClick={() => {
                                  const m = buildMatchFromTie(tie);
                                  if (!m) return;
                                  const nextList = drawTies.map((item) =>
                                    item.id === tie.id
                                      ? { ...item, matchId: m.id }
                                      : item
                                  );
                                  persistDraw(nextList, m);
                                  onOpenMatchInEditor(m);
                                }}
                                className="px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-extrabold flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-2.5 h-2.5" />
                                Tie-Break, Ace & Statistiche Match
                              </button>
                            </div>
                          )}
                        </div>

                        {colIdx < activeRounds.length - 1 && (
                          <div className="w-5 flex items-center justify-center text-slate-300 dark:text-slate-700 shrink-0 -mr-5">
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CREATE NEW TENNIS TOURNAMENT MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5" />
                <h3 className="text-lg font-black">
                  Crea Nuovo Torneo di Tennis
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateTournamentSubmit}
              className="p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Nome Torneo *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Es. Monte-Carlo Masters, Miami Open..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Città / Luogo
                  </label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="Es. Montecarlo, Principato di Monaco"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                  />
                </div>
              </div>

              {/* Surface Picker */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                  Superficie del Campo
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    Object.keys(TENNIS_SURFACE_META) as TennisSurface[]
                  ).map((surf) => {
                    const sm = TENNIS_SURFACE_META[surf];
                    return (
                      <button
                        key={surf}
                        type="button"
                        onClick={() => setNewSurface(surf)}
                        className={`p-2.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                          newSurface === surf
                            ? 'border-slate-900 dark:border-white ring-2 ring-emerald-500/40 ' +
                              sm.badgeClass
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {sm.emoji} {sm.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Categoria
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      const c = e.target.value as TennisTournamentCategory;
                      setNewCategory(c);
                      setNewBestOf(TENNIS_CATEGORY_META[c].defaultBestOf);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    {(
                      Object.keys(
                        TENNIS_CATEGORY_META
                      ) as TennisTournamentCategory[]
                    ).map((ck) => (
                      <option key={ck} value={ck}>
                        {TENNIS_CATEGORY_META[ck].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Formula Set
                  </label>
                  <select
                    value={newBestOf}
                    onChange={(e) =>
                      setNewBestOf(Number(e.target.value) === 5 ? 5 : 3)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value={3}>Al meglio dei 3 Set</option>
                    <option value={5}>Al meglio dei 5 Set (Slam)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Anno Edizione
                  </label>
                  <input
                    type="text"
                    value={newSeason}
                    onChange={(e) => setNewSeason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                  Turni del Tabellone Visivo
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CANONICAL_ROUNDS.map((rk) => {
                    const active = newDrawRounds.includes(rk);
                    return (
                      <button
                        key={rk}
                        type="button"
                        onClick={() =>
                          setNewDrawRounds((prev) => {
                            const next = prev.includes(rk)
                              ? prev.filter((x) => x !== rk)
                              : [...prev, rk];
                            return CANONICAL_ROUNDS.filter((x) =>
                              next.includes(x)
                            );
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {TENNIS_ROUND_META[rk].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                >
                  Crea Torneo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
