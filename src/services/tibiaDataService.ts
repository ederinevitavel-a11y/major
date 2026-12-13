import { PriorityRank, TibiaGuildMember, TibiaGuildResponse } from '../types';
import { DEFAULT_GUILDS } from '../constants/guildData';

const CACHE_KEY_PREFIX = 'major_guild_cache_';
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes cache
const CHAR_CACHE_TTL_MS = 1000 * 60 * 5; // 5 minutes cache
const FETCH_TIMEOUT_MS = 6000;
const CHAR_CIRCUIT_COOLDOWN_MS = 1000 * 60 * 3; // 3 minutes cooldown if /v4/character is returning 502/network failures

interface CacheEntry {
  timestamp: number;
  data: TibiaGuildMember[];
  guildName: string;
}

const characterCache = new Map<string, { timestamp: number; data: TibiaCharacterInfo | null }>();
let consecutiveCharacterFailures = 0;
let characterCircuitCooldownUntil = 0;
let loggedCharacterCooldownWarning = false;

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGuildMembers(guildName: string): Promise<TibiaGuildMember[]> {
  const cleanName = guildName.trim();
  const cacheKey = `${CACHE_KEY_PREFIX}${cleanName.toLowerCase()}`;
  
  // Check localStorage cache
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const entry: CacheEntry = JSON.parse(cached);
      if (Date.now() - entry.timestamp < CACHE_TTL_MS && entry.data.length > 0) {
        return entry.data;
      }
    }
  } catch (err) {
    console.warn('Failed to read guild cache:', err);
  }

  // Fetch from TibiaData API v4
  const apiUrl = `https://api.tibiadata.com/v4/guild/${encodeURIComponent(cleanName)}`;
  try {
    const response = await fetchWithTimeout(apiUrl, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`TibiaData API HTTP ${response.status}`);
    }

    const json: TibiaGuildResponse = await response.json();
    if (!json.guild || !Array.isArray(json.guild.members)) {
      throw new Error('Formato inválido retornado pela API da guilda');
    }

    const members = json.guild.members;

    // Save to cache
    try {
      localStorage.setItem(cacheKey, JSON.stringify({
        timestamp: Date.now(),
        data: members,
        guildName: cleanName,
      }));
    } catch {
      // Ignore storage full errors
    }

    return members;
  } catch (error) {
    console.warn(`Aviso ao consultar API da guilda ${cleanName}:`, error);

    // Fallback: Check expired cache if available
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const entry: CacheEntry = JSON.parse(cached);
        if (entry.data && entry.data.length > 0) {
          console.info(`Usando cache anterior para ${cleanName}`);
          return entry.data;
        }
      }
    } catch {
      // ignore
    }

    throw error;
  }
}

export interface CharacterSearchResult {
  found: boolean;
  member?: TibiaGuildMember;
  guildName?: string;
  suggestedRank?: PriorityRank;
}

export async function findCharacterInSupportedGuilds(
  charName: string,
  preferredGuild?: string
): Promise<CharacterSearchResult> {
  const targetChar = charName.trim().toLowerCase();
  const guildsToSearch = preferredGuild
    ? [preferredGuild, ...DEFAULT_GUILDS.map(g => g.name).filter(n => n.toLowerCase() !== preferredGuild.toLowerCase())]
    : DEFAULT_GUILDS.map(g => g.name);

  for (const guildName of guildsToSearch) {
    try {
      const members = await fetchGuildMembers(guildName);
      const match = members.find(m => m.name.toLowerCase() === targetChar);
      if (match) {
        return {
          found: true,
          member: match,
          guildName,
          suggestedRank: mapTibiaRankToPriority(match.rank),
        };
      }
    } catch {
      // Continue to next guild if one fails
    }
  }

  return { found: false };
}

export function mapTibiaRankToPriority(officialRank: string): PriorityRank {
  const lower = (officialRank || '').toLowerCase();
  if (lower.includes('leader') || lower.includes('lider')) {
    return 'Leader';
  }
  if (lower.includes('vice') || lower.includes('challenger') || lower.includes('commander')) {
    return 'Challenger';
  }
  if (lower.includes('guardian') || lower.includes('guard')) {
    return 'Guardian';
  }
  if (lower.includes('loyal') || lower.includes('veteran')) {
    return 'Loyal';
  }
  if (lower.includes('member') || lower.includes('membro')) {
    return 'Member';
  }
  if (lower.includes('beginner') || lower.includes('iniciante') || lower.includes('trial')) {
    return 'Beginner';
  }
  return 'Newcomer';
}

export interface TibiaCharacterInfo {
  name: string;
  level: number;
  experience: number;
  vocation: string;
  world: string;
  rank?: string;
  yesterdayExp?: number;
  xpDate?: string;
}

function parseNumeric(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/\D/g, '');
    const num = Number(cleaned);
    return isNaN(num) ? 0 : num;
  }
  return 0;
}

export function getExpFromLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor((50 / 3) * (Math.pow(level, 3) - 6 * Math.pow(level, 2) + 17 * level - 12));
}

export async function fetchCharacter(charName: string): Promise<TibiaCharacterInfo | null> {
  const clean = charName.trim();
  if (!clean) return null;

  const cacheKey = clean.toLowerCase();
  const cached = characterCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CHAR_CACHE_TTL_MS) {
    return cached.data;
  }

  if (Date.now() < characterCircuitCooldownUntil) {
    return null;
  }

  const url = `https://api.tibiadata.com/v4/character/${encodeURIComponent(clean)}`;
  try {
    const res = await fetchWithTimeout(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) {
      if (res.status >= 500) {
        consecutiveCharacterFailures++;
        if (consecutiveCharacterFailures >= 2) {
          characterCircuitCooldownUntil = Date.now() + CHAR_CIRCUIT_COOLDOWN_MS;
          if (!loggedCharacterCooldownWarning) {
            loggedCharacterCooldownWarning = true;
            console.warn(`TibiaData /character temporariamente indisponível (HTTP ${res.status}); pausando novas consultas por 3 minutos.`);
          }
        }
      }
      return null;
    }

    const json = await res.json();
    const char = json.character?.character || json.characters?.character || json.character;
    if (!char) {
      characterCache.set(cacheKey, { timestamp: Date.now(), data: null });
      return null;
    }

    consecutiveCharacterFailures = 0;
    loggedCharacterCooldownWarning = false;

    const lvl = parseNumeric(char.level);
    const rawExp = parseNumeric(char.experience ?? char.exp);
    const experience = rawExp > 0 ? rawExp : getExpFromLevel(lvl);

    const info: TibiaCharacterInfo = {
      name: char.name || clean,
      level: lvl,
      experience: experience,
      vocation: char.vocation || '',
      world: char.world || '',
      rank: char.guild?.rank || '',
    };

    characterCache.set(cacheKey, { timestamp: Date.now(), data: info });
    return info;
  } catch (err) {
    consecutiveCharacterFailures++;
    if (consecutiveCharacterFailures >= 2) {
      characterCircuitCooldownUntil = Date.now() + CHAR_CIRCUIT_COOLDOWN_MS;
      if (!loggedCharacterCooldownWarning) {
        loggedCharacterCooldownWarning = true;
        console.warn('TibiaData /character inacessível no momento (rede/CORS/502); pausando novas consultas por 3 minutos.', err);
      }
    } else {
      console.warn(`Aviso ao buscar personagem ${clean}:`, err);
    }
    return null;
  }
}

