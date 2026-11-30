import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Calendar,
  Columns,
  Crown,
  LayoutGrid,
  MapPin,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  Users,
  Wand2,
} from 'lucide-react';
import {
  EventType,
  LineupPlayerSlot,
  Match,
  MatchEvent,
  PlayerRole,
  SquadPlayer,
  Team,
  TeamMatchLineup,
  TeamSide,
} from '../types';
import { TeamCrest } from './TeamCrest';
import { formatItalianDate } from './MatchHistoryView';

export interface FormationTemplate {
  name: string;
  // 11 slots: index 0 is POR, followed by DIF, CEN, ATT
  // relativeX: 0..100 within the team's half (0 = goal line, 100 = center line)
  // relativeY: 0..100 from top touchline (0) to bottom touchline (100)
  slots: { role: PlayerRole; rx: number; ry: number }[];
}

export const FORMATION_TEMPLATES: Record<string, FormationTemplate> = {
  '4-3-3': {
    name: '4-3-3',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 32, ry: 14 },
      { role: 'DIF', rx: 30, ry: 38 },
      { role: 'DIF', rx: 30, ry: 62 },
      { role: 'DIF', rx: 32, ry: 86 },
      { role: 'CEN', rx: 57, ry: 24 },
      { role: 'CEN', rx: 53, ry: 50 },
      { role: 'CEN', rx: 57, ry: 76 },
      { role: 'ATT', rx: 83, ry: 18 },
      { role: 'ATT', rx: 87, ry: 50 },
      { role: 'ATT', rx: 83, ry: 82 },
    ],
  },
  '3-5-2': {
    name: '3-5-2',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 30, ry: 22 },
      { role: 'DIF', rx: 28, ry: 50 },
      { role: 'DIF', rx: 30, ry: 78 },
      { role: 'CEN', rx: 56, ry: 12 },
      { role: 'CEN', rx: 55, ry: 33 },
      { role: 'CEN', rx: 51, ry: 50 },
      { role: 'CEN', rx: 55, ry: 67 },
      { role: 'CEN', rx: 56, ry: 88 },
      { role: 'ATT', rx: 84, ry: 35 },
      { role: 'ATT', rx: 84, ry: 65 },
    ],
  },
  '4-4-2': {
    name: '4-4-2',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 32, ry: 14 },
      { role: 'DIF', rx: 30, ry: 38 },
      { role: 'DIF', rx: 30, ry: 62 },
      { role: 'DIF', rx: 32, ry: 86 },
      { role: 'CEN', rx: 58, ry: 14 },
      { role: 'CEN', rx: 55, ry: 38 },
      { role: 'CEN', rx: 55, ry: 62 },
      { role: 'CEN', rx: 58, ry: 86 },
      { role: 'ATT', rx: 84, ry: 35 },
      { role: 'ATT', rx: 84, ry: 65 },
    ],
  },
  '4-2-3-1': {
    name: '4-2-3-1',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 31, ry: 14 },
      { role: 'DIF', rx: 29, ry: 38 },
      { role: 'DIF', rx: 29, ry: 62 },
      { role: 'DIF', rx: 31, ry: 86 },
      { role: 'CEN', rx: 50, ry: 35 },
      { role: 'CEN', rx: 50, ry: 65 },
      { role: 'CEN', rx: 70, ry: 18 },
      { role: 'CEN', rx: 71, ry: 50 },
      { role: 'CEN', rx: 70, ry: 82 },
      { role: 'ATT', rx: 88, ry: 50 },
    ],
  },
  '3-4-2-1': {
    name: '3-4-2-1',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 30, ry: 22 },
      { role: 'DIF', rx: 28, ry: 50 },
      { role: 'DIF', rx: 30, ry: 78 },
      { role: 'CEN', rx: 52, ry: 13 },
      { role: 'CEN', rx: 50, ry: 38 },
      { role: 'CEN', rx: 50, ry: 62 },
      { role: 'CEN', rx: 52, ry: 87 },
      { role: 'ATT', rx: 72, ry: 32 },
      { role: 'ATT', rx: 72, ry: 68 },
      { role: 'ATT', rx: 88, ry: 50 },
    ],
  },
  '4-3-1-2': {
    name: '4-3-1-2',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 31, ry: 14 },
      { role: 'DIF', rx: 29, ry: 38 },
      { role: 'DIF', rx: 29, ry: 62 },
      { role: 'DIF', rx: 31, ry: 86 },
      { role: 'CEN', rx: 52, ry: 24 },
      { role: 'CEN', rx: 49, ry: 50 },
      { role: 'CEN', rx: 52, ry: 76 },
      { role: 'CEN', rx: 71, ry: 50 },
      { role: 'ATT', rx: 86, ry: 34 },
      { role: 'ATT', rx: 86, ry: 66 },
    ],
  },
  '3-4-3': {
    name: '3-4-3',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 30, ry: 22 },
      { role: 'DIF', rx: 28, ry: 50 },
      { role: 'DIF', rx: 30, ry: 78 },
      { role: 'CEN', rx: 55, ry: 14 },
      { role: 'CEN', rx: 53, ry: 38 },
      { role: 'CEN', rx: 53, ry: 62 },
      { role: 'CEN', rx: 55, ry: 86 },
      { role: 'ATT', rx: 82, ry: 18 },
      { role: 'ATT', rx: 86, ry: 50 },
      { role: 'ATT', rx: 82, ry: 82 },
    ],
  },
  '5-3-2': {
    name: '5-3-2',
    slots: [
      { role: 'POR', rx: 11, ry: 50 },
      { role: 'DIF', rx: 33, ry: 10 },
      { role: 'DIF', rx: 29, ry: 30 },
      { role: 'DIF', rx: 27, ry: 50 },
      { role: 'DIF', rx: 29, ry: 70 },
      { role: 'DIF', rx: 33, ry: 90 },
      { role: 'CEN', rx: 56, ry: 25 },
      { role: 'CEN', rx: 54, ry: 50 },
      { role: 'CEN', rx: 56, ry: 75 },
      { role: 'ATT', rx: 84, ry: 35 },
      { role: 'ATT', rx: 84, ry: 65 },
    ],
  },
};

const ROLE_COLORS: Record<PlayerRole, string> = {
  POR: 'bg-amber-500 text-slate-950',
  DIF: 'bg-sky-500 text-white',
  CEN: 'bg-emerald-500 text-white',
  ATT: 'bg-rose-500 text-white',
};

const DEFAULT_JERSEY_BY_INDEX = [1, 2, 4, 6, 3, 8, 5, 10, 7, 9, 11];

export function createEmptyLineup(formation = '4-3-3', coachName = ''): TeamMatchLineup {
  const tpl = FORMATION_TEMPLATES[formation] || FORMATION_TEMPLATES['4-3-3'];
  const starters: LineupPlayerSlot[] = tpl.slots.map((s, idx) => ({
    slotIndex: idx,
    playerName: '',
    jerseyNumber: DEFAULT_JERSEY_BY_INDEX[idx] || idx + 1,
    role: s.role,
  }));
  return {
    formation: tpl.name,
    coachName,
    starters,
    bench: [],
  };
}

export function normalizeLineup(
  raw: TeamMatchLineup | undefined,
  defaultFormation = '4-3-3',
  defaultCoach = ''
): TeamMatchLineup {
  if (!raw || !Array.isArray(raw.starters) || raw.starters.length === 0) {
    return createEmptyLineup(defaultFormation, defaultCoach);
  }
  const tpl =
    FORMATION_TEMPLATES[raw.formation] ||
    FORMATION_TEMPLATES[defaultFormation] ||
    FORMATION_TEMPLATES['4-3-3'];
  const starters: LineupPlayerSlot[] = Array.from({ length: 11 }, (_, idx) => {
    const existing = raw.starters[idx];
    const tplSlot = tpl.slots[idx] || { role: 'CEN' as PlayerRole, rx: 50, ry: 50 };
    return {
      slotIndex: idx,
      playerName: existing?.playerName || '',
      jerseyNumber:
        existing?.jerseyNumber !== undefined
          ? existing.jerseyNumber
          : DEFAULT_JERSEY_BY_INDEX[idx] || idx + 1,
      role: existing?.role || tplSlot.role,
      isCaptain: existing?.isCaptain,
      isMvp: existing?.isMvp,
      subbedOutMinute: existing?.subbedOutMinute,
      subbedInPlayerName: existing?.subbedInPlayerName,
      customX: existing?.customX,
      customY: existing?.customY,
    };
  });
  return {
    formation: tpl.name,
    coachName: raw.coachName ?? defaultCoach,
    starters,
    bench: Array.isArray(raw.bench) ? raw.bench : [],
  };
}

interface MatchLineupPitchViewProps {
  homeTeam?: Team;
  awayTeam?: Team;
  homeTeamName: string;
  awayTeamName: string;
  homeLineup: TeamMatchLineup;
  awayLineup: TeamMatchLineup;
  events: MatchEvent[];
  mvpPlayerName?: string;
  stadium?: string;
  attendance?: number;
  referee?: string;
  date?: string;
  time?: string;
  notes?: string;
  allMatches: Match[];
  readOnly?: boolean;
  onChangeHomeLineup?: (next: TeamMatchLineup) => void;
  onChangeAwayLineup?: (next: TeamMatchLineup) => void;
  onChangeMvp?: (playerName: string | undefined) => void;
  onQuickAddEvent?: (side: TeamSide, playerName: string, type: EventType) => void;
}

interface DragPayload {
  side: TeamSide;
  source: 'starter' | 'bench' | 'roster';
  index: number;
  playerName: string;
  jerseyNumber?: number;
  role: PlayerRole;
}

export const MatchLineupPitchView: React.FC<MatchLineupPitchViewProps> = ({
  homeTeam,
  awayTeam,
  homeTeamName,
  awayTeamName,
  homeLineup,
  awayLineup,
  events,
  mvpPlayerName,
  stadium,
  attendance,
  referee,
  date,
  time,
  notes,
  allMatches,
  readOnly = false,
  onChangeHomeLineup,
  onChangeAwayLineup,
  onChangeMvp,
  onQuickAddEvent,
}) => {
  const [viewMode, setViewMode] = useState<'pitch' | 'list'>('pitch');
  const [dragItem, setDragItem] = useState<DragPayload | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const [activeCardMenuKey, setActiveCardMenuKey] = useState<string | null>(null);
  const [newBenchNameHome, setNewBenchNameHome] = useState('');
  const [newBenchNumHome, setNewBenchNumHome] = useState('');
  const [newBenchRoleHome, setNewBenchRoleHome] = useState<PlayerRole>('CEN');
  const [newBenchNameAway, setNewBenchNameAway] = useState('');
  const [newBenchNumAway, setNewBenchNumAway] = useState('');
  const [newBenchRoleAway, setNewBenchRoleAway] = useState<PlayerRole>('CEN');

  const pitchRef = useRef<HTMLDivElement | null>(null);

  // Compute live match events per player name (goals, cards, assists)
  const playerEventsSummary = useMemo(() => {
    const map = new Map<
      string,
      { goals: number; yellow: number; red: number; assists: number }
    >();
    const ensure = (key: string) => {
      if (!map.has(key)) {
        map.set(key, { goals: 0, yellow: 0, red: 0, assists: 0 });
      }
      return map.get(key)!;
    };

    for (const ev of events) {
      if (ev.playerName && ev.playerName.trim()) {
        const key = `${ev.side}::${ev.playerName.trim().toLowerCase()}`;
        const item = ensure(key);
        if (
          ev.type === 'GOAL' ||
          ev.type === 'PENALTY_GOAL' ||
          ev.type === 'FREE_KICK_GOAL'
        ) {
          item.goals += 1;
        } else if (ev.type === 'YELLOW_CARD') {
          item.yellow += 1;
        } else if (
          ev.type === 'RED_CARD' ||
          ev.type === 'SECOND_YELLOW_RED'
        ) {
          item.red += 1;
        }
      }
      if (ev.assistPlayerName && ev.assistPlayerName.trim()) {
        const aKey = `${ev.side}::${ev.assistPlayerName.trim().toLowerCase()}`;
        const aItem = ensure(aKey);
        aItem.assists += 1;
      }
    }
    return map;
  }, [events]);

  // Known squad players for autocomplete & quick roster chips (from team.roster + historical lineups & events)
  const getKnownTeamSquad = (team?: Team, teamId?: string): SquadPlayer[] => {
    const map = new Map<string, SquadPlayer>();
    if (team?.roster) {
      for (const p of team.roster) {
        if (p.name.trim()) {
          map.set(p.name.trim().toLowerCase(), p);
        }
      }
    }
    if (teamId) {
      for (const m of allMatches) {
        const lu =
          m.homeTeamId === teamId
            ? m.homeLineup
            : m.awayTeamId === teamId
            ? m.awayLineup
            : undefined;
        if (lu) {
          for (const s of [...(lu.starters || []), ...(lu.bench || [])]) {
            if (s.playerName.trim() && !map.has(s.playerName.trim().toLowerCase())) {
              map.set(s.playerName.trim().toLowerCase(), {
                id: `sp-${s.playerName}`,
                name: s.playerName.trim(),
                jerseyNumber: s.jerseyNumber,
                role: s.role || 'CEN',
              });
            }
          }
        }
        for (const ev of m.events) {
          const evTeamId = ev.side === 'home' ? m.homeTeamId : m.awayTeamId;
          if (
            evTeamId === teamId &&
            ev.playerName.trim() &&
            ev.playerName !== 'Giocatore N.D.' &&
            !map.has(ev.playerName.trim().toLowerCase())
          ) {
            map.set(ev.playerName.trim().toLowerCase(), {
              id: `sp-${ev.playerName}`,
              name: ev.playerName.trim(),
              role: 'ATT',
            });
          }
        }
      }
    }
    return Array.from(map.values());
  };

  const homeKnownSquad = useMemo(
    () => getKnownTeamSquad(homeTeam, homeTeam?.id),
    [homeTeam, allMatches]
  );
  const awayKnownSquad = useMemo(
    () => getKnownTeamSquad(awayTeam, awayTeam?.id),
    [awayTeam, allMatches]
  );

  const updateLineupForSide = (
    side: TeamSide,
    updater: (prev: TeamMatchLineup) => TeamMatchLineup
  ) => {
    if (readOnly) return;
    if (side === 'home' && onChangeHomeLineup) {
      onChangeHomeLineup(updater(homeLineup));
    } else if (side === 'away' && onChangeAwayLineup) {
      onChangeAwayLineup(updater(awayLineup));
    }
  };

  const handleFormationChange = (side: TeamSide, newFormation: string) => {
    const tpl =
      FORMATION_TEMPLATES[newFormation] || FORMATION_TEMPLATES['4-3-3'];
    updateLineupForSide(side, (prev) => ({
      ...prev,
      formation: tpl.name,
      starters: prev.starters.map((s, idx) => ({
        ...s,
        role: tpl.slots[idx]?.role || s.role,
        // Reset custom coordinates so cards snap cleanly to the new tactical formation
        customX: undefined,
        customY: undefined,
      })),
    }));
  };

  // Load most recent lineup of this team from past matches (or fill from known squad)
  const handleLoadLastTeamLineup = (side: TeamSide) => {
    const targetTeam = side === 'home' ? homeTeam : awayTeam;
    if (!targetTeam) return;

    const sortedMatches = [...allMatches].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    for (const m of sortedMatches) {
      if (
        m.homeTeamId === targetTeam.id &&
        m.homeLineup &&
        m.homeLineup.starters.some((s) => s.playerName.trim())
      ) {
        const foundHomeLineup = m.homeLineup;
        updateLineupForSide(side, () =>
          normalizeLineup(
            foundHomeLineup,
            foundHomeLineup.formation,
            foundHomeLineup.coachName
          )
        );
        return;
      }
      if (
        m.awayTeamId === targetTeam.id &&
        m.awayLineup &&
        m.awayLineup.starters.some((s) => s.playerName.trim())
      ) {
        const foundAwayLineup = m.awayLineup;
        updateLineupForSide(side, () =>
          normalizeLineup(
            foundAwayLineup,
            foundAwayLineup.formation,
            foundAwayLineup.coachName
          )
        );
        return;
      }
    }

    // Fallback: populate with known squad players of that team
    const squad = side === 'home' ? homeKnownSquad : awayKnownSquad;
    if (squad.length > 0) {
      updateLineupForSide(side, (prev) => ({
        ...prev,
        coachName: prev.coachName || targetTeam.coachName || '',
        starters: prev.starters.map((slot, idx) => {
          const candidate = squad[idx];
          if (!candidate) return slot;
          return {
            ...slot,
            playerName: candidate.name,
            jerseyNumber: candidate.jerseyNumber || slot.jerseyNumber,
          };
        }),
      }));
    }
  };

  // Card-on-Card Swap (Starter <-> Starter, Bench -> Starter, Roster -> Starter)
  const handleDropOnStarterCard = (
    targetSide: TeamSide,
    targetStarterIdx: number
  ) => {
    if (!dragItem || readOnly) return;
    setDragOverKey(null);

    if (dragItem.side !== targetSide) {
      setDragItem(null);
      return;
    }

    updateLineupForSide(targetSide, (prev) => {
      const nextStarters = prev.starters.map((s) => ({ ...s }));
      const nextBench = prev.bench.map((b) => ({ ...b }));
      const targetSlot = nextStarters[targetStarterIdx];

      if (dragItem.source === 'starter') {
        if (dragItem.index === targetStarterIdx) return prev;
        const sourceSlot = nextStarters[dragItem.index];
        // Swap player details between the two starter cards while keeping each slot's tactical coordinates & role!
        const tmpName = targetSlot.playerName;
        const tmpNum = targetSlot.jerseyNumber;
        const tmpCap = targetSlot.isCaptain;
        const tmpMvp = targetSlot.isMvp;
        const tmpSubMin = targetSlot.subbedOutMinute;
        const tmpSubIn = targetSlot.subbedInPlayerName;

        nextStarters[targetStarterIdx] = {
          ...targetSlot,
          playerName: sourceSlot.playerName,
          jerseyNumber: sourceSlot.jerseyNumber,
          isCaptain: sourceSlot.isCaptain,
          isMvp: sourceSlot.isMvp,
          subbedOutMinute: sourceSlot.subbedOutMinute,
          subbedInPlayerName: sourceSlot.subbedInPlayerName,
        };

        nextStarters[dragItem.index] = {
          ...sourceSlot,
          playerName: tmpName,
          jerseyNumber: tmpNum,
          isCaptain: tmpCap,
          isMvp: tmpMvp,
          subbedOutMinute: tmpSubMin,
          subbedInPlayerName: tmpSubIn,
        };
      } else if (dragItem.source === 'bench') {
        const benchSlot = nextBench[dragItem.index];
        if (!benchSlot) return prev;
        const oldStarterName = targetSlot.playerName;
        const oldStarterNum = targetSlot.jerseyNumber;

        nextStarters[targetStarterIdx] = {
          ...targetSlot,
          playerName: benchSlot.playerName,
          jerseyNumber: benchSlot.jerseyNumber || targetSlot.jerseyNumber,
        };

        if (oldStarterName.trim()) {
          nextBench[dragItem.index] = {
            ...benchSlot,
            playerName: oldStarterName,
            jerseyNumber: oldStarterNum,
          };
        } else {
          nextBench.splice(dragItem.index, 1);
        }
      } else if (dragItem.source === 'roster') {
        nextStarters[targetStarterIdx] = {
          ...targetSlot,
          playerName: dragItem.playerName,
          jerseyNumber: dragItem.jerseyNumber || targetSlot.jerseyNumber,
        };
      }

      return {
        ...prev,
        starters: nextStarters,
        bench: nextBench,
      };
    });

    setDragItem(null);
  };

  // Free drag repositioning on the pitch canvas
  const handleDropOnPitchCanvas = (e: React.DragEvent<HTMLDivElement>) => {
    if (!dragItem || dragItem.source !== 'starter' || readOnly) return;
    if (!pitchRef.current) return;

    const rect = pitchRef.current.getBoundingClientRect();
    const clickXPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPercent = ((e.clientY - rect.top) / rect.height) * 100;

    const clampedY = Math.max(8, Math.min(92, clickYPercent));

    // Convert global pitch X (0..100) into team-half relative X (0..100)
    let relativeHalfX = 50;
    if (dragItem.side === 'home') {
      // Home occupies left half: global 4%..48% -> relative 8%..96%
      const clampedGlobalX = Math.max(4, Math.min(48, clickXPercent));
      relativeHalfX = (clampedGlobalX / 50) * 100;
    } else {
      // Away occupies right half (mirrored): global 52%..96% -> relative 8%..96%
      const clampedGlobalX = Math.max(52, Math.min(96, clickXPercent));
      relativeHalfX = ((100 - clampedGlobalX) / 50) * 100;
    }

    const starterIdx = dragItem.index;
    updateLineupForSide(dragItem.side, (prev) => ({
      ...prev,
      starters: prev.starters.map((s, idx) =>
        idx === starterIdx
          ? {
              ...s,
              customX: Math.round(relativeHalfX),
              customY: Math.round(clampedY),
            }
          : s
      ),
    }));

    setDragItem(null);
    setDragOverKey(null);
  };

  const handleAddBenchPlayer = (side: TeamSide) => {
    const name = (side === 'home' ? newBenchNameHome : newBenchNameAway).trim();
    if (!name) return;
    const numRaw = side === 'home' ? newBenchNumHome : newBenchNumAway;
    const role = side === 'home' ? newBenchRoleHome : newBenchRoleAway;
    const num = numRaw ? parseInt(numRaw, 10) || undefined : undefined;

    updateLineupForSide(side, (prev) => ({
      ...prev,
      bench: [
        ...prev.bench,
        {
          slotIndex: prev.bench.length,
          playerName: name,
          jerseyNumber: num,
          role,
        },
      ],
    }));

    if (side === 'home') {
      setNewBenchNameHome('');
      setNewBenchNumHome('');
    } else {
      setNewBenchNameAway('');
      setNewBenchNumAway('');
    }
  };

  // Compute global pitch coordinates (left %, top %) for a starter slot
  const getGlobalPitchCoords = (
    side: TeamSide,
    formationName: string,
    slot: LineupPlayerSlot,
    idx: number
  ): { leftPercent: number; topPercent: number } => {
    const tpl =
      FORMATION_TEMPLATES[formationName] || FORMATION_TEMPLATES['4-3-3'];
    const tplSlot = tpl.slots[idx] || { role: 'CEN', rx: 50, ry: 50 };

    const rx = slot.customX !== undefined ? slot.customX : tplSlot.rx;
    const ry = slot.customY !== undefined ? slot.customY : tplSlot.ry;

    // Home is on left half (0%..48%), Away is on right half (100%..52%)
    const leftPercent =
      side === 'home' ? 2 + (rx / 100) * 45 : 98 - (rx / 100) * 45;
    const topPercent = Math.max(8, Math.min(92, ry));

    return { leftPercent, topPercent };
  };

  const renderPitchCard = (
    side: TeamSide,
    slot: LineupPlayerSlot,
    idx: number,
    team: Team | undefined,
    formationName: string
  ) => {
    const { leftPercent, topPercent } = getGlobalPitchCoords(
      side,
      formationName,
      slot,
      idx
    );
    const cardKey = `${side}-starter-${idx}`;
    const isDragOver = dragOverKey === cardKey;
    const isMenuOpen = activeCardMenuKey === cardKey;

    const evStats = slot.playerName.trim()
      ? playerEventsSummary.get(
          `${side}::${slot.playerName.trim().toLowerCase()}`
        )
      : undefined;

    const isMvp =
      Boolean(slot.playerName.trim()) &&
      (slot.isMvp ||
        (mvpPlayerName &&
          mvpPlayerName.toLowerCase() ===
            slot.playerName.trim().toLowerCase()));

    const primaryColor =
      team?.primaryColor || (side === 'home' ? '#0284c7' : '#e11d48');

    return (
      <div
        key={cardKey}
        draggable={!readOnly}
        onDragStart={(e) => {
          e.stopPropagation();
          setDragItem({
            side,
            source: 'starter',
            index: idx,
            playerName: slot.playerName,
            jerseyNumber: slot.jerseyNumber,
            role: slot.role,
          });
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (dragItem && dragItem.side === side) {
            setDragOverKey(cardKey);
          }
        }}
        onDragLeave={() => {
          if (dragOverKey === cardKey) setDragOverKey(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleDropOnStarterCard(side, idx);
        }}
        style={{
          left: `${leftPercent}%`,
          top: `${topPercent}%`,
        }}
        className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 w-[104px] sm:w-[116px] select-none transition-transform ${
          !readOnly ? 'cursor-grab active:cursor-grabbing' : ''
        } ${
          isDragOver
            ? 'scale-115 ring-4 ring-amber-400 z-30'
            : isMenuOpen
            ? 'z-40 scale-105'
            : 'hover:scale-105 hover:z-20'
        }`}
      >
        {/* Live Match Badges Floating Above Card (Goals, Cards, Captain, MVP, Sub) */}
        <div className="flex items-center justify-center gap-0.5 mb-0.5 min-h-[16px]">
          {slot.isCaptain && (
            <span
              className="px-1 rounded bg-amber-400 text-slate-950 text-[9px] font-black shadow-xs"
              title="Capitano"
            >
              C
            </span>
          )}
          {isMvp && (
            <span
              className="px-1 rounded bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[9px] font-black shadow-xs flex items-center gap-0.5"
              title="MVP / Migliore in Campo"
            >
              ★ MVP
            </span>
          )}
          {evStats && evStats.goals > 0 && (
            <span className="px-1 rounded bg-white text-slate-900 text-[9px] font-black shadow-xs">
              ⚽{evStats.goals > 1 ? `x${evStats.goals}` : ''}
            </span>
          )}
          {evStats && evStats.yellow > 0 && (
            <span className="text-[10px] drop-shadow">🟨</span>
          )}
          {evStats && evStats.red > 0 && (
            <span className="text-[10px] drop-shadow">🟥</span>
          )}
          {slot.subbedInPlayerName && (
            <span
              className="px-1 rounded bg-sky-500 text-white text-[8px] font-black shadow-xs"
              title={`Sostituito da ${slot.subbedInPlayerName}${
                slot.subbedOutMinute ? ` al ${slot.subbedOutMinute}'` : ''
              }`}
            >
              🔄
            </span>
          )}
        </div>

        {/* Sports Player Card Body */}
        <div
          className={`rounded-xl overflow-hidden shadow-lg border transition ${
            isMvp
              ? 'bg-slate-950/95 border-amber-400 ring-2 ring-amber-400/50'
              : slot.playerName.trim()
              ? 'bg-slate-900/95 border-white/30'
              : 'bg-slate-900/75 border-dashed border-white/40'
          }`}
        >
          {/* Card Top Jersey Header */}
          <div
            style={{ backgroundColor: primaryColor }}
            className="px-2 py-0.5 flex items-center justify-between text-white"
          >
            <div className="flex items-center gap-1">
              {!readOnly ? (
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={slot.jerseyNumber ?? ''}
                  onChange={(e) => {
                    const num = parseInt(e.target.value, 10) || undefined;
                    updateLineupForSide(side, (prev) => ({
                      ...prev,
                      starters: prev.starters.map((s, i) =>
                        i === idx ? { ...s, jerseyNumber: num } : s
                      ),
                    }));
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-6 bg-black/25 rounded text-[10px] font-black text-center text-white focus:outline-none"
                  title="Numero di maglia"
                />
              ) : (
                <span className="text-[10px] font-black">
                  #{slot.jerseyNumber || idx + 1}
                </span>
              )}
              <span
                className={`px-1 rounded text-[8px] font-black ${
                  ROLE_COLORS[slot.role]
                }`}
              >
                {slot.role}
              </span>
            </div>

            {!readOnly && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveCardMenuKey((prev) =>
                    prev === cardKey ? null : cardKey
                  );
                }}
                className="text-[10px] text-white/90 hover:text-white font-black px-1 cursor-pointer"
                title="Opzioni carta (Capitano, MVP, Gol rapido, Sostituzione)"
              >
                •••
              </button>
            )}
          </div>

          {/* Card Player Name Input */}
          <div className="p-1.5">
            {!readOnly ? (
              <input
                type="text"
                list={`squad-datalist-${side}`}
                value={slot.playerName}
                onChange={(e) => {
                  const val = e.target.value;
                  // Auto-fill jersey number if matching a known squad player
                  const squad =
                    side === 'home' ? homeKnownSquad : awayKnownSquad;
                  const matched = squad.find(
                    (sp) => sp.name.toLowerCase() === val.trim().toLowerCase()
                  );
                  updateLineupForSide(side, (prev) => ({
                    ...prev,
                    starters: prev.starters.map((s, i) =>
                      i === idx
                        ? {
                            ...s,
                            playerName: val,
                            jerseyNumber:
                              matched?.jerseyNumber || s.jerseyNumber,
                          }
                        : s
                    ),
                  }));
                }}
                placeholder={`Giocatore ${idx + 1}...`}
                className="w-full bg-transparent text-center text-[11px] font-extrabold text-white placeholder:text-slate-400 focus:outline-none truncate"
              />
            ) : (
              <div className="text-center text-[11px] font-extrabold text-white truncate">
                {slot.playerName || '—'}
              </div>
            )}

            {slot.subbedInPlayerName && (
              <div className="text-[9px] text-sky-300 font-bold text-center truncate mt-0.5">
                ↪ {slot.subbedInPlayerName}
                {slot.subbedOutMinute ? ` (${slot.subbedOutMinute}')` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Quick Action Popover Menu on Card */}
        {isMenuOpen && !readOnly && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-1 p-2 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl text-white text-[10px] space-y-1.5 w-44"
          >
            <div className="font-black text-emerald-400 truncate border-b border-slate-800 pb-1">
              {slot.playerName || `Slot #${idx + 1}`}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  updateLineupForSide(side, (prev) => ({
                    ...prev,
                    starters: prev.starters.map((s, i) => ({
                      ...s,
                      isCaptain: i === idx ? !s.isCaptain : false,
                    })),
                  }));
                }}
                className={`flex-1 py-1 px-1.5 rounded font-extrabold cursor-pointer ${
                  slot.isCaptain
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                © Capitano
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!slot.playerName.trim()) return;
                  const nextMvp = isMvp ? undefined : slot.playerName.trim();
                  if (onChangeMvp) onChangeMvp(nextMvp);
                  updateLineupForSide(side, (prev) => ({
                    ...prev,
                    starters: prev.starters.map((s, i) => ({
                      ...s,
                      isMvp: i === idx ? !isMvp : false,
                    })),
                  }));
                }}
                className={`flex-1 py-1 px-1.5 rounded font-extrabold cursor-pointer ${
                  isMvp
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                ★ MVP
              </button>
            </div>

            {/* 1-Click Quick Event Registration directly from Card */}
            {onQuickAddEvent && slot.playerName.trim() && (
              <div className="flex items-center gap-1 pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onQuickAddEvent(side, slot.playerName.trim(), 'GOAL');
                    setActiveCardMenuKey(null);
                  }}
                  className="flex-1 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer"
                  title="Aggiungi subito un Gol di questo giocatore alla partita"
                >
                  +⚽ Gol
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onQuickAddEvent(
                      side,
                      slot.playerName.trim(),
                      'YELLOW_CARD'
                    );
                    setActiveCardMenuKey(null);
                  }}
                  className="py-1 px-2 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-black cursor-pointer"
                  title="Aggiungi Ammonizione"
                >
                  +🟨
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onQuickAddEvent(side, slot.playerName.trim(), 'RED_CARD');
                    setActiveCardMenuKey(null);
                  }}
                  className="py-1 px-2 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-black cursor-pointer"
                  title="Aggiungi Espulsione"
                >
                  +🟥
                </button>
              </div>
            )}

            {/* Quick Substitution Input */}
            <div className="pt-1 border-t border-slate-800 space-y-1">
              <div className="text-[9px] text-slate-400 font-bold">
                🔄 Sostituito da (Panchina):
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  list={`squad-datalist-${side}`}
                  value={slot.subbedInPlayerName || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateLineupForSide(side, (prev) => ({
                      ...prev,
                      starters: prev.starters.map((s, i) =>
                        i === idx ? { ...s, subbedInPlayerName: val } : s
                      ),
                    }));
                  }}
                  placeholder="Chi entra..."
                  className="flex-1 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-white"
                />
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={slot.subbedOutMinute ?? ''}
                  onChange={(e) => {
                    const min = parseInt(e.target.value, 10) || undefined;
                    updateLineupForSide(side, (prev) => ({
                      ...prev,
                      starters: prev.starters.map((s, i) =>
                        i === idx ? { ...s, subbedOutMinute: min } : s
                      ),
                    }));
                  }}
                  placeholder="Min'"
                  className="w-11 px-1 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-center text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveCardMenuKey(null)}
              className="w-full py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
            >
              Chiudi
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
      {/* Autocomplete datalists for both teams */}
      <datalist id="squad-datalist-home">
        {homeKnownSquad.map((p) => (
          <option key={p.id} value={p.name} />
        ))}
      </datalist>
      <datalist id="squad-datalist-away">
        {awayKnownSquad.map((p) => (
          <option key={p.id} value={p.name} />
        ))}
      </datalist>

      {/* TOP HEADER & VIEW SWITCHER (VISUALE CAMPO <-> VISUALE ELENCO VERTICALE) */}
      <div className="p-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-500" />
            Formazioni Ufficiali & Lavagna Tattica
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {viewMode === 'pitch'
              ? 'Trascina una carta sopra un’altra carta per scambiare rapidamente i giocatori ("Carta su Carta"), oppure trascinala dalla panchina!'
              : 'Visuale a elenco contrapposto con linea divisoria centrale e riepilogo informazioni partita sotto.'}
          </p>
        </div>

        {/* Toggle Switch: Visuale Campo <-> Visuale Elenco Verticale */}
        <div className="inline-flex rounded-xl p-1 bg-slate-200/80 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setViewMode('pitch')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'pitch'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            🏟️ Visuale Campo & Carte
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            📋 Visuale Elenco Verticale
          </button>
        </div>
      </div>

      {/* TEAM FORMATION & COACH CONTROLS BAR */}
      <div className="px-4 py-3 bg-white dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Home Team Tactical Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-2">
            <TeamCrest team={homeTeam} name={homeTeamName} size="sm" />
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white">
                {homeTeamName}
              </div>
              <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Squadra di Casa
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              disabled={readOnly}
              value={homeLineup.formation}
              onChange={(e) => handleFormationChange('home', e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-black text-slate-900 dark:text-white"
              title="Modulo tattico Casa"
            >
              {Object.keys(FORMATION_TEMPLATES).map((f) => (
                <option key={f} value={f}>
                  Modulo {f}
                </option>
              ))}
            </select>

            <input
              type="text"
              disabled={readOnly}
              value={homeLineup.coachName || ''}
              onChange={(e) =>
                updateLineupForSide('home', (prev) => ({
                  ...prev,
                  coachName: e.target.value,
                }))
              }
              placeholder="All. (Mister)..."
              className="w-32 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
            />

            {!readOnly && (
              <button
                type="button"
                onClick={() => handleLoadLastTeamLineup('home')}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                title="Carica automaticamente il modulo e gli 11 titolari dell'ultima partita giocata da questa squadra"
              >
                <Wand2 className="w-3 h-3" />
                Ultima Formazione
              </button>
            )}
          </div>
        </div>

        {/* Away Team Tactical Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-2">
            <TeamCrest team={awayTeam} name={awayTeamName} size="sm" />
            <div>
              <div className="text-xs font-black text-slate-900 dark:text-white">
                {awayTeamName}
              </div>
              <div className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                Squadra Ospite
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              disabled={readOnly}
              value={awayLineup.formation}
              onChange={(e) => handleFormationChange('away', e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-black text-slate-900 dark:text-white"
              title="Modulo tattico Ospite"
            >
              {Object.keys(FORMATION_TEMPLATES).map((f) => (
                <option key={f} value={f}>
                  Modulo {f}
                </option>
              ))}
            </select>

            <input
              type="text"
              disabled={readOnly}
              value={awayLineup.coachName || ''}
              onChange={(e) =>
                updateLineupForSide('away', (prev) => ({
                  ...prev,
                  coachName: e.target.value,
                }))
              }
              placeholder="All. (Mister)..."
              className="w-32 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
            />

            {!readOnly && (
              <button
                type="button"
                onClick={() => handleLoadLastTeamLineup('away')}
                className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 border border-sky-500/30 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                title="Carica automaticamente il modulo e gli 11 titolari dell'ultima partita giocata da questa squadra"
              >
                <Wand2 className="w-3 h-3" />
                Ultima Formazione
              </button>
            )}
          </div>
        </div>
      </div>

      {/* VIEW MODE 1: INTERACTIVE FOOTBALL PITCH WITH DRAG & DROP PLAYER CARDS */}
      {viewMode === 'pitch' && (
        <div className="p-4 space-y-4">
          <div
            ref={pitchRef}
            onClick={() => setActiveCardMenuKey(null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDropOnPitchCanvas}
            className="relative w-full h-[540px] sm:h-[580px] rounded-2xl overflow-hidden border-4 border-emerald-950 shadow-inner select-none"
            style={{
              background:
                'repeating-linear-gradient(90deg, #15803d 0%, #15803d 10%, #166534 10%, #166534 20%)',
            }}
          >
            {/* PITCH WHITE LINES & MARKINGS */}
            <div className="absolute inset-3 border-2 border-white/75 rounded-lg pointer-events-none">
              {/* Halfway Line */}
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/75 -translate-x-1/2" />
              {/* Center Circle */}
              <div className="absolute left-1/2 top-1/2 w-32 h-32 rounded-full border-2 border-white/75 -translate-x-1/2 -translate-y-1/2" />
              {/* Center Spot */}
              <div className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full bg-white -translate-x-1/2 -translate-y-1/2" />

              {/* Left Penalty Area (Home Goal) */}
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-24 h-60 border-r-2 border-y-2 border-white/75" />
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-9 h-28 border-r-2 border-y-2 border-white/75" />

              {/* Right Penalty Area (Away Goal) */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-24 h-60 border-l-2 border-y-2 border-white/75" />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-28 border-l-2 border-y-2 border-white/75" />
            </div>

            {/* Pitch Half Watermark Headers */}
            <div className="absolute top-4 left-6 z-0 pointer-events-none flex items-center gap-2 bg-slate-950/45 backdrop-blur-2xs px-3 py-1 rounded-full text-white text-xs font-black">
              <span>{homeTeamName}</span>
              <span className="text-emerald-300">({homeLineup.formation})</span>
            </div>
            <div className="absolute top-4 right-6 z-0 pointer-events-none flex items-center gap-2 bg-slate-950/45 backdrop-blur-2xs px-3 py-1 rounded-full text-white text-xs font-black">
              <span>{awayTeamName}</span>
              <span className="text-sky-300">({awayLineup.formation})</span>
            </div>

            {/* Reset Custom Coordinates Button if any card was moved manually */}
            {!readOnly &&
              (homeLineup.starters.some((s) => s.customX !== undefined) ||
                awayLineup.starters.some((s) => s.customX !== undefined)) && (
                <button
                  type="button"
                  onClick={() => {
                    updateLineupForSide('home', (prev) => ({
                      ...prev,
                      starters: prev.starters.map((s) => ({
                        ...s,
                        customX: undefined,
                        customY: undefined,
                      })),
                    }));
                    updateLineupForSide('away', (prev) => ({
                      ...prev,
                      starters: prev.starters.map((s) => ({
                        ...s,
                        customX: undefined,
                        customY: undefined,
                      })),
                    }));
                  }}
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-slate-900/90 hover:bg-slate-900 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Riallinea Carte al Modulo
                </button>
              )}

            {/* Render 11 Home Cards */}
            {homeLineup.starters.map((slot, idx) =>
              renderPitchCard('home', slot, idx, homeTeam, homeLineup.formation)
            )}

            {/* Render 11 Away Cards */}
            {awayLineup.starters.map((slot, idx) =>
              renderPitchCard('away', slot, idx, awayTeam, awayLineup.formation)
            )}
          </div>

          {/* BENCH & SAVED SQUAD CARDS (DRAGGABLE ONTO PITCH CARDS!) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {(['home', 'away'] as TeamSide[]).map((side) => {
              const isHome = side === 'home';
              const lineup = isHome ? homeLineup : awayLineup;
              const tName = isHome ? homeTeamName : awayTeamName;
              const knownSquad = isHome ? homeKnownSquad : awayKnownSquad;
              const starterNamesSet = new Set(
                lineup.starters
                  .map((s) => s.playerName.trim().toLowerCase())
                  .filter(Boolean)
              );
              const benchNamesSet = new Set(
                lineup.bench
                  .map((b) => b.playerName.trim().toLowerCase())
                  .filter(Boolean)
              );
              const availableFromRoster = knownSquad.filter(
                (p) =>
                  !starterNamesSet.has(p.name.toLowerCase()) &&
                  !benchNamesSet.has(p.name.toLowerCase())
              );

              return (
                <div
                  key={side}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      🪑 Panchina & Rosa Rapida — {tName}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Trascina una carta sopra un titolare in campo per scambiarli!
                    </span>
                  </div>

                  {/* Current Bench Cards */}
                  <div className="flex flex-wrap gap-1.5">
                    {lineup.bench.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">
                        Nessun giocatore in panchina. Aggiungilo sotto o trascina dalla rosa memorizzata.
                      </span>
                    ) : (
                      lineup.bench.map((b, bIdx) => (
                        <div
                          key={bIdx}
                          draggable={!readOnly}
                          onDragStart={() =>
                            setDragItem({
                              side,
                              source: 'bench',
                              index: bIdx,
                              playerName: b.playerName,
                              jerseyNumber: b.jerseyNumber,
                              role: b.role,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-2xs text-xs font-bold cursor-grab active:cursor-grabbing"
                          title="Trascina questa carta sopra un giocatore in campo per effettuare lo scambio"
                        >
                          <span
                            className={`px-1 rounded text-[9px] font-black ${
                              ROLE_COLORS[b.role || 'CEN']
                            }`}
                          >
                            {b.role || 'CEN'}
                          </span>
                          {b.jerseyNumber && (
                            <span className="text-slate-400 font-black">
                              #{b.jerseyNumber}
                            </span>
                          )}
                          <span className="text-slate-900 dark:text-white">
                            {b.playerName}
                          </span>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                updateLineupForSide(side, (prev) => ({
                                  ...prev,
                                  bench: prev.bench.filter((_, i) => i !== bIdx),
                                }))
                              }
                              className="text-slate-400 hover:text-rose-500 ml-0.5 cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add Bench Player Form */}
                  {!readOnly && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <select
                        value={isHome ? newBenchRoleHome : newBenchRoleAway}
                        onChange={(e) =>
                          isHome
                            ? setNewBenchRoleHome(e.target.value as PlayerRole)
                            : setNewBenchRoleAway(e.target.value as PlayerRole)
                        }
                        className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                      >
                        <option value="POR">POR</option>
                        <option value="DIF">DIF</option>
                        <option value="CEN">CEN</option>
                        <option value="ATT">ATT</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        placeholder="N°"
                        value={isHome ? newBenchNumHome : newBenchNumAway}
                        onChange={(e) =>
                          isHome
                            ? setNewBenchNumHome(e.target.value)
                            : setNewBenchNumAway(e.target.value)
                        }
                        className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-center"
                      />
                      <input
                        type="text"
                        list={`squad-datalist-${side}`}
                        placeholder="Aggiungi giocatore in panchina..."
                        value={isHome ? newBenchNameHome : newBenchNameAway}
                        onChange={(e) =>
                          isHome
                            ? setNewBenchNameHome(e.target.value)
                            : setNewBenchNameAway(e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddBenchPlayer(side);
                          }
                        }}
                        className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddBenchPlayer(side)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                      >
                        + Panchina
                      </button>
                    </div>
                  )}

                  {/* Quick Draggable Chips from Remembered Team Roster */}
                  {!readOnly && availableFromRoster.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                        ⚡ Rosa Memorizzata {tName} (Trascina su una carta in campo):
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {availableFromRoster.slice(0, 18).map((sp, rIdx) => (
                          <span
                            key={sp.id}
                            draggable
                            onDragStart={() =>
                              setDragItem({
                                side,
                                source: 'roster',
                                index: rIdx,
                                playerName: sp.name,
                                jerseyNumber: sp.jerseyNumber,
                                role: sp.role,
                              })
                            }
                            onClick={() => {
                              // Clicking a roster chip fills the first empty starter slot (or adds to bench)
                              updateLineupForSide(side, (prev) => {
                                const emptyIdx = prev.starters.findIndex(
                                  (s) => !s.playerName.trim()
                                );
                                if (emptyIdx !== -1) {
                                  return {
                                    ...prev,
                                    starters: prev.starters.map((s, i) =>
                                      i === emptyIdx
                                        ? {
                                            ...s,
                                            playerName: sp.name,
                                            jerseyNumber:
                                              sp.jerseyNumber || s.jerseyNumber,
                                          }
                                        : s
                                    ),
                                  };
                                }
                                return {
                                  ...prev,
                                  bench: [
                                    ...prev.bench,
                                    {
                                      slotIndex: prev.bench.length,
                                      playerName: sp.name,
                                      jerseyNumber: sp.jerseyNumber,
                                      role: sp.role,
                                    },
                                  ],
                                };
                              });
                            }}
                            className="px-2 py-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-700/80 hover:bg-emerald-500/20 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-grab active:cursor-grabbing"
                            title="Trascina sopra una carta in campo o clicca per inserire nel primo posto libero"
                          >
                            {sp.jerseyNumber ? `#${sp.jerseyNumber} ` : ''}
                            {sp.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW MODE 2: VERTICAL SPLIT LIST WITH CENTRAL DIVIDER & MATCH INFO BELOW */}
      {viewMode === 'list' && (
        <div className="p-6 space-y-6">
          {/* Two Columns with Central Vertical Divider Line */}
          <div className="grid grid-cols-1 md:grid-cols-11 gap-6 items-start">
            {/* LEFT COLUMN: HOME TEAM VERTICAL LINEUP */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b-2 border-emerald-500/40">
                <div className="flex items-center gap-2.5">
                  <TeamCrest team={homeTeam} name={homeTeamName} size="md" />
                  <div>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">
                      {homeTeamName}
                    </h4>
                    <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      Modulo {homeLineup.formation}
                      {homeLineup.coachName
                        ? ` • All. ${homeLineup.coachName}`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* 11 Vertical Starters */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  11 Titolari
                </div>
                {homeLineup.starters.map((slot, idx) => {
                  const evStats = slot.playerName.trim()
                    ? playerEventsSummary.get(
                        `home::${slot.playerName.trim().toLowerCase()}`
                      )
                    : undefined;
                  const isMvp =
                    Boolean(slot.playerName.trim()) &&
                    (slot.isMvp ||
                      (mvpPlayerName &&
                        mvpPlayerName.toLowerCase() ===
                          slot.playerName.trim().toLowerCase()));

                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                          {slot.jerseyNumber || idx + 1}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ${
                            ROLE_COLORS[slot.role]
                          }`}
                        >
                          {slot.role}
                        </span>

                        {!readOnly ? (
                          <input
                            type="text"
                            list="squad-datalist-home"
                            value={slot.playerName}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateLineupForSide('home', (prev) => ({
                                ...prev,
                                starters: prev.starters.map((s, i) =>
                                  i === idx ? { ...s, playerName: val } : s
                                ),
                              }));
                            }}
                            placeholder={`Titolare ${idx + 1}...`}
                            className="w-full bg-transparent text-xs font-extrabold text-slate-900 dark:text-white focus:outline-none"
                          />
                        ) : (
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {slot.playerName || '—'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {slot.isCaptain && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                            C
                          </span>
                        )}
                        {isMvp && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-black">
                            ★ MVP
                          </span>
                        )}
                        {evStats && evStats.goals > 0 && (
                          <span className="text-xs font-black">
                            ⚽{evStats.goals > 1 ? `x${evStats.goals}` : ''}
                          </span>
                        )}
                        {evStats && evStats.yellow > 0 && (
                          <span className="text-xs">🟨</span>
                        )}
                        {evStats && evStats.red > 0 && (
                          <span className="text-xs">🟥</span>
                        )}
                        {slot.subbedInPlayerName && (
                          <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                            🔄 {slot.subbedInPlayerName}
                            {slot.subbedOutMinute
                              ? ` (${slot.subbedOutMinute}')`
                              : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Home Bench & Coach */}
              <div className="pt-2 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  A Disposizione (Panchina)
                </div>
                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300">
                  {homeLineup.bench.length === 0
                    ? 'Nessun giocatore inserito in panchina'
                    : homeLineup.bench
                        .map(
                          (b) =>
                            `${b.jerseyNumber ? `#${b.jerseyNumber} ` : ''}${
                              b.playerName
                            } (${b.role})`
                        )
                        .join(' • ')}
                </div>
                {homeLineup.coachName && (
                  <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300 px-1">
                    👔 Allenatore: <strong>{homeLineup.coachName}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* CENTER VERTICAL DIVIDER LINE */}
            <div className="hidden md:flex md:col-span-1 flex-col items-center justify-center self-stretch py-4">
              <div className="w-0.5 flex-1 bg-gradient-to-b from-transparent via-slate-300 dark:via-slate-700 to-transparent" />
              <div className="my-3 px-2.5 py-1.5 rounded-full bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest shadow-sm">
                VS
              </div>
              <div className="w-0.5 flex-1 bg-gradient-to-b from-transparent via-slate-300 dark:via-slate-700 to-transparent" />
            </div>

            {/* RIGHT COLUMN: AWAY TEAM VERTICAL LINEUP */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b-2 border-sky-500/40">
                <div className="flex items-center gap-2.5">
                  <TeamCrest team={awayTeam} name={awayTeamName} size="md" />
                  <div>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">
                      {awayTeamName}
                    </h4>
                    <span className="text-xs font-extrabold text-sky-600 dark:text-sky-400">
                      Modulo {awayLineup.formation}
                      {awayLineup.coachName
                        ? ` • All. ${awayLineup.coachName}`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* 11 Vertical Starters */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  11 Titolari
                </div>
                {awayLineup.starters.map((slot, idx) => {
                  const evStats = slot.playerName.trim()
                    ? playerEventsSummary.get(
                        `away::${slot.playerName.trim().toLowerCase()}`
                      )
                    : undefined;
                  const isMvp =
                    Boolean(slot.playerName.trim()) &&
                    (slot.isMvp ||
                      (mvpPlayerName &&
                        mvpPlayerName.toLowerCase() ===
                          slot.playerName.trim().toLowerCase()));

                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                          {slot.jerseyNumber || idx + 1}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ${
                            ROLE_COLORS[slot.role]
                          }`}
                        >
                          {slot.role}
                        </span>

                        {!readOnly ? (
                          <input
                            type="text"
                            list="squad-datalist-away"
                            value={slot.playerName}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateLineupForSide('away', (prev) => ({
                                ...prev,
                                starters: prev.starters.map((s, i) =>
                                  i === idx ? { ...s, playerName: val } : s
                                ),
                              }));
                            }}
                            placeholder={`Titolare ${idx + 1}...`}
                            className="w-full bg-transparent text-xs font-extrabold text-slate-900 dark:text-white focus:outline-none"
                          />
                        ) : (
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {slot.playerName || '—'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {slot.isCaptain && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                            C
                          </span>
                        )}
                        {isMvp && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-black">
                            ★ MVP
                          </span>
                        )}
                        {evStats && evStats.goals > 0 && (
                          <span className="text-xs font-black">
                            ⚽{evStats.goals > 1 ? `x${evStats.goals}` : ''}
                          </span>
                        )}
                        {evStats && evStats.yellow > 0 && (
                          <span className="text-xs">🟨</span>
                        )}
                        {evStats && evStats.red > 0 && (
                          <span className="text-xs">🟥</span>
                        )}
                        {slot.subbedInPlayerName && (
                          <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                            🔄 {slot.subbedInPlayerName}
                            {slot.subbedOutMinute
                              ? ` (${slot.subbedOutMinute}')`
                              : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Away Bench & Coach */}
              <div className="pt-2 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  A Disposizione (Panchina)
                </div>
                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300">
                  {awayLineup.bench.length === 0
                    ? 'Nessun giocatore inserito in panchina'
                    : awayLineup.bench
                        .map(
                          (b) =>
                            `${b.jerseyNumber ? `#${b.jerseyNumber} ` : ''}${
                              b.playerName
                            } (${b.role})`
                        )
                        .join(' • ')}
                </div>
                {awayLineup.coachName && (
                  <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300 px-1">
                    👔 Allenatore: <strong>{awayLineup.coachName}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* MATCH INFO BLOCK BELOW THE TWO VERTICAL LINEUPS */}
          <div className="pt-4 border-t-2 border-slate-200 dark:border-slate-800">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                  Stadio
                </div>
                <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {stadium && stadium.trim() ? stadium : 'Non specificato'}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-sky-500" />
                  Spettatori Presenti
                </div>
                <div className="font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {attendance && attendance > 0
                    ? `${attendance.toLocaleString('it-IT')} spettatori`
                    : 'Non specificati'}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-amber-500" />
                  Arbitro
                </div>
                <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {referee && referee.trim() ? referee : 'Non specificato'}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  Data & MVP
                </div>
                <div className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {date ? formatItalianDate(date) : '—'}
                  {time ? ` (${time})` : ''}
                  {mvpPlayerName ? ` • ★ MVP: ${mvpPlayerName}` : ''}
                </div>
              </div>

              {notes && notes.trim() && (
                <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-slate-600 dark:text-slate-300">
                  <strong>Note Partita:</strong> “{notes}”
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
