import { Fire } from "./Fire";
import { GAME_ACTOR_SCALE_MULTIPLIER } from "../constants";
import { CAMPAIGN_SKILL_BALANCE } from '../campaignSkills';
import { actorArtDensity } from '../actorArt';
import { screenData } from '../viewport';

export class Fires extends Phaser.Physics.Arcade.Group {
    constructor(scene) {
        super(scene.physics.world, scene);
        this.createdCount = 0;
    }

    createFire(source, options) {
        if (!source.active) {
            return;
        }
        const fire = Fire.generate(this.scene, source, options);
        this._launch(fire, source.weapon, options?.direction ? CAMPAIGN_SKILL_BALANCE.doubleFireScale : 1);
    }

    createGroundFire(x, weapon, attackTarget) {
        const fire = new Fire({ ...weapon, scene: this.scene, x, y: screenData.bottom, sourceVelocity: 0, attackTarget });
        this._launch(fire, weapon);
    }

    _launch(fire, weapon, scale = 1) {
        fire.setScale(weapon.scale * GAME_ACTOR_SCALE_MULTIPLIER * scale / actorArtDensity(weapon.texture));
        this.add(fire);
        fire.move();
        this.createdCount++;
    }
}
