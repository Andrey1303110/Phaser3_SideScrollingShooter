import { TIMING } from '../timing';
import { screenData } from "../Utils";
import { CAMPAIGN_LEVELS, DLC_LEVELS, ENEMIES, WEAPONS } from "../constants";
import { MovableObject } from "./MovableObject";
import { HelicopterRotors } from "./HelicopterRotors";
import { HelicopterFlight } from "./HelicopterFlight";
import { AircraftEngines } from './AircraftEngines';
import { FpvFlight } from './FpvFlight';
import { dlcAttackTimingScale } from '../dlcEnemies';

export class Enemy extends MovableObject {
    static generateAttr(scene, type) {
        const x = screenData.right + screenData.width * 0.25;
        const y = Phaser.Math.Between(screenData.top + screenData.height * 0.1, screenData.bottom - screenData.height * 0.1);

        const { index, difficultyLevel = index } = scene.info;
        const configs = Object.values(ENEMIES).filter(enemy => !enemy.dlcOnly && enemy.entryLevel <= difficultyLevel);
        const config = type ? ENEMIES[type] : configs[Phaser.Math.Between(0, configs.length-1)];
        const frame = config.frame ?? (Array.isArray(config.frames)
            ? Phaser.Utils.Array.GetRandom(config.frames) : String(Phaser.Math.Between(1, config.frames)));

        return { x, y, config, frame };
    }

    static generate(scene, fires, type) {
        const { x, y, frame, config } = Enemy.generateAttr(scene, type);
        return new Enemy({ scene, fires, x, y, frame, ...config });
    }

    init(data) {
        super.init(data);
        this._setInitialData(data);
        this._setWeapon(data);
        const { index, isDlc } = this.scene.info;
        this.attackTimingScale = data.dlcOnly && isDlc ? dlcAttackTimingScale(index) : 1;
        this.category = data.category ?? 'jet';
        this.contactDamage = data.contactDamage;
        this.rotorConfig = data.rotors;
        this.once('destroy', () => this._burstTimer?.remove());
        if (data.flightType === 'fpv') {
            this.flight = new FpvFlight(this, this.attackTimingScale);
            return;
        }
        if (this.category === 'helicopter') {
            this._createHelicopterFlight(data);
            return;
        }
        this._addTimer();
        this.engines = new AircraftEngines(this.scene, this);
    }

    _createHelicopterFlight(data) {
        const base = this.scene.info.helicopter;
        const config = {
            ...base,
            speed: base.speed * (data.speedMultiplier ?? 1),
            aimDelay: Math.round(Math.max(base.aimDelay, data.aimMinimum ?? 0) * this.attackTimingScale),
            rocketInterval: Math.round(Math.max(base.rocketInterval, data.intervalMinimum ?? 0) * this.attackTimingScale),
        };
        this.velocity = -config.speed;
        this.weapon.reload = config.rocketInterval;
        this.flight = new HelicopterFlight(this, config);
        this.rotors = new HelicopterRotors(this.scene, this);
    }

    move(group) {
        this.hasEnteredScreen = false;
        this._flightBounds = new Phaser.Geom.Rectangle();
        this._updateFlightBounds();
        const half = Math.min(this.displayHeight / 2, screenData.height / 2);
        this.y = Phaser.Math.Clamp(this.y, screenData.top + half, screenData.bottom - half);
        this.body.reset(this.x, this.y);
        this.body.setBoundsRectangle(this._flightBounds).setCollideWorldBounds(this.category !== 'drone');
        if (this.flight) {
            this.flight.start(group);
        }
        else {
            super.move();
        }
    }

    _updateFlightBounds() {
        // Leave room beyond both horizontal edges for entry and despawning.
        const padding = screenData.width + this.displayWidth * 2;
        const tiltMargin = Math.abs(Math.sin(this.rotation)) * this.displayWidth / 2;
        this._flightBounds.setTo(screenData.left - padding, screenData.top + tiltMargin,
            screenData.width + padding * 2, Math.max(this.displayHeight, screenData.height - tiltMargin * 2));
    }

    update(time, delta) {
        super.update();
        if (!this.active || !this._firesActivate) {
            return;
        }
        if (!this.hasEnteredScreen) {
            const { left, right, top, bottom } = this.getBounds();
            const width = Math.max(0, Math.min(right, screenData.right) - Math.max(left, screenData.left));
            const height = Math.max(0, Math.min(bottom, screenData.bottom) - Math.max(top, screenData.top));
            this.hasEnteredScreen = width * height > 0 && width * height >= 0.8 * (right - left) * (bottom - top);
        }
        this._updateFlightBounds();
        if (this.category !== 'drone') {
            this._reactToFire(time);
        }
        if (this.flight) {
            this.flight.update(delta);
        }
        else if (this._altitudeChange) {
            this._updateStrategicAltitude(time);
        }
        else if (time >= this._dodgeEnds) {
            if (this.body.velocity.y !== 0) {
                this.body.setVelocity(this.velocity, 0);
            }
            if (this.weapon.texture === WEAPONS.MISSILE.texture) {
                this._tryAttackClimb(time);
            }
        }
    }

    _tryAttackClimb(time) {
        const attackTarget = this.attackTarget ?? this.scene.player;
        // Aim to reach a firing position slightly above the target.
        const target = Math.max(screenData.top + this.body.halfHeight, attackTarget.y - 40);
        if (time < this._nextClimbCheck || !attackTarget.active || this.x > screenData.right
            || this.x - attackTarget.x < this.displayWidth / 2 || this.y - target < 12) {
            return;
        }
        this._nextClimbCheck = time + Phaser.Math.Between(600, 950);
        if (Phaser.Math.Between(1, 100) <= 80) {
            this._evade(Math.max(target, this.y - 155), time);
        }
    }

    _reactToFire(time) {
        if (time < this._nextThreatCheck || this.x > screenData.right) {
            return;
        }
        this._nextThreatCheck = time + 140;
        if (!this.scene.player.fires.getChildren().some(shot => this._isThreatenedBy(shot))) {
            return;
        }

        this._nextThreatCheck = time + Phaser.Math.Between(1400, 2400);
        const evadeChance = this.category === 'helicopter' ? 75 : 65;
        if (Phaser.Math.Between(1, 100) <= evadeChance) {
            this._evade(this._dodgeHeight(), time);
        }
    }

    _isThreatenedBy(shot) {
        if (!shot.active || !shot.body || shot.x >= this.x) {
            return false;
        }
        const closingSpeed = shot.body.velocity.x - this.body.velocity.x;
        if (closingSpeed <= 0) {
            return false;
        }
        const seconds = (this.x - shot.x) / closingSpeed;
        const miss = shot.y - this.y + (shot.body.velocity.y - this.body.velocity.y) * seconds;
        return seconds < 0.75 && Math.abs(miss) < (this.displayHeight + shot.displayHeight) / 2;
    }

    _dodgeHeight() {
        const distance = Phaser.Math.Between(54, 100);
        const top = screenData.top + this.displayHeight / 2;
        const bottom = screenData.bottom - this.displayHeight / 2;
        let offset = Phaser.Math.Between(0, 1) ? distance : -distance;
        if (this.y + offset < top || this.y + offset > bottom) {
            offset = -offset;
        }
        return Phaser.Math.Clamp(this.y + offset, top, bottom);
    }

    _evade(y, time) {
        if (this.texture.key === ENEMIES.STRATEGIC_JET.texture) {
            // A half-sine velocity profile starts and ends level. Its integral
            // over the maneuver is the requested change in altitude.
            const distanceY = y - this.y;
            const peakSpeed = 48;
            const duration = Math.max(1, Math.abs(distanceY) * Math.PI * 500 / peakSpeed);
            this._altitudeChange = { start: time, duration, peak: Math.sign(distanceY) * peakSpeed };
            this._nextThreatCheck = Math.max(this._nextThreatCheck, time + duration + 350);
        } else if (this.flight) {
            this.flight.evade(y);
        }
        else {
            const verticalSpeed = Math.abs(this.velocity) * 0.6;
            this.body.setVelocity(this.velocity * 0.8, Math.sign(y - this.y) * verticalSpeed);
            this._dodgeEnds = time + Math.abs(y - this.y) / verticalSpeed * 1000;
        }
    }

    _updateStrategicAltitude(time) {
        const { start, duration, peak } = this._altitudeChange;
        const progress = (time - start) / duration;
        if (progress >= 1) {
            this._altitudeChange = null;
            this.body.setVelocityY(0);
        } else {
            this.body.setVelocityY(peak * Math.sin(Math.PI * progress));
        }
    }

    stopTimer(){
        this._firesActivate = false;
        this.timer?.remove();
        this._burstTimer?.remove();
        this.flight?.stop();
    }

    reset() {
        const data = Enemy.generateAttr(this.scene);
        super.reset(data.x, data.y);
        this.hasEnteredScreen = false;
        this._setWeapon(data.config);
        this.setFrame(data.frame);
    }

    isDead() {
        if (this.category === 'drone') {
            return this.x < screenData.left - this.displayWidth
                || this.x > screenData.right + screenData.width * 0.5
                || this.y < screenData.top - this.displayHeight || this.y > screenData.bottom + this.displayHeight;
        }
        return (this.x < -this.displayWidth);
    }

    _addTimer() {
        this._missileIntervalScale = this.texture.key === ENEMIES.JET.texture ? this._fighterMissileIntervalScale() : 1;
        const reload = Math.round(this.weapon.reload * this.attackTimingScale * this._missileIntervalScale);
        this.timer = this.scene.time.addEvent({
            delay: this.weapon.burstDelay ? reload : reload * (Phaser.Math.Between(TIMING.ENEMY.RELOAD_INTERVAL_MIN_PERCENT, TIMING.ENEMY.RELOAD_INTERVAL_MAX_PERCENT) * TIMING.ENEMY.PERCENT_TO_RATIO),
            loop: true,
            callback: () => this._shooting(),
        });
    }

    _fighterMissileIntervalScale() {
        const { index, isDlc } = this.scene.info;
        const first = isDlc ? 1 : ENEMIES.JET.entryLevel;
        const last = isDlc ? DLC_LEVELS.length : CAMPAIGN_LEVELS.length;
        const progress = Phaser.Math.Clamp((index - first) / (last - first), 0, 1);
        return Phaser.Math.Linear(TIMING.ENEMY.FIGHTER_RELOAD_START_FACTOR, TIMING.ENEMY.FIGHTER_RELOAD_END_FACTOR, progress);
    }

    _setInitialData(data) {
        const { fires } = data;

        this._nextThreatCheck = 0;
        this._nextClimbCheck = 0;
        this._dodgeEnds = 0;
        this._firesActivate = true;
        this.fires = fires;
    }

    _setWeapon({ weapon }) {
        this.weapon = {
            ...weapon,
            origin: {x: -1, y: 0.5},
        }
    }

    _shooting() {
        if (!this._firesActivate || !this.active || !this.weapon.texture) {
            return;
        }
        this.fires.createFire(this);
        if (!this.weapon.burstDelay) {
            return;
        }
        this._burstTimer?.remove();
        const burstDelay = Math.round(this.weapon.burstDelay * this._missileIntervalScale);
        this._burstTimer = this.scene.time.delayedCall(burstDelay, () => {
            if (this.active && this._firesActivate && this.scene.sys.isActive()) {
                this.fires.createFire(this);
            }
        });
    }
}
