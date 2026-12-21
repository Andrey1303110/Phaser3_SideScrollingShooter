import { FRAME_KEYS, SOUND_KEYS } from '../../identifiers';

export function syncPreviewFlight(dragon, y, distance, wings, volume = 0.08) {
    dragon.on(Phaser.Animations.Events.ANIMATION_UPDATE, (animation, frame) => {
        const phase = (frame.index - 1) / animation.frames.length;
        dragon.setY(y + distance * Math.cos(phase * Math.PI * 2));
        if (frame.textureFrame === FRAME_KEYS.DRAGON4 && !dragon.scene.sound.isPlaying(SOUND_KEYS.WINGS)) {
            wings.play({ volume });
        }
    });
}
