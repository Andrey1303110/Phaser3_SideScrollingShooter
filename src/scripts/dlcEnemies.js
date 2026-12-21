// DLC-only encounter composition and steering math; no Phaser dependency.
const DLC_ENEMY_PHASES = [
    { first: 1, weights: { FPV: 40, MI28: 25, KA52: 35 } },
    { first: 8, weights: { FPV: 24, MI28: 19, KA52: 21, SU47: 17, SU57: 19 } },
];
const DLC_ESCORT_ROSTERS = {
    4: { weights: { FPV: 55, KA52: 45 } },
    10: { weights: { FPV: 27, KA52: 24, MI28: 21, SU47: 18, MIG31: 10 } },
    13: { weights: { FPV: 24, KA52: 20, MI28: 18, SU47: 14, MIG31: 10, SU57: 14 } },
};
export const FPV_BALANCE = {
    speed: 155, approachMs: 1000, windupMs: 600, dashSpeed: 412, dashAcceleration: 760,
    dashTurnRate: Math.PI / 4, dashTurnLimit: Math.PI / 12, damage: 25, reward: 150,
};
export const HOMING_BALANCE = { speed: 238, turnRate: Math.PI / 3.75, guidanceMs: 3050, lifetimeMs: 6600 };

export function dlcAttackTimingScale(mission) {
    return mission >= 11 ? 0.9 : mission >= 6 ? 0.925 : 0.95;
}

export function allocateCounts(total, weights) {
    const sum = weights.reduce((a, b) => a + b, 0);
    const exact = weights.map(w => total * w / sum);
    const counts = exact.map(Math.floor);
    const order = exact.map((v, i) => ({ i, fraction: v - counts[i] }))
        .sort((a, b) => b.fraction - a.fraction || a.i - b.i);
    const remaining = total - counts.reduce((a, b) => a + b, 0);
    for (let i = 0; i < remaining; i++) {
        counts[order[i].i]++;
    }
    return counts;
}

export function getDlcEncounter({ index, enemies, escort, airDefenseRun }) {
    if (airDefenseRun) {
        return { counts: new Map(), escortAttacks: [] };
    }
    const escortPhase = escort ? DLC_ESCORT_ROSTERS[index] : undefined;
    const phase = escortPhase ?? DLC_ENEMY_PHASES.filter(entry => entry.first <= index).at(-1);
    const types = Object.keys(phase.weights);
    const counts = allocateCounts(enemies, Object.values(phase.weights));
    return {
        counts: new Map(types.map((type, i) => [type, counts[i]]).filter(([, count]) => count > 0)),
        escortAttacks: escort?.attackers ?? [],
    };
}

export function createDlcRoster({ counts }, random = Math.random) {
    const pool = new Map(counts);
    const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
    const result = [];
    for (let i = 0; i < total; i++) {
        const choices = [...pool].filter(([, count]) => count > 0);
        let pick = random() * (total - i);
        const type = choices.find(([, count]) => (pick -= count) < 0)?.[0] ?? choices.at(-1)[0];
        pool.set(type, pool.get(type) - 1);
        result.push(type);
    }
    return result;
}

// Move matching aircraft into this group without changing the mission totals.
export function formAssaultGroup(roster, start, size, wave) {
    const types = [['FPV'], null, ['MI28', 'KA52'], null, ['SU47', 'SU57']][wave % 5];
    if (!types) return;
    let next = start;
    for (let i = start; i < roster.length && next < start + size; i++) {
        if (!types.includes(roster[i])) continue;
        [roster[next], roster[i]] = [roster[i], roster[next]];
        next++;
    }
}

export function steerAngle(current, target, maximum) {
    const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
    return current + Math.max(-maximum, Math.min(maximum, difference));
}
