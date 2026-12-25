import { AIR_DEFENSE, ENEMIES, WEAPONS } from '../../constants';
import { TEXTURE_KEYS } from '../../identifiers';
import { addEscortRotors } from './BattleEscort';
import { addBlackHawkRotors } from './AssaultWing';

export const INFO_CATALOGS = {
    ALLIES: [
        { id: 'MI2', texture: TEXTURE_KEYS.VIP_HELICOPTER, rotors: addEscortRotors, widthRatio: 0.66, offset: 0.09 },
        { id: 'F16', texture: TEXTURE_KEYS.ALLIED_F16, widthRatio: 0.84, offset: -0.07 },
        { id: 'BLACK_HAWK', texture: TEXTURE_KEYS.BLACK_HAWK, rotors: addBlackHawkRotors, widthRatio: 0.8, offset: 0.04 },
    ],
    ENEMIES: [
        ...['KA27', 'KA50', 'MI8', 'MI24'].map((id, index) => ({
            id, damage: ENEMIES.HELICOPTER.contactDamage, texture: ENEMIES.HELICOPTER.texture, frame: String(index + 1),
        })),
        ...['SU27', 'MIG29', 'SU25', 'SU34'].map((id, index) => ({
            id, damage: ENEMIES.JET.contactDamage, texture: ENEMIES.JET.texture, frame: String(index + 1),
        })),
        ...['TU95', 'TU160', 'TU22'].map((id, index) => ({
            id, damage: ENEMIES.STRATEGIC_JET.contactDamage, texture: ENEMIES.STRATEGIC_JET.texture, frame: ENEMIES.STRATEGIC_JET.frames[index],
        })),
        { id: 'FPV', texture: ENEMIES.FPV.texture, frame: ENEMIES.FPV.frame, damage: ENEMIES.FPV.contactDamage },
        ...['KA52', 'MI28', 'SU47', 'SU57', 'MIG31'].map(id => ({
            id, damage: ENEMIES[id].contactDamage, texture: ENEMIES[id].texture, frame: ENEMIES[id].frame,
        })),
    ],
    MISSILES: ['ROCKET', 'HOMING_MISSILE', 'MISSILE', 'MISSILE_2'].map(id => ({
        id,
        texture: WEAPONS[id].texture,
        damage: WEAPONS[id].damage,
    })).concat([AIR_DEFENSE.campaign, AIR_DEFENSE.dlc, AIR_DEFENSE.s500].map(({ weapon }) => ({
        id: weapon.texture.toUpperCase(), texture: weapon.texture,
        damage: weapon.damage,
    }))),
};
