import { AIR_DEFENSE, AIR_DEFENSE_RUN_MISS_PERCENT, DLC_LEVELS } from './constants';

const LAUNCH_SPACING = 0.16;
const [firstZone, secondZone] = DLC_LEVELS.filter(level => level.airDefenseRun);

export function campaignPattern({ index, isDlc, airDefenseRun }) {
    const tier = !isDlc || index < firstZone.index ? AIR_DEFENSE.campaign
        : index < secondZone.index ? AIR_DEFENSE.dlc : AIR_DEFENSE.s500;
    const { weapon } = tier;
    return {
        weapon: {
            ...weapon,
            groundLaunch: { ...weapon.groundLaunch, missPercent: AIR_DEFENSE_RUN_MISS_PERCENT[weapon.texture] },
        },
        limit: airDefenseRun && index !== firstZone.index ? 3 : isDlc ? 2 : 1,
    };
}

export function campaignSalvoSize(limit, intense = false) {
    if (limit === 1) return 1;
    const roll = Phaser.Math.Between(1, 100);
    if (intense) return roll <= 40 ? 3 : roll <= 82 ? 2 : 1;
    if (limit === 3 && roll <= 25) return 3;
    return roll <= (limit === 3 ? 60 : 18) ? 2 : 1;
}

export function survivalSalvoSize(maxMissiles) {
    if (maxMissiles === 1) {
        return 1;
    }
    const roll = Phaser.Math.Between(1, 100);
    if (maxMissiles === 2) {
        return roll <= 55 ? 2 : 1;
    }
    if (roll <= 36) {
        return 3;
    }
    return roll <= 73 ? 2 : 1;
}

export function createAirDefenseSalvo(count, position, weapon) {
    const spread = (count - 1) * LAUNCH_SPACING / 2;
    const center = Phaser.Math.Clamp(position, 0.26 + spread, 0.95 - spread);
    let delay = 0;
    return Array.from({ length: count }, (_, index) => ({
        delay: index ? (delay += Phaser.Math.Between(150, 300)) : 0,
        position: center - spread + index * LAUNCH_SPACING,
        weapon,
    }));
}
