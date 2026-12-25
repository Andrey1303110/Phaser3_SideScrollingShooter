import { StorageService } from './StorageService';
import { DLC_LEVELS } from './constants';

const STORY_VERSION = 'daybreak';
const MISSION = 'voices.mission';
const MAP_REVEALED = 'voices.mapRevealed';
const PREVIEW_SEEN = 'voices.previewSeen';
const LAST_MAP = 'campaign.lastMap';
const EPILOGUE = 'voices.story';
const FINALE = 'voices.finale';

const missionSuffix = mission => {
    const level = DLC_LEVELS[mission - 1];
    if (level?.assault) return '.assault';
    if (level?.escort) return '.escort';
    if (level?.airDefenseRun) return '.airDefense';
    return '';
};
const briefingKey = (mission, suffix = missionSuffix(mission)) => `voices.briefing.${mission}${suffix}`;
const recordKey = (mission, field, suffix = missionSuffix(mission)) => `voices.best.${mission}.${field}${suffix}`;

export class VoicesProgress {
    constructor() {
        this.mission = StorageService.getInteger(MISSION, 1, 1, DLC_LEVELS.length + 1);
    }

    get complete() {
        return this.mission > DLC_LEVELS.length;
    }

    get selectedMission() {
        return Math.min(this.mission, DLC_LEVELS.length);
    }

    get mapRevealed() {
        return Boolean(StorageService.get(MAP_REVEALED, ''));
    }

    get previewSeen() {
        return StorageService.get(PREVIEW_SEEN, '') === '1';
    }

    markPreviewSeen() {
        StorageService.set(PREVIEW_SEEN, '1');
    }

    get lastMapIsVoices() {
        return StorageService.get(LAST_MAP, '') === 'voices';
    }

    selectMap(voices) {
        StorageService.set(LAST_MAP, voices ? 'voices' : 'ukraine');
        if (voices) {
            StorageService.set(MAP_REVEALED, '1');
        }
    }

    get epilogueSeen() {
        return StorageService.get(EPILOGUE, '') === STORY_VERSION;
    }

    get finaleSeen() {
        return StorageService.get(FINALE, '') === STORY_VERSION;
    }

    briefingSeen(mission) {
        return StorageService.get(briefingKey(mission), '') === STORY_VERSION;
    }

    markEpilogueSeen() {
        StorageService.set(EPILOGUE, STORY_VERSION);
    }

    markFinaleSeen() {
        StorageService.set(FINALE, STORY_VERSION);
    }

    markBriefingSeen(mission) {
        StorageService.set(briefingKey(mission), STORY_VERSION);
    }

    bestScore(mission) {
        const value = StorageService.get(recordKey(mission, 'score'), 0, Number);
        return Math.max(0, value);
    }

    bestKills(mission, total) {
        return StorageService.getInteger(recordKey(mission, 'kills'), 0, 0, total);
    }

    unlockAllMissions() {
        this.mission = Math.max(this.mission, DLC_LEVELS.length);
        StorageService.set(MISSION, this.mission);
        this.markEpilogueSeen();
        this.selectMap(true);
    }

    recordKills(mission, kills) {
        if (kills > this.bestKills(mission)) StorageService.set(recordKey(mission, 'kills'), kills);
    }

    finish(mission, score, kills) {
        StorageService.set(recordKey(mission, 'score'), Math.max(score, this.bestScore(mission)));
        this.recordKills(mission, kills);
        if (mission === this.mission) {
            this.mission++;
            StorageService.set(MISSION, this.mission);
        }
    }

    reset() {
        this.mission = 1;
        for (const key of [MISSION, MAP_REVEALED, PREVIEW_SEEN, LAST_MAP, EPILOGUE, FINALE]) {
            StorageService.remove(key);
        }
        for (let mission = 1; mission <= DLC_LEVELS.length; mission++) {
            const suffix = missionSuffix(mission);
            for (const variant of suffix ? ['', suffix] : ['']) {
                StorageService.remove(briefingKey(mission, variant));
                StorageService.remove(recordKey(mission, 'score', variant));
                StorageService.remove(recordKey(mission, 'kills', variant));
            }
        }
    }
}
