const test = require('node:test');
const assert = require('node:assert/strict');
const babel = require('@babel/core');
const path = require('node:path');
const source = path.resolve(__dirname, '../src/scripts') + path.sep;
const loader = require.extensions['.js'];
require.extensions['.js'] = (module, file) => {
    if (!file.startsWith(source)) return loader(module, file);
    module._compile(babel.transformFileSync(file, { presets: [['@babel/preset-env', { targets: { node: 'current' } }]],
        babelrc: false, configFile: false }).code, file);
};
const { GameModel } = require('../src/scripts/GameModel');
const { CAMPAIGN_LEVELS, DLC_LEVELS } = require('../src/scripts/constants');
const { campaignPattern, campaignSalvoSize } = require('../src/scripts/airDefenseSalvo');
const { bodyInStorm, CAMPAIGN_SKILL_BALANCE } = require('../src/scripts/campaignSkills');
const { earnedMask, campaignRoster, flightStats, recordTarget, missionGoals } = require('../src/scripts/missionRewards');
const { StorageService: store } = require('../src/scripts/StorageService');
require.extensions['.js'] = loader;

function fresh(seed = {}) {
    const data = new Map(Object.entries(seed));
    global.localStorage = {
        data, writes: 0, get length() { return data.size; },
        key: i => [...data.keys()][i], getItem: key => data.get(key) ?? null,
        setItem(key, value) {
            if (this.full) throw Error('quota');
            this.writes++;
            data.set(key, value);
        },
    };
    return reload();
}
function reload() {
    store.data = null;
    store.dirty = store.readFailed = false;
    const model = new GameModel();
    model.initGameData();
    return model;
}

test('ram medals persist and start from zero on older saves', () => {
    const book = fresh().achievements;
    assert.equal(book.visible('dlc'), false);
    for (let i = 1; i <= 500; i++) {
        assert.equal(book.unlocked.has('ram_' + i), false);
        book.recordRam();
        assert.equal(book.unlocked.has('ram_' + i), [1, 10, 50, 100, 500].includes(i));
    }
    assert.equal(reload().achievements.counts.ram, 500);
});

test('campaign timing and launch limits follow mission type', () => {
    assert.equal(CAMPAIGN_LEVELS[2].enemiesDelay, 3710);
    assert.equal(CAMPAIGN_LEVELS[3].enemiesDelay, Math.round(3490 * 1.15));
    assert.equal(campaignSalvoSize(campaignPattern(CAMPAIGN_LEVELS[11]).limit), 1);
    for (const level of DLC_LEVELS) {
        assert.deepEqual(campaignPattern(level), {
            advanced: level.index > 7, limit: [7, 12].includes(level.index) ? 3 : 2,
        });
    }
});

test('all rolls respect single, double and zone limits', t => {
    let roll;
    const previous = global.Phaser;
    t.after(() => { global.Phaser = previous; });
    global.Phaser = { Math: { Between: () => roll } };
    for (const limit of [1, 2, 3]) {
        const outcomes = new Set();
        for (roll = 1; roll <= 100; roll++) outcomes.add(campaignSalvoSize(limit));
        assert.deepEqual(outcomes, new Set([1, 2, 3].slice(0, limit)));
    }
});

test('shield recharge and storm boundary', () => {
    assert.equal(CAMPAIGN_SKILL_BALANCE.shieldRechargeMs, 30000);
    const body = { left: 215, right: 240, top: -5, bottom: 5 };
    assert.ok(bodyInStorm(0, 0, body));
    assert.ok(!bodyInStorm(-1, 0, body));
});

test('legacy rewards and reduced XP threshold migrate once', () => {
    const m = fresh({ money: '7', currentLevelScene: '5', totalScore: '850', playerAbilityLevel_scale: '4' });
    assert.equal(m.money, 12);
    assert.equal(m.currentLevelPlayer, 2);
    assert.equal(m.currentUpgradableStats.defense, 4);
    assert.equal(reload().money, 12);
    assert.equal(m.missionMask(4), 1);
    assert.equal(m.missionMask(5), 0);
});

test('purchase persists wallet and stat in one write', () => {
    const m = fresh({ money: '1' });
    const before = localStorage.writes;
    assert.ok(m.purchaseUpgrade('health'));
    assert.equal(localStorage.writes, before + 1);
    assert.equal(m.purchaseUpgrade('health'), false);
    assert.equal(m.purchaseUpgrade('invalid'), false);
    const saved = reload();
    assert.equal(saved.money, 0);
    assert.equal(saved.currentUpgradableStats.health, 2);
    assert.ok(Math.abs(saved.player.maxHealth - 102.5) < 1e-6);
});

test('quota failure cannot persist half a purchase, retry saves both', () => {
    const m = fresh({ money: '3' });
    const old = localStorage.getItem('imd.save');
    localStorage.full = true;
    m.purchaseUpgrade('reload');
    assert.ok(store.dirty);
    assert.equal(localStorage.getItem('imd.save'), old);
    assert.equal(store.getInteger('playerAbilityLevel_reload'), 2);
    localStorage.full = false;
    store.flush();
    const saved = reload();
    assert.deepEqual([saved.money, saved.currentUpgradableStats.reload], [2, 2]);
});

test('all 45 crystals once across retries and reset', () => {
    const m = fresh({ lang: 'eng' });
    for (let i = 1; i <= 15; i++) {
        assert.equal(m.claimMission(i, 5), 5);
        assert.equal(m.claimMission(i, 7), 2);
        assert.equal(m.claimMission(i, 7), 0);
    }
    assert.equal(reload().money, 45);
    m.resetProgress();
    const clean = reload();
    assert.equal(clean.money, 0);
    assert.equal(clean.missionMask(1), 0);
    assert.equal(store.get('task.1', ''), '');
    assert.equal(clean.lang, 'eng');
});

// Each pair lists the passing boundary followed by a failing attempt.
const limits = [
    [['hp', .5, .4999], ['HELICOPTER', 5, 4]],
    [['intercepts', 3, 2], ['damage', 0, .01]],
    [['kills', 10, 9], ['hits', 2, 1]],
    [['collisions', 0, 1], ['intercepts', 8, 7]],
    [['JET', 5, 4], ['hp', .75, .7499]],
    [['intercepts', 12, 11], ['kills', 28, 27]],
    [['HELICOPTER', 15, 14], ['collisions', 1, 0]],
    [['kills', 45, 44], ['hits', 2, 3]],
    [['intercepts', 20, 19], ['JET', 31, 30]],
    [['STRATEGIC_JET', 10, 9], ['hp', .6, .5999]],
    [['JET', 30, 29], ['collisions', 0, 1]],
    [['ground', 5, 4], ['kills', 114, 113]],
    [['intercepts', 35, 34], ['hp', .7, .6999]],
    [['STRATEGIC_JET', 50, 49], ['hits', 5, 6]],
    [['kills', 240, 239], ['intercepts', 50, 49]],
];
limits.forEach((pair, i) => pair.forEach(([key, pass, fail], slot) => {
    test('mission ' + (i + 1) + ', crystal ' + (slot + 2), () => {
        const stats = { ...flightStats(), damage: 1, jets: 31, [key]: pass };
        const bit = 2 << slot;
        assert.equal(earnedMask(i + 1, stats, true) & bit, bit);
        assert.equal(earnedMask(i + 1, stats, false), 0);
        for (const lang of ['ukr', 'eng']) {
            const goal = missionGoals(i + 1, lang, stats)[slot];
            assert.ok(goal.done && goal.text && goal.progress);
        }
        stats[key] = fail;
        assert.equal(earnedMask(i + 1, stats, true) & bit, 0);
    });
}));

test('clean wins, dual final objective and empty fighter roster', () => {
    for (const i of [3, 7]) assert.equal(earnedMask(i, flightStats(), true) & 4, 4);
    assert.equal(earnedMask(9, flightStats(), true) & 4, 0);
    const stats = { ...flightStats(), intercepts: 50, hp: .499 };
    assert.equal(earnedMask(15, stats, true), 1);
    stats.hp = .5;
    assert.equal(earnedMask(15, stats, true), 5);
});

test('campaign rosters satisfy quotas even for worst-case random draws', () => {
    const totals = [5,8,11,15,21,28,39,50,65,82,100,120,145,200,250];
    for (const draw of [0, .5, .999, null]) totals.forEach((total, i) => {
        const roster = campaignRoster(i + 1, draw === null ? Math.random : () => draw);
        assert.equal(roster.length, total);
        const stats = flightStats();
        for (const missionType of roster) recordTarget(stats, true, { missionType });
        assert.equal(stats.kills, total);
        for (const [key, pass] of limits[i]) {
            if (['JET','HELICOPTER','STRATEGIC_JET'].includes(key))
                assert.ok(stats[key] >= (i === 8 ? 1 : pass));
        }
    });
});

test('ground interceptions are a subset of all interceptions', () => {
    const stats = flightStats();
    recordTarget(stats, false, {});
    recordTarget(stats, false, { groundFlight: {} });
    assert.deepEqual([stats.intercepts, stats.ground, stats.kills], [2,1,0]);
});

test('malformed values fall back safely and unknown saves stay intact', () => {
    const m = fresh({ money: '{', playerAbilityLevel_health: '9999999', currentLevelScene: '-5' });
    assert.deepEqual([m.money, m.currentUpgradableStats.health, m.currentLevelScene], [0, 1, 1]);
    fresh({ 'imd.save': 'broken' });
    assert.equal(localStorage.getItem('imd.save'), 'broken');
    assert.ok(store.dirty);
});

test('claimed achievements survive reload without a second payout', () => {
    const m = fresh({ currentLevelScene: '5' });
    const id = [...m.achievements.unlocked][0];
    assert.ok(id);
    assert.ok(m.claimAchievement(id));
    const balance = m.money;
    const restored = reload();
    assert.equal(restored.claimAchievement(id), false);
    assert.equal(restored.money, balance);
});

test('every growth milestone uses the lowest of all four stats', () => {
    for (let age = 1; age <= 6; age++) {
        const seed = { money: '30' };
        for (const key of ['health', 'velocity', 'defense', 'reload']) {
            seed['playerAbilityLevel_' + key] = String(age * 5 - Number(key === 'reload'));
        }
        const m = fresh(seed);
        assert.equal(m.dragonAge, age - 1);
        m.purchaseUpgrade('reload');
        assert.equal(reload().dragonAge, age);
    }
});

test('retire legacy random tasks without revoking or duplicating crystals', () => {
    const m = fresh();
    m.claimMission(9, 5);
    store.set('task.9', 'perfect');
    const restored = reload();
    assert.equal(store.get('task.9'), undefined);
    assert.equal(restored.missionMask(9), 5);
    assert.equal(restored.claimMission(9, 7), 2);
    assert.equal(reload().money, 3);
});
