import { StorageService } from '../../StorageService';
import { desktop } from '../../platform';
import { screenData } from '../../viewport';
import { createButton, uiText } from '../../ui';
import { DEPTH_LAYERS, JOYSTICK_RADIUS, JOYSTICK_GAP } from '../../constants';

export function damageFeedback(scene, fraction) {
    const { player, model, time } = scene;
    if (fraction && model.shake) scene.cameras.main.shake(80 + Math.min(1, fraction) * 100, Math.min(0.008, fraction * 0.02));
    if (!desktop && fraction && model.vibration && time.now - scene._lastBuzz > 240) {
        scene._lastBuzz = time.now;
        navigator.vibrate?.(30);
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
        const uk = scene.model.lang === 'ukr';
        this.hints = uk ? ['Рухайся джойстиком або стрілками', 'Натисни вогонь або пробіл',
            'Знищ перший гелікоптер', 'Збережи 50% здоров’я та збий усі 5 гелікоптерів']
            : ['Move with the left controls or arrow keys', 'Tap fire or press Space',
                'Destroy the first helicopter', 'Keep 50% health and down all 5 helicopters'];
        if (desktop) {
            this.hints[0] = uk ? 'Рухайся клавішами WASD або стрілками' : 'Move with WASD or the arrow keys';
            this.hints[1] = uk ? 'Вогонь: пробіл або ліва кнопка миші' : 'Fire with Space or the left mouse button';
        }
        this.root = scene.add.container().setDepth(DEPTH_LAYERS.UI + 1);
        this.halo = scene.add.circle(0, 0, JOYSTICK_RADIUS + 8).setStrokeStyle(4, 0xffd682);
        this.label = scene.add.text(-60, 0, '', { ...uiText(22), align: 'center', wordWrap: { width: 396 } }).setOrigin(0.5);
        this.root.add([this.halo, scene.add.rectangle(0, 0, 544, 76, 0x102326, 0.94), this.label]);
        createButton(scene, { x: 205, y: 0, width: 122, height: 61, text: uk ? 'Пропустити' : 'Skip',
            fontSize: 19, parent: this.root, onPress: () => this.close(true) });
        scene.tweens.add({ targets: this.halo, alpha: 0.3, duration: 550, yoyo: true, repeat: -1 });
        this.layout();
    }

    layout() {
        const { width, top, left, right, bottom } = screenData;
        const edge = JOYSTICK_RADIUS + JOYSTICK_GAP;
        this.root.setPosition(width / 2, top + 123);
        this.halo.setPosition((this.step ? right - edge : left + edge) - width / 2, bottom - edge - this.root.y)
            .setVisible(!desktop && this.step < 2);
        this.label.setText(this.hints[this.step]);
    }

    update() {
        const { controls, stats, _enemies, time } = this.scene;
        const { x, y } = controls.movement();
        if (this.step === 0 && (x || y)) this.step++;
        else if (this.step === 1 && (controls.firing || this.fired)) {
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
        this.root.destroy();
        this.scene.tutorial = null;
    }
}
