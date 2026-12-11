import { ACTOR_ART_DENSITY } from '../../actorArt';
import { DEPTH_LAYERS, ENEMIES, GAME_ACTOR_SCALE_MULTIPLIER } from '../../constants';
import { SOUND_KEYS, TEXTURE_KEYS } from '../../identifiers';
import { HelicopterRotors } from '../../prefabs/HelicopterRotors';
import { uiText } from '../../ui';
import { screenData } from '../../viewport';
import { EscortDamageSmoke } from './EscortDamageSmoke';

const DEPARTURE_MS = 7000;
const DAMAGE_COOLDOWN_MS = 500;
const CRITICAL_DAMAGE_HITS = 4;
// The Mi-8's visible fuselage spans 383 atlas pixels and represents 18.17 m.
const PIXELS_PER_METER = 383 * ENEMIES.HELICOPTER.scale * GAME_ACTOR_SCALE_MULTIPLIER / (ACTOR_ART_DENSITY * 18.17);
const MI2_FUSELAGE_LENGTH = 11.94;
const MI2_MAIN_ROTOR_DIAMETER = 14.56;
const MI2_TAIL_ROTOR_DIAMETER = 2.7;

export class BattleEscort {
    constructor(scene, config, label) {
        this.config = config;
        this.integrity = config.integrity;
        this.elapsed = 0;
        this.nextHit = 0;
        this.aircraft = scene.physics.add.sprite(0, 0, TEXTURE_KEYS.VIP_HELICOPTER)
            .setDepth(DEPTH_LAYERS.DEFAULT + 0.1);
        const { width, height, body } = this.aircraft;
        this.aircraft.setScale(MI2_FUSELAGE_LENGTH * PIXELS_PER_METER / width);
        body.setSize(width * 0.54, height * 0.67).setOffset(width * 0.44, height * 0.22);
        // Rotor offsets and radii are expressed in logical texture pixels.
        const artPixelsPerMeter = width / (ACTOR_ART_DENSITY * MI2_FUSELAGE_LENGTH);
        const mainRadius = MI2_MAIN_ROTOR_DIAMETER * artPixelsPerMeter / 2;
        const tailRadius = MI2_TAIL_ROTOR_DIAMETER * artPixelsPerMeter / 2;
        this.aircraft.rotorConfig = [
            { normalized: true, x: 0.733, y: 0.062, radius: mainRadius, depth: 3, blades: 3, speed: 42 },
            { normalized: true, x: 0.021, y: 0.262, radius: tailRadius, depth: tailRadius, blades: 2, speed: -48, tail: true },
        ];
        new HelicopterRotors(scene, this.aircraft);
        this.marker = scene.add.text(0, 0, label, uiText(17, '#bcefff'))
            .setOrigin(0.5, 1).setDepth(DEPTH_LAYERS.DEFAULT + 0.2);
        this.layout();
    }

    get secondsLeft() {
        return Math.ceil((this.config.duration - this.elapsed) / 1000);
    }

    get arrived() {
        return this.elapsed >= this.config.duration;
    }

    update(delta) {
        this.elapsed = Math.min(this.config.duration, this.elapsed + delta);
        this.layout();
        this.smoke?.update(this.elapsed);
    }

    layout() {
        const { aircraft, marker, elapsed, config } = this;
        if (!aircraft.active) {
            return;
        }
        const departure = config.duration - DEPARTURE_MS;
        const progress = Math.min(1, elapsed / departure);
        const exit = Math.max(0, (elapsed - departure) / DEPARTURE_MS);
        const entryX = screenData.left + screenData.width * 0.2 + aircraft.displayWidth / 3;
        const cruiseX = Phaser.Math.Linear(entryX, screenData.left + screenData.width * 0.6, progress);
        const x = Phaser.Math.Linear(cruiseX, screenData.right + aircraft.displayWidth / 2, exit);
        const { altitudes } = config;
        let altitude = altitudes[0];
        for (let i = 1; i < altitudes.length; i++) {
            const center = i / altitudes.length;
            const blend = Phaser.Math.Clamp((progress - center + 0.055) / 0.11, 0, 1);
            altitude += (altitudes[i] - altitudes[i - 1]) * blend * blend * (3 - 2 * blend);
        }
        const y = screenData.top + screenData.height * altitude + Math.sin(elapsed / 460) * 3;
        aircraft.body.reset(x, y);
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
                if (this.config.integrity - this.integrity === CRITICAL_DAMAGE_HITS) {
                    this.smoke.setCritical();
                }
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
