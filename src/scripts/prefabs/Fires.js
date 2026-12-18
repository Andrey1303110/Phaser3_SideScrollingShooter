import { Fire } from "./Fire";
import { ASSAULT, GAME_ACTOR_SCALE_MULTIPLIER } from "../constants";
import { CAMPAIGN_SKILL_BALANCE } from '../campaignSkills';
import { actorArtDensity } from '../actorArt';
import { battleBounds as screenData } from '../viewport';

export class Fires extends Phaser.Physics.Arcade.Group {
    constructor(scene) {
        super(scene.physics.world, scene);
        this.createdCount = 0;
        this.groundMissiles = [];
        this.spareShots = [];
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.spareShots.length = 0;
            this.groundMissiles.length = 0;
        });
    }

    createFire(source, options) {
        if (!source.active || this._atLimit()) {
            return;
        }
        const fire = Fire.generate(this.scene, source, options, this.spareShots.pop());
        if (source === this.scene.player) fire.pool = this;
        this._launch(fire, source.weapon, options?.direction ? CAMPAIGN_SKILL_BALANCE.doubleFireScale : 1);
        return fire;
    }

    createGroundFire(x, weapon, attackTarget) {
        if (this._atLimit()) return;
        const fire = new Fire({ ...weapon, scene: this.scene, x, y: screenData.bottom, sourceVelocity: 0, attackTarget });
        this.groundMissiles.push(fire);
        fire.once('destroy', () => {
            const index = this.groundMissiles.indexOf(fire);
            if (index >= 0) this.groundMissiles.splice(index, 1);
        });
        this._launch(fire, weapon);
    }

    _atLimit() {
        return this.scene.info.assault && this.scene._enemies?.fires === this && this.getLength() >= ASSAULT.missileLimit;
    }

    _launch(fire, weapon, scale = 1) {
        fire.setScale(weapon.scale * GAME_ACTOR_SCALE_MULTIPLIER * scale / actorArtDensity(weapon.texture));
        this.add(fire);
        fire.move();
        this.createdCount++;
    }
}
