import { RENDER_SCALE, SPRITES, DESIGN_WIDTH, screenData as viewport, battleBounds as screenData } from '../../viewport';
import { BACKGROUND_SCROLL_SPEED, CAMPAIGN_LEVELS, LEVEL_BACKGROUNDS } from '../../constants';
import { TEXTURE_KEYS, resourceKey } from '../../identifiers';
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
        const campaignCount = Math.min(scene.model.currentLevelScene - 1, CAMPAIGN_LEVELS.length);
        const voicesCount = scene.model.canFlyVoices(1) ? Math.min(scene.model.voices.mission - 1, VOICES_CITIES.length) : 0;
        const pick = Phaser.Math.Between(1, campaignCount + voicesCount);
        if (pick > campaignCount) {
            const level = pick - campaignCount;
            return { level, city: VOICES_CITIES[level - 1] };
        }
        return { level: pick };
    }
    return { level: index, difficultyLevel, city: isDlc && VOICES_CITIES[index - 1] };
}

export function preloadBattleBackground(scene, { city, level, difficultyLevel = level }) {
    const load = (key, file) => {
        if (scene.textures.exists(key)) return;
        scene.load.image(key, SPRITES + file + '.png');
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            if (scene.textures.exists(key)) scene.textures.remove(key);
        });
    };
    if (!city) {
        load(resourceKey.background(difficultyLevel), 'bg' + difficultyLevel);
        return;
    }
    const texture = 'voices-city-' + city;
    load(texture, 'voices/' + city);
    return texture;
}

// Reuse the source texture directly. Phaser TileSprite otherwise builds another
// power-of-two copy of each panorama for WebGL repeat sampling.
class Panorama {
    constructor(scene, key, speed, depth, y = 0) {
        this.scene = scene;
        this.speed = speed;
        this.depth = depth;
        this.displayTexture = scene.textures.get(key);
        this.displayFrame = this.displayTexture.get();
        this.tilePositionX = 0;
        this.y = y;
        this.images = [];
    }

    layout() {
        this.width = screenData.width;
        this.tileScaleX = this.tileScaleY = viewport.height / (576 * RENDER_SCALE);
        const { width, height } = this.displayFrame;
        const top = this.depth >= -2 ? screenData.height - height * this.tileScaleY : this.y;
        const count = Math.ceil(this.width / (width * this.tileScaleX)) + 1;
        while (this.images.length < count) {
            const image = this.scene.add.image(0, 0, this.displayTexture.key, this.displayFrame.name)
                .setOrigin(0).setDepth(this.depth);
            if (this.depth >= -2) image.setTint(this.depth === -1 ? 0x87918c : 0xa0aaa6);
            this.images.push(image);
        }
        for (const image of this.images) image.setScale(this.tileScaleX).setY(top);
        this.scroll(0);
    }

    scroll(distance) {
        const width = this.displayFrame.width;
        this.tilePositionX = (this.tilePositionX + distance * this.speed / this.tileScaleX) % width;
        for (let i = 0; i < this.images.length; i++) {
            const x = (width * i - this.tilePositionX) * this.tileScaleX;
            this.images[i].setX(x).setVisible(x < this.width);
        }
    }
}

export class BattleBackground {
    constructor(scene, { level, difficultyLevel = level }, cityTexture) {
        const atmosphere = LEVEL_BACKGROUNDS[level - 1];
        const city = cityTexture ?? resourceKey.background(difficultyLevel);
        this.cityDrop = BattleWater.hasWater(city) ? 0 : 0.055;
        this.cityLife = new BattleCity(scene, city, atmosphere.sky);
        const cityLayer = BattleWater.prepareTexture(scene, city, this.cityLife.texture);
        this.sky = scene.add.image(0, 0, atmosphere.sky).setOrigin(0).setDepth(-7);
        this.effects = scene.effects;
        this.city = new Panorama(scene, cityLayer, 1, -4, screenData.height - viewport.height + viewport.height * this.cityDrop);
        this.layers = [
            new Panorama(scene, atmosphere.clouds, 0.45, -5),
            this.city,
            new Panorama(scene, TEXTURE_KEYS.TREES_MID, 1.5, -2),
            new Panorama(scene, TEXTURE_KEYS.TREES_NEAR, 2.2, -1),
        ];
        this.water = BattleWater.create(scene, city, this.city, scene.model.highGraphics);

        if (atmosphere.celestial) {
            const { x, heightRatio } = atmosphere.lowSun
                ? findLowSunPosition(scene.textures.get(city).getSourceImage(), viewport)
                : { x: screenData.width * 0.7, heightRatio: 0.19 };
            this.celestialHeight = heightRatio + (atmosphere.lowSun ? this.cityDrop : 0);
            this.celestialBody = scene.add.image(x, 0, atmosphere.celestial).setDepth(-6);
        }
        this.layout();
    }

    layout() {
        this.sky.setDisplaySize(screenData.width, screenData.height);
        if (this.celestialBody) {
            const size = viewport.height * 0.17;
            this.celestialBody.setDisplaySize(size, size).setY(screenData.height - viewport.height + viewport.height * this.celestialHeight);
        }
        for (const layer of this.layers) layer.layout();
        this.detailAge = 0;
        this.detailTravel = 0;
        this.detailClock = 0;
        this.water?.update(0, this.effects.level);
        this.cityLife.update(this.city, 0);
    }

    update(delta) {
        const distance = DESIGN_WIDTH / 10000 * BACKGROUND_SCROLL_SPEED * delta / (1000 / 60);
        for (const layer of this.layers) layer.scroll(distance);
        this.detailAge += delta;
        this.detailTravel += distance;
        this.detailClock += delta;
        const interval = this.effects.detailInterval;
        if (this.detailClock >= interval - 0.5) {
            this.detailClock = Math.max(0, this.detailClock - interval) % interval;
            this.water?.update(this.detailAge, this.effects.level);
            this.cityLife.update(this.city, this.detailAge, this.detailTravel / this.city.tileScaleX);
            this.detailAge = 0;
            this.detailTravel = 0;
        } else {
            // Keep all landmarks registered to the moving skyline between redraws.
            this.water?.scroll(distance);
            this.cityLife.scroll(distance);
        }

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
