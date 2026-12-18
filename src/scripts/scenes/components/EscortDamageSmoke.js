const TEXTURE = 'escort_damage_smoke';
const FRAME_SIZE = 64;
const SMOKE_CYCLE_MS = 4900;
const SMOKE_STAGES = [
    { frame: 'light', activeMs: 2000, frequency: 105, lifespan: { min: 800, max: 1220 }, endScale: 0.62, opacity: 0.62 },
    { frame: 'light', activeMs: 3100, frequency: 78, lifespan: { min: 950, max: 1450 }, endScale: 0.76, opacity: 0.72 },
    { frame: 'medium', activeMs: 4150, frequency: 55, lifespan: { min: 1100, max: 1720 }, endScale: 0.95, opacity: 0.78 },
    { frame: 'dense', activeMs: SMOKE_CYCLE_MS, frequency: 36, lifespan: { min: 1300, max: 2040 }, endScale: 1.16, opacity: 0.84 },
];

const CLOUD_LOBES = [
    [31, 33, 29, 0.75], [23, 26, 19, 0.53], [40, 22, 16, 0.5], [44, 38, 18, 0.55], [23, 44, 16, 0.45],
];

function prepareSmokeTexture(textures) {
    if (textures.exists(TEXTURE)) {
        return;
    }
    const frames = [['light', '174,181,187'], ['medium', '97,101,109'], ['dense', '32,35,40']];
    const texture = textures.createCanvas(TEXTURE, FRAME_SIZE * frames.length, FRAME_SIZE);
    const ctx = texture.getContext();
    for (const [index, [name, color]] of frames.entries()) {
        const offset = index * FRAME_SIZE;
        texture.add(name, 0, offset, 0, FRAME_SIZE, FRAME_SIZE);
        for (const [x, y, radius, opacity] of CLOUD_LOBES) {
            const centerX = offset + x;
            const gradient = ctx.createRadialGradient(centerX, y, radius * 0.14, centerX, y, radius);
            gradient.addColorStop(0, `rgba(${color},${opacity})`);
            gradient.addColorStop(1, `rgba(${color},0)`);
            ctx.fillStyle = gradient;
            ctx.fillRect(offset, 0, FRAME_SIZE, FRAME_SIZE);
        }
    }
    texture.refresh();
}

export class EscortDamageSmoke {
    constructor(scene, aircraft, elapsed, { manual = false } = {}) {
        prepareSmokeTexture(scene.textures);
        this.aircraft = aircraft;
        this.manual = manual;
        this.nextEmission = elapsed;
        this.startedAt = elapsed;
        this.stage = SMOKE_STAGES[0];
        this.emitter = scene.add.particles(0, 0, TEXTURE, this._config()).setDepth(aircraft.depth + 0.02);
        const emitter = this.emitter;
        scene.effects.track(emitter);
        emitter.once('destroy', () => scene.effects.release(emitter));
    }

    _config() {
        const { aircraft, stage } = this;
        return {
            follow: aircraft,
            emitting: !this.manual,
            followOffset: this.manual ? { x: 0, y: 0 } : { x: aircraft.displayWidth * 0.3, y: -aircraft.displayHeight * 0.18 },
            frame: stage.frame,
            frequency: stage.frequency,
            lifespan: stage.lifespan,
            speedX: { min: -84, max: -46 },
            speedY: { min: -34, max: -16 },
            rotate: { min: 0, max: 360 },
            scale: { start: 0.2, end: stage.endScale },
            alpha: { start: stage.opacity, end: 0 },
        };
    }

    setDamage(hits, elapsed) {
        const stage = SMOKE_STAGES[Math.min(hits, SMOKE_STAGES.length) - 1];
        if (stage === this.stage) {
            return;
        }
        this.stage = stage;
        this.startedAt = elapsed;
        this.emitter.setConfig(this._config());
    }

    update(elapsed) {
        const active = (elapsed - this.startedAt) % SMOKE_CYCLE_MS < this.stage.activeMs;
        if (this.manual) {
            // Automatic emission runs before physics, while the nozzle is still one frame behind.
            if (active && elapsed >= this.nextEmission) {
                this.emitter.emitParticle(1);
                this.nextEmission = elapsed + this.stage.frequency;
            }
        } else if (active) {
            this.emitter.start();
        } else {
            this.emitter.stop();
        }
    }

    stop() {
        this.emitter.destroy();
    }
}
