import { safeInsets } from '../../viewport';
import { DEPTH_LAYERS, JOYSTICK_GAP, JOYSTICK_RADIUS } from '../../constants';
import { INPUT_EVENTS, PLUGIN_KEYS, TEXTURE_KEYS } from '../../identifiers';
import { screenData } from '../../Utils';
import { createJoystickArt, JOYSTICK_DEAD_ZONE, TouchMovement } from './TouchMovement';
import { desktop, androidTV } from '../../platform';

export class BattleControls {
    constructor(scene, { canFire, onFire, fireEnabled = true }) {
        this.scene = scene;
        this.canFire = () => fireEnabled && canFire();
        this.keyboard = scene.input.keyboard.createCursorKeys();
        this.firePointer = null;
        if (androidTV) {
            this.tvShoot = () => { if (this.canFire()) onFire(); };
            return;
        }
        if (desktop) {
            this.wasd = scene.input.keyboard.addKeys('W,A,S,D');
            if (fireEnabled && !scene.model.autoFireEnabled) {
                const shoot = (pointer, targets) => {
                    if (!pointer.leftButtonDown() || targets.length || !this.canFire()) return;
                    this.firePointer = pointer.id;
                    onFire();
                };
                const release = () => this.releaseFire();
                scene.input.on('pointerdown', shoot);
                scene.input.on('pointerup', release);
                scene.input.on('pointerupoutside', release);
                scene.input.on('gameout', release);
                scene.events.once('shutdown', () => {
                    scene.input.off('pointerdown', shoot);
                    scene.input.off('pointerup', release);
                    scene.input.off('pointerupoutside', release);
                    scene.input.off('gameout', release);
                });
            }
            return;
        }
        const { x, y, fireX } = this._positions();
        const mode = scene.model.movementControl;
        if (mode === 'fixed') {
            this._createJoystick(x, y);
        }
        else {
            this.touchMovement = new TouchMovement(scene, mode, canFire);
            this.touchMovement.layout(x, y);
        }
        if (fireEnabled && !scene.model.autoFireEnabled) {
            this._createFireButton(fireX, y, canFire, onFire);
        }
    }

    get firing() {
        return this.canFire() && (this.scene.model.autoFireEnabled || this.tv?.fire || this.keyboard.space.isDown || this.firePointer !== null);
    }

    _positions() {
        const edge = JOYSTICK_RADIUS + JOYSTICK_GAP;
        const inset = safeInsets(this.scene);
        const x = screenData.left + edge + inset.left;
        const y = screenData.bottom - edge - inset.bottom;
        this.moveCenter = { x, y };
        return { x, y, fireX: screenData.right - edge - inset.right };
    }

    layout() {
        const { x, y, fireX } = this._positions();
        this.joystick?.setPosition(x, y);
        this.touchMovement?.layout(x, y);
        this.ring?.setPosition(fireX, y);
        this.icon?.setPosition(fireX, y);
        this.fireTarget?.setPosition(fireX, y);
        this.releaseFire();
    }

    movement() {
        if (this.tv) return this.tv;
        if (this.wasd) {
            const { W, A, S, D } = this.wasd;
            const { left, right, up, down } = this.keyboard;
            return {
                x: Number(right.isDown || D.isDown) - Number(left.isDown || A.isDown),
                y: Number(down.isDown || S.isDown) - Number(up.isDown || W.isDown),
                force: 1,
            };
        }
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
            x, y, radius: JOYSTICK_RADIUS, forceMin: JOYSTICK_DEAD_ZONE, base, thumb, dir: '8dir', fixed: false,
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
        scene.input.on('pointerup', release);
        scene.input.on('pointerupoutside', release);
        scene.input.on('gameout', this.releaseFire, this);
        scene.events.once('shutdown', () => {
            scene.input.off('pointerup', release);
            scene.input.off('pointerupoutside', release);
            scene.input.off('gameout', this.releaseFire, this);
        });
    }

    releaseFire() {
        this.firePointer = null;
        if (this.icon) {
            this._drawFireButton(false);
        }
    }

    resetInput() {
        this.tv = null;
        this.releaseFire();
        this.touchMovement?.release();
        const pointer = this.joystick?.pointer;
        if (pointer) {
            this.scene.input.emit(INPUT_EVENTS.POINTERUP, pointer, []);
        }
        Object.values(this.keyboard).forEach(key => key.reset());
        if (this.wasd) Object.values(this.wasd).forEach(key => key.reset());
    }

    _drawFireButton(pressed) {
        const opacity = this.scene.model.fireButtonOpacity;
        this.icon.setAlpha(opacity).setScale(this.iconScale * (pressed ? 0.9 : 1));
        this.ring.setFillStyle(pressed ? 0x72502d : 0x231b1a, pressed ? 0.72 : 0.46).setAlpha(opacity);
    }
}
