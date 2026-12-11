import { LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS } from '../identifiers';
import { uiText } from '../ui';
import { DESIGN_WIDTH, onViewportResize, screenData } from '../viewport';

export class LoadingBar {
    constructor(scene) {
        this._scene = scene;
        this._stage = scene.add.container();
        this._track = scene.add.graphics();
        this._trail = scene.add.graphics();
        this._dragon = scene.add.sprite(0, 0, TEXTURE_KEYS.DRAGON_FORMS, 'age0-1').setOrigin(0.5, 0.56);
        this._readout = scene.add.text(0, 0, '', { ...uiText(24, '#ffdf9b'), fontStyle: 'bold' }).setOrigin(0.5);
        this._stage.add([this._track, this._trail, this._dragon, this._readout]);
        this._progress = { value: 0 };
        const wings = scene.cache.audio.exists(SOUND_KEYS.WINGS) ? scene.sound.add(SOUND_KEYS.WINGS) : null;
        let previous = -1;
        const draw = time => {
            const frame = Math.floor(time / 62.5) % 12;
            this._draw(frame);
            if (frame === 3 && frame !== previous) {
                wings?.play({ volume: 0.06 });
            }
            previous = frame;
        };
        const layout = () => this._draw(0);
        layout();
        const unsubscribe = onViewportResize(scene, layout);
        const onProgress = value => {
            this._readout.setText(Math.round(value * 100) + '%');
            this._tween?.remove();
            this._tween = scene.tweens.add({ targets: this._progress, value, duration: 220, ease: 'Cubic.Out' });
        };
        onProgress(0);
        scene.load.on('progress', onProgress);
        scene.events.on(Phaser.Scenes.Events.UPDATE, draw);
        scene.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            unsubscribe();
            wings?.destroy();
            scene.load.off('progress', onProgress);
            scene.events.off(Phaser.Scenes.Events.UPDATE, draw);
        });
    }

    get graphicsElements() {
        return [this._stage];
    }

    _draw(frame) {
        const width = Math.min(screenData.width - 240, DESIGN_WIDTH * 0.63);
        const x = (screenData.width - width) / 2;
        const centerY = screenData.bottom - 116;
        const offset = this._progress.value * width;
        this._track.clear().fillStyle(0x151d28, 0.96)
            .fillRoundedRect(x - 8, centerY - 30, width + 16, 60, 30)
            .lineStyle(2, 0x7f6849)
            .strokeRoundedRect(x - 8, centerY - 30, width + 16, 60, 30)
            .fillStyle(0x0b121c).fillRoundedRect(x, centerY - 21, width, 42, 21);
        const trail = this._trail.clear();
        if (offset > 0) {
            trail.fillStyle(0x54d3b3, 0.52)
                .fillRoundedRect(x, centerY - 21, offset, 42, Math.min(21, offset / 2))
                .fillStyle(0x9bf0d1).fillRoundedRect(x, centerY - 7, offset, 14, Math.min(7, offset / 2));
        }
        this._dragon.setPosition(x + offset, centerY)
            .setFrame('age0-' + (frame + 1)).setDisplaySize(176, 137);
        this._readout.setPosition(x + width / 2, centerY + 78);
    }
}
