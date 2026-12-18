import { RENDER_SCALE, battleBounds as screenData } from '../viewport';
import { TIMING } from '../timing';
import { LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS, TEXT_KEYS } from '../identifiers';
import { delayInMSec } from '../Utils';
import { WEAPONS } from '../constants';
import { MovableObject } from './MovableObject'
import { CAMPAIGN_SKILL_BALANCE } from '../campaignSkills';
import { dragonMouth } from '../skillEffects';
import { steerAngle } from '../dlcEnemies';
import { prepareHomingMissileTexture } from './homingMissileArt';
import { prepareGroundMissileTexture } from './groundMissileArt';
import { GroundMissileFlight } from './GroundMissileFlight';
import { prepareFighterBurstMissile } from './fighterBurstMissileArt';

export class Fire extends MovableObject {
    static generate(scene, source, options, spare) {
        const data = {
            scene: scene,
            x: source.x + source.displayWidth * 0.5 * source.weapon.origin.x,
            y: source.y,
            sourceVelocity: source.velocity,
            attackTarget: source.attackTarget,
            ...source.weapon,
        };

        if (source.engines) {
            const offset = source.displayWidth * source.originX;
            data.x = source.x - offset * Math.cos(source.rotation);
            data.y = source.y - offset * Math.sin(source.rotation);
        }
        if (source.texture.key === TEXTURE_KEYS.DRAGON) {
            Object.assign(data, dragonMouth(source), { emissionDepth: source.depth - 0.1 });
        }

        if (options?.aimPoint) {
            prepareFighterBurstMissile(scene.textures);
            data.interceptTexture = data.texture;
            data.texture = TEXTURE_KEYS.FIGHTER_BURST_MISSILE;
            data.particlesSetting = { ...data.particlesSetting, tint: [0xa4fbff, 0x269aff] };
        }
        if (spare) return spare._reuse(data, options);
        return new Fire(data, options);
    }

    constructor(data, { direction = 0, targets = 1, aimPoint } = {}) {
        if (data.homing) {
            prepareHomingMissileTexture(data.scene.textures);
            data = { ...data, frame: 'lit' };
        } else if (data.groundLaunch) {
            prepareGroundMissileTexture(data.scene.textures, data.texture);
            data = { ...data, frame: 'straight' };
        }
        super(data);

        this._weaponTexture = data.texture;
        this._coreAlpha = data.texture === TEXTURE_KEYS.FIRE ? 0.78 : 1;
        this.setAlpha(this._coreAlpha);
        this.homing = data.homing;
        this.attackTarget = data.attackTarget;
        this._aimPoint = aimPoint;
        if (this.attackTarget) {
            this.setTint(0xffa46c);
        }
        this.interceptTexture = data.interceptTexture;
        if (data.groundLaunch) {
            this.groundFlight = new GroundMissileFlight(this, data.groundLaunch);
        }
        this._guidanceAge = 0;
        this._particleSettings = data.particlesSetting;
        this._spreadDirection = direction;
        this.targetsRemaining = targets;
        this._setup(data);
        if (data.texture === TEXTURE_KEYS.FIRE) {
            const growth = this.scene.model.dragonEvolutionMultiplier;
            const { scale, ...settings } = this._particleSettings;
            const detail = this.scene.model.highGraphics ? {}
                : { quantity: 1, frequency: TIMING.FIRE.STANDARD_FIRE_PARTICLE_INTERVAL_MS, maxAliveParticles: 4 };
            this._addParticles({ ...settings, ...detail, scale: { start: scale.start * growth, end: scale.end * growth } },
                TEXTURE_KEYS.EXPLOSION_PARTICLE);
        }
        if (data.emissionDepth !== undefined) {
            this._animateEmergence(data.emissionDepth);
        }
        this.once(LIFECYCLE_EVENTS.DESTROY, () => this._onKilled());
    }

    // Only player fireballs are pooled. Missiles own independent timers and sounds.
    _reuse(data, { direction = 0, targets = 1 } = {}) {
        this.setActive(true).setVisible(true).setRotation(0);
        this._spreadDirection = direction;
        this.targetsRemaining = targets;
        this.velocity = data.velocity;
        this.maxSpeed = data.maxSpeed;
        this.acceleration = data.acceleration;
        this.damage = data.damage;
        this.scene.physics.world.add(this.body);
        this.body.reset(data.x, data.y);
        this._setup(data);
        if (this._emitter) {
            this._emitter.setActive(true).setVisible(true).start();
            if (this.scene.model.highGraphics) this.scene.effects.track(this._emitter, 4);
        }
        this._animateEmergence(data.emissionDepth);
        return this;
    }

    setAlive(status) {
        if (status || !this.pool || this.pool.spareShots.length >= 24) {
            return super.setAlive(status);
        }
        if (!this.active) return;
        this._emergeTween?.stop();
        this.setVisible(false).setActive(false);
        if (this._emitter) {
            this.scene.effects.release(this._emitter);
            // Phaser's killAll skips the position reset on natural expiry.
            // The next emission adds the new coordinates to the old ones.
            this._emitter.forEachAlive(resetParticlePosition);
            this._emitter.stop().killAll().setVisible(false).setActive(false);
        }
        this.pool.remove(this);
        // Remove the actual body from the broad phase until the next launch.
        this.scene.physics.world.disableBody(this.body);
        this.pool.spareShots.push(this);
    }

    _animateEmergence(depth) {
        this.setDepth(depth).setAlpha(0);
        this._emitter?.setDepth(depth + 0.01);
        this._emergeTween = this.scene.tweens.add({ targets: this, alpha: this._coreAlpha, duration: 90 });
    }

    move(){
        if (this.groundFlight) {
            this.groundFlight.launch();
            this._addMissileTrail();
            return;
        }
        if (this.homing) {
            const target = this.attackTarget ?? this.scene.player;
            const point = this.attackTarget?.body?.center ?? target;
            this._heading = target.active ? Math.atan2(point.y - this.y, point.x - this.x) : Math.PI;
            this.body.setAcceleration(0, 0);
            this._playLaunchSound();
            this._updateHoming(0);
            this._addMissileTrail();
            return;
        }
        if (!this.acceleration) {
            return;
        }

        if (this._spreadDirection !== 1) {
            this._playLaunchSound();
        }
        const aimPoint = this._aimPoint ?? (this.attackTarget?.active ? this.attackTarget.body.center : null);
        if (aimPoint) {
            this._launchTowardTarget(aimPoint);
            this._addMissileTrail();
            return;
        }
        this.body.setAccelerationX(this.acceleration);

        switch (this._weaponTexture) {
            case WEAPONS.ROCKET.texture:
                this._rocketMove();
                break;
            case WEAPONS.MISSILE.texture:
                this._missileMove();
                break;
            case WEAPONS.MISSILE_2.texture:
                this._missile2Move();
                break;
            case WEAPONS.FIRE.texture:
                this._fireMove();
                break;
        }
        if (this._weaponTexture !== WEAPONS.FIRE.texture) {
            this._addMissileTrail();
        }
    }

    update(time, delta = 0) {
        super.update();
        if (this.active && this.homing) {
            this._updateHoming(delta);
        }
        if (this.active && this.groundFlight) {
            const wasAiming = this.groundFlight.isAiming;
            this.groundFlight.update(delta);
            if (wasAiming && !this.groundFlight.isAiming) {
                this._playLaunchSound();
            }
        }
        if (this.active && this._spreadDirection) {
            this.rotation = Math.atan2(this.body.velocity.y, this.body.velocity.x);
        }
    }

    _updateHoming(delta) {
        const guidanceDelta = Math.max(0, Math.min(delta, this.homing.guidanceMs - this._guidanceAge));
        this._guidanceAge += delta;
        if (this._guidanceAge >= this.homing.lifetimeMs) {
            this.setAlive(false);
            return;
        }
        const target = this.attackTarget ?? this.scene.player;
        if (guidanceDelta && target.active) {
            const point = this.attackTarget?.body?.center ?? target;
            this._heading = steerAngle(this._heading, Math.atan2(point.y - this.y, point.x - this.x),
                this.homing.turnRate * guidanceDelta / 1000);
        }
        const dx = Math.cos(this._heading), dy = Math.sin(this._heading);
        this.body.setVelocity(dx * this.homing.speed, dy * this.homing.speed);
        this.rotation = this._heading - Math.PI;
        const frame = this._guidanceAge % 520 < 180 ? 'lit' : 'dim';
        if (this.frame.name !== frame) {
            this.setFrame(frame);
        }
    }

    _setup({ sourceVelocity, maxSpeed, sound }) {
        this.body.setVelocityX(sourceVelocity);
        this.body.setMaxSpeed(Math.abs(maxSpeed));

        this._f16Launch = sound === SOUND_KEYS.F16_LAUNCH;
        if (!this._f16Launch && this._weaponTexture !== WEAPONS.FIRE.texture) {
            this._projectileSound = this.scene.sound.add(sound, { volume: this.scene.info.assault ? 0.19 : 0.44 });
        }
    }

    _playLaunchSound() {
        // A synchronized salvo shares one launch sound across the wing.
        if (this._f16Launch) {
            const launch = this.scene.sounds.f16Launch;
            if (!launch.isPlaying) launch.play();
            return;
        }
        if (this._projectileSound) this._projectileSound.play();
        else this.scene.playFireSound();
    }

    _fireMove() {
        const angle = CAMPAIGN_SKILL_BALANCE.doubleFireAngle * this._spreadDirection;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        this.rotation = angle;
        const coreOffset = this.displayWidth * 0.13;
        this._emitter?.followOffset.set(dx * coreOffset, dy * coreOffset);
        this.body.setVelocity(dx * this.velocity * 0.3, dy * this.velocity * 0.3);
        this.body.setAcceleration(dx * this.acceleration, dy * this.acceleration);
    }

    _launchTowardTarget({ x, y }) {
        const heading = Math.atan2(y - this.y, x - this.x);
        const dx = Math.cos(heading);
        const dy = Math.sin(heading);
        const speed = Math.abs(this.body.velocity.x) || Math.abs(this.velocity) * 0.3;
        const acceleration = Math.abs(this.acceleration);
        this.body.setVelocity(dx * speed, dy * speed);
        this.body.setAcceleration(dx * acceleration, dy * acceleration);
        if (this._aimPoint) this.body.setMaxSpeed(Math.abs(this.maxSpeed));
        this.rotation = heading - Math.PI;
    }

    _rocketMove() {
        const player = this.scene.player;
        // Commit to the launch bearing so a player who moves can dodge.
        const angle = player.active && player.x < this.x
            ? Phaser.Math.Clamp(Math.atan2(player.y - this.y, this.x - player.x), -Math.PI / 5, Math.PI / 5)
            : 0;
        const launchSpeed = Math.abs(this.body.velocity.x) || Math.abs(this.velocity) * 0.3;
        const dx = -Math.cos(angle);
        const dy = Math.sin(angle);
        this.body.setVelocity(dx * launchSpeed, dy * launchSpeed);
        this.body.setAcceleration(dx * Math.abs(this.acceleration), dy * Math.abs(this.acceleration));
        this.body.setMaxSpeed(Math.abs(this.maxSpeed));
        this.rotation = -angle;
    }

    async _missileMove() {
        if (this.isDead()) {
            return;
        } 
        this.body.setVelocityY(230);
        await delayInMSec(this.scene, TIMING.FIRE.MISSILE_MOVE_DELAY_MS);
        if (!this.active || !this.body) {
            return;
        }
        this.body.setVelocityY(this.velocity * 0.035);
    }

    async _missile2Move() {
        if (this.isDead()) {
            return;
        }
        this.body.setVelocityY(280);
        await delayInMSec(this.scene, TIMING.FIRE.MISSILE2MOVE_DELAY_MS);
        if (!this.active || !this.body) {
            return;
        }
        this.body.setVelocityY(this.velocity * 0.05);
    }

    _addMissileTrail() {
        const depth = this.depth - 0.01;
        if (this.scene.model.highGraphics) {
            this._addParticles({
                ...this._particleSettings,
                trackVisible: true,
                angle: () => this.angle + Phaser.Math.Between(-13, 13),
                rotate: () => this.angle,
            }, TEXTURE_KEYS.EXPLOSION_PARTICLE);
            this._emitter.setDepth(depth);
        }
        this._missileFlame = this.scene.add.graphics().setDepth(depth);
        if (!this.groundFlight) {
            this._missileFlame.fillStyle(this._particleSettings.tint[0], 0.46).fillEllipse(6, 0, 17, 6);
            this._missileFlame.fillStyle(this._weaponTexture === TEXTURE_KEYS.FIGHTER_BURST_MISSILE ? 0xa4fbff : 0xfff6d4, 0.96).fillTriangle(-1, -1.7, 13, 0, -1, 1.7);
        }
        this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this._updateMissileNozzle, this);
        this._updateMissileNozzle();
    }

    _updateMissileNozzle() {
        const nozzle = this.displayWidth * 0.48;
        const x = Math.cos(this.rotation) * nozzle;
        const y = Math.sin(this.rotation) * nozzle;
        this._emitter?.followOffset.set(x, y);
        this._missileFlame.setPosition(this.x + x, this.y + y).setRotation(this.rotation)
            .setVisible(this.visible).setAlpha(this.alpha);
        if (this.groundFlight) {
            this._drawGroundExhaust();
        }
    }

    _drawGroundExhaust() {
        const boosting = this.groundFlight.phase === 'boost';
        this._missileFlame.clear();
        if (this._emitter) {
            this._emitter.emitting = boosting;
        }
        if (!boosting) {
            return;
        }
        const throttle = this.body.velocity.length() / this.maxSpeed;
        const flicker = 1 + Math.sin(this.scene.time.now * 0.085) * 0.12;
        const length = (24 + throttle * 16) * flicker;
        const width = 5;
        const [hot, fringe] = this._particleSettings.tint;
        this._missileFlame.fillStyle(fringe, 0.24).fillEllipse(length * 0.36, 0, length * 1.1, width * 2.6)
            .fillStyle(hot, 0.82).fillTriangle(-2, -width, length, 0, -2, width)
            .fillStyle(0xffffff, 0.94).fillTriangle(-2, -width * 0.44, length * 0.66, 0, -2, width * 0.44);
    }

    _addParticles(settings, texture) {
        if (!settings) {
            return;
        }

        const config = { ...settings };
        for (const key of ['scale', 'scaleX', 'scaleY']) {
            if (!config[key]) continue;
            const { start, end } = config[key];
            config[key] = { start: start / RENDER_SCALE, end: end / RENDER_SCALE };
        }
        this._emitter = this.scene.add.particles(0, 0, texture, {
            blendMode: TEXT_KEYS.ADD,
            follow: this,
            followOffset: {
                x: this.width * 0.225
            },
            ...config
        });
        if (this.scene.model.highGraphics) {
            this.scene.effects.track(this._emitter, this._weaponTexture === WEAPONS.FIRE.texture ? 4 : 2);
        }
        this._emitter.tintFill = texture === TEXTURE_KEYS.EXPLOSION_PARTICLE;
    }

    isDead() {
        return !this.active || !this.body || this._isOffscreen();
    }

    _isOffscreen() {
        const verticalMargin = this.groundFlight ? this.displayWidth : this.displayHeight;
        return this.x > screenData.width + this.displayWidth || this.x < -this.displayWidth
            || this.y < -verticalMargin || this.y > screenData.height + verticalMargin;
    }

    _releaseLaunchSound() {
        const sound = this._projectileSound;
        if (!sound?.isPlaying || !this._isOffscreen() || !this.scene.sys.isActive()) {
            sound?.destroy();
            return;
        }

        const { events, tweens } = this.scene;
        const dispose = () => {
            events.off(LIFECYCLE_EVENTS.SHUTDOWN, dispose);
            sound.destroy();
        };
        events.once(LIFECYCLE_EVENTS.SHUTDOWN, dispose);
        tweens.add({ targets: sound, volume: 0, duration: TIMING.FIRE.OFFSCREEN_SOUND_FADE_MS, onComplete: dispose });
    }

    _onKilled() {
        this._releaseLaunchSound();
        this._emergeTween?.stop();
        if (this._emitter) this.scene.effects.release(this._emitter);
        this._emitter?.destroy();
        if (this._missileFlame) {
            this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this._updateMissileNozzle, this);
            this._missileFlame.destroy();
        }
    }
}

function resetParticlePosition(particle) {
    particle.setPosition(0, 0);
}
