import { TIMING } from '../timing';
import { Fires } from "./Fires";
import { Enemy } from "./Enemy";
import { AIR_DEFENSE, EVENTS, GAME_ACTOR_SCALE_MULTIPLIER, ENEMIES } from "../constants";
import { createDlcRoster } from '../dlcEnemies';
import { FpvMotorAudio } from './FpvMotorAudio';
import { screenData } from "../Utils";

const FIRST_ENEMY_DELAY = TIMING.ENEMIES.DEFAULT_FIRST_ENEMY_DELAY_MS;

export class Enemies extends Phaser.Physics.Arcade.Group {
    constructor(scene) {
        super(scene.physics.world, scene);
        this.scene = scene;
        this.fires = new Fires(this.scene);
        this.countMax = this.scene.info.isUnlim ? Infinity : this.scene.info.enemies;
        this.remaining = this.countMax;
        this.createdCount = 0;
        const { index, isDlc, isUnlim, difficultyLevel = index } = scene.info;
        this.includeDlc = isUnlim && scene.model.canFlyVoices(1);
        this.endlessRoster = [];
        this.roster = isDlc ? createDlcRoster(index, this.countMax,
            Object.keys(ENEMIES).filter(key => !ENEMIES[key].dlcOnly && ENEMIES[key].entryLevel <= difficultyLevel)) : null;
        this.stopped = false;
        if (isDlc || this.includeDlc) {
            this.motorAudio = new FpvMotorAudio(scene, this);
        }
        this.timer = this.scene.time.addEvent({
            delay: FIRST_ENEMY_DELAY,
            callback: () => this.tick(),
        });
        if (!isUnlim) {
            this._startAirDefense(isDlc ? AIR_DEFENSE.dlc : AIR_DEFENSE.campaign, index);
        }
    }

    _startAirDefense({ firstMission, firstDelay, interval, intervalStep = 0, weapon }, mission) {
        if (mission < firstMission) {
            return;
        }
        const delay = interval - (mission - firstMission) * intervalStep;
        this._airDefenseTimer = this.scene.time.addEvent({
            delay,
            startAt: delay - firstDelay,
            loop: true,
            callback: () => {
                const x = screenData.left + screenData.width * Phaser.Math.FloatBetween(0.7, 0.95);
                this.fires.createGroundFire(x, weapon);
            },
        });
    }

    tick() {
        if (this.stopped) {
            return;
        }
        const { index, isUnlim, difficultyLevel = index } = this.scene.info;
        const maxGroup = isUnlim ? 1 : Math.ceil(difficultyLevel / 3);
        const count = Phaser.Math.Between(1, Math.min(maxGroup, this.countMax - this.createdCount));
        this._spawnGroupMember(0, count);
    }

    _spawnGroupMember(lane, count) {
        if (this.stopped) {
            return;
        }
        this.createEnemy(lane, count);
        if (lane + 1 < count && this.createdCount < this.countMax) {
            const gap = Phaser.Math.Between(TIMING.ENEMIES.GROUP_GAP_MIN_MS, TIMING.ENEMIES.GROUP_GAP_MAX_MS);
            this.timer = this.scene.time.delayedCall(gap, () => this._spawnGroupMember(lane + 1, count));
            return;
        }
        if (this.createdCount >= this.countMax) {
            this._stopAircraftTimer();
            return;
        }
        this.timer = this.scene.time.addEvent({
            delay: this.scene.info.enemiesDelay * (Phaser.Math.Between(TIMING.ENEMIES.SPAWN_INTERVAL_MIN_PERCENT, TIMING.ENEMIES.SPAWN_INTERVAL_MAX_PERCENT) * TIMING.ENEMIES.PERCENT_TO_RATIO),
            callback: () => this.tick(),
        });
    }

    stopSpawning() {
        this._stopAircraftTimer();
        this._airDefenseTimer?.remove();
    }

    _stopAircraftTimer() {
        this.stopped = true;
        this.timer.remove();
    }
    
    createEnemy(lane = 0, lanes = 1) {
        if (this.createdCount >= this.countMax) {
            this._stopAircraftTimer();
            return;
        }

        const type = this.includeDlc ? this._nextEndlessType() : this.roster?.[this.createdCount];
        const enemy = Enemy.generate(this.scene, this.fires, type);
        enemy.setScale(enemy.scaleX * GAME_ACTOR_SCALE_MULTIPLIER);
        if (lanes > 1) {
            const laneHeight = screenData.height * 0.8 / lanes;
            enemy.y = screenData.top + screenData.height * 0.1 + (lane + Phaser.Math.FloatBetween(0.25, 0.75)) * laneHeight;
        }
        if (this.createdCount === 0 || enemy.flight || lanes > 1) {
            // Enter immediately instead of crossing the offscreen spawn gap.
            enemy.x = screenData.right + enemy.displayWidth * 0.5;
        }
        enemy.once(EVENTS.KILLED, this.onEnemyRemoved, this);
        this.add(enemy);
        enemy.move(this);
        this.createdCount++;
    }

    _nextEndlessType() {
        if (!this.endlessRoster.length) {
            this.endlessRoster = Phaser.Utils.Array.Shuffle(Object.keys(ENEMIES));
        }
        return this.endlessRoster.pop();
    }

    onEnemyRemoved() {
        if (this.scene.info.isUnlim) {
            return;
        }
        this.remaining--;
        this.emit(EVENTS.ENEMIES_REMAINING, this.remaining);
        if (this.remaining === 0) {
            this.scene.events.emit(EVENTS.ALL_ENEMIES_KILLED);
        }
    }
}
