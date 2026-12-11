import { TIMING } from '../timing';
import { tweenPromise } from '../Utils';
import { UI, uiText, createButton } from '../ui';
import { DEPTH_LAYERS } from '../constants';
import { onViewportResize, screenData } from '../viewport';

export class DialogBox extends Phaser.GameObjects.Container {
    constructor(scene, { image, text }, [name, role] = ['', '']) {
        super(scene);
        scene.add.existing(this);
        this.setDepth(DEPTH_LAYERS.DIALOGUES);
        this.slide = -1;
        this.skipped = new Promise(resolve => {
            this._resolveSkip = resolve;
        });

        this._bg = scene.add.graphics();
        this._person = scene.add.image(0, 0, image).setOrigin(0.5, 1);
        this._name = scene.add.text(0, 0, name, uiText(55, UI.colors.accent));
        this._role = scene.add.text(0, 0, role, uiText(34, UI.colors.muted));
        this._text = scene.add.text(0, 0, text, { ...uiText(UI.type.dialogue), lineSpacing: 6 });
        this.add([this._bg, this._person, this._name, this._role, this._text]);
        this._skipControl = createButton(scene, {
            parent: this, x: 0, y: 0, width: UI.dialogueButtonSize, height: UI.dialogueButtonSize,
            text: '', enabled: false, onPress: () => {
                this._resolveSkip();
                scene.sounds.click.play({ volume: 0.3 });
            },
        });
        this._skipButton = this._skipControl.root.setAlpha(0);
        const arrow = scene.add.graphics().lineStyle(5, 0xe4c284)
            .beginPath().moveTo(-18, 0).lineTo(17, 0)
            .moveTo(3, -14).lineTo(17, 0).lineTo(3, 14).strokePath();
        this._skipButton.add(arrow);
        this._layout();
        this.once(Phaser.GameObjects.Events.DESTROY, onViewportResize(scene, () => this._layout()));
    }

    _layout() {
        const margin = 20;
        const padding = 24;
        const buttonSize = UI.dialogueButtonSize;
        const width = Math.min(1490, screenData.width - 2 * margin);
        const portraitSize = Math.min(156, Math.round(width * 0.17));
        const nameX = padding * 2 + portraitSize;
        const nameWidth = width - nameX - buttonSize - 2 * padding;
        this._name.setWordWrapWidth(nameWidth, true);
        this._role.setWordWrapWidth(nameWidth, true);

        const roleGap = 4;
        const headerHeight = Math.max(portraitSize, buttonSize, this._name.height + roleGap + this._role.height) + 2 * padding;
        const nameY = (headerHeight - this._name.height - roleGap - this._role.height) / 2;
        const portraitY = (headerHeight - portraitSize) / 2;
        const portraitDisplaySize = Math.round(portraitSize * 1.22);
        this._person.setDisplaySize(portraitDisplaySize, portraitDisplaySize)
            .setPosition(padding + portraitSize / 2, portraitY + portraitSize - 3);
        this._name.setPosition(nameX, nameY);
        this._role.setPosition(nameX, nameY + this._name.height + roleGap);
        this._skipButton.setPosition(width - padding - buttonSize / 2, padding + buttonSize / 2);

        const textTop = headerHeight + padding;
        this._text.setPosition(padding, textTop).setWordWrapWidth(width - 2 * padding, true);
        const maxTextHeight = screenData.height - margin * 2 - textTop - padding;
        let fontSize = UI.type.dialogue;
        this._text.setFontSize(fontSize);
        while (this._text.height > maxTextHeight && fontSize > 20) {
            this._text.setFontSize(--fontSize);
        }
        const height = textTop + this._text.height + padding;
        this._bg.clear().fillStyle(UI.colors.panel, 0.99)
            .fillRoundedRect(0, 0, width, height, UI.panelRadius)
            .fillStyle(0x142a29)
            .fillRoundedRect(0, 0, width, headerHeight, { tl: UI.panelRadius, tr: UI.panelRadius, bl: 0, br: 0 })
            .fillStyle(0x102322)
            .fillRoundedRect(padding, portraitY, portraitSize, portraitSize, UI.radius)
            .lineStyle(2, 0xe4c284, 0.45)
            .strokeRoundedRect(padding, portraitY, portraitSize, portraitSize, UI.radius)
            .lineBetween(padding, headerHeight, width - padding, headerHeight)
            .lineStyle(2, UI.colors.border)
            .strokeRoundedRect(0, 0, width, height, UI.panelRadius);
        this.setSize(width, height);
        this._left = (screenData.width - width) / 2;
        this.setY(screenData.bottom - height - margin);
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
