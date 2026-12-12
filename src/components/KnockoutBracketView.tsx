import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronRight,
  Crown,
  Edit3,
  GitMerge,
  Sparkles,
  Trophy,
  Wand2,
} from 'lucide-react';
import {
  Competition,
  HallOfFameEntry,
  KnockoutRoundType,
  KnockoutTie,
  Match,
  Team,
} from '../types';
import { getTeamHomeStadium } from '../data/seedData';
import { TeamCrest } from './TeamCrest';

interface KnockoutBracketViewProps {
  competition: Competition;
  season: string;
  enrolledTeams: Team[];
  allTeams: Team[];
  matches: Match[];
  onSaveCompetition: (comp: Competition) => void;
  onUpsertMatches: (matches: Match[]) => void;
  onOpenMatchDetails: (match: Match) => void;
}

export const ROUND_METADATA: Record<
  KnockoutRoundType,
  {
    label: string;
    shortLabel: string;
    defaultTiesCount: number;
    defaultTwoLegged: boolean;
  }
> = {
  ROUND_OF_64: {
    label: 'Trentaduesimi di Finale',
    shortLabel: '32esimi',
    defaultTiesCount: 32,
    defaultTwoLegged: false,
  },
  ROUND_OF_32: {
    label: 'Sedicesimi di Finale',
    shortLabel: '16esimi',
    defaultTiesCount: 16,
    defaultTwoLegged: false,
  },
  PLAYOFF: {
    label: 'Spareggi Playoff',
    shortLabel: 'Playoff',
    defaultTiesCount: 8,
    defaultTwoLegged: true,
  },
  ROUND_OF_16: {
    label: 'Ottavi di Finale',
    shortLabel: 'Ottavi',
    defaultTiesCount: 8,
    defaultTwoLegged: true,
  },
  QUARTER_FINALS: {
    label: 'Quarti di Finale',
    shortLabel: 'Quarti',
    defaultTiesCount: 4,
    defaultTwoLegged: true,
  },
  SEMI_FINALS: {
    label: 'Semifinali',
    shortLabel: 'Semifinali',
    defaultTiesCount: 2,
    defaultTwoLegged: true,
  },
  FINAL: {
    label: 'Finale',
    shortLabel: 'Finale',
    defaultTiesCount: 1,
    defaultTwoLegged: false,
  },
};

const CANONICAL_ROUND_ORDER: KnockoutRoundType[] = [
  'ROUND_OF_64',
  'ROUND_OF_32',
  'PLAYOFF',
  'ROUND_OF_16',
  'QUARTER_FINALS',
  'SEMI_FINALS',
  'FINAL',
];

export function computeTieWinnerId(tie: KnockoutTie): string | null {
  if (!tie.team1Id || !tie.team2Id) return null;
  if (tie.manualWinnerTeamId) return tie.manualWinnerTeamId;

  const l1t1 = tie.leg1Team1Score;
  const l1t2 = tie.leg1Team2Score;
  if (l1t1 === null || l1t1 === undefined || l1t2 === null || l1t2 === undefined) {
    return null;
  }

  if (!tie.isTwoLegged) {
    if (l1t1 > l1t2) return tie.team1Id;
    if (l1t2 > l1t1) return tie.team2Id;
    if (
      tie.penaltiesTeam1 !== null &&
      tie.penaltiesTeam1 !== undefined &&
      tie.penaltiesTeam2 !== null &&
      tie.penaltiesTeam2 !== undefined
    ) {
      if (tie.penaltiesTeam1 > tie.penaltiesTeam2) return tie.team1Id;
      if (tie.penaltiesTeam2 > tie.penaltiesTeam1) return tie.team2Id;
    }
    return null;
  }

  const l2t1 = tie.leg2Team1Score;
  const l2t2 = tie.leg2Team2Score;
  if (l2t1 === null || l2t1 === undefined || l2t2 === null || l2t2 === undefined) {
    return null;
  }

  const agg1 = l1t1 + l2t1;
  const agg2 = l1t2 + l2t2;
  if (agg1 > agg2) return tie.team1Id;
  if (agg2 > agg1) return tie.team2Id;

  if (
    tie.penaltiesTeam1 !== null &&
    tie.penaltiesTeam1 !== undefined &&
    tie.penaltiesTeam2 !== null &&
    tie.penaltiesTeam2 !== undefined
  ) {
    if (tie.penaltiesTeam1 > tie.penaltiesTeam2) return tie.team1Id;
    if (tie.penaltiesTeam2 > tie.penaltiesTeam1) return tie.team2Id;
  }
  return null;
}

export const KnockoutBracketView: React.FC<KnockoutBracketViewProps> = ({
  competition,
  season,
  enrolledTeams,
  allTeams,
  matches,
  onSaveCompetition,
  onUpsertMatches,
  onOpenMatchDetails,
}) => {
  const [penaltiesOpenTieId, setPenaltiesOpenTieId] = useState<string | null>(
    null
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const teamMap = useMemo(() => {
    const map = new Map<string, Team>();
    for (const t of allTeams) map.set(t.id, t);
    return map;
  }, [allTeams]);

  const selectableTeams = useMemo(() => {
    const list = enrolledTeams.length > 0 ? enrolledTeams : allTeams;
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }, [enrolledTeams, allTeams]);

  const activeRounds: KnockoutRoundType[] = useMemo(() => {
    if (competition.knockoutRounds && competition.knockoutRounds.length > 0) {
      return CANONICAL_ROUND_ORDER.filter((r) =>
        competition.knockoutRounds!.includes(r)
      );
    }
    return ['ROUND_OF_16', 'QUARTER_FINALS', 'SEMI_FINALS', 'FINAL'];
  }, [competition.knockoutRounds]);

  // Synchronize ties with any scores edited inside MatchEntryView (db.matches)
  const bracketTies = useMemo(() => {
    const existingList = competition.knockoutBrackets?.[season] || [];
    const byId = new Map<string, KnockoutTie>();
    for (const t of existingList) {
      byId.set(t.id, t);
    }

    const matchById = new Map<string, Match>();
    const matchByTieLeg = new Map<string, Match>();
    for (const m of matches) {
      matchById.set(m.id, m);
      if (m.knockoutTieId && m.knockoutLeg) {
        matchByTieLeg.set(`${m.knockoutTieId}::${m.knockoutLeg}`, m);
      }
    }

    const result: KnockoutTie[] = [];
    for (const round of activeRounds) {
      const meta = ROUND_METADATA[round];
      const count =
        round === 'PLAYOFF'
          ? competition.knockoutPlayoffTiesCount || meta.defaultTiesCount
          : meta.defaultTiesCount;
      const defaultTwoLegs =
        competition.knockoutLegConfig?.[round] !== undefined
          ? competition.knockoutLegConfig[round] === 'two_legs'
          : meta.defaultTwoLegged;

      for (let i = 0; i < count; i++) {
        const tieId = `tie-${competition.id}-${season}-${round}-${i}`;
        const saved = byId.get(tieId);

        const leg1Match =
          (saved?.leg1MatchId && matchById.get(saved.leg1MatchId)) ||
          matchByTieLeg.get(`${tieId}::1`);
        const leg2Match =
          (saved?.leg2MatchId && matchById.get(saved.leg2MatchId)) ||
          matchByTieLeg.get(`${tieId}::2`);

        const tie: KnockoutTie = {
          id: tieId,
          round,
          slotIndex: i,
          isTwoLegged:
            saved?.isTwoLegged !== undefined ? saved.isTwoLegged : defaultTwoLegs,
          team1Id: saved?.team1Id || '',
          team2Id: saved?.team2Id || '',
          leg1MatchId: leg1Match?.id || saved?.leg1MatchId,
          leg2MatchId: leg2Match?.id || saved?.leg2MatchId,
          leg1Team1Score:
            leg1Match && leg1Match.status !== 'SCHEDULED'
              ? leg1Match.homeScore
              : saved?.leg1Team1Score ?? null,
          leg1Team2Score:
            leg1Match && leg1Match.status !== 'SCHEDULED'
              ? leg1Match.awayScore
              : saved?.leg1Team2Score ?? null,
          leg2Team1Score:
            leg2Match && leg2Match.status !== 'SCHEDULED'
              ? leg2Match.awayScore
              : saved?.leg2Team1Score ?? null,
          leg2Team2Score:
            leg2Match && leg2Match.status !== 'SCHEDULED'
              ? leg2Match.homeScore
              : saved?.leg2Team2Score ?? null,
          penaltiesTeam1: saved?.penaltiesTeam1 ?? null,
          penaltiesTeam2: saved?.penaltiesTeam2 ?? null,
          manualWinnerTeamId: saved?.manualWinnerTeamId,
          dateLeg1: leg1Match?.date || saved?.dateLeg1,
          dateLeg2: leg2Match?.date || saved?.dateLeg2,
          notes: saved?.notes,
        };
        result.push(tie);
      }
    }
    return result;
  }, [
    competition.id,
    competition.knockoutBrackets,
    competition.knockoutLegConfig,
    competition.knockoutPlayoffTiesCount,
    season,
    activeRounds,
    matches,
  ]);

  const showTempFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const buildMatchFromTieLeg = (
    tie: KnockoutTie,
    leg: 1 | 2,
    existingMatch?: Match
  ): Match | null => {
    if (!tie.team1Id || !tie.team2Id) return null;
    const team1 = teamMap.get(tie.team1Id);
    const team2 = teamMap.get(tie.team2Id);
    if (!team1 || !team2) return null;

    const isLeg1 = leg === 1;
    const homeTeam = isLeg1 ? team1 : team2;
    const awayTeam = isLeg1 ? team2 : team1;

    const rawHomeScore = isLeg1 ? tie.leg1Team1Score : tie.leg2Team2Score;
    const rawAwayScore = isLeg1 ? tie.leg1Team2Score : tie.leg2Team1Score;
    const isPlayed =
      rawHomeScore !== null &&
      rawHomeScore !== undefined &&
      rawAwayScore !== null &&
      rawAwayScore !== undefined;

    const roundLabel = ROUND_METADATA[tie.round].label;
    const stageLabel = tie.isTwoLegged
      ? `${roundLabel} - ${isLeg1 ? 'Andata' : 'Ritorno'}`
      : roundLabel;

    const nowIso = new Date().toISOString();
    const matchId =
      (isLeg1 ? tie.leg1MatchId : tie.leg2MatchId) ||
      existingMatch?.id ||
      `match-ko-${tie.id}-leg${leg}`;

    return {
      id: matchId,
      date:
        (isLeg1 ? tie.dateLeg1 : tie.dateLeg2) ||
        existingMatch?.date ||
        nowIso.slice(0, 10),
      time: existingMatch?.time || '20:45',
      season,
      competitionId: competition.id,
      competitionName: competition.name,
      stageOrMatchday: stageLabel,
      status: isPlayed ? 'PLAYED' : 'SCHEDULED',
      knockoutTieId: tie.id,
      knockoutLeg: leg,
      homeTeamId: homeTeam.id,
      homeTeamName: homeTeam.name,
      awayTeamId: awayTeam.id,
      awayTeamName: awayTeam.name,
      homeScore: isPlayed ? Number(rawHomeScore) : 0,
      awayScore: isPlayed ? Number(rawAwayScore) : 0,
      events: existingMatch?.events || [],
      stadium:
        existingMatch?.stadium ||
        getTeamHomeStadium(homeTeam.id, allTeams, matches) ||
        undefined,
      referee: existingMatch?.referee,
      notes: existingMatch?.notes,
      createdAt: existingMatch?.createdAt || nowIso,
      updatedAt: nowIso,
    };
  };

  // Save updated ties list and auto-propagate winners to subsequent rounds if target slot is empty
  const persistTiesList = (
    updatedTies: KnockoutTie[],
    syncMatches: Match[] = []
  ) => {
    const tiesMap = new Map<string, KnockoutTie>();
    for (const t of updatedTies) tiesMap.set(t.id, { ...t });

    // Auto-propagate winners along the bracket tree (QF -> SF -> FINAL, R16 -> QF, PLAYOFF -> R16)
    for (let rIdx = 0; rIdx < activeRounds.length - 1; rIdx++) {
      const currRound = activeRounds[rIdx];
      const nextRound = activeRounds[rIdx + 1];

      const currRoundTies = updatedTies
        .filter((t) => t.round === currRound)
        .sort((a, b) => a.slotIndex - b.slotIndex);
      const nextRoundTies = updatedTies
        .filter((t) => t.round === nextRound)
        .sort((a, b) => a.slotIndex - b.slotIndex);

      if (currRoundTies.length === nextRoundTies.length * 2) {
        // Classic 2-to-1 binary tree progression (e.g. 8 Ottavi -> 4 Quarti -> 2 Semifinali -> 1 Finale)
        for (let i = 0; i < currRoundTies.length; i++) {
          const tie = tiesMap.get(currRoundTies[i].id)!;
          const winnerId = computeTieWinnerId(tie);
          if (!winnerId) continue;
          const targetNextSlot = Math.floor(i / 2);
          const isFirstInPair = i % 2 === 0;
          const nextTieId = nextRoundTies[targetNextSlot]?.id;
          if (!nextTieId) continue;
          const nextTie = tiesMap.get(nextTieId)!;
          if (isFirstInPair && !nextTie.team1Id) {
            nextTie.team1Id = winnerId;
          } else if (!isFirstInPair && !nextTie.team2Id) {
            nextTie.team2Id = winnerId;
          }
        }
      } else if (
        currRound === 'PLAYOFF' &&
        nextRound === 'ROUND_OF_16' &&
        currRoundTies.length === nextRoundTies.length
      ) {
        // Champions League Playoff: 8 Playoff winners advance to the 8 Away slots (team2Id) of Round of 16!
        for (let i = 0; i < currRoundTies.length; i++) {
          const tie = tiesMap.get(currRoundTies[i].id)!;
          const winnerId = computeTieWinnerId(tie);
          if (!winnerId) continue;
          const nextTieId = nextRoundTies[i]?.id;
          if (!nextTieId) continue;
          const nextTie = tiesMap.get(nextTieId)!;
          if (!nextTie.team2Id) {
            nextTie.team2Id = winnerId;
          }
        }
      }
    }

    const finalList = Array.from(tiesMap.values());

    // Check if FINAL has a winner to update Hall of Fame automatically
    const finalTie = finalList.find((t) => t.round === 'FINAL' && t.slotIndex === 0);
    const finalWinnerId = finalTie ? computeTieWinnerId(finalTie) : null;
    const nextHallOfFame = { ...(competition.hallOfFame || {}) };
    if (finalWinnerId && finalTie) {
      const runnerUpId =
        finalWinnerId === finalTie.team1Id ? finalTie.team2Id : finalTie.team1Id;
      nextHallOfFame[season] = {
        ...(nextHallOfFame[season] || {}),
        season,
        winnerTeamId: finalWinnerId,
        runnerUpTeamId: runnerUpId,
      };
    }

    if (syncMatches.length > 0) {
      onUpsertMatches(syncMatches);
    }

    onSaveCompetition({
      ...competition,
      knockoutBrackets: {
        ...(competition.knockoutBrackets || {}),
        [season]: finalList,
      },
      hallOfFame: nextHallOfFame,
    });
  };

  const handleUpdateSingleTie = (
    tieId: string,
    updater: (prev: KnockoutTie) => KnockoutTie
  ) => {
    const matchesToUpsert: Match[] = [];
    const nextList = bracketTies.map((t) => {
      if (t.id !== tieId) return t;
      const updated = updater(t);

      // Sync Leg 1 and Leg 2 into db.matches if teams and scores are set
      if (updated.team1Id && updated.team2Id) {
        const existingLeg1 = matches.find(
          (m) =>
            m.id === updated.leg1MatchId ||
            (m.knockoutTieId === updated.id && m.knockoutLeg === 1)
        );
        if (
          (updated.leg1Team1Score !== null &&
            updated.leg1Team1Score !== undefined &&
            updated.leg1Team2Score !== null &&
            updated.leg1Team2Score !== undefined) ||
          existingLeg1
        ) {
          const m1 = buildMatchFromTieLeg(updated, 1, existingLeg1);
          if (m1) {
            updated.leg1MatchId = m1.id;
            matchesToUpsert.push(m1);
          }
        }

        if (updated.isTwoLegged) {
          const existingLeg2 = matches.find(
            (m) =>
              m.id === updated.leg2MatchId ||
              (m.knockoutTieId === updated.id && m.knockoutLeg === 2)
          );
          if (
            (updated.leg2Team1Score !== null &&
              updated.leg2Team1Score !== undefined &&
              updated.leg2Team2Score !== null &&
              updated.leg2Team2Score !== undefined) ||
            existingLeg2
          ) {
            const m2 = buildMatchFromTieLeg(updated, 2, existingLeg2);
            if (m2) {
              updated.leg2MatchId = m2.id;
              matchesToUpsert.push(m2);
            }
          }
        }
      }

      return updated;
    });

    persistTiesList(nextList, matchesToUpsert);
  };

  const handleOpenLegInMatchEditor = (tie: KnockoutTie, leg: 1 | 2) => {
    if (!tie.team1Id || !tie.team2Id) {
      showTempFeedback('Seleziona prima le due squadre della sfida!');
      return;
    }
    const existing = matches.find(
      (m) =>
        m.id === (leg === 1 ? tie.leg1MatchId : tie.leg2MatchId) ||
        (m.knockoutTieId === tie.id && m.knockoutLeg === leg)
    );
    const matchObj = buildMatchFromTieLeg(tie, leg, existing);
    if (!matchObj) return;

    // Ensure tie remembers the matchId
    const nextList = bracketTies.map((t) =>
      t.id === tie.id
        ? {
            ...t,
            leg1MatchId: leg === 1 ? matchObj.id : t.leg1MatchId,
            leg2MatchId: leg === 2 ? matchObj.id : t.leg2MatchId,
          }
        : t
    );
    persistTiesList(nextList, [matchObj]);
    onOpenMatchDetails(matchObj);
  };

  const handleToggleRoundActive = (roundKey: KnockoutRoundType) => {
    const exists = activeRounds.includes(roundKey);
    if (exists && activeRounds.length <= 1) return;
    const next = exists
      ? activeRounds.filter((r) => r !== roundKey)
      : [...activeRounds, roundKey];
    const ordered = CANONICAL_ROUND_ORDER.filter((r) => next.includes(r));
    onSaveCompetition({
      ...competition,
      hasKnockoutPhase: true,
      knockoutRounds: ordered,
    });
  };

  // Auto-seed bracket from current League Standings!
  const handleAutoSeedFromStandings = () => {
    // Compute current league standings for this competition & season
    const pointsMap = new Map<
      string,
      { teamId: string; pts: number; gd: number; gf: number }
    >();
    for (const t of selectableTeams) {
      pointsMap.set(t.id, { teamId: t.id, pts: 0, gd: 0, gf: 0 });
    }

    const compMatches = matches.filter(
      (m) =>
        m.competitionId === competition.id &&
        m.season === season &&
        m.status !== 'SCHEDULED' &&
        !m.knockoutTieId
    );

    for (const m of compMatches) {
      const h = pointsMap.get(m.homeTeamId) || {
        teamId: m.homeTeamId,
        pts: 0,
        gd: 0,
        gf: 0,
      };
      const a = pointsMap.get(m.awayTeamId) || {
        teamId: m.awayTeamId,
        pts: 0,
        gd: 0,
        gf: 0,
      };
      h.gf += m.homeScore;
      h.gd += m.homeScore - m.awayScore;
      a.gf += m.awayScore;
      a.gd += m.awayScore - m.homeScore;
      if (m.homeScore > m.awayScore) h.pts += 3;
      else if (m.awayScore > m.homeScore) a.pts += 3;
      else {
        h.pts += 1;
        a.pts += 1;
      }
      pointsMap.set(m.homeTeamId, h);
      pointsMap.set(m.awayTeamId, a);
    }

    // Subtract penalties
    if (competition.pointPenalties) {
      for (const [k, pen] of Object.entries(competition.pointPenalties)) {
        if (k.startsWith(`${season}::`) || k.startsWith('ALL::')) {
          const tId = k.split('::')[1];
          const row = pointsMap.get(tId);
          if (row && pen.points > 0) row.pts -= pen.points;
        }
      }
    }

    const ranked = Array.from(pointsMap.values()).sort(
      (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf
    );

    if (ranked.length < 4) {
      showTempFeedback('Servono almeno 4 squadre iscritte per popolare il tabellone.');
      return;
    }

    const nextList = bracketTies.map((t) => ({ ...t }));
    const hasPlayoff = activeRounds.includes('PLAYOFF');
    const hasR16 = activeRounds.includes('ROUND_OF_16');

    if (hasPlayoff && hasR16 && ranked.length >= 24) {
      // Champions League Format: 1°-8° directly to Ottavi (team1Id), 9°-24° to Spareggi Playoff!
      const r16Ties = nextList
        .filter((t) => t.round === 'ROUND_OF_16')
        .sort((a, b) => a.slotIndex - b.slotIndex);
      for (let i = 0; i < Math.min(8, r16Ties.length); i++) {
        r16Ties[i].team1Id = ranked[i]?.teamId || '';
      }

      const poTies = nextList
        .filter((t) => t.round === 'PLAYOFF')
        .sort((a, b) => a.slotIndex - b.slotIndex);
      for (let i = 0; i < Math.min(8, poTies.length); i++) {
        poTies[i].team1Id = ranked[8 + i]?.teamId || '';
        poTies[i].team2Id = ranked[23 - i]?.teamId || '';
      }
      persistTiesList(nextList);
      showTempFeedback(
        'Qualificate da Classifica: 1ª-8ª agli Ottavi e 9ª-24ª agli Spareggi Playoff!'
      );
      return;
    }

    // Standard seeding into the FIRST active round
    const firstRound = activeRounds[0];
    const firstRoundTies = nextList
      .filter((t) => t.round === firstRound)
      .sort((a, b) => a.slotIndex - b.slotIndex);
    const totalSlots = firstRoundTies.length * 2;
    const pool = ranked.slice(0, totalSlots);

    for (let i = 0; i < firstRoundTies.length; i++) {
      firstRoundTies[i].team1Id = pool[i]?.teamId || '';
      firstRoundTies[i].team2Id = pool[pool.length - 1 - i]?.teamId || '';
    }

    persistTiesList(nextList);
    showTempFeedback(
      `Tabellone (${ROUND_METADATA[firstRound].label}) popolato con le migliori squadre in classifica!`
    );
  };

  // Resolve Final Winner / Champion
  const finalTie = bracketTies.find(
    (t) => t.round === 'FINAL' && t.slotIndex === 0
  );
  const championTeamId =
    (finalTie && computeTieWinnerId(finalTie)) ||
    competition.hallOfFame?.[season]?.winnerTeamId ||
    null;
  const championTeam = championTeamId ? teamMap.get(championTeamId) : undefined;

  return (
    <div className="space-y-5">
      {/* Top Bracket Control & Round Selector Bar */}
      <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GitMerge className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Tabellone Fase a Eliminazione Diretta — {competition.name} ({season})
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Scegli gli accoppiamenti, inserisci i risultati di Andata/Ritorno (o Gara Secca): chi vince avanza automaticamente al turno successivo!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle Active Rounds Pill Bar */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            {CANONICAL_ROUND_ORDER.map((rKey) => {
              const isActive = activeRounds.includes(rKey);
              return (
                <button
                  key={rKey}
                  type="button"
                  onClick={() => handleToggleRoundActive(rKey)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Clicca per attivare o nascondere questo turno nel tabellone"
                >
                  {isActive ? '✓ ' : '+ '}
                  {ROUND_METADATA[rKey].shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAutoSeedFromStandings}
            className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
            title="Importa automaticamente le squadre qualificate dalla Classifica della Fase a Campionato"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Popola da Classifica
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold flex items-center gap-2 shadow-sm">
          <Sparkles className="w-4 h-4" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Champion Celebration Banner (Albo d'Oro Stagione) */}
      {championTeam && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-emerald-500/20 border-2 border-amber-400/60 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/30">
              <Trophy className="w-8 h-8" />
            </div>
            <TeamCrest team={championTeam} name={championTeam.name} size="lg" />
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider">
                <Crown className="w-3 h-3" />
                Vincitore Trofeo • Albo d&apos;Oro {season}
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                {championTeam.name} — Campione {competition.name}!
              </h2>
            </div>
          </div>

          <div className="text-xs font-bold text-amber-800 dark:text-amber-200 bg-white/70 dark:bg-slate-900/70 px-4 py-2 rounded-xl border border-amber-400/40">
            🏆 Registrato nell&apos;Albo d&apos;Oro Ufficiale della stagione {season}
          </div>
        </div>
      )}

      {/* HORIZONTAL VISUAL BRACKET TREE */}
      <div className="overflow-x-auto pb-4">
        <div className="min-w-max flex items-stretch gap-5">
          {activeRounds.map((roundKey, colIdx) => {
            const meta = ROUND_METADATA[roundKey];
            const roundTies = bracketTies
              .filter((t) => t.round === roundKey)
              .sort((a, b) => a.slotIndex - b.slotIndex);
            const isTwoLegsRound =
              roundTies[0]?.isTwoLegged ?? meta.defaultTwoLegged;

            return (
              <div
                key={roundKey}
                className="w-[325px] shrink-0 flex flex-col"
              >
                {/* Column Header */}
                <div
                  className={`p-3 rounded-2xl border mb-3 flex items-center justify-between ${
                    roundKey === 'FINAL'
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-white border-amber-400 shadow-sm'
                      : 'bg-slate-900 text-white border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {roundKey === 'FINAL' ? (
                      <Trophy className="w-4 h-4 text-white" />
                    ) : (
                      <Award className="w-4 h-4 text-emerald-400" />
                    )}
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider">
                        {meta.label}
                      </div>
                      <div className="text-[10px] opacity-80">
                        {roundTies.length}{' '}
                        {roundTies.length === 1 ? 'Sfida' : 'Sfide'}
                      </div>
                    </div>
                  </div>

                  {/* Quick Toggle Single / Two Legs for this entire column */}
                  <button
                    type="button"
                    onClick={() => {
                      const nextTwoLegged = !isTwoLegsRound;
                      const updated = bracketTies.map((t) =>
                        t.round === roundKey
                          ? { ...t, isTwoLegged: nextTwoLegged }
                          : t
                      );
                      persistTiesList(updated);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-extrabold transition cursor-pointer"
                    title="Clicca per cambiare tra Andata/Ritorno e Gara Secca per questo turno"
                  >
                    {isTwoLegsRound ? 'Andata / Ritorno' : 'Gara Secca'}
                  </button>
                </div>

                {/* Column Ties Container with Vertical Distribution for Tree Aesthetic */}
                <div className="flex-1 flex flex-col justify-around gap-3">
                  {roundTies.map((tie, idx) => {
                    const team1 = teamMap.get(tie.team1Id);
                    const team2 = teamMap.get(tie.team2Id);
                    const winnerId = computeTieWinnerId(tie);
                    const isTeam1Winner =
                      Boolean(winnerId) && winnerId === tie.team1Id;
                    const isTeam2Winner =
                      Boolean(winnerId) && winnerId === tie.team2Id;

                    const hasBothLegsScores =
                      tie.isTwoLegged &&
                      tie.leg1Team1Score !== null &&
                      tie.leg1Team1Score !== undefined &&
                      tie.leg1Team2Score !== null &&
                      tie.leg1Team2Score !== undefined &&
                      tie.leg2Team1Score !== null &&
                      tie.leg2Team1Score !== undefined &&
                      tie.leg2Team2Score !== null &&
                      tie.leg2Team2Score !== undefined;

                    const aggTeam1 = hasBothLegsScores
                      ? (tie.leg1Team1Score || 0) + (tie.leg2Team1Score || 0)
                      : null;
                    const aggTeam2 = hasBothLegsScores
                      ? (tie.leg1Team2Score || 0) + (tie.leg2Team2Score || 0)
                      : null;

                    const isTiedNeedsPenalties =
                      tie.team1Id &&
                      tie.team2Id &&
                      ((!tie.isTwoLegged &&
                        tie.leg1Team1Score !== null &&
                        tie.leg1Team1Score !== undefined &&
                        tie.leg1Team1Score === tie.leg1Team2Score) ||
                        (tie.isTwoLegged &&
                          hasBothLegsScores &&
                          aggTeam1 === aggTeam2));

                    const showPenaltiesRow =
                      isTiedNeedsPenalties ||
                      penaltiesOpenTieId === tie.id ||
                      (tie.penaltiesTeam1 !== null &&
                        tie.penaltiesTeam1 !== undefined);

                    return (
                      <div key={tie.id} className="relative flex items-center">
                        <div
                          className={`w-full rounded-2xl border transition shadow-xs overflow-hidden ${
                            roundKey === 'FINAL'
                              ? 'bg-gradient-to-b from-amber-50/90 to-white dark:from-slate-900 dark:to-slate-900 border-amber-400/80 ring-2 ring-amber-400/20'
                              : 'bg-white dark:bg-studio-card border-slate-200/90 dark:border-slate-800'
                          }`}
                        >
                          {/* Tie Header Strip */}
                          <div className="px-3 py-1.5 bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-[10px] font-extrabold text-slate-500 dark:text-slate-400">
                            <span>
                              {meta.shortLabel} #{idx + 1}
                            </span>

                            <div className="flex items-center gap-2">
                              {tie.isTwoLegged ? (
                                <>
                                  <span
                                    className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                                    title="Gol Andata | Gol Ritorno | Somma Totale"
                                  >
                                    AND | RIT | TOT
                                  </span>
                                </>
                              ) : (
                                <span>RISULTATO</span>
                              )}
                            </div>
                          </div>

                          {/* Team 1 Row */}
                          <div
                            className={`px-3 py-2 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/70 ${
                              isTeam1Winner
                                ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                                : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <TeamCrest
                                team={team1}
                                name={team1?.name || '?'}
                                size="xs"
                              />
                              <select
                                value={tie.team1Id}
                                onChange={(e) =>
                                  handleUpdateSingleTie(tie.id, (prev) => ({
                                    ...prev,
                                    team1Id: e.target.value,
                                    manualWinnerTeamId: undefined,
                                  }))
                                }
                                className={`w-full bg-transparent text-xs font-extrabold truncate focus:outline-none cursor-pointer ${
                                  isTeam1Winner
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                <option value="">— Scegli Squadra 1 —</option>
                                {selectableTeams.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                              {isTeam1Winner && (
                                <span
                                  className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0"
                                  title="Qualificata!"
                                >
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>

                            {/* Score Inputs for Team 1 */}
                            <div className="flex items-center gap-1 shrink-0">
                              <input
                                type="number"
                                min={0}
                                max={99}
                                placeholder="-"
                                value={tie.leg1Team1Score ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const val =
                                    raw === ''
                                      ? null
                                      : Math.max(0, parseInt(raw, 10) || 0);
                                  handleUpdateSingleTie(tie.id, (prev) => ({
                                    ...prev,
                                    leg1Team1Score: val,
                                  }));
                                }}
                                title={
                                  tie.isTwoLegged
                                    ? 'Gol Squadra 1 all’Andata'
                                    : 'Gol Squadra 1'
                                }
                                className="w-9 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xs font-black tabular-nums text-slate-900 dark:text-white"
                              />

                              {tie.isTwoLegged && (
                                <>
                                  <input
                                    type="number"
                                    min={0}
                                    max={99}
                                    placeholder="-"
                                    value={tie.leg2Team1Score ?? ''}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      const val =
                                        raw === ''
                                          ? null
                                          : Math.max(0, parseInt(raw, 10) || 0);
                                      handleUpdateSingleTie(tie.id, (prev) => ({
                                        ...prev,
                                        leg2Team1Score: val,
                                      }));
                                    }}
                                    title="Gol Squadra 1 al Ritorno"
                                    className="w-9 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xs font-black tabular-nums text-slate-900 dark:text-white"
                                  />
                                  <span
                                    className={`w-8 h-7 rounded-lg flex items-center justify-center text-xs font-black tabular-nums ${
                                      isTeam1Winner
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                    title="Totale Gol tra Andata e Ritorno"
                                  >
                                    {aggTeam1 !== null ? aggTeam1 : '-'}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Team 2 Row */}
                          <div
                            className={`px-3 py-2 flex items-center justify-between gap-2 ${
                              isTeam2Winner
                                ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                                : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <TeamCrest
                                team={team2}
                                name={team2?.name || '?'}
                                size="xs"
                              />
                              <select
                                value={tie.team2Id}
                                onChange={(e) =>
                                  handleUpdateSingleTie(tie.id, (prev) => ({
                                    ...prev,
                                    team2Id: e.target.value,
                                    manualWinnerTeamId: undefined,
                                  }))
                                }
                                className={`w-full bg-transparent text-xs font-extrabold truncate focus:outline-none cursor-pointer ${
                                  isTeam2Winner
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                <option value="">— Scegli Squadra 2 —</option>
                                {selectableTeams.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                              {isTeam2Winner && (
                                <span
                                  className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0"
                                  title="Qualificata!"
                                >
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>

                            {/* Score Inputs for Team 2 */}
                            <div className="flex items-center gap-1 shrink-0">
                              <input
                                type="number"
                                min={0}
                                max={99}
                                placeholder="-"
                                value={tie.leg1Team2Score ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const val =
                                    raw === ''
                                      ? null
                                      : Math.max(0, parseInt(raw, 10) || 0);
                                  handleUpdateSingleTie(tie.id, (prev) => ({
                                    ...prev,
                                    leg1Team2Score: val,
                                  }));
                                }}
                                title={
                                  tie.isTwoLegged
                                    ? 'Gol Squadra 2 all’Andata'
                                    : 'Gol Squadra 2'
                                }
                                className="w-9 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xs font-black tabular-nums text-slate-900 dark:text-white"
                              />

                              {tie.isTwoLegged && (
                                <>
                                  <input
                                    type="number"
                                    min={0}
                                    max={99}
                                    placeholder="-"
                                    value={tie.leg2Team2Score ?? ''}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      const val =
                                        raw === ''
                                          ? null
                                          : Math.max(0, parseInt(raw, 10) || 0);
                                      handleUpdateSingleTie(tie.id, (prev) => ({
                                        ...prev,
                                        leg2Team2Score: val,
                                      }));
                                    }}
                                    title="Gol Squadra 2 al Ritorno"
                                    className="w-9 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xs font-black tabular-nums text-slate-900 dark:text-white"
                                  />
                                  <span
                                    className={`w-8 h-7 rounded-lg flex items-center justify-center text-xs font-black tabular-nums ${
                                      isTeam2Winner
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                    title="Totale Gol tra Andata e Ritorno"
                                  >
                                    {aggTeam2 !== null ? aggTeam2 : '-'}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Optional Penalties Row (shown automatically on aggregate draw or when toggled) */}
                          {showPenaltiesRow && (
                            <div className="px-3 py-1.5 bg-amber-500/10 border-t border-amber-500/30 flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-extrabold text-amber-800 dark:text-amber-300">
                                🎯 Rigori (d.c.r.):
                              </span>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={0}
                                  max={30}
                                  placeholder="Sq1"
                                  value={tie.penaltiesTeam1 ?? ''}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    handleUpdateSingleTie(tie.id, (prev) => ({
                                      ...prev,
                                      penaltiesTeam1:
                                        raw === ''
                                          ? null
                                          : Math.max(0, parseInt(raw, 10) || 0),
                                    }));
                                  }}
                                  className="w-11 px-1.5 py-0.5 rounded border border-amber-400 bg-white dark:bg-slate-900 text-center font-black text-xs"
                                />
                                <span>-</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={30}
                                  placeholder="Sq2"
                                  value={tie.penaltiesTeam2 ?? ''}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    handleUpdateSingleTie(tie.id, (prev) => ({
                                      ...prev,
                                      penaltiesTeam2:
                                        raw === ''
                                          ? null
                                          : Math.max(0, parseInt(raw, 10) || 0),
                                    }));
                                  }}
                                  className="w-11 px-1.5 py-0.5 rounded border border-amber-400 bg-white dark:bg-slate-900 text-center font-black text-xs"
                                />
                              </div>
                            </div>
                          )}

                          {/* Bottom Action Strip: Open Full Match Editor for Goalscorers & Cards */}
                          {tie.team1Id && tie.team2Id && (
                            <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-1 text-[10px]">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenLegInMatchEditor(tie, 1)
                                  }
                                  className="px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-extrabold flex items-center gap-1 transition cursor-pointer"
                                  title="Inserisci marcatori, minuti, rigori e cartellini"
                                >
                                  <Edit3 className="w-2.5 h-2.5" />
                                  {tie.isTwoLegged
                                    ? '⚽ Marcatori Andata'
                                    : '⚽ Marcatori & Eventi'}
                                </button>

                                {tie.isTwoLegged && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenLegInMatchEditor(tie, 2)
                                    }
                                    className="px-2 py-0.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 font-extrabold flex items-center gap-1 transition cursor-pointer"
                                    title="Inserisci marcatori, minuti e cartellini del Ritorno"
                                  >
                                    <Edit3 className="w-2.5 h-2.5" />
                                    ⚽ Ritorno
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setPenaltiesOpenTieId((prev) =>
                                    prev === tie.id ? null : tie.id
                                  )
                                }
                                className="text-slate-400 hover:text-amber-500 font-bold cursor-pointer"
                                title="Aggiungi risultato calci di rigore"
                              >
                                d.c.r.
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Visual Connector Arrow to Next Column */}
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
    </div>
  );
};
