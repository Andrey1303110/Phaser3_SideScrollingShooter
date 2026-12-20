import { DEPTH_LAYERS } from '../../constants';
import { TIMING } from '../../timing';
import { battleBounds, RENDER_SCALE, screenData, setBattleZoom } from '../../viewport';

export class AssaultCamera {
    constructor(scene, zoom) {
        this.scene = scene;
        this.zoom = zoom;
        this.scale = 1;
        const { cameras, events } = scene;
        // Keep the existing input camera and all controls in logical screen coordinates.
        this.world = cameras.add();
        this.world.inputEnabled = false;
        cameras.cameras.unshift(cameras.cameras.pop());
        cameras.main.setBackgroundColor('rgba(0,0,0,0)');
        this.layout();
        this.transition(zoom, TIMING.ASSAULT.zoomMs);
        events.on(Phaser.Scenes.Events.PRE_RENDER, this.partition, this);
        events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            events.off(Phaser.Scenes.Events.PRE_RENDER, this.partition, this);
            setBattleZoom(1);
        });
    }

    partition() {
        const hud = this.scene.cameras.main;
        for (const item of this.scene.children.list) {
            item.cameraFilter = item.depth >= DEPTH_LAYERS.UI ? this.world.id : hud.id;
        }
    }

    layout() {
        setBattleZoom(this.zoom);
        this.scene.physics.world.setBounds(0, 0, battleBounds.width, battleBounds.height);
        this.position();
    }

    position() {
        const { width, height } = screenData;
        const camera = this.world;
        const visibleWidth = width / this.scale;
        const visibleHeight = height / this.scale;
        const player = this.scene.player;
        this.left = Phaser.Math.Clamp((player?.x ?? 0) - visibleWidth * 0.3, 0, Math.max(0, battleBounds.width - visibleWidth));
        this.top = Phaser.Math.Clamp((player?.y ?? battleBounds.height / 2) - visibleHeight / 2, 0, Math.max(0, battleBounds.height - visibleHeight));
        camera.setZoom(RENDER_SCALE * this.scale).setScroll(
            this.left + (visibleWidth - camera.width) / 2, this.top + (visibleHeight - camera.height) / 2);
    }

    transition(scale, duration, onComplete) {
        this.tween?.stop();
        this.tween = this.scene.tweens.add({
            targets: this, scale, duration, ease: 'Sine.InOut', onComplete,
            onUpdate: () => {
                this.position();
                if (this.scene.player?.active) this.scene._updateHealthBarPosition();
            },
        });
    }
}
