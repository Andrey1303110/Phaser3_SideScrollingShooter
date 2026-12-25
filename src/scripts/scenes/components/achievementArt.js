import { LEVEL_BACKGROUNDS } from '../../constants';
import { TEXTURE_KEYS, resourceKey } from '../../identifiers';

export function drawAchievementArt(scene, parent, entry, x, y, size) {
    if (entry.metric === 'airDefense') {
        const badge = scene.add.graphics().setPosition(x, y).setScale(size / 100);
        badge.fillStyle(0x163842).fillCircle(0, 0, 46).lineStyle(4, 0xf9c675).strokeCircle(0, 0, 44);
        badge.lineStyle(2, 0x8ccac6).strokeCircle(0, 0, 31).lineBetween(-38, 0, 38, 0).lineBetween(0, -38, 0, 38);
        badge.fillStyle(0xe3ede4).fillTriangle(0, -32, -7, -8, 7, -8).fillRect(-5, -9, 10, 30);
        badge.fillStyle(0xf9c675).fillTriangle(-5, 20, 5, 20, 0, 32);
        const rank = [10, 25, 50, 100, 200, 350].indexOf(entry.goal) + 1;
        for (let i = 0; i < rank; i++) badge.fillCircle(-25 + i * 10, 35, 3);
        parent.add(badge);
        return;
    }
    if (entry.metric === 'ram') {
        const badge = scene.add.graphics().setPosition(x, y).setScale(size / 100);
        badge.fillStyle(0x163842).fillCircle(0, 0, 46).lineStyle(4, 0xf9c675).strokeCircle(0, 0, 44);
        badge.fillStyle(0xffbd54).fillPoints(Array.from({ length: 16 }, (_, i) => {
            const radius = i % 2 ? 15 : 34;
            return { x: 6 + radius * Math.cos(i * Math.PI / 8), y: radius * Math.sin(i * Math.PI / 8) };
        }), true);
        badge.lineStyle(5, 0xfff8d4).lineBetween(-35, -8, -9, -8).lineBetween(-38, 2, 2, 2).lineBetween(-32, 12, -10, 12);
        parent.add(badge);
        return;
    }
    if (entry.location) {
        const key = resourceKey.background(entry.location);
        const texture = scene.textures.get(key);
        const frame = 'achievement-location';
        if (!texture.has(frame)) {
            const { width, height } = texture.getSourceImage();
            const side = Math.min(width, height);
            const defaultFrame = texture.firstFrame;
            texture.add(frame, 0, Math.floor((width - side) / 2), Math.floor((height - side) / 2), side, side);
            texture.firstFrame = defaultFrame;
        }
        const { sky } = LEVEL_BACKGROUNDS[entry.location - 1];
        parent.add([
            scene.add.image(x, y, sky).setDisplaySize(size, size),
            scene.add.image(x, y, key, frame).setDisplaySize(size, size),
        ]);
        return;
    }
    parent.add(scene.add.image(x, y, TEXTURE_KEYS.ACHIEVEMENT_PATCHES, entry.frame).setDisplaySize(size, size));
}
