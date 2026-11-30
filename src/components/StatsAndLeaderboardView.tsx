import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  Flame,
  Palette,
  Plus,
  Scale,
  Search,
  Shield,
  Star,
  Swords,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  Competition,
  Match,
  StandingsZoneRule,
  Team,
  ZoneColorKey,
} from '../types';
import { getTeamsForCompetition } from '../data/seedData';
import { CompetitionBadge, TeamCrest } from './TeamCrest';
import { formatEventLabelIt, formatMinute } from '../services/excelService';
import { formatItalianDate } from './MatchHistoryView';

export const ZONE_COLOR_PALETTE: Record<
  ZoneColorKey,
  {
    name: string;
    rowClass: string;
    posBadgeClass: string;
    pillClass: string;
    dotClass: string;
  }
> = {
  sky: {
    name: 'Azzurro (Champions / Qualificazione)',
    rowClass:
      'border-l-4 border-l-sky-500 bg-sky-500/[0.06] dark:bg-sky-500/[0.11]',
    posBadgeClass: 'bg-sky-500 text-white',
    pillClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30',
    dotClass: 'bg-sky-500',
  },
  emerald: {
    name: 'Verde (Promozione / Ottavi / Campione)',
    rowClass:
      'border-l-4 border-l-emerald-500 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.11]',
    posBadgeClass: 'bg-emerald-600 text-white',
    pillClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
    dotClass: 'bg-emerald-500',
  },
  amber: {
    name: 'Giallo Oro (Playoff / Spareggi)',
    rowClass:
      'border-l-4 border-l-amber-500 bg-amber-500/[0.06] dark:bg-amber-500/[0.11]',
    posBadgeClass: 'bg-amber-500 text-white',
    pillClass:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
    dotClass: 'bg-amber-500',
  },
  orange: {
    name: 'Arancione (Europa League / Playout)',
    rowClass:
      'border-l-4 border-l-orange-500 bg-orange-500/[0.06] dark:bg-orange-500/[0.11]',
    posBadgeClass: 'bg-orange-500 text-white',
    pillClass:
      'bg-orange-500/15 text-orange-800 dark:text-orange-300 border border-orange-500/30',
    dotClass: 'bg-orange-500',
  },
  indigo: {
    name: 'Indaco (Coppe / Fase Finale)',
    rowClass:
      'border-l-4 border-l-indigo-500 bg-indigo-500/[0.06] dark:bg-indigo-500/[0.11]',
    posBadgeClass: 'bg-indigo-600 text-white',
    pillClass:
      'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30',
    dotClass: 'bg-indigo-500',
  },
  purple: {
    name: 'Viola (Conference / Qualificazione)',
    rowClass:
      'border-l-4 border-l-purple-500 bg-purple-500/[0.06] dark:bg-purple-500/[0.11]',
    posBadgeClass: 'bg-purple-600 text-white',
    pillClass:
      'bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30',
    dotClass: 'bg-purple-500',
  },
  teal: {
    name: 'Turchese (Salvezza / Obiettivo)',
    rowClass:
      'border-l-4 border-l-teal-500 bg-teal-500/[0.06] dark:bg-teal-500/[0.11]',
    posBadgeClass: 'bg-teal-600 text-white',
    pillClass:
      'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30',
    dotClass: 'bg-teal-500',
  },
  rose: {
    name: 'Rosso (Retrocessione / Eliminazione)',
    rowClass:
      'border-l-4 border-l-rose-500 bg-rose-500/[0.06] dark:bg-rose-500/[0.11]',
    posBadgeClass: 'bg-rose-600 text-white',
    pillClass:
      'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30',
    dotClass: 'bg-rose-500',
  },
};

interface StatsAndLeaderboardViewProps {
  matches: Match[];
  teams: Team[];
  competitions: Competition[];
  onSaveCompetition?: (comp: Competition) => void;
  onSaveTeam?: (team: Team) => void;
}

interface PlayerAggregatedStat {
  key: string;
  playerName: string;
  teamId: string;
  teamName: string;
  goals: number;
  openPlayGoals: number;
  penalties: number;
  freeKicks: number;
  ownGoals: number;
  missedPenalties: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  braces: number;
  hatTricks: number;
  matchesScoredIn: number;
  eventsLog: {
    match: Match;
    minuteStr: string;
    typeLabel: string;
    note?: string;
    isGoal: boolean;
  }[];
}

interface StandingsRow {
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  penaltyPoints: number;
  penaltyReason?: string;
  form: ('V' | 'P' | 'S')[];
}

export const StatsAndLeaderboardView: React.FC<StatsAndLeaderboardViewProps> = ({
  matches,
  teams,
  competitions,
  onSaveCompetition,
  onSaveTeam,
}) => {
  const [subTab, setSubTab] = useState<'scorers' | 'standings' | 'h2h'>('scorers');
  const [filterCompId, setFilterCompId] = useState(competitions[0]?.id || 'ALL');
  const [filterSeason, setFilterSeason] = useState('ALL');
  const [scorerSearch, setScorerSearch] = useState('');
  const [selectedPlayerModal, setSelectedPlayerModal] = useState<PlayerAggregatedStat | null>(null);
  const [penaltyModalTarget, setPenaltyModalTarget] = useState<{
    teamId: string;
    teamName: string;
    currentPoints: number;
    currentReason: string;
  } | null>(null);
  const [isZonesModalOpen, setIsZonesModalOpen] = useState(false);
  const [quickColorRowTarget, setQuickColorRowTarget] = useState<{
    teamId: string;
    teamName: string;
    position: number;
    mode: 'team' | 'position';
    startPos: number;
    endPos: number;
    color: ZoneColorKey | 'none';
    label: string;
  } | null>(null);
  const [selectedTeamProfileId, setSelectedTeamProfileId] = useState<string | null>(null);

  // H2H Team selectors
  const [h2hTeamAId, setH2hTeamAId] = useState(teams[0]?.id || '');
  const [h2hTeamBId, setH2hTeamBId] = useState(teams[1]?.id || teams[0]?.id || '');

  const teamMap = useMemo(() => {
    const map = new Map<string, Team>();
    for (const t of teams) map.set(t.id, t);
    return map;
  }, [teams]);

  const compMap = useMemo(() => {
    const map = new Map<string, Competition>();
    for (const c of competitions) map.set(c.id, c);
    return map;
  }, [competitions]);

  const availableSeasons = useMemo(() => {
    const set = new Set<string>();
    for (const m of matches) {
      if (m.season) set.add(m.season);
    }
    return Array.from(set).sort().reverse();
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.status === 'SCHEDULED') return false;
      if (filterCompId !== 'ALL' && m.competitionId !== filterCompId) return false;
      if (filterSeason !== 'ALL' && m.season !== filterSeason) return false;
      return true;
    });
  }, [matches, filterCompId, filterSeason]);

  // Global KPI stats for filtered matches
  const kpis = useMemo(() => {
    const totalMatches = filteredMatches.length;
    let totalGoals = 0;
    let penaltiesScored = 0;
    let penaltiesMissed = 0;
    let yellowCards = 0;
    let redCards = 0;

    for (const m of filteredMatches) {
      totalGoals += m.homeScore + m.awayScore;
      for (const ev of m.events) {
        if (ev.type === 'PENALTY_GOAL') penaltiesScored += 1;
        if (ev.type === 'PENALTY_MISS') penaltiesMissed += 1;
        if (ev.type === 'YELLOW_CARD') yellowCards += 1;
        if (ev.type === 'RED_CARD' || ev.type === 'SECOND_YELLOW_RED') redCards += 1;
      }
    }

    const avgGoals = totalMatches > 0 ? (totalGoals / totalMatches).toFixed(2) : '0.00';
    return {
      totalMatches,
      totalGoals,
      avgGoals,
      penaltiesScored,
      penaltiesMissed,
      yellowCards,
      redCards,
    };
  }, [filteredMatches]);

  // Compute Player Leaderboard
  const playerStats = useMemo(() => {
    const map = new Map<string, PlayerAggregatedStat>();

    const getOrCreate = (name: string, teamId: string, teamName: string): PlayerAggregatedStat => {
      const cleanName = name.trim();
      const key = `${cleanName.toLowerCase()}__${teamId}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          playerName: cleanName,
          teamId,
          teamName,
          goals: 0,
          openPlayGoals: 0,
          penalties: 0,
          freeKicks: 0,
          ownGoals: 0,
          missedPenalties: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
          braces: 0,
          hatTricks: 0,
          matchesScoredIn: 0,
          eventsLog: [],
        });
      }
      return map.get(key)!;
    };

    for (const m of filteredMatches) {
      // Track goals per player in this single match for braces/hat-tricks
      const matchGoalsPerPlayerKey = new Map<string, number>();

      for (const ev of m.events) {
        if (!ev.playerName.trim() || ev.playerName === 'Giocatore N.D.') continue;
        const teamId = ev.side === 'home' ? m.homeTeamId : m.awayTeamId;
        const teamName = ev.side === 'home' ? m.homeTeamName : m.awayTeamName;

        const stat = getOrCreate(ev.playerName, teamId, teamName);
        const isGoal =
          ev.type === 'GOAL' || ev.type === 'PENALTY_GOAL' || ev.type === 'FREE_KICK_GOAL';

        if (ev.type === 'GOAL') {
          stat.goals += 1;
          stat.openPlayGoals += 1;
        } else if (ev.type === 'PENALTY_GOAL') {
          stat.goals += 1;
          stat.penalties += 1;
        } else if (ev.type === 'FREE_KICK_GOAL') {
          stat.goals += 1;
          stat.freeKicks += 1;
        } else if (ev.type === 'OWN_GOAL') {
          stat.ownGoals += 1;
        } else if (ev.type === 'PENALTY_MISS') {
          stat.missedPenalties += 1;
        } else if (ev.type === 'YELLOW_CARD') {
          stat.yellowCards += 1;
        } else if (ev.type === 'RED_CARD' || ev.type === 'SECOND_YELLOW_RED') {
          stat.redCards += 1;
        }

        if (isGoal) {
          matchGoalsPerPlayerKey.set(stat.key, (matchGoalsPerPlayerKey.get(stat.key) || 0) + 1);
        }

        stat.eventsLog.push({
          match: m,
          minuteStr: formatMinute(ev),
          typeLabel: formatEventLabelIt(ev.type),
          note: ev.note,
          isGoal,
        });

        // Also credit Assist
        if (ev.assistPlayerName && ev.assistPlayerName.trim()) {
          const assistStat = getOrCreate(ev.assistPlayerName, teamId, teamName);
          assistStat.assists += 1;
          assistStat.eventsLog.push({
            match: m,
            minuteStr: formatMinute(ev),
            typeLabel: `Assist per ${ev.playerName}`,
            note: ev.note,
            isGoal: false,
          });
        }
      }

      for (const [pKey, count] of matchGoalsPerPlayerKey.entries()) {
        const st = map.get(pKey);
        if (st) {
          st.matchesScoredIn += 1;
          if (count === 2) st.braces += 1;
          if (count >= 3) st.hatTricks += 1;
        }
      }
    }

    const q = scorerSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((p) => {
        if (!q) return true;
        return (
          p.playerName.toLowerCase().includes(q) || p.teamName.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          b.goals - a.goals ||
          b.openPlayGoals - a.openPlayGoals ||
          b.assists - a.assists ||
          b.yellowCards - a.yellowCards
      );
  }, [filteredMatches, scorerSearch]);

  // Helper to resolve the competition that owns a team's point penalty
  const getTargetCompetitionForPenalty = (teamId: string): Competition | undefined => {
    if (filterCompId !== 'ALL') {
      return compMap.get(filterCompId);
    }
    const team = teamMap.get(teamId);
    if (team?.defaultCompetitionId && compMap.has(team.defaultCompetitionId)) {
      return compMap.get(team.defaultCompetitionId);
    }
    return competitions.find((c) => (c.teamIds || []).includes(teamId)) || competitions[0];
  };

  const getTeamPenalty = (teamId: string): { points: number; reason?: string } => {
    const comp = getTargetCompetitionForPenalty(teamId);
    if (!comp?.pointPenalties) return { points: 0 };
    const seasonKey = `${filterSeason}::${teamId}`;
    const allKey = `ALL::${teamId}`;
    const entry = comp.pointPenalties[seasonKey] || comp.pointPenalties[allKey];
    if (entry && entry.points > 0) return entry;
    return { points: 0 };
  };

  const handleSaveTeamPenalty = (teamId: string, points: number, reason: string) => {
    if (!onSaveCompetition) return;
    const comp = getTargetCompetitionForPenalty(teamId);
    if (!comp) return;
    const key = `${filterSeason}::${teamId}`;
    const allKey = `ALL::${teamId}`;
    const nextPenalties = { ...(comp.pointPenalties || {}) };
    const cleanPoints = Math.max(0, Math.round(points));
    if (cleanPoints === 0) {
      delete nextPenalties[key];
      delete nextPenalties[allKey];
    } else {
      nextPenalties[key] = { points: cleanPoints, reason: reason.trim() || undefined };
      nextPenalties[allKey] = { points: cleanPoints, reason: reason.trim() || undefined };
    }
    onSaveCompetition({
      ...comp,
      pointPenalties: nextPenalties,
    });
    setPenaltyModalTarget(null);
  };

  // Resolve active competition for Standings Zones & Banner Colors
  const activeStandingsCompetition = useMemo((): Competition | undefined => {
    if (filterCompId !== 'ALL') return compMap.get(filterCompId);
    return competitions[0];
  }, [filterCompId, compMap, competitions]);

  const getRowZoneInfo = (
    teamId: string,
    position: number
  ): { color: ZoneColorKey; label: string; isTeamOverride: boolean } | null => {
    const comp = activeStandingsCompetition || getTargetCompetitionForPenalty(teamId);
    if (!comp) return null;

    if (comp.teamZoneOverrides) {
      const seasonOverride =
        comp.teamZoneOverrides[`${filterSeason}::${teamId}`] ||
        comp.teamZoneOverrides[`ALL::${teamId}`];
      if (seasonOverride) {
        return {
          color: seasonOverride.color,
          label: seasonOverride.label,
          isTeamOverride: true,
        };
      }
    }

    if (comp.standingsZones && comp.standingsZones.length > 0) {
      const matched = comp.standingsZones.find(
        (z) => position >= z.startPos && position <= z.endPos
      );
      if (matched) {
        return {
          color: matched.color,
          label: matched.label,
          isTeamOverride: false,
        };
      }
    }

    return null;
  };

  const handleSaveQuickRowColor = () => {
    if (!quickColorRowTarget || !onSaveCompetition) return;
    const comp =
      activeStandingsCompetition ||
      getTargetCompetitionForPenalty(quickColorRowTarget.teamId);
    if (!comp) return;

    const sKey = `${filterSeason}::${quickColorRowTarget.teamId}`;
    const aKey = `ALL::${quickColorRowTarget.teamId}`;
    const nextOverrides = { ...(comp.teamZoneOverrides || {}) };
    let nextZones = [...(comp.standingsZones || [])];

    if (quickColorRowTarget.color === 'none') {
      delete nextOverrides[sKey];
      delete nextOverrides[aKey];
      if (quickColorRowTarget.mode === 'position') {
        nextZones = nextZones.filter(
          (z) =>
            !(
              quickColorRowTarget.position >= z.startPos &&
              quickColorRowTarget.position <= z.endPos
            )
        );
      }
    } else if (quickColorRowTarget.mode === 'team') {
      const cleanLabel =
        quickColorRowTarget.label.trim() ||
        ZONE_COLOR_PALETTE[quickColorRowTarget.color].name.split(' ')[0];
      nextOverrides[sKey] = {
        color: quickColorRowTarget.color,
        label: cleanLabel,
      };
      nextOverrides[aKey] = {
        color: quickColorRowTarget.color,
        label: cleanLabel,
      };
    } else {
      // Position range rule
      delete nextOverrides[sKey];
      delete nextOverrides[aKey];
      const start = Math.max(1, Math.min(quickColorRowTarget.startPos, quickColorRowTarget.endPos));
      const end = Math.max(start, Math.max(quickColorRowTarget.startPos, quickColorRowTarget.endPos));
      const cleanLabel =
        quickColorRowTarget.label.trim() || 'Zona Qualificazione';
      // Remove overlapping exact rule or replace
      nextZones = nextZones.filter(
        (z) => !(z.startPos === start && z.endPos === end)
      );
      nextZones.push({
        id: `zone-${Date.now()}`,
        startPos: start,
        endPos: end,
        color: quickColorRowTarget.color,
        label: cleanLabel,
      });
      nextZones.sort((a, b) => a.startPos - b.startPos);
    }

    onSaveCompetition({
      ...comp,
      teamZoneOverrides: nextOverrides,
      standingsZones: nextZones,
    });
    setQuickColorRowTarget(null);
  };

  // Compute League Standings Table (excludes knockout bracket ties so regular league table stays pure)
  const standings = useMemo(() => {
    const map = new Map<string, StandingsRow>();

    const ensureTeam = (teamId: string, teamName: string): StandingsRow => {
      if (!map.has(teamId)) {
        const currentTeamObj = teamMap.get(teamId);
        const pen = getTeamPenalty(teamId);
        map.set(teamId, {
          teamId,
          teamName: currentTeamObj?.name || teamName,
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          gf: 0,
          ga: 0,
          gd: 0,
          points: 0,
          penaltyPoints: pen.points,
          penaltyReason: pen.reason,
          form: [],
        });
      }
      return map.get(teamId)!;
    };

    // If a specific competition is selected, pre-seed all enrolled teams of that competition
    if (filterCompId !== 'ALL') {
      const enrolled = getTeamsForCompetition(filterCompId, competitions, teams);
      for (const t of enrolled) {
        ensureTeam(t.id, t.name);
      }
    }

    // Sort chronologically ascending so form array ends with latest matches (exclude knockout bracket matches)
    const chronological = [...filteredMatches]
      .filter((m) => !m.knockoutTieId)
      .sort((a, b) => a.date.localeCompare(b.date));

    for (const m of chronological) {
      const home = ensureTeam(m.homeTeamId, m.homeTeamName);
      const away = ensureTeam(m.awayTeamId, m.awayTeamName);

      home.played += 1;
      away.played += 1;
      home.gf += m.homeScore;
      home.ga += m.awayScore;
      home.gd = home.gf - home.ga;

      away.gf += m.awayScore;
      away.ga += m.homeScore;
      away.gd = away.gf - away.ga;

      if (m.homeScore > m.awayScore) {
        home.won += 1;
        home.points += 3;
        home.form.push('V');
        away.lost += 1;
        away.form.push('S');
      } else if (m.homeScore < m.awayScore) {
        away.won += 1;
        away.points += 3;
        away.form.push('V');
        home.lost += 1;
        home.form.push('S');
      } else {
        home.drawn += 1;
        away.drawn += 1;
        home.points += 1;
        away.points += 1;
        home.form.push('P');
        away.form.push('P');
      }
    }

    // Apply point penalties before sorting
    for (const row of map.values()) {
      if (row.penaltyPoints > 0) {
        row.points -= row.penaltyPoints;
      }
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.points - a.points ||
        b.gd - a.gd ||
        b.gf - a.gf ||
        a.teamName.localeCompare(b.teamName)
    );
  }, [filteredMatches, filterCompId, filterSeason, competitions, teams, teamMap, compMap]);

  // Compute Head-to-Head (Scontri Diretti)
  const h2hData = useMemo(() => {
    const h2hMatches = matches
      .filter(
        (m) =>
          m.status !== 'SCHEDULED' &&
          ((m.homeTeamId === h2hTeamAId && m.awayTeamId === h2hTeamBId) ||
            (m.homeTeamId === h2hTeamBId && m.awayTeamId === h2hTeamAId))
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    let winsA = 0;
    let draws = 0;
    let winsB = 0;
    let goalsA = 0;
    let goalsB = 0;

    for (const m of h2hMatches) {
      const aIsHome = m.homeTeamId === h2hTeamAId;
      const scoreA = aIsHome ? m.homeScore : m.awayScore;
      const scoreB = aIsHome ? m.awayScore : m.homeScore;
      goalsA += scoreA;
      goalsB += scoreB;
      if (scoreA > scoreB) winsA += 1;
      else if (scoreB > scoreA) winsB += 1;
      else draws += 1;
    }

    return {
      h2hMatches,
      winsA,
      draws,
      winsB,
      goalsA,
      goalsB,
    };
  }, [matches, h2hTeamAId, h2hTeamBId]);

  return (
    <div className="space-y-6 pb-10">
      {/* Top Filter & Sub-Navigation Bar */}
      <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setSubTab('scorers')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
              subTab === 'scorers'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Award className="w-4 h-4" />
            Classifica Marcatori & Cartellini
          </button>
          <button
            type="button"
            onClick={() => setSubTab('standings')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
              subTab === 'standings'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Classifica Squadre & Forma
          </button>
          <button
            type="button"
            onClick={() => setSubTab('h2h')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
              subTab === 'h2h'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Swords className="w-4 h-4" />
            Scontri Diretti (Testa a Testa)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterCompId}
            onChange={(e) => setFilterCompId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">🏆 Tutte le Competizioni</option>
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={filterSeason}
            onChange={(e) => setFilterSeason(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">📅 Tutte le Stagioni</option>
            {availableSeasons.map((s) => (
              <option key={s} value={s}>
                Stagione {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Partite Registrate
          </div>
          <div className="mt-1 text-3xl font-black tabular-nums text-slate-900 dark:text-white">
            {kpis.totalMatches}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Nel filtro selezionato
          </div>
        </div>

        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Reti Totali Segnate
          </div>
          <div className="mt-1 text-3xl font-black tabular-nums text-emerald-600 dark:text-emerald-400">
            {kpis.totalGoals}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Media: <strong>{kpis.avgGoals}</strong> gol/partita
          </div>
        </div>

        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Calci di Rigore
          </div>
          <div className="mt-1 text-3xl font-black tabular-nums text-slate-900 dark:text-white">
            {kpis.penaltiesScored}{' '}
            <span className="text-base font-bold text-slate-400">
              / {kpis.penaltiesScored + kpis.penaltiesMissed}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Trasformati ({kpis.penaltiesMissed} sbagliati)
          </div>
        </div>

        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Disciplina & Cartellini
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-3xl font-black tabular-nums text-amber-500">
              🟨 {kpis.yellowCards}
            </span>
            <span className="text-2xl font-black tabular-nums text-rose-500">
              🟥 {kpis.redCards}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Ammonizioni ed espulsioni
          </div>
        </div>
      </div>

      {/* SUB-TAB 1: SCORER LEADERBOARD */}
      {subTab === 'scorers' && (
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-emerald-500" />
                Classifica Capocannonieri, Assist & Disciplina
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clicca sul nome di un giocatore per aprire il riepilogo di tutte le partite in cui ha segnato.
              </p>
            </div>

            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={scorerSearch}
                onChange={(e) => setScorerSearch(e.target.value)}
                placeholder="Filtra giocatore o squadra..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {playerStats.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-sm">
              Nessun marcatore o evento registrato per i filtri selezionati.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Giocatore</th>
                    <th className="py-3 px-4">Squadra</th>
                    <th className="py-3 px-3 text-center bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                      ⚽ Gol Tot.
                    </th>
                    <th className="py-3 px-3 text-center">Su Azione</th>
                    <th className="py-3 px-3 text-center">🎯 Rigori (R)</th>
                    <th className="py-3 px-3 text-center">Punizioni</th>
                    <th className="py-3 px-3 text-center">👟 Assist</th>
                    <th className="py-3 px-3 text-center" title="Doppiette / Triplette">
                      2+ / 3+
                    </th>
                    <th className="py-3 px-3 text-center">🟨 Gialli</th>
                    <th className="py-3 px-3 text-center">🟥 Rossi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {playerStats.map((p, idx) => {
                    const team = teamMap.get(p.teamId);
                    return (
                      <tr
                        key={p.key}
                        onClick={() => setSelectedPlayerModal(p)}
                        className="hover:bg-emerald-50/50 dark:hover:bg-slate-800/60 transition cursor-pointer"
                      >
                        <td className="py-3 px-4 text-center font-black tabular-nums text-xs text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-extrabold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400">
                          {p.playerName}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <TeamCrest team={team} name={p.teamName} size="xs" />
                            <span className="font-semibold text-xs text-slate-700 dark:text-slate-300">
                              {p.teamName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center bg-emerald-500/5 font-black text-base tabular-nums text-emerald-600 dark:text-emerald-400">
                          {p.goals}
                        </td>
                        <td className="py-3 px-3 text-center font-bold tabular-nums text-slate-700 dark:text-slate-300">
                          {p.openPlayGoals}
                        </td>
                        <td className="py-3 px-3 text-center font-bold tabular-nums text-sky-600 dark:text-sky-400">
                          {p.penalties > 0 ? p.penalties : '-'}
                        </td>
                        <td className="py-3 px-3 text-center font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                          {p.freeKicks > 0 ? p.freeKicks : '-'}
                        </td>
                        <td className="py-3 px-3 text-center font-bold tabular-nums text-slate-700 dark:text-slate-300">
                          {p.assists > 0 ? p.assists : '-'}
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold tabular-nums text-slate-500">
                          {p.braces > 0 || p.hatTricks > 0
                            ? `${p.braces}D / ${p.hatTricks}T`
                            : '-'}
                        </td>
                        <td className="py-3 px-3 text-center font-bold tabular-nums text-amber-500">
                          {p.yellowCards > 0 ? p.yellowCards : '-'}
                        </td>
                        <td className="py-3 px-3 text-center font-bold tabular-nums text-rose-500">
                          {p.redCards > 0 ? p.redCards : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: LEAGUE STANDINGS TABLE */}
      {subTab === 'standings' && (
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-500" />
                Classifica Squadre & Fasce Obiettivi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clicca sul <strong>numero di posizione (1, 2, 3...)</strong> per colorare il banner di una squadra (Champions, Promozione, Playoff, Retrocessione), sul <strong>nome squadra</strong> per la scheda partite o sui <strong>Punti</strong> per eventuali penalità.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsZonesModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Palette className="w-4 h-4" />
              Colori & Fasce Classifica
            </button>
          </div>

          {standings.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-sm">
              Nessuna partita registrata per calcolare la classifica.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4 w-16 text-center">Pos</th>
                    <th className="py-3 px-4">Squadra & Obiettivo</th>
                    <th className="py-3 px-3 text-center bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                      Punti
                    </th>
                    <th className="py-3 px-3 text-center">PG</th>
                    <th className="py-3 px-3 text-center">V</th>
                    <th className="py-3 px-3 text-center">P</th>
                    <th className="py-3 px-3 text-center">S</th>
                    <th className="py-3 px-3 text-center">GF</th>
                    <th className="py-3 px-3 text-center">GS</th>
                    <th className="py-3 px-3 text-center">DR</th>
                    <th className="py-3 px-4 text-center">Ultime 5</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {standings.map((row, idx) => {
                    const pos = idx + 1;
                    const team = teamMap.get(row.teamId);
                    const last5 = row.form.slice(-5);
                    const zoneInfo = getRowZoneInfo(row.teamId, pos);
                    const palette = zoneInfo
                      ? ZONE_COLOR_PALETTE[zoneInfo.color]
                      : null;

                    return (
                      <tr
                        key={row.teamId}
                        className={`group transition hover:bg-slate-100/80 dark:hover:bg-slate-800/60 ${
                          palette ? palette.rowClass : ''
                        }`}
                      >
                        {/* Position + 1-Click Color Banner Button */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setQuickColorRowTarget({
                                teamId: row.teamId,
                                teamName: row.teamName,
                                position: pos,
                                mode: 'team',
                                startPos: pos,
                                endPos: pos,
                                color: zoneInfo ? zoneInfo.color : 'sky',
                                label: zoneInfo ? zoneInfo.label : 'Champions League',
                              })
                            }
                            title="Clicca per colorare il banner di questa squadra o di questa posizione in classifica"
                            className={`w-7 h-7 rounded-lg font-black tabular-nums text-xs inline-flex items-center justify-center transition cursor-pointer shadow-2xs ${
                              palette
                                ? palette.posBadgeClass
                                : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-indigo-600 hover:text-white'
                            }`}
                          >
                            {pos}
                          </button>
                        </td>

                        {/* Team Name (Clickable for Team Profile) + Favorite Star + Colored Zone Pill */}
                        <td className="py-2.5 px-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {team && onSaveTeam && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSaveTeam({
                                      ...team,
                                      isFavorite: !team.isFavorite,
                                    })
                                  }
                                  title={
                                    team.isFavorite
                                      ? 'Squadra Preferita (clicca per rimuovere)'
                                      : 'Segna come Squadra Preferita'
                                  }
                                  className={`transition cursor-pointer ${
                                    team.isFavorite
                                      ? 'text-amber-400 scale-110'
                                      : 'text-slate-300 dark:text-slate-700 opacity-0 group-hover:opacity-100 hover:text-amber-400'
                                  }`}
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      team.isFavorite ? 'fill-current' : ''
                                    }`}
                                  />
                                </button>
                              )}
                              <TeamCrest team={team} name={row.teamName} size="sm" />
                              <button
                                type="button"
                                onClick={() => setSelectedTeamProfileId(row.teamId)}
                                className="font-extrabold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition text-left cursor-pointer"
                                title="Clicca per aprire tutte le partite e i marcatori di questa squadra"
                              >
                                {row.teamName}
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {zoneInfo && palette && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuickColorRowTarget({
                                      teamId: row.teamId,
                                      teamName: row.teamName,
                                      position: pos,
                                      mode: zoneInfo.isTeamOverride
                                        ? 'team'
                                        : 'position',
                                      startPos: pos,
                                      endPos: pos,
                                      color: zoneInfo.color,
                                      label: zoneInfo.label,
                                    })
                                  }
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-tight transition cursor-pointer ${palette.pillClass}`}
                                  title="Clicca per modificare il colore o l'etichetta di questa fascia"
                                >
                                  {zoneInfo.label}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setQuickColorRowTarget({
                                    teamId: row.teamId,
                                    teamName: row.teamName,
                                    position: pos,
                                    mode: 'team',
                                    startPos: pos,
                                    endPos: pos,
                                    color: zoneInfo ? zoneInfo.color : 'emerald',
                                    label: zoneInfo ? zoneInfo.label : 'Promozione',
                                  })
                                }
                                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-indigo-500 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition cursor-pointer"
                                title="Colora banner squadra"
                              >
                                <Palette className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </td>

                        {/* Points Cell + Ultra-Discrete Penalty Trigger */}
                        <td className="py-2.5 px-3 text-center bg-emerald-500/5">
                          <div className="inline-flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setPenaltyModalTarget({
                                  teamId: row.teamId,
                                  teamName: row.teamName,
                                  currentPoints: row.penaltyPoints,
                                  currentReason: row.penaltyReason || '',
                                })
                              }
                              title="Clicca sui punti se vuoi assegnare o modificare una penalizzazione per questa squadra"
                              className="font-black text-base tabular-nums text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              {row.points}
                            </button>

                            {row.penaltyPoints > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPenaltyModalTarget({
                                    teamId: row.teamId,
                                    teamName: row.teamName,
                                    currentPoints: row.penaltyPoints,
                                    currentReason: row.penaltyReason || '',
                                  })
                                }
                                title={
                                  row.penaltyReason
                                    ? `Penalità -${row.penaltyPoints} pt: ${row.penaltyReason} (clicca per modificare)`
                                    : `Penalità -${row.penaltyPoints} pt (clicca per modificare)`
                                }
                                className="px-1 py-0.2 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-black tabular-nums cursor-pointer"
                              >
                                -{row.penaltyPoints}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setPenaltyModalTarget({
                                    teamId: row.teamId,
                                    teamName: row.teamName,
                                    currentPoints: 0,
                                    currentReason: '',
                                  })
                                }
                                title="Assegna punti di penalità"
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                              >
                                <Scale className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-center font-bold tabular-nums text-slate-700 dark:text-slate-300">
                          {row.played}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {row.won}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold tabular-nums text-amber-500">
                          {row.drawn}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold tabular-nums text-rose-500">
                          {row.lost}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                          {row.gf}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                          {row.ga}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold tabular-nums text-slate-800 dark:text-slate-200">
                          {row.gd > 0 ? `+${row.gd}` : row.gd}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center justify-center gap-1">
                            {last5.map((res, i) => (
                              <span
                                key={i}
                                className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center text-white ${
                                  res === 'V'
                                    ? 'bg-emerald-500'
                                    : res === 'P'
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                              >
                                {res}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Compact Footer: Colored Zones Legend + Subtle One-Line Penalty Note */}
          <div className="px-4 py-3 bg-slate-50/90 dark:bg-slate-800/50 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Legenda Fasce:
              </span>
              {(activeStandingsCompetition?.standingsZones || []).map((z) => {
                const pal = ZONE_COLOR_PALETTE[z.color];
                return (
                  <span
                    key={z.id}
                    onClick={() => setIsZonesModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer hover:underline"
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${pal.dotClass}`} />
                    <span>
                      {z.label} ({z.startPos === z.endPos ? `${z.startPos}°` : `${z.startPos}°-${z.endPos}°`})
                    </span>
                  </span>
                );
              })}
              <button
                type="button"
                onClick={() => setIsZonesModalOpen(true)}
                className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                + Personalizza Colori
              </button>
            </div>

            {/* Subtle, compact one-line note only if any team has a penalty */}
            {standings.some((r) => r.penaltyPoints > 0) && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  ⚖️ Penalità:
                </span>
                {standings
                  .filter((r) => r.penaltyPoints > 0)
                  .map((r) => (
                    <button
                      key={r.teamId}
                      type="button"
                      onClick={() =>
                        setPenaltyModalTarget({
                          teamId: r.teamId,
                          teamName: r.teamName,
                          currentPoints: r.penaltyPoints,
                          currentReason: r.penaltyReason || '',
                        })
                      }
                      className="hover:underline cursor-pointer"
                    >
                      {r.teamName} (-{r.penaltyPoints}
                      {r.penaltyReason ? `, ${r.penaltyReason}` : ''})
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: HEAD TO HEAD (SCONTRI DIRETTI) */}
      {subTab === 'h2h' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-11 gap-6 items-center">
              <div className="md:col-span-4 flex items-center gap-3">
                <TeamCrest team={teamMap.get(h2hTeamAId)} size="lg" />
                <select
                  value={h2hTeamAId}
                  onChange={(e) => setH2hTeamAId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-extrabold text-slate-900 dark:text-white"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 text-center">
                <div className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
                  Bilancio Scontri Diretti
                </div>
                <div className="mt-2 flex items-center justify-center gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                      {h2hData.winsA}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">Vittorie</div>
                  </div>
                  <div className="text-center px-3 border-x border-slate-200 dark:border-slate-700">
                    <div className="text-2xl font-black text-amber-500">{h2hData.draws}</div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">Pareggi</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-black text-sky-500">{h2hData.winsB}</div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">Vittorie</div>
                  </div>
                </div>
                <div className="mt-2 text-xs font-semibold text-slate-500">
                  Reti complessive: {h2hData.goalsA} - {h2hData.goalsB}
                </div>
              </div>

              <div className="md:col-span-4 flex items-center gap-3">
                <select
                  value={h2hTeamBId}
                  onChange={(e) => setH2hTeamBId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-extrabold text-slate-900 dark:text-white"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <TeamCrest team={teamMap.get(h2hTeamBId)} size="lg" />
              </div>
            </div>
          </div>

          {h2hData.h2hMatches.length === 0 ? (
            <div className="bg-white dark:bg-studio-card border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
              Nessuno scontro diretto registrato in archivio tra queste due squadre.
            </div>
          ) : (
            <div className="bg-white dark:bg-studio-card border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2">
                Precedenti in Archivio ({h2hData.h2hMatches.length})
              </h4>
              {h2hData.h2hMatches.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-bold text-slate-700 dark:text-slate-300">{m.date}</span>
                    <span>•</span>
                    <CompetitionBadge
                      competition={compMap.get(m.competitionId)}
                      name={m.competitionName}
                      size="sm"
                    />
                  </div>
                  <div className="flex items-center gap-3 font-extrabold text-sm">
                    <span>{m.homeTeamName}</span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white tabular-nums">
                      {m.homeScore} - {m.awayScore}
                    </span>
                    <span>{m.awayTeamName}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Player Match Breakdown Modal */}
      {selectedPlayerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col max-h-[82vh]">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TeamCrest
                  team={teamMap.get(selectedPlayerModal.teamId)}
                  name={selectedPlayerModal.teamName}
                  size="md"
                />
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {selectedPlayerModal.playerName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedPlayerModal.teamName} •{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {selectedPlayerModal.goals} Gol
                    </strong>{' '}
                    ({selectedPlayerModal.penalties} rigori) • {selectedPlayerModal.assists} Assist
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayerModal(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-2.5">
              {selectedPlayerModal.eventsLog.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {item.match.homeTeamName} {item.match.homeScore}-{item.match.awayScore}{' '}
                      {item.match.awayTeamName}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {formatItalianDate(item.match.date)} • {item.match.competitionName}
                      {item.note ? ` — “${item.note}”` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums">
                      {item.minuteStr} • {item.typeLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Point Penalty Assignment Modal */}
      {penaltyModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TeamCrest
                  team={teamMap.get(penaltyModalTarget.teamId)}
                  name={penaltyModalTarget.teamName}
                  size="md"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Penalizzazione Punti — {penaltyModalTarget.teamName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    I punti di penalità verranno sottratti automaticamente in classifica
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPenaltyModalTarget(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  Quanti punti di penalizzazione vuoi applicare?
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {[0, 1, 2, 3, 4, 5, 6, 8, 10, 15].map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() =>
                        setPenaltyModalTarget({
                          ...penaltyModalTarget,
                          currentPoints: pt,
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        penaltyModalTarget.currentPoints === pt
                          ? pt === 0
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-rose-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {pt === 0 ? 'Nessuna (0)' : `-${pt} pt`}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-500">Valore personalizzato:</span>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={penaltyModalTarget.currentPoints}
                    onChange={(e) =>
                      setPenaltyModalTarget({
                        ...penaltyModalTarget,
                        currentPoints: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="w-24 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-black text-center text-rose-600 dark:text-rose-400"
                  />
                  <span className="text-xs font-bold text-slate-500">punti in meno</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Motivazione / Nota (Opzionale)
                </label>
                <input
                  type="text"
                  value={penaltyModalTarget.currentReason}
                  onChange={(e) =>
                    setPenaltyModalTarget({
                      ...penaltyModalTarget,
                      currentReason: e.target.value,
                    })
                  }
                  placeholder="Es. Sentenza Giudice Sportivo, Irregolarità..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPenaltyModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSaveTeamPenalty(
                      penaltyModalTarget.teamId,
                      penaltyModalTarget.currentPoints,
                      penaltyModalTarget.currentReason
                    )
                  }
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  Salva Penalizzazione
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Row / Team Banner Color Modal */}
      {quickColorRowTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TeamCrest
                  team={teamMap.get(quickColorRowTarget.teamId)}
                  name={quickColorRowTarget.teamName}
                  size="md"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Colora Banner in Classifica — {quickColorRowTarget.teamName} (
                    {quickColorRowTarget.position}° posto)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Indica Champions, Promozione, Playoff, Retrocessione o qualsiasi obiettivo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickColorRowTarget(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Apply to specific team vs position range */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() =>
                    setQuickColorRowTarget({
                      ...quickColorRowTarget,
                      mode: 'team',
                    })
                  }
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    quickColorRowTarget.mode === 'team'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  🎯 Colora {quickColorRowTarget.teamName}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQuickColorRowTarget({
                      ...quickColorRowTarget,
                      mode: 'position',
                    })
                  }
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    quickColorRowTarget.mode === 'position'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  📊 Colora Fascia Posizioni
                </button>
              </div>

              {quickColorRowTarget.mode === 'position' && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                  <span>Dal posto:</span>
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={quickColorRowTarget.startPos}
                    onChange={(e) =>
                      setQuickColorRowTarget({
                        ...quickColorRowTarget,
                        startPos: Math.max(1, parseInt(e.target.value, 10) || 1),
                      })
                    }
                    className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                  <span>al posto:</span>
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={quickColorRowTarget.endPos}
                    onChange={(e) =>
                      setQuickColorRowTarget({
                        ...quickColorRowTarget,
                        endPos: Math.max(1, parseInt(e.target.value, 10) || 1),
                      })
                    }
                    className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                </div>
              )}

              {/* Quick Label Presets */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  1. Scegli Obiettivo Rapido o Scrivi Etichetta:
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {(
                    [
                      { label: 'Champions League', color: 'sky' },
                      { label: 'Qualificazione Ottavi', color: 'emerald' },
                      { label: 'Promozione Diretta', color: 'emerald' },
                      { label: 'Spareggi Playoff', color: 'amber' },
                      { label: 'Europa League', color: 'orange' },
                      { label: 'Conference League', color: 'purple' },
                      { label: 'Playout Salvezza', color: 'orange' },
                      { label: 'Retrocessione', color: 'rose' },
                      { label: 'Eliminata', color: 'rose' },
                    ] as { label: string; color: ZoneColorKey }[]
                  ).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setQuickColorRowTarget({
                          ...quickColorRowTarget,
                          color: preset.color,
                          label: preset.label,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                        quickColorRowTarget.label === preset.label
                          ? ZONE_COLOR_PALETTE[preset.color].posBadgeClass
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={quickColorRowTarget.label}
                  onChange={(e) =>
                    setQuickColorRowTarget({
                      ...quickColorRowTarget,
                      label: e.target.value,
                    })
                  }
                  placeholder="Scrivi etichetta personalizzata (es. Campione d'Italia, Promossa...)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white"
                />
              </div>

              {/* Color Swatches */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  2. Colore del Banner nella Riga:
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">
                  {(Object.keys(ZONE_COLOR_PALETTE) as ZoneColorKey[]).map(
                    (cKey) => {
                      const pal = ZONE_COLOR_PALETTE[cKey];
                      const isSel = quickColorRowTarget.color === cKey;
                      return (
                        <button
                          key={cKey}
                          type="button"
                          onClick={() =>
                            setQuickColorRowTarget({
                              ...quickColorRowTarget,
                              color: cKey,
                            })
                          }
                          className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                            isSel
                              ? 'border-slate-900 dark:border-white ring-2 ring-indigo-500/40 bg-slate-100 dark:bg-slate-800'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-full shrink-0 ${pal.dotClass}`}
                          />
                          <span className="truncate">
                            {pal.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    }
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setQuickColorRowTarget({
                        ...quickColorRowTarget,
                        color: 'none',
                      })
                    }
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                      quickColorRowTarget.color === 'none'
                        ? 'border-rose-500 bg-rose-500/10 text-rose-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Nessun Colore</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setQuickColorRowTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuickRowColor}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  Applica Colore in Classifica
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Standings Zones Configurator Modal */}
      {isZonesModalOpen && activeStandingsCompetition && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Palette className="w-5 h-5 text-indigo-500" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Fasce Colorate & Obiettivi Classifica —{' '}
                    {activeStandingsCompetition.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Configura i colori per fasce di posizione o applica un modello rapido con 1 clic
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsZonesModalOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* 1-Click Zone Templates */}
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Modelli Rapidi 1-Clic:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!onSaveCompetition) return;
                      onSaveCompetition({
                        ...activeStandingsCompetition,
                        standingsZones: [
                          {
                            id: 'z-1',
                            startPos: 1,
                            endPos: 4,
                            color: 'sky',
                            label: 'Champions League',
                          },
                          {
                            id: 'z-2',
                            startPos: 5,
                            endPos: 5,
                            color: 'orange',
                            label: 'Europa League',
                          },
                          {
                            id: 'z-3',
                            startPos: 6,
                            endPos: 6,
                            color: 'emerald',
                            label: 'Conference League',
                          },
                          {
                            id: 'z-4',
                            startPos: 18,
                            endPos: 20,
                            color: 'rose',
                            label: 'Retrocessione',
                          },
                        ],
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 text-xs font-extrabold cursor-pointer"
                  >
                    🇮🇹 Modello Serie A (20 squadre)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!onSaveCompetition) return;
                      onSaveCompetition({
                        ...activeStandingsCompetition,
                        standingsZones: [
                          {
                            id: 'z-1',
                            startPos: 1,
                            endPos: 8,
                            color: 'emerald',
                            label: 'Qualificazione Ottavi',
                          },
                          {
                            id: 'z-2',
                            startPos: 9,
                            endPos: 24,
                            color: 'amber',
                            label: 'Spareggi Playoff',
                          },
                          {
                            id: 'z-3',
                            startPos: 25,
                            endPos: 36,
                            color: 'rose',
                            label: 'Eliminate',
                          },
                        ],
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 text-xs font-extrabold cursor-pointer"
                  >
                    ⭐ Modello Champions League (36 squadre)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!onSaveCompetition) return;
                      onSaveCompetition({
                        ...activeStandingsCompetition,
                        standingsZones: [
                          {
                            id: 'z-1',
                            startPos: 1,
                            endPos: 2,
                            color: 'emerald',
                            label: 'Promozione Diretta',
                          },
                          {
                            id: 'z-2',
                            startPos: 3,
                            endPos: 8,
                            color: 'amber',
                            label: 'Playoff Promozione',
                          },
                          {
                            id: 'z-3',
                            startPos: 16,
                            endPos: 17,
                            color: 'orange',
                            label: 'Playout Salvezza',
                          },
                          {
                            id: 'z-4',
                            startPos: 18,
                            endPos: 20,
                            color: 'rose',
                            label: 'Retrocessione',
                          },
                        ],
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold cursor-pointer"
                  >
                    ⚔️ Modello Serie B (Promozione / Playoff / Playout)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!onSaveCompetition) return;
                      onSaveCompetition({
                        ...activeStandingsCompetition,
                        standingsZones: [],
                        teamZoneOverrides: {},
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-xs font-bold cursor-pointer"
                  >
                    Azzera Tutti i Colori
                  </button>
                </div>
              </div>

              {/* Editable List of Position Zones */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Fasce di Posizione Attive:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!onSaveCompetition) return;
                      const current =
                        activeStandingsCompetition.standingsZones || [];
                      onSaveCompetition({
                        ...activeStandingsCompetition,
                        standingsZones: [
                          ...current,
                          {
                            id: `z-${Date.now()}`,
                            startPos: 1,
                            endPos: 4,
                            color: 'sky',
                            label: 'Nuova Fascia',
                          },
                        ],
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Aggiungi Fascia
                  </button>
                </div>

                {(activeStandingsCompetition.standingsZones || []).length ===
                0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-400">
                    Nessuna fascia automatica configurata. Puoi cliccare su un modello rapido sopra, aggiungere una fascia o cliccare direttamente sul numero di posizione di qualsiasi squadra in classifica!
                  </div>
                ) : (
                  (activeStandingsCompetition.standingsZones || []).map(
                    (zone, zIdx) => (
                      <div
                        key={zone.id}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-500">Da</span>
                          <input
                            type="number"
                            min={1}
                            max={64}
                            value={zone.startPos}
                            onChange={(e) => {
                              if (!onSaveCompetition) return;
                              const next = [
                                ...(activeStandingsCompetition.standingsZones ||
                                  []),
                              ];
                              next[zIdx] = {
                                ...zone,
                                startPos: Math.max(
                                  1,
                                  parseInt(e.target.value, 10) || 1
                                ),
                              };
                              onSaveCompetition({
                                ...activeStandingsCompetition,
                                standingsZones: next,
                              });
                            }}
                            className="w-14 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                          />
                          <span className="font-bold text-slate-500">a</span>
                          <input
                            type="number"
                            min={1}
                            max={64}
                            value={zone.endPos}
                            onChange={(e) => {
                              if (!onSaveCompetition) return;
                              const next = [
                                ...(activeStandingsCompetition.standingsZones ||
                                  []),
                              ];
                              next[zIdx] = {
                                ...zone,
                                endPos: Math.max(
                                  1,
                                  parseInt(e.target.value, 10) || 1
                                ),
                              };
                              onSaveCompetition({
                                ...activeStandingsCompetition,
                                standingsZones: next,
                              });
                            }}
                            className="w-14 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                          />
                        </div>

                        <select
                          value={zone.color}
                          onChange={(e) => {
                            if (!onSaveCompetition) return;
                            const next = [
                              ...(activeStandingsCompetition.standingsZones ||
                                []),
                            ];
                            next[zIdx] = {
                              ...zone,
                              color: e.target.value as ZoneColorKey,
                            };
                            onSaveCompetition({
                              ...activeStandingsCompetition,
                              standingsZones: next,
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold"
                        >
                          {(
                            Object.keys(ZONE_COLOR_PALETTE) as ZoneColorKey[]
                          ).map((ck) => (
                            <option key={ck} value={ck}>
                              {ZONE_COLOR_PALETTE[ck].name}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          value={zone.label}
                          onChange={(e) => {
                            if (!onSaveCompetition) return;
                            const next = [
                              ...(activeStandingsCompetition.standingsZones ||
                                []),
                            ];
                            next[zIdx] = {
                              ...zone,
                              label: e.target.value,
                            };
                            onSaveCompetition({
                              ...activeStandingsCompetition,
                              standingsZones: next,
                            });
                          }}
                          placeholder="Etichetta fascia..."
                          className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-extrabold"
                        />

                        <button
                          type="button"
                          onClick={() => {
                            if (!onSaveCompetition) return;
                            const next = (
                              activeStandingsCompetition.standingsZones || []
                            ).filter((item) => item.id !== zone.id);
                            onSaveCompetition({
                              ...activeStandingsCompetition,
                              standingsZones: next,
                            });
                          }}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Rimuovi fascia"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )
                  )
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex justify-end">
              <button
                type="button"
                onClick={() => setIsZonesModalOpen(false)}
                className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Chiudi e Torna alla Classifica
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clickable Team Season Profile Modal (Partite Giocate & Marcatori della Squadra) */}
      {selectedTeamProfileId &&
        (() => {
          const team = teamMap.get(selectedTeamProfileId);
          const stRow = standings.find((r) => r.teamId === selectedTeamProfileId);
          const posIdx = standings.findIndex(
            (r) => r.teamId === selectedTeamProfileId
          );
          const teamMatches = filteredMatches
            .filter(
              (m) =>
                m.homeTeamId === selectedTeamProfileId ||
                m.awayTeamId === selectedTeamProfileId
            )
            .sort((a, b) => b.date.localeCompare(a.date));

          const teamScorers = playerStats.filter(
            (p) => p.teamId === selectedTeamProfileId && p.goals > 0
          );

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[86vh]">
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <TeamCrest
                      team={team}
                      name={team?.name || stRow?.teamName || ''}
                      size="lg"
                    />
                    <div>
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">
                        {team?.name || stRow?.teamName}
                      </h3>
                      {stRow && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <strong>{posIdx + 1}° posto</strong> in classifica •{' '}
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            {stRow.points} Punti
                          </strong>{' '}
                          ({stRow.won}V - {stRow.drawn}P - {stRow.lost}S) • Gol:{' '}
                          {stRow.gf} fatti / {stRow.ga} subiti
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTeamProfileId(null)}
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-5">
                  {/* Team Top Scorers Strip */}
                  {teamScorers.length > 0 && (
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                        ⚽ Marcatori Stagionali della Squadra
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {teamScorers.map((sc) => (
                          <span
                            key={sc.key}
                            className="px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-800 dark:text-emerald-300"
                          >
                            {sc.playerName}: <strong>{sc.goals} gol</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Team Matches List */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Tutte le Partite Giocate ({teamMatches.length})
                    </div>

                    {teamMatches.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        Nessuna partita giocata trovata per questa squadra.
                      </div>
                    ) : (
                      teamMatches.map((m) => {
                        const isHome = m.homeTeamId === selectedTeamProfileId;
                        const teamGoals = isHome ? m.homeScore : m.awayScore;
                        const oppGoals = isHome ? m.awayScore : m.homeScore;
                        const resChar =
                          teamGoals > oppGoals
                            ? 'V'
                            : teamGoals < oppGoals
                            ? 'S'
                            : 'P';

                        return (
                          <div
                            key={m.id}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-6 h-6 rounded-lg font-black text-white flex items-center justify-center shrink-0 ${
                                  resChar === 'V'
                                    ? 'bg-emerald-500'
                                    : resChar === 'P'
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                              >
                                {resChar}
                              </span>
                              <div>
                                <div className="font-extrabold text-slate-900 dark:text-white">
                                  {m.homeTeamName} vs {m.awayTeamName}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {formatItalianDate(m.date)} •{' '}
                                  {m.stageOrMatchday || m.competitionName}
                                </div>
                              </div>
                            </div>

                            <span className="px-3 py-1 rounded-lg bg-slate-900 text-white font-black tabular-nums text-sm">
                              {m.homeScore} - {m.awayScore}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};
