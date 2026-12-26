import { missilePreview } from '../prefabs/groundMissileArt';
import { prepareBattleArt } from '../battleArt';
import { AircraftEngines } from '../prefabs/AircraftEngines';
import { drawF16Exhaust, updateF16Exhaust } from '../prefabs/f16Exhaust';
import { HelicopterRotors } from '../prefabs/HelicopterRotors';
import { FlightSway } from '../prefabs/FlightSway';
import { desktop, androidTV } from '../platform';
import { RENDER_SCALE, onViewportResize } from '../viewport';
import { INPUT_EVENTS, LIFECYCLE_EVENTS, TEXT_KEYS } from '../identifiers';
import { CommonScene } from './CommonScene';
import { CAMPAIGN_LEVELS, ENEMIES, F16_SUPPORT, SCENE_NAMES, UPGRADE_MULTIPLIER } from '../constants';
import { screenData } from '../Utils';
import { UI, uiText, createButton, createPageArrow, createBackArrow } from '../ui';
import { INFO_CATALOGS } from './components/infoCatalog';

const SECTIONS = [TEXT_KEYS.ABOUT, TEXT_KEYS.CONTROLS, TEXT_KEYS.MODES, TEXT_KEYS.UPGRADES, 'ENEMIES', 'MISSILES', 'ALLIES'];
const COLORS = { ink: UI.colors.text, muted: UI.colors.muted };

export class InfoScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.INFO);
    }

    _createBg() {
        super._createBg();
        this.add.rectangle(screenData.width / 2, screenData.height / 2,
            screenData.width, screenData.height, 0x102323, 0.88);
    }

    create() {
        prepareBattleArt(this.textures);
        this._createBg();
        this._selectedSection = 0;
        this._createLayout();
        this._showSection(0);
        this._setupKeyboard();
        this._setupTouch();
        const resize = () => {
            this._gesture = null;
            this._content.clearMask(true);
            this.children.removeAll(true);
            this._createBg();
            this._createLayout();
            this._showSection(this._selectedSection);
        };
        const unsubscribe = onViewportResize(this, resize);
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            unsubscribe();
            this._content.clearMask(true);
        });
    }

    _createLayout() {
        const width = Math.min(screenData.width - 40, 960);
        const height = screenData.height - 20;
        const left = (screenData.left + screenData.right - width) / 2;
        const top = screenData.top + 10;
        const padding = UI.padding;
        this.add.graphics().fillStyle(UI.colors.panel, 0.98).lineStyle(1, UI.colors.border)
            .fillRoundedRect(left, top, width, height, UI.panelRadius)
            .strokeRoundedRect(left, top, width, height, UI.panelRadius);

        this.add.text(left + 101, top + 45, this._getText(TEXT_KEYS.TITLE), {
            ...uiText(UI.type.title),
            wordWrap: { width: width - 125 },
        }).setOrigin(0, 0.5);

        this._backButton = createBackArrow(this, { x: left + 49, y: top + 45 });

        const buttonHeight = 68;
        const tabsTop = top + 93;
        const footerY = top + height - buttonHeight / 2 - 8;
        const contentTop = tabsTop + buttonHeight + 16;
        this._createTabs({ x: left + padding, y: tabsTop, width: width - padding * 2, buttonHeight });
        this._view = {
            x: left + padding, y: contentTop, width: width - padding * 2,
            height: footerY - buttonHeight / 2 - 12 - contentTop,
        };
        this._createScrollableContent();
        this._createSectionFooter({ left, width, padding, footerY, buttonHeight });
    }

    _createTabs({ x: left, y: tabsTop, width, buttonHeight }) {
        const tabWidth = width / SECTIONS.length;
        this._tabs = SECTIONS.map((section, index) => {
            const x = left + tabWidth * index;
            return this._createTouchButton(x + tabWidth / 2, tabsTop + buttonHeight / 2,
                tabWidth - 4, buttonHeight, this._getText(`${section}_TAB`),
                () => this._selectSection(index));
        });
    }

    _createScrollableContent() {
        this._content = this.add.container(this._view.x, this._view.y);
        const maskShape = this.add.graphics().fillStyle(0xffffff)
            .fillRect(this._view.x, this._view.y, this._view.width, this._view.height).setVisible(false);
        this._content.setMask(maskShape.createGeometryMask());
        this._heading = this.add.text(0, 0, '', {
            ...uiText(UI.type.section),
            wordWrap: { width: this._view.width - 12 },
        });
        this._body = this.add.text(0, 0, '', {
            ...uiText(), fontSize: 25, color: COLORS.ink,
            wordWrap: { width: this._view.width - 12 }, lineSpacing: 5,
        });
        this._content.add([this._heading, this._body]);
        this._cards = this.add.container();
        this._content.add(this._cards);
        this._scrollTrack = this.add.rectangle(this._view.x + this._view.width - 3,
            this._view.y, 2, this._view.height, 0xc9b896).setOrigin(0.5, 0);
        this._scrollThumb = this.add.rectangle(this._scrollTrack.x, this._view.y,
            3, 24, UI.colors.primary).setOrigin(0.5, 0);
    }

    _createSectionFooter({ left, width, padding, footerY, buttonHeight }) {
        for (const direction of [-1, 1]) {
            createPageArrow(this, direction, {
                x: left + width / 2 + direction * (width / 2 - padding - buttonHeight / 2),
                y: footerY, width: buttonHeight, height: buttonHeight,
                onPress: () => this._selectSection((this._selectedSection + direction + SECTIONS.length) % SECTIONS.length),
            });
        }
        this._pageLabel = this.add.text(left + width / 2, footerY - 13, '', {
            ...uiText(), fontSize: 16, color: COLORS.ink,
        }).setOrigin(0.5);
        this.add.text(left + width / 2, footerY + 13, androidTV ? this._getText('TV_FOOTER') : desktop ? this._getText('PC_FOOTER') : this._getText(TEXT_KEYS.FOOTER), {
            ...uiText(), fontSize: UI.type.caption, color: COLORS.muted, align: 'center',
            wordWrap: { width: width - padding * 2 - 152 },
        }).setOrigin(0.5);
    }

    _createTouchButton(x, y, width, height, text, callback) {
        return createButton(this, { x, y, width, height, text, onPress: callback });
    }

    _selectSection(index) {
        this._playClick();
        this._showSection(index);
    }

    _showSection(index) {
        this._selectedSection = index;
        const key = SECTIONS[index];
        this._heading.setText(this._getText(`${key}_TITLE`));
        this._body.setY(this._heading.height + 14);
        const body = this._getText((desktop || androidTV) && key === TEXT_KEYS.CONTROLS ? (androidTV ? 'TV_CONTROLS_BODY' : 'PC_CONTROLS_BODY') : `${key}_BODY`)
            .replace('{levels}', CAMPAIGN_LEVELS.length)
            .replace('{percent}', UPGRADE_MULTIPLIER * 100);
        this._body.setText(['MISSILES', 'ENEMIES'].includes(key) ? body + '\n' + this._getText('DAMAGE_NOTE') : body);
        this._cards.removeAll(true);
        this._flights = [];
        this._contentHeight = this._body.y + this._body.height;
        if (INFO_CATALOGS[key]) {
            this._createCards(key);
        }
        this._maxScroll = Math.max(0, this._contentHeight - this._view.height);
        this._scrollTo(0);
        this._pageLabel.setText(`${index + 1} / ${SECTIONS.length}`);
        this._tabs.forEach((tab, i) => {
            tab.setSelected(i === index);
        });
    }

    _createCards(section) {
        const entries = INFO_CATALOGS[section];
        const width = this._view.width - 12;
        const artWidth = Math.min(205, width * 0.34);
        const textX = artWidth + 24;
        const wordWrap = { width: width - textX - 14 };
        let y = this._contentHeight + 14;
        for (const { id, texture, frame, damage, rotors, widthRatio = 1, offset = 0 } of entries) {
            const missile = section === 'MISSILES';
            const enemy = section === 'ENEMIES' && id !== 'FPV';
            const helicopter = enemy && texture === ENEMIES.HELICOPTER.texture;
            const jet = enemy && !helicopter && id !== 'TU95';
            const { name, description } = this._getText(id);
            const title = this.add.text(textX, y + 12, name, { ...uiText(25), wordWrap });
            let details = description;
            if (damage !== undefined) {
                const adjusted = Number((damage * this.model.player.defense).toFixed(2));
                let damageText = this._getText('BASE_DAMAGE')
                    .replace('{base}', damage).replace('{adjusted}', adjusted);
                if (section === 'ENEMIES') {
                    damageText = this._getText('COLLISION_DAMAGE').replace('{damage}', damageText);
                }
                details = damageText + '\n' + description;
            }
            const body = this.add.text(textX, title.y + title.height + 5, details, {
                ...uiText(20, COLORS.ink), wordWrap, lineSpacing: 4,
            });
            const height = Math.max(94, body.y + body.height + 12 - y);
            const card = this.add.graphics().fillStyle(UI.colors.border, 0.23)
                .fillRoundedRect(0, y, width, height, 12);
            const key = missile ? missilePreview(this.textures, texture) : texture;
            const center = 0.5 - offset - (jet ? 0.07 : 0);
            const art = this.add.image(12 + artWidth * center, y + height / 2, key, frame);
            const ratio = jet ? 0.82 : helicopter ? 0.88 : widthRatio;
            const scale = Math.min(artWidth * ratio / art.width, 76 / art.height);
            art.setScale(id === 'FPV' ? scale / 2 : scale);
            this._cards.add(card);
            const exhaust = id === 'F16' ? this.add.graphics() : null;
            if (exhaust) {
                drawF16Exhaust(exhaust);
                this._cards.add(exhaust);
            }
            if (jet) this._cards.add(new AircraftEngines(this, art));
            this._cards.add([art, title, body]);
            if (id === 'TU95') this._cards.add(new AircraftEngines(this, art));
            if (helicopter) {
                art.rotorConfig = ENEMIES[id]?.rotors;
                this._cards.add(new HelicopterRotors(this, art));
            }
            if (rotors) this._cards.add(rotors(this, art));
            const profile = helicopter || id === 'BLACK_HAWK' ? 'helicopter'
                : id === 'MI2' ? 'escort'
                : id === 'MIG31' || missile ? 'interceptor'
                : texture === ENEMIES.STRATEGIC_JET.texture ? 'bomber' : 'fighter';
            const sway = new FlightSway(profile);
            const tempo = id === 'FPV' ? 1.5 : 0.85 + (this._flights.length * 7 % 13) / 40;
            const strength = missile ? 0.25 : 0.55;
            const pitch = section === 'ALLIES' ? -strength : strength;
            this._flights.push({ art, exhaust, sway, tempo, baseY: art.y, strength, pitch });
            y += height + 10;
        }
        this._contentHeight = y;
    }

    update(time, delta) {
        for (const { art, exhaust, sway, tempo, baseY, strength, pitch } of this._flights) {
            sway.update(delta * tempo);
            art.y = baseY + sway.offset * strength;
            art.angle = sway.pitchDegrees * pitch;
            if (exhaust) updateF16Exhaust(art, exhaust, time, 0.9, 0, art.displayWidth / F16_SUPPORT.width);
        }
    }

    _scrollTo(offset) {
        this._scrollOffset = Math.max(0, Math.min(this._maxScroll, offset));
        this._content.y = this._view.y - this._scrollOffset;
        this._scrollTrack.setVisible(this._maxScroll > 0);
        this._scrollThumb.setVisible(this._maxScroll > 0);
        const height = Math.max(24, this._view.height * this._view.height / this._contentHeight);
        this._scrollThumb.setDisplaySize(3, Math.min(height, this._view.height));
        this._scrollThumb.y = this._view.y + (this._view.height - this._scrollThumb.displayHeight)
            * (this._maxScroll ? this._scrollOffset / this._maxScroll : 0);
    }

    _setupTouch() {
        const inside = pointer => (pointer.x / RENDER_SCALE) >= this._view.x && (pointer.x / RENDER_SCALE) <= this._view.x + this._view.width
            && (pointer.y / RENDER_SCALE) >= this._view.y && (pointer.y / RENDER_SCALE) <= this._view.y + this._view.height;
        const down = pointer => {
            if (inside(pointer)) {
                this._gesture = { id: pointer.id, x: (pointer.x / RENDER_SCALE), y: (pointer.y / RENDER_SCALE), lastY: (pointer.y / RENDER_SCALE) };
            }
        };
        const move = pointer => {
            const gesture = this._gesture;
            if (!gesture || gesture.id !== pointer.id || !pointer.isDown) {
                return;
            }
            const dx = Math.abs((pointer.x / RENDER_SCALE) - gesture.x);
            const dy = Math.abs((pointer.y / RENDER_SCALE) - gesture.y);
            if (!gesture.axis && Math.max(dx, dy) > 8) {
                gesture.axis = dx > dy ? 'x' : 'y';
            }
            if (gesture.axis === 'y') {
                this._scrollTo(this._scrollOffset + gesture.lastY - (pointer.y / RENDER_SCALE));
            }
            gesture.lastY = (pointer.y / RENDER_SCALE);
        };
        const up = pointer => {
            const gesture = this._gesture;
            if (!gesture || gesture.id !== pointer.id) {
                return;
            }
            this._gesture = null;
            const dx = (pointer.x / RENDER_SCALE) - gesture.x;
            if (gesture.axis === 'x' && Math.abs(dx) > 50) {
                this._selectSection((this._selectedSection + (dx < 0 ? 1 : SECTIONS.length - 1)) % SECTIONS.length);
            }
        };
        const cancel = () => {
            this._gesture = null;
        };
        const wheel = (pointer, objects, dx, dy) => {
            if (inside(pointer)) {
                this._scrollTo(this._scrollOffset + dy * this.scale.displayScale.y / RENDER_SCALE);
            }
        };
        this.input.on(INPUT_EVENTS.POINTERDOWN, down);
        this.input.on(INPUT_EVENTS.POINTERMOVE, move);
        this.input.on(INPUT_EVENTS.POINTERUP, up);
        this.input.on('pointerupoutside', up);
        this.input.on(INPUT_EVENTS.GAMEOUT, cancel);
        this.input.on('wheel', wheel);
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            this._gesture = null;
            this.input.off(INPUT_EVENTS.POINTERDOWN, down);
            this.input.off(INPUT_EVENTS.POINTERMOVE, move);
            this.input.off(INPUT_EVENTS.POINTERUP, up);
            this.input.off('pointerupoutside', up);
            this.input.off(INPUT_EVENTS.GAMEOUT, cancel);
            this.input.off('wheel', wheel);
        });
    }

    _setupKeyboard() {
        const keyboard = this.input.keyboard;
        if (!keyboard) {
            return;
        }
        const back = () => {
            return this._onReturnButtonClick();
        };
        const previous = () => {
            return this._showSection((this._selectedSection + SECTIONS.length - 1) % SECTIONS.length);
        };
        const next = () => {
            return this._showSection((this._selectedSection + 1) % SECTIONS.length);
        };
        keyboard.on('keydown-ESC', back);
        keyboard.on('keydown-LEFT', previous);
        keyboard.on('keydown-RIGHT', next);
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            keyboard.off('keydown-ESC', back);
            keyboard.off('keydown-LEFT', previous);
            keyboard.off('keydown-RIGHT', next);
        });
    }
}
