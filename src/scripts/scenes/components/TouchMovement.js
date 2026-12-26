import { DEPTH_LAYERS, JOYSTICK_RADIUS } from '../../constants';
import { RENDER_SCALE, screenData } from '../../viewport';

export const JOYSTICK_DEAD_ZONE = 1; // Logical pixels, independent of render scale.
const ARROW_RADIUS = 26;
const ARROW_SPACING = 55;
const ARROWS = [
    { x: 0, y: -1, angle: 0 },
    { x: 1, y: 0, angle: 90 },
    { x: 0, y: 1, angle: 180 },
    { x: -1, y: 0, angle: 270 },
];

export function createJoystickArt(scene) {
    const opacity = scene.model.joystickOpacity;
    const base = scene.add.circle(0, 0, JOYSTICK_RADIUS, 0x142b31, 0.35)
        .setStrokeStyle(3, 0x8bb9ad, 0.78).setAlpha(opacity).setDepth(DEPTH_LAYERS.UI);
    const thumb = scene.add.circle(0, 0, JOYSTICK_RADIUS * 0.5, 0xb1cec0, 0.42)
        .setStrokeStyle(2, 0xd0e6ce, 0.78).setAlpha(opacity).setDepth(DEPTH_LAYERS.UI);
    return { base, thumb };
}

export class TouchMovement {
    constructor(scene, mode, canMove) {
        this.pointer = null;
        if (mode === 'floating') {
            const { base, thumb } = createJoystickArt(scene);
            this.base = base.setVisible(false);
            this.thumb = thumb.setVisible(false);
        }
        else {
            this.arrows = ARROWS.map(direction => {
                const button = scene.add.circle(0, 0, ARROW_RADIUS, 0x142b31, 0.55)
                    .setStrokeStyle(2, 0x8bb9ad, 0.78);
                const icon = scene.add.triangle(0, 0, 0, 17, 10, 0, 20, 17, 0xd0e6ce)
                    .setAngle(direction.angle);
                const root = scene.add.container(0, 0, [button, icon])
                    .setAlpha(scene.model.joystickOpacity).setDepth(DEPTH_LAYERS.UI);
                return { ...direction, root, button };
            });
        }

        const { input, events } = scene;
        const press = (pointer, hitObjects) => {
            if (this.pointer || hitObjects.length || !canMove()) {
                return;
            }
            const x = pointer.x / RENDER_SCALE;
            const y = pointer.y / RENDER_SCALE;
            if (this.arrows) {
                const distance = Math.hypot(x - this.center.x, y - this.center.y);
                if (distance > ARROW_SPACING + ARROW_RADIUS + 12) return;
            } else if (x >= screenData.width / 2) {
                return;
            }
            this.pointer = pointer;
            this.base?.setPosition(x, y).setVisible(true);
            this.thumb?.setPosition(x, y).setVisible(true);
        };
        const release = pointer => {
            if (this.pointer === pointer) {
                this.release();
            }
        };
        input.on('pointerdown', press);
        input.on('pointerup', release);
        input.on('pointerupoutside', release);
        scene.game.events.on(Phaser.Core.Events.BLUR, this.release, this);
        events.on(Phaser.Scenes.Events.PAUSE, this.release, this);
        events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            input.off('pointerdown', press);
            input.off('pointerup', release);
            input.off('pointerupoutside', release);
            scene.game.events.off(Phaser.Core.Events.BLUR, this.release, this);
            events.off(Phaser.Scenes.Events.PAUSE, this.release, this);
        });
    }

    layout(x, y) {
        this.release();
        this.center = { x, y };
        for (const arrow of this.arrows ?? []) {
            arrow.root.setPosition(x + arrow.x * ARROW_SPACING, y + arrow.y * ARROW_SPACING);
        }
    }

    movement() {
        if (!this.pointer?.isDown) {
            if (this.pointer) {
                this.release();
            }
            return null;
        }
        if (this.arrows) {
            const dx = this.pointer.x / RENDER_SCALE - this.center.x;
            const dy = this.pointer.y / RENDER_SCALE - this.center.y;
            if (Math.hypot(dx, dy) < 17) {
                this._highlightDirection(0, 0);
                return null;
            }
            const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4;
            const x = Math.round(Math.cos(angle));
            const y = Math.round(Math.sin(angle));
            this._highlightDirection(x, y);
            return { x, y, force: 1 };
        }
        const dx = (this.pointer.x / RENDER_SCALE) - this.base.x;
        const dy = (this.pointer.y / RENDER_SCALE) - this.base.y;
        const distance = Math.hypot(dx, dy);
        const force = Math.min(1, distance / JOYSTICK_RADIUS);
        if (distance < JOYSTICK_DEAD_ZONE) {
            this.thumb.setPosition(this.base.x, this.base.y);
            return null;
        }
        const x = dx / distance;
        const y = dy / distance;
        this.thumb.setPosition(this.base.x + x * force * JOYSTICK_RADIUS,
            this.base.y + y * force * JOYSTICK_RADIUS);
        return { x, y, force };
    }

    _highlightDirection(x, y) {
        for (const arrow of this.arrows) {
            const active = (x && arrow.x === x) || (y && arrow.y === y);
            arrow.button.setFillStyle(active ? 0x527f74 : 0x142b31, 0.55);
        }
    }

    release() {
        this.pointer = null;
        this.base?.setVisible(false);
        this.thumb?.setVisible(false);
        if (this.arrows) {
            this._highlightDirection(0, 0);
        }
    }
}
