import { safeInsets } from '../../viewport';
import { DEPTH_LAYERS } from '../../constants';
import { LIFECYCLE_EVENTS } from '../../identifiers';
import { screenData } from '../../Utils';
import { uiText } from '../../ui';
import { onViewportResize } from '../../viewport';

const COLOR = {
    shadow: 0x080b12, shell: 0x151923, face: 0x202734, edge: 0x786142, keyline: 0x37404e,
    track: 0x0b1018, mark: 0x716553, gold: 0xf3b553, amber: 0xc27b2e, light: 0xffe9a6,
    ink: '#ffefc9', muted: '#c3bdad', bonus: '#9be7cc',
};
const HEIGHT = 42;
const WIDTH = 278;
const MIN_DISPLAYED_GAIN = 0.001;
const TRACK_Y = 27;
const TRACK_HEIGHT = 7;

function cutPanel(graphics, x, y, width, height, cut) {
    return graphics.beginPath().moveTo(x + cut, y).lineTo(x + width - cut, y)
        .lineTo(x + width, y + cut).lineTo(x + width, y + height - cut)
        .lineTo(x + width - cut, y + height).lineTo(x + cut, y + height)
        .lineTo(x, y + height - cut).lineTo(x, y + cut).closePath();
}

export function paintHudFrame(g, x, y, width, height) {
    cutPanel(g.fillStyle(COLOR.shadow, 0.55), x - 2, y + 3, width + 4, height + 2, 9).fillPath();
    cutPanel(g.fillStyle(COLOR.shell, 0.97).lineStyle(1.2, COLOR.edge), x, y, width, height, 8).fillPath().strokePath();
    cutPanel(g.lineStyle(1, COLOR.keyline), x + 3, y + 3, width - 6, height - 6, 6).strokePath();
}

export class ExperienceHud {
    constructor(scene, { progress, multiplier, locale, words, onLevelUp }) {
        this.scene = scene;
        this.words = words;
        this.number = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
        this.onLevelUp = onLevelUp;
        this.goal = progress;
        this.fill = { value: progress.earned };
        this.gainTotal = 0;

        this.root = scene.add.container().setDepth(DEPTH_LAYERS.UI + 0.05);
        this.progressPlate = scene.add.container();
        this.root.add(this.progressPlate);
        this.shell = scene.add.graphics();
        this.meter = scene.add.graphics();
        this.title = this._label(words.EXPERIENCE_TITLE, 13, COLOR.muted).setOrigin(0, 0.5).setLetterSpacing(1.5);
        this.counter = this._label('', 16, COLOR.ink).setOrigin(1, 0.5);
        this.multiplier = this._label('×' + multiplier, 10, COLOR.bonus).setVisible(multiplier > 1);
        this.levelTag = this._label(words.EXPERIENCE_LEVEL_SHORT, 10, COLOR.muted).setLetterSpacing(1.2);
        this.levelNumber = this._label('', 19, COLOR.ink);
        this.progressPlate.add([this.shell, this.meter, this.title, this.counter, this.multiplier, this.levelTag, this.levelNumber]);

        this._createGain();
        this._createRankBanner();
        this._setLevel(progress);
        this.layout();
        scene.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(scene, () => this.layout()));
    }

    _label(text, size, color) {
        return this.scene.add.text(0, 0, text, {
            ...uiText(size, color), fontStyle: 'bold',
        }).setOrigin(0.5);
    }
    get right() {
        return this.root.x + WIDTH * this.root.scaleX / 2;
    }

    layout() {
        const half = WIDTH / 2;
        this.trackLeft = -half + 62;
        this.trackWidth = half - 14 - this.trackLeft;
        this.badgeX = -half + 31;
        this.root.setPosition(screenData.width / 2, screenData.top + 9 + safeInsets(this.scene).top)
            .setScale(Math.min(1.28, (screenData.width - 220) / WIDTH));
        this.title.setPosition(this.trackLeft, 15);
        this.counter.setPosition(half - 14, 15);
        this.levelTag.setPosition(this.badgeX, 12);
        this.levelNumber.setPosition(this.badgeX, 26);
        this.gain.setX(half - 16);
        this.multiplier.setPosition(this.title.x + this.title.width + 17, 15);
        this._fitLevelNumber();
        this._drawShell(half);
        this._drawMeter();
    }

    _drawShell(half) {
        const g = this.shell.clear();
        paintHudFrame(g, -half, 0, half * 2, HEIGHT);
        cutPanel(g.fillStyle(COLOR.shadow).lineStyle(1, COLOR.edge), this.badgeX - 27, 4, 54, 34, 7).fillPath().strokePath();
        cutPanel(g.fillStyle(COLOR.face).lineStyle(1, COLOR.keyline), this.badgeX - 24, 7, 48, 28, 5).fillPath().strokePath();
        g.fillStyle(COLOR.track).fillRect(this.trackLeft - 1, TRACK_Y - 1, this.trackWidth + 2, TRACK_HEIGHT + 2);
    }

    _drawMeter(moving = false) {
        const ratio = Phaser.Math.Clamp(this.fill.value / this.required, 0, 1);
        const width = ratio * this.trackWidth;
        const x = this.trackLeft;
        const g = this.meter.clear();
        this.counter.setText(this.number.format(ratio === 1 ? 1 : Math.min(ratio, 0.999)));
        const labelEnd = this.multiplier.visible ? this.multiplier.x + this.multiplier.width / 2 : this.title.x + this.title.width;
        const counterWidth = this.counter.x - labelEnd - 7;
        this.counter.setScale(Math.min(1, Math.max(1, counterWidth) / this.counter.width));

        if (width > 0) {
            g.fillStyle(COLOR.amber, 0.25).fillRect(x, TRACK_Y - 2, width, TRACK_HEIGHT + 4);
            g.fillStyle(COLOR.amber).fillRect(x, TRACK_Y, width, TRACK_HEIGHT);
            g.fillStyle(COLOR.gold).fillRect(x, TRACK_Y, width, TRACK_HEIGHT - 2);
            g.fillStyle(COLOR.light, 0.8).fillRect(x, TRACK_Y, width, 1);
            const tip = Math.min(width, moving ? 12 : 2);
            g.fillStyle(COLOR.light, moving ? 0.7 : 0.88).fillRect(x + width - tip, TRACK_Y, tip, TRACK_HEIGHT);
        }
        g.fillStyle(COLOR.mark, 0.8);
        for (let tick = 1; tick < 5; tick++) {
            g.fillRect(x + this.trackWidth * tick / 5, TRACK_Y + TRACK_HEIGHT + 2, 1, 2);
        }
    }

    _setLevel({ level, required }) {
        this.level = level;
        this.required = required;
        this.levelNumber.setText(String(level));
        this._fitLevelNumber();
    }

    _fitLevelNumber() {
        this.levelNumber.setScale(Math.min(1, 32 / this.levelNumber.width));
    }

    update(progress, gained) {
        this.goal = progress;
        if (gained > 0) {
            this._flashGain(gained);
        }
        this._advance();
    }

    _advance() {
        if (this.goal.level === this.level) {
            this._moveFill(this.goal.earned, 430);
        } else if (!this.levelTransition) {
            this.levelTransition = true;
            this._moveFill(this.required, 250, () => this._promote());
        }
    }

    _moveFill(value, duration, then) {
        this.fillTween?.remove();
        if (this.fill.value === value) {
            this._drawMeter();
            then?.();
            return;
        }
        this.fillTween = this.scene.tweens.add({
            targets: this.fill, value, duration, ease: 'Cubic.Out',
            onUpdate: () => this._drawMeter(true),
            onComplete: () => {
                this.fillTween = null;
                this._drawMeter();
                then?.();
            },
        });
    }

    _createGain() {
        this.gain = this.scene.add.container().setVisible(false);
        this.gainShape = this.scene.add.graphics();
        this.gainText = this._label('', 11, this.multiplier.visible ? COLOR.bonus : COLOR.ink).setOrigin(1, 0.5);
        this.gain.add([this.gainShape, this.gainText]);
        this.progressPlate.add(this.gain);
    }

    _flashGain(amount) {
        this.gainTween?.remove();
        this.gainTotal += amount / this.goal.required;
        const smallGain = this.gainTotal < MIN_DISPLAYED_GAIN;
        const gain = this.number.format(Math.max(MIN_DISPLAYED_GAIN, this.gainTotal));
        this.gainText.setText((smallGain ? '+<' : '+') + gain).setX(-7);
        const width = this.gainText.width + 14;
        const g = this.gainShape.clear().fillStyle(COLOR.shell, 0.96).lineStyle(1, COLOR.edge);
        cutPanel(g, -width, -9, width, 18, 4).fillPath().strokePath();
        this.gain.setPosition(this.gain.x, 52).setAlpha(1).setVisible(true);
        this.gainTween = this.scene.tweens.add({
            targets: this.gain, y: 46, duration: 270, ease: 'Cubic.Out',
            onComplete: () => {
                this.gainTween = this.scene.tweens.add({
                    targets: this.gain, alpha: 0, delay: 260, duration: 270,
                    onComplete: () => {
                        this.gainTotal = 0;
                        this.gainTween = null;
                        this.gain.setVisible(false);
                    },
                });
            },
        });
    }

    _createRankBanner() {
        this.rank = this.scene.add.container(0, HEIGHT / 2).setVisible(false);
        this.rankBurst = this.scene.add.graphics();
        this.rankPlate = this.scene.add.container();
        const frame = this.scene.add.graphics();
        paintHudFrame(frame, -WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT);
        frame.lineStyle(1, COLOR.gold, 0.72).lineBetween(-106, -11, -86, -11).lineBetween(86, -11, 106, -11)
            .lineBetween(-25, 16, 25, 16);
        for (const side of [-1, 1]) {
            const x = side * 105;
            frame.lineStyle(1.5, COLOR.gold, 0.82).beginPath().moveTo(x, -8)
                .lineTo(x - side * 8, 1).lineTo(x, 10).strokePath();
            frame.lineStyle(1, COLOR.edge).beginPath().moveTo(x + side * 5, -6)
                .lineTo(x - side, 1).lineTo(x + side * 5, 8).strokePath();
        }
        const title = this._label(this.words.EXPERIENCE_LEVEL_UP, 11, COLOR.ink).setY(-10).setLetterSpacing(2);
        this.rankValue = this._label('', 20, COLOR.ink).setY(6);
        this.rankPlate.add([frame, title, this.rankValue]);
        this.rank.add([this.rankPlate, this.rankBurst]);
        this.root.add(this.rank);
    }

    _promote() {
        this._setLevel(this.goal);
        this.fill.value = 0;
        this._drawMeter();
        this._moveFill(this.goal.earned, 540);
        this.onLevelUp();
        this.progressPlate.setVisible(false);
        this.rankValue.setText(String(this.level));
        this.rankValue.setScale(Math.min(1, 146 / this.rankValue.width));
        this.rank.setAlpha(1).setVisible(true);
        this.rankPlate.setScale(0.86);
        this.scene.tweens.add({ targets: this.rankPlate, scale: 1, duration: 340, ease: 'Cubic.Out' });
        const burst = { time: 0 };
        this._drawRankBurst(0);
        this.scene.tweens.add({
            targets: burst, time: 1, duration: 720,
            onUpdate: () => this._drawRankBurst(burst.time),
            onComplete: () => this.rankBurst.clear(),
        });
        this.scene.tweens.add({
            targets: this.rank, alpha: 0, delay: 770, duration: 330,
            onComplete: () => {
                this.rank.setVisible(false);
                this.progressPlate.setVisible(true);
                this.levelTransition = false;
                this._advance();
            },
        });
    }

    _drawRankBurst(time) {
        const g = this.rankBurst.clear();
        const fade = (1 - time) ** 1.7;
        const spread = 1 - (1 - time) ** 2;
        const span = 112 + spread * 20;
        cutPanel(g.lineStyle(1.5, COLOR.gold, fade * 0.65), -span, -17, span * 2, 34, 6).strokePath();
        for (const side of [-1, 1]) {
            for (let index = 0; index < 5; index++) {
                const y = (index - 2) * (4 + spread * 2);
                const x = side * (81 + spread * 24 + (index % 3) * 7);
                g.fillStyle(index % 2 ? COLOR.gold : COLOR.light, fade).fillCircle(x, y, 1 + (index % 3) * 0.55);
            }
        }
    }
}
