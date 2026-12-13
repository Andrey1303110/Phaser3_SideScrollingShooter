import { STORAGE_KEYS, STORAGE_PREFIXES } from './identifiers';

const SLOT = 'imd.save';
const legacyNames = new Set([...Object.values(STORAGE_KEYS), 'campaign.lastMap']);
const prefixes = [...Object.values(STORAGE_PREFIXES), 'voices.'];

// One snapshot per logical action. Keep old keys untouched for recovery.
export class StorageService {
    static depth = 0;
    static dirty = false;

    static load() {
        if (this.data) return;
        const data = Object.create(null);
        try {
            const raw = localStorage.getItem(SLOT);
            if (raw !== null) {
                const save = JSON.parse(raw);
                if (save?.saveVersion !== 2 || !save.data || typeof save.data !== 'object'
                    || Array.isArray(save.data)) throw Error('Unsupported save');
                this.data = Object.assign(data, save.data);
                return;
            }
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (legacyNames.has(key) || prefixes.some(prefix => key.startsWith(prefix))) {
                    data[key] = localStorage.getItem(key);
                }
            }
        } catch {
            // Never overwrite a save we could not read.
            this.readFailed = true;
        }
        this.data = data;
        this.dirty = true;
    }

    static batch(action) {
        this.load();
        this.depth++;
        try {
            return action();
        } finally {
            if (!--this.depth) this.flush();
        }
    }

    static flush() {
        if (this.depth || !this.dirty) return;
        try {
            if (this.readFailed) {
                if (localStorage.getItem(SLOT) !== null) return;
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (legacyNames.has(key) || prefixes.some(prefix => key.startsWith(prefix))) return;
                }
            }
            localStorage.setItem(SLOT, JSON.stringify({ saveVersion: 2, data: this.data }));
            this.dirty = false;
            this.readFailed = false;
        } catch {
            // The in-memory copy stays authoritative for this session.
        }
    }

    static getInteger(key, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
        const value = this.get(key, fallback, raw => raw.trim() ? Number(raw) : NaN);
        return Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback;
    }

    static get(key, def, parser) {
        this.load();
        const raw = this.data[key];
        if (typeof raw !== 'string') return def;
        const value = parser ? parser(raw) : raw;
        return typeof value === 'number' && !Number.isFinite(value) ? def : value;
    }

    static remove(key) {
        this.load();
        delete this.data[key];
        this.dirty = true;
        this.flush();
    }

    static set(key, value) {
        this.load();
        this.data[key] = String(value);
        this.dirty = true;
        this.flush();
    }
}
