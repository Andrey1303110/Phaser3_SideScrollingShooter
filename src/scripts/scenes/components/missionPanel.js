import { SOUND_KEYS } from '../../identifiers';
import { DEPTH_LAYERS, SCENE_NAMES } from '../../constants';
import { TIMING } from '../../timing';
import { getSceneTexts } from '../../Utils';
import { uiText } from '../../ui';
import { createCrystal } from './crystal';
import { countRewards, earnedMask, missionGoals } from '../../missionRewards';

export function rewardRows(scene, parent, index, x, y, width, added = 0, stats) {
    const { model } = scene;
    const words = getSceneTexts(scene, SCENE_NAMES.GAME);
    const mask = model.missionMask(index);
    const rows = [words.RESULT_WIN_GOAL + (stats ? (scene._resultWon ? ' · ✓' : ' · ×') : '')];
    for (const goal of missionGoals(index, model.lang, stats)) {
        const progress = goal.actual === undefined
            ? goal.progress : words.RESULT_GOAL_ACTUAL.replace('{n}', goal.actual);
        rows.push(stats && progress !== undefined ? goal.text + '   ·   ' + progress : goal.text);
    }
    let offset = 0;
    rows.forEach((text, i) => {
        const bit = 1 << i;
        const earned = mask & bit;
        const prefix = added & bit ? '+1  ' : stats && earned ? '✓  ' : '';
        const label = scene.add.text(x + 36, y + offset, prefix + text, {
            ...uiText(21, earned ? '#ffe6ac' : '#c2cfce'), wordWrap: { width: width - 42 },
        });
        if (stats) label.setScale(Math.min(1, 43 / label.height));
        const h = Math.max(30, label.displayHeight);
        const gem = createCrystal(scene, x + 14, y + offset + h / 2, 30);
        if (!earned) gem.stop().setTint(0x8b989e).setAlpha(0.5);
        if (stats) {
            gem.setAlpha(0);
            label.setAlpha(0);
            const delay = TIMING.MISSION_RESULT.REWARDS_START_MS + TIMING.MISSION_RESULT.REWARDS_STAGGER_MS * i;
            scene.tweens.add({
                targets: label, alpha: 1,
                duration: TIMING.MISSION_RESULT.REWARD_FADE_MS, delay, ease: 'Sine.Out',
            });
            scene.tweens.add({ targets: gem, alpha: earned ? 1 : 0.5, delay,
                duration: TIMING.MISSION_RESULT.REWARD_FADE_MS });
            if (added & bit) scene.tweens.add({ targets: gem, scale: { from: 0, to: gem.scale },
                duration: TIMING.MISSION_RESULT.CRYSTAL_POP_MS, delay, ease: 'Back.Out',
                onStart: () => { if (model.soundEnabled) scene.sound.play(SOUND_KEYS.UPGRADE, { volume: 0.18 }); } });
        }
        parent.add([gem, label]);
        offset += h + 4;
    });
    return offset;
}

export function resultSummary(scene) {
    const { model, info, stats, _currentScore: score, _resultWon: won } = scene;
    const words = getSceneTexts(scene, SCENE_NAMES.GAME);
    const root = scene.add.container();
    const line = (y, text, color, size = 24) => {
        const label = scene.add.text(0, y, text, uiText(size, color)).setOrigin(0.5).setAlpha(0);
        label.setScale(Math.min(1, 600 / label.width));
        root.add(label);
        scene.tweens.add({ targets: label, alpha: 1, duration: TIMING.MISSION_RESULT.STAT_FADE_MS,
            delay: TIMING.MISSION_RESULT.STATS_START_MS + (root.length - 1) * TIMING.MISSION_RESULT.STATS_STAGGER_MS,
            ease: 'Sine.Out' });
        return label;
    };
    const percent = !!info.airDefenseRun;
    const metric = percent ? words.RESULT_HEALTH_LABEL : words.RESULT_SCORE_LABEL;
    const record = info.isUnlim ? model.unlimHiScores : info.isDlc
        ? model.voices.bestScore(info.index) : model.getLevelHiScore(info.index);
    const format = value => percent ? (value > 0 && value < 1 ? '<1%' : Math.floor(value) + '%') : String(value);
    const best = record > stats.previous ? words.RESULT_NEW_BEST_LABEL : words.RESULT_BEST_LABEL;
    line(0, metric + '  ' + (percent && !won ? '—' : format(score)) + '     ' + best + '  ' + (percent && !record ? '—' : format(record)), '#ffdc96', 29);
    const levels = model.currentLevelPlayer - stats.level;
    const xp = model.campaignExperience - stats.xp;
    const gems = model.money - stats.balance;
    const missionGems = countRewards(stats.added);
    const amount = '+' + gems + (levels && missionGems ? ' ' + words.RESULT_MISSION_GEMS.replace('{n}', missionGems) : '');
    line(43, '+' + xp + ' ' + words.EXPERIENCE_UNIT + '   ·   ' + words.RESULT_CRYSTALS_LABEL + ' ' + amount
        + (levels ? '   ·   ' + words.RESULT_LEVEL_LABEL + ' ' + model.currentLevelPlayer : ''), '#a3efc9');
    if (!percent) line(81, words.RESULT_DOWNED_LABEL + ' ' + stats.kills
        + (info.isUnlim || info.escort ? '' : '/' + info.enemies) + '   ·   ' + words.RESULT_HP_LABEL + ' '
        + (stats.hp > 0 && stats.hp < 0.01 ? '<1%' : Math.floor(stats.hp * 100) + '%'), '#d4e4ea');
    if (scene.isCampaign) rewardRows(scene, root, info.index, -290, 110, 580, stats.added, stats);
    return root;
}

export function notifyGoal(scene) {
    const { stats, model, info } = scene;
    const mask = earnedMask(info.index, stats, true) & ~scene.notified & 6;
    if (!mask) return;
    const goal = missionGoals(info.index, model.lang, stats).find(g => (mask & g.bit) && g.stable);
    if (!goal) return; // Health and avoidance conditions are only final at victory.
    scene.notified |= goal.bit;
    const text = scene.add.text(15, 0, goal.text + ' ✓', uiText(21, '#ffdf9e')).setOrigin(0.5);
    text.setScale(Math.min(1, 408 / text.width));
    const banner = scene.add.container(scene.cameras.main.worldView.centerX, 105, [
        scene.add.rectangle(0, 0, text.displayWidth + 72, 46, 0x102326, 0.94),
        createCrystal(scene, -text.displayWidth / 2 - 10, 0, 32), text,
    ]).setDepth(DEPTH_LAYERS.COVER_SCREEN);
    scene.tweens.add({ targets: banner, y: 86, alpha: 0, delay: 1100, duration: 350,
        onComplete: () => banner.destroy() });
}
