import { CAMPAIGN_LEVELS, LEVEL_BACKGROUNDS } from '../../constants';
import { TEXTURE_KEYS, resourceKey } from '../../identifiers';
import { DESIGN_WIDTH, screenData } from '../../viewport';
import { BattleCity } from './BattleCity';
import { BattleWater } from './BattleWater';

// Episode order also selects the matching time of day in LEVEL_BACKGROUNDS.
const VOICES_CITIES = [
    'kazan', 'samara', 'ufa', 'perm', 'tomsk', 'omsk', 'tula', 'pskov',
    'tver', 'irkutsk', 'kirov', 'kaliningrad', 'ryazan', 'yaroslavl', 'moscow',
];

function findLowSunPosition(source, { width, height }) {
    // Read a small copy of the skyline once so the sun can keep a steady height in flight.
    const canvas = document.createElement('canvas');
    const rows = 144;
    const columns = Math.ceil(source.width * rows / source.height);
    canvas.width = columns;
    canvas.height = rows;
    const context = canvas.getContext('2d');
    context.drawImage(source, 0, 0, columns, rows);
    const { data } = context.getImageData(0, 0, columns, rows);
    const alphaAt = (x, y) => data[(y * columns + x) * 4 + 3];

    let best;
    for (const fraction of [0.70, 0.65, 0.75, 0.60, 0.80, 0.55, 0.85]) {
        const x = width * fraction;
        const column = Math.floor(x / height * source.height / source.width * columns);
        const skyline = [-4, -2, 0, 2, 4].map(offset => {
            const sample = ((column + offset) % columns + columns) % columns;
            for (let y = Math.floor(rows * 0.25); y < rows - 1; y++) {
                if (alphaAt(sample, y) >= 192 && alphaAt(sample, y + 1) >= 192) return y / rows;
            }
            return 0.63;
        }).sort((a, b) => a - b);
        const horizon = skyline[2];
        // Prefer open sky near the horizon over the tops of individual towers or peaks.
        const score = Math.abs(fraction - 0.70) * 0.2 + Math.max(0, 0.54 - horizon, horizon - 0.66);
        if (!best || score < best.score) {
            best = { x, heightRatio: horizon - 0.009, score };
        }
    }
    return best;
}

export function selectBattleBackground(scene) {
    const { index, isDlc, isUnlim, difficultyLevel = index } = scene.info;
    if (isUnlim) {
        const campaignCount = CAMPAIGN_LEVELS.length;
        const voicesCount = scene.model.canFlyVoices(1) ? VOICES_CITIES.length : 0;
        const pick = Phaser.Math.Between(1, campaignCount + voicesCount);
        if (pick > campaignCount) {
            const level = pick - campaignCount;
            return { level, city: VOICES_CITIES[level - 1] };
        }
        return { level: pick };
    }
    return { level: index, difficultyLevel, city: isDlc && VOICES_CITIES[index - 1] };
}

export function preloadBattleBackground(scene, { city }) {
    if (!city) return;
    const texture = 'voices-city-' + city;
    if (!scene.textures.exists(texture)) {
        scene.load.image(texture, './assets/sprites/voices/' + city + '.webp');
    }
    return texture;
}

export class BattleBackground {
    constructor(scene, { level, difficultyLevel = level }, cityTexture) {
        const atmosphere = LEVEL_BACKGROUNDS[level - 1];
        const city = cityTexture ?? resourceKey.background(difficultyLevel);
        this.speed = scene.info.velocity;
        this.cityDrop = BattleWater.hasWater(city) ? 0 : 0.055;
        this.cityLife = new BattleCity(scene, city, atmosphere.sky);
        const cityLayer = BattleWater.prepareTexture(scene, city, this.cityLife.texture);
        this.sky = scene.add.image(0, 0, atmosphere.sky).setOrigin(0).setDepth(-7);
        this.layers = [
            [atmosphere.clouds, 0.45, -5],
            [cityLayer, 1, -4],
            [TEXTURE_KEYS.TREES_MID, 1.5, -2],
            [TEXTURE_KEYS.TREES_NEAR, 2.2, -1],
        ].map(([texture, speedMultiplier, depth]) => {
            const source = scene.textures.get(texture).getSourceImage();
            const sprite = scene.add.tileSprite(0, 0, screenData.width, screenData.height, texture)
                .setOrigin(0).setTileScale(screenData.height / source.height).setDepth(depth);
            if (depth >= -2) {
                sprite.setTint(depth === -1 ? 0x87918c : 0xa0aaa6);
            }
            return { sprite, speedMultiplier, textureHeight: source.height };
        });
        this.water = BattleWater.create(scene, city, this.layers[1].sprite, scene.model.highGraphics);

        if (atmosphere.celestial) {
            const { x, heightRatio } = atmosphere.lowSun
                ? findLowSunPosition(scene.textures.get(city).getSourceImage(), screenData)
                : { x: screenData.width * 0.7, heightRatio: 0.19 };
            this.celestialHeight = heightRatio + (atmosphere.lowSun ? this.cityDrop : 0);
            this.celestialBody = scene.add.image(x, 0, atmosphere.celestial).setDepth(-6);
        }
        this.layout();
    }

    layout() {
        this.sky.setDisplaySize(screenData.width, screenData.height);
        if (this.celestialBody) {
            const size = screenData.height * 0.17;
            this.celestialBody.setDisplaySize(size, size).setY(screenData.height * this.celestialHeight);
        }
        this.layers[1].sprite.setY(screenData.height * this.cityDrop);
        for (const { sprite, textureHeight } of this.layers) {
            sprite.setSize(screenData.width, screenData.height - sprite.y)
                .setTileScale(screenData.height / textureHeight);
        }
        this.water?.update(0);
        this.cityLife.update(this.layers[1].sprite, 0);
    }

    update(delta) {
        const distance = DESIGN_WIDTH / 10000 * this.speed * delta / (1000 / 60);
        for (const { sprite, speedMultiplier } of this.layers) {
            // Tile offsets use texture pixels; keep the visible speed independent of scale.
            sprite.tilePositionX = (sprite.tilePositionX + distance * speedMultiplier / sprite.tileScaleX)
                % sprite.displayFrame.width;
        }
        this.water?.update(delta);
        const city = this.layers[1].sprite;
        this.cityLife.update(city, delta, distance / city.tileScaleX);

        const body = this.celestialBody;
        if (!body) {
            return;
        }

        // Wrap the sun or moon only after it has fully left the screen.
        const halfWidth = body.displayWidth / 2;
        const span = screenData.width + body.displayWidth;
        const x = body.x - distance * 0.1 + halfWidth;
        body.x = ((x % span + span) % span) - halfWidth;
    }
}
