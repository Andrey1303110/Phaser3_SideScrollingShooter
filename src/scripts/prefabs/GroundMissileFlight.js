import { screenData } from '../viewport';

const TURN_HEIGHT = 105;
const MIN_TURN_RATE = 3;
const MAX_TURN_RATE = 8;
const PROXIMITY_RADIUS = 38;

export class GroundMissileFlight {
    constructor(missile, { ejectSpeed, turnSpeed, lockAtLaunch }) {
        this.missile = missile;
        this.ejectSpeed = ejectSpeed;
        this.turnSpeed = turnSpeed;
        this.lockAtLaunch = lockAtLaunch;
        this.phase = 'eject';
    }

    launch() {
        const { body, x, displayWidth, width, height, maxSpeed, scene } = this.missile;
        if (this.lockAtLaunch && scene.player.active) {
            this.lockedTarget = scene.player.body.center.clone();
        }
        this.launchY = screenData.bottom + displayWidth / 2;
        body.setCircle(height / 2, (width - height) / 2, 0);
        body.reset(x, this.launchY);
        body.setMaxSpeed(maxSpeed);
        this._setCourse(-Math.PI / 2, this.ejectSpeed);
        body.setVelocityX(0);
    }

    update(delta) {
        if (this.phase === 'boost') {
            return;
        }

        const { body, scene, acceleration } = this.missile;
        const player = scene.player;
        if (this.phase === 'eject') {
            const turnY = screenData.bottom - TURN_HEIGHT;
            const progress = Phaser.Math.Clamp((this.launchY - body.center.y) / (this.launchY - turnY), 0, 1);
            body.setVelocityY(-Phaser.Math.Linear(this.ejectSpeed, this.turnSpeed, progress));
            if (progress < 1 || !player.active) {
                return;
            }
            this.phase = 'turn';
        }

        if (!player.active) {
            return;
        }
        const target = this.lockedTarget ?? player.body.center;
        const heading = Math.atan2(target.y - body.center.y, target.x - body.center.x);
        const remaining = Phaser.Math.Angle.Wrap(heading - this.heading);
        const turnRate = Phaser.Math.Clamp(Math.abs(remaining) * 8, MIN_TURN_RATE, MAX_TURN_RATE);
        const step = turnRate * delta / 1000;
        if (Math.abs(remaining) <= step) {
            this.phase = 'boost';
            this.missile.setFrame('straight');
            this._setCourse(heading, this.turnSpeed);
            body.setAcceleration(Math.cos(heading) * acceleration, Math.sin(heading) * acceleration);
        } else {
            this.missile.setFrame(remaining < 0 ? 'steer-down' : 'steer-up');
            this._setCourse(this.heading + Math.sign(remaining) * step, this.turnSpeed);
        }
    }

    passedNear(playerBody) {
        if (this.phase !== 'boost') {
            return false;
        }

        const { x, y } = this.missile.body.center;
        const dx = x - Phaser.Math.Clamp(x, playerBody.left, playerBody.right);
        const dy = y - Phaser.Math.Clamp(y, playerBody.top, playerBody.bottom);
        const distanceSquared = dx * dx + dy * dy;
        const previousDistanceSquared = this._previousDistanceSquared;
        this._previousDistanceSquared = distanceSquared;

        // Let the contact overlap resolve first while the missile is still approaching.
        return previousDistanceSquared <= PROXIMITY_RADIUS ** 2 && distanceSquared >= previousDistanceSquared;
    }

    _setCourse(heading, speed) {
        this.heading = heading;
        this.missile.body.setVelocity(Math.cos(heading) * speed, Math.sin(heading) * speed);
        this.missile.rotation = heading - Math.PI;
    }
}
