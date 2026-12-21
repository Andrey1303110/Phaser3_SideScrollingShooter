import { battleBounds as screenData } from '../viewport';
import { steerAngle } from '../dlcEnemies';

const APEX_HEIGHT = 105;
const MIN_TURN_RATE = 3;
const MAX_TURN_RATE = 8;
const BOOST_TURN_RATE = 0.7;
const BOOST_TURN_LIMIT = Math.PI / 12;
const PROXIMITY_RADIUS = 38;

export class GroundMissileFlight {
    constructor(missile, { ejectSpeed, lockAtLaunch, missPercent = 0, boostGuidanceFraction = 0, turnLimit = BOOST_TURN_LIMIT }) {
        this.missile = missile;
        this.turnLimit = turnLimit;
        this.ejectSpeed = ejectSpeed;
        this.lockAtLaunch = lockAtLaunch;
        this.misses = missPercent > 0 && Phaser.Math.Between(1, 100) <= missPercent;
        this.boostGuidanceFraction = this.misses ? 0 : boostGuidanceFraction;
        this.guidanceDistance = 0;
        this.phase = 'eject';
    }

    get isAiming() {
        return this.phase !== 'boost';
    }

    get target() {
        return this.missile.attackTarget ?? this.missile.scene.player;
    }

    launch() {
        const { body, x, displayWidth, width, height, maxSpeed } = this.missile;
        if ((this.lockAtLaunch || this.misses) && this.target.active) {
            this.lockedTarget = this.target.body.center.clone();
            if (this.misses) {
                const away = this.lockedTarget.y < screenData.height / 2 ? 1 : -1;
                this.lockedTarget.y += away * screenData.height * 0.24;
            }
        }
        const launchY = screenData.bottom + displayWidth / 2;
        const rise = APEX_HEIGHT + displayWidth / 2;
        body.setCircle(height / 2, (width - height) / 2, 0);
        body.reset(x, launchY);
        body.setAllowGravity(false);
        body.setMaxSpeed(maxSpeed);
        this._setCourse(-Math.PI / 2, this.ejectSpeed);
        body.setVelocityX(0);
        body.setAccelerationY(this.ejectSpeed ** 2 / (2 * rise));
    }

    update(delta) {
        if (this.phase === 'boost') {
            if (this.guidanceDistance > 0) {
                this._updateGuidance(delta);
            }
            return;
        }

        const { body } = this.missile;
        if (this.phase === 'eject') {
            if (body.velocity.y < -this.ejectSpeed * 0.06) return;
            body.setAcceleration(0, 0);
            this.phase = 'turn';
        }

        if (!this.target.active) {
            return;
        }
        const target = this.lockedTarget ?? this.target.body.center;
        const heading = Math.atan2(target.y - body.center.y, target.x - body.center.x);
        const remaining = Phaser.Math.Angle.Wrap(heading - this.heading);
        const turnRate = Phaser.Math.Clamp(Math.abs(remaining) * 8, MIN_TURN_RATE, MAX_TURN_RATE);
        const step = turnRate * delta / 1000;
        if (Math.abs(remaining) <= step) {
            this.phase = 'boost';
            this.missile.setFrame('straight');
            this._setBoostCourse(heading, 0);
            if (this.boostGuidanceFraction > 0) {
                this.boostHeading = heading;
                this.guidancePosition = body.center.clone();
                this.guidanceDistance = Math.hypot(target.x - body.center.x, target.y - body.center.y)
                    * this.boostGuidanceFraction;
            }
        } else {
            this.missile.setFrame(remaining < 0 ? 'steer-down' : 'steer-up');
            this._setCourse(this.heading + Math.sign(remaining) * step, this.ejectSpeed * 0.06);
        }
    }

    _updateGuidance(delta) {
        const { body } = this.missile;
        const { x, y } = body.center;
        this.guidanceDistance -= Math.hypot(x - this.guidancePosition.x, y - this.guidancePosition.y);
        if (this.guidanceDistance <= 0 || !this.target.active) {
            this.guidanceDistance = 0;
            return;
        }

        this.guidancePosition.copy(body.center);
        const target = this.target.body.center;
        const bearing = Math.atan2(target.y - y, target.x - x);
        const limitedBearing = steerAngle(this.boostHeading, bearing, this.turnLimit);
        const heading = steerAngle(this.heading, limitedBearing, BOOST_TURN_RATE * delta / 1000);
        this._setBoostCourse(heading, body.velocity.length());
    }

    _setBoostCourse(heading, speed) {
        this._setCourse(heading, speed);
        const { body, acceleration } = this.missile;
        body.setAcceleration(Math.cos(heading) * acceleration, Math.sin(heading) * acceleration);
    }

    passedNear(targetBody) {
        if (this.misses || this.phase !== 'boost') {
            return false;
        }

        const { x, y } = this.missile.body.center;
        const dx = x - Phaser.Math.Clamp(x, targetBody.left, targetBody.right);
        const dy = y - Phaser.Math.Clamp(y, targetBody.top, targetBody.bottom);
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
