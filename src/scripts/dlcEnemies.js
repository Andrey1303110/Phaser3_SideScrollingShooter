// DLC-only encounter composition and steering math; no Phaser dependency.
export const DLC_ENEMY_PHASES = [
    { first: 1, weights: [65, 35, 0, 0, 0, 0] },
    { first: 3, weights: [55, 45, 0, 0, 0, 0] },
    { first: 6, weights: [40, 35, 25, 0, 0, 0], debut: 'MI28' },
    { first: 9, weights: [30, 26, 24, 20, 0, 0], debut: 'SU47' },
    { first: 10, weights: [27, 24, 21, 18, 10, 0], debut: 'MIG31' },
    { first: 12, weights: [24, 20, 18, 14, 10, 14], debut: 'SU57' },
    { first: 15, weights: [22, 18, 17, 15, 12, 16] },
];
export const DLC_TYPES = ['FPV', 'KA52', 'MI28', 'SU47', 'MIG31', 'SU57'];
export const FPV_BALANCE = {
    speed: 155, approachMs: 1000, windupMs: 600, dashSpeed: 412, dashAcceleration: 760,
    dashTurnRate: Math.PI / 4, dashTurnLimit: Math.PI / 12, damage: 25, reward: 150,
};
export const HOMING_BALANCE = { speed: 220, turnRate: Math.PI / 4, guidanceMs: 2800, lifetimeMs: 6600 };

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

function getDlcPhase(mission) {
    return DLC_ENEMY_PHASES.filter(phase => phase.first <= mission).at(-1);
}

export function getDlcEnemyCounts(mission, total) {
    const phase = getDlcPhase(mission);
    const counts = allocateCounts(total, phase.weights);
    return new Map(DLC_TYPES.map((type, i) => [type, counts[i]]));
}

export function createDlcRoster(mission, total, random = Math.random) {
    const phase = getDlcPhase(mission);
    const pool = getDlcEnemyCounts(mission, total);
    const debut = phase.first === mission ? phase.debut : null;
    const debutCount = pool.get(debut) ?? 0;
    const debutIndex = debutCount > 0 ? Math.min(3, total - debutCount) : -1;
    const result = [];
    for (let i = 0; i < total; i++) {
        const choices = [...pool].filter(([type, count]) => count > 0 && (i > debutIndex || type !== debut));
        let pick = random() * choices.reduce((n, [, count]) => n + count, 0);
        const type = i === debutIndex ? debut : choices.find(([, count]) => (pick -= count) < 0)?.[0] ?? choices.at(-1)[0];
        pool.set(type, pool.get(type) - 1);
        result.push(type);
    }
    return result;
}

export function steerAngle(current, target, maximum) {
    const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
    return current + Math.max(-maximum, Math.min(maximum, difference));
}
