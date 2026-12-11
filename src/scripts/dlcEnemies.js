// DLC-only encounter composition and steering math; no Phaser dependency.
export const DLC_ENEMY_PHASES = [
    { first: 1, weights: [85, 15, 0, 0, 0, 0], debut: 'FPV' },
    { first: 3, weights: [75, 15, 10, 0, 0, 0], debut: 'KA52' },
    { first: 6, weights: [65, 15, 10, 10, 0, 0], debut: 'MI28' },
    { first: 9, weights: [55, 15, 10, 10, 10, 0], debut: 'SU47' },
    { first: 12, weights: [45, 15, 10, 10, 10, 10], debut: 'SU57' },
    { first: 15, weights: [40, 15, 12, 12, 11, 10] },
];
export const DLC_TYPES = ['FPV', 'KA52', 'MI28', 'SU47', 'SU57'];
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

export function getDlcEnemyCounts(mission, total, oldTypes) {
    const phase = getDlcPhase(mission);
    const counts = allocateCounts(total, phase.weights);
    const pool = new Map();
    allocateCounts(counts[0], oldTypes.map(() => 1)).forEach((n, i) => pool.set(oldTypes[i], n));
    DLC_TYPES.forEach((type, i) => pool.set(type, counts[i + 1]));
    return pool;
}

export function createDlcRoster(mission, total, oldTypes, random = Math.random) {
    const phase = getDlcPhase(mission);
    const pool = getDlcEnemyCounts(mission, total, oldTypes);
    const debut = phase.first === mission ? phase.debut : null;
    const result = [];
    let newStreak = 0;
    for (let i = 0; i < total; i++) {
        let choices = [...pool].filter(([type, count]) => count > 0
            && !(debut && i < 3 && type === debut)
            && !(debut && i === 2 && DLC_TYPES.includes(type))
            && !(newStreak >= 2 && DLC_TYPES.includes(type)));
        if (debut && i === 3) {
            choices = [[debut, pool.get(debut)]];
        }
        if (!choices.length) {
            throw new Error('DLC roster cannot satisfy encounter spacing');
        }
        let pick = random() * choices.reduce((n, [, count]) => n + count, 0);
        const type = choices.find(([, count]) => (pick -= count) < 0)?.[0] ?? choices.at(-1)[0];
        // Reserve enough old enemies to separate the remaining new enemies.
        const oldLeft = [...pool].filter(([t]) => !DLC_TYPES.includes(t)).reduce((n, [, c]) => n + c, 0);
        const newLeft = [...pool].filter(([t]) => DLC_TYPES.includes(t)).reduce((n, [, c]) => n + c, 0);
        const mustUseNew = !(debut && i === 3) && !DLC_TYPES.includes(type) && newLeft > 2 * oldLeft;
        const selected = mustUseNew ? choices.find(([t]) => DLC_TYPES.includes(t))?.[0] ?? type : type;
        pool.set(selected, pool.get(selected) - 1);
        result.push(selected);
        newStreak = DLC_TYPES.includes(selected) ? newStreak + 1 : 0;
    }
    return result;
}

export function steerAngle(current, target, maximum) {
    const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
    return current + Math.max(-maximum, Math.min(maximum, difference));
}
