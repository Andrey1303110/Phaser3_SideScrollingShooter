import { AIR_DEFENSE, DEPTH_LAYERS } from '../../constants';
import { screenData } from '../../viewport';

const WARNING_MS = 680;
const TARGET_MARK_MS = 470;
const CLEARANCE_MS = 3000;
const LAUNCH_POSITIONS = [0.83, 0.46, 0.94, 0.61, 0.34, 0.73, 0.52];

export class BattleAirDefense {
    constructor(scene, config, fires, onComplete) {
        this.scene = scene;
        this.fires = fires;
        this.gaps = config.gaps;
        const weapon = AIR_DEFENSE.dlc.weapon;
        this.weapon = { ...weapon, maxSpeed: config.maxSpeed, groundLaunch: { ...weapon.groundLaunch, lockAtLaunch: true } };
        this.shots = 0;
        this.warningPosition = null;
        this.warning = scene.add.graphics().setDepth(DEPTH_LAYERS.DEFAULT + 0.2);
        this.targetMark = scene.add.graphics().setDepth(DEPTH_LAYERS.DEFAULT - 0.01).setVisible(false)
            .lineStyle(2, 0xffbb66, 0.82).strokeCircle(0, 0, 21)
            .lineBetween(0, -30, 0, -16).lineBetween(0, 16, 0, 30)
            .lineBetween(-30, 0, -16, 0).lineBetween(16, 0, 30, 0);
        this.timer = scene.time.delayedCall(config.duration, onComplete);
        this._queueLaunch(2400);
    }

    get secondsLeft() {
        return Math.ceil(this.timer.getRemaining() / 1000);
    }

    _queueLaunch(delay) {
        if (this.timer.getRemaining() <= delay + CLEARANCE_MS) {
            return;
        }
        const position = LAUNCH_POSITIONS[this.shots % LAUNCH_POSITIONS.length];
        this.launchTimer = this.scene.time.delayedCall(delay - WARNING_MS, () => {
            this.warningPosition = position;
            this.layout();
            this.launchTimer = this.scene.time.delayedCall(WARNING_MS, () => {
                this.warningPosition = null;
                this.warning.clear();
                this.fires.createGroundFire(screenData.left + screenData.width * position, this.weapon);
                const { x, y } = this.scene.player.body.center;
                this.targetMark.setPosition(x, y).setVisible(true);
                this.markTimer = this.scene.time.delayedCall(TARGET_MARK_MS, () => this.targetMark.setVisible(false));
                const gap = this.gaps[this.shots % this.gaps.length];
                this.shots++;
                this._queueLaunch(gap);
            });
        });
    }

    layout() {
        if (this.warningPosition !== null) {
            const x = screenData.left + screenData.width * this.warningPosition;
            const y = screenData.bottom - 115;
            this.warning.clear().fillStyle(0xff9a46, 0.2).fillRect(x - 8, y, 16, 115)
                .fillStyle(0x392638, 0.9).fillTriangle(x, y - 12, x - 17, y + 20, x + 17, y + 20)
                .lineStyle(2, 0xffbb66).strokeTriangle(x, y - 12, x - 17, y + 20, x + 17, y + 20)
                .lineBetween(x, y - 2, x, y + 9)
                .fillStyle(0xffbb66).fillCircle(x, y + 14, 1.6);
        }
    }

    stop() {
        this.timer.remove();
        this.launchTimer?.remove();
        this.markTimer?.remove();
        this.warningPosition = null;
        this.warning.clear();
        this.targetMark.setVisible(false);
    }
}
