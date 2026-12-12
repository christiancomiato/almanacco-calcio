export type EventType =
  | 'GOAL'
  | 'PENALTY_GOAL'
  | 'OWN_GOAL'
  | 'FREE_KICK_GOAL'
  | 'PENALTY_MISS'
  | 'YELLOW_CARD'
  | 'SECOND_YELLOW_RED'
  | 'RED_CARD';

export type TeamSide = 'home' | 'away';

export type MatchStatus = 'SCHEDULED' | 'PLAYED';

export type CompetitionFormatMode =
  | 'classic_league'
  | 'custom_league_knockout'
  | 'league_playoff'
  | 'pure_knockout';

export type KnockoutRoundType =
  | 'ROUND_OF_64'
  | 'ROUND_OF_32'
  | 'PLAYOFF'
  | 'ROUND_OF_16'
  | 'QUARTER_FINALS'
  | 'SEMI_FINALS'
  | 'FINAL';

export interface KnockoutTie {
  id: string;
  round: KnockoutRoundType;
  slotIndex: number; // 0..7 for PLAYOFF/R16, 0..3 for QF, 0..1 for SF, 0 for FINAL
  isTwoLegged: boolean;
  team1Id: string; // Squadra A (casa all'andata)
  team2Id: string; // Squadra B (trasferta all'andata, casa al ritorno)
  leg1MatchId?: string; // Match ID in db.matches per marcatori/cartellini andata o gara unica
  leg2MatchId?: string; // Match ID in db.matches per marcatori/cartellini ritorno
  leg1Team1Score?: number | null;
  leg1Team2Score?: number | null;
  leg2Team1Score?: number | null;
  leg2Team2Score?: number | null;
  penaltiesTeam1?: number | null;
  penaltiesTeam2?: number | null;
  manualWinnerTeamId?: string;
  dateLeg1?: string;
  dateLeg2?: string;
  notes?: string;
}

export type ZoneColorKey =
  | 'emerald'
  | 'sky'
  | 'indigo'
  | 'amber'
  | 'orange'
  | 'rose'
  | 'purple'
  | 'teal';

export interface StandingsZoneRule {
  id: string;
  startPos: number; // 1-based inclusive
  endPos: number; // 1-based inclusive
  color: ZoneColorKey;
  label: string; // es. "Qualificazione Ottavi", "Champions League", "Playoff", "Retrocessione"
}

export interface HallOfFameEntry {
  season: string;
  winnerTeamId: string;
  runnerUpTeamId?: string;
  topScorerPlayer?: string;
  topScorerGoals?: number;
  notes?: string;
}

export interface Competition {
  id: string;
  name: string;
  shortName: string;
  country: string;
  accentColor: string;
  logoUrl?: string; // Cached data URL or remote URL
  isFavorite?: boolean;
  type?: 'league' | 'cup' | 'international';
  formatMode?: CompetitionFormatMode;
  hasLeaguePhase?: boolean; // True if competition has a league/matchdays schedule
  teamCount?: number; // e.g., 20 teams or 36 teams
  teamIds?: string[]; // Explicitly enrolled team IDs for this competition
  hasReturnLeg?: boolean; // True = Girone d'Andata + Girone di Ritorno automatico
  useCustomCalendar?: boolean; // True = user sets customMatchdaysCount & customMatchesPerDay freely (e.g. Champions 8 giornate)
  customMatchdaysCount?: number; // e.g., 8 matchdays in Champions League phase
  customMatchesPerDay?: number; // e.g., 18 matches per matchday
  hasKnockoutPhase?: boolean; // True = enables the visual Knockout Bracket (Tabellone Eliminazione Diretta)
  knockoutRounds?: KnockoutRoundType[]; // Active rounds in bracket
  knockoutLegConfig?: Partial<Record<KnockoutRoundType, 'single' | 'two_legs'>>;
  knockoutPlayoffTiesCount?: number; // Number of playoff ties (e.g. 8 for Champions 16esimi, 4 for Serie B)
  knockoutBrackets?: Record<string, KnockoutTie[]>; // Key: season -> list of bracket ties
  standingsZones?: StandingsZoneRule[]; // Position-based colored banners in standings
  teamZoneOverrides?: Record<string, { color: ZoneColorKey; label: string }>; // Key: `${season}::${teamId}` -> manual team banner color
  hallOfFame?: Record<string, HallOfFameEntry>; // Key: season -> winner & honors
  season?: string; // Default season e.g. "2026/27"
  matchdayDateRanges?: Record<string, { startDate: string; endDate: string }>; // Key: `${season}::${day}`
  pointPenalties?: Record<string, { points: number; reason?: string }>; // Key: `${season}::${teamId}` -> penalty points to subtract
}

export type PlayerRole = 'POR' | 'DIF' | 'CEN' | 'ATT';

export interface SquadPlayer {
  id: string;
  name: string;
  jerseyNumber?: number;
  role: PlayerRole;
}

export interface LineupPlayerSlot {
  slotIndex: number; // 0..10 per gli 11 titolari
  playerName: string;
  jerseyNumber?: number;
  role: PlayerRole;
  isCaptain?: boolean;
  isMvp?: boolean;
  subbedOutMinute?: number;
  subbedInPlayerName?: string;
  // Coordinate personalizzate sul campo (0..100) se trascinato liberamente
  customX?: number;
  customY?: number;
}

export interface TeamMatchLineup {
  formation: string; // es. "4-3-3", "3-5-2", "4-4-2", "4-2-3-1"
  coachName?: string;
  starters: LineupPlayerSlot[]; // 11 slot titolari
  bench: LineupPlayerSlot[]; // carte in panchina
}

export interface Team {
  id: string;
  name: string;
  shortCode: string; // e.g. INT, MIL, JUV
  cityOrCountry?: string;
  stadium?: string; // Default home stadium of this team (auto-remembered and editable)
  coachName?: string; // Default coach (auto-remembered)
  defaultFormation?: string; // Default tactical formation e.g. "4-3-3"
  roster?: SquadPlayer[]; // Auto-remembered squad players with jersey number & role
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string; // Cached data URL or remote URL
  defaultCompetitionId?: string;
  isFavorite?: boolean;
  crestStyle?: 'stripes' | 'halves' | 'solid' | 'hoops' | 'diagonal';
}

export interface MatchEvent {
  id: string;
  side: TeamSide;
  type: EventType;
  playerName: string;
  minute: number; // 0 means not entered yet while typing
  stoppageMinute?: number;
  assistPlayerName?: string;
  note?: string;
}

export interface Match {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm optional
  season: string; // e.g. "2026/27"
  competitionId: string;
  competitionName: string;
  stageOrMatchday: string; // e.g. "12ª Giornata", "Finale", "Ottavi"
  matchdayNumber?: number; // 1..38 for league matchdays
  slotIndex?: number; // 0..(N/2 - 1) position within the matchday
  status?: MatchStatus; // 'SCHEDULED' (Da Giocare) | 'PLAYED' (Giocata)
  pairedMatchId?: string; // Link between Andata match and auto-generated Ritorno match
  knockoutTieId?: string; // Link to a KnockoutTie in the competition bracket
  knockoutLeg?: 1 | 2; // 1 = Andata / Gara Secca, 2 = Ritorno
  homeTeamId: string;
  homeTeamName: string;
  awayTeamId: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
  homeHalfTimeScore?: number;
  awayHalfTimeScore?: number;
  events: MatchEvent[];
  homeLineup?: TeamMatchLineup;
  awayLineup?: TeamMatchLineup;
  mvpPlayerName?: string;
  stadium?: string;
  attendance?: number; // Spettatori presenti allo stadio
  referee?: string;
  notes?: string;
  rating?: number; // 1-5 stars
  createdAt: string;
  updatedAt: string;
}

export type ActiveSport = 'football' | 'tennis';

export type TennisSurface = 'clay' | 'grass' | 'hard' | 'indoor';

export type TennisTournamentCategory =
  | 'grand_slam'
  | 'masters_1000'
  | 'atp_wta_500'
  | 'atp_wta_250'
  | 'finals'
  | 'davis_cup'
  | 'other';

export type TennisRoundType =
  | 'R64'
  | 'R32'
  | 'R16'
  | 'QF'
  | 'SF'
  | 'F';

export type TennisDiscipline = 'singles' | 'doubles';

export interface TennisPlayer {
  id: string;
  name: string;
  countryCode: string; // es. ITA, ESP, SRB, USA
  countryFlag: string; // es. 🇮🇹, 🇪🇸
  tour?: 'ATP' | 'WTA';
  hand?: 'right' | 'left';
  backhand?: 'one' | 'two';
  ranking?: number; // Posizione ufficiale ATP/WTA
  rankingPoints?: number;
  headshotUrl?: string;
  isFavorite?: boolean;
  notes?: string;
}

export interface TennisLiveRankingEntry {
  rank: number;
  previousRank: number;
  points: number;
  name: string;
  countryCode: string;
  countryName: string;
  countryFlag: string;
  age?: number;
  headshotUrl?: string;
  tour: 'ATP' | 'WTA';
}

export interface TennisLiveRankingsCache {
  atp: TennisLiveRankingEntry[];
  wta: TennisLiveRankingEntry[];
  updatedAt?: string;
}

export interface TennisSetScore {
  p1: number;
  p2: number;
  tiebreakP1?: number;
  tiebreakP2?: number;
}

export interface TennisMatchStats {
  duration?: string; // es. "2h 48m"
  p1Aces?: number;
  p2Aces?: number;
  p1DoubleFaults?: number;
  p2DoubleFaults?: number;
  p1FirstServePct?: number;
  p2FirstServePct?: number;
  p1BreakPointsWon?: number;
  p1BreakPointsTotal?: number;
  p2BreakPointsWon?: number;
  p2BreakPointsTotal?: number;
  p1Winners?: number;
  p2Winners?: number;
  p1UnforcedErrors?: number;
  p2UnforcedErrors?: number;
}

export type TennisMatchOutcome = 'NORMAL' | 'RET' | 'WO';

export interface TennisMatch {
  id: string;
  date: string; // YYYY-MM-DD
  season: string; // es. "2026"
  tournamentId: string;
  tournamentName: string;
  surface: TennisSurface;
  round: string; // es. "Finale", "Semifinale", "Quarti", "Ottavi", "16esimi", "Girone A"
  discipline?: TennisDiscipline; // 'singles' | 'doubles'
  bestOf: 3 | 5;
  player1Id: string;
  player1Name: string;
  player1PartnerName?: string; // Per il Doppio (es. Andrea Vavassori)
  player1Seed?: number;
  player2Id: string;
  player2Name: string;
  player2PartnerName?: string; // Per il Doppio
  player2Seed?: number;
  sets: TennisSetScore[];
  winnerId?: string;
  outcome: TennisMatchOutcome;
  court?: string; // es. "Campo Centrale", "Philippe-Chatrier"
  attendance?: number;
  stats?: TennisMatchStats;
  notes?: string;
  rating?: number; // 1-5 stars
  bracketTieId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TennisDrawTie {
  id: string;
  round: TennisRoundType;
  slotIndex: number;
  player1Id: string;
  player1Seed?: number;
  player2Id: string;
  player2Seed?: number;
  sets: TennisSetScore[];
  outcome?: TennisMatchOutcome;
  winnerId?: string;
  matchId?: string;
}

export interface TennisHallOfFameEntry {
  season: string;
  winnerPlayerId: string;
  runnerUpPlayerId?: string;
  finalScoreText?: string;
}

export interface TennisGroupStage {
  groupAName: string;
  groupAPlayerIds: string[]; // 4 giocatori
  groupBName: string;
  groupBPlayerIds: string[]; // 4 giocatori
}

export interface TennisTournament {
  id: string;
  name: string;
  shortName: string;
  location: string;
  surface: TennisSurface;
  category: TennisTournamentCategory;
  discipline?: TennisDiscipline;
  bestOf: 3 | 5;
  season: string;
  hasGroupStage?: boolean; // True per ATP/WTA Finals (2 Gironi da 4 + Semifinali + Finale)
  groupStages?: Record<string, TennisGroupStage>; // key: season -> groups A & B
  drawRounds: TennisRoundType[]; // es. ['R64', 'R32', 'R16', 'QF', 'SF', 'F']
  brackets?: Record<string, TennisDrawTie[]>; // key: season -> ties
  hallOfFame?: Record<string, TennisHallOfFameEntry>;
}

export interface TennisDatabaseSchema {
  tournaments: TennisTournament[];
  players: TennisPlayer[];
  matches: TennisMatch[];
  liveRankings?: TennisLiveRankingsCache;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  fontScale: 'normal' | 'large';
  activeSport?: ActiveSport;
  defaultSeason: string;
  defaultCompetitionId: string;
  autoSyncScoreFromGoals: boolean;
  autoFetchLogosOnline: boolean;
  lastSeenVersion?: string;
}

export interface DatabaseSchema {
  version: number;
  lastSavedAt: string;
  settings: AppSettings;
  competitions: Competition[];
  teams: Team[];
  matches: Match[];
  tennis?: TennisDatabaseSchema;
}

export interface OnlineLogoSearchResult {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string;
  dataUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  source: 'TheSportsDB' | 'Wikipedia' | 'Catalog';
}

export interface StorageInfo {
  dbPath: string;
  backupDirPath: string;
  documentsMirrorPath: string;
  lastSavedAt: string;
  totalMatches: number;
  totalTeams: number;
  totalCompetitions: number;
  backupCount: number;
}
