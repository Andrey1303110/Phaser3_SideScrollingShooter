# Voiceover scripts

Run `npm run voiceover:export` after editing dialogue JSON files. Run
`npm run voiceover:check` to check that all exports match the game.

- `voiceover-eng.txt` and `voiceover-ukr.txt`: the complete campaign and DLC,
  grouped by character (173 lines per language).
- `voiceover-dlc-eng.txt` and `voiceover-dlc-ukr.txt`: only the new DLC recordings
  (73 lines per language). Use these to avoid re-recording the main campaign.
- Matching JSON files map each phrase to its `scene`, zero-based `index`,
  spoken `language`, and `text`. Repeated phrases retain their separate indices.

Copy the paragraphs under a character's heading into ElevenLabs; do not copy
the heading or separator. Voice names in headings preserve the original TXT
assignments. Daryna uses Lucy (English) and Oksana Pomohailo (Ukrainian); Marta
uses Khadija (English) and Ольга Південь (Ukrainian). The Russian-language
Skobtsova lines in the Ukrainian campaign and DLC use Russian. Her Daybreak
television inserts appear in episodes 2, 8 and 14.

## Connecting DLC recordings

The shared catalog is `src/scripts/dialogueCatalog.json`. DLC dialogues use
`epilogue`, `voices-1` through `voices-15`, and `daybreak-finale` as their scene
identifiers. Dialogue files live in `src/assets/dialogues/{eng|ukr}/{scene}.json`.

1. Save each recording as `src/assets/voices/{eng|ukr}/{scene}/{index}.mp3`.
   For example, the first English DLC introduction line belongs at
   `src/assets/voices/eng/epilogue/0.mp3`.
2. Remove `"audio": false` from that line only after its audio file is present.
3. Rebuild the game. The shared loader and dialogue player use the same
   `level{scene}_text{index}_{lang}` sound keys as the main campaign.

Lines with `audio: false` play as text with reading time and the existing skip control.
The export command reads the dialogue metadata and generates the text scripts.

## Generation progress

Version 2.6.0 replaces the final briefing line in episodes 3, 7 and 12 in both languages. Each new recording has its own flowId in the ledger.

All 146 DLC recordings (73 English and 73 Ukrainian-version) are enabled in the game.
The ledger tracks the updated briefings for the air-defense crossings and the new television inserts.

When episode 12 moved to Kaliningrad, lines 0 and 1 in both languages were
trimmed to remove the old city references. The generation ledger retains the
original takes and the dialogue exports reflect the edited clips.

Update 2.1.2 edits line 7 of the opening briefing in both languages to
introduce dragon defense.

`dlc-voiceover-generation.json` records exact voice IDs, model, scene/line mapping,
generation and session IDs, completion status, and service errors. `requestedCredits`
is the quoted cost of a submitted request, not proof of a charge. `credits` on
completed records is the provider's reported generation price, not an account
billing statement. Resume only failed records after credits become available;
do not regenerate completed recordings.
