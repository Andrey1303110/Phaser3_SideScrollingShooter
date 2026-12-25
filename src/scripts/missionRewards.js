import goalTexts from '../assets/texts/mission_goals.json';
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
    const hp = s.hp > 0 && s.hp < 0.01 ? '<1%' : Math.floor(s.hp * 100) + '%';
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
        const text = (goalTexts[lang] ?? goalTexts.eng)[key].replace('{n}', n).replace('{total}', total);
        return { bit: 2 << i, text,
            ...(stats && evaluate([key, n], total, stats)) };
    });
}

export function earnedMask(index, stats, won) {
    if (!won) return 0;
    return goals[index - 1].reduce((mask, goal, i) =>
        evaluate(goal, CAMPAIGN_LEVELS[index - 1].enemies, stats).done ? mask | (2 << i) : mask, 1);
}
