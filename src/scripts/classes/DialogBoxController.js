import { TIMING } from '../timing';
import { resourceKey } from '../identifiers';
import { DialogBox } from './DialogBox';
import { DEPTH_LAYERS } from '../constants';
import { delayInMSec, getSceneTexts, tweenPromise } from '../Utils';
import { onViewportResize, resizeOverlay } from '../viewport';

const MIN_SHOW_DURATION = TIMING.DIALOG_BOX_CONTROLLER.DEFAULT_MIN_SHOW_DURATION_MS;
const READING_MS_PER_CHARACTER = TIMING.DIALOG_BOX_CONTROLLER.DEFAULT_READING_MS_PER_CHARACTER_MS;
const NEXT_LINE_DELAY = TIMING.DIALOG_BOX_CONTROLLER.NEXT_LINE_DELAY_MS;
const MARTA_GAIN = { ukr: 4, eng: 8 };
const MARTA_BOOST = 2;
const MARTA_LIMITER_KNEE = 0.65;
const MARTA_PEAK_LIMIT = 0.92;
const preparedMartaVoices = new WeakSet();

function prepareMartaVoice(buffer, language) {
    if (!buffer?.getChannelData || preparedMartaVoices.has(buffer)) {
        return;
    }

    const channels = Array.from({ length: buffer.numberOfChannels }, (_, channel) => buffer.getChannelData(channel));
    let peak = 0;
    for (const samples of channels) {
        for (const sample of samples) {
            peak = Math.max(peak, Math.abs(sample));
        }
    }

    const gain = Math.min(MARTA_GAIN[language] ?? 1, MARTA_PEAK_LIMIT / peak) * MARTA_BOOST;
    const headroom = MARTA_PEAK_LIMIT - MARTA_LIMITER_KNEE;
    // Leave quiet samples at full gain and smoothly compress peaks towards the ceiling.
    for (const samples of channels) {
        for (let index = 0; index < samples.length; index++) {
            const sample = samples[index] * gain;
            const excess = Math.abs(sample) - MARTA_LIMITER_KNEE;
            samples[index] = excess > 0
                ? Math.sign(sample) * (MARTA_LIMITER_KNEE + headroom * excess / (headroom + excess))
                : sample;
        }
    }
    preparedMartaVoices.add(buffer);
}

export class DialogBoxController {
    constructor(scene) {
        this._scene = scene;
        this._speakers = getSceneTexts(scene, 'DialogueSpeakers');
        
        this._darkBg = scene.add.rectangle(0, 0, 1, 1, 0x000000, 0.6).setAlpha(0);
        const layout = () => resizeOverlay(this._darkBg);
        layout();
        this._darkBg.once(Phaser.GameObjects.Events.DESTROY, onViewportResize(scene, layout));
    }

    get showing() {
        return this._darkBg.depth === DEPTH_LAYERS.COVER_SCREEN;
    }

    /**
     * @param {number|string} level Dialogue identifier from dialogueCatalog.json.
     */
    async flowShow(level, pilots) {
        const script = this._scene.cache.json.get(resourceKey.dialogues(level));
        if (!script?.length) {
            return false;
        }
        // Keep the original audio indices when inserting optional pilot exchanges.
        const lines = [];
        for (const [index, line] of script.entries()) {
            if (line.f16After !== undefined) continue;
            if (line.withoutF16 && this._scene.model.hasF16Support) continue;
            lines.push([level, index, line]);
            // Daybreak supplies the pilots even without the campaign upgrade.
            if (pilots?.after === index) {
                const exchange = this._scene.cache.json.get(resourceKey.dialogues(pilots.scene));
                for (const [voiceIndex, pilot] of exchange.entries()) {
                    if (pilot.f16After !== undefined) lines.push([pilots.scene, voiceIndex, pilot]);
                }
            }
            if (this._scene.model.hasF16Support) {
                for (const [voiceIndex, pilot] of script.entries()) {
                    if (pilot.f16After === index) lines.push([level, voiceIndex, pilot]);
                }
            }
        }
        
        await this._toggleShowingBg(true);
        try {
            for (const [position, [sceneId, index, dialogData]] of lines.entries()) {
                const dialogBox = new DialogBox(this._scene, dialogData, this._speakers[dialogData.image]);
                try {
                    const finished = await this._playLine(dialogBox, sceneId, index, dialogData);
                    const exit = dialogBox.showExit();
                    if (finished && position < lines.length - 1) {
                        await Promise.all([exit, delayInMSec(this._scene, NEXT_LINE_DELAY)]);
                    } else {
                        await exit;
                    }
                } finally {
                    if (dialogBox.scene) {
                        dialogBox.destroy();
                    }
                }
            }
        } finally {
            await this._toggleShowingBg(false);
        }
        return true;
    }

    async _toggleShowingBg(value) {
        const alpha = value ? 1 : 0;

        if (value) {
            this._darkBg.setDepth(DEPTH_LAYERS.COVER_SCREEN);
            this._darkBg.setInteractive();
        }

        await tweenPromise(this._scene, {
            targets: this._darkBg,
            alpha,
            ease: 'Power1',
            duration: TIMING.DIALOG_BOX_CONTROLLER.TOGGLE_SHOWING_BG_DURATION_MS,
        });

        if (!value) { 
            this._darkBg.setDepth(DEPTH_LAYERS.NONE);
            this._darkBg.removeInteractive();
        }
    }

    async _playLine(dialogBox, levelIndex, index, { image, text }) {
        await dialogBox.showEnter();
        const language = this._scene.model.lang;
        const soundName = resourceKey.voice(levelIndex, index, language);
        const sound = this._scene.sounds[soundName];
        if (image === 'marta' && this._scene.model.soundEnabled) {
            prepareMartaVoice(sound?.audioBuffer, language);
        }
        return this._waitForLine(dialogBox, sound, text);
    }

    async _waitForLine(dialogBox, sound, text) {
        const completeEvent = Phaser.Sound.Events.COMPLETE;
        let finish;
        const completed = new Promise(resolve => {
            finish = () => resolve(true);
        });
        const audible = sound && this._scene.model.soundEnabled;
        if (audible) {
            sound.once(completeEvent, finish);
        }
        const playing = audible && sound.play();
        const timeout = playing && sound.duration > 0
            ? sound.duration * TIMING.DIALOG_BOX_CONTROLLER.VOICE_SECONDS_TO_MS + 1000
            : Math.max(text.length * READING_MS_PER_CHARACTER, MIN_SHOW_DURATION);
        const timer = this._scene.time.delayedCall(timeout, finish);
        const finished = await Promise.race([completed, dialogBox.skipped.then(() => false)]);
        timer.remove();
        if (audible) {
            sound.off(completeEvent, finish);
        }
        if (playing) {
            sound.stop();
        }
        return finished;
    }
}
