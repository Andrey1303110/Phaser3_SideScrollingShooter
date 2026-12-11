const TEXTURE = 'escort_damage_smoke';
const FRAME_SIZE = 64;
const LIGHT_SMOKE_MS = 2000;
const LIGHT_SMOKE_CYCLE_MS = 4900;

const CLOUD_LOBES = [
    [31, 33, 29, 0.75], [23, 26, 19, 0.53], [40, 22, 16, 0.5], [44, 38, 18, 0.55], [23, 44, 16, 0.45],
];

function prepareSmokeTexture(textures) {
    if (textures.exists(TEXTURE)) {
        return;
    }
    const texture = textures.createCanvas(TEXTURE, FRAME_SIZE * 2, FRAME_SIZE);
    const ctx = texture.getContext();
    const frames = [['light', '174,181,187'], ['dense', '32,35,40']];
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
    constructor(scene, aircraft, elapsed) {
        prepareSmokeTexture(scene.textures);
        this.aircraft = aircraft;
        this.startedAt = elapsed;
        this.critical = false;
        this.emitter = scene.add.particles(0, 0, TEXTURE, this._config()).setDepth(aircraft.depth + 0.02);
    }

    _config() {
        const { aircraft, critical } = this;
        return {
            follow: aircraft,
            followOffset: { x: aircraft.displayWidth * 0.3, y: -aircraft.displayHeight * 0.18 },
            frame: critical ? 'dense' : 'light',
            frequency: critical ? 46 : 105,
            lifespan: critical ? { min: 1050, max: 1760 } : { min: 800, max: 1220 },
            speedX: critical ? { min: -99, max: -55 } : { min: -84, max: -46 },
            speedY: { min: -34, max: -16 },
            rotate: { min: 0, max: 360 },
            scale: critical ? { start: 0.24, end: 0.8 } : { start: 0.2, end: 0.62 },
            alpha: { start: critical ? 0.72 : 0.62, end: 0 },
        };
    }

    setCritical() {
        this.critical = true;
        this.emitter.setConfig(this._config()).start();
    }

    update(elapsed) {
        if (this.critical || (elapsed - this.startedAt) % LIGHT_SMOKE_CYCLE_MS < LIGHT_SMOKE_MS) {
            this.emitter.start();
        } else {
            this.emitter.stop();
        }
    }

    stop() {
        this.emitter.destroy();
    }
}
