import { TIMING } from '../timing';
import { tweenPromise } from '../Utils';

const DEFAULT_SCALE = 1;
const BAR_WIDTH = 66;

export class HealthBar extends Phaser.GameObjects.Container {
    constructor(scene) {
        super(scene);

        const background = scene.add.rectangle(0, 0, BAR_WIDTH, 7, 0x0b1916, 0.86);
        this.fill = scene.add.rectangle(2 - BAR_WIDTH / 2, 0, BAR_WIDTH - 4, 3, 0xa4f083).setOrigin(0, 0.5);
        this.add([background, this.fill]);
        scene.add.existing(this);
        this.updateHealthBar(true);
    }

    updateHealthBar(immediate = false) {
        const { currentHealth, maxHealth } = this.scene.player;
        const progress = Phaser.Math.Clamp(currentHealth / maxHealth, 0, 1);
        this.setVisible(currentHealth > 0);
        this.cutWidth = (BAR_WIDTH - 4) * progress;
        if (immediate) {
            this._drawFill();
            return;
        }
        return this._pulse();
    }

    _drawFill() {
        this.fill.setDisplaySize(this.cutWidth, 3);
    }

    async _pulse() {
        const { TWEEN_UPDATE_DURATION_MS, TWEEN_UPDATE_DURATION_FACTOR } = TIMING.HEALTH_BAR;
        await tweenPromise(this.scene, {
            targets: this, scale: DEFAULT_SCALE * 1.15, ease: 'Power2.in', duration: TWEEN_UPDATE_DURATION_MS,
        });
        this._drawFill();
        await tweenPromise(this.scene, {
            targets: this, scale: DEFAULT_SCALE, ease: 'Power2.out',
            duration: TWEEN_UPDATE_DURATION_MS * TWEEN_UPDATE_DURATION_FACTOR,
        });
    }
}
