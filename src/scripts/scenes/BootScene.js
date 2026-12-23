import { bindContinueKeys, requestGameFullscreen } from './components/startupInput';
import { desktop } from '../platform';
import { SPRITES, onViewportResize, resizeOverlay } from '../viewport';
import { TIMING } from '../timing';
import { CACHE_KEYS, INPUT_EVENTS, SOUND_KEYS, TEXTURE_KEYS } from '../identifiers';
import { screenData, tweenPromise } from '../Utils';
import { SCENE_NAMES } from '../constants';
import { uiText } from '../ui';
import { CommonScene } from './CommonScene';

export class BootScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.BOOT);
    }

    init(){
        super.init();

        this._buttons = {};

        this.model.initGameData();
    }

    async create() {
        if (this._assetLoadReport.show({ retry: () => this.scene.restart() })) {
            return;
        }
        this.cameras.main.setBackgroundColor('#111111');
        await this._createLogoAnimation();
        await this._createPressLabel();
    }

    preload() {
        super.preload();
    
        this.load.image(TEXTURE_KEYS.BOOT_SCENE_BG, SPRITES + 'boot_scene_bg.png');
        this.load.atlas(TEXTURE_KEYS.DRAGON_FORMS, SPRITES + 'dragon.png', SPRITES + 'dragon.json');
        this.load.audio(SOUND_KEYS.WINGS, './assets/sounds/wings.mp3');
        this.load.image(TEXTURE_KEYS.ENG, SPRITES + 'eng.png');
        this.load.image(TEXTURE_KEYS.UKR, SPRITES + 'ukr.png');

        this.load.audio(SOUND_KEYS.CLICK, `./assets/sounds/click.mp3`);

        this.load.json(CACHE_KEYS.INITIAL_TEXTS, `./assets/texts/initial_texts.json`);
    }

    _createLogoAnimation() {
        const logo = this.add.image(0, 0, TEXTURE_KEYS.BOOT_SCENE_BG).setAlpha(0);
        const { PageTitle } = this.cache.json.get(CACHE_KEYS.INITIAL_TEXTS);
        const title = this.add.text(0, 0, PageTitle, {
            ...uiText(78, '#fff1d5', 'eng'),
            stroke: '#26140e',
            strokeThickness: 8,
            shadow: { offsetY: 5, color: '#190d0b', blur: 10, stroke: true, fill: true },
            padding: { left: 10, right: 10, top: 10, bottom: 16 },
        }).setOrigin(0.5, 1).setAlpha(0);
        const layout = () => {
            const { width, height, bottom } = screenData;
            logo.setPosition(width / 2, height / 2)
                .setScale(Math.max(width / logo.width, height / logo.height));
            title.setPosition(width / 2, bottom - 130)
                .setScale(Math.min(1, width * 0.88 / title.width));
        };
        layout();
        logo.once(Phaser.GameObjects.Events.DESTROY, onViewportResize(this, layout));

        return tweenPromise(this, {
            targets: [logo, title],
            alpha: 1,
            ease: 'Linear',
            duration: TIMING.BOOT_SCENE.CREATE_LOGO_ANIMATION_DURATION_MS,
        });
    }

    async _createPressLabel() {
        const textStyle = {
            ...uiText(44, undefined, 'eng'), align: 'center', wordWrap: { width: screenData.width * 0.85 },
        };
        
        const text = this.scene.scene.cache.json.get(CACHE_KEYS.INITIAL_TEXTS)[desktop ? 'DesktopPress' : 'Press'];
        const label = this.add.text(0, 0, text, textStyle).setOrigin(0.5, 1).setAlpha(0);
        const clickArea = this.add.rectangle();
        const layout = () => {
            label.setPosition(screenData.width / 2, screenData.bottom - 64).setWordWrapWidth(screenData.width * 0.85);
            resizeOverlay(clickArea);
        };
        layout();
        label.once(Phaser.GameObjects.Events.DESTROY, onViewportResize(this, layout));

        await tweenPromise(this, {
            targets: label,
            alpha: 0.85,
            ease: 'Linear',
            duration: TIMING.BOOT_SCENE.CREATE_PRESS_LABEL_DURATION_MS,
        });
        this._launchPressLabelCTA(label, clickArea);
    }

    _launchPressLabelCTA(label, clickArea) {
        bindContinueKeys(this, () => this._click());
        clickArea.setInteractive();
        clickArea.once(INPUT_EVENTS.POINTERDOWN, () => this._click());

        this.tweens.add({
            targets: label,
            scale: 1.05,
            alpha: 1,
            ease: 'Linear',
            duration: TIMING.BOOT_SCENE.LAUNCH_PRESS_LABEL_CTA_DURATION_MS,
            repeat: -1,
            yoyo: true,
        });
    }

    _click() {
        if (desktop) requestGameFullscreen(this.scale);
        this._playClick();
        this.scene.start(SCENE_NAMES.DISCLAIMER);
    }
}
