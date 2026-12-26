import { StorageService } from '../StorageService';
import { PauseMotion } from './components/PauseMotion';
import { createCrystal } from './components/crystal';
import { TIMING } from '../timing';
import { LIFECYCLE_EVENTS, TEXTURE_KEYS, TEXT_KEYS, UI_ACTIONS } from '../identifiers';
import { CAMPAIGN_LEVELS, SCENE_NAMES } from '../constants';
import { CommonScene } from './CommonScene';
import { getSceneTexts, screenData, tweenPromise } from '../Utils';
import { missionGoals } from '../missionRewards';
import { UI, uiText, createButton } from '../ui';
import { onViewportResize } from '../viewport';

export class PauseScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.PAUSE);
    }

    preload() {}

    create({ sounds = [] } = {}) {
        this._battle = this.scene.get(SCENE_NAMES.GAME);
        this._battle.pauseMotion?.destroy();
        this._battle.pauseMotion = new PauseMotion(this._battle);
        this._info = { ...this._battle.info };
        this._transitioning = true;
        this._resumeBattle = false;
        this.reveal = 0;
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            for (const { sound, volume } of sounds) {
                if (!sound.manager) continue;
                sound.setVolume(volume);
                if (this._resumeBattle && sound.isPaused) sound.resume();
            }
            if (!this._resumeBattle) this._battle.pauseMotion?.destroy();
        });
        for (const { sound, volume } of sounds) {
            const fade = { volume };
            this.tweens.add({ targets: fade, volume: 0, duration: 240,
                onUpdate: () => {
                    if (sound.manager) sound.setVolume(fade.volume);
                },
                onComplete: () => {
                    if (sound.manager && sound.isPlaying) sound.pause();
                } });
        }
        this._createMenu();
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, () => {
            this.children.removeAll(true);
            this._createMenu();
        }));
        this.tweens.add({
            targets: this, reveal: 1, duration: TIMING.PAUSE_SCENE.CREATE_DURATION_MS, ease: 'Cubic.Out',
            onComplete: () => { this._transitioning = false; },
        });
    }

    update(time, delta) {
        this._battle.pauseMotion?.advance(time, delta);
        this._applyReveal();
    }

    _applyReveal() {
        const t = this.reveal;
        this._shade.setAlpha(0.47 * t);
        this._bars.setScale(1, t);
        this._bottom.setScale(1, t);
        this._panel.setAlpha(t).setScale(this._fit * (0.91 + 0.09 * t))
            .setY(screenData.height / 2 + 42 * (1 - t));
    }

    _createMenu() {
        const { width, height } = screenData;
        const campaign = this._battle.isCampaign;
        const w = campaign ? 780 : 680;
        const h = campaign ? 530 : 340;
        const left = -w / 2;
        const top = -h / 2;
        this._fit = Math.min(1, (width - 32) / w, (height - 64) / h);
        this._shade = this.add.rectangle(width / 2, height / 2, width, height, 0x071216).setInteractive();
        this._bars = this.add.rectangle(0, 0, width, 36, 0x050b0d).setOrigin(0);
        this._bottom = this.add.rectangle(0, height, width, 36, 0x050b0d).setOrigin(0, 1);
        this._panel = this.add.container(width / 2, height / 2);
        const g = this.add.graphics();
        this._panel.add(g);
        g.fillStyle(0x03090b, 0.38).fillRoundedRect(left - 4, top + 6, w + 8, h + 5, 22)
            .fillStyle(0x102629, 0.98).fillRoundedRect(left, top, w, h, 18)
            .lineStyle(2, 0x74948a).strokeRoundedRect(left, top, w, h, 18);
        const titleY = top + 48;
        for (const side of [-1, 1]) {
            g.lineStyle(2, 0xcfae73, 0.65).lineBetween(side * 125, titleY, side * (w / 2 - 32), titleY)
                .fillStyle(0xf2ce89).fillCircle(side * 125, titleY, 4);
        }
        this._label(0, titleY, this._getText(TEXT_KEYS.TITLE), 42, UI.colors.text, 216);
        if (campaign) {
            const words = getSceneTexts(this, SCENE_NAMES.CAMPAIGN);
            const index = this._info.index;
            const mission = words.MISSION_NUMBER.replace('{level}', index).replace('{total}', CAMPAIGN_LEVELS.length);
            this._label(0, top + 94, mission + ' · ' + words['LEVEL_' + index + '_NAME'], 25, UI.colors.accent, w - 48);
            this._goals(g, top + 130);
        } else {
            this._label(0, top + 105, this._getPauseContext(), 24, UI.colors.accent, w - 48);
        }
        const y = h / 2 - 150;
        const secondary = (w - 60) / 2;
        const play = this._createButton(0, y, w - 48, 80, this._getText(TEXT_KEYS.RESUME), UI_ACTIONS.PLAY, true);
        const x = -play.label.displayWidth / 2 - 20;
        play.label.setX(16);
        play.root.add(this.add.graphics().fillStyle(0xffefd1).fillTriangle(x - 7, -12, x + 12, 0, x - 7, 12));
        this._createButton(-(secondary + 12) / 2, h / 2 - 60, secondary, 72,
            this._getText(TEXT_KEYS.RESTART), UI_ACTIONS.RESTART);
        this._createButton((secondary + 12) / 2, h / 2 - 60, secondary, 72,
            this._getText(this._info.isUnlim ? TEXT_KEYS.TO_MENU : TEXT_KEYS.TO_CAMPAIGN), TEXTURE_KEYS.RETURN);
        this._applyReveal();
    }

    _label(x, y, text, size, color, width, origin = 0.5, wrap = false) {
        const label = this.add.text(x, y, text, {
            ...uiText(size, color), ...(wrap && { wordWrap: { width } }),
        }).setOrigin(origin, 0.5);
        label.setScale(Math.min(1, width / label.width, wrap ? 54 / label.height : 1));
        this._panel.add(label);
        return label;
    }

    _goals(g, y) {
        const { player, stats } = this._battle;
        const mask = this.model.missionMask(this._info.index);
        const goals = missionGoals(this._info.index, this.model.lang, {
            ...stats, hp: player.currentHealth / player.maxHealth,
        });
        this._label(0, y + 8, this._getText('BONUS'), 27, '#ffda94', 700);
        this._label(0, y + 40, this._getText('BONUS_RULE'), 21, '#c6dad6', 718);
        goals.forEach((goal, i) => {
            const cy = y + 98 + i * 70;
            const collected = mask & goal.bit;
            g.fillStyle(0x203c3e).fillRoundedRect(-366, cy - 31, 732, 62, 9);
            const gem = createCrystal(this, -335, cy, 42);
            this._panel.add(gem);
            if (collected) gem.stop().setAlpha(0.55);
            this._label(-300, cy, goal.text, 22, UI.colors.text, 478, 0, true);
            g.fillStyle(0x0b2023).fillRoundedRect(190, cy - 21, 162, 42, 8);
            this._label(271, cy, collected ? this._getText('COLLECTED') : goal.progress,
                21, collected ? UI.colors.accent : goal.done ? '#91e5ac' : '#d2e4e2', 150);
        });
    }

    _getPauseContext() {
        if (this._info.isUnlim) {
            const { level, city } = this._battle._backgroundSelection;
            const location = city ? getSceneTexts(this, 'Voices').MISSIONS[level - 1].city
                : getSceneTexts(this, SCENE_NAMES.CAMPAIGN)['LEVEL_' + level + '_NAME'];
            return this._getText(TEXT_KEYS.SURVIVAL) + ' · ' + level + ' · ' + location;
        }
        const voices = getSceneTexts(this, 'Voices');
        const city = voices.MISSIONS[this._info.index - 1].city;
        return this._getText('DLC_CONTEXT').replace('{operation}', voices.TITLE)
            .replace('{episode}', this._info.index).replace('{city}', city);
    }

    _createButton(x, y, width, height, text, command, primary = false) {
        return createButton(this, {
            x, y, width, height, text, fontSize: 29, parent: this._panel,
            variant: primary ? 'primary' : 'secondary',
            canPress: () => !this._transitioning,
            onPress: () => this._close(command),
        });
    }

    resumeBattle() {
        return this._close(UI_ACTIONS.PLAY);
    }

    async _close(command) {
        if (this._transitioning) {
            return;
        }
        this._transitioning = true;
        this._playClick();
        await tweenPromise(this, {
            targets: this, reveal: 0, duration: TIMING.PAUSE_SCENE.CLOSE_DURATION_MS, ease: 'Cubic.In',
        });
        this._handleScreen(command);
    }

    _handleScreen(command) {
        switch (command) {
            case UI_ACTIONS.PLAY:
                this._resumeBattle = true;
                this._battle.pauseMotion.resume();
                this.scene.resume(SCENE_NAMES.GAME);
                this.scene.stop();
            break;
            case UI_ACTIONS.RESTART:
                this._battle.saveSurvivalResult();
                this.scene.start(SCENE_NAMES.GAME, { ...this._info });
            break;
            case TEXTURE_KEYS.RETURN:
                const destination = this._info.isUnlim ? SCENE_NAMES.MAIN_MENU : SCENE_NAMES.CAMPAIGN;
                this._battle.saveSurvivalResult();
                this.scene.stop(SCENE_NAMES.GAME);
                if (StorageService.get('branchOffer') === 'true' && this.model.canChooseCampaignSkillBranch) {
                    StorageService.remove('branchOffer');
                    this.scene.start(SCENE_NAMES.UPGRADE, { showSkills: true, fromCampaign: true });
                } else this.scene.start(destination, { voices: this._info.isDlc ? this._info.index : undefined });
            break;
        }
    }
}
