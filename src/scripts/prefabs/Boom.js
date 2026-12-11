import { TIMING } from '../timing';
import { ANIMATION_KEYS, TEXTURE_KEYS } from '../identifiers';
import { DEPTH_LAYERS } from '../constants';
const ANIMATION_NAME = ANIMATION_KEYS.EXPLOSION;
const FRAME_NAME = TEXTURE_KEYS.BOOM;

export class Boom extends Phaser.GameObjects.Sprite {
    static generate(scene, x, y) {
        return new Boom({scene, x, y});
    }

    static fragmentBurst(scene, x, y) {
        Boom.generate(scene, x, y);
        const fragments = scene.add.particles(x, y, TEXTURE_KEYS.EXPLOSION_PARTICLE, {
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
        fragments.once(Phaser.GameObjects.Particles.Events.COMPLETE, () => fragments.destroy());
        fragments.explode(scene.model.highGraphics ? 20 : 12);
    }

    constructor(data){
        super(data.scene, data.x, data.y);

        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);
        this.body.enable = true;

        this._createAnimation();

        this.play(ANIMATION_NAME);

        this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            this.destroy();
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
