import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDlcRoster, formAssaultGroup, getDlcEncounter } from '../src/scripts/dlcEnemies.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const ledger = json('docs/dlc-voiceover-generation.json');

for (const [index, enemies] of [[6, 200], [8, 350], [14, 500]]) {
    test('Assault ' + index + ' preserves totals and previously spawned groups', () => {
        const encounter = getDlcEncounter({ index, enemies });
        const roster = createDlcRoster(encounter, () => 0.65);
        const spawned = [];
        for (let wave = 0; spawned.length < enemies; wave++) {
            const size = 4 + wave % 5;
            formAssaultGroup(roster, spawned.length, size, wave);
            assert.deepEqual(roster.slice(0, spawned.length), spawned);
            if (!wave) assert.deepEqual(roster.slice(0, size), Array(size).fill('FPV'));
            spawned.push(...roster.slice(spawned.length, spawned.length + size));
        }
        assert.equal(spawned.length, enemies);
        for (const [type, count] of encounter.counts) {
            assert.equal(spawned.filter(t => t === type).length, count);
        }
    });

    for (const lang of ['eng', 'ukr']) {
        test('Assault ' + index + ' commander recording matches ' + lang + ' script', () => {
            const scene = 'voices-' + index;
            const line = json('src/assets/dialogues/' + lang + '/' + scene + '.json')[2];
            const record = ledger.records.find(r => r.scene === scene && r.lang === lang && r.index === 2);
            assert.equal(line.image, 'commander');
            assert.equal(line.voice, ledger.cast[lang].commander.name);
            assert.equal(record.text, line.text);
            assert.equal(record.status, 'completed');
            assert.equal(record.file, 'src/assets/voices/' + lang + '/' + scene + '/2.mp3');
            const clip = read(record.file);
            // MPEG-1 Layer III, 96 kbps, mono, no ID3 prefix.
            assert.equal(clip[0], 0xff);
            assert.equal(clip[1] & 0xfe, 0xfa);
            assert.equal(clip[2] >> 4, 7);
            assert.equal(clip[3] >> 6, 3);
            assert.ok(Math.abs(clip.length / 12000 - record.duration) < 0.15);
        });
    }
}
