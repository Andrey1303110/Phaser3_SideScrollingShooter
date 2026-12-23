export const CAMPAIGN_SKILL_MISSIONS = [3, 6, 9];
export const DLC_SKILL_MISSION = 3;
export const DLC_SKILL_TIER = CAMPAIGN_SKILL_MISSIONS.length + 1;

export const BRANCH = Object.freeze({
    FIRE: 'fire',
    SURVIVAL: 'survival',
});

export const CAMPAIGN_SKILL_BRANCHES = {
    [BRANCH.FIRE]: { title: 'FIRE', color: 0xe99a55, skills: ['DOUBLE_FIRE', 'DOUBLE_PIERCE', 'BEAM', 'CHAIN_LIGHTNING'] },
    [BRANCH.SURVIVAL]: { title: 'SURVIVAL', color: 0x83c9a1, skills: ['SHIELD', 'VAMPIRISM', 'DOUBLE_XP', 'STORM_PULSE'] },
};

export const CAMPAIGN_SKILL_BALANCE = {
    doubleFireScale: 0.75,
    doubleFireAngle: Math.PI / 9,
    piercingTargets: 2,
    beamKills: 20,
    beamWidth: 20,
    impactFadeMs: 240,
    activeDurationMs: 500,
    healFadeMs: 300,
    vampirismKills: 5,
    vampirismHealFraction: 0.05,
    experienceMultiplier: 2,
    beamLightningHalfWidth: 35,
    lightningInitialRange: 140,
    shieldRechargeMs: 30000,
    stormRadius: 215,
    stormIntervalMs: 10000,
};

export function selectLightningChain(origin, candidates) {
    const remaining = new Set(candidates);
    const chain = [];
    let previous = origin;
    let range = CAMPAIGN_SKILL_BALANCE.lightningInitialRange;
    while (remaining.size) {
        let nearest;
        let nearestDistance = range ** 2;
        for (const target of remaining) {
            const distance = (target.x - previous.x) ** 2 + (target.y - previous.y) ** 2;
            if (distance <= nearestDistance && (!nearest || distance < nearestDistance)) {
                nearest = target;
                nearestDistance = distance;
            }
        }
        if (!nearest) {
            break;
        }
        chain.push(nearest);
        remaining.delete(nearest);
        previous = nearest;
        range /= 2;
    }
    return chain;
}

export function bodyInStorm(x, y, body) {
    const dx = x - Math.max(body.left, Math.min(x, body.right));
    const dy = y - Math.max(body.top, Math.min(y, body.bottom));
    return dx ** 2 + dy ** 2 <= CAMPAIGN_SKILL_BALANCE.stormRadius ** 2;
}
