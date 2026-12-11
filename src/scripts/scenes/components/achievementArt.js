import { LEVEL_BACKGROUNDS } from '../../constants';
import { TEXTURE_KEYS, resourceKey } from '../../identifiers';

export function drawAchievementArt(scene, parent, entry, x, y, size) {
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
