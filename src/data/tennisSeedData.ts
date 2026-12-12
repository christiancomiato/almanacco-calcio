import {
  TennisDatabaseSchema,
  TennisMatch,
  TennisMatchOutcome,
  TennisPlayer,
  TennisRoundType,
  TennisSetScore,
  TennisSurface,
  TennisTournament,
  TennisTournamentCategory,
} from '../types';

export const TENNIS_SURFACE_META: Record<
  TennisSurface,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    badgeClass: string;
    headerGradient: string;
    courtBg: string;
    accentHex: string;
  }
> = {
  clay: {
    label: 'Terra Rossa',
    shortLabel: 'Terra',
    emoji: '🟠',
    badgeClass:
      'bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/40',
    headerGradient: 'from-orange-700 via-amber-700 to-orange-800',
    courtBg: '#c25934',
    accentHex: '#ea580c',
  },
  grass: {
    label: 'Erba',
    shortLabel: 'Erba',
    emoji: '🟢',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40',
    headerGradient: 'from-emerald-800 via-green-700 to-emerald-900',
    courtBg: '#166534',
    accentHex: '#16a34a',
  },
  hard: {
    label: 'Cemento',
    shortLabel: 'Cemento',
    emoji: '🔵',
    badgeClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/40',
    headerGradient: 'from-sky-700 via-blue-700 to-indigo-800',
    courtBg: '#1d4ed8',
    accentHex: '#0284c7',
  },
  indoor: {
    label: 'Cemento Indoor',
    shortLabel: 'Indoor',
    emoji: '🟣',
    badgeClass:
      'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/40',
    headerGradient: 'from-indigo-800 via-violet-800 to-slate-900',
    courtBg: '#3730a3',
    accentHex: '#6366f1',
  },
};

export const TENNIS_CATEGORY_META: Record<
  TennisTournamentCategory,
  { label: string; shortLabel: string; defaultBestOf: 3 | 5; pointsWinner: number }
> = {
  grand_slam: {
    label: 'Grande Slam',
    shortLabel: 'Slam',
    defaultBestOf: 5,
    pointsWinner: 2000,
  },
  masters_1000: {
    label: 'Masters 1000 / WTA 1000',
    shortLabel: '1000',
    defaultBestOf: 3,
    pointsWinner: 1000,
  },
  finals: {
    label: 'ATP / WTA Finals',
    shortLabel: 'Finals',
    defaultBestOf: 3,
    pointsWinner: 1500,
  },
  atp_wta_500: {
    label: 'ATP / WTA 500',
    shortLabel: '500',
    defaultBestOf: 3,
    pointsWinner: 500,
  },
  atp_wta_250: {
    label: 'ATP / WTA 250',
    shortLabel: '250',
    defaultBestOf: 3,
    pointsWinner: 250,
  },
  davis_cup: {
    label: 'Coppa Davis / Billie Jean King Cup',
    shortLabel: 'Nazioni',
    defaultBestOf: 3,
    pointsWinner: 0,
  },
  other: {
    label: 'Torneo Personalizzato / Esibizione',
    shortLabel: 'Torneo',
    defaultBestOf: 3,
    pointsWinner: 0,
  },
};

export const TENNIS_ROUND_META: Record<
  TennisRoundType,
  { label: string; shortLabel: string; tiesCount: number }
> = {
  R64: { label: 'Trentaduesimi di Finale', shortLabel: '32esimi', tiesCount: 32 },
  R32: { label: 'Sedicesimi di Finale', shortLabel: '16esimi', tiesCount: 16 },
  R16: { label: 'Ottavi di Finale', shortLabel: 'Ottavi', tiesCount: 8 },
  QF: { label: 'Quarti di Finale', shortLabel: 'Quarti', tiesCount: 4 },
  SF: { label: 'Semifinali', shortLabel: 'Semifinali', tiesCount: 2 },
  F: { label: 'Finale', shortLabel: 'Finale', tiesCount: 1 },
};

const IOC_TO_FLAG: Record<string, string> = {
  ITA: '🇮🇹',
  ESP: '🇪🇸',
  SRB: '🇷🇸',
  GER: '🇩🇪',
  USA: '🇺🇸',
  FRA: '🇫🇷',
  GBR: '🇬🇧',
  POL: '🇵🇱',
  GRE: '🇬🇷',
  NOR: '🇳🇴',
  AUS: '🇦🇺',
  ARG: '🇦🇷',
  CAN: '🇨🇦',
  SUI: '🇨🇭',
  CZE: '🇨🇿',
  DEN: '🇩🇰',
  BRA: '🇧🇷',
  BUL: '🇧🇬',
  KAZ: '🇰🇿',
  NED: '🇳🇱',
  BEL: '🇧🇪',
  AUT: '🇦🇹',
  CRO: '🇭🇷',
  CHI: '🇨🇱',
  JPN: '🇯🇵',
  CHN: '🇨🇳',
  UKR: '🇺🇦',
  HUN: '🇭🇺',
  ROU: '🇷🇴',
  POR: '🇵🇹',
  SWE: '🇸🇪',
  FIN: '🇫🇮',
  SVK: '🇸🇰',
  SLO: '🇸🇮',
  COL: '🇨🇴',
  MEX: '🇲🇽',
  PER: '🇵🇪',
  TUN: '🇹🇳',
  LAT: '🇱🇻',
  EST: '🇪🇪',
  GEO: '🇬🇪',
  RSA: '🇿🇦',
  NZL: '🇳🇿',
  KOR: '🇰🇷',
  TPE: '🇹🇼',
  IND: '🇮🇳',
  BIH: '🇧🇦',
  MNE: '🇲🇪',
  RUS: '🏳️',
  BLR: '🏳️',
  INT: '🏳️',
};

export function countryCodeToFlag(code?: string): string {
  if (!code) return '🏳️';
  const upper = code.trim().toUpperCase();
  return IOC_TO_FLAG[upper] || '🏳️';
}

export const TENNIS_COUNTRY_PRESETS: {
  code: string;
  flag: string;
  name: string;
}[] = [
  { code: 'ITA', flag: '🇮🇹', name: 'Italia' },
  { code: 'ESP', flag: '🇪🇸', name: 'Spagna' },
  { code: 'SRB', flag: '🇷🇸', name: 'Serbia' },
  { code: 'GER', flag: '🇩🇪', name: 'Germania' },
  { code: 'USA', flag: '🇺🇸', name: 'Stati Uniti' },
  { code: 'FRA', flag: '🇫🇷', name: 'Francia' },
  { code: 'GBR', flag: '🇬🇧', name: 'Gran Bretagna' },
  { code: 'POL', flag: '🇵🇱', name: 'Polonia' },
  { code: 'GRE', flag: '🇬🇷', name: 'Grecia' },
  { code: 'NOR', flag: '🇳🇴', name: 'Norvegia' },
  { code: 'AUS', flag: '🇦🇺', name: 'Australia' },
  { code: 'ARG', flag: '🇦🇷', name: 'Argentina' },
  { code: 'CAN', flag: '🇨🇦', name: 'Canada' },
  { code: 'SUI', flag: '🇨🇭', name: 'Svizzera' },
  { code: 'CZE', flag: '🇨🇿', name: 'Rep. Ceca' },
  { code: 'DEN', flag: '🇩🇰', name: 'Danimarca' },
  { code: 'BRA', flag: '🇧🇷', name: 'Brasile' },
  { code: 'BUL', flag: '🇧🇬', name: 'Bulgaria' },
  { code: 'KAZ', flag: '🇰🇿', name: 'Kazakistan' },
  { code: 'INT', flag: '🏳️', name: 'Altro / Neutrale' },
];

export const INITIAL_TENNIS_TOURNAMENTS: TennisTournament[] = [
  {
    id: 'tour-aus-open',
    name: 'Australian Open',
    shortName: 'AO',
    location: 'Melbourne, Australia',
    surface: 'hard',
    category: 'grand_slam',
    bestOf: 5,
    season: '2026',
    drawRounds: ['R16', 'QF', 'SF', 'F'],
  },
  {
    id: 'tour-roma',
    name: "Internazionali BNL d'Italia",
    shortName: 'ROMA',
    location: 'Roma, Italia',
    surface: 'clay',
    category: 'masters_1000',
    bestOf: 3,
    season: '2026',
    drawRounds: ['R16', 'QF', 'SF', 'F'],
  },
  {
    id: 'tour-roland-garros',
    name: 'Roland Garros',
    shortName: 'RG',
    location: 'Parigi, Francia',
    surface: 'clay',
    category: 'grand_slam',
    bestOf: 5,
    season: '2026',
    drawRounds: ['R16', 'QF', 'SF', 'F'],
  },
  {
    id: 'tour-wimbledon',
    name: 'Wimbledon',
    shortName: 'WIM',
    location: 'Londra, Regno Unito',
    surface: 'grass',
    category: 'grand_slam',
    bestOf: 5,
    season: '2026',
    drawRounds: ['R16', 'QF', 'SF', 'F'],
  },
  {
    id: 'tour-us-open',
    name: 'US Open',
    shortName: 'USO',
    location: 'New York, USA',
    surface: 'hard',
    category: 'grand_slam',
    bestOf: 5,
    season: '2026',
    drawRounds: ['R16', 'QF', 'SF', 'F'],
  },
  {
    id: 'tour-atp-finals',
    name: 'Nitto ATP Finals',
    shortName: 'FINALS',
    location: 'Torino, Italia',
    surface: 'indoor',
    category: 'finals',
    bestOf: 3,
    season: '2026',
    hasGroupStage: true,
    drawRounds: ['SF', 'F'],
  },
  {
    id: 'tour-davis-cup',
    name: 'Coppa Davis',
    shortName: 'DAVIS',
    location: 'Finals',
    surface: 'indoor',
    category: 'davis_cup',
    bestOf: 3,
    season: '2026',
    drawRounds: ['QF', 'SF', 'F'],
  },
];

export const INITIAL_TENNIS_PLAYERS: TennisPlayer[] = [
  {
    id: 'tp-sinner',
    name: 'Jannik Sinner',
    countryCode: 'ITA',
    countryFlag: '🇮🇹',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: true,
  },
  {
    id: 'tp-alcaraz',
    name: 'Carlos Alcaraz',
    countryCode: 'ESP',
    countryFlag: '🇪🇸',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: true,
  },
  {
    id: 'tp-djokovic',
    name: 'Novak Djokovic',
    countryCode: 'SRB',
    countryFlag: '🇷🇸',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-zverev',
    name: 'Alexander Zverev',
    countryCode: 'GER',
    countryFlag: '🇩🇪',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-musetti',
    name: 'Lorenzo Musetti',
    countryCode: 'ITA',
    countryFlag: '🇮🇹',
    tour: 'ATP',
    hand: 'right',
    backhand: 'one',
    isFavorite: true,
  },
  {
    id: 'tp-berrettini',
    name: 'Matteo Berrettini',
    countryCode: 'ITA',
    countryFlag: '🇮🇹',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: true,
  },
  {
    id: 'tp-cobolli',
    name: 'Flavio Cobolli',
    countryCode: 'ITA',
    countryFlag: '🇮🇹',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-arnaldi',
    name: 'Matteo Arnaldi',
    countryCode: 'ITA',
    countryFlag: '🇮🇹',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-fritz',
    name: 'Taylor Fritz',
    countryCode: 'USA',
    countryFlag: '🇺🇸',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-medvedev',
    name: 'Daniil Medvedev',
    countryCode: 'INT',
    countryFlag: '🏳️',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-draper',
    name: 'Jack Draper',
    countryCode: 'GBR',
    countryFlag: '🇬🇧',
    tour: 'ATP',
    hand: 'left',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-ruud',
    name: 'Casper Ruud',
    countryCode: 'NOR',
    countryFlag: '🇳🇴',
    tour: 'ATP',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-paolini',
    name: 'Jasmine Paolini',
    countryCode: 'ITA',
    countryFlag: '🇮🇹',
    tour: 'WTA',
    hand: 'right',
    backhand: 'two',
    isFavorite: true,
  },
  {
    id: 'tp-swiatek',
    name: 'Iga Swiatek',
    countryCode: 'POL',
    countryFlag: '🇵🇱',
    tour: 'WTA',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-sabalenka',
    name: 'Aryna Sabalenka',
    countryCode: 'INT',
    countryFlag: '🏳️',
    tour: 'WTA',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
  {
    id: 'tp-gauff',
    name: 'Coco Gauff',
    countryCode: 'USA',
    countryFlag: '🇺🇸',
    tour: 'WTA',
    hand: 'right',
    backhand: 'two',
    isFavorite: false,
  },
];

export const DEFAULT_TENNIS_DATABASE: TennisDatabaseSchema = {
  tournaments: INITIAL_TENNIS_TOURNAMENTS,
  players: INITIAL_TENNIS_PLAYERS,
  matches: [],
};

export function formatTennisSetStr(set: TennisSetScore): string {
  const base = `${set.p1}-${set.p2}`;
  if (
    set.tiebreakP1 !== undefined &&
    set.tiebreakP2 !== undefined &&
    (set.p1 === 7 || set.p2 === 7)
  ) {
    const loserTb = set.p1 > set.p2 ? set.tiebreakP2 : set.tiebreakP1;
    return `${base}(${loserTb})`;
  }
  return base;
}

export function formatTennisScoreLine(
  sets: TennisSetScore[],
  outcome: TennisMatchOutcome = 'NORMAL'
): string {
  if (outcome === 'WO') return 'W/O (Walkover)';
  if (!sets || sets.length === 0) return '-';
  const line = sets.map(formatTennisSetStr).join('  ');
  return outcome === 'RET' ? `${line} (Rit.)` : line;
}

export function computeTennisSetsWon(sets: TennisSetScore[]): {
  p1Sets: number;
  p2Sets: number;
} {
  let p1Sets = 0;
  let p2Sets = 0;
  for (const s of sets) {
    if (s.p1 > s.p2) p1Sets += 1;
    else if (s.p2 > s.p1) p2Sets += 1;
  }
  return { p1Sets, p2Sets };
}

export function computeTennisWinnerFromSets(
  sets: TennisSetScore[],
  bestOf: 3 | 5,
  player1Id: string,
  player2Id: string
): string | undefined {
  if (!player1Id || !player2Id || sets.length === 0) return undefined;
  const needed = bestOf === 5 ? 3 : 2;
  const { p1Sets, p2Sets } = computeTennisSetsWon(sets);
  if (p1Sets >= needed) return player1Id;
  if (p2Sets >= needed) return player2Id;
  return undefined;
}

export const SAMPLE_TENNIS_MATCHES: TennisMatch[] = [
  {
    id: 'tmatch-sample-1',
    date: '2026-01-25',
    season: '2026',
    tournamentId: 'tour-aus-open',
    tournamentName: 'Australian Open',
    surface: 'hard',
    round: 'Finale',
    bestOf: 5,
    player1Id: 'tp-sinner',
    player1Name: 'Jannik Sinner',
    player1Seed: 1,
    player2Id: 'tp-zverev',
    player2Name: 'Alexander Zverev',
    player2Seed: 2,
    sets: [
      { p1: 6, p2: 3 },
      { p1: 7, p2: 6, tiebreakP1: 7, tiebreakP2: 4 },
      { p1: 6, p2: 3 },
    ],
    winnerId: 'tp-sinner',
    outcome: 'NORMAL',
    court: 'Rod Laver Arena',
    attendance: 14820,
    stats: {
      duration: '2h 42m',
      p1Aces: 11,
      p2Aces: 14,
      p1DoubleFaults: 2,
      p2DoubleFaults: 3,
      p1FirstServePct: 68,
      p2FirstServePct: 71,
      p1BreakPointsWon: 4,
      p1BreakPointsTotal: 9,
      p2BreakPointsWon: 0,
      p2BreakPointsTotal: 2,
      p1Winners: 38,
      p2Winners: 29,
      p1UnforcedErrors: 24,
      p2UnforcedErrors: 39,
    },
    notes: 'Sinner ingiocabile nei momenti decisivi, zero palle break concesse.',
    rating: 5,
    createdAt: '2026-01-25T12:00:00.000Z',
    updatedAt: '2026-01-25T12:00:00.000Z',
  },
  {
    id: 'tmatch-sample-2',
    date: '2026-06-07',
    season: '2026',
    tournamentId: 'tour-roland-garros',
    tournamentName: 'Roland Garros',
    surface: 'clay',
    round: 'Finale',
    bestOf: 5,
    player1Id: 'tp-alcaraz',
    player1Name: 'Carlos Alcaraz',
    player1Seed: 2,
    player2Id: 'tp-sinner',
    player2Name: 'Jannik Sinner',
    player2Seed: 1,
    sets: [
      { p1: 4, p2: 6 },
      { p1: 6, p2: 3 },
      { p1: 6, p2: 7, tiebreakP1: 5, tiebreakP2: 7 },
      { p1: 6, p2: 4 },
      { p1: 6, p2: 3 },
    ],
    winnerId: 'tp-alcaraz',
    outcome: 'NORMAL',
    court: 'Court Philippe-Chatrier',
    attendance: 15225,
    stats: {
      duration: '4h 19m',
      p1Aces: 9,
      p2Aces: 12,
      p1DoubleFaults: 4,
      p2DoubleFaults: 3,
      p1FirstServePct: 65,
      p2FirstServePct: 63,
      p1BreakPointsWon: 6,
      p1BreakPointsTotal: 15,
      p2BreakPointsWon: 4,
      p2BreakPointsTotal: 11,
      p1Winners: 58,
      p2Winners: 47,
      p1UnforcedErrors: 48,
      p2UnforcedErrors: 42,
    },
    notes: 'Battaglia epica al quinto set sulla terra rossa di Parigi!',
    rating: 5,
    createdAt: '2026-06-07T18:00:00.000Z',
    updatedAt: '2026-06-07T18:00:00.000Z',
  },
];
