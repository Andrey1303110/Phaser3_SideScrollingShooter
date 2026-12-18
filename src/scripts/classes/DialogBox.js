import { TIMING } from '../timing';
import { TEXTURE_KEYS } from '../identifiers';
import { tweenPromise } from '../Utils';
import { UI, uiText, createButton } from '../ui';
import { getUiLayout } from '../uiConfig';
import { DEPTH_LAYERS } from '../constants';
import { onViewportResize, screenData } from '../viewport';

export class DialogBox extends Phaser.GameObjects.Container {
    constructor(scene, { image, text, f16After }, [name, role] = ['', '']) {
        super(scene);
        scene.add.existing(this);
        this.setDepth(DEPTH_LAYERS.DIALOGUES);
        this.slide = -1;
        this.skipped = new Promise(resolve => {
            this._resolveSkip = resolve;
        });

        this._bg = scene.add.graphics();
        const language = scene.model.lang;
        this._style = getUiLayout('dialogue', language);
        const { speaker, body, skip } = this._style;
        this._pilot = f16After !== undefined;
        this._person = scene.add.image(0, 0, this._pilot ? TEXTURE_KEYS.ALLIED_F16 : image).setOrigin(0.5, 1);
        this._name = scene.add.text(0, 0, name, uiText(speaker.nameFontSize, UI.colors.accent, language));
        this._role = scene.add.text(0, 0, role, uiText(speaker.roleFontSize, UI.colors.muted, language));
        this._text = scene.add.text(0, 0, text, { ...uiText(body.fontSize, UI.colors.text, language), lineSpacing: body.lineSpacing });
        this.add([this._bg, this._person, this._name, this._role, this._text]);
        this._skipControl = createButton(scene, {
            parent: this, x: 0, y: 0, width: skip.width, height: skip.height,
            text: '', enabled: false, onPress: () => {
                this._resolveSkip();
                scene._playClick();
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
        const { panel, portrait, speaker, body, skip } = this._style;
        const { margin, padding } = panel;
        const width = Math.min(panel.maxWidth, screenData.width - 2 * margin);
        const portraitSize = Math.min(portrait.maxSize, Math.round(width * portrait.widthRatio));
        const portraitX = padding + portrait.offsetX;
        const nameX = portraitX + portraitSize + speaker.gapFromPortrait;
        const skipLeft = width - skip.right - skip.width;
        const nameWidth = Math.max(1, skipLeft - nameX - speaker.gapFromButton);
        this._name.setWordWrapWidth(nameWidth, true);
        this._role.setWordWrapWidth(nameWidth, true);

        const speakerHeight = this._name.height + speaker.roleGap + this._role.height;
        const headerHeight = Math.max(skip.top + skip.height + padding,
            Math.max(portraitSize, speakerHeight + 2 * Math.abs(speaker.offsetY)) + 2 * padding);
        const nameY = (headerHeight - speakerHeight) / 2 + speaker.offsetY;
        const portraitY = (headerHeight - portraitSize) / 2;
        const portraitDisplaySize = Math.round(portraitSize * portrait.scale);
        this._person.setDisplaySize(portraitDisplaySize, portraitDisplaySize)
            .setPosition(portraitX + portraitSize / 2, portraitY + portraitSize + portrait.offsetY);
        if (this._pilot) {
            this._person.setOrigin(0.5).setScale(portraitSize / this._person.width);
            this._person.y = portraitY + portraitSize / 2;
        }
        this._name.setPosition(nameX, nameY);
        this._role.setPosition(nameX, nameY + this._name.height + speaker.roleGap);
        this._skipButton.setPosition(skipLeft + skip.width / 2, skip.top + skip.height / 2);

        const textTop = headerHeight + body.gap;
        this._text.setPosition(padding, textTop).setWordWrapWidth(width - 2 * padding, true);
        const maxTextHeight = screenData.height - margin * 2 - textTop - padding;
        let fontSize = body.fontSize;
        this._text.setFontSize(fontSize);
        while (this._text.height > maxTextHeight && fontSize > body.minFontSize) {
            this._text.setFontSize(--fontSize);
        }
        const height = textTop + this._text.height + padding;
        this._bg.clear().fillStyle(UI.colors.panel, 0.99)
            .fillRoundedRect(0, 0, width, height, UI.panelRadius)
            .fillStyle(0x142a29)
            .fillRoundedRect(0, 0, width, headerHeight, { tl: UI.panelRadius, tr: UI.panelRadius, bl: 0, br: 0 })
            .fillStyle(0x102322)
            .fillRoundedRect(portraitX, portraitY, portraitSize, portraitSize, UI.radius)
            .lineStyle(2, 0xe4c284, 0.45)
            .strokeRoundedRect(portraitX, portraitY, portraitSize, portraitSize, UI.radius)
            .lineBetween(padding, headerHeight, width - padding, headerHeight)
            .lineStyle(2, UI.colors.border)
            .strokeRoundedRect(0, 0, width, height, UI.panelRadius);
        this.setSize(width, height);
        this._left = screenData.left + (screenData.width - width) / 2 + panel.offsetX;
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
