import { DEPTH_LAYERS } from '../../constants';
import { uiText } from '../../ui';
import { createCrystal } from './crystal';
import { countRewards, earnedMask, missionGoals } from '../../missionRewards';

export function rewardRows(scene, parent, index, x, y, width, added = 0, stats) {
    const { model } = scene;
    const mask = model.missionMask(index);
    const uk = model.lang === 'ukr';
    const rows = [uk ? 'Перемогти' : 'Win the mission'];
    for (const goal of missionGoals(index, model.lang, stats)) {
        rows.push(stats ? goal.text + '   ' + goal.progress + (['✓', '×'].includes(goal.progress) ? '' : goal.done ? ' ✓' : ' ×') : goal.text);
    }
    let offset = 0;
    rows.forEach((text, i) => {
        const bit = 1 << i;
        const earned = mask & bit;
        const prefix = added & bit ? '+1  ' : '';
        const label = scene.add.text(x + 36, y + offset, prefix + text, {
            ...uiText(21, earned ? '#ffe6ac' : '#c2cfce'), wordWrap: { width: width - 42 },
        });
        if (stats) label.setScale(Math.min(1, 43 / label.height));
        const h = Math.max(30, label.displayHeight);
        const gem = createCrystal(scene, x + 14, y + offset + h / 2, 30);
        if (!earned) gem.stop().setTint(0x8b989e).setAlpha(0.5);
        if (added & bit) scene.tweens.add({ targets: gem, scale: { from: 0, to: gem.scale },
            duration: 420, delay: 240 + 160 * i, ease: 'Back.Out' });
        parent.add([gem, label]);
        offset += h + 4;
    });
    return offset;
}

export function resultSummary(scene) {
    const { model, info, stats, _currentScore: score, _resultWon: won } = scene;
    const uk = model.lang === 'ukr';
    const root = scene.add.container();
    const line = (y, text, color, size = 24) => {
        const label = scene.add.text(0, y, text, uiText(size, color)).setOrigin(0.5);
        label.setScale(Math.min(1, 600 / label.width));
        root.add(label);
        scene.tweens.add({ targets: label, alpha: { from: 0, to: 1 }, duration: 250, delay: 80 + y * 2 });
        return label;
    };
    const percent = !!info.airDefenseRun;
    const metric = percent ? (uk ? 'Здоров’я' : 'Health') : (uk ? 'Рахунок' : 'Score');
    const record = info.isUnlim ? model.unlimHiScores : info.isDlc
        ? model.voices.bestScore(info.index) : model.getLevelHiScore(info.index);
    const suffix = percent ? '%' : '';
    const best = record > stats.previous ? (uk ? 'Новий рекорд!' : 'New best!') : (uk ? 'Рекорд' : 'Best');
    line(0, metric + '  ' + (percent && !won ? '—' : score + suffix) + '     ' + best + '  ' + record + suffix, '#ffdc96', 29);
    const levels = model.currentLevelPlayer - stats.level;
    const xp = model.campaignExperience - stats.xp;
    const gems = model.money - stats.balance;
    const missionGems = countRewards(stats.added);
    const amount = levels && missionGems ? '+' + gems + (uk ? ' (місія +' : ' (mission +') + missionGems + ')' : '+' + gems;
    line(43, '+' + xp + ' XP   ·   ' + (uk ? 'Кристали ' : 'Crystals ') + amount
        + (levels ? (uk ? '   ·   Рівень ' : '   ·   Level ') + model.currentLevelPlayer : ''), '#a3efc9');
    if (!percent) line(81, (uk ? 'Знищено ' : 'Downed ') + stats.kills
        + (info.isUnlim || info.escort ? '' : '/' + info.enemies) + '   ·   HP ' + Math.floor(stats.hp * 100) + '%', '#d4e4ea');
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
    const banner = scene.add.container(scene.cameras.main.centerX, 105, [
        scene.add.rectangle(0, 0, text.displayWidth + 72, 46, 0x102326, 0.94),
        createCrystal(scene, -text.displayWidth / 2 - 10, 0, 32), text,
    ]).setDepth(DEPTH_LAYERS.COVER_SCREEN);
    scene.tweens.add({ targets: banner, y: 86, alpha: 0, delay: 1100, duration: 350,
        onComplete: () => banner.destroy() });
}
