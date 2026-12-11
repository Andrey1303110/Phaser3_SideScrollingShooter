import { FPV_BALANCE as B } from '../dlcEnemies';
import { LIFECYCLE_EVENTS } from '../identifiers';
import { screenData } from '../Utils';

const LED_ON_MS = 180;
const LED_PERIOD_MS = 640;

export class FpvFlight {
    constructor(drone, attackTimingScale) {
        this.drone = drone;
        this.windupMs = Math.round(B.windupMs * attackTimingScale);
        this.elapsed = 0;
        this.state = 'approach';
        this.ledElapsed = 0;
        this._createLed();
    }

    _createLed() {
        const { drone } = this;
        const { scene } = drone;
        // Position on the side of the fuselage in atlas pixels.
        const x = 46 - drone.displayOriginX;
        const y = 29 - drone.displayOriginY;
        this.led = scene.add.graphics()
            .fillStyle(0x2bff65, 0.18).fillCircle(x, y, 9)
            .fillStyle(0x37ff74, 0.55).fillCircle(x, y, 5)
            .fillStyle(0x52ff7b, 1).fillCircle(x, y, 3.3)
            .fillStyle(0xd9ffe3, 1).fillCircle(x, y, 1.5);

        // Follow after Arcade Physics has committed the sprite's position.
        const postUpdate = Phaser.Scenes.Events.POST_UPDATE;
        const remove = () => this.led.destroy();
        scene.events.on(postUpdate, this._updateLed, this);
        drone.once(LIFECYCLE_EVENTS.DESTROY, remove);
        this.led.once(LIFECYCLE_EVENTS.DESTROY, () => {
            scene.events.off(postUpdate, this._updateLed, this);
            drone.off(LIFECYCLE_EVENTS.DESTROY, remove);
        });
        this._updateLed(0, 0);
    }

    _updateLed(time, delta) {
        const { drone } = this;
        this.ledElapsed = (this.ledElapsed + delta) % LED_PERIOD_MS;
        this.led.setPosition(drone.x, drone.y).setRotation(drone.rotation)
            .setScale(drone.scaleX * (drone.flipX ? -1 : 1), drone.scaleY * (drone.flipY ? -1 : 1))
            .setDepth(drone.depth + 0.01).setAlpha(drone.alpha)
            .setVisible(drone.active && drone.visible && this.ledElapsed < LED_ON_MS);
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
