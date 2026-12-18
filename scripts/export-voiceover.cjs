const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../src/scripts/dialogueCatalog.json');

const root = path.resolve(__dirname, '..');
// Voice assignments come from the recording scripts, not legacy campaign metadata.
const voices = {
    eng: {
        falcon: 'Charlie',
        breeze: 'Roger',
        president: 'darian',
        chief_commander: 'finley',
        commander: 'edward',
        skobeeva: 'alicia',
        daryna: 'Lucy',
        marta: 'Khadija',
    },
    ukr: {
        falcon: 'Serhii',
        breeze: 'Denys',
        president: 'drapei',
        chief_commander: 'skrypchenko',
        commander: 'Anton',
        skobeeva: 'veronika s',
        daryna: 'Oksana Pomohailo',
        marta: 'Ольга Південь',
    },
};

function speakerHeading(lang, name, voice, lines) {
    const languageHint = lang === 'ukr' && lines.every(line => line.language === 'ru') ? ' — РОСІЙСЬКОЮ' : '';
    return `${name.toLocaleUpperCase(lang === 'ukr' ? 'uk' : 'en')}${languageHint} - ${voice}`;
}

function collect(lang, ids) {
    const grouped = {};
    for (const scene of ids) {
        const lines = JSON.parse(fs.readFileSync(path.join(root, 'src/assets/dialogues', lang, `${scene}.json`), 'utf8'));
        lines.forEach((line, index) => {
            if (!voices[lang][line.image]) throw new Error(`Unknown speaker: ${line.image}`);
            (grouped[line.image] ??= []).push({
                scene,
                index,
                language: line.language ?? (lang === 'eng' ? 'en' : 'uk'),
                text: line.text,
            });
        });
    }
    return Object.fromEntries(Object.keys(voices[lang])
        .filter(speaker => grouped[speaker])
        .map(speaker => [speaker, grouped[speaker]]));
}

function outputs() {
    const result = new Map();
    for (const lang of Object.keys(voices)) {
        const names = require('../src/assets/texts/' + lang + '.json').DialogueSpeakers;
        for (const [prefix, ids] of [
            ['voiceover', [...catalog.campaign, ...catalog.dlc]],
            ['voiceover-dlc', catalog.dlc],
        ]) {
            const grouped = collect(lang, ids);
            const base = `docs/${prefix}-${lang}`;
            result.set(`${base}.json`, JSON.stringify(grouped, null, 2) + '\n');
            result.set(`${base}.txt`, Object.entries(grouped).map(([speaker, lines]) =>
                `${speakerHeading(lang, names[speaker][0], voices[lang][speaker], lines)}\n${'='.repeat(40)}\n\n${lines.map(line => line.text).join('\n\n')}`
            ).join('\n\n') + '\n');
        }
    }
    return result;
}

const check = process.argv.includes('--check');
for (const [file, contents] of outputs()) {
    const absolute = path.join(root, file);
    if (check) {
        if (!fs.existsSync(absolute) || fs.readFileSync(absolute, 'utf8').replace(/\r\n/g, '\n') !== contents) {
            console.error(`Outdated voiceover export: ${file}`);
            process.exitCode = 1;
        }
    } else {
        fs.writeFileSync(absolute, contents);
        console.log(file);
    }
}
