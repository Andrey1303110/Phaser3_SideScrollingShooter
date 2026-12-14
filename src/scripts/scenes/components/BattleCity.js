import { DetailSprites } from '../../battleArt';
import { RENDER_SCALE } from '../../viewport';
import { TEXTURE_KEYS } from '../../identifiers';
import { BattleCityParts } from './BattleCityParts';
import { CITY_LIFE } from './cityLifeDetails';

const TAU = Math.PI * 2;
const LAMP = 0xffcb83;
const SMOKE_TINTS = {
    [TEXTURE_KEYS.SKY_DAY]: [163, 185, 195],
    [TEXTURE_KEYS.SKY_DAWN]: [176, 152, 172],
    [TEXTURE_KEYS.SKY_SUNSET]: [183, 145, 136],
    [TEXTURE_KEYS.SKY_TWILIGHT]: [131, 147, 176],
    [TEXTURE_KEYS.SKY_NIGHT]: [109, 133, 171],
};

function smokeTexture(scene, sky) {
    const key = 'city-smoke-' + sky;
    if (scene.textures.exists(key)) return key;

    const size = 64;
    const pixels = size * RENDER_SCALE;
    const texture = scene.textures.createCanvas(key, pixels * 3, pixels);
    const context = texture.getContext();
    context.scale(RENDER_SCALE, RENDER_SCALE);
    const [r, g, b] = SMOKE_TINTS[sky];
    const random = new Phaser.Math.RandomDataGenerator(['city-smoke']);
    for (let frame = 0; frame < 3; frame++) {
        for (let lobe = 0; lobe < 9; lobe++) {
            const x = frame * size + 32 + random.realInRange(-13, 13);
            const y = 31 + random.realInRange(-12, 12);
            const radius = random.realInRange(11, 17);
            const shade = lobe / 2 - (y - 24) * 0.8;
            const color = [r + shade, g + shade, b + shade].map(Math.round).join(',');
            const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
            gradient.addColorStop(0, `rgba(${color},0.48)`);
            gradient.addColorStop(0.45, `rgba(${color},0.31)`);
            gradient.addColorStop(1, `rgba(${color},0)`);
            context.fillStyle = gradient;
            context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }
        texture.add(frame, 0, frame * pixels, 0, pixels, pixels);
    }
    texture.refresh();
    return key;
}

function glow(graphics, x, y, radius, color, intensity) {
    for (let ring = 3; ring > 0; ring--) {
        graphics.fillStyle(color, intensity * (4 - ring) * 0.075);
        graphics.fillCircle(x, y, radius * ring / 3);
    }
    graphics.fillStyle(0xffedd1, intensity * 0.85);
    graphics.fillCircle(x, y, Math.max(0.65, radius * 0.19));
}

function drawLighthouse(graphics, offset, [x, y, range], time, daylight) {
    const angle = time * 1.21 + x;
    const origin = offset + x;
    const distance = range * Math.cos(angle);
    const behind = Math.sin(angle) < 0;
    if (!behind) {
        for (let band = 3; band > 0; band--) {
            const width = band * 2.4;
            graphics.fillStyle(0xffe5a7, daylight ? 0.036 : 0.071);
            const end = origin + distance * (0.43 + band * 0.19);
            graphics.fillTriangle(origin, y, end, y - width, end, y + width * 0.56);
        }
    }
    glow(graphics, origin, y, 6.5, LAMP, behind ? 0.34 : 0.65 + 0.30 * Math.sin(angle));
}

function drawFlag(graphics, offset, [x, y, length, height, upper, lower], time) {
    let leftX = offset + x;
    let leftY = y;
    for (let segment = 1; segment <= 6; segment++) {
        const u = segment / 6;
        const rightX = offset + x + u * length * (0.94 + 0.06 * Math.sin(time * 5.4 + x));
        const rightY = y + u * (2.5 + Math.sin(time * 6 - u * 8 + x) * height * 0.43);
        for (const [strip, color] of [upper, lower].entries()) {
            const row = height * strip / 2;
            const bottom = row + height / 2;
            graphics.fillStyle(color, 0.95);
            graphics.fillPoints([
                { x: leftX, y: leftY + row }, { x: rightX, y: rightY + row },
                { x: rightX, y: rightY + bottom }, { x: leftX, y: leftY + bottom },
            ], true);
        }
        leftX = rightX;
        leftY = rightY;
    }
}

function drawTraffic(graphics, offset, road, time, daylight, visibleWidth, pedestrians) {
    const length = road.getLength();
    const count = Math.ceil(length / 120);
    for (let i = 0; i < count; i++) {
        const direction = i % 2 ? -1 : 1;
        const speed = pedestrians ? 5 + i % 3 : 12 + i % 3 * 2;
        const u = Phaser.Math.Wrap(time * speed / length * direction + i * 0.381 + 0.13, 0, 1);
        const { x, y } = road.getPointAt(u);
        const screenX = offset + x;
        if (screenX < -8 || screenX > visibleWidth + 8) continue;
        const alpha = Math.min(1, u * 18, (1 - u) * 18);
        if (pedestrians) {
            const stride = Math.sin(time * 8 + i) * 1.2;
            graphics.lineStyle(1, 0x293554, alpha);
            graphics.lineBetween(screenX, y - 1.8, screenX + stride, y);
            graphics.lineBetween(screenX, y - 1.8, screenX - stride, y);
            graphics.fillStyle(i % 2 ? 0x576f8b : 0xad8f74, alpha);
            graphics.fillEllipse(screenX, y - 2.9, 2.1, 2.7, 6);
            graphics.fillStyle(0xc8a88b, alpha);
            graphics.fillCircle(screenX, y - 4.9, 0.95);
            continue;
        }
        const tangent = road.getTangentAt(u);
        graphics.save().translateCanvas(screenX, y)
            .rotateCanvas(Math.atan2(tangent.y, tangent.x)).scaleCanvas(direction, 1);
        graphics.fillStyle(0x222c3a, alpha).fillCircle(-2.4, -0.65, 0.65).fillCircle(2.3, -0.65, 0.65);
        graphics.fillStyle(daylight ? 0x536877 : 0x30394d, alpha).fillRect(-3.7, -2.7, 7.4, 1.85);
        graphics.fillStyle(0x7e91a2, alpha).fillPoints([
            { x: -2.6, y: -2.6 }, { x: -1.7, y: -3.9 },
            { x: 0.6, y: -3.9 }, { x: 2, y: -2.6 },
        ], true);
        graphics.fillStyle(0xffeed3, alpha * 0.9).fillRect(2.65, -2.25, 1.05, 0.85);
        graphics.fillStyle(0xf47658, alpha * 0.85).fillRect(-3.7, -2.25, 0.85, 0.85);
        graphics.restore();
    }
}

function drawBoat(graphics, offset, route, travel, time, daylight, index, visibleWidth, size) {
    const [start, end, waterline, kind] = route;
    const open = kind === 'open';
    const u = Phaser.Math.Wrap(0.32 + index * 0.47 - travel * (open ? 0.16 : 0.22) / (end - start), 0, 1);
    const x = offset + start + (end - start) * u;
    if (x < -49 || x > visibleWidth + 25) return;
    const bob = Math.sin(time * 2 + index);
    const y = waterline + bob * size * 0.45;
    const edge = Math.min(u, 1 - u) * (end - start);
    const alpha = Math.min(1, edge / (32 * size));

    // Work in a bow-right coordinate system, then mirror it to sail with the scroll.
    const scale = size * (open ? 0.87 : 1);
    graphics.save().translateCanvas(x, y).scaleCanvas(-scale, scale);
    for (let i = 0; i < 4; i++) {
        const tail = -18 - i * 7;
        const ripple = Math.sin(time * 2.5 - i) * 0.55;
        graphics.fillStyle(0xd5f2ff, (0.5 - i * 0.105) * alpha)
            .fillEllipse(tail, 2.4 + i * 1.6 + ripple, 16 - i * 2, 1.6, 8);
        graphics.fillEllipse(tail - 2, 1.2 - i * 0.85 + ripple, 13 - i * 1.8, 1.1, 8);
    }
    graphics.fillStyle(0x112e48, alpha * 0.45).fillEllipse(0, 3.1, 30, 2.2, 8);
    graphics.fillStyle(open ? 0xa85639 : 0x244e6c, alpha);
    graphics.fillPoints([
        { x: -15, y: -4 }, { x: 11, y: -4 }, { x: 17, y: -6 },
        { x: 13, y: 0 }, { x: 7, y: 2.5 }, { x: -12, y: 2.5 },
    ], true);
    graphics.lineStyle(1.4, daylight ? 0xf1e6d2 : 0xc8cfda, alpha)
        .beginPath().moveTo(-15, -4).lineTo(10, -4).lineTo(16, -5.7).strokePath();
    if (open) {
        graphics.fillStyle(0x563733, alpha).fillRect(-10, -6, 4, 1.5).fillRect(3, -5.8, 4, 1.5);
        graphics.fillStyle(0x394555, alpha).fillRect(-17, -6.4, 3.3, 6);
        graphics.fillStyle(0xe3b280, alpha).fillCircle(-4, -9.1, 1.45);
        graphics.fillStyle(0x375165, alpha).fillEllipse(-4, -6, 3.8, 4, 8);
    } else {
        graphics.fillStyle(daylight ? 0xecf0e4 : 0xa9b5c5, alpha).fillPoints([
            { x: -9, y: -4 }, { x: -8, y: -10.8 }, { x: 2.4, y: -10.8 },
            { x: 7, y: -5 }, { x: 7, y: -4 },
        ], true);
        graphics.fillStyle(daylight ? 0x456879 : 0xf5c98c, alpha)
            .fillRect(-6.4, -9.2, 2.3, 2.8).fillRect(-2.7, -9.2, 2.3, 2.8)
            .fillTriangle(1, -9.2, 1, -6.4, 4.2, -6.4);
        graphics.fillStyle(0x466074, alpha).fillRect(-5.5, -14, 0.85, 3.4);
        graphics.fillStyle(0xf3e4c3, alpha).fillCircle(-5.1, -14, 0.85);
    }
    graphics.restore();
}

function drawBirds(graphics, offset, width, height, time, daylight) {
    const travel = (time * 13 + width * 0.12) % (width + 112);
    const x = offset + travel - 56;
    const y = height * 0.24 + Math.sin(time * 0.33) * 9;
    graphics.lineStyle(0.9, daylight ? 0x405e71 : 0x425273, 0.79);
    for (let bird = 0; bird < 4; bird++) {
        const bodyX = x - bird * 12;
        const bodyY = y + bird * 2.1 + Math.sin(time * 1.2 + bird) * 2;
        const wing = Math.sin(time * 12 + bird * 1.5) * 2.2;
        graphics.beginPath();
        graphics.moveTo(bodyX - 3.4, bodyY - wing);
        graphics.lineTo(bodyX, bodyY + 0.35);
        graphics.lineTo(bodyX + 3.4, bodyY - wing * 0.8);
        graphics.strokePath();
    }
}

function drawFountain(graphics, offset, [origins, base], time) {
    for (const [side, origin] of origins.entries()) {
        for (let jet = 0; jet < 4; jet++) {
            for (let drop = 0; drop < 8; drop++) {
                const u = (time * 0.92 + drop / 8 + jet * 0.19 + side * 0.49) % 1;
                const width = 27 + jet * 3;
                const height = 23 - jet * 2.5 + Math.sin(time + jet) * 1.7;
                const x = offset + origin + width * u * (side ? -1 : 1);
                const y = base - 4 * height * u * (1 - u);
                graphics.fillStyle(0xffe5b5, Math.sin(Math.PI * u) * 0.7);
                graphics.fillCircle(x, y, 0.8 + u * 0.4);
            }
        }
    }
}

export class BattleCity {
    constructor(scene, texture, sky) {
        const name = texture.replace('voices-city-', '');
        this.details = CITY_LIFE[name];
        this.scene = scene;
        this.time = 0;
        this.boatTravel = 0;
        const road = this.details.bridge ?? this.details.walkway;
        this.road = road ? new Phaser.Curves.Spline(road) : null;
        this.daylight = sky === TEXTURE_KEYS.SKY_DAY;
        this.lights = new DetailSprites(scene, -2.89);
        this.graphics = scene.add.graphics().setDepth(-2.9);
        this.parts = new BattleCityParts(scene, texture, this.details);
        this.texture = this.parts.texture;
        this.smoke = [];
        if (this.details.smoke) {
            this.smokeKey = smokeTexture(scene, sky);
            const random = new Phaser.Math.RandomDataGenerator([texture]);
            const count = scene.model.highGraphics ? 9 : 6;
            const wind = random.realInRange(0.44, 0.67);
            for (const [x, y, width, height, inFront] of this.details.smoke) {
                const phase = random.frac();
                const duration = 3.6 + height / 28;
                for (let i = 0; i < count; i++) {
                    this.smoke.push({
                        x, y, width, height, phase: phase + i / count, duration, wind, depth: inFront ? -3.95 : -4.15,
                        size: random.realInRange(0.8, 1.16), frame: i % 3, sprites: [],
                    });
                }
            }
        }
    }

    _moveSmoke(start, tileWidth, tileCount, scale, cityY, visibleWidth) {
        for (const puff of this.smoke) {
            const { x, y, width, height, phase, duration, wind, size, frame, sprites, depth } = puff;
            const age = (this.time / duration + phase) % 1;
            const rise = age ** 1.36 * height;
            const drift = rise * (0.12 + age * wind);
            const spread = (width * 1.7 + height * age * 0.48) * size;
            const sway = Math.sin(phase * TAU + this.time * 1.9) * spread * age * 0.14;
            const density = Math.min(1, age * 16) * (1 - age) ** 1.25;
            for (let i = 0; i < tileCount || i < sprites.length; i++) {
                const px = start + i * tileWidth + x + drift + sway;
                const visible = i < tileCount && px > -spread && px < visibleWidth + spread;
                if (visible) {
                    sprites[i] ??= this.scene.add.image(0, 0, this.smokeKey, frame).setDepth(depth);
                    sprites[i].setVisible(true).setPosition(px * scale, cityY + (y - rise) * scale)
                        .setDisplaySize(spread * scale * 1.18, spread * scale)
                        .setAlpha(density * (this.daylight ? 0.75 : 0.67));
                } else {
                    sprites[i]?.setVisible(false);
                }
            }
        }
    }

    scroll(distance) {
        this.graphics.x -= distance;
        this.lights.scroll(distance);
        for (const puff of this.smoke) {
            for (const sprite of puff.sprites) if (sprite?.visible) sprite.x -= distance;
        }
        for (const crane of this.parts.cranes) {
            for (const image of crane.images) image.x -= distance;
        }
    }

    update(city, delta, scrollDistance = 0) {
        this.time += delta / 1000;
        this.boatTravel += scrollDistance / RENDER_SCALE;
        const { details, graphics, time, daylight } = this;
        const scale = city.tileScaleX * RENDER_SCALE;
        const width = city.displayFrame.width / RENDER_SCALE;
        const boatSize = city.displayFrame.height / RENDER_SCALE / 576;
        const visibleWidth = city.width / scale;
        // Treat each effect as part of the city tile, including effects that spill over its edges.
        const start = -city.tilePositionX / RENDER_SCALE - width;
        const copies = Math.ceil((visibleWidth + 140 - start) / width);
        graphics.clear().setScale(scale).setPosition(0, city.y);
        this._moveSmoke(start, width, copies, scale, city.y, visibleWidth);
        this.parts.drawCranes(graphics, start, width, copies, scale, city.y, time, daylight);
        for (let copy = 0; copy < copies; copy++) {
            const offset = start + copy * width;
            if (offset + width < -140 || offset > visibleWidth + 140) continue;
            for (const [index, [x, y]] of details.windows.entries()) {
                if (offset + x < -4 || offset + x > visibleWidth + 4) continue;
                const energy = Math.sin(time * (0.57 + index % 4 * 0.22) + x * 0.26);
                if (energy > -0.35) {
                    const size = (daylight ? 4.8 : 7.8) * scale;
                    this.lights.put('lamp', (offset + x) * scale, city.y + y * scale, size, size,
                        (energy + 0.35) * (daylight ? 0.27 : 0.51));
                }
            }
            for (const [x, y, radius] of details.beacons ?? []) {
                if (offset + x < -9 || offset + x > visibleWidth + 9) continue;
                const cycle = (time / 2.7 + x * 0.008 + y * 0.031) % 1;
                const intensity = Math.max(0, 1 - Math.abs(cycle - 0.20) / 0.145);
                const size = radius * 2.7 * scale;
                if (intensity) this.lights.put('beacon', (offset + x) * scale, city.y + y * scale, size, size, intensity);
            }
            for (const lighthouse of details.lighthouses ?? []) {
                drawLighthouse(graphics, offset, lighthouse, time, daylight);
            }
            for (const flag of details.flags ?? []) {
                drawFlag(graphics, offset, flag, time);
            }
            if (this.road) drawTraffic(graphics, offset, this.road, time, daylight, visibleWidth, Boolean(details.walkway));
            details.boats?.forEach((route, index) =>
                drawBoat(graphics, offset, route, this.boatTravel, time, daylight, index, visibleWidth, boatSize));
            if (details.birds) drawBirds(graphics, offset, width, city.displayFrame.height / RENDER_SCALE, time, daylight);
            if (details.fountain) drawFountain(graphics, offset, details.fountain, time);
        }
        this.lights.finish();
    }
}
