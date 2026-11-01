const memoryCache = new Map();
const DEFAULT_TTL = 1000 * 60 * 5; // 5 minutes default

export const CacheManager = {
    // Save data to cache with an expiration time
    set(key, data, ttlMs = DEFAULT_TTL) {
        const expiry = Date.now() + ttlMs;
        memoryCache.set(key, { data, expiry });
        
        // Optional: Persist to localStorage so it survives page reloads
        try {
            localStorage.setItem(`orit_cache_${key}`, JSON.stringify({ data, expiry }));
        } catch (e) {
            console.warn('Cache save failed (storage full?)', e);
        }
    },

    // Get data from cache (checks memory first, then localStorage)
    get(key) {
        const now = Date.now();

        // 1. Check Memory (Fastest)
        if (memoryCache.has(key)) {
            const { data, expiry } = memoryCache.get(key);
            if (now < expiry) return data; // Still valid
            memoryCache.delete(key); // Expired
        }

        // 2. Check localStorage (Survives reloads)
        try {
            const raw = localStorage.getItem(`orit_cache_${key}`);
            if (raw) {
                const { data, expiry } = JSON.parse(raw);
                if (now < expiry) {
                    memoryCache.set(key, { data, expiry }); // Put back in memory
                    return data;
                }
                localStorage.removeItem(`orit_cache_${key}`); // Expired
            }
        } catch (e) {}

        return null; // Cache miss
    },

    // Clear a specific cache (e.g., when you save a change)
    invalidate(key) {
        memoryCache.delete(key);
        localStorage.removeItem(`orit_cache_${key}`);
    },

    // Clear everything (e.g., on logout)
    clear() {
        memoryCache.clear();
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith('orit_cache_')) localStorage.removeItem(k);
        });
    }
};