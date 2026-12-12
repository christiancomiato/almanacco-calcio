import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import {
  TennisDiscipline,
  TennisMatch,
  TennisMatchOutcome,
  TennisMatchStats,
  TennisPlayer,
  TennisSetScore,
  TennisSurface,
  TennisTournament,
} from '../../types';
import {
  computeTennisSetsWon,
  computeTennisWinnerFromSets,
  TENNIS_COUNTRY_PRESETS,
  TENNIS_SURFACE_META,
} from '../../data/tennisSeedData';

interface TennisMatchEntryViewProps {
  tournaments: TennisTournament[];
  players: TennisPlayer[];
  editingMatch: TennisMatch | null;
  defaultTournamentId: string;
  onSaveMatch: (match: TennisMatch, newPlayers?: TennisPlayer[]) => void;
  onCancelEdit: () => void;
}

const TENNIS_ROUNDS_LIST = [
  'Finale',
  'Semifinale',
  'Quarti di Finale',
  'Ottavi di Finale',
  'Sedicesimi di Finale',
  'Trentaduesimi di Finale',
  '2° Turno',
  '1° Turno',
  'Fase a Gironi (Girone A)',
  'Fase a Gironi (Girone B)',
  'Fase a Gironi',
  'Qualificazioni',
  'Esibizione',
];

export const TennisMatchEntryView: React.FC<TennisMatchEntryViewProps> = ({
  tournaments,
  players,
  editingMatch,
  defaultTournamentId,
  onSaveMatch,
  onCancelEdit,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [tournamentId, setTournamentId] = useState(
    defaultTournamentId || tournaments[0]?.id || ''
  );
  const [season, setSeason] = useState('2026');
  const [surface, setSurface] = useState<TennisSurface>('hard');
  const [round, setRound] = useState('Finale');
  const [date, setDate] = useState(todayIso);
  const [bestOf, setBestOf] = useState<3 | 5>(3);
  const [discipline, setDiscipline] = useState<TennisDiscipline>('singles');

  const [player1Id, setPlayer1Id] = useState('');
  const [player1PartnerName, setPlayer1PartnerName] = useState('');
  const [player1Seed, setPlayer1Seed] = useState('');
  const [player2Id, setPlayer2Id] = useState('');
  const [player2PartnerName, setPlayer2PartnerName] = useState('');
  const [player2Seed, setPlayer2Seed] = useState('');

  // Quick inline new player creation
  const [isAddingP1, setIsAddingP1] = useState(false);
  const [newP1Name, setNewP1Name] = useState('');
  const [newP1CountryIdx, setNewP1CountryIdx] = useState(0);

  const [isAddingP2, setIsAddingP2] = useState(false);
  const [newP2Name, setNewP2Name] = useState('');
  const [newP2CountryIdx, setNewP2CountryIdx] = useState(1);

  const [sets, setSets] = useState<TennisSetScore[]>([
    { p1: 6, p2: 4 },
    { p1: 6, p2: 3 },
  ]);
  const [outcome, setOutcome] = useState<TennisMatchOutcome>('NORMAL');
  const [manualWinnerSide, setManualWinnerSide] = useState<'p1' | 'p2' | ''>('');

  const [court, setCourt] = useState('');
  const [attendanceInput, setAttendanceInput] = useState('');
  const [notes, setNotes] = useState('');
  const [rating, setRating] = useState(0);

  // Pro Match Stats
  const [showProStats, setShowProStats] = useState(false);
  const [duration, setDuration] = useState('');
  const [p1Aces, setP1Aces] = useState('');
  const [p2Aces, setP2Aces] = useState('');
  const [p1DF, setP1DF] = useState('');
  const [p2DF, setP2DF] = useState('');
  const [p1FirstPct, setP1FirstPct] = useState('');
  const [p2FirstPct, setP2FirstPct] = useState('');
  const [p1BPWon, setP1BPWon] = useState('');
  const [p1BPTot, setP1BPTot] = useState('');
  const [p2BPWon, setP2BPWon] = useState('');
  const [p2BPTot, setP2BPTot] = useState('');
  const [p1Winners, setP1Winners] = useState('');
  const [p2Winners, setP2Winners] = useState('');
  const [p1UE, setP1UE] = useState('');
  const [p2UE, setP2UE] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (Boolean(a.isFavorite) !== Boolean(b.isFavorite)) {
        return a.isFavorite ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'it');
    });
  }, [players]);

  const selectedTournament = useMemo(
    () => tournaments.find((t) => t.id === tournamentId),
    [tournaments, tournamentId]
  );

  // Sync defaults when selecting a tournament on new match
  useEffect(() => {
    if (!editingMatch && selectedTournament) {
      setSurface(selectedTournament.surface);
      setBestOf(selectedTournament.bestOf);
    }
  }, [selectedTournament?.id, editingMatch]);

  // Populate when editing
  useEffect(() => {
    if (editingMatch) {
      setTournamentId(editingMatch.tournamentId);
      setSeason(editingMatch.season || '2026');
      setSurface(editingMatch.surface);
      setRound(editingMatch.round || 'Finale');
      setDate(editingMatch.date || todayIso);
      setBestOf(editingMatch.bestOf || 3);
      setDiscipline(editingMatch.discipline || 'singles');
      setPlayer1Id(editingMatch.player1Id);
      setPlayer1PartnerName(editingMatch.player1PartnerName || '');
      setPlayer1Seed(
        editingMatch.player1Seed ? String(editingMatch.player1Seed) : ''
      );
      setPlayer2Id(editingMatch.player2Id);
      setPlayer2PartnerName(editingMatch.player2PartnerName || '');
      setPlayer2Seed(
        editingMatch.player2Seed ? String(editingMatch.player2Seed) : ''
      );
      setSets(
        editingMatch.sets && editingMatch.sets.length > 0
          ? editingMatch.sets.map((s) => ({ ...s }))
          : [{ p1: 6, p2: 4 }, { p1: 6, p2: 3 }]
      );
      setOutcome(editingMatch.outcome || 'NORMAL');
      setManualWinnerSide(
        editingMatch.winnerId === editingMatch.player1Id
          ? 'p1'
          : editingMatch.winnerId === editingMatch.player2Id
          ? 'p2'
          : ''
      );
      setCourt(editingMatch.court || '');
      setAttendanceInput(
        editingMatch.attendance ? String(editingMatch.attendance) : ''
      );
      setNotes(editingMatch.notes || '');
      setRating(editingMatch.rating || 0);

      const st = editingMatch.stats;
      if (st) {
        setShowProStats(true);
        setDuration(st.duration || '');
        setP1Aces(st.p1Aces !== undefined ? String(st.p1Aces) : '');
        setP2Aces(st.p2Aces !== undefined ? String(st.p2Aces) : '');
        setP1DF(st.p1DoubleFaults !== undefined ? String(st.p1DoubleFaults) : '');
        setP2DF(st.p2DoubleFaults !== undefined ? String(st.p2DoubleFaults) : '');
        setP1FirstPct(
          st.p1FirstServePct !== undefined ? String(st.p1FirstServePct) : ''
        );
        setP2FirstPct(
          st.p2FirstServePct !== undefined ? String(st.p2FirstServePct) : ''
        );
        setP1BPWon(
          st.p1BreakPointsWon !== undefined ? String(st.p1BreakPointsWon) : ''
        );
        setP1BPTot(
          st.p1BreakPointsTotal !== undefined
            ? String(st.p1BreakPointsTotal)
            : ''
        );
        setP2BPWon(
          st.p2BreakPointsWon !== undefined ? String(st.p2BreakPointsWon) : ''
        );
        setP2BPTot(
          st.p2BreakPointsTotal !== undefined
            ? String(st.p2BreakPointsTotal)
            : ''
        );
        setP1Winners(st.p1Winners !== undefined ? String(st.p1Winners) : '');
        setP2Winners(st.p2Winners !== undefined ? String(st.p2Winners) : '');
        setP1UE(
          st.p1UnforcedErrors !== undefined ? String(st.p1UnforcedErrors) : ''
        );
        setP2UE(
          st.p2UnforcedErrors !== undefined ? String(st.p2UnforcedErrors) : ''
        );
      } else {
        setShowProStats(false);
      }
      setIsAddingP1(false);
      setIsAddingP2(false);
    }
  }, [editingMatch]);

  const surfaceMeta = TENNIS_SURFACE_META[surface];
  const { p1Sets, p2Sets } = computeTennisSetsWon(sets);

  const p1Obj = players.find((p) => p.id === player1Id);
  const p2Obj = players.find((p) => p.id === player2Id);

  const handleUpdateSet = (idx: number, patch: Partial<TennisSetScore>) => {
    setSets((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    );
  };

  const handleAddSet = () => {
    if (sets.length >= bestOf) return;
    setSets((prev) => [...prev, { p1: 6, p2: 4 }]);
  };

  const handleRemoveSet = (idx: number) => {
    if (sets.length <= 1) return;
    setSets((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const newPlayers: TennisPlayer[] = [];
    let finalP1Id = player1Id;
    let finalP1Name = p1Obj?.name || '';
    if (isAddingP1) {
      if (!newP1Name.trim()) {
        setErrorMsg('Inserisci il nome del Giocatore 1.');
        return;
      }
      const country = TENNIS_COUNTRY_PRESETS[newP1CountryIdx] || TENNIS_COUNTRY_PRESETS[0];
      const np1: TennisPlayer = {
        id: `tp-${Date.now()}-1`,
        name: newP1Name.trim(),
        countryCode: country.code,
        countryFlag: country.flag,
        tour: 'ATP',
        hand: 'right',
        backhand: 'two',
      };
      newPlayers.push(np1);
      finalP1Id = np1.id;
      finalP1Name = np1.name;
    }

    let finalP2Id = player2Id;
    let finalP2Name = p2Obj?.name || '';
    if (isAddingP2) {
      if (!newP2Name.trim()) {
        setErrorMsg('Inserisci il nome del Giocatore 2.');
        return;
      }
      const country = TENNIS_COUNTRY_PRESETS[newP2CountryIdx] || TENNIS_COUNTRY_PRESETS[1];
      const np2: TennisPlayer = {
        id: `tp-${Date.now()}-2`,
        name: newP2Name.trim(),
        countryCode: country.code,
        countryFlag: country.flag,
        tour: 'ATP',
        hand: 'right',
        backhand: 'two',
      };
      newPlayers.push(np2);
      finalP2Id = np2.id;
      finalP2Name = np2.name;
    }

    if (!finalP1Id || !finalP2Id) {
      setErrorMsg('Seleziona entrambi i tennisti prima di salvare.');
      return;
    }
    if (finalP1Id === finalP2Id) {
      setErrorMsg('I due giocatori devono essere diversi.');
      return;
    }

    const activeSets = outcome === 'WO' ? [] : sets.slice(0, bestOf);
    let winnerId = computeTennisWinnerFromSets(
      activeSets,
      bestOf,
      finalP1Id,
      finalP2Id
    );
    if (!winnerId || outcome !== 'NORMAL') {
      if (manualWinnerSide === 'p1') winnerId = finalP1Id;
      else if (manualWinnerSide === 'p2') winnerId = finalP2Id;
      else if (p1Sets > p2Sets) winnerId = finalP1Id;
      else if (p2Sets > p1Sets) winnerId = finalP2Id;
    }

    const parseOptInt = (v: string) => {
      const d = v.replace(/\D/g, '');
      return d ? parseInt(d, 10) : undefined;
    };

    const statsObj: TennisMatchStats = {
      duration: duration.trim() || undefined,
      p1Aces: parseOptInt(p1Aces),
      p2Aces: parseOptInt(p2Aces),
      p1DoubleFaults: parseOptInt(p1DF),
      p2DoubleFaults: parseOptInt(p2DF),
      p1FirstServePct: parseOptInt(p1FirstPct),
      p2FirstServePct: parseOptInt(p2FirstPct),
      p1BreakPointsWon: parseOptInt(p1BPWon),
      p1BreakPointsTotal: parseOptInt(p1BPTot),
      p2BreakPointsWon: parseOptInt(p2BPWon),
      p2BreakPointsTotal: parseOptInt(p2BPTot),
      p1Winners: parseOptInt(p1Winners),
      p2Winners: parseOptInt(p2Winners),
      p1UnforcedErrors: parseOptInt(p1UE),
      p2UnforcedErrors: parseOptInt(p2UE),
    };
    const hasAnyStat = Object.values(statsObj).some((v) => v !== undefined);

    const nowIso = new Date().toISOString();
    const matchToSave: TennisMatch = {
      id: editingMatch ? editingMatch.id : `tmatch-${Date.now()}`,
      date,
      season: season.trim() || '2026',
      tournamentId,
      tournamentName: selectedTournament?.name || 'Torneo Tennis',
      surface,
      round,
      discipline,
      bestOf,
      player1Id: finalP1Id,
      player1Name: finalP1Name,
      player1PartnerName:
        discipline === 'doubles' && player1PartnerName.trim()
          ? player1PartnerName.trim()
          : undefined,
      player1Seed: parseOptInt(player1Seed),
      player2Id: finalP2Id,
      player2Name: finalP2Name,
      player2PartnerName:
        discipline === 'doubles' && player2PartnerName.trim()
          ? player2PartnerName.trim()
          : undefined,
      player2Seed: parseOptInt(player2Seed),
      sets: activeSets,
      winnerId,
      outcome,
      court: court.trim() || undefined,
      attendance: parseOptInt(attendanceInput),
      stats: hasAnyStat ? statsObj : undefined,
      notes: notes.trim() || undefined,
      rating: rating > 0 ? rating : undefined,
      bracketTieId: editingMatch?.bracketTieId,
      createdAt: editingMatch ? editingMatch.createdAt : nowIso,
      updatedAt: nowIso,
    };

    onSaveMatch(matchToSave, newPlayers.length > 0 ? newPlayers : undefined);
    setSavedBanner(`Match ${finalP1Name} vs ${finalP2Name} salvato sul disco!`);
    setTimeout(() => setSavedBanner(null), 4000);

    if (!editingMatch) {
      setPlayer1Id('');
      setPlayer2Id('');
      setPlayer1Seed('');
      setPlayer2Seed('');
      setIsAddingP1(false);
      setIsAddingP2(false);
      setNewP1Name('');
      setNewP2Name('');
      setSets([
        { p1: 6, p2: 4 },
        { p1: 6, p2: 3 },
      ]);
      setOutcome('NORMAL');
      setManualWinnerSide('');
      setNotes('');
      setRating(0);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {editingMatch && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border-2 border-emerald-500/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-black text-emerald-950 dark:text-emerald-200">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            <span>
              Modifica Match ({editingMatch.tournamentName} — {editingMatch.round}):{' '}
              {editingMatch.player1Name} vs {editingMatch.player2Name}
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Torna Indietro
          </button>
        </div>
      )}

      {savedBanner && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center gap-3 text-emerald-900 dark:text-emerald-200 font-bold text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-800 dark:text-rose-200 font-bold text-sm">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. TOURNAMENT, SURFACE, ROUND & DATE BAR */}
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Torneo
            </label>
            <select
              value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-black"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {TENNIS_SURFACE_META[t.surface].emoji} {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Superficie
            </label>
            <select
              value={surface}
              onChange={(e) => setSurface(e.target.value as TennisSurface)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
            >
              {(Object.keys(TENNIS_SURFACE_META) as TennisSurface[]).map((sk) => (
                <option key={sk} value={sk}>
                  {TENNIS_SURFACE_META[sk].emoji} {TENNIS_SURFACE_META[sk].label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Turno
            </label>
            <select
              value={round}
              onChange={(e) => setRound(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
            >
              {TENNIS_ROUNDS_LIST.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Data Match
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Formula Set
            </label>
            <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setBestOf(3);
                  setSets((prev) => prev.slice(0, 3));
                }}
                className={`py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                  bestOf === 3
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-500'
                }`}
              >
                3 Set
              </button>
              <button
                type="button"
                onClick={() => setBestOf(5)}
                className={`py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                  bestOf === 5
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-500'
                }`}
              >
                5 Set
              </button>
            </div>
          </div>
        </div>

        {/* 2. SURFACE-THEMED BROADCAST TENNIS SCOREBOARD & SET COMPOSER */}
        <div
          className={`rounded-3xl bg-gradient-to-br ${surfaceMeta.headerGradient} text-white p-6 shadow-xl border border-white/15 space-y-6`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/15">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
              <span>🎾 TABELLONE MATCH TENNIS</span>
              <span className="opacity-50">•</span>
              <span>
                {surfaceMeta.emoji} {surfaceMeta.label}
              </span>
              <span className="opacity-50">•</span>
              <span className="text-amber-300">{round}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl p-0.5 bg-black/25 border border-white/15 text-[11px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setDiscipline('singles')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    discipline === 'singles'
                      ? 'bg-white text-slate-900'
                      : 'text-white/75'
                  }`}
                >
                  👤 Singolare
                </button>
                <button
                  type="button"
                  onClick={() => setDiscipline('doubles')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    discipline === 'doubles'
                      ? 'bg-white text-slate-900'
                      : 'text-white/75'
                  }`}
                >
                  👥 Doppio
                </button>
              </div>

              <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-xl text-[11px] font-extrabold">
                {(['NORMAL', 'RET', 'WO'] as TennisMatchOutcome[]).map((oc) => (
                  <button
                    key={oc}
                    type="button"
                    onClick={() => setOutcome(oc)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                      outcome === oc
                        ? 'bg-white text-slate-900'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {oc === 'NORMAL'
                      ? '✅ Regolare'
                      : oc === 'RET'
                      ? '🩹 Ritiro (RET)'
                      : '🏳️ Walkover (W/O)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Players & Sets Live Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-11 gap-5 items-center">
            {/* Player 1 */}
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-white/80">
                  Giocatore 1
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingP1(!isAddingP1)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer"
                >
                  {isAddingP1 ? 'Usa elenco' : '+ Nuovo Tennista'}
                </button>
              </div>

              {isAddingP1 ? (
                <div className="flex items-center gap-2 bg-black/25 p-2.5 rounded-xl border border-white/20">
                  <select
                    value={newP1CountryIdx}
                    onChange={(e) => setNewP1CountryIdx(Number(e.target.value))}
                    className="px-2 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold"
                  >
                    {TENNIS_COUNTRY_PRESETS.map((c, idx) => (
                      <option key={c.code} value={idx}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newP1Name}
                    onChange={(e) => setNewP1Name(e.target.value)}
                    placeholder="Nome e Cognome..."
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="TdS"
                    value={player1Seed}
                    onChange={(e) =>
                      setPlayer1Seed(e.target.value.replace(/\D/g, '').slice(0, 2))
                    }
                    title="Testa di serie (opzionale)"
                    className="w-12 px-2 py-3 rounded-xl bg-black/25 border border-white/25 text-center text-sm font-black text-amber-300 placeholder:text-white/40"
                  />
                  <select
                    value={player1Id}
                    onChange={(e) => setPlayer1Id(e.target.value)}
                    className="flex-1 px-3.5 py-3 rounded-xl bg-black/25 hover:bg-black/35 border border-white/25 text-white text-base font-black cursor-pointer"
                  >
                    <option value="" className="text-slate-900">
                      -- Seleziona Tennista 1 --
                    </option>
                    {sortedPlayers
                      .filter((p) => p.id !== player2Id)
                      .map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          className="text-slate-900 font-bold"
                        >
                          {p.isFavorite ? '⭐ ' : ''}
                          {p.countryFlag} {p.name} ({p.countryCode})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {discipline === 'doubles' && (
                <input
                  type="text"
                  value={player1PartnerName}
                  onChange={(e) => setPlayer1PartnerName(e.target.value)}
                  placeholder="Compagno di Doppio 1 (es. Andrea Vavassori)..."
                  className="w-full px-3.5 py-2 rounded-xl bg-black/25 border border-white/25 text-white placeholder:text-white/55 text-xs font-bold"
                />
              )}
            </div>

            {/* Center Sets Counter */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center">
              <div className="px-6 py-3 rounded-2xl bg-black/35 border border-white/20 flex items-center gap-4">
                <span className="text-4xl font-black tabular-nums">{p1Sets}</span>
                <span className="text-xs font-black uppercase tracking-widest opacity-70">
                  SET
                </span>
                <span className="text-4xl font-black tabular-nums">{p2Sets}</span>
              </div>

              {outcome !== 'NORMAL' && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <span className="font-bold opacity-80">Vincitore:</span>
                  <button
                    type="button"
                    onClick={() => setManualWinnerSide('p1')}
                    className={`px-2 py-0.5 rounded font-black cursor-pointer ${
                      manualWinnerSide === 'p1'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/15'
                    }`}
                  >
                    Gioc. 1
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualWinnerSide('p2')}
                    className={`px-2 py-0.5 rounded font-black cursor-pointer ${
                      manualWinnerSide === 'p2'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/15'
                    }`}
                  >
                    Gioc. 2
                  </button>
                </div>
              )}
            </div>

            {/* Player 2 */}
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-white/80">
                  Giocatore 2
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingP2(!isAddingP2)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-extrabold cursor-pointer"
                >
                  {isAddingP2 ? 'Usa elenco' : '+ Nuovo Tennista'}
                </button>
              </div>

              {isAddingP2 ? (
                <div className="flex items-center gap-2 bg-black/25 p-2.5 rounded-xl border border-white/20">
                  <select
                    value={newP2CountryIdx}
                    onChange={(e) => setNewP2CountryIdx(Number(e.target.value))}
                    className="px-2 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold"
                  >
                    {TENNIS_COUNTRY_PRESETS.map((c, idx) => (
                      <option key={c.code} value={idx}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newP2Name}
                    onChange={(e) => setNewP2Name(e.target.value)}
                    placeholder="Nome e Cognome..."
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="TdS"
                    value={player2Seed}
                    onChange={(e) =>
                      setPlayer2Seed(e.target.value.replace(/\D/g, '').slice(0, 2))
                    }
                    title="Testa di serie (opzionale)"
                    className="w-12 px-2 py-3 rounded-xl bg-black/25 border border-white/25 text-center text-sm font-black text-amber-300 placeholder:text-white/40"
                  />
                  <select
                    value={player2Id}
                    onChange={(e) => setPlayer2Id(e.target.value)}
                    className="flex-1 px-3.5 py-3 rounded-xl bg-black/25 hover:bg-black/35 border border-white/25 text-white text-base font-black cursor-pointer"
                  >
                    <option value="" className="text-slate-900">
                      -- Seleziona Tennista 2 --
                    </option>
                    {sortedPlayers
                      .filter((p) => p.id !== player1Id)
                      .map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          className="text-slate-900 font-bold"
                        >
                          {p.isFavorite ? '⭐ ' : ''}
                          {p.countryFlag} {p.name} ({p.countryCode})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {discipline === 'doubles' && (
                <input
                  type="text"
                  value={player2PartnerName}
                  onChange={(e) => setPlayer2PartnerName(e.target.value)}
                  placeholder="Compagno di Doppio 2 (es. Sara Errani)..."
                  className="w-full px-3.5 py-2 rounded-xl bg-black/25 border border-white/25 text-white placeholder:text-white/55 text-xs font-bold"
                />
              )}
            </div>
          </div>

          {/* SET-BY-SET SCOREBOARD EDITOR */}
          {outcome !== 'WO' && (
            <div className="pt-4 border-t border-white/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider">
                  Punteggio Set per Set (Il Tie-Break appare in automatico sul 7-6 o 6-7)
                </span>
                {sets.length < bestOf && (
                  <button
                    type="button"
                    onClick={handleAddSet}
                    className="px-3 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-black flex items-center gap-1 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Aggiungi {sets.length + 1}° Set
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {sets.map((s, idx) => {
                  const isTieBreak =
                    (s.p1 === 7 && s.p2 === 6) || (s.p1 === 6 && s.p2 === 7);

                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-black/30 border border-white/20 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs font-black">
                        <span className="text-amber-300">{idx + 1}° SET</span>
                        {sets.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSet(idx)}
                            className="text-white/50 hover:text-rose-300 cursor-pointer"
                            title="Rimuovi questo set"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={String(s.p1)}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const d = e.target.value.replace(/\D/g, '').slice(0, 1);
                            handleUpdateSet(idx, {
                              p1: d ? Math.min(7, parseInt(d, 10)) : 0,
                            });
                          }}
                          className="w-12 h-12 rounded-xl bg-white/15 border border-white/30 text-center text-2xl font-black text-white"
                        />
                        <span className="text-xl font-black opacity-60">-</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={String(s.p2)}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const d = e.target.value.replace(/\D/g, '').slice(0, 1);
                            handleUpdateSet(idx, {
                              p2: d ? Math.min(7, parseInt(d, 10)) : 0,
                            });
                          }}
                          className="w-12 h-12 rounded-xl bg-white/15 border border-white/30 text-center text-2xl font-black text-white"
                        />
                      </div>

                      {/* Quick Score Presets */}
                      <div className="flex flex-wrap justify-center gap-1">
                        {[
                          [6, 2],
                          [6, 3],
                          [6, 4],
                          [7, 5],
                          [7, 6],
                          [4, 6],
                          [6, 7],
                        ].map(([g1, g2]) => (
                          <button
                            key={`${g1}-${g2}`}
                            type="button"
                            onClick={() =>
                              handleUpdateSet(idx, {
                                p1: g1,
                                p2: g2,
                                tiebreakP1:
                                  g1 === 7 && g2 === 6
                                    ? 7
                                    : g1 === 6 && g2 === 7
                                    ? 4
                                    : undefined,
                                tiebreakP2:
                                  g1 === 7 && g2 === 6
                                    ? 4
                                    : g1 === 6 && g2 === 7
                                    ? 7
                                    : undefined,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/25 text-[10px] font-bold cursor-pointer"
                          >
                            {g1}-{g2}
                          </button>
                        ))}
                      </div>

                      {/* Auto Tie-Break Score Inputs */}
                      {isTieBreak && (
                        <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-1.5 text-[11px]">
                          <span className="font-extrabold text-amber-300">
                            Tie-Break:
                          </span>
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="7"
                              value={s.tiebreakP1 ?? ''}
                              onChange={(e) => {
                                const d = e.target.value.replace(/\D/g, '').slice(0, 2);
                                handleUpdateSet(idx, {
                                  tiebreakP1: d ? parseInt(d, 10) : undefined,
                                });
                              }}
                              className="w-9 px-1 py-0.5 rounded bg-slate-900/80 border border-amber-400/60 text-center font-black"
                            />
                            <span>-</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="4"
                              value={s.tiebreakP2 ?? ''}
                              onChange={(e) => {
                                const d = e.target.value.replace(/\D/g, '').slice(0, 2);
                                handleUpdateSet(idx, {
                                  tiebreakP2: d ? parseInt(d, 10) : undefined,
                                });
                              }}
                              className="w-9 px-1 py-0.5 rounded bg-slate-900/80 border border-amber-400/60 text-center font-black"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 3. OPTIONAL PRO MATCH STATS (ACE, DOPPI FALLI, PRIME, PALLE BREAK, VINCENTI) */}
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setShowProStats((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <div className="flex items-center gap-2.5 text-sm font-black text-slate-900 dark:text-white">
              <Activity className="w-5 h-5 text-emerald-500" />
              <span>
                Statistiche Avanzate del Match (Ace, Doppi Falli, % Prime, Palle Break, Vincenti, Durata)
              </span>
            </div>
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
              {showProStats ? '▲ Nascondi' : '▼ Espandi (Opzionale)'}
            </span>
          </button>

          {showProStats && (
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 max-w-xs">
                <Clock className="w-4 h-4 text-emerald-500 shrink-0" />
                <label className="text-xs font-bold text-slate-500 shrink-0">
                  Durata Match:
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Es. 2h 48m"
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-black"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {/* Aces */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p1Aces}
                    onChange={(e) => setP1Aces(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 text-center">
                    ⚡ Ace
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p2Aces}
                    onChange={(e) => setP2Aces(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                </div>

                {/* Double Faults */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p1DF}
                    onChange={(e) => setP1DF(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 text-center">
                    ❌ Doppi Falli
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p2DF}
                    onChange={(e) => setP2DF(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                </div>

                {/* First Serve % */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p1FirstPct}
                    onChange={(e) =>
                      setP1FirstPct(e.target.value.replace(/\D/g, '').slice(0, 3))
                    }
                    placeholder="65%"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 text-center">
                    🎯 % 1ª Servizio
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p2FirstPct}
                    onChange={(e) =>
                      setP2FirstPct(e.target.value.replace(/\D/g, '').slice(0, 3))
                    }
                    placeholder="65%"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                </div>

                {/* Break Points */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={p1BPWon}
                      onChange={(e) =>
                        setP1BPWon(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="3"
                      className="w-9 px-1 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                    />
                    <span>/</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={p1BPTot}
                      onChange={(e) =>
                        setP1BPTot(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="8"
                      className="w-9 px-1 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                    />
                  </div>
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 text-center">
                    🔥 Palle Break
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={p2BPWon}
                      onChange={(e) =>
                        setP2BPWon(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="1"
                      className="w-9 px-1 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                    />
                    <span>/</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={p2BPTot}
                      onChange={(e) =>
                        setP2BPTot(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="5"
                      className="w-9 px-1 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                    />
                  </div>
                </div>

                {/* Winners */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p1Winners}
                    onChange={(e) =>
                      setP1Winners(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 text-center">
                    ✨ Vincenti
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p2Winners}
                    onChange={(e) =>
                      setP2Winners(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                </div>

                {/* Unforced Errors */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p1UE}
                    onChange={(e) => setP1UE(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                  <span className="font-extrabold text-slate-600 dark:text-slate-300 text-center">
                    ⚠️ Errori Gratuiti
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={p2UE}
                    onChange={(e) => setP2UE(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-black"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. COURT, ATTENDANCE, RATING & SAVE */}
        <div className="bg-white dark:bg-studio-card border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                Campo / Arena (Opzionale)
              </label>
              <input
                type="text"
                value={court}
                onChange={(e) => setCourt(e.target.value)}
                placeholder="Es. Campo Centrale, Rod Laver Arena..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-sky-500" />
                Spettatori Presenti (Opzionale)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={
                  attendanceInput.replace(/\D/g, '')
                    ? parseInt(
                        attendanceInput.replace(/\D/g, ''),
                        10
                      ).toLocaleString('it-IT')
                    : ''
                }
                onChange={(e) =>
                  setAttendanceInput(e.target.value.replace(/\D/g, ''))
                }
                placeholder="Es. 15.000"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Spettacolo Match (1-5 Stelle)
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRating(rating === st ? 0 : st)}
                    className={`p-1 transition cursor-pointer ${
                      st <= rating
                        ? 'text-amber-400 scale-110'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  >
                    <Star className="w-6 h-6 fill-current" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Note & Commento Personale sul Match
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Annotazioni sui momenti chiave, match point annullati, condizione fisica..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {editingMatch ? 'Annulla Modifica' : 'Reset'}
            </button>
            <button
              type="submit"
              className="px-8 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black flex items-center gap-2 shadow-lg shadow-emerald-600/25 cursor-pointer"
            >
              <Save className="w-5 h-5" />
              {editingMatch ? 'Salva Modifiche Match' : 'Registra Match Tennis'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
