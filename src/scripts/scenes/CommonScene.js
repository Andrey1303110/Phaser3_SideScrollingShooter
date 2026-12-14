import { SPRITES, configureCamera, onViewportResize, screenData } from '../viewport';
import { StorageService } from '../StorageService';
import { LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS } from '../identifiers';
import { SCENE_NAMES } from '../constants';
import { GameModel } from '../GameModel';
import { getSceneTexts } from '../Utils';
import { createBackArrow } from '../ui';
import { AssetLoadReport } from '../classes/AssetLoadReport';

export class CommonScene extends Phaser.Scene {
    constructor(name) {
        super(name);

        this.name = name;
        this.model = GameModel.getInstance();
    }

    init() {
        configureCamera(this);
        this.sound.mute = !this.model.soundEnabled;
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            Object.values(this.sounds ?? {}).forEach(sound => sound.destroy());
            this.sounds = null;
        });
        this._createTranslations();
        this.events.once(Phaser.Scenes.Events.CREATE, () => {
            const checkSave = () => {
                StorageService.flush();
                if (StorageService.dirty && !this._warning?.active) {
                    const warning = this.model.lang === 'ukr' ? 'Прогрес зберігається лише до закриття гри'
                        : 'Progress is saved only until you close the game';
                    this._warning = this.add.text(screenData.width / 2, screenData.top + 2, warning,
                        { fontSize: 18, backgroundColor: '#6f2420', padding: { x: 10, y: 4 } })
                        .setOrigin(0.5, 0).setDepth(99999);
                } else if (!StorageService.dirty && this._warning?.active) {
                    this._warning.destroy();
                }
            };
            checkSave();
            this.time.addEvent({ delay: 3000, loop: true, callback: checkSave });
            if ([SCENE_NAMES.CAMPAIGN, SCENE_NAMES.SETTINGS, SCENE_NAMES.UPGRADE, SCENE_NAMES.ACHIEVEMENTS,
                SCENE_NAMES.MAIN_MENU].includes(this.name)) this.cameras.main.fadeIn(200);
        });
    }

    preload() {
        this._watchAssetLoading();
        this.load.image(TEXTURE_KEYS.BG, SPRITES + 'bg.png');
    }

    _watchAssetLoading() {
        this._assetLoadReport = new AssetLoadReport(this);
    }

    _playClick() {
        this._playTransitionSound(SOUND_KEYS.CLICK, { volume: 0.3 });
    }

    _playTransitionSound(key, config) {
        // These one-shot cues belong to the global sound manager, not the
        // scene's sounds collection, so scene shutdown cannot cut them short.
        const sound = this.sound.add(key);
        sound.once(Phaser.Sound.Events.COMPLETE, sound.destroy, sound);
        if (!sound.play(config)) {
            sound.destroy();
        }
        return sound;
    }

    _createBg() {
        return this._coverViewport(TEXTURE_KEYS.BG)
            .setAlpha(0.925)
            .setInteractive();
    }

    _coverViewport(texture) {
        const image = this.add.image(0, 0, texture);
        const layout = () => {
            const { width, height } = screenData;
            image.setPosition(width / 2, height / 2)
                .setScale(Math.max(width / image.width, height / image.height));
        };
        layout();
        image.once(Phaser.GameObjects.Events.DESTROY, onViewportResize(this, layout));
        return image;
    }

    _createReturnButton(options) {
        this._backButton = createBackArrow(this, options);
    }

    _onReturnButtonClick() {
        this.scene.start(SCENE_NAMES.MAIN_MENU);
        this._playClick();
    }

    _createTranslations() {
        this._translationTexts = getSceneTexts(this);
    }

    _getText(key) {
        return this._translationTexts[key];
    }
}
