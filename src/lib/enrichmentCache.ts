import type { EnrichmentMode, CacheEntry } from '@/types';
import { logError } from './errorHandler';

const CACHE_STORAGE_KEY = 'vol-enrichment-cache';
const MAX_ENTRIES = 100;

/**
 * Generate a SHA-256 hash of a string using Web Crypto API.
 * This provides better collision resistance than simple hash functions.
 */
async function hashString(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function generateCacheKey(text: string, mode: EnrichmentMode): Promise<string> {
  return hashString(`${mode}:${text.trim().toLowerCase()}`);
}

function loadCache(): CacheEntry[] {
  try {
    const stored = localStorage.getItem(CACHE_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    logError('EnrichmentCache', e, { operation: 'loadCache' });
  }
  return [];
}

function saveCache(entries: CacheEntry[]): void {
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(entries));
  } catch (e) {
    logError('EnrichmentCache', e, { operation: 'saveCache', entryCount: entries.length });
  }
}

export class EnrichmentCache {
  private entries: CacheEntry[];
  private ttlDays: number;

  constructor(ttlDays: number = 7) {
    this.entries = loadCache();
    this.ttlDays = ttlDays;
    this.cleanExpired();
  }

  /**
   * Set TTL for cache entries
   */
  setTTL(days: number): void {
    this.ttlDays = days;
  }

  /**
   * Get cached result for text and mode
   */
  async get(text: string, mode: EnrichmentMode): Promise<string | null> {
    const hash = await generateCacheKey(text, mode);
    const entry = this.entries.find(
      (e) => e.hash === hash && e.mode === mode && Date.now() < e.expiresAt
    );

    if (entry) {
      return entry.result;
    }

    return null;
  }

  /**
   * Store result in cache
   */
  async set(text: string, mode: EnrichmentMode, result: string): Promise<void> {
    const hash = await generateCacheKey(text, mode);
    const now = Date.now();
    const expiresAt = now + this.ttlDays * 24 * 60 * 60 * 1000;

    // Remove existing entry if present
    this.entries = this.entries.filter(
      (e) => !(e.hash === hash && e.mode === mode)
    );

    // Add new entry
    const entry: CacheEntry = {
      hash,
      mode,
      result,
      createdAt: now,
      expiresAt,
    };
    this.entries.unshift(entry);

    // Trim to max size
    if (this.entries.length > MAX_ENTRIES) {
      this.entries = this.entries.slice(0, MAX_ENTRIES);
    }

    saveCache(this.entries);
  }

  /**
   * Remove expired entries
   */
  cleanExpired(): void {
    const now = Date.now();
    const originalLength = this.entries.length;
    this.entries = this.entries.filter((e) => now < e.expiresAt);

    if (this.entries.length !== originalLength) {
      saveCache(this.entries);
    }
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.entries = [];
    saveCache([]);
  }

  /**
   * Get cache statistics
   */
  getStats(): { count: number; oldestEntry: Date | null; newestEntry: Date | null } {
    if (this.entries.length === 0) {
      return { count: 0, oldestEntry: null, newestEntry: null };
    }

    const createdAts = this.entries.map((e) => e.createdAt);
    return {
      count: this.entries.length,
      oldestEntry: new Date(Math.min(...createdAts)),
      newestEntry: new Date(Math.max(...createdAts)),
    };
  }
}

// Singleton instance
let cacheInstance: EnrichmentCache | null = null;

export function getEnrichmentCache(ttlDays?: number): EnrichmentCache {
  if (!cacheInstance) {
    cacheInstance = new EnrichmentCache(ttlDays);
  } else if (ttlDays !== undefined) {
    cacheInstance.setTTL(ttlDays);
  }
  return cacheInstance;
}

/**
 * Wrapper function to check cache before enrichment
 */
export async function enrichWithCache(
  text: string,
  mode: EnrichmentMode,
  enrichFn: () => Promise<string>,
  cacheEnabled: boolean = true,
  ttlDays: number = 7
): Promise<{ result: string; fromCache: boolean }> {
  if (!cacheEnabled) {
    return { result: await enrichFn(), fromCache: false };
  }

  const cache = getEnrichmentCache(ttlDays);
  const cached = await cache.get(text, mode);

  if (cached) {
    return { result: cached, fromCache: true };
  }

  const result = await enrichFn();
  await cache.set(text, mode, result);

  return { result, fromCache: false };
}
