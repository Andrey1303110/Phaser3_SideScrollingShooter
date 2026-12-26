import { FPS_LIMITS } from '../frameRate';
import { StorageService } from '../StorageService';
import { desktop, androidTV } from '../platform';
import languageCatalog from '../../assets/texts/languages.json';
import { refreshDragonAppearance } from '../dragonAppearance';
import { INPUT_EVENTS, LIFECYCLE_EVENTS, TEXT_KEYS } from '../identifiers';
import { CommonScene } from './CommonScene';
import { MOVEMENT_CONTROL_MODES, SCENE_NAMES } from '../constants';
import { screenData } from '../Utils';
import { UI, uiText, createButton, createBackArrow } from '../ui';
import { onViewportResize, RENDER_SCALE } from '../viewport';

export class SettingsScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.SETTINGS);
    }

    create() {
        this._fpsWarning = false;
        this._confirmingReset = false;
        this._choosingMovement = false;
        this._changingLanguage = false;
        this._status = StorageService.dirty ? this._getText('NOT_SAVED') : '';
        this._render();
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, () => this._render()));
    }

    _onReturnButtonClick() {
        if (this.model.highGraphics !== (RENDER_SCALE > 1)) {
            StorageService.flush();
            if (!StorageService.dirty) {
                window.location.reload();
                return;
            }
        }
        super._onReturnButtonClick();
    }

    _render() {
        this.children.removeAll(true);
        this._createBg();
        this.add.rectangle(screenData.width / 2, screenData.height / 2,
            screenData.width, screenData.height, 0x102323, 0.88);
        const width = Math.min(1020, screenData.width - 32);
        const height = Math.min(680, screenData.height - 24);
        const x = (screenData.left + screenData.right) / 2;
        const y = (screenData.top + screenData.bottom) / 2;
        const left = x - width / 2;
        const top = y - height / 2;
        this._panel = { x, y, width, height };
        const panel = this.add.graphics();
        panel.fillStyle(UI.colors.panel, 0.98).lineStyle(1.5, UI.colors.border)
            .fillRoundedRect(left, top, width, height, UI.panelRadius)
            .strokeRoundedRect(left, top, width, height, UI.panelRadius);
        this.add.text(left + 101, top + 47, this._getText(TEXT_KEYS.TITLE), {
            ...uiText(UI.type.title),
        }).setOrigin(0, 0.5);
        this._backButton = createBackArrow(this, {
            x: left + 49, y: top + 47,
            canPress: () => !this._changingLanguage && !this._hasDialog,
        });

        const columnWidth = (width - 56) / 2;
        const columnX = [left + UI.padding, left + width / 2 + 12];
        const footerY = top + height - 48;
        const firstRow = top + 95;
        const rowHeight = (footerY - 49 - firstRow) / 5;
        const rowY = index => {
            return firstRow + (index + 0.5) * rowHeight;
        };
        this._controlHeight = Math.min(76, rowHeight - 9);
        panel.lineStyle(1, UI.colors.border, 0.48)
            .lineBetween(left + 16, firstRow, left + width - 16, firstRow)
            .lineBetween(left + 16, footerY - 43, left + width - 16, footerY - 43);
        const generalRowHeight = rowHeight * 4 / 5;
        const controlHeight = this._controlHeight;
        this._controlHeight = generalRowHeight - 9;
        this._renderGeneralSettings(columnX[0], columnWidth, i => firstRow + (i + 0.5) * generalRowHeight);
        this._controlHeight = controlHeight;
        this._renderControlSettings(columnX[1], columnWidth, rowY);
        const effects = this._getText('EFFECTS');
        const keys = desktop || androidTV || typeof navigator.vibrate !== 'function' ? ['shake', 'damageFx'] : ['shake', 'vibration', 'damageFx'];
        const slot = (width - 44) / keys.length;
        keys.forEach((key, i) => {
            const active = this.model[key];
            this._button(left + 16 + slot * (i + 0.5), rowY(4), slot - 6,
                effects[key] + ' · ' + this._getText(active ? TEXT_KEYS.ON : TEXT_KEYS.OFF), () => {
                    this.model[key] = !active;
                    StorageService.set(key, !active);
                    this._render();
                }, active ? 'primary' : 'secondary');
        });
        this._renderFooter(columnX, columnWidth, footerY);
        if (this._confirmingReset || this._fpsWarning) {
            this._createMessageDialog();
        }
        else if (this._choosingMovement) {
            this._createMovementDialog();
        }
    }

    get _hasDialog() {
        return this._fpsWarning || this._confirmingReset || this._choosingMovement;
    }

    _renderGeneralSettings(left, width, rowY) {
        this._soundButton = this._toggleRow(left, rowY(0), width, TEXT_KEYS.SOUND, this.model.soundEnabled,
            () => this._toggleSound());
        this._fpsButton = this._toggleRow(left, rowY(1), width, TEXT_KEYS.FPS, this.model.showFPS, () => {
            this.model.setShowFPS(!this.model.showFPS);
            this._status = this._saveStatus();
            this._render();
        });
        const steps = FPS_LIMITS.length - 1;
        const limitAt = value => FPS_LIMITS[Math.round(value * steps)];
        this._fpsSlider = this._createSlider(left, rowY(2), width, TEXT_KEYS.FPS_LIMIT,
            FPS_LIMITS.indexOf(this.model.fpsLimit) / steps, value => {
                const limit = limitAt(value);
                if (limit === this.model.fpsLimit) return;
                this.model.setFpsLimit(limit);
                if (limit === 0 || limit > 60) {
                    this._fpsWarning = true;
                    this._render();
                }
            }, {
                steps,
                format: value => limitAt(value) || this._getText(TEXT_KEYS.FPS_UNLIMITED),
                commitOnRelease: true,
            });
        this._drawSettingLabel(left, rowY(3), width, TEXT_KEYS.LANGUAGE);

        const gap = 4;
        const languages = languageCatalog.languages;
        const controlsWidth = width * 0.56;
        const buttonWidth = (controlsWidth - (languages.length - 1) * gap) / languages.length;
        this._languageButtons = {};
        for (const [index, { id, short }] of languages.entries()) {
            const x = left + width - controlsWidth + (buttonWidth + gap) * index + buttonWidth / 2;
            this._languageButtons[id] = this._button(x, rowY(3), buttonWidth, short,
                () => this._changeLanguage(id), this.model.lang === id ? 'primary' : 'secondary');
        }
        this._graphicsSlider = this._createSlider(left, rowY(4), width, TEXT_KEYS.GRAPHICS_QUALITY,
            Number(this.model.highGraphics), value => this.model.setHighGraphics(Boolean(value)),
            { endpoints: [this._getText(TEXT_KEYS.GRAPHICS_STANDARD), this._getText(TEXT_KEYS.GRAPHICS_HIGH)] });
    }

    _renderControlSettings(left, width, rowY) {
        this._autoFireButton = this._toggleRow(left, rowY(0), width, TEXT_KEYS.AUTO_FIRE, this.model.autoFireEnabled, () => {
            this.model.setAutoFireEnabled(!this.model.autoFireEnabled);
            this._status = this._saveStatus();
            this._render();
        });
        if (desktop || androidTV) {
            const bindings = this._getText(androidTV ? 'TV_BINDINGS' : 'PC_BINDINGS');
            bindings.forEach(([action, shortcut], index) => {
                const y = rowY(index + 1);
                this.add.text(left, y, action, uiText(22)).setOrigin(0, 0.5);
                this.add.text(left + width, y, shortcut, uiText(22, UI.colors.accent)).setOrigin(1, 0.5);
            });
            return;
        }
        const mode = this.model.movementControl;
        const buttonWidth = width * 0.56;
        this._drawSettingLabel(left, rowY(1), width, TEXT_KEYS.MOVEMENT_CONTROL);
        this._button(left + width - buttonWidth / 2, rowY(1), buttonWidth,
            this._getText(`MOVEMENT_${mode.toUpperCase()}`) + ' ▾', () => {
                this._choosingMovement = true;
                this._render();
            }, 'primary');
        this._opacitySliders = {
            joystick: this._createSlider(left, rowY(2), width,
                TEXT_KEYS.JOYSTICK_OPACITY, this.model.joystickOpacity, value => this.model.setJoystickOpacity(value), { minimum: 0.1 }),
            fire: this._createSlider(left, rowY(3), width,
                TEXT_KEYS.FIRE_BUTTON_OPACITY, this.model.fireButtonOpacity, value => this.model.setFireButtonOpacity(value), { minimum: 0.1, disabled: this.model.autoFireEnabled }),
        };
    }

    _saveStatus() {
        return StorageService.dirty ? this._getText('NOT_SAVED') : this._getText(TEXT_KEYS.SAVED);
    }

    _toggleRow(x, y, width, label, active, onPress) {
        this._drawSettingLabel(x, y, width, label);
        const buttonWidth = width * 0.56;
        return this._button(x + width - buttonWidth / 2, y, buttonWidth,
            this._getText(active ? TEXT_KEYS.ON : TEXT_KEYS.OFF), onPress, active ? 'primary' : 'secondary');
    }

    _drawSettingLabel(x, y, width, key) {
        this.add.text(x, y, this._getText(key), {
            ...uiText(22), wordWrap: { width: width * 0.44 - 8 },
        }).setOrigin(0, 0.5);
    }

    _renderFooter([leftColumn, rightColumn], columnWidth, footerY) {
        const { x, y, width, height } = this._panel;
        this.add.text(leftColumn, footerY, this._getText(TEXT_KEYS.PROGRESS), uiText()).setOrigin(0, 0.5);
        this._resetButton = this._button(rightColumn + columnWidth / 2, footerY, columnWidth,
            this._getText(TEXT_KEYS.RESET), () => {
                this._confirmingReset = true;
                this._render();
            }, 'danger');
        this._statusText = this.add.text(x + width / 2 - 16, y - height / 2 + 47, this._status, {
            ...uiText(UI.type.caption, UI.colors.accent),
        }).setOrigin(1, 0.5);
    }

    _createSlider(x, y, width, textKey, value, onChange, options = {}) {
        const { endpoints, steps = endpoints ? 1 : 100, format, commitOnRelease, minimum = 0, disabled = false } = options;
        const title = this.add.text(x, y - 25, this._getText(textKey), {
            ...uiText(21), wordWrap: { width: endpoints ? width : width - 60 },
        });
        if (endpoints) title.setScale(Math.min(1, 30 / title.height));
        const valueText = endpoints ? null : this.add.text(x + width, y - 25, '', uiText(21, UI.colors.accent))
            .setOrigin(1, 0);
        const trackY = y + 16;
        const labels = (endpoints ?? []).map((label, index) =>
            this.add.text(x + index * width, trackY, label, uiText(19)).setOrigin(index, 0.5));
        const trackX = x + (labels[0] ? labels[0].width + 22 : 10);
        const trackEnd = x + width - (labels[1] ? labels[1].width + 22 : 10);
        const trackWidth = trackEnd - trackX;
        const track = this.add.graphics();
        const thumb = this.add.circle(0, trackY, 12, 0xe4c284).setStrokeStyle(1, 0xffe3aa);
        const draw = () => {
            track.clear().fillStyle(0x102827)
                .fillRoundedRect(trackX, trackY - 3, trackWidth, 6, 3);
            if (value > minimum) {
                track.fillStyle(0x78b796)
                    .fillRoundedRect(trackX, trackY - 3, trackWidth * (value - minimum) / (1 - minimum), 6, 3);
            }
            thumb.x = trackX + trackWidth * (value - minimum) / (1 - minimum);
            valueText?.setText(format ? format(value) : `${Math.round(value * 100)}%`);
            labels.forEach((label, index) => label.setColor(index === value ? UI.colors.accent : UI.colors.muted));
        };
        const hitArea = this.add.zone(x + width / 2, y + 1, width, this._controlHeight)
            .setInteractive({ useHandCursor: true });
        this.input.setDraggable(hitArea);
        const update = pointer => {
            if (this._changingLanguage || this._hasDialog) {
                return;
            }
            const next = Math.round((minimum + Phaser.Math.Clamp((pointer.worldX - trackX) / trackWidth, 0, 1) * (1 - minimum)) * steps) / steps;
            if (next === value) {
                return;
            }
            value = next;
            draw();
            if (!commitOnRelease) onChange(value);
            this._status = this._saveStatus();
            this._statusText.setText(this._status);
        };
        hitArea.on(INPUT_EVENTS.POINTERDOWN, update);
        hitArea.on(INPUT_EVENTS.DRAG, update);
        if (commitOnRelease) {
            const commit = () => {
                if (!this._hasDialog && !this._changingLanguage) {
                    onChange(value);
                    this._statusText?.setText(this._saveStatus());
                }
            };
            hitArea.on(INPUT_EVENTS.DRAGEND, commit);
            hitArea.on(INPUT_EVENTS.POINTERUP, commit);
        }
        draw();
        if (disabled) {
            hitArea.disableInteractive();
            [title, track, thumb, valueText, ...labels].filter(Boolean).forEach(item => item.setAlpha(0.4));
        }
        return { hitArea, thumb, valueText };
    }

    _button(x, y, width, text, action, variant, parent) {
        return createButton(this, {
            x, y, width, height: parent ? 76 : this._controlHeight,
            text, parent, variant, fontSize: 24,
            canPress: () => !this._changingLanguage && (!this._hasDialog || Boolean(parent)),
            onPress: () => {
                this._playClick();
                action();
            },
        });
    }

    _toggleSound() {
        this.model.setSoundEnabled(!this.model.soundEnabled);
        this.sound.mute = !this.model.soundEnabled;
        this._status = this._saveStatus();
        this._render();
    }

    _changeLanguage(lang) {
        if (lang === this.model.lang) {
            return;
        }
        this._changingLanguage = true;
        this.model.setLang(lang);
        this.scene.start(SCENE_NAMES.PRELOAD, { returnTo: SCENE_NAMES.SETTINGS });
    }

    _createMovementDialog() {
        const { x, y } = this._panel;
        const width = Math.min(this._panel.width, 520);
        const height = 426;
        const top = y - height / 2;
        const layer = this.add.container().setDepth(10);
        const close = () => {
            this._choosingMovement = false;
            this._render();
        };
        const cover = this.add.rectangle(x, y, screenData.width, screenData.height, 0x101c21, 0.75)
            .setInteractive();
        cover.on(INPUT_EVENTS.POINTERUP, close);
        const panel = this.add.graphics().fillStyle(UI.colors.panel).lineStyle(1.5, UI.colors.border)
            .fillRoundedRect(x - width / 2, top, width, height, UI.panelRadius)
            .strokeRoundedRect(x - width / 2, top, width, height, UI.panelRadius);
        const title = this.add.text(x, top + 33, this._getText(TEXT_KEYS.MOVEMENT_CONTROL),
            uiText(UI.type.section)).setOrigin(0.5);
        layer.add([cover, panel, this.add.zone(x, y, width, height).setInteractive(), title]);

        MOVEMENT_CONTROL_MODES.forEach((mode, index) => {
            const selected = mode === this.model.movementControl;
            const label = this._getText(`MOVEMENT_${mode.toUpperCase()}`);
            this._button(x, top + 96 + index * 85, width - 32, selected ? '✓ ' + label : label, () => {
                if (!selected) {
                    this.model.setMovementControl(mode);
                    this._status = this._saveStatus();
                }
                close();
            }, selected ? 'primary' : 'secondary', layer);
        });
        this._button(x, top + 364, width - 32, this._getText(TEXT_KEYS.CANCEL), close, 'secondary', layer);
    }

    _createMessageDialog() {
        const { x, y } = this._panel;
        const width = Math.min(this._panel.width, 650);
        const layer = this.add.container().setDepth(10);
        const cover = this.add.rectangle(x, y, screenData.width, screenData.height, 0x101c21, 0.75)
            .setInteractive();
        const background = this.add.graphics().fillStyle(UI.colors.panel)
            .fillRoundedRect(x - width / 2, y - 148, width, 296, UI.panelRadius);
        const title = this.add.text(x, y - 109, this._getText(this._fpsWarning ? TEXT_KEYS.FPS_LIMIT : TEXT_KEYS.CONFIRM_TITLE), {
            ...uiText(UI.type.title), fontStyle: 'bold',
        }).setOrigin(0.5);
        const message = this.add.text(x, y - 65, this._getText(this._fpsWarning ? TEXT_KEYS.FPS_WARNING : TEXT_KEYS.CONFIRM_BODY), {
            ...uiText(24), align: 'center',
            wordWrap: { width: width - 40 },
        }).setOrigin(0.5, 0);
        layer.add([cover, background, title, message]);
        if (this._fpsWarning) {
            this._button(x, y + 88, width / 2, this._getText('OK'), () => {
                this._fpsWarning = false;
                this._render();
            }, 'primary', layer);
            return;
        }
        const buttonWidth = (width - 52) / 2;
        this._cancelButton = this._button(x - (buttonWidth + 12) / 2, y + 88,
            buttonWidth, this._getText(TEXT_KEYS.CANCEL), () => {
                this._confirmingReset = false;
                this._render();
            }, 'secondary', layer);
        this._confirmButton = this._button(x + (buttonWidth + 12) / 2, y + 88,
            buttonWidth, this._getText(TEXT_KEYS.RESET), () => {
                this.model.resetProgress();
                refreshDragonAppearance(this);
                this._confirmingReset = false;
                this._status = (StorageService.dirty ? this._getText('NOT_SAVED') : this._getText(TEXT_KEYS.RESET_DONE));
                this._render();
            }, 'danger', layer);
    }
}
