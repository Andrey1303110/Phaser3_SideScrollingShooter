import { FPV_BALANCE as B } from '../dlcEnemies';
import { screenData } from '../Utils';

export class FpvFlight {
    constructor(drone, attackTimingScale) {
        this.drone = drone;
        this.windupMs = Math.round(B.windupMs * attackTimingScale);
        this.elapsed = 0;
        this.state = 'approach';
    }
    start() {
        this.drone.body.setVelocity(-B.speed, 0);
    }
    stop() {
        this.state = 'stopped';
        this.drone.body.stop();
    }
    update(delta) {
        const d = this.drone, player = d.scene.player;
        if (this.state === 'stopped' || this.state === 'dash') {
            return;
        }
        if (d.x + d.displayWidth / 2 > screenData.right) {
            return;
        }
        this.elapsed += delta;
        if (this.state === 'approach') {
            const dy = player.active ? player.y - d.y : 0;
            const vy = Math.max(-B.speed * 0.6, Math.min(B.speed * 0.6, dy * 2));
            d.body.setVelocity(-Math.sqrt(B.speed * B.speed - vy * vy), vy);
            if (this.elapsed >= B.approachMs) {
                this.state = 'windup';
                this.elapsed = 0;
                d.body.stop();
            }
        } else if (this.elapsed >= this.windupMs) {
            const angle = player.active ? Math.atan2(player.y - d.y, player.x - d.x) : Math.PI;
            d.body.setVelocity(Math.cos(angle) * B.dashSpeed, Math.sin(angle) * B.dashSpeed);
            d.rotation = angle - Math.PI;
            this.state = 'dash';
        }
    }
}
