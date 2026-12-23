import { campaignRoster } from '../missionRewards';
import { TIMING } from '../timing';
import { Fires } from "./Fires";
import { Enemy } from "./Enemy";
import { ASSAULT, AIR_DEFENSE, EVENTS, GAME_ACTOR_SCALE_MULTIPLIER, ENEMIES } from "../constants";
import { createDlcRoster, formAssaultGroup, getDlcEncounter } from '../dlcEnemies';
import { campaignPattern, campaignSalvoSize, createAirDefenseSalvo, survivalSalvoSize } from '../airDefenseSalvo';
import { FpvMotorAudio } from './FpvMotorAudio';
import { battleBounds as screenData } from '../viewport';

const FIRST_ENEMY_DELAY = TIMING.ENEMIES.DEFAULT_FIRST_ENEMY_DELAY_MS;
const SURVIVAL = {
    groupsPerWave: 5,
    maxAircraftPerWave: 17,
    firstGroupDelay: 3200,
    minGroupDelay: 2300,
    groupDelayStep: 125,
    breakDelay: 6000,
    airDefenseWave: 3,
    doubleSalvoWave: 6,
    tripleSalvoWave: 10,
    salvoDelay: 5000,
    entryWaves: {
        HELICOPTER: 1,
        JET: 2,
        FPV: 3,
        STRATEGIC_JET: 4,
        KA52: 5,
        MI28: 6,
        SU47: 7,
        SU57: 9,
    },
};

export class Enemies extends Phaser.Physics.Arcade.Group {
    constructor(scene, escortTarget) {
        super(scene.physics.world, scene);
        this.scene = scene;
        this.escortTarget = escortTarget;
        this.fires = new Fires(this.scene);
        this.countMax = this.scene.info.isUnlim ? Infinity : this.scene.info.enemies;
        this.aircraftLimit = scene.info.aircraftLimit ?? Infinity;
        this.remaining = this.countMax;
        this.createdCount = 0;
        const { index, isDlc, isUnlim, airDefenseRun } = scene.info;
        this.includeDlc = isUnlim && scene.model.canFlyVoices(1);
        this.survivalWave = 0;
        this.assaultWave = 0;
        this.endlessRoster = [];
        const encounter = isDlc ? getDlcEncounter(scene.info) : null;
        this.roster = encounter && createDlcRoster(encounter);
        if (scene.isCampaign) {
            this.roster = campaignRoster(index);
            scene.stats.jets = this.roster.filter(type => type === 'JET').length;
        }
        this.rosterIndex = 0;
        this.stopped = Boolean(airDefenseRun);
        if (airDefenseRun) {
            return;
        }
        if (isDlc || this.includeDlc) {
            this.motorAudio = new FpvMotorAudio(scene, this);
        }
        this.timer = this.scene.time.addEvent({
            delay: scene.info.assault ? TIMING.ASSAULT.zoomMs : FIRST_ENEMY_DELAY,
            callback: isUnlim ? () => this._startSurvivalWave() : () => this.tick(),
        });
        if (!isUnlim) {
            this._startAirDefense(isDlc ? AIR_DEFENSE.dlc : AIR_DEFENSE.campaign, index);
        }
        if (escortTarget && encounter?.escortAttacks.length) {
            this._startEscortAttacks(escortTarget, encounter.escortAttacks, scene.info.escort);
        }
    }

    _startEscortAttacks(target, attackers, { attackInterval, duration }) {
        let attack = 0;
        const firstAttack = Math.min(attackInterval, 4300);
        this._escortTimer = this.scene.time.addEvent({
            delay: attackInterval,
            startAt: attackInterval - firstAttack,
            repeat: Math.floor((duration - 8500 - firstAttack) / attackInterval),
            callback: () => {
                if (this.createEnemy(0, 1, attackers[attack % attackers.length], target, attack % 2 ? 1 : -1)) attack++;
            },
        });
    }

    _startAirDefense({ firstMission, firstDelay, interval, intervalStep = 0 }, mission) {
        if (mission < firstMission) {
            return;
        }
        const delay = interval - (mission - firstMission) * intervalStep;
        const { weapon, limit } = campaignPattern(this.scene.info);
        this._airDefenseTimer = this.scene.time.addEvent({
            delay,
            startAt: delay - firstDelay,
            loop: true,
            callback: () => {
                const position = Phaser.Math.FloatBetween(0.7, 0.95);
                this._launchSalvo(createAirDefenseSalvo(campaignSalvoSize(limit), position, weapon));
            },
        });
    }

    _launchSalvo(salvo) {
        this._pendingLaunches ??= new Set();
        for (const { position, weapon, delay } of salvo) {
            const launch = () => this.fires.createGroundFire(screenData.left + screenData.width * position, weapon, this.escortTarget);
            if (!delay) {
                launch();
                continue;
            }
            const timer = this.scene.time.delayedCall(delay, () => {
                this._pendingLaunches.delete(timer);
                launch();
            });
            this._pendingLaunches.add(timer);
        }
    }

    _startSurvivalWave() {
        const wave = ++this.survivalWave;
        this.survivalGroup = 0;
        this.endlessRoster = [];
        if (wave >= SURVIVAL.airDefenseWave) {
            this._airDefenseTimer = this.scene.time.delayedCall(SURVIVAL.salvoDelay, () => this._launchSurvivalSalvo(wave));
        }
        this.tick();
    }

    _launchSurvivalSalvo(wave) {
        const { doubleSalvoWave, tripleSalvoWave } = SURVIVAL;
        const maxMissiles = 1 + Number(wave >= doubleSalvoWave) + Number(wave >= tripleSalvoWave);
        const count = survivalSalvoSize(maxMissiles);
        const center = Phaser.Math.FloatBetween(0.72, 0.78);
        const s400First = wave >= doubleSalvoWave && wave % 2 === 0;
        const primary = s400First ? AIR_DEFENSE.dlc.weapon : AIR_DEFENSE.campaign.weapon;
        this._launchSalvo(createAirDefenseSalvo(count, center, primary));
    }

    tick() {
        if (this.stopped) {
            return;
        }
        const { index, isUnlim, difficultyLevel = index } = this.scene.info;
        const maxGroup = Math.min(3, Math.ceil(difficultyLevel / 4));
        const count = this.scene.info.assault
            ? Math.min(this.countMax - this.createdCount, Phaser.Math.Between(ASSAULT.minGroup, ASSAULT.maxGroup))
            : isUnlim ? this._survivalGroupSize()
            : Phaser.Math.Between(1, Math.min(maxGroup, this.countMax - this.createdCount));
        if (this.scene.info.assault) {
            formAssaultGroup(this.roster, this.rosterIndex, count, this.assaultWave);
        }
        this._spawnGroupMember(0, count);
    }

    _survivalGroupSize() {
        const { groupsPerWave, maxAircraftPerWave } = SURVIVAL;
        const total = Math.min(maxAircraftPerWave, groupsPerWave + this.survivalWave - 1);
        const group = this.survivalGroup;
        return Math.ceil(total * (group + 1) / groupsPerWave) - Math.ceil(total * group / groupsPerWave);
    }

    _spawnGroupMember(lane, count) {
        if (this.stopped) {
            return;
        }
        if (!this.createEnemy(lane, count)) {
            if (!this.stopped) {
                const retry = this.scene.info.assault ? TIMING.ASSAULT.slotRetryMs : TIMING.ENEMIES.SLOT_RETRY_MS;
                this.timer = this.scene.time.delayedCall(retry, () => this._spawnGroupMember(lane, count));
            }
            return;
        }
        if (lane + 1 < count && this.createdCount < this.countMax) {
            const gap = this.scene.info.assault ? TIMING.ASSAULT.gapMs : this.scene.info.isUnlim
                ? Phaser.Math.Between(TIMING.ENEMIES.GROUP_GAP_MIN_MS, TIMING.ENEMIES.GROUP_GAP_MAX_MS)
                : Phaser.Math.Between(TIMING.ENEMIES.CAMPAIGN_GROUP_GAP_MIN_MS, TIMING.ENEMIES.CAMPAIGN_GROUP_GAP_MAX_MS);
            this.timer = this.scene.time.delayedCall(gap, () => this._spawnGroupMember(lane + 1, count));
            return;
        }
        if (this.createdCount >= this.countMax) {
            this._stopAircraftTimer();
            return;
        }
        if (this.scene.info.isUnlim) {
            this._queueSurvivalGroup();
            return;
        }
        if (this.scene.info.assault) {
            this.assaultWave++;
            const delay = this.assaultWave % ASSAULT.wavesPerBreak ? this.scene.info.enemiesDelay : TIMING.ASSAULT.breakMs;
            this.timer = this.scene.time.delayedCall(delay, () => this.tick());
            return;
        }
        this.timer = this.scene.time.addEvent({
            delay: this.scene.info.enemiesDelay * (Phaser.Math.Between(TIMING.ENEMIES.SPAWN_INTERVAL_MIN_PERCENT, TIMING.ENEMIES.SPAWN_INTERVAL_MAX_PERCENT) * TIMING.ENEMIES.PERCENT_TO_RATIO),
            callback: () => this.tick(),
        });
    }

    _queueSurvivalGroup() {
        if (++this.survivalGroup === SURVIVAL.groupsPerWave) {
            this.timer = this.scene.time.delayedCall(SURVIVAL.breakDelay, () => this._startSurvivalWave());
            return;
        }
        const delay = Math.max(SURVIVAL.minGroupDelay, SURVIVAL.firstGroupDelay - (this.survivalWave - 1) * SURVIVAL.groupDelayStep);
        this.timer = this.scene.time.delayedCall(delay, () => this.tick());
    }

    stopSpawning() {
        this._stopAircraftTimer();
        this._airDefenseTimer?.remove();
        this._pendingLaunches?.forEach(timer => timer.remove());
        this._pendingLaunches?.clear();
        this._escortTimer?.remove();
    }

    _stopAircraftTimer() {
        this.stopped = true;
        this.timer?.remove();
    }
    
    createEnemy(lane = 0, lanes = 1, attackType, attackTarget, approachSide) {
        if (this.createdCount >= this.countMax) {
            this._stopAircraftTimer();
            return;
        }
        const reservedEscortSlot = Number(Boolean(this.escortTarget && !attackTarget));
        if (this.countActive(true) >= this.aircraftLimit - reservedEscortSlot) return;

        const type = attackType ?? (this.scene.info.isUnlim ? this._nextEndlessType() : this.roster?.[this.rosterIndex++]);
        const enemy = Enemy.generate(this.scene, this.fires, type);
        enemy.missionType = type;
        enemy.attackTarget = this.escortTarget ?? attackTarget;
        enemy.setScale(enemy.scaleX * GAME_ACTOR_SCALE_MULTIPLIER);
        if (lanes > 1) {
            const laneHeight = screenData.height * 0.8 / lanes;
            enemy.y = screenData.top + screenData.height * 0.1 + (lane + Phaser.Math.FloatBetween(0.25, 0.75)) * laneHeight;
        }
        if (attackTarget) {
            enemy.y = Phaser.Math.Clamp(attackTarget.y + approachSide * screenData.height * 0.25,
                screenData.top + 55, screenData.bottom - 55);
            enemy.setTint(0xffa46c);
        }
        if (this.createdCount === 0 || this.scene.info.isUnlim || enemy.flight || lanes > 1) {
            // Enter immediately instead of crossing the offscreen spawn gap.
            enemy.x = screenData.right + enemy.displayWidth * 0.5;
        }
        enemy.once(EVENTS.KILLED, this.onEnemyRemoved, this);
        this.add(enemy);
        enemy.move(this);
        this.createdCount++;
        return enemy;
    }

    _nextEndlessType() {
        if (!this.endlessRoster.length) {
            this.endlessRoster = Phaser.Utils.Array.Shuffle(Object.entries(SURVIVAL.entryWaves)
                .filter(([type, wave]) => wave <= this.survivalWave && (this.includeDlc || !ENEMIES[type].dlcOnly))
                .map(([type]) => type));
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
