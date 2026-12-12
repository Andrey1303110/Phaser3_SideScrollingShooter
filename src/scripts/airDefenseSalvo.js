const LAUNCH_SPACING = 0.16;

export function campaignSalvoSize() {
    const roll = Phaser.Math.Between(1, 100);
    if (roll <= 4) {
        return 3;
    }
    return roll <= 18 ? 2 : 1;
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

export function createAirDefenseSalvo(count, position, primaryWeapon, secondaryWeapon) {
    const spread = (count - 1) * LAUNCH_SPACING / 2;
    const center = Phaser.Math.Clamp(position, 0.26 + spread, 0.95 - spread);
    return Array.from({ length: count }, (_, index) => ({
        position: center - spread + index * LAUNCH_SPACING,
        weapon: index % 2 === 0 ? primaryWeapon : secondaryWeapon,
    }));
}
