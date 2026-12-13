import { TIMING } from '../timing';
import { LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS, TEXT_KEYS, UI_ACTIONS } from '../identifiers';
import { SCENE_NAMES } from '../constants';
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

    async create({ sounds = [] } = {}) {
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            for (const { sound, volume } of sounds) {
                if (sound.manager) {
                    sound.setVolume(volume);
                    if (this._resumeBattle && sound.isPaused) {
                        sound.resume();
                    }
                }
            }
        });
        for (const { sound, volume } of sounds) {
            const fade = { volume };
            this.tweens.add({ targets: fade, volume: 0, duration: 200,
                onUpdate: () => {
                    if (sound.manager) sound.setVolume(fade.volume);
                },
                onComplete: () => {
                    if (sound.manager && sound.isPlaying) {
                        sound.setVolume(0);
                        sound.pause();
                    }
                } });
        }
        this._info = { ...this.scene.get(SCENE_NAMES.GAME).info };
        this.sounds = { click: this.sound.add(SOUND_KEYS.CLICK) };
        this._transitioning = true;
        this._exiting = false;
        this._resumeBattle = false;
        this._createMenu();
        this._panel.setAlpha(0).setScale(0.96);
        const resize = () => {
            if (this._exiting) {
                return;
            }
            this.tweens.killTweensOf(this._panel);
            this.children.removeAll(true);
            this._createMenu();
            this._transitioning = false;
        };
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, resize));
        await tweenPromise(this, {
            targets: this._panel, alpha: 1, scale: 1, duration: TIMING.PAUSE_SCENE.CREATE_DURATION_MS, ease: 'Cubic.Out',
        });
        this._transitioning = false;
    }

    _createMenu() {
        const width = Math.min(744, screenData.width - 32);
        const campaign = !this._info.isUnlim && !this._info.isDlc;
        const height = Math.min(campaign ? 466 : 376, screenData.height - 24);
        this._blackBG = this.add.rectangle((screenData.left + screenData.right) / 2,
            (screenData.top + screenData.bottom) / 2, screenData.width, screenData.height,
            0x101c21, 0.65).setInteractive();
        this._panel = this.add.container((screenData.left + screenData.right) / 2,
            (screenData.top + screenData.bottom) / 2);

        const background = this.add.graphics();
        background.fillStyle(0x071014, 0.2).fillRoundedRect(-width / 2 + 4,
            -height / 2 + 6, width, height, UI.panelRadius);
        background.fillStyle(UI.colors.panel).lineStyle(1.5, UI.colors.border)
            .fillRoundedRect(-width / 2, -height / 2, width, height, UI.panelRadius)
            .strokeRoundedRect(-width / 2, -height / 2, width, height, UI.panelRadius);
        this._panel.add(background);

        const title = this.add.text(0, -height / 2 + 22, this._getText(TEXT_KEYS.TITLE), {
            ...uiText(34),
        }).setOrigin(0.5, 0);
        const subtitle = this.add.text(0, -height / 2 + 68, this._getPauseContext(), {
            ...uiText(21, UI.colors.muted), align: 'center', wordWrap: { width: width - 32 },
        }).setOrigin(0.5, 0);
        subtitle.setScale(Math.min(1, (campaign ? 130 : 46) / subtitle.height));
        this._panel.add([title, subtitle]);

        const buttonWidth = width - 32;
        const secondaryWidth = (buttonWidth - 12) / 2;
        this._buttons = [
            this._createButton(0, -height / 2 + (campaign ? 253 : 163), buttonWidth, 88,
                this._getText(TEXT_KEYS.RESUME), UI_ACTIONS.PLAY, true),
            this._createButton(-(secondaryWidth + 12) / 2, height / 2 - 64,
                secondaryWidth, 88, this._getText(TEXT_KEYS.RESTART), UI_ACTIONS.RESTART),
            this._createButton((secondaryWidth + 12) / 2, height / 2 - 64,
                secondaryWidth, 88, this._getText(this._info.isUnlim ? TEXT_KEYS.TO_MENU : TEXT_KEYS.TO_CAMPAIGN), TEXTURE_KEYS.RETURN),
        ];
    }

    _getPauseContext() {
        if (this._info.isUnlim) {
            return this._getText(TEXT_KEYS.SURVIVAL);
        }
        if (this._info.isDlc) {
            const voices = getSceneTexts(this, 'Voices');
            const city = voices.MISSIONS[this._info.index - 1].city;
            return this._getText('DLC_CONTEXT').replace('{operation}', voices.TITLE)
                .replace('{episode}', this._info.index).replace('{city}', city);
        }
        const battle = this.scene.get(SCENE_NAMES.GAME);
        const stats = { ...battle.stats, hp: battle.player.currentHealth / battle.player.maxHealth };
        const rows = missionGoals(this._info.index, this.model.lang, stats);
        return rows.map(goal => goal.text + '   ' + goal.progress).join('\n');
    }

    _createButton(x, y, width, height, text, command, primary = false) {
        return { ...createButton(this, {
            x, y, width, height, text, fontSize: 29, parent: this._panel,
            variant: primary ? 'primary' : 'secondary',
            canPress: () => !this._transitioning,
            onPress: () => this._close(command),
        }), command };
    }

    async _close(command) {
        if (this._transitioning) {
            return;
        }
        this._transitioning = true;
        this._exiting = true;
        this.sounds.click.play({ volume: 0.3 });
        await tweenPromise(this, {
            targets: this._panel, alpha: 0, scale: 0.96, duration: TIMING.PAUSE_SCENE.CLOSE_DURATION_MS, ease: 'Cubic.In',
        });
        this._handleScreen(command);
    }

    _handleScreen(command) {
        switch (command) {
            case UI_ACTIONS.PLAY:
                this._resumeBattle = true;
                this.scene.resume(SCENE_NAMES.GAME);
                this.scene.stop();
            break;
            case UI_ACTIONS.RESTART:
                this.scene.get(SCENE_NAMES.GAME).saveSurvivalResult();
                this.scene.start(SCENE_NAMES.GAME, { ...this._info });
            break;
            case TEXTURE_KEYS.RETURN:
                const destination = this._info.isUnlim ? SCENE_NAMES.MAIN_MENU : SCENE_NAMES.CAMPAIGN;
                this.scene.get(SCENE_NAMES.GAME).saveSurvivalResult();
                this.scene.stop(SCENE_NAMES.GAME);
                this.scene.start(destination, { voices: this._info.isDlc ? this._info.index : undefined });
            break;
        }
    }
}
