import { AIR_DEFENSE, DEPTH_LAYERS } from '../../constants';
import { createAirDefenseSalvo } from '../../airDefenseSalvo';
import { screenData } from '../../viewport';

const WARNING_MS = 680;
const CLEARANCE_MS = 3000;
const SALVO_GAP_SCALE = 0.9;
const MIN_MISSILE_GAP_MS = 150;
const MAX_MISSILE_GAP_MS = 350;
const LAUNCH_POSITIONS = [0.83, 0.46, 0.94, 0.61, 0.34, 0.73, 0.52];

function runSalvoSize() {
    const roll = Phaser.Math.Between(1, 100);
    if (roll <= 25) {
        return 3;
    }
    return roll <= 60 ? 2 : 1;
}

export class BattleAirDefense {
    constructor(scene, config, fires, onComplete) {
        this.scene = scene;
        this.fires = fires;
        this.gaps = config.gaps.map(gap => Math.round(gap * SALVO_GAP_SCALE));
        const setRunWeapon = ({ weapon }) => ({
            ...weapon, maxSpeed: config.maxSpeed, groundLaunch: { ...weapon.groundLaunch, lockAtLaunch: true },
        });
        this.weapon = setRunWeapon(AIR_DEFENSE.dlc);
        this.alternateWeapon = setRunWeapon(AIR_DEFENSE.campaign);
        this.salvoIndex = 0;
        this.launchWarnings = new Set();
        this.launchTimers = new Set();
        this.warning = scene.add.graphics().setDepth(DEPTH_LAYERS.DEFAULT + 0.2);
        this.timer = scene.time.delayedCall(config.duration, onComplete);
        this._queueSalvo(2400);
    }

    get secondsLeft() {
        return Math.ceil(this.timer.getRemaining() / 1000);
    }

    _queueSalvo(delay) {
        if (this.timer.getRemaining() <= delay + CLEARANCE_MS) {
            return;
        }
        const index = this.salvoIndex;
        const position = LAUNCH_POSITIONS[index % LAUNCH_POSITIONS.length];
        const salvo = createAirDefenseSalvo(runSalvoSize(), position, this.weapon, this.alternateWeapon);
        let launchDelay = delay;
        const launchTimes = salvo.map((_, missileIndex) => {
            if (missileIndex > 0) {
                launchDelay += Phaser.Math.Between(MIN_MISSILE_GAP_MS, MAX_MISSILE_GAP_MS);
            }
            return launchDelay;
        });
        if (this.timer.getRemaining() <= launchDelay + CLEARANCE_MS) {
            return;
        }

        const nextGap = this.gaps[index % this.gaps.length];
        this.salvoIndex++;
        salvo.forEach((missile, missileIndex) => {
            this._queueMissile(launchTimes[missileIndex], missile, missileIndex === 0 ? nextGap : null);
        });
    }

    _queueMissile(delay, missile, nextGap) {
        this._schedule(delay - WARNING_MS, () => {
            this.launchWarnings.add(missile);
            this.layout();
            this._schedule(WARNING_MS, () => {
                this.launchWarnings.delete(missile);
                this.layout();
                const { position, weapon } = missile;
                this.fires.createGroundFire(screenData.left + screenData.width * position, weapon);
                if (nextGap !== null) {
                    this._queueSalvo(nextGap);
                }
            });
        });
    }

    _schedule(delay, callback) {
        const timer = this.scene.time.delayedCall(delay, () => {
            this.launchTimers.delete(timer);
            callback();
        });
        this.launchTimers.add(timer);
    }

    layout() {
        this.warning.clear();
        const y = screenData.bottom - 115;
        for (const { position } of this.launchWarnings) {
            const x = screenData.left + screenData.width * position;
            this.warning.fillStyle(0xff9a46, 0.2).fillRect(x - 8, y, 16, 115)
                .fillStyle(0x392638, 0.9).fillTriangle(x, y - 12, x - 17, y + 20, x + 17, y + 20)
                .lineStyle(2, 0xffbb66).strokeTriangle(x, y - 12, x - 17, y + 20, x + 17, y + 20)
                .lineBetween(x, y - 2, x, y + 9)
                .fillStyle(0xffbb66).fillCircle(x, y + 14, 1.6);
        }
    }

    stop() {
        this.timer.remove();
        for (const timer of this.launchTimers) {
            timer.remove();
        }
        this.launchTimers.clear();
        this.launchWarnings.clear();
        this.warning.clear();
    }
}
