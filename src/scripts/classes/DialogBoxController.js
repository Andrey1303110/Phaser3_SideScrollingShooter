import { TIMING } from '../timing';
import { resourceKey } from '../identifiers';
import { DialogBox } from './DialogBox';
import { DEPTH_LAYERS } from '../constants';
import { delayInMSec, tweenPromise } from '../Utils';
import { onViewportResize, resizeOverlay } from '../viewport';

const MIN_SHOW_DURATION = TIMING.DIALOG_BOX_CONTROLLER.DEFAULT_MIN_SHOW_DURATION_MS;
const READING_MS_PER_CHARACTER = TIMING.DIALOG_BOX_CONTROLLER.DEFAULT_READING_MS_PER_CHARACTER_MS;
const NEXT_LINE_DELAY = TIMING.DIALOG_BOX_CONTROLLER.NEXT_LINE_DELAY_MS;

export class DialogBoxController {
    constructor(scene) {
        this._scene = scene;
        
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
    async flowShow(level) {
        const lines = this._scene.cache.json.get(resourceKey.dialogues(level));
        if (!lines?.length) {
            return;
        }
        
        await this._toggleShowingBg(true);
        for (const [index, dialogData] of lines.entries()) {
            const dialogBox = new DialogBox(this._scene, dialogData);
            const finished = await this._playLine(dialogBox, level, index, dialogData.text);
            const exit = dialogBox.showExit();
            if (finished && index < lines.length - 1) {
                await Promise.all([exit, delayInMSec(this._scene, NEXT_LINE_DELAY)]);
            } else {
                await exit;
            }
        }

        await this._toggleShowingBg(false);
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

    async _playLine(dialogBox, levelIndex, index, text) {
        const entering = dialogBox.showEnter();
        if (index === 0) {
            await entering;
        }

        const soundName = resourceKey.voice(levelIndex, index, this._scene.model.lang);
        const sound = this._scene.sounds[soundName];
        const [finished] = await Promise.all([this._waitForLine(dialogBox, sound, text), entering]);
        return finished;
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
