import { ACTOR_ART_DENSITY } from '../../actorArt';
import { DEPTH_LAYERS, ENEMIES, GAME_ACTOR_SCALE_MULTIPLIER } from '../../constants';
import { SOUND_KEYS, TEXTURE_KEYS } from '../../identifiers';
import { FlightSway } from '../../prefabs/FlightSway';
import { HelicopterRotors } from '../../prefabs/HelicopterRotors';
import { uiText } from '../../ui';
import { screenData } from '../../viewport';
import { EscortDamageSmoke } from './EscortDamageSmoke';

const STEERING_RESPONSE_SECONDS = 0.24;
const MAX_FLIGHT_SPEED = 305;
const FOLLOW_GAIN = 2.4;
const MAX_PITCH = 0.13;
const ALTITUDE_SWITCH_MARGIN = 24;
const DAMAGE_COOLDOWN_MS = 500;
// The Mi-8's visible fuselage spans 383 atlas pixels and represents 18.17 m.
const PIXELS_PER_METER = 383 * ENEMIES.HELICOPTER.scale * GAME_ACTOR_SCALE_MULTIPLIER / (2 * 18.17);
const MI2_FUSELAGE_LENGTH = 11.94;
const MI2_MAIN_ROTOR_DIAMETER = 14.56;
const MI2_TAIL_ROTOR_DIAMETER = 2.7;

export function addEscortRotors(scene, aircraft) {
    // Rotor offsets and radii are expressed in logical texture pixels.
    const artPixelsPerMeter = aircraft.width / (ACTOR_ART_DENSITY * MI2_FUSELAGE_LENGTH);
    const mainRadius = MI2_MAIN_ROTOR_DIAMETER * artPixelsPerMeter / 2;
    const tailRadius = MI2_TAIL_ROTOR_DIAMETER * artPixelsPerMeter / 2;
    aircraft.rotorConfig = [
        { normalized: true, x: 0.733, y: 0.062, radius: mainRadius, depth: 3, blades: 3, speed: 42 },
        { normalized: true, x: 0.021, y: 0.262, radius: tailRadius, depth: tailRadius, blades: 2, speed: -48, tail: true },
    ];
    return new HelicopterRotors(scene, aircraft);
}

export class BattleEscort {
    constructor(scene, config, label) {
        this.config = config;
        this.player = scene.player;
        this.integrity = config.integrity;
        this.elapsed = 0;
        this.sway = new FlightSway('escort');
        this.nextHit = 0;
        this.followsAbove = false;
        this.velocity = new Phaser.Math.Vector2();
        this.desiredVelocity = new Phaser.Math.Vector2();
        this.aircraft = scene.physics.add.sprite(0, 0, TEXTURE_KEYS.VIP_HELICOPTER)
            .setDepth(DEPTH_LAYERS.DEFAULT + 0.1);
        const { width, height, body } = this.aircraft;
        this.aircraft.setScale(MI2_FUSELAGE_LENGTH * PIXELS_PER_METER / width);
        body.setSize(width * 0.54, height * 0.67).setOffset(width * 0.44, height * 0.22);
        body.moves = false;
        body.allowRotation = false;
        addEscortRotors(scene, this.aircraft);
        this.marker = scene.add.text(0, 0, label, uiText(17, '#bcefff'))
            .setOrigin(0.5, 1).setDepth(DEPTH_LAYERS.DEFAULT + 0.2);
        this._positionAircraft(this.player.x - this.horizontalGap, this._followAltitude());
    }

    get secondsLeft() {
        return Math.max(0, Math.ceil((this.config.duration - this.elapsed) / 1000));
    }

    get departing() {
        return this.elapsed >= this.config.duration;
    }

    get arrived() {
        return this.departing && this.integrity > 0 && this.aircraft.x >= this.exitX;
    }

    get exitX() {
        return screenData.right - Math.min(screenData.width, this.aircraft.displayWidth) / 2;
    }

    get horizontalGap() {
        return (this.player.displayWidth + this.aircraft.displayWidth) / 2 + 12;
    }

    get playerLeftLimit() {
        return screenData.left + this.aircraft.displayWidth / 2 + this.horizontalGap;
    }

    update(delta) {
        const { aircraft, player, velocity, desiredVelocity } = this;
        this.elapsed += delta;
        this.sway.update(delta);
        const seconds = Math.min(delta, 50) / 1000;
        if (this.departing) {
            desiredVelocity.set(MAX_FLIGHT_SPEED, 0);
        } else {
            const dx = player.x - this.horizontalGap - aircraft.x;
            const dy = this._followAltitude() - aircraft.y;
            desiredVelocity.set(dx * FOLLOW_GAIN, dy * FOLLOW_GAIN).limit(MAX_FLIGHT_SPEED);
        }
        velocity.lerp(desiredVelocity, 1 - Math.exp(-seconds / STEERING_RESPONSE_SECONDS));
        aircraft.setRotation(MAX_PITCH * velocity.x / MAX_FLIGHT_SPEED - Phaser.Math.DegToRad(this.sway.pitchDegrees));
        this._positionAircraft(aircraft.x + velocity.x * seconds, aircraft.y + velocity.y * seconds);
        this.smoke?.update(this.elapsed);
    }

    layout() {
        this._positionAircraft(this.aircraft.x, this.aircraft.y);
    }

    _followAltitude() {
        const { aircraft, player } = this;
        const halfHeight = Math.min(screenData.height, aircraft.displayHeight) / 2;
        const gapY = (player.displayHeight + aircraft.displayHeight) / 2 + 10;
        // Leave room to switch back below the dragon without reacting to every wingbeat.
        const belowLimit = screenData.bottom - halfHeight - (this.followsAbove ? ALTITUDE_SWITCH_MARGIN : 0);
        this.followsAbove = player.y + gapY > belowLimit;
        return player.y + (this.followsAbove ? -gapY : gapY) + this.sway.offset;
    }

    _positionAircraft(nextX, nextY) {
        const { aircraft, marker, elapsed, velocity } = this;
        if (!aircraft.active) {
            return;
        }
        const { left, top, bottom, width, height } = screenData;
        const halfWidth = Math.min(width / 2, aircraft.displayWidth / 2);
        const halfHeight = Math.min(height / 2, aircraft.displayHeight / 2);
        const x = Phaser.Math.Clamp(nextX, left + halfWidth, this.exitX);
        const y = Phaser.Math.Clamp(nextY, top + halfHeight, bottom - halfHeight);
        if (x !== nextX) {
            velocity.x = 0;
        }
        if (y !== nextY) {
            velocity.y = 0;
        }
        aircraft.setPosition(x, y);
        aircraft.body.updateFromGameObject();
        aircraft.setAlpha(elapsed < this.nextHit && Math.floor(elapsed / 65) % 2 ? 0.43 : 1);
        marker.setPosition(x, y - aircraft.displayHeight / 2 - 7);
    }

    hit() {
        if (this.elapsed >= this.nextHit) {
            this.integrity--;
            this.nextHit = this.elapsed + DAMAGE_COOLDOWN_MS;
            const { scene } = this.aircraft;
            scene.sound.play(SOUND_KEYS.ESCORT_HULL_HIT, { volume: 0.62 });
            if (this.integrity > 0) {
                this.smoke ??= new EscortDamageSmoke(scene, this.aircraft, this.elapsed);
                this.smoke.setDamage(this.config.integrity - this.integrity, this.elapsed);
            }
        }
        return this.integrity === 0;
    }

    stop() {
        this.smoke?.stop();
        this.aircraft.destroy();
        this.marker.destroy();
    }
}
