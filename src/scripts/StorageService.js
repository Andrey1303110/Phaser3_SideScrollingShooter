export class StorageService {
    static getInteger(key, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
        const value = this.get(key, fallback, raw => raw.trim() ? Number(raw) : NaN);
        return Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback;
    }

    static get(key, def, parser) {
        let value;
        try {
            value = localStorage.getItem(key);
        } catch {
            return def;
        }
        if (value === null) {
            return def;
        }
        const parsed = parser ? parser(value) : value;
        return typeof parsed === 'number' && !Number.isFinite(parsed) ? def : parsed;
    }
  
    static remove(key) {
        try {
            localStorage.removeItem(key);
        } catch {
            // Storage may be disabled.
        }
    }

    static set(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {
            // Keep the game playable when browser storage is unavailable or full.
        }
    }
}
