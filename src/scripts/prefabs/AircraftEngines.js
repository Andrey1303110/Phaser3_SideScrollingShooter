import { BATTLE_ART } from '../battleArt';
import { RENDER_SCALE } from '../viewport';
import { TEXTURE_KEYS } from '../identifiers';
import { ACTOR_ART_DENSITY } from '../actorArt';

// Nozzle positions in logical atlas pixels, measured from each frame's upper left.
const EXHAUSTS = {
    [TEXTURE_KEYS.JET]: {
        '1': [208, 43], '2': [207, 43], '3': [169, 56], '4': [202, 39],
        su47: [198, 34.5], su57: [199, 35],
    },
    [TEXTURE_KEYS.STRATEGIC_JET]: { '1': [184, 42], '3': [278, 43], '4': [244, 43] },
};

export class AircraftEngines extends Phaser.GameObjects.Container {
    constructor(scene, aircraft) {
        super(scene);
        this.aircraft = aircraft;
        this.particleTrails = scene.model.highGraphics;
        this.elapsed = 0;
        scene.add.existing(this);
        this.effect = scene.add.graphics();
        this.add(this.effect);
        scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.update, this);
        const remove = () => {
            return this.destroy();
        };
        aircraft.once('destroy', remove);
        this.once('destroy', () => {
            scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.update, this);
            aircraft.off('destroy', remove);
        });
        this.update(0, 0);
    }

    update(time, delta) {
        const plane = this.aircraft;
        this.elapsed += delta / 1000;
        const frame = String(plane.frame.name);
        const isTu95 = plane.texture.key === TEXTURE_KEYS.STRATEGIC_JET && frame === '2';
        const nozzle = EXHAUSTS[plane.texture.key]?.[frame];
        const depth = plane.depth + (isTu95 ? 0.01 : -0.01);
        if (depth !== this.depth) this.setDepth(depth);
        this.setPosition(plane.x, plane.y).setRotation(plane.rotation)
            .setScale(plane.scaleX * ACTOR_ART_DENSITY * (plane.flipX ? -1 : 1),
                plane.scaleY * ACTOR_ART_DENSITY * (plane.flipY ? -1 : 1))
            .setAlpha(plane.alpha).setVisible(plane.visible);
        const ox = plane.displayOriginX / ACTOR_ART_DENSITY;
        const oy = plane.displayOriginY / ACTOR_ART_DENSITY;

        if (this.particleTrails) {
            this._updateEmitter(nozzle);
        } else if (!isTu95 && this.drawnFrame === plane.frame) {
            return;
        }
        this.drawnFrame = plane.frame;
        this.effect.clear();
        if (isTu95) {
            this._drawPropeller(65 - ox, 48 - oy);
            this._drawPropeller(81 - ox, 49 - oy);
        } else if (nozzle) {
            const [x, y] = nozzle;
            this._drawExhaust(x - ox, y - oy);
        }
    }

    _updateEmitter(nozzle) {
        if (nozzle === this.nozzle) {
            return;
        }
        this.emitter?.destroy();
        this.emitter = null;
        this.nozzle = nozzle;
        if (!nozzle) {
            return;
        }

        this.emitter = this.scene.add.particles(0, 0, TEXTURE_KEYS.EXPLOSION_PARTICLE, {
            frequency: 28, quantity: 1, lifespan: { min: 120, max: 260 },
            speedX: { min: 65, max: 115 }, speedY: { min: -4, max: 4 },
            scaleX: { start: 0.22 / RENDER_SCALE, end: 0.04 / RENDER_SCALE },
            scaleY: { start: 0.07 / RENDER_SCALE, end: 0.01 / RENDER_SCALE },
            alpha: { start: 0.65, end: 0 }, tint: [0xb5eaff, 0x6aafff, 0xffbd77],
            blendMode: Phaser.BlendModes.ADD,
        });
        const effects = this.scene.effects;
        const emitter = this.emitter;
        if (effects) {
            effects.track(emitter);
            emitter.once('destroy', () => effects.release(emitter));
        }
        this.add(emitter);
    }

    _drawPropeller(x, y) {
        const g = this.effect;
        g.fillStyle(0xd8e7e8, 0.15).fillEllipse(x, y, 8, 51);
        for (const spin of [-1, 1]) {
            for (let blade = 0; blade < 4; blade++) {
                const angle = this.elapsed * 47 * spin + blade * Math.PI / 2;
                g.lineStyle(1.5, 0x667575, 0.8).lineBetween(x + spin, y,
                    x + spin + Math.cos(angle) * 3, y + Math.sin(angle) * 25);
            }
        }
        g.fillStyle(0xd5dcce, 0.9).fillEllipse(x, y, 5, 4);
    }

    _drawExhaust(x, y) {
        if (!this.flame) {
            this.flame = this.scene.add.image(0, 0, BATTLE_ART, 'engine').setOrigin(0.15, 0.5);
            this.add(this.flame);
        }
        const pulse = this.particleTrails ? 1 + Math.sin(this.elapsed * 39) * 0.12 : 1;
        this.flame.setPosition(x, y).setScale(pulse / 3, 1 / 3);
        if (this.emitter) {
            this.emitter.setPosition(x + 4, y);
            this.emitter.emitting = this.aircraft.active && this.aircraft.visible;
        }
    }
}
