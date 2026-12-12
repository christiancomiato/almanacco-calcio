import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  GitMerge,
  Layers,
  ListChecks,
  Sparkles,
  Trophy,
  Type,
  Users,
  X,
} from 'lucide-react';
import {
  Competition,
  CompetitionFormatMode,
  KnockoutRoundType,
  StandingsZoneRule,
  Team,
} from '../types';

interface CompetitionWizardModalProps {
  isOpen: boolean;
  editingCompetition?: Competition | null;
  allTeams: Team[];
  defaultSeason: string;
  onClose: () => void;
  onSaveCompetitionWithTeams: (
    competition: Competition,
    newlyCreatedTeams: Team[],
    updatedExistingTeams?: Team[]
  ) => void;
}

const TEAM_COUNT_PRESETS = [36, 32, 24, 20, 18, 16, 14, 12, 10, 8, 4];

const PALETTE_COLORS = [
  { primary: '#0284c7', secondary: '#ffffff' },
  { primary: '#dc2626', secondary: '#111827' },
  { primary: '#16a34a', secondary: '#ffffff' },
  { primary: '#1e3a8a', secondary: '#facc15' },
  { primary: '#7c3aed', secondary: '#ffffff' },
  { primary: '#ea580c', secondary: '#111827' },
  { primary: '#be123c', secondary: '#1d4ed8' },
  { primary: '#0f172a', secondary: '#f8fafc' },
];

const ALL_KNOCKOUT_ROUNDS: {
  key: KnockoutRoundType;
  label: string;
  shortDesc: string;
  defaultLegs: 'single' | 'two_legs';
}[] = [
  {
    key: 'ROUND_OF_64',
    label: 'Trentaduesimi di Finale (32esimi)',
    shortDesc: '32 sfide (64 squadre)',
    defaultLegs: 'single',
  },
  {
    key: 'ROUND_OF_32',
    label: 'Sedicesimi di Finale (16esimi)',
    shortDesc: '16 sfide (32 squadre)',
    defaultLegs: 'single',
  },
  {
    key: 'PLAYOFF',
    label: 'Spareggi / Playoff',
    shortDesc: '8 sfide spareggio (es. Champions)',
    defaultLegs: 'two_legs',
  },
  {
    key: 'ROUND_OF_16',
    label: 'Ottavi di Finale',
    shortDesc: '8 sfide (16 squadre)',
    defaultLegs: 'two_legs',
  },
  {
    key: 'QUARTER_FINALS',
    label: 'Quarti di Finale',
    shortDesc: '4 sfide (8 squadre)',
    defaultLegs: 'two_legs',
  },
  {
    key: 'SEMI_FINALS',
    label: 'Semifinali',
    shortDesc: '2 sfide (4 squadre)',
    defaultLegs: 'two_legs',
  },
  {
    key: 'FINAL',
    label: 'Finale Trofeo',
    shortDesc: 'Finalissima',
    defaultLegs: 'single',
  },
];

export function formatTeamDisplayName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed === trimmed.toLowerCase()) {
    return trimmed
      .split(/\s+/)
      .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
      .join(' ');
  }
  return trimmed;
}

export const CompetitionWizardModal: React.FC<CompetitionWizardModalProps> = ({
  isOpen,
  editingCompetition,
  allTeams,
  defaultSeason,
  onClose,
  onSaveCompetitionWithTeams,
}) => {
  const [name, setName] = useState('');
  const [country, setCountry] = useState('Italia');
  const [season, setSeason] = useState(defaultSeason || '2026/27');
  const [accentColor, setAccentColor] = useState('#0284c7');
  const [formatMode, setFormatMode] =
    useState<CompetitionFormatMode>('classic_league');

  const [teamCount, setTeamCount] = useState(20);
  const [teamCountInput, setTeamCountInput] = useState('20');
  const [hasLeaguePhase, setHasLeaguePhase] = useState(true);
  const [hasReturnLeg, setHasReturnLeg] = useState(true);
  const [useCustomCalendar, setUseCustomCalendar] = useState(false);
  const [customMatchdaysCount, setCustomMatchdaysCount] = useState(8);
  const [customMatchdaysInput, setCustomMatchdaysInput] = useState('8');
  const [customMatchesPerDay, setCustomMatchesPerDay] = useState(10);
  const [customMatchesPerDayInput, setCustomMatchesPerDayInput] = useState('10');

  const [hasKnockoutPhase, setHasKnockoutPhase] = useState(false);
  const [knockoutRounds, setKnockoutRounds] = useState<KnockoutRoundType[]>([
    'PLAYOFF',
    'ROUND_OF_16',
    'QUARTER_FINALS',
    'SEMI_FINALS',
    'FINAL',
  ]);
  const [knockoutLegConfig, setKnockoutLegConfig] = useState<
    Partial<Record<KnockoutRoundType, 'single' | 'two_legs'>>
  >({
    PLAYOFF: 'two_legs',
    ROUND_OF_16: 'two_legs',
    QUARTER_FINALS: 'two_legs',
    SEMI_FINALS: 'two_legs',
    FINAL: 'single',
  });

  const [teamNames, setTeamNames] = useState<string[]>(Array(20).fill(''));
  const [slotTeamIds, setSlotTeamIds] = useState<(string | null)[]>(
    Array(20).fill(null)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);

    if (editingCompetition) {
      setName(editingCompetition.name);
      setCountry(editingCompetition.country || 'Italia');
      setSeason(editingCompetition.season || defaultSeason || '2026/27');
      setAccentColor(editingCompetition.accentColor || '#0284c7');

      const enrolledPairs = (editingCompetition.teamIds || [])
        .map((id) => {
          const found = allTeams.find((t) => t.id === id);
          return found ? { id: found.id, name: found.name } : null;
        })
        .filter((item): item is { id: string; name: string } => Boolean(item));

      const count = Math.max(
        2,
        Math.min(128, editingCompetition.teamCount || enrolledPairs.length || 20)
      );
      setTeamCount(count);
      setTeamCountInput(String(count));
      setFormatMode(editingCompetition.formatMode || 'classic_league');
      setHasLeaguePhase(
        editingCompetition.hasLeaguePhase !== undefined
          ? editingCompetition.hasLeaguePhase
          : true
      );
      setHasReturnLeg(
        editingCompetition.hasReturnLeg !== undefined
          ? editingCompetition.hasReturnLeg
          : true
      );
      setUseCustomCalendar(Boolean(editingCompetition.useCustomCalendar));
      const initMatchdays =
        editingCompetition.customMatchdaysCount ||
        Math.max(1, count % 2 === 0 ? count - 1 : count);
      const initMatchesPerDay =
        editingCompetition.customMatchesPerDay || Math.max(1, Math.floor(count / 2));
      setCustomMatchdaysCount(initMatchdays);
      setCustomMatchdaysInput(String(initMatchdays));
      setCustomMatchesPerDay(initMatchesPerDay);
      setCustomMatchesPerDayInput(String(initMatchesPerDay));
      setHasKnockoutPhase(Boolean(editingCompetition.hasKnockoutPhase));
      setKnockoutRounds(
        editingCompetition.knockoutRounds &&
          editingCompetition.knockoutRounds.length > 0
          ? editingCompetition.knockoutRounds
          : ['ROUND_OF_16', 'QUARTER_FINALS', 'SEMI_FINALS', 'FINAL']
      );
      setKnockoutLegConfig(
        editingCompetition.knockoutLegConfig || {
          PLAYOFF: 'two_legs',
          ROUND_OF_16: 'two_legs',
          QUARTER_FINALS: 'two_legs',
          SEMI_FINALS: 'two_legs',
          FINAL: 'single',
        }
      );

      setTeamNames(
        Array.from(
          { length: count },
          (_, idx) => enrolledPairs[idx]?.name || ''
        )
      );
      setSlotTeamIds(
        Array.from(
          { length: count },
          (_, idx) => enrolledPairs[idx]?.id || null
        )
      );
    } else {
      setName('');
      setCountry('Italia');
      setSeason(defaultSeason || '2026/27');
      setAccentColor('#0284c7');
      setFormatMode('classic_league');
      setTeamCount(20);
      setTeamCountInput('20');
      setHasLeaguePhase(true);
      setHasReturnLeg(true);
      setUseCustomCalendar(false);
      setCustomMatchdaysCount(8);
      setCustomMatchdaysInput('8');
      setCustomMatchesPerDay(10);
      setCustomMatchesPerDayInput('10');
      setHasKnockoutPhase(false);
      setKnockoutRounds([
        'PLAYOFF',
        'ROUND_OF_16',
        'QUARTER_FINALS',
        'SEMI_FINALS',
        'FINAL',
      ]);
      setKnockoutLegConfig({
        PLAYOFF: 'two_legs',
        ROUND_OF_16: 'two_legs',
        QUARTER_FINALS: 'two_legs',
        SEMI_FINALS: 'two_legs',
        FINAL: 'single',
      });
      setTeamNames(Array(20).fill(''));
      setSlotTeamIds(Array(20).fill(null));
    }
  }, [isOpen, editingCompetition, allTeams, defaultSeason]);

  if (!isOpen) return null;

  const handleChangeTeamCount = (newCountRaw: number, updateInputStr = true) => {
    const clamped = Math.max(2, Math.min(128, Math.round(newCountRaw)));
    setTeamCount(clamped);
    if (updateInputStr) {
      setTeamCountInput(String(clamped));
    }
    const autoMatches = Math.max(1, Math.floor(clamped / 2));
    setCustomMatchesPerDay(autoMatches);
    setCustomMatchesPerDayInput(String(autoMatches));
    setTeamNames((prev) =>
      Array.from({ length: clamped }, (_, i) => prev[i] || '')
    );
    setSlotTeamIds((prev) =>
      Array.from({ length: clamped }, (_, i) => prev[i] || null)
    );
  };

  // Apply 1-Click Format Presets
  const applyFormatPreset = (mode: CompetitionFormatMode) => {
    setFormatMode(mode);
    if (mode === 'classic_league') {
      setHasLeaguePhase(true);
      setUseCustomCalendar(false);
      setHasReturnLeg(true);
      setHasKnockoutPhase(false);
      if (teamCount === 36) handleChangeTeamCount(20);
    } else if (mode === 'custom_league_knockout') {
      // Champions / Europa League modern format
      setHasLeaguePhase(true);
      setUseCustomCalendar(true);
      setHasReturnLeg(false);
      handleChangeTeamCount(36);
      setCustomMatchdaysCount(8);
      setCustomMatchdaysInput('8');
      setCustomMatchesPerDay(18);
      setCustomMatchesPerDayInput('18');
      setHasKnockoutPhase(true);
      setKnockoutRounds([
        'PLAYOFF',
        'ROUND_OF_16',
        'QUARTER_FINALS',
        'SEMI_FINALS',
        'FINAL',
      ]);
      setKnockoutLegConfig({
        PLAYOFF: 'two_legs',
        ROUND_OF_16: 'two_legs',
        QUARTER_FINALS: 'two_legs',
        SEMI_FINALS: 'two_legs',
        FINAL: 'single',
      });
      if (!name.trim()) {
        setName('UEFA Champions League');
        setCountry('Europa');
        setAccentColor('#1d4ed8');
      }
    } else if (mode === 'league_playoff') {
      // Serie B / Campionato + Playoff
      setHasLeaguePhase(true);
      setUseCustomCalendar(false);
      setHasReturnLeg(true);
      setHasKnockoutPhase(true);
      setKnockoutRounds(['QUARTER_FINALS', 'SEMI_FINALS', 'FINAL']);
      setKnockoutLegConfig({
        QUARTER_FINALS: 'single',
        SEMI_FINALS: 'two_legs',
        FINAL: 'two_legs',
      });
    } else if (mode === 'pure_knockout') {
      // Coppa a Eliminazione Diretta
      setHasLeaguePhase(true);
      setUseCustomCalendar(true);
      setHasReturnLeg(false);
      setCustomMatchdaysCount(5);
      setCustomMatchdaysInput('5');
      setHasKnockoutPhase(true);
      setKnockoutRounds([
        'ROUND_OF_64',
        'ROUND_OF_32',
        'ROUND_OF_16',
        'QUARTER_FINALS',
        'SEMI_FINALS',
        'FINAL',
      ]);
      setKnockoutLegConfig({
        ROUND_OF_64: 'single',
        ROUND_OF_32: 'single',
        ROUND_OF_16: 'single',
        QUARTER_FINALS: 'single',
        SEMI_FINALS: 'two_legs',
        FINAL: 'single',
      });
    }
  };

  const toggleKnockoutRound = (roundKey: KnockoutRoundType) => {
    setKnockoutRounds((prev) => {
      const exists = prev.includes(roundKey);
      const next = exists
        ? prev.filter((r) => r !== roundKey)
        : [...prev, roundKey];
      // Preserve canonical order
      const order: KnockoutRoundType[] = [
        'ROUND_OF_64',
        'ROUND_OF_32',
        'PLAYOFF',
        'ROUND_OF_16',
        'QUARTER_FINALS',
        'SEMI_FINALS',
        'FINAL',
      ];
      return order.filter((r) => next.includes(r));
    });
  };

  const setRoundLegs = (
    roundKey: KnockoutRoundType,
    legs: 'single' | 'two_legs'
  ) => {
    setKnockoutLegConfig((prev) => ({
      ...prev,
      [roundKey]: legs,
    }));
  };

  const handleTeamSlotChange = (index: number, value: string) => {
    setTeamNames((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleTeamSlotBlur = (index: number) => {
    setTeamNames((prev) => {
      const current = prev[index] || '';
      const formatted = formatTeamDisplayName(current);
      if (formatted === current) return prev;
      const next = [...prev];
      next[index] = formatted;
      return next;
    });
  };

  const handleFormatAllTeamNames = () => {
    setTeamNames((prev) =>
      prev.map((raw) => {
        const trimmed = raw.trim();
        if (!trimmed) return '';
        return trimmed
          .split(/\s+/)
          .map((w) =>
            w.length > 0 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w
          )
          .join(' ');
      })
    );
  };

  const handleSlotKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleTeamSlotBlur(index);
      if (index + 1 < teamCount) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const filledTeamsCount = teamNames.filter((n) => n.trim().length > 0).length;
  const matchesPerDay = useCustomCalendar
    ? Math.max(1, customMatchesPerDay)
    : Math.max(1, Math.floor(teamCount / 2));
  const andataDays = useCustomCalendar
    ? Math.max(1, customMatchdaysCount)
    : Math.max(1, teamCount % 2 === 0 ? teamCount - 1 : teamCount);
  const totalDays =
    !useCustomCalendar && hasReturnLeg ? andataDays * 2 : andataDays;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg(
        'Inserisci il nome del campionato o della competizione (es. Serie A, Champions League, Coppa Italia).'
      );
      return;
    }

    const activeSlots = teamNames
      .map((rawName, idx) => ({
        name: formatTeamDisplayName(rawName),
        originalId: slotTeamIds[idx] || null,
        slotIndex: idx,
      }))
      .filter((s) => s.name.length > 0);

    if (activeSlots.length < 2) {
      setErrorMsg('Inserisci almeno 2 squadre partecipanti alla competizione.');
      return;
    }

    const seen = new Set<string>();
    for (const s of activeSlots) {
      const lower = s.name.toLowerCase();
      if (seen.has(lower)) {
        setErrorMsg(
          `La squadra "${s.name}" è stata inserita più di una volta nell'elenco.`
        );
        return;
      }
      seen.add(lower);
    }

    const compId = editingCompetition
      ? editingCompetition.id
      : `comp-${Date.now()}`;

    const newlyCreatedTeams: Team[] = [];
    const updatedExistingTeams: Team[] = [];
    const enrolledTeamIds: string[] = [];

    activeSlots.forEach((slot, idx) => {
      const tName = slot.name;
      const teamBySlotId = slot.originalId
        ? allTeams.find((t) => t.id === slot.originalId)
        : undefined;
      const teamByName = allTeams.find(
        (t) => t.name.trim().toLowerCase() === tName.toLowerCase()
      );

      const targetExistingTeam = teamBySlotId || teamByName;

      if (targetExistingTeam) {
        enrolledTeamIds.push(targetExistingTeam.id);
        if (targetExistingTeam.name !== tName) {
          updatedExistingTeams.push({
            ...targetExistingTeam,
            name: tName,
            shortCode:
              tName
                .replace(/[^a-zA-Z]/g, '')
                .slice(0, 3)
                .toUpperCase() || targetExistingTeam.shortCode,
          });
        }
      } else {
        const colors = PALETTE_COLORS[idx % PALETTE_COLORS.length];
        const newTeam: Team = {
          id: `team-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          name: tName,
          shortCode:
            tName
              .replace(/[^a-zA-Z]/g, '')
              .slice(0, 3)
              .toUpperCase() || 'CLB',
          cityOrCountry: country,
          primaryColor: colors.primary,
          secondaryColor: colors.secondary,
          defaultCompetitionId: compId,
          crestStyle: idx % 2 === 0 ? 'stripes' : 'solid',
        };
        newlyCreatedTeams.push(newTeam);
        enrolledTeamIds.push(newTeam.id);
      }
    });

    const parsedInputCount = parseInt(teamCountInput, 10);
    const finalTeamCount = Math.max(
      2,
      Math.min(128, !isNaN(parsedInputCount) ? parsedInputCount : teamCount)
    );

    // Auto-create smart standingsZones if creating a new competition
    let defaultZones: StandingsZoneRule[] | undefined =
      editingCompetition?.standingsZones;
    if (!defaultZones) {
      if (formatMode === 'custom_league_knockout') {
        defaultZones = [
          {
            id: 'z-r16',
            startPos: 1,
            endPos: 8,
            color: 'emerald',
            label: 'Qualificazione Ottavi',
          },
          {
            id: 'z-po',
            startPos: 9,
            endPos: 24,
            color: 'amber',
            label: 'Spareggi Playoff',
          },
          {
            id: 'z-out',
            startPos: 25,
            endPos: finalTeamCount,
            color: 'rose',
            label: 'Eliminate',
          },
        ];
      } else if (formatMode === 'league_playoff') {
        defaultZones = [
          {
            id: 'z-prom',
            startPos: 1,
            endPos: 2,
            color: 'emerald',
            label: 'Promozione Diretta',
          },
          {
            id: 'z-po',
            startPos: 3,
            endPos: 8,
            color: 'amber',
            label: 'Qualificazione Playoff',
          },
          {
            id: 'z-rel',
            startPos: Math.max(1, finalTeamCount - 2),
            endPos: finalTeamCount,
            color: 'rose',
            label: 'Retrocessione',
          },
        ];
      } else if (formatMode === 'classic_league' && finalTeamCount >= 16) {
        defaultZones = [
          {
            id: 'z-ucl',
            startPos: 1,
            endPos: 4,
            color: 'sky',
            label: 'Champions League',
          },
          {
            id: 'z-uel',
            startPos: 5,
            endPos: 6,
            color: 'orange',
            label: 'Coppe Europee',
          },
          {
            id: 'z-rel',
            startPos: finalTeamCount - 2,
            endPos: finalTeamCount,
            color: 'rose',
            label: 'Retrocessione',
          },
        ];
      }
    }

    const savedComp: Competition = {
      ...editingCompetition,
      id: compId,
      name: formatTeamDisplayName(name),
      shortName:
        name
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 3)
          .toUpperCase() || 'CMP',
      country: country.trim() || 'Italia',
      accentColor,
      logoUrl: editingCompetition?.logoUrl,
      isFavorite: true,
      type:
        formatMode === 'pure_knockout'
          ? 'cup'
          : formatMode === 'custom_league_knockout'
          ? 'international'
          : 'league',
      formatMode,
      hasLeaguePhase,
      teamCount: finalTeamCount,
      hasReturnLeg: useCustomCalendar ? false : hasReturnLeg,
      useCustomCalendar,
      customMatchdaysCount: useCustomCalendar
        ? Math.max(1, customMatchdaysCount)
        : undefined,
      customMatchesPerDay: useCustomCalendar
        ? Math.max(1, customMatchesPerDay)
        : undefined,
      hasKnockoutPhase,
      knockoutRounds: hasKnockoutPhase ? knockoutRounds : undefined,
      knockoutLegConfig: hasKnockoutPhase ? knockoutLegConfig : undefined,
      standingsZones: defaultZones,
      season: season.trim() || defaultSeason,
      teamIds: enrolledTeamIds,
      matchdayDateRanges: editingCompetition?.matchdayDateRanges,
      pointPenalties: editingCompetition?.pointPenalties,
      knockoutBrackets: editingCompetition?.knockoutBrackets,
      teamZoneOverrides: editingCompetition?.teamZoneOverrides,
      hallOfFame: editingCompetition?.hallOfFame,
    };

    onSaveCompetitionWithTeams(
      savedComp,
      newlyCreatedTeams,
      updatedExistingTeams
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black">
                {editingCompetition
                  ? `Configura Competizione, Formato & Squadre — ${editingCompetition.name}`
                  : 'Crea Nuova Competizione (Campionato, Champions, Playoff o Coppa)'}
              </h2>
              <p className="text-xs text-emerald-100">
                Totale autonomia: scegli il numero di squadre, il numero di giornate e attiva il Tabellone a Eliminazione Diretta.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6"
        >
          <datalist id="wizard-existing-teams">
            {allTeams.map((t) => (
              <option key={t.id} value={t.name} />
            ))}
          </datalist>

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-sm font-bold">
              {errorMsg}
            </div>
          )}

          {/* 1-CLICK FORMAT PRESETS */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Scegli il Modello di Competizione (oppure personalizza liberamente sotto)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => applyFormatPreset('classic_league')}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  formatMode === 'classic_league'
                    ? 'bg-emerald-600/10 border-emerald-500 ring-2 ring-emerald-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-500/50'
                }`}
              >
                <div className="text-xs font-black text-slate-900 dark:text-white flex items-center justify-between">
                  <span>🏆 Campionato Classico</span>
                  {formatMode === 'classic_league' && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Es. Serie A, Premier League. Girone d&apos;Andata + Ritorno automatico.
                </p>
              </button>

              <button
                type="button"
                onClick={() => applyFormatPreset('custom_league_knockout')}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  formatMode === 'custom_league_knockout'
                    ? 'bg-indigo-600/10 border-indigo-500 ring-2 ring-indigo-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-indigo-500/50'
                }`}
              >
                <div className="text-xs font-black text-slate-900 dark:text-white flex items-center justify-between">
                  <span>⭐ Stile Champions League</span>
                  {formatMode === 'custom_league_knockout' && (
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Fase a Campionato (es. 36 squadre, 8 giornate) + Playoff + Tabellone Finale.
                </p>
              </button>

              <button
                type="button"
                onClick={() => applyFormatPreset('league_playoff')}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  formatMode === 'league_playoff'
                    ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-amber-500/50'
                }`}
              >
                <div className="text-xs font-black text-slate-900 dark:text-white flex items-center justify-between">
                  <span>⚔️ Campionato + Playoff</span>
                  {formatMode === 'league_playoff' && (
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Es. Serie B, Serie C. Campionato regolare + Tabellone Playoff promozione.
                </p>
              </button>

              <button
                type="button"
                onClick={() => applyFormatPreset('pure_knockout')}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  formatMode === 'pure_knockout'
                    ? 'bg-sky-500/10 border-sky-500 ring-2 ring-sky-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-500/50'
                }`}
              >
                <div className="text-xs font-black text-slate-900 dark:text-white flex items-center justify-between">
                  <span>🏅 Coppa / Eliminazione Diretta</span>
                  {formatMode === 'pure_knockout' && (
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Es. Coppa Italia, Mondiali. Tabellone visuale Ottavi, Quarti, Semifinali e Finale.
                </p>
              </button>
            </div>
          </div>

          {/* Section 1: Competition Info & Number of Teams */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-50 dark:bg-slate-800/60 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-700/80">
            <div className="md:col-span-5">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                2. Nome della Competizione *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Es. Serie A, Champions League, Serie B..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-base font-extrabold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                autoFocus
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Nazione / Area
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Es. Italia, Europa"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Stagione
              </label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                placeholder="2026/27"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Colore Badge
              </label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full h-11 rounded-xl cursor-pointer border border-slate-300 dark:border-slate-600 p-1 bg-white dark:bg-slate-900"
              />
            </div>

            {/* Number of Teams Selector + Custom Number Input */}
            <div className="md:col-span-12 pt-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" />
                3. Numero di Squadre Partecipanti (Scegli rapido o digita qualsiasi numero)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {TEAM_COUNT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleChangeTeamCount(preset)}
                    className={`px-3 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                      teamCount === preset
                        ? 'bg-emerald-600 text-white shadow-sm scale-105'
                        : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-500'
                    }`}
                  >
                    {preset} Squadre
                  </button>
                ))}

                <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-slate-300 dark:border-slate-700">
                  <span className="text-xs font-bold text-slate-500">
                    Personalizzato:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleChangeTeamCount(teamCount - 1)}
                    className="w-7 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 font-black text-sm flex items-center justify-center transition cursor-pointer"
                    title="Diminuisci di 1"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={teamCountInput}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                      setTeamCountInput(digits);
                      const parsed = parseInt(digits, 10);
                      if (!isNaN(parsed) && parsed >= 2 && parsed <= 128) {
                        handleChangeTeamCount(parsed, false);
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseInt(teamCountInput, 10);
                      const valid = !isNaN(parsed)
                        ? Math.max(2, Math.min(128, parsed))
                        : teamCount;
                      handleChangeTeamCount(valid, true);
                    }}
                    placeholder="Es. 56"
                    className="w-20 px-2.5 py-1.5 rounded-xl border-2 border-emerald-500/50 bg-white dark:bg-slate-900 text-xs font-black text-center text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-emerald-500"
                    title="Digita qualsiasi numero da 2 a 128 squadre (anche dispari)"
                  />
                  <button
                    type="button"
                    onClick={() => handleChangeTeamCount(teamCount + 1)}
                    className="w-7 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 font-black text-sm flex items-center justify-center transition cursor-pointer"
                    title="Aumenta di 1"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* League Phase & Custom Matchdays Configuration */}
            <div className="md:col-span-6 pt-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3 h-full">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    Fase a Campionato / Giornate
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useCustomCalendar}
                      onChange={(e) => setUseCustomCalendar(e.target.checked)}
                      className="w-4 h-4 rounded accent-emerald-600"
                    />
                    <span>Numero Giornate Personalizzato</span>
                  </label>
                </div>

                {!useCustomCalendar ? (
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hasReturnLeg}
                      onChange={(e) => setHasReturnLeg(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-emerald-600"
                    />
                    <div className="text-xs">
                      <div className="font-extrabold text-emerald-950 dark:text-emerald-200">
                        Girone d&apos;Andata + Ritorno Automatico
                      </div>
                      <div className="text-emerald-800/80 dark:text-emerald-300/80 text-[11px]">
                        {andataDays} giornate d&apos;andata +{' '}
                        {hasReturnLeg ? `${andataDays} di ritorno` : 'solo andata'}
                        {teamCount % 2 === 1 ? ' (1 squadra a riposo per turno)' : ''}
                      </div>
                    </div>
                  </label>
                ) : (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                        Totale Giornate (es. 8 in Champions)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={customMatchdaysInput}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                          setCustomMatchdaysInput(digits);
                          const parsed = parseInt(digits, 10);
                          if (!isNaN(parsed) && parsed >= 1 && parsed <= 120) {
                            setCustomMatchdaysCount(parsed);
                          }
                        }}
                        onBlur={() => {
                          const parsed = parseInt(customMatchdaysInput, 10);
                          const valid = !isNaN(parsed)
                            ? Math.max(1, Math.min(120, parsed))
                            : customMatchdaysCount;
                          setCustomMatchdaysCount(valid);
                          setCustomMatchdaysInput(String(valid));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-black text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                        Partite per Giornata (es. 18)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={customMatchesPerDayInput}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                          setCustomMatchesPerDayInput(digits);
                          const parsed = parseInt(digits, 10);
                          if (!isNaN(parsed) && parsed >= 1 && parsed <= 64) {
                            setCustomMatchesPerDay(parsed);
                          }
                        }}
                        onBlur={() => {
                          const parsed = parseInt(customMatchesPerDayInput, 10);
                          const valid = !isNaN(parsed)
                            ? Math.max(1, Math.min(64, parsed))
                            : customMatchesPerDay;
                          setCustomMatchesPerDay(valid);
                          setCustomMatchesPerDayInput(String(valid));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-black text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Knockout Phase / Bracket Configuration */}
            <div className="md:col-span-6 pt-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3 h-full">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <GitMerge className="w-4 h-4" />
                    Fase a Eliminazione Diretta (Tabellone)
                  </span>
                  <input
                    type="checkbox"
                    checked={hasKnockoutPhase}
                    onChange={(e) => setHasKnockoutPhase(e.target.checked)}
                    className="w-4 h-4 rounded accent-indigo-600"
                  />
                </label>

                {!hasKnockoutPhase ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Spunta la casella per attivare il <strong>Tabellone Visivo</strong> con Spareggi Playoff, Ottavi, Quarti, Semifinali e Finale (perfetto per Champions League, Serie B Playoff o Coppe).
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                      Seleziona i turni presenti nel Tabellone e la formula:
                    </div>
                    {ALL_KNOCKOUT_ROUNDS.map((r) => {
                      const isSelected = knockoutRounds.includes(r.key);
                      const legs =
                        knockoutLegConfig[r.key] || r.defaultLegs;
                      return (
                        <div
                          key={r.key}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${
                            isSelected
                              ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800'
                              : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
                          }`}
                        >
                          <label className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleKnockoutRound(r.key)}
                              className="w-3.5 h-3.5 rounded accent-indigo-600"
                            />
                            <span>{r.label}</span>
                          </label>

                          {isSelected && (
                            <div className="inline-flex rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700 text-[10px] font-extrabold">
                              <button
                                type="button"
                                onClick={() => setRoundLegs(r.key, 'two_legs')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${
                                  legs === 'two_legs'
                                    ? 'bg-indigo-600 text-white'
                                    : 'text-slate-500'
                                }`}
                              >
                                Andata/Ritorno
                              </button>
                              <button
                                type="button"
                                onClick={() => setRoundLegs(r.key, 'single')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${
                                  legs === 'single'
                                    ? 'bg-indigo-600 text-white'
                                    : 'text-slate-500'
                                }`}
                              >
                                Gara Secca
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Live Calendar Formula Summary */}
            <div className="md:col-span-12 pt-1">
              <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>
                    Riepilogo Formato: <strong>{teamCount} Squadre</strong> •{' '}
                    <strong className="text-emerald-400">
                      {totalDays} Giornate ({matchesPerDay} partite/giornata)
                    </strong>
                  </span>
                </div>
                <div className="text-slate-300">
                  {hasKnockoutPhase ? (
                    <span className="text-indigo-300 font-extrabold">
                      + 🏆 Tabellone Eliminazione Diretta ({knockoutRounds.length} turni attivi)
                    </span>
                  ) : (
                    <span>Solo Campionato a Punti</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Numbered Team Inputs */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-emerald-600" />
                  4. Elenco delle {teamCount} Squadre Iscritte ({filledTeamsCount}/
                  {teamCount} inserite)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Puoi modificare liberamente qualsiasi nome anche se già inserito (es. correggere minuscole/maiuscole).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleFormatAllTeamNames}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                  title="Converte automaticamente i nomi scritti in minuscolo o tutto maiuscolo con l'Iniziale Maiuscola (es. napoli -> Napoli)"
                >
                  <Type className="w-3.5 h-3.5" />
                  Correggi Maiuscole/Minuscole (Aa)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTeamNames(Array(teamCount).fill(''));
                    setSlotTeamIds(Array(teamCount).fill(null));
                  }}
                  className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Svuota caselle
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {teamNames.map((val, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 focus-within:border-emerald-500 focus-within:bg-white dark:focus-within:bg-slate-800 transition"
                >
                  <span className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <input
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    list="wizard-existing-teams"
                    value={val}
                    onChange={(e) => handleTeamSlotChange(idx, e.target.value)}
                    onBlur={() => handleTeamSlotBlur(idx)}
                    onKeyDown={(e) => handleSlotKeyDown(e, idx)}
                    placeholder={`Squadra ${idx + 1}...`}
                    className="w-full bg-transparent text-sm font-bold text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Annulla
            </button>

            <button
              type="submit"
              className="px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-base font-black flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              {editingCompetition
                ? 'Salva Modifiche alla Competizione'
                : 'Crea Competizione'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
