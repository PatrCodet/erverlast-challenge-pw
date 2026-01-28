import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { EnrichmentCache, enrichWithCache, getEnrichmentCache } from '../enrichmentCache';

describe('EnrichmentCache', () => {
  let cache: EnrichmentCache;

  beforeEach(() => {
    // Reset localStorage store completely
    const localStorageMock = window.localStorage as unknown as { store: Record<string, string> };
    if (localStorageMock.store) {
      localStorageMock.store = {};
    }
    localStorage.clear();
    vi.clearAllMocks();
    cache = new EnrichmentCache(7);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('get and set', () => {
    it('should return null for non-existent entries', async () => {
      const result = await cache.get('test text', 'note');
      expect(result).toBeNull();
    });

    it('should store and retrieve entries', async () => {
      await cache.set('test text', 'note', 'enriched result');
      const result = await cache.get('test text', 'note');
      expect(result).toBe('enriched result');
    });

    it('should differentiate by mode', async () => {
      await cache.set('test text', 'note', 'note result');
      await cache.set('test text', 'email', 'email result');

      expect(await cache.get('test text', 'note')).toBe('note result');
      expect(await cache.get('test text', 'email')).toBe('email result');
    });

    it('should normalize text for cache key', async () => {
      await cache.set('Test Text', 'note', 'result');
      expect(await cache.get('  test text  ', 'note')).toBe('result');
    });

    it('should update existing entry', async () => {
      await cache.set('test', 'note', 'first result');
      await cache.set('test', 'note', 'second result');

      expect(await cache.get('test', 'note')).toBe('second result');
      expect(cache.getStats().count).toBe(1);
    });
  });

  describe('TTL expiration', () => {
    it('should return null for expired entries', async () => {
      // Create a cache with 0 day TTL
      const shortCache = new EnrichmentCache(0);
      await shortCache.set('test', 'note', 'result');

      // Advance time past expiration
      vi.useFakeTimers();
      vi.advanceTimersByTime(1000); // 1 second later

      expect(await shortCache.get('test', 'note')).toBeNull();
    });

    it('should update TTL', async () => {
      cache.setTTL(14);
      await cache.set('test', 'note', 'result');

      // Should still be valid
      expect(await cache.get('test', 'note')).toBe('result');
    });
  });

  describe('cleanExpired', () => {
    it('should remove expired entries', async () => {
      const shortCache = new EnrichmentCache(0);
      await shortCache.set('test1', 'note', 'result1');
      await shortCache.set('test2', 'note', 'result2');

      vi.useFakeTimers();
      vi.advanceTimersByTime(1000);

      shortCache.cleanExpired();

      expect(shortCache.getStats().count).toBe(0);
    });

    it('should keep non-expired entries', async () => {
      const longCache = new EnrichmentCache(365);
      await longCache.set('test', 'note', 'result');

      vi.useFakeTimers();
      vi.advanceTimersByTime(1000);

      longCache.cleanExpired();

      expect(longCache.getStats().count).toBe(1);
    });
  });

  describe('clear', () => {
    it('should remove all entries', async () => {
      await cache.set('test1', 'note', 'result1');
      await cache.set('test2', 'email', 'result2');

      cache.clear();

      expect(await cache.get('test1', 'note')).toBeNull();
      expect(await cache.get('test2', 'email')).toBeNull();
      expect(cache.getStats().count).toBe(0);
    });

    it('should persist empty cache to localStorage', async () => {
      await cache.set('test', 'note', 'result');
      vi.clearAllMocks();

      cache.clear();

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'vol-enrichment-cache',
        '[]'
      );
    });
  });

  describe('getStats', () => {
    it('should return correct stats for empty cache', () => {
      const stats = cache.getStats();
      expect(stats.count).toBe(0);
      expect(stats.oldestEntry).toBeNull();
      expect(stats.newestEntry).toBeNull();
    });

    it('should return correct stats for populated cache', async () => {
      await cache.set('test1', 'note', 'result1');
      await cache.set('test2', 'note', 'result2');

      const stats = cache.getStats();
      expect(stats.count).toBe(2);
      expect(stats.oldestEntry).toBeInstanceOf(Date);
      expect(stats.newestEntry).toBeInstanceOf(Date);
    });

    it('should correctly identify oldest and newest entries', async () => {
      vi.useFakeTimers();
      const startTime = Date.now();

      await cache.set('first', 'note', 'first result');
      vi.advanceTimersByTime(1000);
      await cache.set('second', 'note', 'second result');
      vi.advanceTimersByTime(1000);
      await cache.set('third', 'note', 'third result');

      const stats = cache.getStats();
      expect(stats.oldestEntry?.getTime()).toBe(startTime);
      expect(stats.newestEntry?.getTime()).toBe(startTime + 2000);
    });
  });

  describe('max entries trimming', () => {
    it('should trim old entries when exceeding max', async () => {
      // Create a fresh cache instance for this test to ensure clean state
      const localStorageMock = window.localStorage as unknown as { store: Record<string, string> };
      if (localStorageMock.store) {
        localStorageMock.store = {};
      }
      localStorage.clear();
      const freshCache = new EnrichmentCache(7);

      // Add 101 entries (MAX_ENTRIES is 100) with unique text to avoid hash collisions
      for (let i = 0; i < 101; i++) {
        await freshCache.set(`unique_text_entry_number_${i}_with_extra_data`, 'note', `result${i}`);
      }

      // The cache should have at most 100 entries
      expect(freshCache.getStats().count).toBeLessThanOrEqual(100);
      // Latest entry should exist
      expect(await freshCache.get('unique_text_entry_number_100_with_extra_data', 'note')).toBe('result100');
    });
  });

  describe('localStorage persistence', () => {
    it('should load entries from localStorage on construction', async () => {
      const existingEntries = [
        {
          hash: 'abc123',
          mode: 'note',
          result: 'cached result',
          createdAt: Date.now(),
          expiresAt: Date.now() + 86400000,
        },
      ];

      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(
        JSON.stringify(existingEntries)
      );

      const newCache = new EnrichmentCache(7);
      expect(newCache.getStats().count).toBe(1);
    });

    it('should handle invalid JSON in localStorage', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue('invalid json');

      const newCache = new EnrichmentCache(7);
      expect(newCache.getStats().count).toBe(0);

      consoleErrorSpy.mockRestore();
    });

    it('should handle localStorage errors when saving', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      (localStorage.setItem as ReturnType<typeof vi.fn>).mockImplementation(() => {
        throw new Error('Storage full');
      });

      // Should not throw
      await cache.set('test', 'note', 'result');

      consoleErrorSpy.mockRestore();
    });
  });
});

describe('getEnrichmentCache', () => {
  beforeEach(() => {
    // Reset localStorage store completely
    const localStorageMock = window.localStorage as unknown as { store: Record<string, string> };
    if (localStorageMock.store) {
      localStorageMock.store = {};
    }
    localStorage.clear();
    vi.clearAllMocks();
    // Clear the singleton by clearing cache
    const cache = getEnrichmentCache();
    cache.clear();
  });

  it('should return singleton instance', () => {
    const cache1 = getEnrichmentCache();
    const cache2 = getEnrichmentCache();
    expect(cache1).toBe(cache2);
  });

  it('should update TTL when provided', () => {
    const cache1 = getEnrichmentCache(7);
    const cache2 = getEnrichmentCache(14);
    expect(cache1).toBe(cache2);
    // TTL should be updated (can't directly test, but no error should occur)
  });
});

describe('enrichWithCache', () => {
  beforeEach(() => {
    // Reset localStorage store completely
    const localStorageMock = window.localStorage as unknown as { store: Record<string, string> };
    if (localStorageMock.store) {
      localStorageMock.store = {};
    }
    localStorage.clear();
    vi.clearAllMocks();
    // Clear the singleton by clearing its cache
    const cache = getEnrichmentCache();
    cache.clear();
  });

  it('should return cached result on cache hit', async () => {
    const enrichFn = vi.fn().mockResolvedValue('fresh result');

    // First call - cache miss
    await enrichWithCache('test-unique', 'note', enrichFn);
    expect(enrichFn).toHaveBeenCalledOnce();

    // Second call - should be cache hit
    const result = await enrichWithCache('test-unique', 'note', enrichFn);
    expect(result.fromCache).toBe(true);
    expect(enrichFn).toHaveBeenCalledOnce(); // Still only called once
  });

  it('should call enrichFn on cache miss', async () => {
    const enrichFn = vi.fn().mockResolvedValue('fresh result');

    const result = await enrichWithCache('new-unique-text', 'email', enrichFn);

    expect(result.fromCache).toBe(false);
    expect(result.result).toBe('fresh result');
    expect(enrichFn).toHaveBeenCalledOnce();
  });

  it('should skip cache when disabled', async () => {
    const enrichFn = vi.fn().mockResolvedValue('fresh result');

    // First call with cache disabled
    await enrichWithCache('test', 'note', enrichFn, false);

    // Second call - still should call enrichFn
    await enrichWithCache('test', 'note', enrichFn, false);

    expect(enrichFn).toHaveBeenCalledTimes(2);
  });

  it('should use provided TTL', async () => {
    const enrichFn = vi.fn().mockResolvedValue('result');

    await enrichWithCache('test-ttl', 'note', enrichFn, true, 30);

    // Should not throw
    expect(enrichFn).toHaveBeenCalled();
  });

  it('should store result in cache after enrichment', async () => {
    const enrichFn = vi.fn().mockResolvedValue('stored result');

    await enrichWithCache('store-test', 'note', enrichFn);

    const cache = getEnrichmentCache();
    const cached = await cache.get('store-test', 'note');

    expect(cached).toBe('stored result');
  });

  it('should differentiate by mode', async () => {
    const noteEnrich = vi.fn().mockResolvedValue('note result');
    const emailEnrich = vi.fn().mockResolvedValue('email result');

    await enrichWithCache('same-text', 'note', noteEnrich);
    await enrichWithCache('same-text', 'email', emailEnrich);

    // Both should be called (different modes)
    expect(noteEnrich).toHaveBeenCalledOnce();
    expect(emailEnrich).toHaveBeenCalledOnce();

    // Now check cache hits
    const noteResult = await enrichWithCache('same-text', 'note', noteEnrich);
    const emailResult = await enrichWithCache('same-text', 'email', emailEnrich);

    expect(noteResult.result).toBe('note result');
    expect(noteResult.fromCache).toBe(true);
    expect(emailResult.result).toBe('email result');
    expect(emailResult.fromCache).toBe(true);
  });

  it('should handle enrichFn errors', async () => {
    const enrichFn = vi.fn().mockRejectedValue(new Error('Enrichment failed'));

    await expect(
      enrichWithCache('error-test', 'note', enrichFn)
    ).rejects.toThrow('Enrichment failed');
  });
});
