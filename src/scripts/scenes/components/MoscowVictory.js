import { DEPTH_LAYERS } from '../../constants';
import { TIMING } from '../../timing';
import { RENDER_SCALE, screenData } from '../../viewport';

// The Spasskaya Tower spire in the Moscow skyline texture.
const TOWER_X = 479;
const TOWER_Y = 164;
const MAST_HEIGHT = 70;
const FLAG_WIDTH = 53;
const FLAG_HEIGHT = 35;
const FLAG_COLORS = [0x0057b7, 0xffd700];

export class MoscowVictory {
    constructor(scene, skyTexture, cityTexture) {
        this.elapsed = 0;
        this.sky = scene.add.image(0, 0, skyTexture).setOrigin(0);
        this.city = scene.add.image(0, 0, cityTexture).setOrigin(0);
        this.flag = scene.add.graphics();
        this.root = scene.add.container(0, 0, [this.sky, this.city, this.flag]).setDepth(DEPTH_LAYERS.MAX).setAlpha(0);
        scene.tweens.add({
            targets: this.root, alpha: 1, duration: TIMING.GAME_SCENE.MOSCOW_VICTORY_FADE_MS, ease: 'Sine.Out',
        });
        this.layout();
        this.update(0);
    }

    layout() {
        const { width, height } = screenData;
        const x = width / 2;
        const y = height * 0.43;
        const zoom = Math.max(height * RENDER_SCALE / this.city.height, x / TOWER_X,
            x / (this.city.width / RENDER_SCALE - TOWER_X));
        this.sky.setDisplaySize(width, height);
        this.city.setPosition(x - TOWER_X * zoom, y - TOWER_Y * zoom).setScale(zoom / RENDER_SCALE);
        this.flag.setPosition(x, y).setScale(zoom);
    }

    update(delta) {
        this.elapsed += delta;
        const progress = Phaser.Math.Clamp(
            (this.elapsed - TIMING.GAME_SCENE.MOSCOW_VICTORY_FADE_MS) / TIMING.GAME_SCENE.MOSCOW_FLAG_RISE_MS, 0, 1,
        );
        const rise = Phaser.Math.Easing.Sine.InOut(progress);
        const top = -MAST_HEIGHT + 4;
        let leftX = 1;
        let leftY = Phaser.Math.Linear(-FLAG_HEIGHT, top, rise);
        const flagY = leftY;
        const graphics = this.flag.clear();
        graphics.lineStyle(1.5, 0xa6a6a1).lineBetween(0, 0, 0, -MAST_HEIGHT);
        graphics.fillStyle(0xffdd9b).fillCircle(0, -MAST_HEIGHT, 1.8);

        for (let segment = 1; segment <= 12; segment++) {
            const u = segment / 12;
            const wave = Math.sin(this.elapsed * 0.008 - u * 8);
            const rightX = 1 + u * FLAG_WIDTH;
            const rightY = flagY + u * (2 + wave * 5);
            FLAG_COLORS.forEach((color, strip) => {
                const start = strip * FLAG_HEIGHT / 2;
                const end = start + FLAG_HEIGHT / 2;
                const points = [
                    { x: leftX, y: leftY + start }, { x: rightX, y: rightY + start },
                    { x: rightX, y: rightY + end }, { x: leftX, y: leftY + end },
                ];
                graphics.fillStyle(color).fillPoints(points, true);
                graphics.fillStyle(0x06142e, (1 + wave) * u * 0.10).fillPoints(points, true);
            });
            leftX = rightX;
            leftY = rightY;
        }
    }
}
