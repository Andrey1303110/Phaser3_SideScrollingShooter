import { DEPTH_LAYERS, JOYSTICK_GAP, JOYSTICK_RADIUS } from '../../constants';
import { INPUT_EVENTS, PLUGIN_KEYS, TEXTURE_KEYS } from '../../identifiers';
import { screenData } from '../../Utils';
import { createJoystickArt, TouchMovement } from './TouchMovement';

export class BattleControls {
    constructor(scene, { canFire, onFire, fireEnabled = true }) {
        this.scene = scene;
        this.canFire = () => fireEnabled && canFire();
        this.keyboard = scene.input.keyboard.createCursorKeys();
        this.firePointer = null;
        const edge = JOYSTICK_RADIUS + JOYSTICK_GAP;
        const y = screenData.bottom - edge;
        const mode = scene.model.movementControl;
        if (mode === 'fixed') {
            this._createJoystick(screenData.left + edge, y);
        }
        else {
            this.touchMovement = new TouchMovement(scene, mode, canFire);
            this.touchMovement.layout(screenData.left + edge, y);
        }
        if (fireEnabled && !scene.model.autoFireEnabled) {
            this._createFireButton(screenData.right - edge, y, canFire, onFire);
        }
    }

    get firing() {
        return this.canFire() && (this.scene.model.autoFireEnabled || this.keyboard.space.isDown || this.firePointer !== null);
    }

    layout() {
        const edge = JOYSTICK_RADIUS + JOYSTICK_GAP;
        const y = screenData.bottom - edge;
        this.joystick?.setPosition(screenData.left + edge, y);
        this.touchMovement?.layout(screenData.left + edge, y);
        const x = screenData.right - edge;
        this.ring?.setPosition(x, y);
        this.icon?.setPosition(x, y);
        this.fireTarget?.setPosition(x, y);
        this.releaseFire();
    }

    movement() {
        const touch = this.touchMovement?.movement();
        if (touch) {
            return touch;
        }
        const directions = this.touchKeys;
        const usingJoystick = directions && (directions.left.isDown || directions.right.isDown
            || directions.up.isDown || directions.down.isDown);
        const keys = usingJoystick ? directions : this.keyboard;
        const force = usingJoystick ? Math.min(1, this.joystick.force / this.joystick.radius) : 1;
        return {
            x: Number(keys.right.isDown) - Number(keys.left.isDown),
            y: Number(keys.down.isDown) - Number(keys.up.isDown),
            force,
        };
    }

    _createJoystick(x, y) {
        const scene = this.scene;
        const { base, thumb } = createJoystickArt(scene);
        this.joystick = scene.plugins.get(PLUGIN_KEYS.REXVIRTUALJOYSTICKPLUGIN).add(scene, {
            x, y, radius: JOYSTICK_RADIUS, base, thumb, dir: '8dir', fixed: false,
        });
        this.touchKeys = this.joystick.createCursorKeys();
    }

    _createFireButton(x, y, canFire, onFire) {
        const scene = this.scene;
        const diameter = JOYSTICK_RADIUS * 2;
        const hit = new Phaser.Geom.Circle(JOYSTICK_RADIUS, JOYSTICK_RADIUS, JOYSTICK_RADIUS);
        this.ring = scene.add.circle(x, y, JOYSTICK_RADIUS, 0x231b1a, 0.46)
            .setStrokeStyle(3, 0xe6aa6b, 0.84).setDepth(DEPTH_LAYERS.UI);
        this.icon = scene.add.image(x, y, TEXTURE_KEYS.FIRE_BUTTON).setDepth(DEPTH_LAYERS.UI);
        this.iconScale = JOYSTICK_RADIUS * 1.32 / Math.max(this.icon.width, this.icon.height);
        this.releaseFire();

        // The touch target stays active at zero opacity.
        this.fireTarget = scene.add.zone(x, y, diameter, diameter)
            .setInteractive(hit, Phaser.Geom.Circle.Contains).setDepth(DEPTH_LAYERS.UI);
        this.fireTarget.on(INPUT_EVENTS.POINTERDOWN, pointer => {
            if (this.firePointer !== null || !canFire()) {
                return;
            }
            this.firePointer = pointer.id;
            this._drawFireButton(true);
            onFire();
        });
        const release = pointer => {
            if (pointer.id === this.firePointer) {
                this.releaseFire();
            }
        };
        this.fireTarget.on(INPUT_EVENTS.POINTERUP, release).on(INPUT_EVENTS.POINTEROUT, release);
    }

    releaseFire() {
        this.firePointer = null;
        if (this.icon) {
            this._drawFireButton(false);
        }
    }

    resetInput() {
        this.releaseFire();
        this.touchMovement?.release();
        const pointer = this.joystick?.pointer;
        if (pointer) {
            this.scene.input.emit(INPUT_EVENTS.POINTERUP, pointer, []);
        }
        Object.values(this.keyboard).forEach(key => key.reset());
    }

    _drawFireButton(pressed) {
        const opacity = this.scene.model.fireButtonOpacity;
        this.icon.setAlpha(opacity).setScale(this.iconScale * (pressed ? 0.9 : 1));
        this.ring.setFillStyle(pressed ? 0x72502d : 0x231b1a, pressed ? 0.72 : 0.46).setAlpha(opacity);
    }
}
