import credits from '../../assets/texts/credits.json';
import { configureCamera, onViewportResize, screenData } from '../viewport';
import { SCENE_NAMES } from '../constants';
import { LANGUAGES } from '../identifiers';
import { uiText } from '../ui';

const GOLD = '#ecc786';
const IVORY = '#f3eee4';
const SCROLL_SPEED = 52;
const FINAL_CARD_HOLD_MS = 2600;

export class CreditsScene extends Phaser.Scene {
    constructor() {
        super(SCENE_NAMES.CREDITS);
    }

    create() {
        configureCamera(this);
        const camera = this.cameras.main;
        camera.setBackgroundColor('#06090e');

        const roll = this.add.container();
        let nextY = 0;
        const addLine = (value, size, color, spacing = 0) => {
            const line = this.add.text(0, nextY, value, {
                ...uiText(size, color, LANGUAGES.ENG),
                align: 'center',
                letterSpacing: spacing,
                lineSpacing: 6,
            }).setOrigin(0.5, 0);
            roll.add(line);
            nextY += line.height;
        };

        addLine(credits.title, 56, IVORY, 2);
        nextY += 14;
        addLine(credits.heading, 20, GOLD, 5);
        nextY += 78;

        for (const [role, name] of credits.entries) {
            addLine(role.toUpperCase(), 18, GOLD, 3);
            nextY += 9;
            addLine(name, 29, IVORY);
            nextY += 44;
        }

        nextY += 40;
        const finalCardTop = nextY;
        addLine(credits.thanks, 33, GOLD, 2);
        nextY += 24;
        addLine(credits.copyright, 23, IVORY);
        nextY += 8;
        addLine(credits.rights, 21, IVORY);
        const finalCardCenter = (finalCardTop + nextY) / 2;

        const rollWidth = Math.max(...roll.list.map(line => line.width));
        const scroll = { progress: 0 };
        const layout = () => {
            const { width, height } = screenData;
            const scale = Math.min(1, (width - 64) / rollWidth);
            const endY = height / 2 - finalCardCenter * scale;
            roll.setScale(scale).setPosition(width / 2, Phaser.Math.Linear(height, endY, scroll.progress));
        };
        layout();
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, onViewportResize(this, layout));
        camera.fadeIn(650);
        this.tweens.add({
            targets: scroll,
            progress: 1,
            duration: (screenData.height / 2 + finalCardCenter * roll.scaleY) * 1000 / SCROLL_SPEED,
            onUpdate: layout,
            onComplete: () => {
                layout();
                this.time.delayedCall(FINAL_CARD_HOLD_MS, () => {
                    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                        this.scene.start(SCENE_NAMES.MAIN_MENU);
                    });
                    camera.fadeOut(900);
                });
            },
        });
    }
}
