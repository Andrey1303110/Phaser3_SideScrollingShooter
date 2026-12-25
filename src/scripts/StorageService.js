import { STORAGE_KEYS, STORAGE_PREFIXES } from './identifiers';

const SLOT = 'imd.save';
const BACKUP = SLOT + '.backup';
function parseJson(raw) {
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function snapshotData(snapshot) {
    const data = snapshot?.data;
    if (snapshot?.saveVersion !== 2 || !data || typeof data !== 'object' || Array.isArray(data)) return null;
    return data;
}

const JSON_FIELDS = new Set([STORAGE_KEYS.MONEY, STORAGE_KEYS.ACHIEVEMENTS]);

function validField(key, value) {
    if (typeof value !== 'string') return false;
    if (JSON_FIELDS.has(key)) return parseJson(value) !== null;
    return true;
}

function validData(data) {
    return data !== null && Object.entries(data).every(([key, value]) => validField(key, value));
}

const legacyNames = new Set([...Object.values(STORAGE_KEYS), 'campaign.lastMap']);
const prefixes = [...Object.values(STORAGE_PREFIXES), 'voices.'];

// One snapshot per logical action. Keep old keys untouched for recovery.
export class StorageService {
    static depth = 0;
    static dirty = false;

    static load() {
        if (this.data) return;
        this.data = Object.create(null);
        try {
            this.lastSnapshot = localStorage.getItem(SLOT);
            if (this.lastSnapshot !== null) {
                this.loadSnapshot();
            } else {
                this.loadLegacy();
            }
        } catch {
            this.readFailed = true;
            this.dirty = true;
        }
    }

    static loadLegacy() {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (legacyNames.has(key) || prefixes.some(prefix => key.startsWith(prefix))) {
                this.data[key] = localStorage.getItem(key);
            }
        }
        this.dirty = true;
    }

    static loadSnapshot() {
        const snapshot = parseJson(this.lastSnapshot);
        if (snapshot?.saveVersion > 2) {
            this.unsupportedSave = true;
            this.readFailed = true;
            this.dirty = true;
            return;
        }

        const primary = snapshotData(snapshot);
        if (validData(primary)) {
            Object.assign(this.data, primary);
            return;
        }

        const backup = snapshotData(parseJson(localStorage.getItem(BACKUP)));
        if (validData(backup)) {
            Object.assign(this.data, backup);
            this.recoveryMessage = 'BackupRestored';
        } else {
            for (const source of [backup, primary]) {
                for (const [key, value] of Object.entries(source ?? {})) {
                    if (validField(key, value)) this.data[key] = value;
                }
            }
            if (Object.keys(this.data).length) {
                this.recoveryMessage = 'PartialRecovery';
            } else {
                this.readFailed = true;
                this.needsRecovery = true;
            }
        }
        this.dirty = true;
    }

    static startNewSave() {
        this.needsRecovery = false;
        this.readFailed = false;
        this.replaceBackup = true;
    }

    static resetBackup() {
        this.replaceBackup = true;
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
        if (this.readFailed || this.needsRecovery) return false;
        try {
            const snapshot = JSON.stringify({ saveVersion: 2, data: this.data });
            const previous = localStorage.getItem(SLOT);
            if (previous !== this.lastSnapshot && previous !== snapshot) {
                this.readFailed = true;
                return false;
            }
            if (!this.replaceBackup) {
                const previousData = snapshotData(parseJson(previous));
                if (previous !== snapshot && validData(previousData)) {
                    localStorage.setItem(BACKUP, previous);
                } else if (!localStorage.getItem(BACKUP)) {
                    localStorage.setItem(BACKUP, snapshot);
                }
            }
            localStorage.setItem(SLOT, snapshot);
            this.lastSnapshot = snapshot;
            if (this.replaceBackup) localStorage.setItem(BACKUP, snapshot);
            this.dirty = false;
            this.replaceBackup = false;
            return true;
        } catch {
            return false;
        }
    }

    static getJson(key, fallback = null) {
        return parseJson(this.get(key, null)) ?? fallback;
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
