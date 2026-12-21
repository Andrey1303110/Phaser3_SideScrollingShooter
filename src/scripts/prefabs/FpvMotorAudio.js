import { SOUND_KEYS, LIFECYCLE_EVENTS } from '../identifiers';
import { EVENTS } from '../constants';
import { battleBounds as screenData } from '../viewport';

// One shared loop avoids multiplying the loudness when several drones enter.
export class FpvMotorAudio {
    constructor(scene, enemies) {
        this.scene = scene;
        this.enemies = enemies;
        this.sound = scene.sound.add(SOUND_KEYS.FPV_MOTOR, { loop: true, volume: 0 });
        this.paused = false;
        this.volume = 0;
        this.rate = 1.4;
        this.onPause = () => {
            this.paused = true;
            this.sound.pause();
        };
        this.onResume = () => {
            this.paused = false;
        };
        scene.events.on(EVENTS.UPDATE, this.update, this);
        scene.events.on('pause', this.onPause);
        scene.events.on('resume', this.onResume);
        scene.events.once(LIFECYCLE_EVENTS.SHUTDOWN, this.destroy, this);
    }
    update(time, delta = 16) {
        if (this.paused) {
            return;
        }
        const drones = this.enemies.getChildren().filter(d => d.active && d.category === 'drone'
            && d._firesActivate && d.x >= screenData.left && d.x <= screenData.right);
        if (!drones.length) {
            this.sound.stop();
            this.volume = 0;
            return;
        }
        const player = this.scene.player;
        const nearest = drones.reduce((a, b) => Math.abs(a.x - player.x) < Math.abs(b.x - player.x) ? a : b);
        const proximity = 1 - Math.min(1, Math.abs(nearest.x - player.x) / screenData.width);
        const targetVolume = Math.min(0.24, 0.09 + proximity * 0.12 + (drones.length - 1) * 0.015);
        const targetRate = 1.4 + nearest.flight.dashPower * 0.55;
        if (this.sound.isPaused) {
            this.sound.resume();
        }
        if (!this.sound.isPlaying) {
            this.rate = targetRate;
            this.sound.play({ loop: true, volume: targetVolume, rate: this.rate });
        }
        const blend = 1 - Math.exp(-delta / 100);
        this.volume += (targetVolume - this.volume) * blend;
        this.rate += (targetRate - this.rate) * blend;
        this.sound.setVolume(this.volume);
        this.sound.setRate(this.rate);
        this.sound.setPan?.(Math.max(-0.8, Math.min(0.8, (nearest.x - (screenData.left + screenData.right) / 2) / (screenData.width / 2))));
    }
    destroy() {
        this.scene.events.off(EVENTS.UPDATE, this.update, this);
        this.scene.events.off('pause', this.onPause);
        this.scene.events.off('resume', this.onResume);
        this.sound.destroy();
    }
}
