import { DEV_CRYSTALS, DLC_LEVELS } from '../../constants';
import { getSceneTexts, screenData } from '../../Utils';
import { UI, uiText } from '../../ui';
import { VIEW_HEIGHT } from '../../viewport';

export function createDeveloperPanel(scene, close) {
    const { model, add } = scene;
    const t = getSceneTexts(scene, 'Developer');
    const c = UI.colors;
    const scale = Math.min(screenData.width / 1040, screenData.height / VIEW_HEIGHT);
    const cx = screenData.left + screenData.width / 2;
    const cy = screenData.top + screenData.height / 2;
    add.rectangle(cx, cy, screenData.width, screenData.height, c.panel);
    const panel = add.container(cx, cy).setScale(scale);
    function label(x, y, text, size = UI.type.title, color = c.text) {
        const node = add.text(x, y, String(text), {
            ...uiText(size), fontFamily: 'Arial', fontStyle: 'bold', color,
        }).setOrigin(0.5);
        panel.add(node);
        return node;
    }
    function button(x, y, width, caption, action) {
        const bg = add.rectangle(x, y, width, 66, c.primary).setInteractive({ useHandCursor: true });
        panel.add(bg);
        const text = label(x, y, caption);
        bg.on('pointerover', () => bg.setFillStyle(c.primaryPressed));
        bg.on('pointerout', () => bg.setFillStyle(c.primary));
        bg.on('pointerdown', () => action(text));
    }

    label(-480, -300, t.title, 38, c.accent).setOrigin(0, 0.5);
    button(380, -300, 200, t.close, close);
    label(-480, -246, t.warning, UI.type.section, c.muted).setOrigin(0, 0.5);
    button(-285, -164, 390, model.canFlyVoices(DLC_LEVELS.length) ? t.unlocked : t.unlock, text => {
        if (!model.canFlyVoices(DLC_LEVELS.length)) model.unlockDeveloperMissions();
        text.setText(t.unlocked);
    });
    const balance = label(380, -244, model.money, UI.type.section, c.accent);
    button(85, -164, 310, t.crystals.replace('{amount}', DEV_CRYSTALS), () => {
        model.setMoney(model.money + DEV_CRYSTALS);
        balance.setText(String(model.money));
    });
    button(370, -164, 220, model.showFPS ? t.on : t.off, text => {
        model.setShowFPS(!model.showFPS);
        text.setText(model.showFPS ? t.on : t.off);
    });

    ['player', ...Object.keys(model.currentUpgradableStats)].forEach((key, i) => {
        const y = -65 + i * 88;
        const current = () => key === 'player' ? model.currentLevelPlayer : model.currentUpgradableStats[key];
        label(-480, y, t[key]).setOrigin(0, 0.5);
        const value = label(200, y, current(), 34, c.accent);
        [-10, -1, 1, 10].forEach((delta, index) => {
            button([-32, 80, 320, 432][index], y, 96, delta > 0 ? '+' + delta : delta, () => {
                model.adjustDeveloperLevel(key, delta);
                value.setText(String(current()));
            });
        });
    });
}
