import { CAMPAIGN_LEVELS, ENEMIES } from './constants';

// Each row corresponds to reward bits 2 and 4. Bit 1 is always victory.
const goals = [
    [['hp', 50], ['HELICOPTER', 5]],
    [['intercepts', 3], ['perfect']],
    [['kills', 10], ['survive', 2]],
    [['avoid'], ['intercepts', 8]],
    [['JET', 5], ['hp', 75]],
    [['intercepts', 12], ['all']],
    [['HELICOPTER', 15], ['contact']],
    [['kills', 45], ['limit', 2]],
    [['intercepts', 20], ['allJets']],
    [['STRATEGIC_JET', 10], ['hp', 60]],
    [['JET', 30], ['avoid']],
    [['ground', 5], ['percent', 95]],
    [['intercepts', 35], ['hp', 70]],
    [['STRATEGIC_JET', 50], ['limit', 5]],
    [['kills', 240], ['final', 50]],
];

export const countRewards = mask => [1, 2, 4].filter(bit => mask & bit).length;

export function campaignRoster(index, random = Math.random) {
    const types = Object.keys(ENEMIES).filter(k => !ENEMIES[k].dlcOnly && ENEMIES[k].entryLevel <= index);
    const roster = Array.from({ length: CAMPAIGN_LEVELS[index - 1].enemies },
        () => types[Math.floor(random() * types.length)]);
    for (const [key, amount] of goals[index - 1]) {
        const type = key === 'allJets' ? 'JET' : key;
        if (!types.includes(type)) continue;
        let missing = (amount ?? 1) - roster.filter(k => k === type).length;
        // Sample replacements without changing the total number of aircraft.
        const slots = roster.map((_, i) => i).filter(i => roster[i] !== type);
        while (missing-- > 0) {
            const [slot] = slots.splice(Math.floor(random() * slots.length), 1);
            roster[slot] = type;
        }
    }
    return roster;
}

export function flightStats() {
    return { hp: 1, damage: 0, hits: 0, collisions: 0, kills: 0, intercepts: 0, ground: 0,
        HELICOPTER: 0, JET: 0, STRATEGIC_JET: 0, jets: 0 };
}

export function recordTarget(stats, aircraft, target) {
    if (aircraft) {
        stats.kills++;
        if (Object.hasOwn(stats, target.missionType)) stats[target.missionType]++;
    } else {
        stats.intercepts++;
        if (target.groundFlight) stats.ground++;
    }
}

function evaluate([key, n], total, s) {
    const hp = Math.floor(s.hp * 100) + '%';
    const count = (value, target) => ({ done: value >= target, progress: value + '/' + target, stable: true });
    switch (key) {
        case 'hp': return { done: s.hp >= n / 100, progress: hp };
        case 'perfect': return { done: !s.damage, progress: s.damage ? '×' : '✓' };
        case 'avoid': return { done: !s.collisions, progress: String(s.collisions) };
        case 'limit': return { done: s.hits <= n, progress: String(s.hits), actual: s.hits };
        case 'contact':
        case 'survive': {
            const result = count(key === 'contact' ? s.collisions : s.hits, n ?? 1);
            return { done: !s.damage || result.done, stable: result.done, progress: !s.damage ? '✓' : result.progress };
        }
        case 'all': return count(s.kills, total);
        case 'percent': return count(s.kills, Math.ceil(total * n / 100));
        case 'allJets': return { ...count(s.JET, s.jets), done: s.jets > 0 && s.JET === s.jets };
        case 'final': return { done: s.intercepts >= n && s.hp >= 0.5, progress: s.intercepts + '/' + n + ' · ' + hp };
        default: return count(s[key], n);
    }
}

export function missionGoals(index, lang, stats) {
    const total = CAMPAIGN_LEVELS[index - 1].enemies;
    return goals[index - 1].map(([key, n], i) => {
        const labels = {
            hp: ['Keep ≥' + n + '% health', 'Зберегти ≥' + n + '% здоров’я'],
            HELICOPTER: ['Destroy ' + n + ' helicopters', 'Знищити гелікоптери · ' + n],
            JET: ['Destroy ' + n + ' fighters', 'Знищити винищувачі · ' + n],
            STRATEGIC_JET: ['Destroy ' + n + ' strategic jets', 'Знищити стратегічні літаки · ' + n],
            intercepts: ['Intercept ' + n + ' missiles', 'Перехопити ракети · ' + n],
            perfect: ['Take no damage', 'Не зазнати шкоди'],
            kills: ['Down ' + n + ' of ' + total, 'Збити ' + n + ' з ' + total],
            survive: ['Survive 2 missile hits or take no damage', 'Витримати 2 влучання ракет або не зазнати шкоди'],
            avoid: ['Avoid collisions', 'Уникнути зіткнень'],
            all: ['Down all ' + total + ' aircraft', 'Збити всю авіацію · ' + total],
            contact: ['Survive a collision or take no damage', 'Пережити зіткнення або не зазнати шкоди'],
            limit: ['Take at most ' + n + ' missile hits', 'Влучання ракет · не більше ' + n],
            allJets: ['Down every fighter', 'Збити всі винищувачі'],
            ground: ['Intercept 5 ground-launched missiles', 'Перехопити 5 ракет із землі'],
            percent: ['Down ≥95% of aircraft', 'Збити ≥95% авіації'],
            final: ['Intercept 50 missiles and keep ≥50% health', 'Перехопити 50 ракет і зберегти ≥50% здоров’я'],
        };
        return { bit: 2 << i, text: labels[key][Number(lang === 'ukr')],
            ...(stats && evaluate([key, n], total, stats)) };
    });
}

export function earnedMask(index, stats, won) {
    if (!won) return 0;
    return goals[index - 1].reduce((mask, goal, i) =>
        evaluate(goal, CAMPAIGN_LEVELS[index - 1].enemies, stats).done ? mask | (2 << i) : mask, 1);
}
