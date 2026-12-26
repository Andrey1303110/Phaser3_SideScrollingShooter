import { drawF16Exhaust, updateF16Exhaust, F16_REFERENCE_WIDTH } from '../../prefabs/f16Exhaust';
import { ASSAULT, DEPTH_LAYERS, F16_SUPPORT } from '../../constants';
import { TIMING } from '../../timing';
import { TEXTURE_KEYS } from '../../identifiers';
import { Fires } from '../../prefabs/Fires';
import { battleBounds as screenData } from '../../viewport';
import { EscortDamageSmoke } from './EscortDamageSmoke';

const FLIGHT = TIMING.F16_SUPPORT;
const NOSE = { x: 425, y: 109 }; // Exclude the pitot tube.
const FLAG_CENTER = { x: 59.5, y: 49.5 };
const BELLY = { x: 245, y: 132 };

export class BattleF16Support {
    constructor(scene, enemies, sides = [-1, 1]) {
        this.player = scene.player;
        this.enemies = enemies;
        this.fires = new Fires(scene);
        this.aircraft = scene.physics.add.group();
        this.track = [];
        this.elapsed = 0;
        this.wing = sides.map(side => this._spawn(scene, side));
    }

    _spawn(scene, side, helicopter = false, position) {
        const jet = this.aircraft.create(this.player.x, this.player.y, helicopter ? TEXTURE_KEYS.BLACK_HAWK : TEXTURE_KEYS.ALLIED_F16);
        jet.setScale((helicopter ? ASSAULT.helicopterWidth : F16_SUPPORT.width) / jet.width).setDepth(DEPTH_LAYERS.DEFAULT + 0.08);
        jet.body.setSize(jet.width * 0.76, jet.height * 0.6);
        const exhaust = scene.add.graphics().setDepth(jet.depth - 0.01);
        if (!helicopter) drawF16Exhaust(exhaust);
        const healthBar = scene.add.graphics().setDepth(jet.depth + 0.1);
        const pilot = { jet, helicopter, exhaust, healthBar, side, thrust: 0, readyAt: 0, target: null, attack: false, hits: 0 };
        jet.once('destroy', () => {
            exhaust.destroy();
            healthBar.destroy();
            pilot.smoke?.stop();
        });
        const { x, y } = position ?? this._station(pilot);
        jet.body.reset(x, y);
        jet.velocity = F16_SUPPORT.weapon.velocity;
        jet.weapon = F16_SUPPORT.weapon;
        this._drawHealth(pilot);
        // Arcade commits the jet's position during POST_UPDATE, before this listener.
        const sync = time => this._updateExhaust(pilot, time);
        scene.events.on(Phaser.Scenes.Events.POST_UPDATE, sync);
        jet.once('destroy', () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, sync));
        sync(0);
        return pilot;
    }

    _drawHealth({ healthBar, hits }) {
        const remaining = F16_SUPPORT.hits - hits;
        const color = remaining > 2 ? 0x72eaa6 : 0xff935c;
        healthBar.clear().fillStyle(0x0b2026, 0.85).fillRoundedRect(-31, -4, 62, 9, 3);
        for (let i = 0; i < F16_SUPPORT.hits; i++) {
            healthBar.fillStyle(i < remaining ? color : 0x47535c).fillRect(-29 + i * 12, -2, 10, 5);
        }
    }

    frontalContact(jet) {
        // WORLD_STEP precedes sprite synchronization. Use the current physics centre.
        const { center, velocity } = jet.body;
        const scale = jet.displayWidth / F16_REFERENCE_WIDTH;
        const dx = NOSE.x * scale - jet.displayWidth / 2;
        const dy = NOSE.y * scale - jet.displayHeight / 2;
        const cos = Math.cos(jet.rotation);
        const sin = Math.sin(jet.rotation);
        const noseX = center.x + dx * cos - dy * sin;
        const worldY = point => center.y + (point.x * scale - jet.displayWidth / 2) * sin
            + (point.y * scale - jet.displayHeight / 2) * cos;
        const noseY = worldY(NOSE);
        const top = Math.min(noseY, worldY(FLAG_CENTER));
        const bottom = Math.max(noseY, worldY(BELLY));
        return this.enemies.getChildren().find(enemy => {
            const { body } = enemy;
            return enemy.active && enemy.hasEnteredScreen && body?.enable
                && body.velocity.x < 0 && body.velocity.x < velocity.x
                && body.left <= noseX && body.right >= noseX
                && body.bottom >= top && body.top <= bottom;
        });
    }

    hit(jet) {
        const pilot = this.wing.find(member => member.jet === jet);
        pilot.hits++;
        if (pilot.hits >= F16_SUPPORT.hits) return true;
        this._drawHealth(pilot);
        const time = this.elapsed;
        pilot.smoke ??= new EscortDamageSmoke(jet.scene, pilot.exhaust, time, { manual: true });
        pilot.smoke.setDamage(pilot.hits, time);
        return false;
    }

    update(time, delta) {
        this.elapsed += delta;
        time = this.elapsed;
        this.track.push({ time, x: this.player.x, y: this.player.y });
        const oldest = time - FLIGHT.formationDelayMs - FLIGHT.wingmanDelayMs;
        while (this.track.length > 2 && this.track[1].time <= oldest) this.track.shift();
        for (const pilot of this.wing) {
            if (!pilot.jet.active) continue;
            if (pilot.attack && !pilot.target?.active) {
                pilot.attack = false;
                pilot.target = null;
            }
            if (time >= pilot.readyAt) this._act(pilot, time);
            this._evade(pilot, time);
            const delay = FLIGHT.formationDelayMs + (pilot.side > 0 ? FLIGHT.wingmanDelayMs : 0);
            this._flyToStation(pilot, this._formationAnchor(time - delay), delta);
        }
    }

    _evade(pilot, time) {
        if (time < pilot.evadeUntil) return;
        const { jet, side } = pilot;
        let soonest = 0.6;
        for (const missile of this.enemies.fires.getChildren()) {
            if (!missile.active || !missile.visible || !missile.body?.enable || missile.groundFlight?.misses) continue;
            const { center, velocity } = missile.body;
            const vx = velocity.x - jet.body.velocity.x;
            if (Math.abs(vx) < 1) continue;
            const eta = (jet.x - center.x) / vx;
            if (eta <= 0 || eta >= soonest) continue;
            const impactY = center.y + velocity.y * eta;
            if (Math.abs(impactY - jet.y - jet.body.velocity.y * eta) > jet.displayHeight + 16) continue;
            soonest = eta;
            const margin = jet.displayHeight / 2;
            const direction = jet.y < impactY ? -1 : jet.y > impactY ? 1 : side;
            const offset = direction * F16_SUPPORT.verticalGap;
            const goal = impactY + offset;
            pilot.evadeY = goal < screenData.top + margin || goal > screenData.bottom - margin
                ? impactY - offset : goal;
            pilot.evadeUntil = time + eta * 1000 + 120;
        }
    }

    _act(pilot, time) {
        if (pilot.attack) {
            this._fire(pilot, time, FLIGHT.attackReloadMs);
            return;
        }
        pilot.target = null;
        const partner = this.wing.find(other => other !== pilot && other.jet.active);
        const reserved = partner?.target;
        const player = this.player;
        const threat = this._nearest(pilot.jet, this.enemies.fires.getChildren(), reserved, missile => {
            if (missile.groundFlight?.misses || missile.x < player.x - player.displayWidth * 0.3) return false;
            const { x, y } = missile.body.velocity;
            return (player.x - missile.x) * x + (player.y - missile.y) * y > 0
                && Math.abs(player.y - missile.y) < F16_SUPPORT.verticalGap * 2;
        }, F16_SUPPORT.width * 2.2);
        if (threat) {
            pilot.target = threat;
            this._fire(pilot, time, FLIGHT.interceptReloadMs);
            return;
        }

        // During an attack run the other jet stays in formation and watches for missiles.
        if (!partner?.attack) {
            const enemy = this._nearest(pilot.jet, this.enemies.getChildren(), reserved,
                aircraft => aircraft.hasEnteredScreen && aircraft.x > player.x, F16_SUPPORT.width * 3.6);
            if (enemy) {
                pilot.target = enemy;
                pilot.attack = true;
                pilot.readyAt = time + FLIGHT.attackSetupMs;
                return;
            }
        }
        pilot.readyAt = time + FLIGHT.scanIntervalMs;
    }

    _nearest(jet, targets, reserved, eligible, range) {
        let nearest = null;
        let shortest = range ** 2;
        for (const target of targets) {
            if (target === reserved || !target.active || !target.visible || !target.body?.enable || !eligible(target)) continue;
            const distance = (target.x - this.player.x) ** 2 + (target.y - this.player.y) ** 2;
            if (distance < shortest && this._aimPoint(jet, target)) {
                nearest = target;
                shortest = distance;
            }
        }
        return nearest;
    }

    _aimPoint(jet, target) {
        const { center, velocity } = target.body;
        const nose = jet.x + jet.displayWidth / 2;
        const inCone = (x, y) => x > nose && Math.abs(Math.atan2(y - jet.y, x - nose)) <= F16_SUPPORT.maxLaunchAngle;
        if (!inCone(center.x, center.y)) return null;
        const distance = Math.hypot(center.x - nose, center.y - jet.y);
        const flightTime = distance / (jet.weapon.velocity + Math.max(0, -velocity.x));
        const x = center.x + velocity.x * flightTime;
        const y = center.y + velocity.y * flightTime;
        return inCone(x, y) ? { x, y } : null;
    }

    _fire(pilot, time, reload) {
        const aimPoint = this._aimPoint(pilot.jet, pilot.target);
        pilot.attack = false;
        if (!aimPoint) {
            pilot.target = null;
            pilot.readyAt = time + FLIGHT.scanIntervalMs;
            return;
        }
        this.fires.createFire(pilot.jet, { aimPoint });
        pilot.readyAt = time + reload;
    }

    _formationAnchor(time) {
        const right = this.track.findIndex(point => point.time > time);
        if (right <= 0) return right === 0 ? this.track[0] : this.track.at(-1);
        const from = this.track[right - 1];
        const to = this.track[right];
        const fraction = (time - from.time) / (to.time - from.time);
        return {
            x: Phaser.Math.Linear(from.x, to.x, fraction),
            y: Phaser.Math.Linear(from.y, to.y, fraction),
        };
    }

    _station({ jet, side, attack, target }, anchor = this.player) {
        const { player } = this;
        const { verticalGap, formationEdgeBand, attackAdvance } = F16_SUPPORT;
        const halfWidth = jet.displayWidth / 2;
        const halfHeight = jet.displayHeight / 2;
        const left = screenData.left + halfWidth;
        const right = screenData.right - halfWidth;
        const gap = (player.displayWidth + jet.displayWidth) * 0.43;
        let x = anchor.x - gap;
        let y = anchor.y + side * verticalGap;
        const leftEdge = anchor.x <= left + formationEdgeBand;
        const topEdge = anchor.y < screenData.top + halfHeight + verticalGap;
        const bottomEdge = anchor.y > screenData.bottom - halfHeight - verticalGap;

        if (!leftEdge && (topEdge || bottomEdge)) {
            const inward = topEdge ? 1 : -1;
            if (side === inward) {
                x = anchor.x;
                y = anchor.y + inward * verticalGap;
            } else {
                x = anchor.x + gap;
                y = anchor.y;
                if (x > right && right - anchor.x < gap * 0.55) {
                    // With no room ahead, stagger the pair toward open air.
                    x = anchor.x - gap;
                    y += inward * verticalGap * 0.48;
                }
            }
        } else if (leftEdge) {
            x = anchor.x;
            if (topEdge || bottomEdge) {
                const inward = topEdge ? 1 : -1;
                x += side === inward ? 0 : gap;
                y = anchor.y + (side === inward ? inward * verticalGap : 0);
            }
        }
        if (attack) {
            x += attackAdvance;
            y = target.y;
        }
        return {
            x: Phaser.Math.Clamp(x, left, right),
            y: Phaser.Math.Clamp(y, screenData.top + halfHeight, screenData.bottom - halfHeight),
        };
    }

    _flyToStation(pilot, anchor, delta) {
        const { jet } = pilot;
        const { x, y: stationY } = this._station(pilot, anchor);
        const y = this.elapsed < pilot.evadeUntil ? pilot.evadeY : stationY;
        const { velocity } = jet.body;
        const { maxSpeed, followGain, acceleration, braking, maxPitch } = F16_SUPPORT;
        const seconds = Math.min(delta, 50) / 1000;
        const desiredX = Phaser.Math.Clamp((x - jet.x) * followGain, -maxSpeed, maxSpeed);
        const desiredY = Phaser.Math.Clamp((y - jet.y) * followGain, -maxSpeed, maxSpeed);
        const brakingLoad = Phaser.Math.Clamp((velocity.x - desiredX) / maxSpeed, 0, 1);
        const rate = desiredX < velocity.x ? braking : acceleration;
        velocity.x += Phaser.Math.Clamp(desiredX - velocity.x, -rate * seconds, rate * seconds);
        velocity.y += Phaser.Math.Clamp(desiredY - velocity.y, -acceleration * seconds, acceleration * seconds);
        velocity.limit(maxSpeed);
        const thrust = Phaser.Math.Clamp(velocity.x / maxSpeed - brakingLoad * 1.6, -1, 1);
        const pitch = maxPitch * Phaser.Math.Clamp(velocity.y / maxSpeed - Math.max(0, -thrust), -1, 1);
        jet.setRotation(Phaser.Math.Linear(jet.rotation, pitch, 1 - Math.exp(-delta / FLIGHT.pitchResponseMs)));
        pilot.thrust = thrust;
    }

    _updateExhaust({ jet, exhaust, side, healthBar, smoke, thrust }, time) {
        if (!jet.active || !exhaust.visible) return;
        const above = jet.y - jet.displayHeight / 2 - 6;
        healthBar.setPosition(jet.x, above > screenData.top + 6 ? above : jet.y + jet.displayHeight / 2 + 6);
        if (jet.texture.key === TEXTURE_KEYS.BLACK_HAWK) {
            exhaust.setPosition(jet.x - jet.displayWidth * 0.13, jet.y - jet.displayHeight * 0.23);
            smoke?.update(time);
            return;
        }
        updateF16Exhaust(jet, exhaust, time, thrust, side);
        smoke?.update(time);
    }

    stop(keepFlying = false) {
        for (const { jet, exhaust, smoke, healthBar } of this.wing) {
            if (jet.active) {
                if (!keepFlying) jet.body.setVelocity(0, 0);
                exhaust.setVisible(false);
                healthBar.setVisible(false);
                smoke?.stop();
            }
        }
        for (const shot of [...this.fires.getChildren()]) shot.setAlive(false);
    }
}
