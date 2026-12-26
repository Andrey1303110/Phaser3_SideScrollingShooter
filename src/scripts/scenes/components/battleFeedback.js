import { getSceneTexts } from '../../Utils';
import { StorageService } from '../../StorageService';
import { desktop, androidTV } from '../../platform';
import { screenData } from '../../viewport';
import { createButton, uiText } from '../../ui';
import { DEPTH_LAYERS, JOYSTICK_RADIUS } from '../../constants';

export function damageFeedback(scene, fraction, aircraft = false) {
    const { player, model, time } = scene;
    if (fraction && model.shake) scene.cameras.main.shake(80 + Math.min(1, fraction) * 100, Math.min(0.008, fraction * 0.02));
    if (!desktop && !androidTV && model.vibration && time.now - scene._lastBuzz > 240) {
        scene._lastBuzz = time.now;
        navigator.vibrate?.(fraction ? (aircraft ? 70 : 30) : [20, 45, 20]);
    }
    if (!model.damageFx) return;
    player.setTintFill(fraction ? 0xffa08a : 0x83eeff);
    scene._tintTimer?.remove();
    scene._tintTimer = time.delayedCall(85, () => { if (player.active) player.clearTint(); });
    const { width, height } = screenData;
    const edge = scene.add.graphics().setDepth(DEPTH_LAYERS.UI);
    for (let i = 0; i < 12; i++) {
        edge.lineStyle(5, fraction ? 0xf43c25 : 0x59d9ef, (12 - i) / 30)
            .strokeRect(5 * i, 5 * i, width - i * 10, height - i * 10);
    }
    scene.tweens.add({ targets: edge, alpha: 0, duration: 280, onComplete: () => edge.destroy() });
}

export class Tutorial {
    constructor(scene) {
        this.scene = scene;
        this.step = 0;
        this.fired = false;
        scene._enemies.timer.paused = true;
        const words = getSceneTexts(scene, 'Tutorial');
        this.floating = !desktop && !androidTV && scene.model.movementControl === 'floating';
        const move = androidTV ? words.tvMove : desktop ? words.desktopMove : this.floating ? words.floatingMove : words.move;
        const fire = scene.model.autoFireEnabled ? words.autoFire : androidTV ? words.tvFire : desktop ? words.desktopFire : words.fire;
        this.hints = [move, fire, words.firstEnemy, words.goals];
        this.root = scene.add.container().setDepth(DEPTH_LAYERS.UI + 1);
        this.halo = scene.add.circle(0, 0, JOYSTICK_RADIUS + 8).setStrokeStyle(4, 0xffd682);
        this.label = scene.add.text(-60, 0, '', { ...uiText(22), align: 'center', wordWrap: { width: 396 } }).setOrigin(0.5);
        this.root.add([this.halo, scene.add.rectangle(0, 0, 544, 76, 0x102326, 0.94), this.label]);
        createButton(scene, { x: 205, y: 0, width: 122, height: 61, text: words.skip,
            fontSize: 19, parent: this.root, onPress: () => this.close(true) });
        scene.tweens.add({ targets: this.halo, alpha: 0.3, duration: 550, yoyo: true, repeat: -1 });
        if (this.floating) {
            const finger = this.finger = scene.add.graphics();
            finger.fillStyle(0xf2d6ad, 0.75).fillRoundedRect(-8, -25, 16, 43, 8).fillCircle(0, 8, 19);
            finger.lineStyle(2, 0xfff1d7).strokeCircle(0, -19, 10);
            this.gestureRoot = scene.add.container(0, 0);
            this.gestureRoot.add(finger);
            this.root.add(this.gestureRoot);
            this.gesture = scene.tweens.add({ targets: finger, x: { from: -12, to: 40 }, y: { from: 12, to: -30 },
                alpha: { from: 0.35, to: 1 }, duration: 650, yoyo: true, repeat: -1 });
            scene.input.once('pointerdown', () => { if (finger.active) { this.gesture.stop(); finger.setVisible(false); this.gestureDismissed = true; this.halo.setVisible(false); } });
        }
        this.layout();
    }

    layout() {
        const { width, top } = screenData;
        const { moveCenter, ring } = this.scene.controls;
        const center = this.step ? ring : moveCenter;
        this.root.setPosition(width / 2, top + 123);
        this.halo.setPosition((center?.x ?? 0) - this.root.x, (center?.y ?? 0) - this.root.y)
            .setVisible(!desktop && !androidTV && this.step < 2 && !(this.step === 0 && this.gestureDismissed));
        if (this.finger?.active && this.step === 0) {
            this.gestureRoot.setPosition(this.halo.x, this.halo.y);
        }
        if (this.step > 0) this.finger?.setVisible(false);
        if (this.step === 1 && this.scene.model.autoFireEnabled) this.halo.setVisible(false);
        this.label.setText(this.hints[this.step]);
    }

    update() {
        const { controls, stats, _enemies, time } = this.scene;
        const { x, y } = controls.movement();
        if (this.step === 0 && (x || y)) {
            this.step++;
            if (this.scene.model.autoFireEnabled) this.autoFireHint = time.delayedCall(3000, () => {
                this.autoFireHint = null;
                if (this.root.active) {
                    this.step = 2;
                    _enemies.timer.paused = false;
                    this.layout();
                }
            });
        }
        else if (this.step === 1 && !this.scene.model.autoFireEnabled && (controls.firing || this.fired)) {
            this.step++;
            _enemies.timer.paused = false;
        } else if (this.step === 2 && stats.kills) {
            this.step++;
            time.delayedCall(3200, () => this.close(true));
        } else return;
        this.layout();
    }

    close(save) {
        if (!this.root.active) return;
        if (save) StorageService.set('tutorial', true);
        if (this.step < 2) this.scene._enemies.timer.paused = false;
        this.autoFireHint?.remove();
        this.gesture?.stop();
        this.root.destroy();
        this.scene.tutorial = null;
    }
}
