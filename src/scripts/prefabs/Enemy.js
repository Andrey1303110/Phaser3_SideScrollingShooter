import { TIMING } from '../timing';
import { LIFECYCLE_EVENTS } from '../identifiers';
import { battleBounds as screenData } from '../viewport';
import { AIRCRAFT_COLLISION, CAMPAIGN_LEVELS, CAMPAIGN_WEAPON_LEVELS, DLC_LEVELS, ENEMIES, FIGHTER_MANEUVER, WEAPONS } from "../constants";
import { MovableObject } from "./MovableObject";
import { HelicopterRotors } from "./HelicopterRotors";
import { HelicopterFlight } from "./HelicopterFlight";
import { FlightSway } from './FlightSway';
import { AircraftEngines } from './AircraftEngines';
import { FpvFlight } from './FpvFlight';
import { dlcAttackTimingScale } from '../dlcEnemies';

// Pivot measured from the left edge and top of each individual atlas frame.
const FIGHTER_PIVOTS = {
    '1': [0.51, 0.60, 10], '2': [0.53, 0.58, 10], '3': [0.52, 0.62, 10], '4': [0.55, 0.57, 10],
    su47: [0.48, 0.59, 15], su57: [0.56, 0.56, 17],
};
const HEAVY_PIVOTS = {
    '1': [0.52, 0.59, 10], '2': [0.43, 0.55, 4], '3': [0.47, 0.56, 4], '4': [0.49, 0.54, 4],
};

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
        this.campaignWeapon = this.scene.isCampaign
            ? CAMPAIGN_WEAPON_LEVELS.findLast(tier => this.scene.info.index >= tier.first) : null;
        const { index, isDlc } = this.scene.info;
        this.attackTimingScale = data.dlcOnly && isDlc ? dlcAttackTimingScale(index) : 1;
        this.reloadScale = this.attackTimingScale * (this.scene.info.assault ? TIMING.ASSAULT.enemyReloadScale : 1);
        this.category = data.category ?? 'jet';
        this.contactDamage = data.contactDamage;
        this.rotorConfig = data.rotors;
        this.once('destroy', () => this._burstTimer?.remove());
        if (data.flightType === 'fpv') {
            this.flight = new FpvFlight(this, this.attackTimingScale);
            return;
        }
        this._setWeapon(data);
        if (this.category === 'helicopter') {
            this.sway = new FlightSway('helicopter');
            this._createHelicopterFlight(data);
            return;
        }
        const pivots = this.texture.key === ENEMIES.JET.texture ? FIGHTER_PIVOTS : HEAVY_PIVOTS;
        const [x, y, tilt] = pivots[this.frame.name];
        this._flightProfile = pivots === FIGHTER_PIVOTS ? 'fighter'
            : this.frame.name === ENEMIES.MIG31.frame ? 'interceptor' : 'bomber';
        this.sway = new FlightSway(this._flightProfile);
        this._tiltLimit = tilt;
        this.setOrigin(x, y);
        // Keep Arcade's body centered at the original movement coordinates.
        this.body.setOffset((x - 0.5) * this.width, (y - 0.5) * this.height);
        this._addTimer();
        this.engines = new AircraftEngines(this.scene, this);
    }

    _createHelicopterFlight(data) {
        const base = this.scene.info.helicopter;
        const config = {
            ...base,
            recoveryDelay: this.scene.info.assault ? Math.round(base.recoveryDelay * TIMING.ASSAULT.enemyReloadScale) : base.recoveryDelay,
            speed: base.speed * (data.speedMultiplier ?? 1),
            aimDelay: Math.round(Math.max(base.aimDelay, data.aimMinimum ?? 0) * this.attackTimingScale),
            rocketInterval: Math.round(Math.max(base.rocketInterval, data.intervalMinimum ?? 0) * this.reloadScale),
        };
        this.velocity = -config.speed;
        config.rocketInterval = Math.round(config.rocketInterval * (this.campaignWeapon?.reload ?? 1));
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
        const tiltMargin = this._tiltLimit ? 0 : Math.abs(Math.sin(this.rotation)) * this.displayWidth / 2;
        this._flightBounds.setTo(screenData.left - padding, screenData.top + tiltMargin,
            screenData.width + padding * 2, Math.max(this.displayHeight, screenData.height - tiltMargin * 2));
    }

    update(time, delta) {
        super.update();
        if (!this.active || !this._firesActivate) {
            return;
        }
        if (!this.hasEnteredScreen) {
            const { left, right } = this.getBounds();
            const width = Math.max(0, Math.min(right, screenData.right) - Math.max(left, screenData.left));
            this.hasEnteredScreen = width >= (right - left) * AIRCRAFT_COLLISION.visibleWidthFraction;
        }
        this.sway?.update(delta);
        if (this._tiltLimit) {
            const change = this._altitudeChange;
            const target = change
                ? -this._tiltLimit * Phaser.Math.Clamp(this.body.velocity.y / Math.abs(change.peak), -1, 1)
                : this.sway.pitchDegrees;
            this.angle += (target - this.angle) * (1 - Math.exp(-delta / 130));
        }
        this._updateFlightBounds();
        if (this.category !== 'drone') {
            this._reactToFire(time);
        }
        if (this.flight) {
            this.flight.update(delta);
        }
        else if (this._altitudeChange) {
            this._updateAltitudeChange(time, delta);
        }
        else {
            this.body.setVelocityY(this.sway.verticalSpeed);
            if (this.weapon.texture === WEAPONS.MISSILE.texture) this._tryAttackClimb(time);
        }
    }

    _tryAttackClimb(time) {
        const attackTarget = this.attackTarget ?? this.scene.player;
        if (time < this._nextClimbCheck || !attackTarget.active || this.x > screenData.right) {
            return;
        }
        this._nextClimbCheck = time + Phaser.Math.Between(TIMING.ENEMY.CLIMB_CHECK_MIN_MS, TIMING.ENEMY.CLIMB_CHECK_MAX_MS);
        const targetY = this.y - (this.body.bottom - attackTarget.body.top + FIGHTER_MANEUVER.climbClearance);
        const rise = this.y - targetY;
        if (rise < FIGHTER_MANEUVER.minimumRise || rise > FIGHTER_MANEUVER.maximumRise
            || targetY < screenData.top + this.body.halfHeight) return;
        const closingSpeed = Math.max(1, attackTarget.body.velocity.x - this.body.velocity.x);
        const gap = this.body.left - attackTarget.body.right;
        if (gap < FIGHTER_MANEUVER.clearAhead + closingSpeed * (2 * rise / this._altitudePeakSpeed)
            || Phaser.Math.Between(1, 100) > FIGHTER_MANEUVER.climbChancePercent) {
            return;
        }
        this._evade(targetY, time, attackTarget);
    }

    _reactToFire(time) {
        if (this._altitudeChange || time < this._nextThreatCheck || this.x > screenData.right) {
            return;
        }
        this._nextThreatCheck = time + 140;
        if (!this.scene.player.fires.getChildren().some(shot => this._isThreatenedBy(shot))) {
            return;
        }

        this._nextThreatCheck = time + Phaser.Math.Between(1400, 2400);
        if (Phaser.Math.Between(1, 100) <= this._evadeChancePercent()) {
            this._evade(this._dodgeHeight(), time);
        }
    }

    _evadeChancePercent() {
        if (this._flightProfile === 'bomber') return FIGHTER_MANEUVER.bomberEvadePercent;
        const { index, difficultyLevel = index } = this.scene.info;
        const helicopter = this.category === 'helicopter';
        const first = helicopter ? 1 : ENEMIES.JET.entryLevel;
        const progress = Phaser.Math.Clamp((difficultyLevel - first) / (CAMPAIGN_LEVELS.length - first), 0, 1);
        const [start, end] = helicopter ? FIGHTER_MANEUVER.helicopterEvadePercent : FIGHTER_MANEUVER.fighterEvadePercent;
        return Math.round(Phaser.Math.Linear(start, end, progress));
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

    get _altitudePeakSpeed() {
        return this.texture.key === ENEMIES.STRATEGIC_JET.texture ? FIGHTER_MANEUVER.strategicVerticalSpeed
            : Math.abs(this.velocity) * FIGHTER_MANEUVER.verticalSpeedRatio;
    }

    _evade(y, time, overflightTarget) {
        if (!this.flight) {
            // The squared sine starts and ends with zero vertical acceleration.
            const distanceY = y - this.y;
            if (!distanceY) return;
            const peakSpeed = this._altitudePeakSpeed;
            const duration = Math.max(1, Math.abs(distanceY) * 2000 / peakSpeed);
            this._altitudeChange = { start: time, duration, peak: Math.sign(distanceY) * peakSpeed, overflightTarget };
            this._nextThreatCheck = Math.max(this._nextThreatCheck, time + duration + TIMING.ENEMY.ALTITUDE_SETTLE_MS);
        }
        else {
            this.flight.evade(y);
        }
    }

    _updateAltitudeChange(time, delta) {
        const change = this._altitudeChange;
        const { start, duration, peak, overflightTarget } = change;
        if (overflightTarget?.active && this.body.top >= overflightTarget.body.bottom - FIGHTER_MANEUVER.abortVerticalTolerance) {
            const closingSpeed = Math.max(0, overflightTarget.body.velocity.x - this.body.velocity.x);
            if (this.body.left - overflightTarget.body.right
                < FIGHTER_MANEUVER.abortClearAhead + closingSpeed * FIGHTER_MANEUVER.abortLookAheadSeconds) change.aborting = true;
        }
        if (change.aborting) {
            const speed = this.body.velocity.y * Math.exp(-delta / TIMING.ENEMY.ALTITUDE_ABORT_EASE_MS);
            this.body.setVelocityY(Math.abs(speed) < 2 ? 0 : speed);
            if (!this.body.velocity.y) this._altitudeChange = null;
            return;
        }
        const progress = Math.max(0, (time - start) / duration);
        if (progress >= 1) {
            this._altitudeChange = null;
            this.body.setVelocityY(0);
        } else {
            this.body.setVelocityY(peak * Math.sin(Math.PI * progress) ** 2);
        }
    }

    stopTimer(){
        this._firesActivate = false;
        this.timer?.remove();
        this._clearBurst();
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
        const fighter = this.texture.key === ENEMIES.JET.texture;
        this._missileIntervalScale = this.campaignWeapon
            ? (fighter ? this.campaignWeapon.fighterReload : this.campaignWeapon.reload)
            : (fighter ? this._fighterMissileIntervalScale() : 1);
        const reload = Math.round(this.weapon.reload * this.reloadScale * this._missileIntervalScale);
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
        this._firesActivate = true;
        this.fires = fires;
        this.once(LIFECYCLE_EVENTS.DESTROY, () => this._clearBurst());
    }

    _setWeapon({ weapon }) {
        this.weapon = {
            ...weapon,
            origin: {x: -1, y: 0.5},
            damage: weapon.damage * (this.campaignWeapon?.damage ?? 1),
        }
    }

    _shooting() {
        if (!this._firesActivate || !this.active || !this.weapon.texture) {
            return;
        }
        if (!this.weapon.burstDelay) {
            this.fires.createFire(this);
            return;
        }
        const target = this.attackTarget ?? this.scene.player;
        if (!target?.active || !this.hasEnteredScreen) {
            return;
        }
        this._clearBurst();
        this._fireBurstMissile(target);
        this._burstTimer = this.scene.time.delayedCall(this.weapon.burstDelay, () => {
            this._clearBurst();
            if (this.active && this._firesActivate && target.active && this.scene.sys.isActive()) {
                this._fireBurstMissile(target);
            }
        });
    }

    _fireBurstMissile(target) {
        const { x, y } = target.body.center;
        this.fires.createFire(this, { aimPoint: { x, y } });
    }

    _clearBurst() {
        this._burstTimer?.remove();
    }
}
