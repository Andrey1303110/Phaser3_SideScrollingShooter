import { DetailSprites } from '../../battleArt';
import { RENDER_SCALE } from '../../viewport';
// First open-water row in each city texture, below the shoreline and bridge piers.
const WATERLINE = {
    bg1: 371, bg2: 407, bg4: 411, bg5: 400, bg6: 424, bg7: 413,
    bg9: 401, bg10: 410, bg12: 446, bg13: 408, bg14: 387, bg15: 430,
    'voices-city-irkutsk': 441,
    'voices-city-kaliningrad': 431,
    'voices-city-kazan': 405,
    'voices-city-kirov': 433,
    'voices-city-moscow': 391,
    'voices-city-omsk': 416,
    'voices-city-perm': 441,
    'voices-city-pskov': 417,
    'voices-city-samara': 391,
    'voices-city-tomsk': 420,
    'voices-city-tver': 408,
    'voices-city-ufa': 424,
    'voices-city-yaroslavl': 392,
};
const ZAPORIZHZHIA_WATER = {
    foreground: 0.91, contrast: 0.57, reflectionMotion: 2.4, drift: 0.065, crestHeight: 2.6,
};
const DEFAULT_WATER = {
    foreground: 0.81, contrast: 0.32, reflectionMotion: 1, drift: 0, crestHeight: 1.4,
};

// The painted fountain fixes the origin of the animated jets in the Vinnytsia tile.
const FOUNTAIN = { x: 754, y: 422 };
const FOUNTAIN_PALETTE = [
    [0.65, 0.92, 1], [0.68, 0.78, 1], [0.94, 0.72, 0.91], [1, 0.89, 0.67],
];
const TAU = Math.PI * 2;

function fountainColor(time) {
    const position = time / 4 % FOUNTAIN_PALETTE.length;
    const index = Math.floor(position);
    const start = FOUNTAIN_PALETTE[index];
    const end = FOUNTAIN_PALETTE[(index + 1) % FOUNTAIN_PALETTE.length];
    return start.reduce((color, value, channel) => {
        return color * 256 + Math.round(255 * (value + (end[channel] - value) * (position - index)));
    }, 0);
}

function drawFountain(graphics, x, y, time) {
    const color = fountainColor(time);
    for (let jet = -10; jet <= 10; jet++) {
        const side = Math.sign(jet);
        const distance = Math.abs(jet);
        const pulse = Math.sin(time * 2.2 - distance * 0.47);
        const height = (jet === 0 ? 88 : 53 - distance * 2.9) * (1 + 0.20 * pulse);
        const originX = x + jet * 8;
        const reach = side * (7 + distance * 2.2) + Math.sin(time * 1.3 + jet) * 3;

        // Follow the water up the jet and back down to the river.
        graphics.lineStyle(jet === 0 ? 4 : 1.5, color, 0.36);
        graphics.beginPath();
        graphics.moveTo(originX, y);
        for (let step = 1; step <= 12; step++) {
            const travel = step / 12;
            graphics.lineTo(originX + reach * travel, y - 4 * height * travel * (1 - travel));
        }
        graphics.strokePath();

        graphics.fillStyle(0xe9fcff, 0.67);
        for (let drop = 0; drop < 5; drop++) {
            const travel = (time * (0.96 + distance * 0.02) + drop / 5 + distance * 0.13) % 1;
            const scatter = travel * Math.sin(time * 7 + jet + drop * 3) * 3;
            const size = jet === 0 ? 2.9 : 1.7;
            graphics.fillEllipse(originX + reach * travel + scatter,
                y - 4 * height * travel * (1 - travel), size, size, 8);
        }

        for (let row = 0; row < 5; row++) {
            const reflectionY = y + 4 + row * 4;
            const shimmer = 0.5 + 0.5 * Math.sin(time * 5 + jet * 0.65 + row * 1.9);
            graphics.fillStyle(color, (0.26 - row * 0.037) * shimmer);
            graphics.fillEllipse(originX + Math.sin(time * 2.5 + row) * 4, reflectionY, 6 + row * 2, 1.25, 8);
        }
    }
}

export class BattleWater {
    static hasWater(texture) {
        return Object.hasOwn(WATERLINE, texture);
    }

    static prepareTexture(scene, texture, cityTexture) {
        const waterline = WATERLINE[texture] && Math.round(WATERLINE[texture] * RENDER_SCALE);
        if (waterline === undefined) {
            return cityTexture;
        }

        const key = cityTexture + '-clear-water';
        const source = scene.textures.get(cityTexture).getSourceImage();
        const { width, height } = source;
        const water = scene.textures.createCanvas(key, width, height);
        const context = water.getContext();
        context.drawImage(source, 0, 0);

        // Preserve the city lights and reflections while cooling the painted water below the shore.
        const luhansk = texture === 'bg14';
        const start = waterline - Math.round(height * 0.095);
        const peakStart = waterline - Math.round(height * 0.025);
        const peakEnd = waterline + Math.round(height * 0.022);
        const shadeEnd = waterline + Math.round(height * 0.21);
        const tintStart = waterline - height * (luhansk ? 0.027 : 0.012);
        const band = context.getImageData(0, start, width, height - start);
        const { data } = band;
        for (let y = start; y < height; y++) {
            const blend = Math.max(0, Math.min(1, (y - start) / (peakStart - start),
                (shadeEnd - y) / (shadeEnd - peakEnd)));
            const shade = (luhansk ? 0.64 : 0.46) * blend * blend * (3 - 2 * blend);
            const tint = (luhansk ? 0.91 : 0.58) * Math.min(1, Math.max(0, (y - tintStart) / (height * 0.037)));
            const rowEnd = (y - start + 1) * width * 4;
            for (let i = rowEnd - width * 4; i < rowEnd; i += 4) {
                const light = 0.21 * data[i] + 0.72 * data[i + 1] + 0.07 * data[i + 2];
                const brightness = light / 255;
                const tone = 1 - shade * (1 - brightness ** 2);
                const mix = tint * (1 - brightness ** 2);
                const waterLight = light * tone;
                data[i] = data[i] * tone * (1 - mix) + waterLight * 0.55 * mix;
                data[i + 1] = data[i + 1] * tone * (1 - mix) + (waterLight * 1.22 + 10) * mix;
                data[i + 2] = data[i + 2] * tone * (1 - mix) + (waterLight * 1.63 + 23) * mix;
            }
        }
        context.putImageData(band, 0, start);
        water.refresh();
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(key));
        return key;
    }

    static create(scene, texture, city, animateReflections) {
        const waterline = WATERLINE[texture] && Math.round(WATERLINE[texture] * RENDER_SCALE);
        return waterline === undefined ? null : new BattleWater(scene, texture, city, waterline, animateReflections);
    }

    constructor(scene, texture, city, waterline, animateReflections) {
        this.scene = scene;
        this.crests = new DetailSprites(scene, -3.01);
        this.graphics = scene.add.graphics().setDepth(-3);
        this.city = city;
        this.fountain = texture === 'bg6' ? { x: FOUNTAIN.x * RENDER_SCALE, y: FOUNTAIN.y * RENDER_SCALE } : null;
        this.motion = texture === 'bg12' ? ZAPORIZHZHIA_WATER : DEFAULT_WATER;
        this.rippleContrast = texture === 'bg14' ? 0.48 : this.motion.contrast;
        this.time = 0;
        const { width, height } = city.displayFrame;
        const random = new Phaser.Math.RandomDataGenerator([texture]);
        const foreground = height * this.motion.foreground;
        this.reflections = animateReflections ? this._createReflections(waterline, foreground) : [];
        this.ripples = [];
        for (let y = waterline + 3; y < foreground; y += height * 0.018) {
            const depth = (y - waterline) / (foreground - waterline);
            const spacing = height * (0.088 + depth * 0.044) * (animateReflections ? 1 : 1.5);
            for (let x = 0; x < width; x += spacing) {
                this.ripples.push({
                    x: x + random.frac() * spacing,
                    y: y + random.frac() * height * 0.014,
                    length: height * (0.019 + depth * 0.027) * random.realInRange(0.5, 1.5),
                    thickness: height * (0.0018 + depth * 0.0014),
                    phase: random.frac() * TAU,
                    rate: random.realInRange(1.5, 3.8),
                });
            }
        }
    }

    _createReflections(waterline, foreground) {
        const { city } = this;
        const reflections = [];
        const source = city.displayTexture;
        const defaultFrame = source.firstFrame;
        const stripHeight = Math.round(3 * RENDER_SCALE);
        // Reuse the painted reflection in small strips so nearby rows can drift at different speeds.
        for (let y = waterline; y + stripHeight <= foreground; y += stripHeight) {
            const frame = `water-strip-${y}`;
            if (!source.has(frame)) {
                source.add(frame, city.displayFrame.sourceIndex, 0, y, city.displayFrame.width, stripHeight);
            }
            const blend = Math.min(1, (y - waterline + 1) / 8, (foreground - y) / 10);
            reflections.push({ frame, y, blend, images: [] });
        }
        // The next visit must still use the full city tile as the default frame.
        source.firstFrame = defaultFrame;
        return reflections;
    }

    _moveReflections(visibleWidth, tileWidth) {
        const { city, scene, time } = this;
        const copies = Math.ceil(visibleWidth / tileWidth) + 1;
        const scale = city.tileScaleX;
        for (const { frame, y, blend, images } of this.reflections) {
            const offset = this.motion.reflectionMotion * blend * (Math.sin(time * 2.2 - y * 0.27) * 1.7
                + Math.sin(time * 0.95 + y * 0.13) * 1.5);
            const startX = Phaser.Math.Wrap(offset - city.tilePositionX, -tileWidth, 0);
            while (images.length < copies) {
                images.push(scene.add.image(0, 0, city.displayTexture.key, frame)
                    .setOrigin(0).setDepth(-3.1).setAlpha(blend * 0.6));
            }
            images.forEach((image, index) => {
                image.setVisible(index < copies).setScale(scale)
                    .setPosition((startX + index * tileWidth) * scale, city.y + y * scale)
                    .setAlpha(blend * (0.55 + 0.1 * Math.sin(time * 1.8 + y * 0.11)));
            });
        }
    }

    scroll(distance) {
        this.graphics.x -= distance;
        this.crests.scroll(distance);
        for (const strip of this.reflections) {
            for (const image of strip.images) image.x -= distance;
        }
    }

    update(delta, level) {
        this.time += delta / 1000;
        const { graphics, city, time } = this;
        const tileWidth = city.displayFrame.width;
        const visibleWidth = city.width / city.tileScaleX;
        if (level < 2) {
            this._moveReflections(visibleWidth, tileWidth);
        } else if (this.level !== level) {
            for (const strip of this.reflections) {
                for (const image of strip.images) image.setVisible(false);
            }
        }
        this.level = level;
        graphics.clear().setPosition(0, city.y).setScale(city.tileScaleX, city.tileScaleY);

        // Include the previous tile so crests that cross the seam stay continuous.
        for (let offset = -city.tilePositionX - tileWidth; offset < visibleWidth + 60; offset += tileWidth) {
            for (let i = 0; i < this.ripples.length; i += level + 1) {
                const { x, y, length, thickness, phase, rate } = this.ripples[i];
                const wave = time * rate + phase;
                const travel = time * tileWidth * this.motion.drift;
                const crestX = (x + travel) % tileWidth + offset + Math.sin(wave * 0.6) * length * 0.65;
                if (crestX < -length || crestX > visibleWidth + length) continue;
                const gleam = (1 + Math.sin(wave)) * 0.5;
                const crestY = y + Math.sin(wave) * this.motion.crestHeight;
                const crestWidth = length * (0.65 + gleam * 0.5);
                const scale = city.tileScaleX;
                this.crests.put('ripple', crestX * scale, city.y + (crestY + thickness / 2) * scale,
                    crestWidth * scale, thickness * 2 * scale, this.rippleContrast * gleam * gleam);
            }
            if (this.fountain) {
                const x = offset + this.fountain.x;
                if (x > -150 && x < visibleWidth + 150) {
                    drawFountain(graphics, x, this.fountain.y, time);
                }
            }
        }
        this.crests.finish();
    }
}
