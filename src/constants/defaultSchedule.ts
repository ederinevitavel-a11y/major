import { HuntDay, SlotType, PriorityRank } from '../types';

export interface FixedScheduleItem {
  id: string;
  day: HuntDay;
  slotType: SlotType;
  respawnName: string;
  timeSlot: string;
  charName: string;
  userRank: PriorityRank;
  userUid: string;
  notes?: string;
  exactTime?: string;
  isOccupied: boolean;
  reservedAt: string;
}

const EVENT_DAYS: HuntDay[] = ['wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

interface FixedScheduleTemplate {
  slug: string;
  respawnName: string;
  timeSlot: string;
  exactTime: string;
  charName: string;
  userRank: PriorityRank;
  userUid: string;
  days?: HuntDay[];
}

const FIXED_SCHEDULE_TEMPLATES: FixedScheduleTemplate[] = [
  // Forgotten Crypt
  {
    slug: 'forgottencrypt-angrybad',
    respawnName: 'Forgotten Crypt',
    timeSlot: '04:00h – 07:30h',
    exactTime: '04:00 – 07:30',
    charName: 'Angry Bad',
    userRank: 'Member',
    userUid: 'fixed-angrybad',
  },
  {
    slug: 'forgottencrypt-eder',
    respawnName: 'Forgotten Crypt',
    timeSlot: '21:00h – 23:30h',
    exactTime: '21:00 – 23:30',
    charName: 'Eder',
    userRank: 'Challenger',
    userUid: 'fixed-eder',
  },

  // Jaded Roots
  {
    slug: 'jadedroots-tekobrand',
    respawnName: 'Jaded Roots',
    timeSlot: '06:10h – 09:20h',
    exactTime: '06:10 – 09:20',
    charName: 'Teko Brand',
    userRank: 'Leader',
    userUid: 'fixed-teko',
  },
  {
    slug: 'jadedroots-josephimplacavel',
    respawnName: 'Jaded Roots',
    timeSlot: '09:20h – 13:00h',
    exactTime: '09:20 – 13:00',
    charName: 'Joseph Implacavel',
    userRank: 'Leader',
    userUid: 'fixed-joseph',
  },
  {
    slug: 'jadedroots-cirokids',
    respawnName: 'Jaded Roots',
    timeSlot: '14:30h – 18:10h',
    exactTime: '14:30 – 18:10',
    charName: 'Cirokids',
    userRank: 'Leader',
    userUid: 'fixed-cirokids',
  },
  {
    slug: 'jadedroots-serz',
    respawnName: 'Jaded Roots',
    timeSlot: '19:00h – 21:30h',
    exactTime: '19:00 – 21:30',
    charName: 'Serz',
    userRank: 'Challenger',
    userUid: 'fixed-serz',
  },
  {
    slug: 'jadedroots-raghahealer',
    respawnName: 'Jaded Roots',
    timeSlot: '21:30h – 01:00h',
    exactTime: '21:30 – 01:00',
    charName: 'Ragha Healer',
    userRank: 'Leader',
    userUid: 'fixed-raghahealer',
  },

  // Putrefactory
  {
    slug: 'putrefactory-urrk',
    respawnName: 'Putrefactory',
    timeSlot: '19:00h – 21:30h',
    exactTime: '19:00 – 21:30',
    charName: 'Urrk',
    userRank: 'Challenger',
    userUid: 'fixed-urrk',
  },
  {
    slug: 'putrefactory-cirokids',
    respawnName: 'Putrefactory',
    timeSlot: '21:30h – 23:30h',
    exactTime: '21:30 – 23:30',
    charName: 'Cirokids',
    userRank: 'Leader',
    userUid: 'fixed-cirokids',
  },

  // Gloom Pillars
  {
    slug: 'gloompillars-ladyblackarrow',
    respawnName: 'Gloom Pillars',
    timeSlot: '06:15h – 08:30h',
    exactTime: '06:15 – 08:30',
    charName: 'Lady Blackarrow',
    userRank: 'Guardian',
    userUid: 'fixed-ladyblackarrow',
  },
  {
    slug: 'gloompillars-raghahealer',
    respawnName: 'Gloom Pillars',
    timeSlot: '08:30h – 12:00h',
    exactTime: '08:30 – 12:00',
    charName: 'Ragha Healer',
    userRank: 'Leader',
    userUid: 'fixed-raghahealer',
  },
  {
    slug: 'gloompillars-raghahealer-wknd-1700',
    respawnName: 'Gloom Pillars',
    timeSlot: '17:00h – 19:15h',
    exactTime: '17:00 – 19:15',
    charName: 'Ragha Healer',
    userRank: 'Leader',
    userUid: 'fixed-raghahealer',
    days: ['saturday', 'sunday'],
  },
  {
    slug: 'gloompillars-dhanaroeirax',
    respawnName: 'Gloom Pillars',
    timeSlot: '14:00h – 17:00h',
    exactTime: '14:00 – 17:00',
    charName: 'Dhanaro Eirax',
    userRank: 'Member',
    userUid: 'fixed-dhanaro',
  },
  {
    slug: 'gloompillars-metaleiroveeloz',
    respawnName: 'Gloom Pillars',
    timeSlot: '19:15h – 22:30h',
    exactTime: '19:15 – 22:30',
    charName: 'Metaleiro Veeloz',
    userRank: 'Leader',
    userUid: 'fixed-metaleiro',
  },

  // Monster Graveyard Esquerda
  {
    slug: 'mgesquerda-parisuave',
    respawnName: 'Monster Graveyard Esquerda',
    timeSlot: '19:30h – 22:00h',
    exactTime: '19:30 – 22:00',
    charName: 'Pari Suave',
    userRank: 'Challenger',
    userUid: 'fixed-parisuave',
  },
  {
    slug: 'mgesquerda-dizqeoterror',
    respawnName: 'Monster Graveyard Esquerda',
    timeSlot: '22:00h – 00:30h',
    exactTime: '22:00 – 00:30',
    charName: 'Dizqeo Terror',
    userRank: 'Member',
    userUid: 'fixed-dizqeo',
  },

  // Sparkling Pools
  {
    slug: 'sparklingpools-matshow',
    respawnName: 'Sparkling Pools',
    timeSlot: '06:00h – 10:00h',
    exactTime: '06:00 – 10:00',
    charName: 'Matshow Megalomaniaco',
    userRank: 'Member',
    userUid: 'fixed-matshow',
  },

  // Red Gullet
  {
    slug: 'redgullet-sihiddrakell',
    respawnName: 'Red Gullet',
    timeSlot: '05:00h – 08:00h',
    exactTime: '05:00 – 08:00',
    charName: 'Sihid Drakell',
    userRank: 'Leader',
    userUid: 'fixed-sihid',
  },

  // Soul Fear
  {
    slug: 'soulfear-arkelogon',
    respawnName: 'Soul Fear',
    timeSlot: '17:50h – 21:00h',
    exactTime: '17:50 – 21:00',
    charName: 'Arkelogon',
    userRank: 'Guardian',
    userUid: 'fixed-arkelogon',
    days: ['wednesday', 'thursday', 'friday'],
  },
  {
    slug: 'soulfear-arkelogon-wknd',
    respawnName: 'Soul Fear',
    timeSlot: '09:00h – 12:15h',
    exactTime: '09:00 – 12:15',
    charName: 'Arkelogon',
    userRank: 'Guardian',
    userUid: 'fixed-arkelogon',
    days: ['saturday', 'sunday'],
  },

  // Souls Thais
  {
    slug: 'soulsthais-minojo',
    respawnName: 'Souls Thais',
    timeSlot: '20:00h – 22:30h',
    exactTime: '20:00 – 22:30',
    charName: 'Min ojo',
    userRank: 'Member',
    userUid: 'fixed-minojo',
  },
];

const INITIAL_RESERVED_AT = new Date().toISOString();

export const DEFAULT_FIXED_SCHEDULE: FixedScheduleItem[] = EVENT_DAYS.flatMap(day =>
  FIXED_SCHEDULE_TEMPLATES.filter(tpl => !tpl.days || tpl.days.includes(day)).map(tpl => ({
    id: `fixed-dxp26-${tpl.slug}-${day}`,
    day,
    slotType: 'planilhados' as SlotType,
    respawnName: tpl.respawnName,
    timeSlot: tpl.timeSlot,
    charName: tpl.charName,
    userRank: tpl.userRank,
    userUid: tpl.userUid,
    notes: `Horário Planilhado: ${tpl.exactTime}`,
    exactTime: tpl.exactTime,
    isOccupied: true,
    reservedAt: INITIAL_RESERVED_AT,
  }))
);
