import { RENDER_SCALE } from '../viewport';
import { TEXTURE_KEYS } from '../identifiers';
import { drawHomingMissile } from './homingMissileArt';

const SKINS = {
    [TEXTURE_KEYS.ROCKET]: {
        width: 82,
        body: 'M 1 18 Q 10 11 21 11 H 65 L 78 13 V 23 L 65 25 H 21 Q 10 25 1 18 Z',
        fins: 'M 57 12 L 70 4 H 77 L 76 14 Z M 57 24 L 70 32 H 77 L 76 22 Z',
        nozzleInset: 14,
        bands: [[18, 4], [56, 1.5]],
        metal: ['#8d9989', '#e1e7d3', '#414f44'],
        fin: '#74836e',
        stripe: '#dca748',
    },
    [TEXTURE_KEYS.MISSILE]: {
        width: 109,
        body: 'M 2 18 Q 5 12 15 11.5 H 91 L 104 13.5 V 22.5 L 91 24.5 H 15 Q 5 24 2 18 Z',
        fins: 'M 73 13 L 85 2 H 98 L 95 14 Z M 73 23 L 85 34 H 98 L 95 22 Z',
        noseRudder: [41, 48, 3],
        nozzleInset: 14,
        bands: [[15, 4], [54, 2], [89, 4]],
        metal: ['#95a38a', '#f0f3d7', '#475f52'],
        fin: '#728965',
        stripe: '#e0852d',
    },
    [TEXTURE_KEYS.MISSILE_2]: {
        width: 144,
        body: 'M 1 18 Q 17 10 35 10 H 106 L 139 13 V 23 L 106 26 H 35 Q 17 26 1 18 Z',
        fins: 'M 51 12 L 93 1 H 108 L 105 13 Z M 51 24 L 93 35 H 108 L 105 23 Z '
            + 'M 117 14 L 133 4 H 141 L 138 15 Z M 117 22 L 133 32 H 141 L 138 21 Z',
        noseRudder: [28, 39, 7],
        nozzleInset: 14,
        bands: [[27, 5], [46, 2], [107, 6], [116, 2]],
        metal: ['#96a6bb', '#f2f5ff', '#46536c'],
        fin: '#697493',
        stripe: '#8555be',
    },
    [TEXTURE_KEYS.S300_MISSILE]: {
        width: 112,
        body: 'M 3 18 Q 9 12 32 11 H 91 L 108 14 V 22 L 91 25 H 32 Q 9 24 3 18 Z',
        fins: 'M 62 13 L 72 6 H 80 L 78 13 Z M 62 23 L 72 30 H 80 L 78 23 Z '
            + 'M 82 13 L 96 3 H 106 L 103 14 Z M 82 23 L 96 33 H 106 L 103 22 Z',
        noseRudder: [18, 29, 7],
        nozzleInset: 16,
        bands: [[36, 4], [86, 2]],
        metal: ['#acb3a0', '#eef0d8', '#606e62'],
        fin: '#788b6d',
        stripe: '#a94832',
    },
    [TEXTURE_KEYS.S500_MISSILE]: {
        width: 140,
        body: 'M 1 18 L 33 9 H 113 L 136 14 V 22 L 113 27 H 33 Z',
        fins: 'M 40 12 L 70 2 L 62 12 Z M 40 24 L 70 34 L 62 24 Z '
            + 'M 88 12 L 129 1 L 120 13 Z M 88 24 L 129 35 L 120 23 Z',
        noseRudder: [23, 38, 5],
        nozzleInset: 17,
        bands: [[34, 5], [44, 2], [103, 3], [113, 6]],
        metal: ['#33344c', '#8891ad', '#121320'],
        fin: '#751d39',
        stripe: '#ff3842',
    },
    [TEXTURE_KEYS.S400_MISSILE]: {
        width: 130,
        body: 'M 2 18 Q 15 10 45 10 H 109 L 125 14 V 22 L 109 26 H 45 Q 15 26 2 18 Z',
        fins: 'M 43 12 L 65 7 H 72 L 68 12 Z M 43 24 L 65 29 H 72 L 68 24 Z '
            + 'M 94 13 L 119 2 L 122 6 L 118 14 Z M 94 23 L 119 34 L 122 30 L 118 22 Z',
        noseRudder: [22, 35, 6],
        nozzleInset: 15,
        bands: [[51, 4], [57, 1.5], [110, 2]],
        metal: ['#6c8394', '#bccbd6', '#35465a'],
        fin: '#576f89',
        stripe: '#e3b45f',
    },
};

// Rasterize directly from the paths so enlarged cards never sample combat sprites.
export function missilePreview(textures, key) {
    const preview = 'info-' + key;
    if (textures.exists(preview)) return preview;
    const homing = key === TEXTURE_KEYS.HOMING_MISSILE;
    const skin = SKINS[key];
    const width = homing ? 82 : skin.width;
    const scale = 5;
    const texture = textures.createCanvas(preview, width * scale, 36 * scale);
    const context = texture.getContext();
    context.scale(scale, scale);
    if (homing) drawHomingMissile(context, true);
    else drawMissile(context, skin, 0);
    texture.refresh();
    return preview;
}

export function prepareAircraftMissiles(textures) {
    for (const key of [TEXTURE_KEYS.MISSILE, TEXTURE_KEYS.MISSILE_2]) {
        if (textures.exists(key)) continue;
        const skin = SKINS[key];
        // Preserve the original sprite bounds at both graphics settings.
        const width = Math.round(skin.width * RENDER_SCALE);
        const height = Math.round((key === TEXTURE_KEYS.MISSILE ? 36 : 37) * RENDER_SCALE);
        const texture = textures.createCanvas(key, width, height);
        const context = texture.getContext();
        context.scale(width / skin.width, height / 36);
        drawMissile(context, skin, 0);
        texture.refresh();
    }
}

export function prepareGroundMissileTexture(textures, key) {
    if (textures.exists(key)) {
        return;
    }

    const skin = SKINS[key];
    const height = 36 * RENDER_SCALE;
    const width = skin.width * RENDER_SCALE;
    const frames = [['straight', 0], ['steer-up', -4], ['steer-down', 4]];
    const texture = textures.createCanvas(key, width * frames.length, height);
    const context = texture.getContext();
    for (const [index, [name, deflection]] of frames.entries()) {
        const x = width * index;
        texture.add(name, 0, x, 0, width, height);
        context.save();
        context.translate(x, 0);
        context.scale(RENDER_SCALE, RENDER_SCALE);
        drawMissile(context, skin, deflection);
        context.restore();
    }
    texture.refresh();
}

function drawMissile(context, skin, deflection) {
    context.strokeStyle = '#26343b';
    context.lineWidth = 0.9;
    context.lineJoin = 'round';
    const fins = new Path2D(skin.fins);
    context.fillStyle = skin.fin;
    context.fill(fins);
    context.stroke(fins);

    if (skin.noseRudder) drawRudders(context, skin, deflection);
    drawBody(context, skin);
}

function drawRudders(context, skin, deflection) {
    const [hinge, tip, top] = skin.noseRudder;
    const rudders = new Path2D(
        `M ${hinge} 14 L ${tip} ${top + deflection} H ${tip + 3} L ${tip} 14 Z `
        + `M ${hinge} 22 L ${tip} ${36 - top + deflection} H ${tip + 3} L ${tip} 22 Z`
    );
    context.fillStyle = skin.metal[0];
    context.fill(rudders);
    context.stroke(rudders);
}

function drawBody(context, skin) {
    const body = new Path2D(skin.body);
    const metal = context.createLinearGradient(0, 10, 0, 26);
    metal.addColorStop(0, skin.metal[0]);
    metal.addColorStop(0.32, skin.metal[1]);
    metal.addColorStop(1, skin.metal[2]);
    context.fillStyle = metal;
    context.fill(body);
    context.stroke(body);

    context.save();
    context.clip(body);
    context.fillStyle = skin.stripe;
    for (const [x, width] of skin.bands) {
        context.fillRect(x, 10, width, 16);
    }
    context.fillStyle = 'rgba(27, 41, 49, 0.6)';
    context.fillRect(21, 11, 1.5, 14);
    const panel = Math.min(64, skin.width - 44);
    context.fillRect(panel, 19, 14, 2.5);
    context.fillStyle = 'rgba(255, 255, 255, 0.52)';
    context.fillRect(panel, 18, 14, 1);
    context.restore();

    const bottom = skin.nozzleInset;
    context.fillStyle = '#26343b';
    context.fillRect(skin.width - 6, bottom - 1, 4, 38 - 2 * bottom);
    context.fillStyle = skin.metal[0];
    context.fillRect(skin.width - 4, bottom, 2, 36 - 2 * bottom);
}
