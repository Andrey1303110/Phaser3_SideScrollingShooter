import { startupLanguage } from '../startupLanguage';
import { SPRITES, DESIGN_WIDTH, onViewportResize } from '../viewport';
import languageCatalog from '../../assets/texts/languages.json';
import { INPUT_EVENTS, LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS } from '../identifiers';
import { uiText } from '../ui';
import { screenData } from '../Utils';
import { SCENE_NAMES } from '../constants';
import { CommonScene } from './CommonScene';

export class SetLanguageScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.SET_LANGUAGE);
    }

    preload() {
        this._watchAssetLoading();
        for (const key of [...languageCatalog.languages.map(language => language.id), TEXTURE_KEYS.COMMANDER, TEXTURE_KEYS.BG]) {
            this.load.image(key, SPRITES + '' + key + '.png');
        }
        this.load.audio(SOUND_KEYS.CLICK, './assets/sounds/click.mp3');
    }

    create() {
        if (this._assetLoadReport.show({ retry: () => this.scene.restart() })) {
            return;
        }
        this._choosing = false;
        this._render();
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, () => this._render()));
    }

    _render() {
        this._layout?.destroy();
        const root = this._layout = this.add.container();
        const { left, top, width, height, bottom } = screenData;
        const u = 4 / 3;
        const cx = left + width / 2, cy = top + height / 2;
        const vista = this.add.image(cx, cy, TEXTURE_KEYS.BG);
        vista.setScale(Math.max(width / vista.width, height / vista.height));
        const contentWidth = Math.min(width, DESIGN_WIDTH);
        const contentLeft = cx - contentWidth / 2;
        const portrait = this.add.image(contentLeft + contentWidth * 0.81, bottom, TEXTURE_KEYS.COMMANDER).setOrigin(0.5, 1);
        portrait.setScale(Math.min(480 / portrait.width, 648 / portrait.height, contentWidth * 0.5 / portrait.width));
        root.add([vista, this.add.rectangle(cx, cy, width, height, 0x0b2324, 0.44), portrait]);
        const x = contentLeft + contentWidth * 0.075, w = Math.min(contentWidth * 0.50, 510 * u);
        const label = (tx, ty, value, size, color, language, bold = false) => {
            const item = this.add.text(tx, ty, value, { ...uiText(size * u, color, language), fontStyle: bold ? 'bold' : 'normal' }).setOrigin(0, 0.5);
            root.add(item);
            return item;
        };
        root.add(this.add.rectangle(x, cy - 154 * u, 56 * u, 3 * u, 0xe2ba7e).setOrigin(0, 0.5));
        const { languages, defaultLanguage } = languageCatalog;
        const selected = languages.find(language => language.id === startupLanguage());
        const fallback = languages.find(language => language.id === defaultLanguage);
        const secondary = languages.find(language => language.id !== selected.id) ?? fallback;
        label(x, cy - 123 * u, secondary.voiceHeading, 19, '#f1d197', secondary.id, true).setLetterSpacing(3 * u);
        label(x, cy - 75 * u, selected.voiceHeading, 46, '#fff3dc', selected.id, true);
        const rowHeight = Math.min(88 * u, (bottom - cy - 20) / languages.length);
        const panelHeight = rowHeight * 72 / 88;
        languages.forEach(({ id: key, name: title }, i) => {
            const y = cy + rowHeight * (i + 0.07);
            const panel = this.add.rectangle(x, y, w, panelHeight, 0x152e30, 0.96).setOrigin(0, 0.5)
                .setStrokeStyle(u, 0x698079).setInteractive({ useHandCursor: true });
            const flag = this.add.image(x + 43 * u, y, key).setDisplaySize(42 * u, 28 * u);
            root.add([panel, flag]);
            label(x + 86 * u, y, title, Math.min(26, panelHeight / (u * 2)), '#f6ecd6', key, true);
            label(x + w - 38 * u, y, '›', 32, '#e2ba7e', key);
            panel.on(INPUT_EVENTS.POINTEROVER, () => panel.setFillStyle(0x31524b).setStrokeStyle(2 * u, 0xe2ba7e));
            panel.on(INPUT_EVENTS.POINTEROUT, () => panel.setFillStyle(0x152e30, 0.96).setStrokeStyle(u, 0x698079));
            panel.on(INPUT_EVENTS.POINTERUP, () => {
                if (this._choosing) {
                    return;
                }
                this._choosing = true;
                this.model.setLang(key);
                this._playClick();
                this.scene.start(SCENE_NAMES.PRELOAD);
            });
        });
    }
}
