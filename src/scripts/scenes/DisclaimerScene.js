import { RENDER_SCALE, resizeOverlay, onViewportResize, STARTUP_VIEWPORT_READY } from '../viewport';
import { TIMING } from '../timing';
import { desktop } from '../platform';
import { CACHE_KEYS, INPUT_EVENTS, LIFECYCLE_EVENTS, SOUND_KEYS } from '../identifiers';
import { screenData, tweenPromise } from '../Utils';
import { SCENE_NAMES } from '../constants';
import { uiText } from '../ui';
import { CommonScene } from './CommonScene';

const PRESS_LABEL_MAX_SCALE = 1.05;
const TAP_SLOP_PX = 8;

export class DisclaimerScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.DISCLAIMER);
    }

    async create() {
        if (this._assetLoadReport.show({ retry: () => this.scene.restart() })) {
            return;
        }
        this._createBg();
        const resize = () => {
            resizeOverlay(this._blackBG);
            this._layoutText();
        };
        const unsubscribe = onViewportResize(this, resize);
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            unsubscribe();
            this._textLabel?.clearMask(true);
        });
        this._createTextLabel();
        this._createPressLabel();
        this._createInteractivity();
        await tweenPromise(this, {
            targets: this._textLabel, alpha: 1, duration: TIMING.DISCLAIMER_SCENE.CREATE_TEXT_LABEL_DURATION_MS,
        });
        await tweenPromise(this, {
            targets: this._pressLabel, alpha: 0.85, ease: 'Sine.easeInOut',
            duration: TIMING.DISCLAIMER_SCENE.CREATE_PRESS_LABEL_DURATION_MS,
        });
        this._playCTA();
    }

    preload() {
        super.preload();

        this.load.audio(SOUND_KEYS.CLICK, `./assets/sounds/click.mp3`);
    }

    _createBg() {
        super._createBg();
        this._blackBG = this.add.rectangle(screenData.width * 0.5, screenData.height * 0.5, screenData.width, screenData.height, 0x0a1616, 0.88);
    }

    _createTextLabel() {
        const text = this.scene.scene.cache.json.get(CACHE_KEYS.INITIAL_TEXTS)['Disclaimer'];
        this._textLabel = this.add.text(0, 0, text, {
            ...uiText(18, '#f3eddd', 'eng'),
            align: 'center',
        }).setOrigin(0.5).setAlpha(0);
        this._maskShape = this.add.graphics().setVisible(false);
        this._textLabel.setMask(this._maskShape.createGeometryMask());
        this._layoutText();
        this._scrollOffset = 0;
        const inside = pointer => {
            return (pointer.y / RENDER_SCALE) >= this._viewTop && (pointer.y / RENDER_SCALE) < this._viewBottom;
        };
        this.input.on('wheel', (pointer, objects, dx, dy) => {
            if (inside(pointer)) {
                this._scrollText(dy * this.scale.displayScale.y / RENDER_SCALE);
            }
        });
        this.input.on(INPUT_EVENTS.POINTERMOVE, pointer => {
            if (pointer.isDown && pointer.getDistance() > TAP_SLOP_PX) {
                if (inside(pointer)) {
                    this._scrollText((pointer.prevPosition.y / RENDER_SCALE) - (pointer.y / RENDER_SCALE));
                }
            }
        });
    }

    _createPressLabel() {
        const textStyle = {
            ...uiText(32, '#ffcf87', 'eng'),
            align: 'center',
        };
        
        const text = this.scene.scene.cache.json.get(CACHE_KEYS.INITIAL_TEXTS)['DisclaimerPress'];
        this._pressLabel = this.add.text(screenData.width * 0.5, screenData.bottom - screenData.width * 0.03, text, textStyle).setOrigin(0.5, 1).setAlpha(0);
        this._layoutText();
    }

    _playCTA() {
        this.tweens.add({
            targets: this._pressLabel,
            scale: PRESS_LABEL_MAX_SCALE,
            alpha: 1,
            ease: 'Linear',
            duration: TIMING.BOOT_SCENE.LAUNCH_PRESS_LABEL_CTA_DURATION_MS,
            repeat: -1,
            yoyo: true,
        });
    }

    async _onClick() {
        if (!this.input.enabled) {
            return;
        }
        this.input.enabled = false;
        const fullscreen = this._requestFullscreen();
        this.tweens.killTweensOf([this._textLabel, this._pressLabel]);
        this._playClick();

        await Promise.all([fullscreen, this._tweenHideScene()]);
        this.game.events.emit(STARTUP_VIEWPORT_READY);

        const nextScene = this.model.lang === '' ? SCENE_NAMES.SET_LANGUAGE : SCENE_NAMES.PRELOAD;
        this.scene.start(nextScene);
    }

    async _requestFullscreen() {
        if (desktop || this.scale.isFullscreen) {
            return;
        }
        // Request directly inside the native gesture so browser activation is still available.
        const target = document.documentElement;
        try {
            if (target.requestFullscreen && document.fullscreenEnabled !== false) {
                await target.requestFullscreen({ navigationUI: 'hide' });
            } else if (document.webkitFullscreenEnabled !== false) {
                await target.webkitRequestFullscreen?.();
            }
        } catch {
            // Keep entering the game when the browser disallows fullscreen.
        }
    }

    _tweenHideScene() {
        return tweenPromise(this, {
            targets: [this._blackBG, this._textLabel, this._pressLabel],
            alpha: 0,
            ease: 'Sine.easeInOut',
            duration: TIMING.DISCLAIMER_SCENE.TWEEN_HIDE_SCENE_DURATION_MS,
        });
    }

    _createInteractivity() {
        this.input.enabled = true;
        this._blackBG.setInteractive({ useHandCursor: true });
        const canvas = this.game.canvas;
        const previousTouchAction = canvas.style.touchAction;
        canvas.style.touchAction = 'none';
        const listeners = new AbortController();
        const options = { signal: listeners.signal };
        if (desktop) window.addEventListener('keydown', event => {
            if (event.code === 'Enter' && !event.repeat) this._onClick();
        }, options);
        let pressed = null;
        const resetTap = () => { pressed = null; };
        this.game.events.on(Phaser.Core.Events.PAUSE, resetTap);
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => {
            listeners.abort();
            this.game.events.off(Phaser.Core.Events.PAUSE, resetTap);
            canvas.style.touchAction = previousTouchAction;
        });
        const isTap = event => pressed?.pointerId === event.pointerId
            && Math.hypot(event.clientX - pressed.clientX, event.clientY - pressed.clientY) <= TAP_SLOP_PX;
        canvas.addEventListener('pointerdown', event => {
            if (event.isPrimary && event.button === 0) {
                pressed = event;
            }
        }, options);
        canvas.addEventListener('pointermove', event => {
            if (pressed?.pointerId === event.pointerId && !isTap(event)) {
                pressed = null;
            }
        }, options);
        canvas.addEventListener('pointerup', event => {
            if (isTap(event)) {
                this._onClick();
            }
            if (pressed?.pointerId === event.pointerId) {
                pressed = null;
            }
        }, options);
        const cancelTap = event => {
            if (pressed?.pointerId === event.pointerId) {
                pressed = null;
            }
        };
        canvas.addEventListener('pointercancel', cancelTap, options);
        canvas.addEventListener('pointerleave', cancelTap, options);
    }

    _layoutText() {
        if (!this._textLabel) {
            return;
        }
        const center = (screenData.left + screenData.right) / 2;
        this._viewTop = screenData.top + 16;
        this._pressLabel?.setWordWrapWidth((screenData.width - 32) / PRESS_LABEL_MAX_SCALE)
            .setPosition(center, screenData.bottom - 12);
        const pressLabelHeight = this._pressLabel ? this._pressLabel.height * PRESS_LABEL_MAX_SCALE : 24;
        this._viewBottom = screenData.bottom - pressLabelHeight - 28;
        this._textLabel.setFontSize(32).setWordWrapWidth(Math.min(screenData.width - 40, 1240));
        this._maskShape.clear().fillStyle(0xffffff).fillRect(screenData.left,
            this._viewTop, screenData.width, this._viewBottom - this._viewTop);
        this._textLabel.setX(center).setOrigin(0.5, 0);
        this._scrollOffset = 0;
        this._scrollText(0);
    }

    _scrollText(delta) {
        const height = this._viewBottom - this._viewTop;
        const maxScroll = Math.max(0, this._textLabel.height - height);
        this._scrollOffset = Phaser.Math.Clamp((this._scrollOffset || 0) + delta, 0, maxScroll);
        this._textLabel.y = this._viewTop + Math.max(0, (height - this._textLabel.height) / 2) - this._scrollOffset;
    }
}
