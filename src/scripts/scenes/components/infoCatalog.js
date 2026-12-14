import { AIR_DEFENSE, ENEMIES, WEAPONS } from '../../constants';

export const INFO_CATALOGS = {
    ENEMIES: [
        ...['KA27', 'KA50', 'MI8', 'MI24'].map((id, index) => ({
            id, texture: ENEMIES.HELICOPTER.texture, frame: String(index + 1),
        })),
        ...['SU27', 'MIG29', 'SU25', 'SU34'].map((id, index) => ({
            id, texture: ENEMIES.JET.texture, frame: String(index + 1),
        })),
        ...['TU95', 'TU160', 'TU22'].map((id, index) => ({
            id, texture: ENEMIES.STRATEGIC_JET.texture, frame: ENEMIES.STRATEGIC_JET.frames[index],
        })),
        ...['FPV', 'KA52', 'MI28', 'SU47', 'SU57', 'MIG31'].map(id => ({
            id, texture: ENEMIES[id].texture, frame: ENEMIES[id].frame,
            damage: ENEMIES[id].contactDamage,
        })),
    ],
    MISSILES: ['ROCKET', 'HOMING_MISSILE', 'MISSILE', 'MISSILE_2'].map(id => ({
        id,
        texture: WEAPONS[id].texture,
        frame: id === 'HOMING_MISSILE' ? 'lit' : undefined,
        damage: WEAPONS[id].damage,
    })).concat([AIR_DEFENSE.campaign, AIR_DEFENSE.dlc, AIR_DEFENSE.s500].map(({ weapon }) => ({
        id: weapon.texture.toUpperCase(), texture: weapon.texture, frame: 'straight',
    }))),
};
