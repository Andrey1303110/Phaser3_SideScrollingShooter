import { TIMING } from './timing';
import { SOUND_KEYS, TEXTURE_KEYS } from './identifiers';
import { FPV_BALANCE, HOMING_BALANCE } from './dlcEnemies';
export const SCENE_NAMES = {
    BOOT: 'Boot',
    DISCLAIMER: 'Disclaimer',
    SET_LANGUAGE: 'SetLanguage',
    PRELOAD: 'Preload',
    MAIN_MENU: 'MainMenu',
    ACHIEVEMENTS: 'Achievements',
    ACHIEVEMENT_NOTICE: 'AchievementNotice',
    INFO: 'Info',
    SETTINGS: 'Settings',
    CAMPAIGN: 'Campaign',
    GAME: 'GameScene',
    CREDITS: 'Credits',
    UPGRADE: 'Upgrade',
    PAUSE: 'Pause',
}

export const EVENTS = {     
    KILLED: 'killed',
    ENEMIES_REMAINING: 'enemies-remaining',
    ALL_ENEMIES_KILLED: 'enemies-killed',
    UPDATE: 'update',
}

// Only .png + .json
export const ATLAS_FILES = [TEXTURE_KEYS.JET, TEXTURE_KEYS.STRATEGIC_JET, TEXTURE_KEYS.HELICOPTER, TEXTURE_KEYS.BOOM, TEXTURE_KEYS.SKILL_FX];

// Standalone textures
export const IMAGE_FILES = [TEXTURE_KEYS.FIRE, TEXTURE_KEYS.FLAG, TEXTURE_KEYS.ROCKET, TEXTURE_KEYS.MISSILE, TEXTURE_KEYS.MISSILE_2, TEXTURE_KEYS.MAP, TEXTURE_KEYS.RUBY, TEXTURE_KEYS.RETURN, TEXTURE_KEYS.PAUSE, TEXTURE_KEYS.DARYNA, TEXTURE_KEYS.MARTA, TEXTURE_KEYS.SKOBEEVA, TEXTURE_KEYS.CHIEF_COMMANDER, TEXTURE_KEYS.COMMANDER, TEXTURE_KEYS.PRESIDENT, TEXTURE_KEYS.NEXT, TEXTURE_KEYS.EXPLOSION_PARTICLE, TEXTURE_KEYS.FIRE_BUTTON, TEXTURE_KEYS.TREES_MID, TEXTURE_KEYS.TREES_NEAR];

const NIGHT = { sky: TEXTURE_KEYS.SKY_NIGHT, clouds: TEXTURE_KEYS.CLOUDS_NIGHT, celestial: TEXTURE_KEYS.MOON };
const DAY = { sky: TEXTURE_KEYS.SKY_DAY, clouds: TEXTURE_KEYS.CLOUDS_DAY, celestial: TEXTURE_KEYS.SUN };
const DAWN = { sky: TEXTURE_KEYS.SKY_DAWN, clouds: TEXTURE_KEYS.CLOUDS_DAWN, celestial: TEXTURE_KEYS.SUN, lowSun: true };
const SUNSET = { sky: TEXTURE_KEYS.SKY_SUNSET, clouds: TEXTURE_KEYS.CLOUDS_SUNSET, celestial: TEXTURE_KEYS.SUN_SUNSET, lowSun: true };
const TWILIGHT = { sky: TEXTURE_KEYS.SKY_TWILIGHT, clouds: TEXTURE_KEYS.CLOUDS_NIGHT };

export const LEVEL_BACKGROUNDS = [
    NIGHT, DAY, DAWN, SUNSET, TWILIGHT, DAY, NIGHT, SUNSET,
    DAWN, DAY, TWILIGHT, DAY, NIGHT, DAWN, SUNSET,
];

export const PARALLAX_IMAGE_FILES = [...new Set(LEVEL_BACKGROUNDS.flatMap(({ sky, clouds, celestial }) =>
    celestial ? [sky, clouds, celestial] : [sky, clouds]))];

export const AUDIO_FILES = [
    SOUND_KEYS.FPV_MOTOR,
    SOUND_KEYS.ROCKET_LAUNCH,
    SOUND_KEYS.FIRE_LAUNCH,
    SOUND_KEYS.MISSILE_LAUNCH,
    SOUND_KEYS.F16_LAUNCH,
    SOUND_KEYS.MISSILE_2_LAUNCH,
    SOUND_KEYS.EXPLOSION_SMALL,
    SOUND_KEYS.WINGS,
    SOUND_KEYS.LOSE,
    SOUND_KEYS.WIN,
    SOUND_KEYS.UPGRADE,
    SOUND_KEYS.LEVEL_UP,
    SOUND_KEYS.CLICK,
    SOUND_KEYS.CAMPAIGN_COMPLETE_SONG,
    SOUND_KEYS.SHIELD_BREAK,
    SOUND_KEYS.DRAGON_HURT,
    SOUND_KEYS.DRAGON_FIRE_BEAM,
    SOUND_KEYS.MISSILE_INTERCEPT,
    SOUND_KEYS.VAMPIRISM_HEAL,
    SOUND_KEYS.ACHIEVEMENT_UNLOCK,
    SOUND_KEYS.COIN_REWARD,
];

export const FONTS = {
    eng: 'DishOut',
    ukr: 'Pangolin',
}

export const DEPTH_LAYERS = {
    NONE: 0,
    DEFAULT: 1,
    UI: 2,
    COVER_SCREEN: 3,
    DIALOGUES: 4,
    MAX: 5,
}

export const GAME_ACTOR_SCALE_MULTIPLIER = 1.5;
export const UPGRADE_MULTIPLIER = 0.02;
export const DRAGON_EVOLUTION = { levelsPerStage: 5, bonusPercentPerStage: 5 };
export const AIRCRAFT_COLLISION = { visibleWidthFraction: 2 / 3, dragonRearInset: 0.2 };
export const JOYSTICK_RADIUS = 90;
export const MOVEMENT_CONTROL_MODES = Object.freeze(['fixed', 'floating', 'arrows']);
export const JOYSTICK_GAP = 35;
export const LEVEL_REQUIRED_SCORE = 850 * 0.85;
export const LEVEL_SCORE_MULTIPLIER = 1.25;
export const LEVEL_REQUIRED_SCORE_MULTIPLIER = 1.275;

export const PLAYER = {
    maxHealth: 100,
    currentHealth: 100,
    defense: 1,
    velocity: 350,
    scale: 0.6,
};

const MISSILE_EXHAUST = {
    frequency: 14,
    quantity: 3,
    speed: { min: 55, max: 130 },
    lifespan: { min: 90, max: 175 },
    alpha: { start: 0.44, end: 0 },
    scaleX: { start: 0.16, end: 0.035 },
    scaleY: { start: 0.055, end: 0.015 },
};

const HELICOPTER_ROCKET = {
    reload: 1750,
    velocity: -350,
    maxSpeed: -350,
    acceleration: -400,
    particlesSetting: { ...MISSILE_EXHAUST, tint: [0xffe2a4, 0xc4adad] },
    scale: 0.4,
    damage: 30,
    reward: 100,
    texture: TEXTURE_KEYS.ROCKET,
    sound: SOUND_KEYS.ROCKET_LAUNCH,
};

export const WEAPONS = {
    FIRE: {
        reload: 1000,
        velocity: 500,
        maxSpeed: 500,
        acceleration: 500,
        damage: 100,
        particlesSetting: {
            frequency: 16,
            quantity: 5,
            speedX: { min: -5, max: 250 },
            speedY: { min: -75, max: 75 },
            lifespan: { min: 25, max: 250 },
            alpha: { start: 1, end: 0 },
            scale: { start: 0.35, end: 0.05 },
            tint: [0xffff00, 0xff8000, 0xff0000],
            angle: { min: -25, max: 25 },
        },
        scale: 0.44,
        reward: 0,
        texture: TEXTURE_KEYS.FIRE,
        sound: SOUND_KEYS.FIRE_LAUNCH,
    },
    ROCKET: HELICOPTER_ROCKET,
    HOMING_MISSILE: {
        ...HELICOPTER_ROCKET,
        damage: 38,
        texture: TEXTURE_KEYS.HOMING_MISSILE,
        interceptTexture: TEXTURE_KEYS.ROCKET,
        homing: HOMING_BALANCE,
        velocity: -HOMING_BALANCE.speed,
        maxSpeed: -HOMING_BALANCE.speed,
        particlesSetting: { ...MISSILE_EXHAUST, tint: [0xffe7a0, 0xffa13c] },
    },
    MISSILE: {
        reload: 1250,
        velocity: -475,
        maxSpeed: -475,
        acceleration: -900,
        particlesSetting: { ...MISSILE_EXHAUST, tint: [0xffd48b, 0xff7700] },
        scale: 0.375,
        damage: 45,
        reward: 150,
        texture: TEXTURE_KEYS.MISSILE,
        sound: SOUND_KEYS.MISSILE_LAUNCH,
    },
    MISSILE_2: {
        reload: 1650,
        velocity: -800,
        maxSpeed: -800,
        acceleration: -2250,
        particlesSetting: { ...MISSILE_EXHAUST, tint: [0xf3d7ff, 0xc18cff] },
        scale: 0.4,
        damage: 65,
        reward: 750,
        texture: TEXTURE_KEYS.MISSILE_2,
        sound: SOUND_KEYS.MISSILE_2_LAUNCH,
    }
};

export const ASSAULT = {
    minGroup: 4, maxGroup: 8, wavesPerBreak: 5, missileLimit: 10,
    damageScale: 0.48, musicVolume: 0.24, helicopterWidth: 225, tracerSpeed: 1180,
    burstSize: 4, missileSpeed: 780, turnRate: 2.3, attackAdvance: 135,
    jetEntrySpeed: 650, helicopterEntrySpeed: 290, entryGap: 150, rowOffset: 38,
    launchClearance: 24, formationSpacing: 0.125, followFraction: 0.2,
};

export const F16_SUPPORT = {
    purchaseMission: 5,
    firstMission: 9,
    lastMission: 15,
    price: 50,
    width: 230,
    hits: 5,
    maxLaunchAngle: Math.PI / 4,
    maxSpeed: 330,
    followGain: 3,
    acceleration: 620,
    braking: 850,
    verticalGap: 68,
    formationEdgeBand: 36,
    maxPitch: 0.19,
    attackAdvance: 108,
    weapon: {
        ...WEAPONS.MISSILE, velocity: 550, maxSpeed: 550, origin: { x: 1 }, scale: 0.25,
        allied: true, sound: SOUND_KEYS.F16_LAUNCH,
        particlesSetting: { ...MISSILE_EXHAUST, tint: [0x8fffc5, 0x2cccb7] },
    },
};

const AIRCRAFT_CONTACT_DAMAGE = { helicopter: 80, fighter: 105, strategic: 125 };
export const CAMPAIGN_WEAPON_LEVELS = [
    { first: 1, damage: 0.82, reload: 1.25, fighterReload: 2.45 },
    { first: 8, damage: 0.91, reload: 1.18, fighterReload: 2.25 },
    { first: 12, damage: 1, reload: 1.12, fighterReload: 2.05 },
];
export const FIGHTER_MANEUVER = {
    climbChancePercent: 28, evadeChancePercent: 30,
    verticalSpeedRatio: 0.34, strategicVerticalSpeed: 40,
    climbClearance: 26, minimumRise: 12, maximumRise: 145, clearAhead: 38,
    abortClearAhead: 24, abortLookAheadSeconds: 0.3, abortVerticalTolerance: 10,
};
export const AIR_DEFENSE_RUN_MISS_PERCENT = {
    [TEXTURE_KEYS.S300_MISSILE]: 10,
    [TEXTURE_KEYS.S400_MISSILE]: 5,
    [TEXTURE_KEYS.S500_MISSILE]: 3,
};

export const AIR_DEFENSE = {
    campaign: {
        firstMission: 12,
        firstDelay: 2400,
        interval: 10000,
        weapon: {
            ...WEAPONS.MISSILE,
            texture: TEXTURE_KEYS.S300_MISSILE,
            interceptTexture: TEXTURE_KEYS.MISSILE,
            scale: 0.48,
            groundLaunch: { ejectSpeed: 330 },
            acceleration: 1300,
            maxSpeed: 410,
        },
    },
    dlc: {
        firstMission: 1,
        firstDelay: 7500,
        interval: 22000,
        intervalStep: 1000,
        weapon: {
            ...WEAPONS.MISSILE_2,
            texture: TEXTURE_KEYS.S400_MISSILE,
            interceptTexture: TEXTURE_KEYS.MISSILE_2,
            scale: 0.52,
            groundLaunch: { ejectSpeed: 390, boostGuidanceFraction: 1 / 3 },
            particlesSetting: { ...MISSILE_EXHAUST, tint: [0xb0d9ff, 0x8e84ed] },
            acceleration: 2000,
            maxSpeed: 620,
        },
    },
};

AIR_DEFENSE.s500 = {
    weapon: {
        ...AIR_DEFENSE.dlc.weapon,
        texture: TEXTURE_KEYS.S500_MISSILE,
        maxSpeed: 710,
        groundLaunch: { ejectSpeed: 420, boostGuidanceFraction: 0.48, turnLimit: Math.PI / 9 },
        particlesSetting: { ...MISSILE_EXHAUST, tint: [0xffcd75, 0xff3548] },
    },
};

const STRATEGIC_AIRCRAFT = {
    category: TEXTURE_KEYS.STRATEGIC_JET,
    contactDamage: AIRCRAFT_CONTACT_DAMAGE.strategic,
    velocity: -185,
    weapon: WEAPONS.MISSILE_2,
    scale: 0.85,
    texture: TEXTURE_KEYS.STRATEGIC_JET,
    reward: 500,
};

export const ENEMIES = {
    FPV: { dlcOnly: true, flightType: 'fpv', category: 'drone', texture: TEXTURE_KEYS.HELICOPTER,
        frame: 'fpv', scale: 0.7, velocity: -FPV_BALANCE.speed, damage: FPV_BALANCE.damage,
        reward: FPV_BALANCE.reward, contactDamage: FPV_BALANCE.damage },
    KA50: { dlcOnly: true, category: 'helicopter', texture: TEXTURE_KEYS.HELICOPTER,
        contactDamage: AIRCRAFT_CONTACT_DAMAGE.helicopter,
        frame: '2', scale: 0.9, reward: 350, speedMultiplier: 0.9, aimMinimum: 900, intervalMinimum: 3200,
        weapon: WEAPONS.ROCKET },
    KA52: { dlcOnly: true, category: 'helicopter', texture: TEXTURE_KEYS.HELICOPTER,
        contactDamage: AIRCRAFT_CONTACT_DAMAGE.helicopter,
        rotors: [
            { x: 0.42, y: 0.055, normalized: true, radius: 65, depth: 3, blades: 3, speed: 42 },
            { x: 0.42, y: 0.275, normalized: true, radius: 65, depth: 3, blades: 3, speed: -42 },
        ],
        frame: 'ka52', scale: 0.9, reward: 350, speedMultiplier: 0.9, aimMinimum: 900, intervalMinimum: 3200,
        weapon: WEAPONS.HOMING_MISSILE },
    MI28: { dlcOnly: true, category: 'helicopter', texture: TEXTURE_KEYS.HELICOPTER,
        contactDamage: AIRCRAFT_CONTACT_DAMAGE.helicopter,
        rotors: [
            { x: 0.383, y: 0.30, normalized: true, radius: 65, depth: 3, blades: 5, speed: 42 },
            { x: 0.978, y: 0.31, normalized: true, radius: 16, depth: 16, blades: 4, speed: -52 },
        ],
        frame: 'mi28', scale: 0.9, reward: 375, speedMultiplier: 0.8, aimMinimum: 1100, intervalMinimum: 2800,
        weapon: WEAPONS.HOMING_MISSILE },
    SU47: { dlcOnly: true, category: 'jet', texture: TEXTURE_KEYS.JET, frame: 'su47',
        contactDamage: AIRCRAFT_CONTACT_DAMAGE.fighter,
        scale: 0.76, velocity: -270, reward: 450, weapon: { ...WEAPONS.MISSILE, reload: 2600, burstDelay: TIMING.ENEMY.FIGHTER_BURST_DELAY_MS } },
    SU57: { dlcOnly: true, category: 'jet', texture: TEXTURE_KEYS.JET, frame: 'su57',
        contactDamage: AIRCRAFT_CONTACT_DAMAGE.fighter,
        scale: 0.76, velocity: -310, reward: 500, weapon: { ...WEAPONS.MISSILE, reload: 2300, burstDelay: TIMING.ENEMY.FIGHTER_BURST_DELAY_MS } },
    MIG31: { ...STRATEGIC_AIRCRAFT, dlcOnly: true, frame: '1' },
    HELICOPTER: {
        category: 'helicopter',
        contactDamage: AIRCRAFT_CONTACT_DAMAGE.helicopter,
        weapon: WEAPONS.ROCKET,
        scale: 0.9,
        texture: TEXTURE_KEYS.HELICOPTER,
        frames: 4,
        reward: 275,
        entryLevel: 0,
    },
    JET: {
        contactDamage: AIRCRAFT_CONTACT_DAMAGE.fighter,
        velocity: -270,
        weapon: WEAPONS.MISSILE,
        scale: 0.76,
        texture: TEXTURE_KEYS.JET,
        frames: 4,
        reward: 375,
        entryLevel: 5,
    },
    STRATEGIC_JET: {
        ...STRATEGIC_AIRCRAFT,
        frames: ['2', '3', '4'],
        entryLevel: 10,
    },
};

// Shared maneuver settings. Speed is in pixels/second; delays are in milliseconds.
// rocketInterval is the minimum between launches; moving and aiming may extend it.
export const HELICOPTER_FLIGHT_DEFAULTS = {
    shots: { min: 3, max: 5 },
    approachSpeedMultiplier: 1.06,
    advancePercent: { min: 12, max: 22 },
    altitudePercent: { min: 18, max: 30 },
    altitudeChangeChance: 0.5,
    exitMargin: 0.18,
    heightPadding: 12,
    arrivalDistance: 5,
    arrivalSpeed: 14,
    slowdown: 4.5,
    steeringTime: 120,
    maxTilt: 0.06,
};

const withHelicopterDefaults = level => ({
    ...level,
    aircraftLimit: level.assault?.limit ?? (level.airDefenseRun ? 0 : level.isDlc
        ? 2 + Math.floor((level.index - 1) / 2)
        : Math.min(5, 2 + Math.floor((level.index - 1) / 3))),
    helicopter: { ...HELICOPTER_FLIGHT_DEFAULTS, ...level.helicopter },
});

export const CAMPAIGN_LEVELS = [
    {
        index: 1,
        x: 485,
        y: 175,
        enemies: 5,
        enemiesDelay: 5000,
        velocity: 4,
        helicopter: {
            speed: 144,
            aimDelay: 938,
            rocketInterval: 3850,
            recoveryDelay: 884,
        },
    },
    {
        index: 2,
        x: 506,
        y: 490,
        enemies: 8,
        enemiesDelay: 3990,
        velocity: 4,
        helicopter: {
            speed: 147,
            aimDelay: 900,
            rocketInterval: 3685,
            recoveryDelay: 850,
        },
    },
    {
        index: 3,
        x: 758,
        y: 179,
        enemies: 11,
        enemiesDelay: 3710,
        velocity: 4,
        helicopter: {
            speed: 150,
            aimDelay: 862,
            rocketInterval: 3520,
            recoveryDelay: 816,
        },
    },
    {
        index: 4,
        x: 430,
        y: 135,
        enemies: 15,
        enemiesDelay: 3600,
        velocity: 4,
        helicopter: {
            speed: 153,
            aimDelay: 825,
            rocketInterval: 3355,
            recoveryDelay: 782,
        },
    },
    {
        index: 5,
        x: 890,
        y: 397,
        enemies: 21,
        enemiesDelay: 3500,
        velocity: 4,
        helicopter: {
            speed: 156,
            aimDelay: 788,
            rocketInterval: 3190,
            recoveryDelay: 748,
        },
    },
    {
        index: 6,
        x: 353,
        y: 287,
        enemies: 28,
        enemiesDelay: 3400,
        velocity: 4,
        helicopter: {
            speed: 159,
            aimDelay: 750,
            rocketInterval: 3025,
            recoveryDelay: 714,
        },
    },
    {
        index: 7,
        x: 435,
        y: 195,
        enemies: 39,
        enemiesDelay: 3300,
        velocity: 4,
        helicopter: {
            speed: 162,
            aimDelay: 712,
            rocketInterval: 2860,
            recoveryDelay: 680,
        },
    },
    {
        index: 8,
        x: 105,
        y: 248,
        enemies: 50,
        enemiesDelay: 3200,
        velocity: 4,
        helicopter: {
            speed: 165,
            aimDelay: 675,
            rocketInterval: 2695,
            recoveryDelay: 646,
        },
    },
    {
        index: 9,
        x: 720,
        y: 311,
        enemies: 65,
        enemiesDelay: 3100,
        velocity: 4,
        helicopter: {
            speed: 168,
            aimDelay: 638,
            rocketInterval: 2530,
            recoveryDelay: 612,
        },
    },
    {
        index: 10,
        x: 732,
        y: 509,
        enemies: 82,
        enemiesDelay: 3000,
        velocity: 4,
        helicopter: {
            speed: 171,
            aimDelay: 600,
            rocketInterval: 2365,
            recoveryDelay: 578,
        },
    },
    {
        index: 11,
        x: 874,
        y: 333,
        enemies: 100,
        enemiesDelay: 2900,
        velocity: 4,
        helicopter: {
            speed: 174,
            aimDelay: 562,
            rocketInterval: 2200,
            recoveryDelay: 544,
        },
    },
    {
        index: 12,
        x: 735,
        y: 366,
        enemies: 120,
        enemiesDelay: 2650,
        velocity: 4,
        helicopter: {
            speed: 177,
            aimDelay: 525,
            rocketInterval: 2035,
            recoveryDelay: 510,
        },
    },
    {
        index: 13,
        x: 665,
        y: 435,
        enemies: 145,
        enemiesDelay: 2550,
        velocity: 4,
        helicopter: {
            speed: 180,
            aimDelay: 488,
            rocketInterval: 1870,
            recoveryDelay: 476,
        },
    },
    {
        index: 14,
        x: 956,
        y: 261,
        enemies: 200,
        enemiesDelay: 2450,
        velocity: 4,
        helicopter: {
            speed: 183,
            aimDelay: 450,
            rocketInterval: 1705,
            recoveryDelay: 442,
        },
    },
    {
        index: 15,
        x: 676,
        y: 640,
        enemies: 250,
        enemiesDelay: 2350,
        velocity: 4,
        helicopter: {
            speed: 186,
            aimDelay: 412,
            rocketInterval: 1540,
            recoveryDelay: 408,
        },
    },
].map(withHelicopterDefaults);

// Difficulty controls encounter size, aircraft availability and the score multiplier.
export const DLC_LEVELS = [
    {
        index: 1,
        difficultyLevel: 8,
        enemies: 15,
        enemiesDelay: 3250,
        velocity: 4,
        helicopter: {
            speed: 165,
            aimDelay: 675,
            rocketInterval: 2695,
            recoveryDelay: 646,
        },
    },
    {
        index: 2,
        difficultyLevel: 9,
        enemies: 30,
        enemiesDelay: 3200,
        velocity: 4,
        helicopter: {
            speed: 168,
            aimDelay: 638,
            rocketInterval: 2530,
            recoveryDelay: 612,
        },
    },
    {
        index: 3,
        difficultyLevel: 9,
        enemies: 0,
        airDefenseRun: { duration: 32000, gaps: [2700, 2300, 2900, 2100], maxSpeed: 500, minDamageFraction: 0.13, maxDamageFraction: 0.21 },
        enemiesDelay: 3150,
        velocity: 4,
        helicopter: {
            speed: 168,
            aimDelay: 638,
            rocketInterval: 2530,
            recoveryDelay: 612,
        },
    },
    {
        index: 4,
        difficultyLevel: 10,
        enemies: 70,
        enemiesDelay: 3100,
        escort: { duration: 50000, integrity: 5, attackers: ['FPV'], attackInterval: 5000 },
        velocity: 4,
        helicopter: {
            speed: 171,
            aimDelay: 600,
            rocketInterval: 2365,
            recoveryDelay: 578,
        },
    },
    {
        index: 5,
        difficultyLevel: 10,
        enemies: 90,
        enemiesDelay: 3050,
        velocity: 4,
        helicopter: {
            speed: 171,
            aimDelay: 600,
            rocketInterval: 2365,
            recoveryDelay: 578,
        },
    },
    {
        index: 6,
        difficultyLevel: 11,
        enemies: 200,
        assault: { jets: 0, zoom: 0.75, limit: 12 },
        enemiesDelay: TIMING.ASSAULT.waveMs,
        velocity: 4,
        helicopter: {
            speed: 174,
            aimDelay: 562,
            rocketInterval: 2200,
            recoveryDelay: 544,
        },
    },
    {
        index: 7,
        difficultyLevel: 11,
        enemies: 0,
        airDefenseRun: { duration: 39000, gaps: [2250, 1900, 2350, 1450, 2700], maxSpeed: 580, minDamageFraction: 0.16, maxDamageFraction: 0.25 },
        velocity: 4,
        helicopter: {
            speed: 174,
            aimDelay: 562,
            rocketInterval: 2200,
            recoveryDelay: 544,
        },
    },
    {
        index: 8,
        difficultyLevel: 12,
        enemies: 350,
        assault: { jets: 2, zoom: 0.7, limit: 15, pilotBriefing: { scene: 12, after: 3 } },
        enemiesDelay: TIMING.ASSAULT.waveMs,
        velocity: 4,
        helicopter: {
            speed: 177,
            aimDelay: 525,
            rocketInterval: 2035,
            recoveryDelay: 510,
        },
    },
    {
        index: 9,
        difficultyLevel: 12,
        enemies: 175,
        enemiesDelay: 2850,
        velocity: 4,
        helicopter: {
            speed: 177,
            aimDelay: 525,
            rocketInterval: 2035,
            recoveryDelay: 510,
        },
    },
    {
        index: 10,
        difficultyLevel: 13,
        enemies: 200,
        enemiesDelay: 2800,
        escort: { duration: 62000, integrity: 5, attackers: ['FPV', 'KA52'], attackInterval: 4300 },
        velocity: 4,
        helicopter: {
            speed: 180,
            aimDelay: 488,
            rocketInterval: 1870,
            recoveryDelay: 476,
        },
    },
    {
        index: 11,
        difficultyLevel: 13,
        enemies: 225,
        enemiesDelay: 2750,
        velocity: 4,
        helicopter: {
            speed: 180,
            aimDelay: 488,
            rocketInterval: 1870,
            recoveryDelay: 476,
        },
    },
    {
        index: 12,
        difficultyLevel: 14,
        enemies: 0,
        airDefenseRun: { duration: 49000, intense: true, gaps: [1650, 900, 2400, 1450, 1000, 2550], maxSpeed: 640, minDamageFraction: 0.17, maxDamageFraction: 0.28 },
        velocity: 4,
        helicopter: {
            speed: 183,
            aimDelay: 450,
            rocketInterval: 1705,
            recoveryDelay: 442,
        },
    },
    {
        index: 13,
        difficultyLevel: 14,
        enemies: 270,
        enemiesDelay: 2600,
        escort: { duration: 72000, integrity: 5, attackers: ['FPV', 'MI28', 'FPV', 'KA52'], attackInterval: 3500 },
        velocity: 4,
        helicopter: {
            speed: 183,
            aimDelay: 450,
            rocketInterval: 1705,
            recoveryDelay: 442,
        },
    },
    {
        index: 14,
        difficultyLevel: 15,
        enemies: 500,
        assault: { jets: 4, zoom: 0.65, limit: 18, pilotBriefing: { scene: 14, after: 3 } },
        enemiesDelay: TIMING.ASSAULT.waveMs,
        velocity: 4,
        helicopter: {
            speed: 186,
            aimDelay: 412,
            rocketInterval: 1540,
            recoveryDelay: 408,
        },
    },
    {
        index: 15,
        difficultyLevel: 15,
        enemies: 300,
        enemiesDelay: 2500,
        velocity: 4,
        helicopter: {
            speed: 186,
            aimDelay: 412,
            rocketInterval: 1540,
            recoveryDelay: 408,
        },
    },
].map(level => withHelicopterDefaults({
    ...level,
    isDlc: true,
}));

export const UNLIMITED_LEVEL = {
    isUnlim: true,
    index: 15,
    enemies: 2,
    enemiesDelay: 2000,
    velocity: CAMPAIGN_LEVELS.at(-1).velocity,
    helicopter: { ...CAMPAIGN_LEVELS.at(-1).helicopter },
}

export const LEVEL_HI_SCORES_SEPARATOR = ',';
