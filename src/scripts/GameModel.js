import { androidTV } from './platform';
import { FPS_LIMITS } from './frameRate';
import { countRewards } from './missionRewards';
import { daybreak } from './daybreakStore';
import languageCatalog from '../assets/texts/languages.json';
import { STORAGE_KEYS, STORAGE_PREFIXES } from './identifiers';
import { StorageService } from "./StorageService";
import { CAMPAIGN_LEVELS, DLC_LEVELS, DRAGON_EVOLUTION, F16_SUPPORT, LEVEL_HI_SCORES_SEPARATOR, LEVEL_REQUIRED_SCORE, LEVEL_REQUIRED_SCORE_MULTIPLIER, MENU_UNLOCKS, MOVEMENT_CONTROL_MODES, PLAYER, UPGRADE_MULTIPLIER, WEAPONS } from "./constants";
import { CAMPAIGN_SKILL_BRANCHES, CAMPAIGN_SKILL_MISSIONS, DLC_SKILL_MISSION, DLC_SKILL_TIER } from './campaignSkills';
import { ACHIEVEMENTS, AchievementBook } from './achievements';
import { VoicesProgress } from './VoicesProgress';

const ABILITY_PREFIX = STORAGE_PREFIXES.PLAYER_ABILITY_LEVEL_;
const LEGACY_DEFENSE_LEVEL = ABILITY_PREFIX + 'scale';
const UPGRADABLE_STATS = {
    health: ['player', 'maxHealth', PLAYER.maxHealth],
    reload: ['fireWeapon', 'reload', WEAPONS.FIRE.reload],
    velocity: ['fireWeapon', 'velocity', WEAPONS.FIRE.velocity],
    defense: ['player', 'defense', PLAYER.defense],
};
const CASUALTIES_PREFIX = STORAGE_PREFIXES.CASUALTIES_;
const CASUALTY_TYPES = ['drone', 'jet', 'helicopter', 'rocket', 'missile'];
const clampOpacity = value => {
    return Math.max(0.1, Math.min(1, value));
};
const MAX_PLAYER_LEVEL = Math.floor(Math.log(1 + Number.MAX_SAFE_INTEGER * (LEVEL_REQUIRED_SCORE_MULTIPLIER - 1) / LEVEL_REQUIRED_SCORE)
    / Math.log(LEVEL_REQUIRED_SCORE_MULTIPLIER)) + 1;

export class GameModel {
    static _instance = null;

    constructor() {
        if (GameModel._instance) {
            return GameModel._instance;
        }

        StorageService.batch(() => this._load());
    }

    _load() {
        this._loadProgress();
        for (const { index } of CAMPAIGN_LEVELS) {
            const key = 'task.' + index;
            if (StorageService.get(key) !== undefined) StorageService.remove(key);
        }
        this.voices = new VoicesProgress();
        this._loadWallet();
        this.player = { ...PLAYER };
        this.fireWeapon = { ...WEAPONS.FIRE };
        this.currentUpgradableStats = Object.fromEntries(Object.keys(UPGRADABLE_STATS).map(key => [key, 1]));
        this.casualties = Object.fromEntries(CASUALTY_TYPES.map(type =>
            [type, StorageService.getInteger(CASUALTIES_PREFIX + type, 0)]));
        this._loadSettings();
        this.achievements = new AchievementBook(this);
        if (!StorageService.get('migrated2', '')) {
            for (let i = 1; i < this.currentLevelScene; i++) this.claimMission(i, 1);
            this.applyExperienceProgress();
            StorageService.set('tutorial', this.currentLevelScene > 1);
            StorageService.set('migrated2', true);
        }
        if (!StorageService.get('experienceCurve125')) {
            this.applyExperienceProgress();
            this.achievements.pending.length = 0;
            StorageService.set('experienceCurve125', true);
        }
    }

    missionMask(index) {
        return StorageService.getInteger('rewards.' + index, 0, 0, 7);
    }

    claimMission(index, mask) {
        if (!CAMPAIGN_LEVELS[index - 1] || !(mask & 1)) return 0;
        const previous = this.missionMask(index);
        const added = mask & ~previous & 7;
        if (added) StorageService.batch(() => {
            StorageService.set('rewards.' + index, previous | added);
            this.setMoney(this.money + countRewards(added));
            this.achievements.refresh();
        });
        return added;
    }

    _loadProgress() {
        this.currentLevelScene = StorageService.getInteger(STORAGE_KEYS.CURRENT_LEVEL_SCENE, 1, 1, CAMPAIGN_LEVELS.length + 1);
        this.campaignIntroSeen = StorageService.get(STORAGE_KEYS.CAMPAIGN_INTRO_SEEN, this.currentLevelScene > 1,
            value => value === 'true');
        this.currentLevelPlayer = StorageService.getInteger(STORAGE_KEYS.CURRENT_LEVEL_PLAYER, 1, 1, MAX_PLAYER_LEVEL);
        this.totalScore = StorageService.getInteger(STORAGE_KEYS.TOTAL_SCORE, 0);
        this._campaignExperienceBonus = StorageService.getInteger(STORAGE_KEYS.CAMPAIGN_EXPERIENCE_BONUS, 0, -this.totalScore);
        const savedBranch = StorageService.get(STORAGE_KEYS.CAMPAIGN_SKILL_BRANCH, '');
        this._campaignSkillBranch = Object.hasOwn(CAMPAIGN_SKILL_BRANCHES, savedBranch) ? savedBranch : '';
        this.hiScores = StorageService.get(STORAGE_KEYS.HI_SCORES, '', String);
        this.unlimHiScores = StorageService.getInteger(STORAGE_KEYS.UNLIM_HI_SCORES, 0);
    }

    _loadWallet() {
        // Older saves store just the balance. New wallets keep claims and funds in one write.
        const wallet = StorageService.getJson(STORAGE_KEYS.MONEY, 0);
        const balance = typeof wallet === 'number' ? wallet : wallet?.balance;
        this.money = Number.isSafeInteger(balance) && balance >= 0 ? balance : 0;
        this._hasF16Support = wallet?.f16Support === true;
        const claimed = Array.isArray(wallet?.claimed) ? wallet.claimed : [];
        this.claimedAchievements = new Set(ACHIEVEMENTS.map(entry => entry.id).filter(id => claimed.includes(id)));
        if (this.claimedAchievements.size && !wallet.tieredRewards) {
            const topUp = ACHIEVEMENTS.reduce((sum, entry) =>
                sum + (this.claimedAchievements.has(entry.id) ? entry.reward - 1 : 0), 0);
            this.setMoney(Math.min(Number.MAX_SAFE_INTEGER, this.money + topUp));
        }
    }

    _loadSettings() {
        for (const key of ['shake', 'vibration', 'damageFx']) {
            this[key] = StorageService.get(key, true, value => value !== 'false');
        }
        this.lang = StorageService.get(STORAGE_KEYS.LANG, '', String);
        if (!languageCatalog.languages.some(language => language.id === this.lang)) {
            this.lang = '';
        }
        this.soundEnabled = StorageService.get(STORAGE_KEYS.SOUND_ENABLED, true, value => value !== 'false');
        const limit = StorageService.getInteger(STORAGE_KEYS.FPS_LIMIT, 60);
        this.fpsLimit = FPS_LIMITS.includes(limit) ? limit : 60;
        this.showFPS = StorageService.get(STORAGE_KEYS.SHOW_FPS, false, value => value === 'true');
        this.highGraphics = StorageService.get(STORAGE_KEYS.GRAPHICS_QUALITY, 'high') !== 'standard';
        this.autoFireEnabled = StorageService.get(STORAGE_KEYS.AUTO_FIRE_ENABLED, androidTV, value => value === 'true');
        const movementControl = StorageService.get(STORAGE_KEYS.MOVEMENT_CONTROL, '');
        this.movementControl = MOVEMENT_CONTROL_MODES.includes(movementControl) ? movementControl : MOVEMENT_CONTROL_MODES[0];
        this.joystickOpacity = clampOpacity(StorageService.get(STORAGE_KEYS.JOYSTICK_OPACITY, 0.75, Number));
        this.fireButtonOpacity = clampOpacity(StorageService.get(STORAGE_KEYS.FIRE_BUTTON_OPACITY, 0.65, Number));
    }

    static getInstance() {
        if (!GameModel._instance) {
            GameModel._instance = new GameModel();
        }
        return GameModel._instance;
    }

    initGameData() {
        // Each field already has a default; a zero score does not mean no save exists.
        this.initAbilitiesByLevel();
        this.achievements.refresh({ notify: false, saveCounts: true });
    }
  
    get hasF16Support() {
        return this._hasF16Support;
    }

    get isF16SupportUnlocked() {
        return this.currentLevelScene >= F16_SUPPORT.purchaseMission;
    }

    buyF16Support() {
        if (this.hasF16Support || !this.isF16SupportUnlocked || this.money < F16_SUPPORT.price) {
            return false;
        }
        this._hasF16Support = true;
        this.setMoney(this.money - F16_SUPPORT.price);
        return true;
    }

    initMoney() {
        this.setMoney(0);
    }

    increaseMoney() {
        this.setMoney(this.money + 1);
    }

    decreaseMoney(value) {
        if (!Number.isFinite(value) || value < 0 || value > this.money) {
            return false;
        }

        this.setMoney(this.money - value);
        return true;
    }

    setMoney(value) {
        this.money = Math.min(Number.MAX_SAFE_INTEGER, value);
        StorageService.set(STORAGE_KEYS.MONEY, JSON.stringify({
            balance: this.money, claimed: [...this.claimedAchievements], tieredRewards: true, f16Support: this.hasF16Support,
        }));
    }
  
    addTotalScore(amount, experienceMultiplier = 1) {
        this.setTotalScore(this.totalScore + amount);
        if (experienceMultiplier > 1) {
            this._campaignExperienceBonus = Math.min(Number.MAX_SAFE_INTEGER, this._campaignExperienceBonus + amount * (experienceMultiplier - 1));
            StorageService.set(STORAGE_KEYS.CAMPAIGN_EXPERIENCE_BONUS, this._campaignExperienceBonus);
        }
    }

    get campaignExperience() {
        return Math.min(Number.MAX_SAFE_INTEGER, this.totalScore + this._campaignExperienceBonus);
    }

    unlockDeveloperMissions() {
        StorageService.batch(() => {
            this.currentLevelScene = CAMPAIGN_LEVELS.length + 1;
            StorageService.set(STORAGE_KEYS.CURRENT_LEVEL_SCENE, this.currentLevelScene);
            this.markCampaignIntroSeen();
            this.voices.unlockAllMissions();
            this.achievements.refresh({ notify: false });
        });
    }

    adjustDeveloperLevel(key, delta) {
        if (!Number.isInteger(delta)) return;
        if (key === 'player') {
            const level = Math.max(1, Math.min(MAX_PLAYER_LEVEL, this.currentLevelPlayer + delta));
            if (level === this.currentLevelPlayer) return;
            // Start the selected level with zero XP while preserving the score.
            const bonus = this._getRequiredScoreOnLevel(level - 1) - this.totalScore;
            if (!Number.isSafeInteger(bonus)) return;
            this.currentLevelPlayer = level;
            this._campaignExperienceBonus = bonus;
            StorageService.set(STORAGE_KEYS.CURRENT_LEVEL_PLAYER, level);
            StorageService.set(STORAGE_KEYS.CAMPAIGN_EXPERIENCE_BONUS, bonus);
        } else if (Object.hasOwn(UPGRADABLE_STATS, key)) {
            const level = Math.max(1, Math.min(500, this.currentUpgradableStats[key] + delta));
            StorageService.set(ABILITY_PREFIX + key, level);
            this._abilitiesInitialized = false;
            this.initAbilitiesByLevel();
        }
        this.achievements.refresh({ notify: false });
    }

    applyExperienceProgress() {
        const experience = this.campaignExperience;
        let level = this.currentLevelPlayer;
        let start = this._getRequiredScoreOnLevel(level - 1);
        let required = this._experienceForLevel(level);
        while (level < MAX_PLAYER_LEVEL && experience - start >= required) {
            start += required;
            this.increasePlayerLevel();
            this.increaseMoney();
            level = this.currentLevelPlayer;
            required = this._experienceForLevel(level);
        }
        return { level, earned: Math.max(0, experience - start), required };
    }

    _getRequiredScoreOnLevel(level) {
        let required = 0;
        for (let current = 1; current <= level; current++) {
            required += this._experienceForLevel(current);
        }
        return required;
    }

    _experienceForLevel(level) {
        return Number((LEVEL_REQUIRED_SCORE * Math.pow(LEVEL_REQUIRED_SCORE_MULTIPLIER, level - 1)).toFixed(0));
    }

    get dragonAge() {
        return Math.floor(Math.min(...Object.values(this.currentUpgradableStats)) / DRAGON_EVOLUTION.levelsPerStage);
    }

    get dragonEvolutionMultiplier() {
        return 1 + this.dragonAge * DRAGON_EVOLUTION.bonusPercentPerStage / 100;
    }

    get campaignSkillBranch() {
        return this._campaignSkillBranch;
    }

    get showsDlcCampaignSkills() {
        return this.canFlyVoices(1) && (this.voices.mapRevealed || this.voices.mission > 1);
    }

    get campaignSkillTier() {
        if (this.showsDlcCampaignSkills && this.voices.mission > DLC_SKILL_MISSION) {
            return DLC_SKILL_TIER;
        }
        return CAMPAIGN_SKILL_MISSIONS.filter(mission => this.currentLevelScene > mission).length;
    }

    get canChooseCampaignSkillBranch() {
        return this.campaignSkillTier > 0 && !this.campaignSkillBranch;
    }

    chooseCampaignSkillBranch(branch) {
        if (!this.canChooseCampaignSkillBranch || !Object.hasOwn(CAMPAIGN_SKILL_BRANCHES, branch)) {
            return false;
        }
        this._campaignSkillBranch = branch;
        StorageService.set(STORAGE_KEYS.CAMPAIGN_SKILL_BRANCH, branch);
        this.achievements.refresh();
        return true;
    }

    setTotalScore(value) {
        this.totalScore = Math.min(Number.MAX_SAFE_INTEGER, value);
        StorageService.set(STORAGE_KEYS.TOTAL_SCORE, this.totalScore);
    }

    setHiScores(value) {
        this.hiScores = value;
        StorageService.set(STORAGE_KEYS.HI_SCORES, this.hiScores);
    }

    getLevelHiScore(level) {
        if (!this.hiScores) {
            return 0;
        }

        const scores = this.hiScores.split(LEVEL_HI_SCORES_SEPARATOR).map(Number);
        const score = scores[level - 1];
        return Number.isSafeInteger(score) && score >= 0 ? score : 0;
    }

    setUnlimHiScores(value) {
        this.unlimHiScores = value;
        StorageService.set(STORAGE_KEYS.UNLIM_HI_SCORES, this.unlimHiScores);
    }

    recordSurvivalScore(score) {
        if (Number.isSafeInteger(score) && score > this.unlimHiScores) {
            this.setUnlimHiScores(score);
        }
    }

    claimAchievement(id) {
        if (!this.achievements.unlocked.has(id) || this.claimedAchievements.has(id)) {
            return false;
        }
        const entry = ACHIEVEMENTS.find(achievement => achievement.id === id);
        if (!entry) {
            return false;
        }
        this.claimedAchievements.add(id);
        this.setMoney(this.money + entry.reward);
        return true;
    }

    getMissionBestKills(level) {
        const total = CAMPAIGN_LEVELS[level - 1]?.enemies;
        if (!total) {
            return 0;
        }
        const best = StorageService.getInteger(STORAGE_PREFIXES.MISSION_BEST_KILLS + level, null, 0, total);
        if (best !== null) {
            return best;
        }
        const remaining = StorageService.getInteger(STORAGE_PREFIXES.MISSION_REMAINING + level, total, 0, total);
        return total - remaining;
    }

    recordMissionKills(level, kills) {
        if (kills > this.getMissionBestKills(level)) {
            StorageService.set(STORAGE_PREFIXES.MISSION_BEST_KILLS + level, kills);
        }
    }

    initSceneLevel() {
        StorageService.remove(STORAGE_KEYS.MENU_TOUR);
        this.currentLevelScene = 1;
        StorageService.set(STORAGE_KEYS.CURRENT_LEVEL_SCENE, this.currentLevelScene);
    }

    markCampaignIntroSeen() {
        this.campaignIntroSeen = true;
        StorageService.set(STORAGE_KEYS.CAMPAIGN_INTRO_SEEN, true);
    }
  
    canFlyVoices(mission) {
        return daybreak.status === 'owned' && this.currentLevelScene > CAMPAIGN_LEVELS.length && Number.isInteger(mission)
            && mission >= 1 && mission <= DLC_LEVELS.length && mission <= this.voices.mission;
    }

    finishVoices(mission, score, kills) {
        if (!this.canFlyVoices(mission)) return 0;
        const reward = mission === this.voices.mission ? 1 : 0;
        this.voices.finish(mission, score, kills);
        if (reward) this.setMoney(this.money + reward);
        this.achievements.refresh();
        return reward;
    }

    get menuTour() {
        return StorageService.getInteger(STORAGE_KEYS.MENU_TOUR, 0, 1, this.currentLevelScene - 1);
    }

    finishMenuTour() {
        StorageService.remove(STORAGE_KEYS.MENU_TOUR);
    }

    increaseSceneLevel() {
        if (Object.values(MENU_UNLOCKS).includes(this.currentLevelScene)) {
            StorageService.set(STORAGE_KEYS.MENU_TOUR, this.currentLevelScene);
        }
        this.currentLevelScene++;
        StorageService.set(STORAGE_KEYS.CURRENT_LEVEL_SCENE, this.currentLevelScene);
        this.achievements.refresh();
    }

    increasePlayerLevel() {
        this.currentLevelPlayer++;
        StorageService.set(STORAGE_KEYS.CURRENT_LEVEL_PLAYER, this.currentLevelPlayer);
        this.achievements.refresh();
    }

    initPlayerLevel() {
        this.currentLevelPlayer = 1;
        StorageService.set(STORAGE_KEYS.CURRENT_LEVEL_PLAYER, this.currentLevelPlayer);
    }

    setLang(lang) {
        this.lang = lang;
        StorageService.set(STORAGE_KEYS.LANG, lang);
    }

    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
        StorageService.set(STORAGE_KEYS.SOUND_ENABLED, enabled);
    }

    setFpsLimit(limit) {
        this.fpsLimit = limit;
        StorageService.set(STORAGE_KEYS.FPS_LIMIT, limit);
    }

    setShowFPS(enabled) {
        this.showFPS = enabled;
        StorageService.set(STORAGE_KEYS.SHOW_FPS, enabled);
    }

    setHighGraphics(enabled) {
        this.highGraphics = enabled;
        StorageService.set(STORAGE_KEYS.GRAPHICS_QUALITY, enabled ? 'high' : 'standard');
    }

    setAutoFireEnabled(enabled) {
        this.autoFireEnabled = enabled;
        StorageService.set(STORAGE_KEYS.AUTO_FIRE_ENABLED, enabled);
    }

    setMovementControl(mode) {
        if (MOVEMENT_CONTROL_MODES.includes(mode)) {
            this.movementControl = mode;
            StorageService.set(STORAGE_KEYS.MOVEMENT_CONTROL, mode);
        }
    }

    setJoystickOpacity(value) {
        if (!Number.isFinite(value)) {
            return;
        }
        this.joystickOpacity = clampOpacity(value);
        StorageService.set(STORAGE_KEYS.JOYSTICK_OPACITY, this.joystickOpacity);
    }

    setFireButtonOpacity(value) {
        if (!Number.isFinite(value)) {
            return;
        }
        this.fireButtonOpacity = clampOpacity(value);
        StorageService.set(STORAGE_KEYS.FIRE_BUTTON_OPACITY, this.fireButtonOpacity);
    }

    resetProgress() {
        StorageService.batch(() => {
            this._reset();
            StorageService.resetBackup();
        });
    }

    _reset() {
        StorageService.remove('tutorial');
        StorageService.remove('branchOffer');
        StorageService.remove(LEGACY_DEFENSE_LEVEL);
        for (const { index } of CAMPAIGN_LEVELS) {
            StorageService.remove('rewards.' + index);
        }
        this.initSceneLevel();
        this.campaignIntroSeen = false;
        StorageService.remove(STORAGE_KEYS.CAMPAIGN_INTRO_SEEN);
        this.voices.reset();
        this.initPlayerLevel();
        this._campaignSkillBranch = '';
        this._campaignExperienceBonus = 0;
        StorageService.set(STORAGE_KEYS.CAMPAIGN_SKILL_BRANCH, '');
        StorageService.set(STORAGE_KEYS.CAMPAIGN_EXPERIENCE_BONUS, 0);
        this.claimedAchievements.clear();
        this._hasF16Support = false;
        this.initMoney();
        for (const level of CAMPAIGN_LEVELS) {
            StorageService.remove(STORAGE_PREFIXES.MISSION_REMAINING + level.index);
            StorageService.remove(STORAGE_PREFIXES.MISSION_BEST_KILLS + level.index);
        }
        this.initHiScores();
        this.initCasualties();
        this.initUpgradeLevels();
        this.player = { ...PLAYER };
        this.fireWeapon = { ...WEAPONS.FIRE };
        this._abilitiesInitialized = false;
        this.initAbilitiesByLevel();
        this.achievements.reset();
    }

    initCasualties() {
        Object.keys(this.casualties).forEach(name => {
            this.casualties[name] = 0;
            StorageService.set(`${CASUALTIES_PREFIX}${name}`, 0);
        });
    }

    initHiScores() {
        const stringifiedArr = Array(CAMPAIGN_LEVELS.length).fill(0).join(LEVEL_HI_SCORES_SEPARATOR);
    
        this.setHiScores(stringifiedArr);
        this.setTotalScore(0);
        this.setUnlimHiScores(0);
    };

    initUpgradeLevels() {
        for (const key of Object.keys(this.currentUpgradableStats)) {
            StorageService.set(`${ABILITY_PREFIX}${key}`, 1);
        }
    };

    initAbilitiesByLevel() {
        if (this._abilitiesInitialized) {
            return;
        }
        this._abilitiesInitialized = true;
        for (const [key, [group, property, base]] of Object.entries(UPGRADABLE_STATS)) {
            // Carry over purchased levels from the stat that defense replaces.
            const fallback = key === 'defense' ? StorageService.getInteger(LEGACY_DEFENSE_LEVEL, 1, 1, 500) : 1;
            const level = StorageService.getInteger(ABILITY_PREFIX + key, fallback, 1, 500);
            const value = base * this._abilityMultiplier(key) ** (level - 1);
            const valid = Number.isFinite(value) && value > 0;
            this.currentUpgradableStats[key] = valid ? level : 1;
            this[group][property] = valid ? value : base;
        }
        this.fireWeapon.maxSpeed = this.fireWeapon.velocity;
    }

    getAbilityValue(key) {
        if (!Object.hasOwn(UPGRADABLE_STATS, key)) {
            throw new Error('Unknown ability: ' + key);
        }
        const [group, property] = UPGRADABLE_STATS[key];
        return this[group][property];
    }

    getUpgradedAbilityValue(key) {
        return this.getAbilityValue(key) * this._abilityMultiplier(key);
    }

    _abilityMultiplier(key) {
        const decreases = ['reload', 'defense'].includes(key);
        return 1 + (decreases ? -UPGRADE_MULTIPLIER : UPGRADE_MULTIPLIER);
    }

    upgradeCost(key) {
        return 1 + Math.floor(this.currentUpgradableStats[key] / 10);
    }

    purchaseUpgrade(key) {
        if (!Object.hasOwn(UPGRADABLE_STATS, key) || this.currentUpgradableStats[key] >= 500) return false;
        return StorageService.batch(() => {
            if (!this.decreaseMoney(this.upgradeCost(key))) return false;
            this._upgradePlayerAbility(key);
            return true;
        });
    }

    _upgradePlayerAbility(key) {
        const value = this.getUpgradedAbilityValue(key);
        const [group, property] = UPGRADABLE_STATS[key];
        this[group][property] = value;
        if (key === 'velocity') {
            this.fireWeapon.maxSpeed = value;
        }

        this.currentUpgradableStats[key] += 1;
        StorageService.set(`${ABILITY_PREFIX}${key}`, this.currentUpgradableStats[key]);
        this.achievements.refresh();
    }

    increaseCasualties(name) {
        if (!Object.hasOwn(this.casualties, name)) {
            return;
        }
        this.casualties[name] += 1;

        StorageService.set(`${CASUALTIES_PREFIX}${name}`, this.casualties[name]);
    }
}
