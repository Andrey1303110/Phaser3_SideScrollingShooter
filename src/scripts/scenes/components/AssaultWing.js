import { ASSAULT as A, F16_SUPPORT } from '../../constants';
import { TIMING } from '../../timing';
import { ACTOR_ART_DENSITY } from '../../actorArt';
import { SOUND_KEYS, TEXTURE_KEYS } from '../../identifiers';
import { battleBounds as bounds } from '../../viewport';
import { steerAngle } from '../../dlcEnemies';
import { HelicopterRotors } from '../../prefabs/HelicopterRotors';
import { Boom } from '../../prefabs/Boom';
import { BattleF16Support } from './BattleF16Support';

const T = TIMING.ASSAULT;

export function addBlackHawkRotors(scene, jet) {
    const width = jet.width / ACTOR_ART_DENSITY;
    jet.rotorConfig = [
        { normalized: true, x: 0.635, y: 0.116, radius: width * 0.48, depth: 3, blades: 4, speed: 34 },
        { normalized: true, x: 0.048, y: 0.17, radius: width * 0.085, depth: width * 0.085, blades: 4, speed: -43, tail: true },
    ];
    return new HelicopterRotors(scene, jet);
}

export class AssaultWing extends BattleF16Support {
    constructor(scene, enemies) {
        super(scene, enemies, []);
        this.scene = scene;
        this.elapsed = 0;
        this.nextPass = T.flybyMs;
        this.slots = [];
        const { jets } = scene.info.assault;
        this.reload = T.reloadMs + jets * T.jetSpacingMs;
        const jetOrder = Phaser.Utils.Array.Shuffle(Array.from({ length: jets }, (_, i) => i));
        const helicopterOrder = Phaser.Utils.Array.Shuffle([0, 1]);
        for (const side of [-1, 1]) {
            for (let row = 1; row <= jets / 2; row++) {
                this.slots.push({ side, row, order: jetOrder.pop(), ready: jets === 4 ? T.introMs : 0 });
            }
            this.slots.push({ side, row: 0, order: helicopterOrder.pop(), ready: jets === 4 ? T.introMs + T.waveMs : 0 });
        }
    }

    _join(slot) {
        const { row, side } = slot;
        const pilot = this._spawn(this.scene, side, !row, {
            x: -A.entryGap - row * A.rowOffset, y: this._altitude(slot),
        });
        const { jet } = pilot;
        slot.pilot = pilot;
        this.wing.push(pilot);
        pilot.row = row;
        pilot.salvo = slot.order;
        pilot.openingDelay = slot.order * T.openingStepMs + Phaser.Math.Between(1, T.reactionMaxMs);
        pilot.driftMs = Phaser.Math.Between(T.driftMinMs, T.driftMaxMs);
        pilot.phase = Math.random() * Math.PI * 2;
        jet.velocity = A.missileSpeed;
        jet.weapon = { ...F16_SUPPORT.weapon, velocity: jet.velocity, maxSpeed: jet.velocity };
        if (!row) {
            jet.weapon.sound = SOUND_KEYS.MISSILE_LAUNCH;
            addBlackHawkRotors(this.scene, jet);
        } else if (side < 0 && row === 1) this._roar();
        pilot.entering = true;
    }

    _altitude({ row, side }) {
        const spacing = bounds.height * A.formationSpacing;
        const center = bounds.height / 2 + (this.player.y - bounds.height / 2) * A.followFraction;
        return center + side * (row + 1) * spacing;
    }

    _station(pilot) {
        const { row, target } = pilot;
        const x = Math.max(140, this.player.x - 200) + row * 105;
        const y = this._altitude(pilot);
        const attacking = row && target?.active;
        return {
            x: Math.min(bounds.width * 0.54, x + (attacking ? A.attackAdvance : 0)),
            y: y + (attacking ? Phaser.Math.Clamp(target.y - y, -44, 44) : 12 * Math.sin(this.elapsed / pilot.driftMs + pilot.phase)),
        };
    }

    update(time, delta) {
        this.elapsed += delta;
        for (const slot of this.slots) {
            if (!slot.pilot && this.elapsed >= slot.ready) this._join(slot);
            const pilot = slot.pilot;
            if (!pilot) continue;
            if (!pilot.jet.active) {
                this.wing.splice(this.wing.indexOf(pilot), 1);
                slot.pilot = null;
                slot.ready = this.elapsed + T.replaceMs;
                continue;
            }
            this._flyToStation(pilot, this.player, delta);
            if (pilot.entering) {
                const clearance = pilot.jet.displayWidth / 2 + A.launchClearance;
                if (pilot.jet.x < clearance) continue;
                pilot.entering = false;
            }
            if (this.elapsed >= pilot.readyAt) this._attack(pilot);
        }
        const shots = this.fires.getChildren();
        for (let i = shots.length - 1; i >= 0; i--) {
            const shot = shots[i];
            if (shot.tracer && (shot.x < 0 || shot.x > bounds.right || shot.y < 0 || shot.y > bounds.bottom)) shot.setAlive(false);
            const target = shot.lock;
            if (!target?.active || target.x < shot.x) continue;
            const angle = steerAngle(shot.rotation + Math.PI,
                Math.atan2(target.y - shot.y, target.x - shot.x), A.turnRate * delta / 1000);
            shot.rotation = angle - Math.PI;
            shot.body.setAcceleration(0, 0).setVelocity(Math.cos(angle) * A.missileSpeed, Math.sin(angle) * A.missileSpeed);
        }
        if (this.elapsed >= this.nextPass) {
            this.nextPass += T.flybyMs;
            this._flyby();
        }
    }

    _attack(pilot) {
        const { jet, helicopter } = pilot;
        let best = Infinity;
        let target;
        for (const enemy of this.enemies.getChildren()) {
            if (!enemy.active || !enemy.hasEnteredScreen || enemy.x <= jet.x + jet.displayWidth / 2) continue;
            const preferred = helicopter ? enemy.category !== 'jet' : enemy.category === 'jet';
            const reserved = this.wing.some(other => other !== pilot && other.target === enemy);
            const score = Math.hypot(enemy.x - jet.x, (enemy.y - jet.y) * 2)
                + (reserved ? bounds.width : 0) + (preferred ? 0 : bounds.width / 3);
            if (score < best) { target = enemy; best = score; }
        }
        if (!target) {
            pilot.target = null;
            pilot.readyAt = this.elapsed + T.scanMs + Phaser.Math.Between(-T.scanVariationMs, T.scanVariationMs);
            return;
        }
        // Start the stagger on first contact, even if the wing arrived before the enemies.
        if (pilot.openingDelay) {
            pilot.readyAt = this.elapsed + pilot.openingDelay;
            pilot.openingDelay = 0;
            return;
        }
        pilot.target = target;
        pilot.readyAt = this.elapsed + this.reload * Phaser.Math.FloatBetween(1 - T.reloadVariation, 1 + T.reloadVariation);
        if (helicopter && pilot.salvo++ % 2 === 0) {
            if (!this.scene.sounds.burst.isPlaying) this.scene.sounds.burst.play();
            this._burst(jet, target, A.burstSize);
        } else {
            this._rocket(jet, target, !helicopter);
            if (helicopter) this.scene.time.delayedCall(T.burstMs * 2, () => this._rocket(jet, target, false));
        }
    }

    _rocket(jet, target, guided) {
        if (this.stopped || !jet.active || !target.active || target.x <= jet.x + jet.displayWidth / 2) return;
        const shot = this.fires.createFire(jet, { aimPoint: this._aimPoint(jet, target) ?? target.body.center });
        if (guided) shot.lock = target;
    }

    _burst(jet, target, count) {
        if (this.stopped || !jet.active || !target.active) return;
        const x = jet.x + jet.displayWidth * 0.38;
        const y = jet.y + jet.displayHeight * 0.15;
        if (target.x <= x) return;
        const lead = Math.hypot(target.x - x, target.y - y) / (A.tracerSpeed + Math.abs(target.body.velocity.x));
        const angle = Math.atan2(target.y - y + lead * target.body.velocity.y, target.x - x + lead * target.body.velocity.x);
        const shot = this.scene.add.rectangle(x, y, 28, 3, 0xffeb95).setRotation(angle).setDepth(1.2);
        shot.tracer = true;
        shot.targetsRemaining = 1;
        shot.setAlive = () => shot.destroy();
        this.fires.add(shot);
        shot.body.setSize(16, 7).setVelocity(Math.cos(angle) * A.tracerSpeed, Math.sin(angle) * A.tracerSpeed);
        const flash = this.scene.add.star(x, y, 6, 4, 16, 0xffcf67).setDepth(1.21);
        this.scene.tweens.add({ targets: flash, alpha: 0, scale: 0.15, duration: T.burstMs, onComplete: () => flash.destroy() });
        if (count > 1) this.scene.time.delayedCall(T.burstMs, () => this._burst(jet, target, count - 1));
    }

    _roar() {
        if (!this.scene.sounds.flyby.isPlaying) this.scene.sounds.flyby.play();
    }

    _flyby() {
        this._roar();
        for (const side of [-1, 1]) {
            const jet = this.scene.add.image(-120, bounds.height * (0.5 + side * 0.24), TEXTURE_KEYS.ALLIED_F16);
            jet.setDepth(-0.5).setScale(145 / jet.width).setAlpha(0.78);
            jet.weapon = F16_SUPPORT.weapon;
            jet.velocity = jet.weapon.velocity;
            this.scene.tweens.add({ targets: jet, x: bounds.right + 180, y: jet.y - 100, duration: T.passMs,
                onComplete: () => jet.destroy() });
            this.scene.time.delayedCall(T.passLaunchMs + (side > 0 ? T.passSpacingMs : 0), () => {
                const target = this.enemies.getChildren().find(e => e.active && e.hasEnteredScreen && e.x > jet.x + 120
                    && (e.y - bounds.height / 2) * side > 0);
                if (target) this._rocket(jet, target, true);
            });
        }
    }

    hit(jet) {
        if (this.elapsed < jet.invulnerableUntil) return false;
        jet.invulnerableUntil = this.elapsed + T.hitMs;
        const destroyed = super.hit(jet);
        if (destroyed) this.wreck(jet);
        return destroyed;
    }

    frontalContact(jet) {
        if (jet.texture.key !== TEXTURE_KEYS.BLACK_HAWK) return super.frontalContact(jet);
        return this.enemies.getChildren().find(e => e.active && e.hasEnteredScreen && e.body.enable
            && e.x > jet.x && Phaser.Geom.Intersects.RectangleToRectangle(jet.body, e.body));
    }

    wreck(actor) {
        Boom.fragmentBurst(this.scene, actor.x, actor.y);
        if (this.scene.effects.level > 0 || this.stopped) return;
        const debris = this.scene.add.image(actor.x, actor.y, actor.texture.key, actor.frame.name)
            .setScale(actor.scaleX).setTint(0x935743).setDepth(-0.2);
        this.scene.tweens.add({ targets: debris, x: debris.x - 110, y: debris.y + 320,
            rotation: -1.3, alpha: 0, duration: T.wreckMs, ease: 'Quad.In', onComplete: () => debris.destroy() });
        if (!this.worldShaking) {
            this.worldShaking = true;
            this.scene._assaultCamera.world.shake(T.shakeMs, 0.0016);
            this.scene.time.delayedCall(T.shakeCooldownMs, () => { this.worldShaking = false; });
        }
    }

    stop(win) {
        this.stopped = true;
        super.stop(win);
        if (!win) return;
        const seconds = T.exitMs / 1000;
        for (const { jet } of this.wing) {
            if (!jet.active) continue;
            const { velocity } = jet.body;
            const distance = bounds.right + jet.displayWidth - jet.x;
            // Keep the current flight vector and accelerate to clear the right edge.
            jet.body.setAccelerationX(2 * (distance - velocity.x * seconds) / (seconds * seconds));
            this.scene.tweens.add({ targets: velocity, y: 0, duration: T.exitMs / 4, ease: 'Sine.Out' });
            this.scene.tweens.add({ targets: jet, rotation: 0, duration: T.exitMs / 4, ease: 'Sine.Out' });
        }
    }
}
