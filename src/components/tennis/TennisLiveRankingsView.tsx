import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Globe,
  Loader2,
  Minus,
  RefreshCw,
  Search,
  Star,
  UserPlus,
  X,
} from 'lucide-react';
import {
  TennisLiveRankingEntry,
  TennisLiveRankingsCache,
  TennisPlayer,
} from '../../types';
import { fetchLiveTennisRankings } from '../../services/storageService';

interface TennisLiveRankingsViewProps {
  liveRankings?: TennisLiveRankingsCache;
  players: TennisPlayer[];
  onSaveLiveRankings: (cache: TennisLiveRankingsCache) => void;
  onImportPlayersBatch: (entries: TennisLiveRankingEntry[]) => void;
  onTogglePlayerFavoriteFromRanking: (entry: TennisLiveRankingEntry) => void;
}

export const TennisLiveRankingsView: React.FC<TennisLiveRankingsViewProps> = ({
  liveRankings,
  players,
  onSaveLiveRankings,
  onImportPlayersBatch,
  onTogglePlayerFavoriteFromRanking,
}) => {
  const [tour, setTour] = useState<'ATP' | 'WTA'>('ATP');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'ITA' | 'FAV'>('ALL');
  const [search, setSearch] = useState('');
  const [limitCount, setLimitCount] = useState<100 | 150>(100);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const playerByNameLower = useMemo(() => {
    const map = new Map<string, TennisPlayer>();
    for (const p of players) {
      map.set(p.name.trim().toLowerCase(), p);
    }
    return map;
  }, [players]);

  const handleFetchNow = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchLiveTennisRankings();
      if (res.success && (res.atp.length > 0 || res.wta.length > 0)) {
        onSaveLiveRankings({
          atp: res.atp,
          wta: res.wta,
          updatedAt: res.updatedAt || new Date().toISOString(),
        });
        setStatusBanner(
          `Classifiche ufficiali aggiornate! Scaricati ${res.atp.length} tennisti ATP e ${res.wta.length} tenniste WTA (salvate anche per l’uso offline).`
        );
        setTimeout(() => setStatusBanner(null), 5000);
      } else {
        setErrorMsg(
          res.error ||
            'Impossibile scaricare le classifiche in questo momento. Verifica la connessione internet.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-fetch once on first visit if cache is empty
  useEffect(() => {
    if (!liveRankings || (liveRankings.atp.length === 0 && liveRankings.wta.length === 0)) {
      handleFetchNow();
    }
  }, []);

  const currentTourList = useMemo(() => {
    const raw =
      tour === 'ATP' ? liveRankings?.atp || [] : liveRankings?.wta || [];
    return raw.slice(0, limitCount);
  }, [liveRankings, tour, limitCount]);

  const italianCount = useMemo(
    () => currentTourList.filter((e) => e.countryCode === 'ITA').length,
    [currentTourList]
  );

  const displayedList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return currentTourList.filter((entry) => {
      if (quickFilter === 'ITA' && entry.countryCode !== 'ITA') return false;
      if (quickFilter === 'FAV') {
        const existing = playerByNameLower.get(entry.name.toLowerCase());
        if (!existing?.isFavorite) return false;
      }
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.countryCode.toLowerCase().includes(q) ||
        entry.countryName.toLowerCase().includes(q) ||
        String(entry.rank) === q
      );
    });
  }, [currentTourList, quickFilter, search, playerByNameLower]);

  const formattedUpdatedAt = useMemo(() => {
    if (!liveRankings?.updatedAt) return 'Mai aggiornata';
    try {
      return new Date(liveRankings.updatedAt).toLocaleString('it-IT', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return liveRankings.updatedAt;
    }
  }, [liveRankings?.updatedAt]);

  return (
    <div className="space-y-5 pb-12">
      {/* Top Header & Refresh / Import Controls */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-lg border border-indigo-500/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-black uppercase tracking-wider mb-1">
              <Globe className="w-3.5 h-3.5" />
              Classifiche Ufficiali Live • Salvate anche Offline
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Classifica Mondiale {tour === 'ATP' ? 'ATP (Maschile)' : 'WTA (Femminile)'} — Top {limitCount}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Ultimo aggiornamento: <strong>{formattedUpdatedAt}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {currentTourList.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const topToImport = currentTourList.slice(0, 100);
                  onImportPlayersBatch(topToImport);
                  setStatusBanner(
                    `Top ${topToImport.length} ${tour} importati e sincronizzati nell’Anagrafica! Ora li trovi subito in tutti i Tabelloni con il loro ranking #1..#${topToImport.length}.`
                  );
                  setTimeout(() => setStatusBanner(null), 5000);
                }}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md transition cursor-pointer"
                title="Importa tutti i primi 100 giocatori del circuito nella tua rubrica così li trovi subito pronti nei tabelloni"
              >
                <Download className="w-4 h-4" />
                Importa Top 100 {tour} in Anagrafica
              </button>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={handleFetchNow}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {isLoading ? 'Aggiornamento...' : 'Aggiorna Classifiche Online'}
            </button>
          </div>
        </div>

        {/* Tour Switcher & Quick Filters */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl p-1 bg-white/10 border border-white/15">
              <button
                type="button"
                onClick={() => setTour('ATP')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                  tour === 'ATP'
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                🎾 ATP (Uomini)
              </button>
              <button
                type="button"
                onClick={() => setTour('WTA')}
                className={`px-4 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                  tour === 'WTA'
                    ? 'bg-purple-500 text-white shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                🎾 WTA (Donne)
              </button>
            </div>

            <div className="inline-flex rounded-xl p-1 bg-white/10 border border-white/15 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => setQuickFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  quickFilter === 'ALL'
                    ? 'bg-white text-slate-900'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                🌍 Tutti ({currentTourList.length})
              </button>
              <button
                type="button"
                onClick={() => setQuickFilter('ITA')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  quickFilter === 'ITA'
                    ? 'bg-emerald-500 text-white'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                🇮🇹 Solo Italiani ({italianCount})
              </button>
              <button
                type="button"
                onClick={() => setQuickFilter('FAV')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  quickFilter === 'FAV'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                ⭐ Preferiti
              </button>
            </div>

            <select
              value={limitCount}
              onChange={(e) =>
                setLimitCount(Number(e.target.value) === 150 ? 150 : 100)
              }
              className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-extrabold text-white cursor-pointer"
            >
              <option value={100} className="text-slate-900">
                Mostra Top 100
              </option>
              <option value={150} className="text-slate-900">
                Mostra Top 150
              </option>
            </select>
          </div>

          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca tennista o paese (es. Sinner, ITA)..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/10 border border-white/20 text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {statusBanner && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-extrabold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-800 dark:text-rose-200 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Rankings Table */}
      <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {isLoading && currentTourList.length === 0 ? (
          <div className="p-12 text-center space-y-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-500" />
            <div className="text-sm font-bold">
              Scaricamento Classifiche Ufficiali ATP & WTA in corso...
            </div>
          </div>
        ) : displayedList.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Nessun tennista trovato. Premi <strong>Aggiorna Classifiche Online</strong> o azzera i filtri.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-4 w-16 text-center">Pos</th>
                  <th className="py-3 px-2 w-16 text-center">Var.</th>
                  <th className="py-3 px-4">Tennista</th>
                  <th className="py-3 px-3 text-center">Nazione</th>
                  <th className="py-3 px-3 text-center">Età</th>
                  <th className="py-3 px-4 text-right bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    Punti {tour}
                  </th>
                  <th className="py-3 px-4 text-right">Rubrica & Preferiti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {displayedList.map((entry) => {
                  const delta = entry.previousRank - entry.rank;
                  const existingPlayer = playerByNameLower.get(
                    entry.name.toLowerCase()
                  );
                  const isFav = Boolean(existingPlayer?.isFavorite);
                  const isItalian = entry.countryCode === 'ITA';

                  return (
                    <tr
                      key={`${entry.tour}-${entry.rank}-${entry.name}`}
                      className={`transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                        isItalian
                          ? 'bg-emerald-500/[0.06] border-l-4 border-l-emerald-500'
                          : entry.rank <= 8
                          ? 'bg-sky-500/[0.03] border-l-4 border-l-sky-500'
                          : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-7 rounded-lg font-black tabular-nums text-xs ${
                            entry.rank === 1
                              ? 'bg-amber-400 text-slate-950 shadow-xs'
                              : entry.rank === 2
                              ? 'bg-slate-300 text-slate-900'
                              : entry.rank === 3
                              ? 'bg-orange-400 text-white'
                              : entry.rank <= 10
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {entry.rank}
                        </span>
                      </td>

                      <td className="py-2.5 px-2 text-center text-[11px] font-black tabular-nums">
                        {delta > 0 ? (
                          <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400">
                            <ArrowUp className="w-3 h-3" />
                            {delta}
                          </span>
                        ) : delta < 0 ? (
                          <span className="inline-flex items-center text-rose-500">
                            <ArrowDown className="w-3 h-3" />
                            {Math.abs(delta)}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            <Minus className="w-3 h-3 inline" />
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          {entry.headshotUrl ? (
                            <img
                              src={entry.headshotUrl}
                              alt={entry.name}
                              className="w-9 h-9 rounded-full object-cover bg-slate-200 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700 shrink-0"
                              onError={(e) => {
                                (
                                  e.currentTarget as HTMLImageElement
                                ).style.display = 'none';
                              }}
                            />
                          ) : (
                            <span className="text-2xl shrink-0">
                              {entry.countryFlag}
                            </span>
                          )}
                          <div>
                            <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{entry.name}</span>
                              {isItalian && (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
                                  🇮🇹 ITA
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="text-base mr-1">
                          {entry.countryFlag}
                        </span>
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                          {entry.countryCode}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center text-xs font-bold tabular-nums text-slate-500">
                        {entry.age || '-'}
                      </td>

                      <td className="py-2.5 px-4 text-right bg-emerald-500/5 font-black text-base tabular-nums text-emerald-700 dark:text-emerald-400">
                        {entry.points.toLocaleString('it-IT')}
                      </td>

                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onTogglePlayerFavoriteFromRanking(entry)
                            }
                            className={`p-1.5 rounded-lg transition cursor-pointer ${
                              isFav
                                ? 'text-amber-400 bg-amber-500/10'
                                : 'text-slate-400 hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title={
                              isFav
                                ? 'Rimuovi dai preferiti'
                                : 'Segna come Preferito (lo importa anche in rubrica)'
                            }
                          >
                            <Star
                              className={`w-4 h-4 ${
                                isFav ? 'fill-current' : ''
                              }`}
                            />
                          </button>

                          {existingPlayer ? (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold inline-flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              In Rubrica
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onImportPlayersBatch([entry])}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 text-[11px] font-extrabold inline-flex items-center gap-1 transition cursor-pointer"
                              title="Aggiungi questo tennista all'anagrafica per usarlo nei tabelloni"
                            >
                              <UserPlus className="w-3 h-3" />
                              Aggiungi
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
