const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const babel = require('@babel/core');

const scripts = path.resolve(__dirname, '../src/scripts');
const originalLoader = require.extensions['.js'];
require.extensions['.js'] = (module, filename) => {
    if (!filename.startsWith(scripts + path.sep)) return originalLoader(module, filename);
    const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
        filename, configFile: false, babelrc: false,
        presets: [['@babel/preset-env', { targets: { node: 'current' }, modules: 'commonjs' }]],
    });
    module._compile(code, filename);
};

const values = new Map();
global.localStorage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
};
const { StorageService } = require('../src/scripts/StorageService');
const { GameModel } = require('../src/scripts/GameModel');
const { ACHIEVEMENTS } = require('../src/scripts/achievements');
const { flightStats, earnedMask } = require('../src/scripts/missionRewards');

function restart() {
    GameModel._instance = null;
    for (const key of ['data', 'lastSnapshot', 'dirty', 'readFailed', 'needsRecovery', 'unsupportedSave', 'recoveryMessage', 'replaceBackup']) {
        delete StorageService[key];
    }
    StorageService.depth = 0;
    return GameModel.getInstance();
}

values.set('imd.save', JSON.stringify({ saveVersion: 2, data: {
    migrated2: 'true', totalScore: '34227014', currentLevelPlayer: '40', money: '10',
    currentLevelScene: '16', lang: 'eng', joystickOpacity: '0', fireButtonOpacity: '0.01',
} }));
let model = restart();
assert.equal(model._getRequiredScoreOnLevel(1), 1000);
assert.equal(model._getRequiredScoreOnLevel(29), 2580939);
assert.equal(model.currentLevelPlayer, 41);
assert.equal(model.money, 11);
assert.equal(model.joystickOpacity, 0.1);
assert.equal(model.fireButtonOpacity, 0.1);
model = restart();
assert.equal(model.money, 11);
assert.equal(model.currentLevelPlayer, 41);

const pvo = ACHIEVEMENTS.filter(entry => entry.metric === 'airDefense');
assert.equal(pvo.length, 6);
assert.equal(pvo.reduce((sum, entry) => sum + entry.reward, 0), 42);
for (let i = 0; i < 350; i++) model.achievements.recordHit('airDefense', false, false);
assert.equal(model.achievements.counts.missile, 0);
for (const entry of pvo) {
    assert.equal(model.claimAchievement(entry.id), true);
    assert.equal(model.claimAchievement(entry.id), false);
}
assert.equal(model.money, 53);
assert.equal(model.chooseCampaignSkillBranch('fire'), true);
assert.equal(model.achievements.visibleEntry(ACHIEVEMENTS.find(entry => entry.id === 'chooseBranch_survival')), false);
model.achievements.recordVictory(4.99, 100);
assert.equal(model.achievements.counts.lastBreath, 1);
model.voices.recordKills(1, 8);
model.voices.recordKills(1, 4);
assert.equal(model.voices.bestKills(1), 8);
const stats = flightStats();
stats.collisions = 1;
assert.equal(earnedMask(4, stats, true) & 2, 0);

model.setMoney(17);
model.setMoney(18);
values.set('imd.save', 'malformed');
model = restart();
assert.equal(model.money, 17);
assert.ok(StorageService.recoveryMessage);
assert.equal(model.achievements.counts.airDefense, 350);
model.resetProgress();
assert.equal(model.money, 0);
values.set('imd.save', 'malformed');
model = restart();
assert.equal(model.money, 0);
assert.equal(model.currentLevelPlayer, 1);
console.log('QA regression checks passed.');
