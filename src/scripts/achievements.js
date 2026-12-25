import { CAMPAIGN_LEVELS, DLC_LEVELS } from './constants';
import { BRANCH, CAMPAIGN_SKILL_MISSIONS } from './campaignSkills';
import { STORAGE_KEYS, TEXTURE_KEYS } from './identifiers';
import { StorageService } from './StorageService';

const series = (group, metric, goals, rewards, frames) => goals.map((goal, index) => ({
    id: `${metric}_${goal}`, group, metric, goal, reward: rewards[index],
    frame: Array.isArray(frames) ? frames[index] : frames + index,
}));
const interceptions = [20, 50, 100, 200, 350, 500];
const interceptionFrames = first => [first, first + 1, first + 2, first + 2, first + 3, first + 3];
const finale = CAMPAIGN_LEVELS.length;
const branchChoices = [
    { branch: BRANCH.FIRE, reward: 3, frame: 9 },
    { branch: BRANCH.SURVIVAL, reward: 6, frame: 12 },
].map(entry => ({ ...entry, id: `chooseBranch_${entry.branch}`, group: 'workshop', metric: 'chooseBranch', goal: 1 }));

export const ACHIEVEMENTS = [
    ...series('flight', 'level', [20, 50, 75, 100], [2, 5, 7, 11], [0, 1, 1, 2]),
    ...series('flight', 'lastBreath', [1], [4], 3),
    ...series('flight', 'ram', [1, 10, 50, 100, 250, 500], [1, 2, 4, 6, 8, 12], [3, 3, 3, 3, 3, 3]),
    ...series('campaign', 'mission', [4, 8, 12, 14, finale], [1, 3, 6, 9, 13], 15).map(entry => ({
        ...entry, frame: 15, location: entry.goal === finale ? null : entry.goal,
    })),
    ...series('campaign', 'fullMedals', [8, 12], [5, 8], [15, 15]),
    ...series('dlc', 'voicesMission', [4, 8, 12, DLC_LEVELS.length], [1, 3, 6, 12], 15)
        .map(entry => ({ ...entry, frame: 15 })),
    ...series('endless', 'aircraft', interceptions, [1, 2, 4, 5, 7, 10], interceptionFrames(4)),
    ...branchChoices,
    ...series('workshop', 'branch', [CAMPAIGN_SKILL_MISSIONS.length], [4], 8),
    ...series('workshop', 'oneSkill', [10, 20, 30, 40], [1, 3, 5, 7], [9, 10, 10, 11]),
    ...series('workshop', 'allSkills', [10, 20, 30, 40], [3, 5, 7, 11], [12, 13, 13, 14]),
    ...series('intercepts', TEXTURE_KEYS.ROCKET, interceptions, [1, 2, 3, 4, 6, 8], interceptionFrames(16)),
    ...series('intercepts', TEXTURE_KEYS.MISSILE, interceptions, [1, 2, 4, 5, 7, 9], interceptionFrames(20)),
    ...series('intercepts', TEXTURE_KEYS.MISSILE_2, interceptions, [2, 3, 5, 6, 8, 10], interceptionFrames(24)),
    ...series('airDefense', 'airDefense', [10, 25, 50, 100, 200, 350], [2, 3, 5, 7, 10, 15], interceptionFrames(24)),
];

const count = value => {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
};

export class AchievementBook {
    constructor(model) {
        this.model = model;
        this.pending = [];
        const saved = StorageService.getJson(STORAGE_KEYS.ACHIEVEMENTS);
        this.unlocked = new Set(ACHIEVEMENTS.filter(a => Array.isArray(saved?.unlocked)
            && saved.unlocked.includes(a.id)).map(a => a.id));
        this.counts = {
            ram: count(saved?.ram),
            aircraft: count(saved?.aircraft),
            lastBreath: count(saved?.lastBreath),
            // Older saves combined both jet missile types but tracked helicopter rockets separately.
            rocket: count(saved?.rocket ?? model.casualties.rocket),
            missile: count(saved?.missile),
            missile_2: count(saved?.missile_2),
            airDefense: count(saved?.airDefense),
        };
    }

    visible(group) {
        return group !== 'dlc' || (this.model.canFlyVoices(1) && (this.model.voices.mapRevealed || this.model.voices.mission > 1));
    }

    visibleEntry(entry) {
        return this.visible(entry.group) && (!entry.branch || !this.model.campaignSkillBranch || entry.branch === this.model.campaignSkillBranch);
    }

    recordRam() {
        this.counts.ram++;
        this.refresh({ saveCounts: true });
    }

    hasUnclaimed(group) {
        return ACHIEVEMENTS.some(entry => (!group || group === entry.group)
            && this.visibleEntry(entry) && this.unlocked.has(entry.id) && !this.model.claimedAchievements.has(entry.id));
    }

    progress({ id, metric, goal, branch }) {
        if (this.unlocked.has(id)) {
            return 1;
        }
        const model = this.model;
        let value;
        switch (metric) {
            case 'level': value = model.currentLevelPlayer; break;
            case 'mission': value = model.currentLevelScene - 1; break;
            case 'fullMedals':
                value = CAMPAIGN_LEVELS.filter(({ index }) => model.missionMask(index) === 7).length;
                break;
            case 'voicesMission': value = model.voices.mission - 1; break;
            case 'branch': value = model.campaignSkillBranch ? model.campaignSkillTier : 0; break;
            case 'chooseBranch': value = Number(model.campaignSkillBranch === branch); break;
            case 'oneSkill': value = Math.max(...Object.values(model.currentUpgradableStats)); break;
            case 'allSkills': {
                const levels = Object.values(model.currentUpgradableStats);
                value = levels.reduce((sum, level) => sum + Math.min(level, goal), 0) / levels.length;
                break;
            }
            default: value = this.counts[metric];
        }
        return Math.max(0, Math.min(1, value / goal));
    }

    refresh({ notify = true, saveCounts = false } = {}) {
        let changed = false;
        for (const entry of ACHIEVEMENTS) {
            if (this.unlocked.has(entry.id) || this.progress(entry) < 1) {
                continue;
            }
            this.unlocked.add(entry.id);
            if (notify) {
                this.pending.push(entry);
            }
            changed = true;
        }
        if (changed || saveCounts) {
            this.save();
        }
    }

    recordHit(texture, isAircraft, isEndless) {
        if (isAircraft && !isEndless) {
            return;
        }
        const metric = isAircraft ? 'aircraft' : texture;
        if (!Object.hasOwn(this.counts, metric)) {
            return;
        }
        this.counts[metric]++;
        this.refresh({ saveCounts: true });
    }

    recordVictory(health, maximum) {
        if (this.counts.lastBreath || health <= 0 || health >= maximum * 0.05) {
            return;
        }
        this.counts.lastBreath = 1;
        this.refresh({ saveCounts: true });
    }

    reset() {
        this.unlocked.clear();
        this.pending.length = 0;
        for (const metric of Object.keys(this.counts)) {
            this.counts[metric] = 0;
        }
        this.save();
    }

    save() {
        StorageService.set(STORAGE_KEYS.ACHIEVEMENTS,
            JSON.stringify({ ...this.counts, unlocked: [...this.unlocked] }));
    }
}
