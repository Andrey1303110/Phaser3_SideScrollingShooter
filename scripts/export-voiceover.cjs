const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../src/scripts/dialogueCatalog.json');

const root = path.resolve(__dirname, '..');
// Voice assignments come from the recording scripts, not legacy campaign metadata.
const headings = {
    eng: {
        president: 'PRESIDENT - darian',
        chief_commander: 'COMMANDER-IN-CHIEF - finley',
        commander: 'BONDARENKO - edward',
        skobeeva: 'SKOBEEVA - alicia',
        daryna: 'DARYNA - Lucy',
        marta: 'MARTA - Khadija',
    },
    ukr: {
        president: 'ПРЕЗИДЕНТ - drapei',
        chief_commander: 'ГОЛОВНОКОМАНДУВАЧ - skrypchenko',
        commander: 'БОНДАРЕНКО - Anton',
        skobeeva: 'СКОБЕЕВА — РОСІЙСЬКОЮ - veronika s',
        daryna: 'ДАРИНА - Oksana Pomohailo',
        marta: 'МАРТА - Ольга Південь',
    },
};

function collect(lang, ids) {
    const grouped = {};
    for (const scene of ids) {
        const lines = JSON.parse(fs.readFileSync(path.join(root, 'src/assets/dialogues', lang, `${scene}.json`), 'utf8'));
        lines.forEach((line, index) => {
            if (!headings[lang][line.image]) throw new Error(`Unknown speaker: ${line.image}`);
            (grouped[line.image] ??= []).push({
                scene,
                index,
                language: line.language ?? (lang === 'eng' ? 'en' : 'uk'),
                text: line.text,
            });
        });
    }
    return Object.fromEntries(Object.keys(headings[lang])
        .filter(speaker => grouped[speaker])
        .map(speaker => [speaker, grouped[speaker]]));
}

function outputs() {
    const result = new Map();
    for (const lang of Object.keys(headings)) {
        for (const [prefix, ids] of [
            ['voiceover', [...catalog.campaign, ...catalog.dlc]],
            ['voiceover-dlc', catalog.dlc],
        ]) {
            const grouped = collect(lang, ids);
            const base = `docs/${prefix}-${lang}`;
            result.set(`${base}.json`, JSON.stringify(grouped, null, 2) + '\n');
            result.set(`${base}.txt`, Object.entries(grouped).map(([speaker, lines]) =>
                `${headings[lang][speaker]}\n${'='.repeat(40)}\n\n${lines.map(line => line.text).join('\n\n')}`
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
