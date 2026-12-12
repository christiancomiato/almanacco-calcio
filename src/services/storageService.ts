import {
  DatabaseSchema,
  OnlineLogoSearchResult,
  StorageInfo,
  Team,
  Competition,
  TennisLiveRankingEntry,
} from '../types';
import { DEFAULT_DATABASE, INITIAL_TEAMS, SERIE_A_TEAM_IDS } from '../data/seedData';
import {
  countryCodeToFlag,
  DEFAULT_TENNIS_DATABASE,
} from '../data/tennisSeedData';

declare global {
  interface Window {
    electronAPI?: {
      loadDatabase: () => Promise<DatabaseSchema>;
      saveDatabase: (db: DatabaseSchema) => Promise<DatabaseSchema>;
      createBackupSnapshot: (db: DatabaseSchema) => Promise<DatabaseSchema>;
      getStorageInfo: () => Promise<StorageInfo>;
      openBackupFolder: () => Promise<boolean>;
      openAppDataFolder: () => Promise<boolean>;
      saveFileDialog: (options: {
        defaultFileName: string;
        filters: { name: string; extensions: string[] }[];
        dataBase64?: string;
        textContent?: string;
      }) => Promise<{ success: boolean; canceled?: boolean; filePath?: string; error?: string }>;
      openFileDialog: (options: {
        filters: { name: string; extensions: string[] }[];
      }) => Promise<{
        success: boolean;
        canceled?: boolean;
        filePath?: string;
        fileName?: string;
        dataBase64?: string;
        error?: string;
      }>;
      searchOnlineLogos: (query: string) => Promise<OnlineLogoSearchResult[]>;
      fetchAndCacheLogoUrl: (
        imageUrl: string
      ) => Promise<{ success: boolean; dataUrl: string | null }>;
      pickLocalLogoFile: () => Promise<{
        success: boolean;
        canceled?: boolean;
        dataUrl?: string;
        error?: string;
      }>;
      getAppVersion: () => Promise<string>;
      checkForUpdates: (customRepo?: string) => Promise<{
        checked: boolean;
        updateAvailable: boolean;
        currentVersion: string;
        latestVersion?: string;
        releaseNotes?: string;
        htmlUrl?: string;
        downloadUrl?: string | null;
        assetName?: string;
        message?: string;
        error?: string;
      }>;
      downloadAndInstallUpdate: (options: {
        downloadUrl: string;
        assetName: string;
        latestVersion?: string;
      }) => Promise<{ success: boolean; targetPath?: string; error?: string }>;
      fetchLiveTennisRankings?: () => Promise<{
        success: boolean;
        atp: any[];
        wta: any[];
        updatedAt?: string;
        error?: string;
      }>;
    };
  }
}

const LOCAL_STORAGE_KEY = 'almanacco_calcio_db_v1';

export async function loadDatabase(): Promise<DatabaseSchema> {
  if (window.electronAPI) {
    try {
      const db = await window.electronAPI.loadDatabase();
      return normalizeDatabase(db);
    } catch (err) {
      console.error('Electron loadDatabase failed, using fallback:', err);
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return normalizeDatabase(JSON.parse(raw));
    }
  } catch (err) {
    console.warn('localStorage load failed:', err);
  }

  return normalizeDatabase(DEFAULT_DATABASE);
}

export async function saveDatabase(
  db: DatabaseSchema,
  createSnapshot = false
): Promise<DatabaseSchema> {
  const updated: DatabaseSchema = {
    ...db,
    lastSavedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota error in browser mode
  }

  if (window.electronAPI) {
    try {
      if (createSnapshot) {
        return await window.electronAPI.createBackupSnapshot(updated);
      }
      return await window.electronAPI.saveDatabase(updated);
    } catch (err) {
      console.error('Electron saveDatabase failed:', err);
    }
  }

  return updated;
}

export async function getStorageInfo(currentDb: DatabaseSchema): Promise<StorageInfo> {
  if (window.electronAPI) {
    try {
      return await window.electronAPI.getStorageInfo();
    } catch {
      // fallback below
    }
  }
  return {
    dbPath: '%APPDATA%\\Almanacco Calcio\\data\\database.json',
    backupDirPath: '%APPDATA%\\Almanacco Calcio\\backups',
    documentsMirrorPath: 'Documenti\\Almanacco Calcio Backups\\ultimo_salvataggio.json',
    lastSavedAt: currentDb.lastSavedAt,
    totalMatches: currentDb.matches.length,
    totalTeams: currentDb.teams.length,
    totalCompetitions: currentDb.competitions.length,
    backupCount: 1,
  };
}

export async function openBackupFolder(): Promise<void> {
  if (window.electronAPI) {
    await window.electronAPI.openBackupFolder();
  }
}

export async function openAppDataFolder(): Promise<void> {
  if (window.electronAPI) {
    await window.electronAPI.openAppDataFolder();
  }
}

export async function searchLogosOnline(query: string): Promise<OnlineLogoSearchResult[]> {
  if (!query.trim()) return [];
  if (window.electronAPI) {
    try {
      return await window.electronAPI.searchOnlineLogos(query);
    } catch (err) {
      console.warn('Electron searchOnlineLogos error:', err);
    }
  }

  // Browser fallback using TheSportsDB & Wikipedia CORS APIs
  const results: OnlineLogoSearchResult[] = [];
  try {
    const res = await fetch(
      `https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(query)}`
    );
    if (res.ok) {
      const data = await res.json();
      const teams = Array.isArray(data?.teams) ? data.teams : [];
      for (const t of teams) {
        if (t.strSport && t.strSport !== 'Soccer') continue;
        const badge = t.strBadge || t.strTeamBadge || t.strLogo;
        if (badge) {
          results.push({
            id: `tsdb-${t.idTeam}`,
            name: t.strTeam,
            subtitle: `${t.strLeague || 'Calcio'} • ${t.strCountry || ''}`,
            imageUrl: badge,
            dataUrl: badge,
            primaryColor: t.strColour1 || undefined,
            secondaryColor: t.strColour2 || undefined,
            source: 'TheSportsDB',
          });
        }
      }
    }
  } catch {
    // ignore
  }

  try {
    const wikiUrl = `https://it.wikipedia.org/w/api.php?origin=*&action=query&generator=search&gsrsearch=${encodeURIComponent(
      query + ' calcio'
    )}&gsrlimit=4&prop=pageimages&piprop=thumbnail&pithumbsize=250&format=json`;
    const res = await fetch(wikiUrl);
    if (res.ok) {
      const json = await res.json();
      const pages = json?.query?.pages ? Object.values(json.query.pages) : [];
      for (const p of pages as any[]) {
        if (p?.thumbnail?.source) {
          results.push({
            id: `wiki-${p.pageid}`,
            name: p.title,
            subtitle: 'Wikipedia Italia',
            imageUrl: p.thumbnail.source,
            dataUrl: p.thumbnail.source,
            source: 'Wikipedia',
          });
        }
      }
    }
  } catch {
    // ignore
  }

  return results;
}

export async function fetchAndCacheLogoUrl(imageUrl: string): Promise<string | null> {
  if (!imageUrl.trim()) return null;
  if (imageUrl.startsWith('data:image/')) return imageUrl;

  if (window.electronAPI) {
    try {
      const res = await window.electronAPI.fetchAndCacheLogoUrl(imageUrl);
      if (res.success && res.dataUrl) return res.dataUrl;
    } catch {
      // fallback
    }
  }
  return imageUrl;
}

export async function pickLocalLogoFile(): Promise<string | null> {
  if (window.electronAPI) {
    const res = await window.electronAPI.pickLocalLogoFile();
    if (res.success && res.dataUrl) return res.dataUrl;
    return null;
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/svg+xml,image/webp';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

export async function checkForAppUpdates(customRepo?: string) {
  if (window.electronAPI?.checkForUpdates) {
    return await window.electronAPI.checkForUpdates(customRepo);
  }
  return {
    checked: false,
    updateAvailable: false,
    currentVersion: '1.0.0',
    error: 'Controllo aggiornamenti disponibile nell’app desktop Windows.',
  };
}

export async function installAppUpdate(options: {
  downloadUrl: string;
  assetName: string;
  latestVersion?: string;
}) {
  if (window.electronAPI?.downloadAndInstallUpdate) {
    return await window.electronAPI.downloadAndInstallUpdate(options);
  }
  return { success: false, error: 'Non disponibile in modalità browser.' };
}

export async function fetchLiveTennisRankings(): Promise<{
  success: boolean;
  atp: TennisLiveRankingEntry[];
  wta: TennisLiveRankingEntry[];
  updatedAt?: string;
  error?: string;
}> {
  const mapEntries = (
    rawList: any[],
    tour: 'ATP' | 'WTA'
  ): TennisLiveRankingEntry[] =>
    (rawList || []).map((item) => {
      const code = String(item.countryCode || 'INT').toUpperCase();
      return {
        rank: Number(item.rank) || 0,
        previousRank: Number(item.previousRank) || Number(item.rank) || 0,
        points: Number(item.points) || 0,
        name: String(item.name || '').trim(),
        countryCode: code,
        countryName: String(item.countryName || ''),
        countryFlag: countryCodeToFlag(code),
        age: item.age ? Number(item.age) : undefined,
        headshotUrl: item.headshotUrl || undefined,
        tour,
      };
    });

  if (window.electronAPI?.fetchLiveTennisRankings) {
    const res = await window.electronAPI.fetchLiveTennisRankings();
    if (res.success) {
      return {
        success: true,
        atp: mapEntries(res.atp, 'ATP'),
        wta: mapEntries(res.wta, 'WTA'),
        updatedAt: res.updatedAt || new Date().toISOString(),
      };
    }
    return { success: false, atp: [], wta: [], error: res.error };
  }

  // Browser fallback
  try {
    const parseTour = async (tour: 'atp' | 'wta') => {
      const res = await fetch(
        `https://site.api.espn.com/apis/site/v2/sports/tennis/${tour}/rankings`
      );
      if (!res.ok) return [];
      const json = await res.json();
      const ranks = json?.rankings?.[0]?.ranks || [];
      return ranks.slice(0, 150).map((r: any) => ({
        rank: Number(r.current) || 0,
        previousRank: Number(r.previous) || Number(r.current) || 0,
        points: Math.round(Number(r.points) || 0),
        name: String(r.athlete?.displayName || '').trim(),
        countryCode: String(r.athlete?.citizenshipCountry || 'INT').toUpperCase(),
        countryName: String(r.athlete?.flagAltText || ''),
        countryFlag: countryCodeToFlag(r.athlete?.citizenshipCountry),
        age: r.athlete?.age ? Number(r.athlete.age) : undefined,
        headshotUrl: r.athlete?.headshot || undefined,
        tour: tour.toUpperCase() as 'ATP' | 'WTA',
      }));
    };
    const [atp, wta] = await Promise.all([parseTour('atp'), parseTour('wta')]);
    return {
      success: true,
      atp,
      wta,
      updatedAt: new Date().toISOString(),
    };
  } catch (err: any) {
    return {
      success: false,
      atp: [],
      wta: [],
      error: err?.message || 'Errore connessione classifiche ATP/WTA.',
    };
  }
}

function normalizeDatabase(raw: any): DatabaseSchema {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_DATABASE;
  }

  const rawTeams: Team[] = Array.isArray(raw.teams) ? [...raw.teams] : [...DEFAULT_DATABASE.teams];
  // Ensure Monza & Venezia exist if upgrading from v1.0
  for (const seedTeam of INITIAL_TEAMS) {
    if (!rawTeams.some((t) => t.id === seedTeam.id)) {
      rawTeams.push(seedTeam);
    }
  }

  const rawCompetitions: Competition[] = Array.isArray(raw.competitions)
    ? raw.competitions.map((c: Competition) => {
        // Only migrate v1 competitions that did NOT have teamIds / teamCount yet
        if (!Array.isArray(c.teamIds)) {
          if (c.id === 'comp-serie-a') {
            return {
              ...c,
              teamCount: c.teamCount || 20,
              hasReturnLeg: c.hasReturnLeg !== undefined ? c.hasReturnLeg : true,
              teamIds: SERIE_A_TEAM_IDS,
            };
          }
          const matchingTeams = rawTeams
            .filter((t) => t.defaultCompetitionId === c.id)
            .map((t) => t.id);
          return {
            ...c,
            teamCount: c.teamCount || matchingTeams.length || 20,
            hasReturnLeg: c.hasReturnLeg !== undefined ? c.hasReturnLeg : c.type === 'league',
            teamIds: matchingTeams,
          };
        }
        return {
          ...c,
          teamCount: c.teamCount || c.teamIds.length || 20,
          standingsZones:
            c.standingsZones ||
            (c.id === 'comp-serie-a'
              ? [
                  { id: 'z-ucl', startPos: 1, endPos: 4, color: 'sky', label: 'Champions League' },
                  { id: 'z-uel', startPos: 5, endPos: 5, color: 'orange', label: 'Europa League' },
                  { id: 'z-uecl', startPos: 6, endPos: 6, color: 'emerald', label: 'Conference League' },
                  { id: 'z-rel', startPos: 18, endPos: 20, color: 'rose', label: 'Retrocessione' },
                ]
              : c.id === 'comp-ucl'
              ? [
                  { id: 'z-r16', startPos: 1, endPos: 8, color: 'emerald', label: 'Qualificazione Ottavi' },
                  { id: 'z-po', startPos: 9, endPos: 24, color: 'amber', label: 'Spareggi Playoff' },
                  { id: 'z-elim', startPos: 25, endPos: 36, color: 'rose', label: 'Eliminate' },
                ]
              : undefined),
          hasKnockoutPhase:
            c.hasKnockoutPhase !== undefined
              ? c.hasKnockoutPhase
              : c.id === 'comp-ucl' || c.id === 'comp-coppa-italia' || c.type === 'cup',
          knockoutRounds:
            c.knockoutRounds ||
            (c.id === 'comp-ucl'
              ? ['PLAYOFF', 'ROUND_OF_16', 'QUARTER_FINALS', 'SEMI_FINALS', 'FINAL']
              : c.id === 'comp-coppa-italia' || c.type === 'cup'
              ? ['ROUND_OF_16', 'QUARTER_FINALS', 'SEMI_FINALS', 'FINAL']
              : undefined),
        };
      })
    : DEFAULT_DATABASE.competitions;

  return {
    version: 3,
    lastSavedAt: raw.lastSavedAt || new Date().toISOString(),
    settings: {
      ...DEFAULT_DATABASE.settings,
      ...(raw.settings || {}),
    },
    competitions: rawCompetitions,
    teams: rawTeams,
    matches: Array.isArray(raw.matches) ? raw.matches : DEFAULT_DATABASE.matches,
    tennis: {
      tournaments: Array.isArray(raw.tennis?.tournaments)
        ? raw.tennis.tournaments.map((t: any) => ({
            ...t,
            hasGroupStage:
              t.hasGroupStage !== undefined
                ? t.hasGroupStage
                : t.category === 'finals',
          }))
        : DEFAULT_TENNIS_DATABASE.tournaments,
      players: Array.isArray(raw.tennis?.players)
        ? raw.tennis.players
        : DEFAULT_TENNIS_DATABASE.players,
      matches: Array.isArray(raw.tennis?.matches)
        ? raw.tennis.matches
        : DEFAULT_TENNIS_DATABASE.matches,
      liveRankings: raw.tennis?.liveRankings || undefined,
    },
  };
}
