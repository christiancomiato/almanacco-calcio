import React, { useState } from 'react';
import {
  Award,
  GitMerge,
  Globe,
  History,
  PlusCircle,
  Users,
} from 'lucide-react';
import {
  TennisDatabaseSchema,
  TennisLiveRankingEntry,
  TennisLiveRankingsCache,
  TennisMatch,
  TennisPlayer,
  TennisTournament,
} from '../../types';
import { TennisDrawBracketView } from './TennisDrawBracketView';
import { TennisMatchEntryView } from './TennisMatchEntryView';
import { TennisHistoryView } from './TennisHistoryView';
import { TennisStatsAndPlayersView } from './TennisStatsAndPlayersView';
import { TennisLiveRankingsView } from './TennisLiveRankingsView';

export type TennisTab =
  | 'draw'
  | 'entry'
  | 'history'
  | 'rankings'
  | 'stats'
  | 'players';

interface TennisWorkspaceProps {
  tennisDb: TennisDatabaseSchema;
  activeTab: TennisTab;
  onChangeTab: (tab: TennisTab) => void;
  onSaveTournament: (t: TennisTournament) => void;
  onDeleteTournament: (tournamentId: string) => void;
  onSavePlayer: (p: TennisPlayer) => void;
  onDeletePlayer: (playerId: string) => void;
  onSaveMatch: (m: TennisMatch, newPlayers?: TennisPlayer[]) => void;
  onDeleteMatch: (matchId: string) => void;
  onLoadSampleMatches: () => void;
  onSaveLiveRankings: (cache: TennisLiveRankingsCache) => void;
  onImportPlayersBatch: (entries: TennisLiveRankingEntry[]) => void;
  onTogglePlayerFavoriteFromRanking: (entry: TennisLiveRankingEntry) => void;
}

export const TennisWorkspace: React.FC<TennisWorkspaceProps> = ({
  tennisDb,
  activeTab,
  onChangeTab,
  onSaveTournament,
  onDeleteTournament,
  onSavePlayer,
  onDeletePlayer,
  onSaveMatch,
  onDeleteMatch,
  onLoadSampleMatches,
  onSaveLiveRankings,
  onImportPlayersBatch,
  onTogglePlayerFavoriteFromRanking,
}) => {
  const [selectedTournamentId, setSelectedTournamentId] = useState(
    tennisDb.tournaments[0]?.id || ''
  );
  const [editingMatch, setEditingMatch] = useState<TennisMatch | null>(null);
  const [returnTabAfterEdit, setReturnTabAfterEdit] = useState<TennisTab>('history');

  return (
    <div className="space-y-6">
      {/* Tennis Sub-Navigation Pill Bar */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 bg-white dark:bg-slate-900/90 p-1.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs w-fit">
        <button
          type="button"
          onClick={() => onChangeTab('draw')}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === 'draw'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <GitMerge className="w-4 h-4" />
          Tornei, Gironi & Tabellone
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('entry')}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === 'entry'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          {editingMatch ? 'Modifica Match' : 'Nuova Partita'}
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('history')}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === 'history'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <History className="w-4 h-4" />
          Storico Match
          <span
            className={`px-1.5 rounded-full text-[10px] font-black ${
              activeTab === 'history'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {tennisDb.matches.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('rankings')}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === 'rankings'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Globe className="w-4 h-4" />
          Classifica ATP / WTA Live
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('stats')}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === 'stats'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Award className="w-4 h-4" />
          Statistiche & H2H
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('players')}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
            activeTab === 'players'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          Tennisti & Tornei
        </button>
      </div>

      {activeTab === 'draw' && (
        <TennisDrawBracketView
          tournaments={tennisDb.tournaments}
          players={tennisDb.players}
          matches={tennisDb.matches}
          selectedTournamentId={selectedTournamentId}
          onSelectTournamentId={setSelectedTournamentId}
          onSaveTournament={onSaveTournament}
          onSavePlayer={onSavePlayer}
          onUpsertMatch={(m) => onSaveMatch(m)}
          onOpenMatchInEditor={(m) => {
            setEditingMatch(m);
            setReturnTabAfterEdit('draw');
            onChangeTab('entry');
          }}
        />
      )}

      {activeTab === 'entry' && (
        <TennisMatchEntryView
          tournaments={tennisDb.tournaments}
          players={tennisDb.players}
          editingMatch={editingMatch}
          defaultTournamentId={selectedTournamentId}
          onSaveMatch={(m, newPlayers) => {
            onSaveMatch(m, newPlayers);
            if (editingMatch) {
              setEditingMatch(null);
              onChangeTab(returnTabAfterEdit);
            }
          }}
          onCancelEdit={() => {
            setEditingMatch(null);
            onChangeTab(editingMatch ? returnTabAfterEdit : 'history');
          }}
        />
      )}

      {activeTab === 'history' && (
        <TennisHistoryView
          matches={tennisDb.matches}
          players={tennisDb.players}
          tournaments={tennisDb.tournaments}
          onEditMatch={(m) => {
            setEditingMatch(m);
            setReturnTabAfterEdit('history');
            onChangeTab('entry');
          }}
          onDeleteMatch={onDeleteMatch}
          onLoadSampleMatches={onLoadSampleMatches}
        />
      )}

      {activeTab === 'rankings' && (
        <TennisLiveRankingsView
          liveRankings={tennisDb.liveRankings}
          players={tennisDb.players}
          onSaveLiveRankings={onSaveLiveRankings}
          onImportPlayersBatch={onImportPlayersBatch}
          onTogglePlayerFavoriteFromRanking={onTogglePlayerFavoriteFromRanking}
        />
      )}

      {(activeTab === 'stats' || activeTab === 'players') && (
        <TennisStatsAndPlayersView
          mode={activeTab}
          matches={tennisDb.matches}
          players={tennisDb.players}
          tournaments={tennisDb.tournaments}
          onSavePlayer={onSavePlayer}
          onDeletePlayer={onDeletePlayer}
          onDeleteTournament={onDeleteTournament}
        />
      )}
    </div>
  );
};
