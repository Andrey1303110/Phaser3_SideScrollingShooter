import { TIMING } from '../timing';
import { RENDER_SCALE } from '../viewport';
import { ANIMATION_KEYS, TEXTURE_KEYS } from '../identifiers';
import { DEPTH_LAYERS } from '../constants';
const ANIMATION_NAME = ANIMATION_KEYS.EXPLOSION;
const FRAME_NAME = TEXTURE_KEYS.BOOM;

export class Boom extends Phaser.GameObjects.Sprite {
    static generate(scene, x, y) {
        const sprite = scene.effects.explosions.pop() ?? new Boom(scene);
        return sprite.setPosition(x, y).setVisible(true).setActive(true).play(ANIMATION_NAME);
    }

    static fragmentBurst(scene, x, y) {
        Boom.generate(scene, x, y);
        const fragments = scene.effects.fragments ??= scene.add.particles(0, 0, TEXTURE_KEYS.EXPLOSION_PARTICLE, {
            emitting: false,
            speed: { min: 140, max: 285 },
            angle: { min: 0, max: 360 },
            rotate: { min: 0, max: 360 },
            lifespan: { min: 160, max: 310 },
            scaleX: { start: 0.064, end: 0.025 },
            scaleY: { start: 0.018, end: 0.009 },
            alpha: { start: 1, end: 0 },
            tint: [0xffefb1, 0xffa44d, 0xd96531],
        }).setDepth(DEPTH_LAYERS.DEFAULT + 0.02);
        if (!scene.effects.emitters.has(fragments)) scene.effects.track(fragments, 2);
        fragments.explode(scene.model.highGraphics ? 20 - scene.effects.level * 4 : 12, x, y);
    }

    constructor(scene) {
        super(scene, 0, 0, FRAME_NAME, 'boom1');
        scene.add.existing(this);
        this._createAnimation();
        this.setScale(1 / RENDER_SCALE);
        this.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            this.setActive(false).setVisible(false);
            if (scene.effects.explosions.length < 16) scene.effects.explosions.push(this);
            else this.destroy();
        });
    }

    _createAnimation() {
        if (this.scene.anims.anims.entries[ANIMATION_NAME]) {
            return;
        }

        const frames = this.scene.anims.generateFrameNames(FRAME_NAME,{
            prefix: FRAME_NAME,
            start: 1,
            end: 7,
        });

        this.scene.anims.create({
            key: ANIMATION_NAME,
            frames,
            frameRate: TIMING.BOOM.CREATE_ANIMATION_FRAME_RATE_FPS,
            repeat: 0,
        });
    }
}
