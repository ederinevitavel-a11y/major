import { HuntDay, PriorityRank, SlotType } from '../types';

export const OPEN_EVENT_MAX_SLOTS_PER_DAY = 3;

export const DAYS_CONFIG: Array<{
  key: HuntDay;
  label: string;
  shortLabel: string;
  compactLabel: string;
  dateTag: string;
  dateInfo: string;
}> = [
  { key: 'wednesday', label: 'Quarta (23/12)', shortLabel: 'QUA 23/12', compactLabel: 'QUA', dateTag: '23/12', dateInfo: 'Abertura da Double (23/12)' },
  { key: 'thursday', label: 'Quinta (24/12)', shortLabel: 'QUI 24/12', compactLabel: 'QUI', dateTag: '24/12', dateInfo: 'Dia 2 da Double (24/12)' },
  { key: 'friday', label: 'Sexta (25/12)', shortLabel: 'SEX 25/12', compactLabel: 'SEX', dateTag: '25/12', dateInfo: 'Dia 3 da Double (25/12)' },
  { key: 'saturday', label: 'Sábado (26/12)', shortLabel: 'SÁB 26/12', compactLabel: 'SÁB', dateTag: '26/12', dateInfo: 'Pico da Double (26/12)' },
  { key: 'sunday', label: 'Domingo (27/12)', shortLabel: 'DOM 27/12', compactLabel: 'DOM', dateTag: '27/12', dateInfo: 'Encerramento da Double (27/12)' },
];

export const DAY_LABELS: Record<HuntDay, string> = {
  wednesday: 'Quarta-feira (23/12)',
  thursday: 'Quinta-feira (24/12)',
  friday: 'Sexta-feira (25/12)',
  saturday: 'Sábado (26/12)',
  sunday: 'Domingo (27/12)',
};

export const DAY_SHORT_LABELS: Record<HuntDay, string> = {
  wednesday: 'QUA 23/12',
  thursday: 'QUI 24/12',
  friday: 'SEX 25/12',
  saturday: 'SÁB 26/12',
  sunday: 'DOM 27/12',
};

export const getDayLabel = (day: HuntDay | string): string =>
  DAY_LABELS[day as HuntDay] || String(day);

export const getDayShortLabel = (day: HuntDay | string): string =>
  DAY_SHORT_LABELS[day as HuntDay] || String(day).toUpperCase();

export const NORMAL_TIME_SLOTS: string[] = [
  '06:00h – 09:00h',
  '09:00h – 11:20h',
  '11:20h – 13:40h',
  '13:40h – 16:00h',
  '16:00h – 18:20h',
  '18:20h – 20:40h',
  '20:40h – 23:00h',
  '23:00h – 01:20h',
  '01:20h – 03:40h',
  '03:40h – 06:00h',
];

export const THREE_HOUR_TIME_SLOTS: string[] = [
  '06:00h – 09:00h',
  '09:00h – 13:20h',
  '13:20h – 16:40h',
  '16:40h – 20:00h',
  '20:00h – 23:20h',
  '23:20h – 02:40h',
  '02:40h – 06:00h',
];

export const NORMAL_RESPAWNS: string[] = [
  'Asura Espelho',
  'Azzilon Castle',
  'Bloodfire Gorge',
  'Bulltair -1',
  'Bulltair -2',
  'Caminho Ferumbras',
  'Cobra Castelo',
  'Crystal Enigma',
  'DT -1',
  'DT -2',
  'Elfo de Fogo',
  'Falcon Subsolo',
  'Goannas',
  'HFF',
  'Ingol (-1)',
  'Ingol (-2)',
  'Ingol (-3)',
  'Ingol (Surface)',
  'Inner Crypt',
  'Livro Energy',
  'Livro Fire',
  'Livro Ice',
  'Nimmersatt Dragon (+1)',
  'Nimmersatt Dragon (Normal)',
  'Norcferatu Castle',
  'Norcferatu Catacombs (Direita)',
  'Norcferatu Catacombs (Esquerda)',
  'Plague Seal',
  'Podzilla Roothing -2',
  'Pumin -1 / -2',
  'Quaras Podzilla',
  'Soul Fear',
  'Souls Earth',
  'Souls Energy',
  'True Asura',
  'Undead Seal',
  'Unhallowed Crypt',
  'Upper Roshamuul',
  'Warzone 3',
  'West',
];

export const THREE_HOUR_RESPAWNS: string[] = [];

export const PLANILHADOS_RESPAWNS: string[] = [
  'Darklight Core',
  'Forgotten Crypt',
  'Gloom Pillars',
  'Jaded Roots',
  'Monster Graveyard Direita',
  'Monster Graveyard Esquerda',
  'Putrefactory',
  'Radiant Ascendancy',
  'Radiant Skyhold',
  'Souls Fire Raid',
  'Souls Thais',
  'Sparkling Pools',
];

export const PLANILHADOS_SLOTS_MAP: Record<string, string[]> = {
  'Darklight Core': ['18:00h – 20:00h', '20:00h – 22:30h'],
  'Forgotten Crypt': ['19:30h – 22:00h'],
  'Gloom Pillars': ['06:15h – 08:30h', '08:30h – 12:00h', '19:15h – 22:30h', '19:20h – 22:00h', '22:00h – 01:20h', '22:30h – 01:00h'],
  'Jaded Roots': ['06:10h – 09:20h', '09:20h – 13:00h', '14:30h – 18:10h', '19:30h – 22:15h', '22:15h – 00:30h'],
  'Monster Graveyard Direita': ['06:30h – 08:00h'],
  'Monster Graveyard Esquerda': ['05:20h – 08:00h', '08:00h – 09:00h', '09:00h – 12:00h', '16:00h – 18:00h', '19:00h – 21:30h'],
  'Putrefactory': ['06:00h – 09:00h', '09:00h – 12:15h', '17:50h – 21:00h', '21:30h – 01:00h'],
  'Souls Fire Raid': ['13:00h – 14:00h', '23:00h – 01:30h'],
  'Souls Thais': ['14:00h – 17:35h', '19:30h – 22:00h', '20:00h – 22:30h'],
  'Sparkling Pools': ['06:20h – 09:00h'],
};

export const PLANILHADOS_SLOTS_BY_DAY: Partial<Record<string, Partial<Record<HuntDay, string[]>>>> = {
  'Gloom Pillars': {
    wednesday: ['06:15h – 08:30h', '08:30h – 12:00h', '19:15h – 22:30h', '22:30h – 01:00h'],
    thursday: ['06:15h – 08:30h', '08:30h – 12:00h', '19:15h – 22:30h', '22:30h – 01:00h'],
    friday: ['06:15h – 08:30h', '08:30h – 12:00h', '19:15h – 22:30h', '22:30h – 01:00h'],
    saturday: ['19:20h – 22:00h', '22:00h – 01:20h'],
    sunday: ['19:20h – 22:00h', '22:00h – 01:20h'],
  },
};

export const PLANILHADOS_COLOR_MAP: Record<string, { label: string; dotEmoji: string; badgeClass: string; borderClass: string; bgClass: string }> = {
  'Darklight Core': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Forgotten Crypt': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Gloom Pillars': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Jaded Roots': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Monster Graveyard Direita': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Monster Graveyard Esquerda': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Putrefactory': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Radiant Ascendancy': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Radiant Skyhold': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Souls Fire Raid': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Souls Thais': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
  'Sparkling Pools': { label: '', dotEmoji: '', badgeClass: '', borderClass: 'border-slate-200 dark:border-slate-800', bgClass: '' },
};

export const parseStartTime = (slot: string): number => {
  const match = slot.match(/(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
};

export const parseSlotRange = (slot: string): { start: number; end: number } => {
  if (!slot) return { start: 0, end: 0 };
  const match = slot.match(/(\d{1,2}):(\d{2})h?\s*(?:–|-|às|as|\s)\s*(\d{1,2}):(\d{2})h?/i);
  if (!match) return { start: 0, end: 0 };
  let start = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  let end = parseInt(match[3], 10) * 60 + parseInt(match[4], 10);

  // If a slot starts before 06:00 (360) and ends at or before 06:00 (e.g. 00:50h - 03:10h, 03:40h - 06:00h),
  // it is in the late night / dawn at the end of the 24h cycle (Server Save at 06:00).
  // If it starts before 06:00 (e.g. 05:20) but ends after 06:00 (e.g. 08:00), it is an early morning slot at the start of the day.
  const isEarlyMorningSpan = start < 360 && end > 360;

  if (start < 360 && !isEarlyMorningSpan) start += 1440;
  if (end < 360) end += 1440;
  if (end <= start) end += 1440;

  return { start, end };
};

export const parseDayStartTime = (slot: string): number => {
  return parseSlotRange(slot).start;
};

export const formatMinutesToSlot = (startMin: number, endMin: number): string => {
  const formatHourMin = (totalMin: number) => {
    const modMin = (totalMin % 1440 + 1440) % 1440;
    const h = Math.floor(modMin / 60).toString().padStart(2, '0');
    const m = (modMin % 60).toString().padStart(2, '0');
    return `${h}:${m}h`;
  };
  return `${formatHourMin(startMin)} – ${formatHourMin(endMin)}`;
};

export const getPlanilhadoAllTimeSlots = (respawnName: string, day?: HuntDay): string[] => {
  const customSlots =
    (day && PLANILHADOS_SLOTS_BY_DAY[respawnName]?.[day]) ||
    PLANILHADOS_SLOTS_MAP[respawnName] ||
    [];
  if (customSlots.length === 0) return NORMAL_TIME_SLOTS;

  const customRanges = customSlots.map(s => parseSlotRange(s)).sort((a, b) => a.start - b.start);

  const firstStart = customRanges[0]?.start ?? 360;
  const dayStart = Math.min(360, firstStart);
  const dayEnd = dayStart + 1440;

  const resultSlots: string[] = [...customSlots];

  const splitGapInto2h20m = (gStart: number, gEnd: number) => {
    let current = gStart;
    const maxDuration = 140; // 2 hours and 20 minutes

    while (current < gEnd) {
      const remaining = gEnd - current;
      if (remaining <= 20) {
        break;
      }
      if (remaining <= maxDuration) {
        resultSlots.push(formatMinutesToSlot(current, gEnd));
        break;
      } else {
        const next = current + maxDuration;
        resultSlots.push(formatMinutesToSlot(current, next));
        current = next;
      }
    }
  };

  let lastEnd = dayStart;

  for (const range of customRanges) {
    let rangeStart = range.start;
    let rangeEnd = range.end;

    if (rangeStart > lastEnd) {
      splitGapInto2h20m(lastEnd, rangeStart);
    }
    if (rangeEnd > lastEnd) {
      lastEnd = rangeEnd;
    }
  }

  if (lastEnd < dayEnd) {
    splitGapInto2h20m(lastEnd, dayEnd);
  }

  const uniqueSlots = Array.from(new Set(resultSlots));
  return uniqueSlots.sort((a, b) => parseDayStartTime(a) - parseDayStartTime(b));
};

export const PRIORITY_RANKS: PriorityRank[] = [
  'Leader',
  'Challenger',
  'Guardian',
  'Loyal',
  'Member',
  'Beginner',
  'Newcomer',
];

export const RANK_METADATA: Record<
  PriorityRank,
  { label: string; badgeClass: string; color: string; description: string }
> = {
  Leader: {
    label: 'Leader',
    badgeClass: 'bg-black text-white border-slate-900 dark:bg-black dark:text-white dark:border-slate-800 shadow-md',
    color: '#000000',
    description: 'Liderança máxima da guild (Preto)',
  },
  Challenger: {
    label: 'Challenger',
    badgeClass: 'bg-red-600 text-white border-red-700 dark:bg-red-600 dark:text-white dark:border-red-500 shadow-md',
    color: '#DC2626',
    description: 'Rank Challenger (Vermelho)',
  },
  Guardian: {
    label: 'Guardian',
    badgeClass: 'bg-purple-600 text-white border-purple-700 dark:bg-purple-600 dark:text-white dark:border-purple-500 shadow-md',
    color: '#9333EA',
    description: 'Rank Guardian (Roxo)',
  },
  Loyal: {
    label: 'Loyal',
    badgeClass: 'bg-emerald-600 text-white border-emerald-700 dark:bg-emerald-600 dark:text-white dark:border-emerald-500 shadow-md',
    color: '#059669',
    description: 'Rank Loyal (Verde)',
  },
  Member: {
    label: 'Member',
    badgeClass: 'bg-yellow-400 text-slate-950 border-yellow-500 dark:bg-yellow-400 dark:text-slate-950 dark:border-yellow-300 font-bold shadow-md',
    color: '#FACC15',
    description: 'Rank Member (Amarelo)',
  },
  Beginner: {
    label: 'Beginner',
    badgeClass: 'bg-blue-600 text-white border-blue-700 dark:bg-blue-600 dark:text-white dark:border-blue-500 shadow-md',
    color: '#2563EB',
    description: 'Rank Beginner (Azul)',
  },
  Newcomer: {
    label: 'Newcomer',
    badgeClass: 'bg-white text-slate-900 border-slate-300 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-400 shadow-md',
    color: '#FFFFFF',
    description: 'Rank Newcomer (Branco)',
  },
};

export const DEFAULT_GUILDS = [
  { name: 'Missclick', apiUrl: 'https://api.tibiadata.com/v4/guild/Missclick' },
  { name: 'Caxambu', apiUrl: 'https://api.tibiadata.com/v4/guild/Caxambu' },
];

export const SUPER_ADMIN_EMAIL = 'ederinevitavel@gmail.com';

export interface SpecialPlayerRosterItem {
  charName: string;
  playerOwner?: string;
  respawnsSummary: string;
  suggestedRank: PriorityRank;
}

export const CHARACTER_ALIASES: Record<string, string> = {
  'exalted ragha': 'Ragha Healer',
};

export function getCanonicalPlayerName(charName?: string): string {
  if (!charName) return '';
  const clean = charName.trim().toLowerCase();
  return CHARACTER_ALIASES[clean] || charName.trim();
}

export const SPECIAL_SCHEDULE_PLAYERS: SpecialPlayerRosterItem[] = [
  { charName: 'Arkelogon', respawnsSummary: 'Putrefactory (09:00–12:15 Sáb/Dom, 17:50–21:00 Sex)', suggestedRank: 'Guardian' },
  { charName: 'Cirokids', respawnsSummary: 'Jaded Roots (14:30–18:10 Sex/Sáb/Dom, 22:15–00:30 Sex)', suggestedRank: 'Leader' },
  { charName: 'Ekssiano', respawnsSummary: 'Monster Graveyard Esquerda (05:20–08:00 Sex/Sáb/Dom)', suggestedRank: 'Loyal' },
  { charName: 'Exalted Ragha', playerOwner: 'Ragha Healer', respawnsSummary: 'Putrefactory (21:30–01:00 Sex/Sáb/Dom)', suggestedRank: 'Leader' },
  { charName: 'Jackson Knight', respawnsSummary: 'Monster Graveyard Esquerda (09:00–12:00 Sex)', suggestedRank: 'Challenger' },
  { charName: 'Joseh Implacavel', respawnsSummary: 'Jaded Roots (09:20–13:00 Sex/Sáb/Dom)', suggestedRank: 'Leader' },
  { charName: 'Kokiris', respawnsSummary: 'Monster Graveyard Esquerda (08:00–09:00 Sex) e Direita (06:30–08:00 Sex)', suggestedRank: 'Guardian' },
  { charName: 'Lady Blackarrow', respawnsSummary: 'Gloom Pillars (06:15–08:30 Sex)', suggestedRank: 'Guardian' },
  { charName: 'Matshow Megalomaniaco', respawnsSummary: 'Sparkling Pools (06:20–09:00 Sex)', suggestedRank: 'Member' },
  { charName: 'Mestre Nolol', respawnsSummary: 'Darklight Core (18:00–20:00 Sex/Sáb/Dom)', suggestedRank: 'Challenger' },
  { charName: 'Metaleiro Veeloz', respawnsSummary: 'Gloom Pillars (19:15–22:30 Sex, 19:20–22:00 Sáb/Dom)', suggestedRank: 'Leader' },
  { charName: 'Moonryel', respawnsSummary: 'Souls Fire Raid (13:00–14:00 e 23:00–01:30 Sex/Sáb/Dom)', suggestedRank: 'Member' },
  { charName: 'Pari Suave', respawnsSummary: 'Darklight Core (20:00–22:30 Sex)', suggestedRank: 'Challenger' },
  { charName: 'Prezord', respawnsSummary: 'Forgotten Crypt (19:30–22:00 Sex/Sáb/Dom)', suggestedRank: 'Beginner' },
  { charName: 'Ragha Healer', respawnsSummary: 'Gloom Pillars (08:30–12:00 Sex) e Putrefactory (21:30–01:00 Sex/Sáb/Dom [Char: Exalted Ragha])', suggestedRank: 'Leader' },
  { charName: 'Serz', respawnsSummary: 'Jaded Roots (19:30–22:15 Sex)', suggestedRank: 'Challenger' },
  { charName: 'Shoxiez', respawnsSummary: 'Souls Thais (14:00–17:35 Sex/Sáb)', suggestedRank: 'Challenger' },
  { charName: 'Sihid Drakell', respawnsSummary: 'Putrefactory (06:00–09:00 Sex/Sáb/Dom)', suggestedRank: 'Leader' },
  { charName: 'Teko Brand', respawnsSummary: 'Jaded Roots (06:10–09:20 Sex/Sáb/Dom)', suggestedRank: 'Leader' },
  { charName: 'Theresa Fisher', respawnsSummary: 'Souls Thais (19:30–22:00 Sex)', suggestedRank: 'Guardian' },
  { charName: 'Urrk', respawnsSummary: 'Monster Graveyard Esquerda (16:00–18:00 Dom, 19:00–21:30 Sex)', suggestedRank: 'Challenger' },
  { charName: 'Xbloodyx', respawnsSummary: 'Gloom Pillars (22:00–01:20 Sáb/Dom, 22:30–01:00 Sex)', suggestedRank: 'Leader' },
];

export const normalizeRespawnName = (name?: string): string =>
  (name || '')
    .replace(/^[A-Z0-9]+\s*—\s*/i, '')
    .replace(/[()]/g, '')
    .replace(/\bcore\b/gi, '')
    .replace(/\bpolls\b/gi, 'pools')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

export const normalizeSlotString = (slot?: string): string =>
  (slot || '').replace(/[\s–\-—]/g, '').toLowerCase();

export const extractReservationTimeCandidate = (res: {
  timeSlot?: string;
  exactTime?: string;
  notes?: string;
}): string => {
  if (res.exactTime) return res.exactTime;
  const planMatch = res.notes?.match(
    /Horário Planilhado:\s*([^\s(]+(?:\s*[–\-]\s*[^\s(]+)?)/i
  );
  if (planMatch?.[1]) return planMatch[1];
  return res.timeSlot || '';
};

export const doesSlotMatchAgenda = (
  res: { respawnName?: string; timeSlot?: string; exactTime?: string; notes?: string },
  targetRespawn: string,
  targetTime: string
): boolean => {
  const rNorm = normalizeRespawnName(res.respawnName);
  const tNorm = normalizeRespawnName(targetRespawn);
  if (!rNorm || !tNorm) return false;
  if (rNorm !== tNorm && !rNorm.includes(tNorm) && !tNorm.includes(rNorm)) {
    return false;
  }

  const targetNormStr = normalizeSlotString(targetTime);
  if (normalizeSlotString(res.timeSlot) === targetNormStr) return true;
  if (res.exactTime && normalizeSlotString(res.exactTime) === targetNormStr) return true;

  if (res.notes) {
    const notesMatch = res.notes.match(/(\d{1,2}:\d{2})\s*(?:–|-|às|as|\s)\s*(\d{1,2}:\d{2})/i);
    if (notesMatch) {
      const notesSlot = `${notesMatch[1]}h – ${notesMatch[2]}h`;
      if (normalizeSlotString(notesSlot) === targetNormStr) return true;
    }
  }

  const targetRange = parseSlotRange(targetTime);
  const resRange = parseSlotRange(extractReservationTimeCandidate(res));
  if (targetRange.start > 0 && resRange.start > 0) {
    if (targetRange.start === resRange.start && targetRange.end === resRange.end) {
      return true;
    }
    const overlapStart = Math.max(targetRange.start, resRange.start);
    const overlapEnd = Math.min(targetRange.end, resRange.end);
    if (overlapEnd - overlapStart >= 20) {
      return true;
    }
  }

  return false;
};

export const resolveAgendaCanonicalReservation = <
  T extends {
    day: HuntDay;
    slotType?: SlotType;
    respawnName: string;
    timeSlot: string;
    exactTime?: string;
    notes?: string;
  }
>(
  res: T
): T => {
  const rNorm = normalizeRespawnName(res.respawnName);

  const matchedPlanRespawn = PLANILHADOS_RESPAWNS.find(p => normalizeRespawnName(p) === rNorm);
  if (matchedPlanRespawn) {
    const daySlots = getPlanilhadoAllTimeSlots(matchedPlanRespawn, res.day);
    const candidateStr = extractReservationTimeCandidate(res);
    const candidateRange = parseSlotRange(candidateStr);

    const exactMatchedSlot =
      daySlots.find(s => normalizeSlotString(s) === normalizeSlotString(res.timeSlot)) ||
      (res.exactTime && daySlots.find(s => normalizeSlotString(s) === normalizeSlotString(res.exactTime))) ||
      daySlots.find(s => {
        const sr = parseSlotRange(s);
        return sr.start > 0 && sr.start === candidateRange.start && sr.end === candidateRange.end;
      }) ||
      daySlots.find(s => doesSlotMatchAgenda(res, matchedPlanRespawn, s));

    return {
      ...res,
      respawnName: matchedPlanRespawn,
      slotType: 'planilhados' as SlotType,
      timeSlot: exactMatchedSlot || res.timeSlot,
    };
  }

  const matchedNormalRespawn = NORMAL_RESPAWNS.find(p => normalizeRespawnName(p) === rNorm);
  if (matchedNormalRespawn) {
    const candidateRange = parseSlotRange(extractReservationTimeCandidate(res));
    const exactNormalSlot =
      NORMAL_TIME_SLOTS.find(s => normalizeSlotString(s) === normalizeSlotString(res.timeSlot)) ||
      NORMAL_TIME_SLOTS.find(s => {
        const sr = parseSlotRange(s);
        return sr.start > 0 && sr.start === candidateRange.start && sr.end === candidateRange.end;
      });

    return {
      ...res,
      respawnName: matchedNormalRespawn,
      slotType: res.slotType === '3h' ? '3h' : ('normal' as SlotType),
      timeSlot: exactNormalSlot || res.timeSlot,
    };
  }

  return {
    ...res,
    respawnName: (res.respawnName || '').replace(/^[A-Z0-9]+\s*—\s*/i, '').trim(),
  };
};

export const getReservationDedupeKey = (res: {
  day: HuntDay;
  respawnName: string;
  timeSlot: string;
  exactTime?: string;
  notes?: string;
}): string => {
  const normRespawn = normalizeRespawnName(res.respawnName);
  const range = parseSlotRange(res.timeSlot || extractReservationTimeCandidate(res));
  const timeKey =
    range.start > 0 && range.end > 0
      ? `${range.start}-${range.end}`
      : normalizeSlotString(res.timeSlot);
  return `${res.day}|${normRespawn}|${timeKey}`;
};

