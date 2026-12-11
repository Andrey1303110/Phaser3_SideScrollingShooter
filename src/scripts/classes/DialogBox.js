import { TIMING } from '../timing';
import { TEXTURE_KEYS } from '../identifiers';
import { tweenPromise } from '../Utils';
import { UI, uiText, createButton } from '../ui';
import { DEPTH_LAYERS } from '../constants';
import { DESIGN_WIDTH, onViewportResize, screenData } from '../viewport';

export class DialogBox extends Phaser.GameObjects.Container {
    constructor(scene, { image, text }) {
        super(scene);
        scene.add.existing(this);
        this.setDepth(DEPTH_LAYERS.DIALOGUES);
        this.slide = -1;
        this.skipped = new Promise(resolve => {
            this._resolveSkip = resolve;
        });

        this._bg = scene.add.graphics();
        this._person = scene.add.image(91, 0, image).setDisplaySize(150, 150).setOrigin(0.5, 1);
        this._text = scene.add.text(178, 0, text, { ...uiText(UI.type.dialogue), lineSpacing: 5 }).setOrigin(0, 0.5);
        this.add([this._bg, this._person, this._text]);
        this._skipControl = createButton(scene, {
            parent: this, x: 0, y: 0, width: UI.dialogueButtonSize, height: UI.dialogueButtonSize,
            text: '', enabled: false, onPress: () => {
                this._resolveSkip();
                scene.sounds.click.play({ volume: 0.3 });
            },
        });
        this._skipButton = this._skipControl.root.setAlpha(0);
        this._skipButton.add(scene.add.image(0, 0, TEXTURE_KEYS.NEXT).setDisplaySize(36, 36));
        this._layout();
        this.once(Phaser.GameObjects.Events.DESTROY, onViewportResize(scene, () => this._layout()));
    }

    _layout() {
        const width = Math.min(DESIGN_WIDTH, screenData.width) - 24;
        this._text.setWordWrapWidth(width - this._text.x - 124, true);
        const height = Math.max(190, this._text.height + 32);
        this._bg.clear().fillStyle(UI.colors.panel, 0.98).fillRoundedRect(0, 0, width, height, UI.panelRadius);
        this._text.setY(height / 2);
        this._person.setY(height);
        this._skipButton.setPosition(width - 60, height - 60);
        this._left = (screenData.width - width) / 2;
        this.setY(screenData.bottom - height - 12);
        this._position();
    }

    _position() {
        this.setX(this._left + this.slide * screenData.width);
    }

    async showEnter() {
        await Promise.all([
            tweenPromise(this.scene, {
                targets: this, slide: 0, ease: 'Cubic.easeOut', onUpdate: () => this._position(),
                duration: TIMING.DIALOG_BOX.SHOW_ENTER_DURATION_MS,
            }),
            tweenPromise(this.scene, {
                targets: this._skipButton, alpha: 1, ease: 'Power1',
                duration: TIMING.DIALOG_BOX.SHOW_SKIP_BUTTON_DURATION_MS,
            }),
        ]);
        this._skipControl.setEnabled(true);
    }

    async showExit() {
        this._skipControl.setEnabled(false);
        await Promise.all([
            tweenPromise(this.scene, {
                targets: this, slide: -1, ease: 'Cubic.easeIn', onUpdate: () => this._position(),
                duration: TIMING.DIALOG_BOX.SHOW_EXIT_DURATION_MS,
            }),
            tweenPromise(this.scene, {
                targets: this._skipButton, alpha: 0, ease: 'Power1',
                duration: TIMING.DIALOG_BOX.HIDE_SKIP_BUTTON_DURATION_MS,
            }),
        ]);
        this.destroy();
    }
}
