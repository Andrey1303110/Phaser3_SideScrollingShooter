import { prepareBattleArt } from '../../battleArt';

// Cosmetic work only. The clock, simulation, resolution and input never change.
const PARTICLES = [560, 410, 320];
const DETAIL_FPS = [30, 20, 15];

export class BattleEffects {
    constructor(scene) {
        prepareBattleArt(scene.textures);
        this.level = 0;
        this.high = scene.model.highGraphics;
        this.emitters = new Map();
        this.explosions = [];
        this.elapsed = 0;
        this.frames = 0;
        this.lateFrames = 0;
        this.slow = 0;
        this.fast = 0;
        this.previous = null;
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.emitters.clear();
            this.explosions.length = 0;
        });
    }

    get detailInterval() {
        return 1000 / DETAIL_FPS[this.level];
    }

    sample(now) {
        if (this.dirty) this._rebalance();
        if (!this.high) return;
        const delta = this.previous === null ? 0 : now - this.previous;
        this.previous = now;
        // Ignore tab switches, pauses and loading stalls.
        if (delta <= 0 || delta > 150) return;
        this.elapsed += delta;
        this.frames++;
        if (delta > 20) this.lateFrames++;
        if (this.elapsed < 1000) return;
        const ms = this.elapsed / this.frames;
        // A steady browser cadence just below 60 Hz is not evidence of missed frames.
        const steady = ms <= 18.5 && this.lateFrames <= 1;
        this.frames = this.elapsed = this.lateFrames = 0;
        this.slow = !steady && ms > 17.6 ? this.slow + 1 : 0;
        this.fast = steady ? this.fast + 1 : 0;
        if (this.slow >= 2 && this.level < 2) this.level++;
        else if (this.fast >= 5 && this.level > 0) this.level--;
        else return;
        this.slow = this.fast = 0;
        this._rebalance();
    }

    track(emitter, weight = 1) {
        this.emitters.set(emitter, weight);
        this.dirty = true;
    }

    release(emitter) {
        // Scene shutdown may have already disposed other emitters. Rebalance
        // only in a running battle, once per frame after membership changes.
        if (this.emitters.delete(emitter)) this.dirty = true;
    }

    _rebalance() {
        this.dirty = false;
        let total = 0;
        for (const weight of this.emitters.values()) total += weight;
        for (const [emitter, weight] of this.emitters) {
            emitter.maxAliveParticles = Math.max(1, Math.floor(PARTICLES[this.level] * weight / total));
            if (weight === 4 && emitter.quantity !== 5 - this.level) emitter.setQuantity(5 - this.level);
        }
    }
}
