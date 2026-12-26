import languageCatalog from '../../assets/texts/languages.json';
import { safeInsets } from '../viewport';
import { AssaultWing } from './components/AssaultWing';
import { AssaultCamera } from './components/AssaultCamera';
import { BattleEffects } from './components/BattleEffects';
import { StorageService } from '../StorageService';
import { earnedMask, flightStats, recordTarget } from '../missionRewards';
import { resultSummary, notifyGoal } from './components/missionPanel';
import { Tutorial, damageFeedback } from './components/battleFeedback';
import { TIMING } from '../timing';
import { ACTOR_ART_DENSITY } from '../actorArt';
import { dragonGrowthScale } from '../dragonAppearance';
import { INPUT_EVENTS, SOUND_KEYS, TEXTURE_KEYS, TEXT_KEYS } from '../identifiers';
import { Player } from '../prefabs/Player';
import { Enemies } from '../prefabs/Enemies';
import { Boom } from '../prefabs/Boom';
import { ASSAULT, AIRCRAFT_COLLISION, SCENE_NAMES, DEPTH_LAYERS, EVENTS, F16_SUPPORT, LEVEL_SCORE_MULTIPLIER, WEAPONS, ENEMIES, LEVEL_HI_SCORES_SEPARATOR, GAME_ACTOR_SCALE_MULTIPLIER, JOYSTICK_GAP, JOYSTICK_RADIUS } from '../constants';
import { BattleBackground, preloadBattleBackground, selectBattleBackground } from './components/BattleBackground';
import { BattleSkills } from './components/BattleSkills';
import { BattleEscort } from './components/BattleEscort';
import { BattleF16Support } from './components/BattleF16Support';
import { BattleAirDefense } from './components/BattleAirDefense';
import { BattleControls } from './components/BattleControls';
import { MoscowVictory } from './components/MoscowVictory';
import { ExperienceHud, paintHudFrame } from './components/ExperienceHud';
import { CommonScene } from './CommonScene';
import { UI, uiText, createButton } from '../ui';
import { HealthBar } from '../classes/HealthBar';
import { screenData } from '../Utils';
import { bodyInStorm, CAMPAIGN_SKILL_BALANCE as SKILLS, CAMPAIGN_SKILL_MISSIONS, DLC_SKILL_TIER, selectLightningChain } from '../campaignSkills';
import { drawLightning, playLightning, playSkillPulse } from '../skillEffects';
import { battleBounds, onViewportResize, resizeOverlay } from '../viewport';

const REMAINING_PANEL_HEIGHT = 44;
const GROUND_MISSILE_FRAGMENT_DAMAGE = 0.5;
const GROUND_MISSILE_MARK_BLINK_MS = 260;
const GROUND_MISSILE_MARK_SPACING = 10;
const MOSCOW_ANTHEM_PATH = './assets/sounds/moscow_anthem.mp3';
const MOSCOW_ANTHEM_VOLUME = 0.15;

export class GameScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.GAME);
    }

    init(data) {
        super.init();

        const { backgroundRetry, ...info } = data;
        this.info = info;
        this._assaultCamera = null;
        this._backgroundSelection = backgroundRetry;
        this._player = null;
        this._currentLevelScene = this.info.index;
        this._currentScore = 0;
        this.tutorial = null;
        this._lastBuzz = -Infinity;
        this.isCampaign = !info.isDlc && !info.isUnlim;
        this.notified = this.isCampaign ? this.model.missionMask(info.index) : 0;
        this.stats = { ...flightStats(),
            xp: this.model.campaignExperience, level: this.model.currentLevelPlayer, balance: this.model.money,
            previous: info.isUnlim ? this.model.unlimHiScores : info.isDlc
                ? this.model.voices.bestScore(info.index) : this.model.getLevelHiScore(info.index) };
        this._blackBG = null;
        this._result = null;
        this._resultCard = null;
        this._resultLeaving = false;
        this._resultReady = false;
        this._victorySound = null;
        this._moscowVictory = null;
        this._remainingLabel = null;
        this._escort = null;
        this._airDefenseRun = null;
        this._endlessRecord = null;
        this._experienceHud = null;
        this._roundEnding = false;
        this.debugFPSText = null;
    }

    preload() {
        super.preload();
        if (this.info.assault) {
            for (const key of [SOUND_KEYS.ASSAULT_BURST, SOUND_KEYS.ASSAULT_FLYBY]) {
                const soundPath = './assets/sounds/' + key + '.mp3';
                if (!this.cache.audio.exists(key)) this.load.audio(key, soundPath);
                this._assetLoadReport.expect(soundPath, () => this.cache.audio.exists(key));
            }
            const track = './assets/sounds/assault.mp3';
            if (!this.cache.audio.exists(SOUND_KEYS.ASSAULT_MUSIC)) this.load.audio(SOUND_KEYS.ASSAULT_MUSIC, track);
            this._assetLoadReport.expect(track, () => this.cache.audio.exists(SOUND_KEYS.ASSAULT_MUSIC));
        }
        this._backgroundSelection ??= selectBattleBackground(this);
        this._cityTexture = this.info.isDlc && !this.model.canFlyVoices(this.info.index)
            ? null : preloadBattleBackground(this, this._backgroundSelection);
        this._isMoscowMission = this.info.isDlc && !this.info.isUnlim && this._backgroundSelection.city === 'moscow';
        if (this._isMoscowMission && this._cityTexture && !this.cache.audio.exists(SOUND_KEYS.MOSCOW_ANTHEM)) {
            this.load.audio(SOUND_KEYS.MOSCOW_ANTHEM, MOSCOW_ANTHEM_PATH);
            this._assetLoadReport.expect(MOSCOW_ANTHEM_PATH, () => this.cache.audio.exists(SOUND_KEYS.MOSCOW_ANTHEM));
        }
    }

    create() {
        if (this.info.isDlc && !this.model.canFlyVoices(this.info.index)) {
            this.scene.start(SCENE_NAMES.CAMPAIGN);
            return;
        }
        const retry = () => {
            return this.scene.restart({ ...this.info, backgroundRetry: this._backgroundSelection });
        };
        const proceed = () => {
            if (this._cityTexture && !this.textures.exists(this._cityTexture)) {
                return this.scene.restart({
                    ...this.info, backgroundRetry: { ...this._backgroundSelection, city: null },
                });
            }
            this._createBattle();
        };
        const isOptional = path => path.includes('/sprites/voices/') || path.endsWith(MOSCOW_ANTHEM_PATH.slice(1));
        if (this._assetLoadReport.show({ retry, proceed, isOptional })) {
            return;
        }
        this._createBattle();
    }

    _createBattle() {
        this.cameras.main.fadeIn(TIMING.GAME_SCENE.MISSION_FADE_IN_MS);
        this.effects = new BattleEffects(this);
        this._markedMissiles = [];
        this._lastFps = null;

        if (this.info.assault) this._assaultCamera = new AssaultCamera(this, this.info.assault.zoom);
        this._background = new BattleBackground(this, this._backgroundSelection, this._cityTexture);
        this._createPlayer();
        this._createHealthBar();
        if (this.info.isDlc && this.info.escort) {
            this._escort = new BattleEscort(this, this.info.escort, this._getText('ESCORT_MARKER'));
            this._player.constrainMovement();
        }
        this._enemies = new Enemies(this, this._escort?.aircraft);
        const supportedMission = this.isCampaign && this.info.index >= F16_SUPPORT.firstMission
            && this.info.index <= F16_SUPPORT.lastMission;
        this._f16Support = this.info.assault ? new AssaultWing(this, this._enemies)
            : this.model.hasF16Support && (supportedMission || this.info.isUnlim)
            ? new BattleF16Support(this, this._enemies) : null;
        this._groundMissileTargetMarks = this.add.graphics().setDepth(this._player.depth + 0.02).setVisible(false);
        this._groundMissileMarkAges = new WeakMap();
        if (this.info.airDefenseRun) {
            this._airDefenseRun = new BattleAirDefense(this, this.info.airDefenseRun, this._enemies.fires,
                () => this._onLevelComplete(true));
        }
        this._createSounds();
        if (!this._airDefenseRun) {
            this._playBattleCall();
        }
        this._createScoreText();
        const offenseEnabled = !this._airDefenseRun;
        this.controls = new BattleControls(this, {
            canFire: () => !this._roundEnding,
            fireEnabled: offenseEnabled,
            onFire: () => {
                if (this.tutorial?.step === 1) this.tutorial.fired = true;
                this._player.shooting();
            },
        });
        this._createPauseButton();
        this.skills = new BattleSkills(this, this._healthBar, {
            canFire: () => offenseEnabled && !this._roundEnding,
            offenseEnabled,
            hitWithBeam: (band, origin) => this._applyBeamDamage(band, origin),
            hitWithStorm: (graphics, progress) => this._applyStormDamage(graphics, progress),
        });
        this._createExperienceHud();
        if (this.model.showFPS) this._createFPSDebugText();
        this._layoutBattle();
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, onViewportResize(this, () => this._layoutBattle()));

        if (!this._escort && !this._airDefenseRun) {
            this.events.once(EVENTS.ALL_ENEMIES_KILLED, this._onLevelComplete, this);
        }
        this._setupOverlapping();
        if (this.isCampaign && this.info.index === 1 && StorageService.get('tutorial', '') !== 'true') {
            this.tutorial = new Tutorial(this);
        }
    }

    update(time, delta) {
        this._moscowVictory?.update(delta);
        if (this._roundEnding || !this._player?.active) {
            return;
        }
        this.effects.sample(time);
        this._background.update(delta);
        this.tutorial?.update();
        this._player.move();
        this._player.shooting();
        this._updateHealthBarPosition();
        this._updateGroundMissileTargetMarks(delta);
        this.skills.update(delta);
        this._f16Support?.update(time, delta);
        if (this._escort) {
            const seconds = this._escort.secondsLeft;
            this._escort.update(delta);
            if (seconds !== this._escort.secondsLeft) {
                this._updateEscortHud();
            }
        }
        if (this._airDefenseRun) {
            this._updateAirDefenseHud();
        }
        this._updateFPSDebugText(this.game.loop.actualFps);
    }
    
    get player() {
        return this._player;
    }

    get playerLeftLimit() {
        return this._escort?.playerLeftLimit ?? screenData.left;
    }

    get achievementNoticeSlot() {
        if (!this._experienceHud) {
            return null;
        }
        return { left: this._experienceHud.right + 10, right: screenData.right - 16 };
    }

    setAchievementNoticeBottom(bottom = screenData.top) {
        if (this.scoreText?.active) {
            this.scoreText.setY(Math.max(screenData.top + 16, bottom + 8));
        }
    }

    _layoutBattle() {
        const { width, height, right } = screenData;
        this._assaultCamera?.layout();
        this._background.layout();
        this._moscowVictory?.layout();
        this.physics.world.setBounds(0, 0, battleBounds.width, battleBounds.height);
        this._player?.constrainMovement();
        this._escort?.layout();
        this._airDefenseRun?.layout();
        this.controls.layout();
        this.tutorial?.layout();
        const inset = safeInsets(this);
        this._pauseButton.root.setPosition(screenData.left + 55 + inset.left, screenData.top + 55 + inset.top);
        this.scoreText.setPosition(right - 20 - inset.right, screenData.top + 16 + inset.top);
        this._layoutRemaining();
        this._layoutBottomHud();
        this._experienceHud?.layout();
        this.debugFPSText?.setPosition(this._pauseButton.root.x + 58, this._pauseButton.root.y);
        if (this._blackBG) {
            resizeOverlay(this._blackBG);
            this._layoutResult();
        }
    }

    _createScoreText() {
        const { right, top } = screenData;

        this.scoreText = this.add.text(right - 20, top + 16, this._currentScore, {
            ...uiText(28), fontStyle: 'bold',
        }).setOrigin(1, 0).setDepth(DEPTH_LAYERS.UI).setVisible(!this._airDefenseRun);

        if (this.info.isUnlim) {
            this._createEndlessRecord();
        }
        else {
            this._createRemainingLabel();
        }
    }

    _createRemainingLabel() {
        this._aircraftShotDown = 0;
        this._remainingFrame = this.add.graphics().setDepth(DEPTH_LAYERS.UI);
        this._remainingLabel = this.add.text(0, 0, '', {
            ...uiText(25, '#ffefc9'), fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(DEPTH_LAYERS.UI + 0.01);
        if (this._escort) {
            this._updateEscortHud();
        } else if (this._airDefenseRun) {
            this._airDefenseSeconds = null;
            this._updateAirDefenseHud();
        } else {
            this._enemies.on(EVENTS.ENEMIES_REMAINING, this._updateRemaining, this);
            this._updateRemaining(this._enemies.remaining);
        }
    }

    _createEndlessRecord() {
        const topScoreText = this._getText(TEXT_KEYS.TOP_HIGH_SCORE);
        const label = this.add.text(0, 8,
            `${topScoreText} ${this.model.unlimHiScores}`, {
                ...uiText(UI.type.section), fontStyle: 'bold',
            }).setOrigin(0.5, 0);
        const width = label.width + 26;
        const height = label.height + 16;
        const frame = this.add.graphics().fillStyle(UI.colors.panel, 0.96).lineStyle(1, UI.colors.border)
            .fillRoundedRect(-width / 2, 0, width, height, UI.radius)
            .strokeRoundedRect(-width / 2, 0, width, height, UI.radius);
        this._endlessRecord = this.add.container(0, 0, [frame, label]).setSize(width, height)
            .setDepth(DEPTH_LAYERS.UI + 0.01);
    }

    _layoutBottomHud() {
        const { width, bottom } = screenData;
        const record = this._endlessRecord;
        if (record) {
            const centerWidth = width - 2 * (JOYSTICK_RADIUS * 2 + JOYSTICK_GAP + 10);
            const scale = Math.min(1, centerWidth / record.width);
            record.setScale(scale).setPosition(width / 2, bottom - 12 - safeInsets(this).bottom - record.height * scale);
        }
        const panelTop = record?.y ?? this._remainingLabel.y - REMAINING_PANEL_HEIGHT / 2;
        this.skills.layout(panelTop - 8);
    }

    _createFPSDebugText() {
        this.debugFPSText = this.add.text(0, 0, '', {
            ...uiText(UI.type.caption), backgroundColor: '#203a38',
            padding: { x: 8, y: 4 },
        }).setOrigin(0, 0.5).setDepth(DEPTH_LAYERS.UI + 0.01);
    }

    _createPlayer() {
        this._player = new Player({ scene: this });
        const growth = dragonGrowthScale(this.model.dragonAge);
        const baseScale = this.model.player.scale * GAME_ACTOR_SCALE_MULTIPLIER / ACTOR_ART_DENSITY;
        this._player.setScale(baseScale * growth);
        // Arcade Physics applies sprite scale to the body. Keep the hitbox centered at its original size.
        const body = this._player.body;
        body.setSize(body.sourceWidth / growth, body.sourceHeight / growth);
        this._player.setDepth(DEPTH_LAYERS.UI - (this.info.assault ? 0.2 : 0));
        this._player.constrainMovement();

        this._player.once(EVENTS.KILLED, () => this._onLevelComplete());
    }

    playFireSound() {
        const sound = this.sound.add(SOUND_KEYS.FIRE_LAUNCH);
        const active = this._fireSounds;
        const fading = this._fadingSounds;
        const dispose = () => {
            if (!active.delete(sound) && !fading.delete(sound)) return;
            this.tweens.killTweensOf(sound);
            sound.destroy();
        };
        active.set(sound, dispose);
        sound.once(Phaser.Sound.Events.COMPLETE, dispose);
        if (!sound.play()) return dispose();
        if (active.size > 10) {
            const [oldest, release] = active.entries().next().value;
            active.delete(oldest);
            fading.set(oldest, release);
            this.tweens.add({ targets: oldest, volume: 0, duration: 200, onComplete: release });
        }
    }

    _createSounds() {
        if (this.sounds) {
            return;
        }
        this._fireSounds = new Map();
        this._fadingSounds = new Map();
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            for (const sounds of [this._fireSounds, this._fadingSounds]) {
                sounds.forEach((_, sound) => sound.destroy());
                sounds.clear();
            }
        });
        this.sounds = {
            explosion_small: this.sound.add(SOUND_KEYS.EXPLOSION_SMALL),
            wings: this.sound.add(SOUND_KEYS.WINGS),
            level_up: this.sound.add(SOUND_KEYS.LEVEL_UP),
            battleCall: this.sound.add(SOUND_KEYS.BATTLE_CALL),
            battleBeat: this.sound.add(SOUND_KEYS.BATTLE_BEAT),
        };
        if (this._f16Support) {
            this.sounds.f16Launch = this.sound.add(SOUND_KEYS.F16_LAUNCH, { volume: this.info.assault ? 0.32 : 0.44 });
        }
        if (this.info.assault) {
            this.sounds.burst = this.sound.add(SOUND_KEYS.ASSAULT_BURST, { volume: 0.16 });
            this.sounds.flyby = this.sound.add(SOUND_KEYS.ASSAULT_FLYBY, { volume: 0.22 });
            this.sounds.assault = this.sound.add(SOUND_KEYS.ASSAULT_MUSIC, { loop: true, volume: 0 });
        }
        if (this._isMoscowMission && this.cache.audio.exists(SOUND_KEYS.MOSCOW_ANTHEM)) {
            this.sounds.moscowAnthem = this.sound.add(SOUND_KEYS.MOSCOW_ANTHEM);
        }
    }

    _playBattleCall() {
        const { battleCall, battleBeat, moscowAnthem } = this.sounds;
        if (this.sounds.assault) {
            const track = this.sounds.assault;
            track.play();
            this.tweens.add({ targets: track, volume: ASSAULT.musicVolume, duration: TIMING.ASSAULT.zoomMs });
        } else if (moscowAnthem) {
            moscowAnthem.play({ volume: MOSCOW_ANTHEM_VOLUME, loop: true });
        } else {
            battleCall.once(Phaser.Sound.Events.COMPLETE, () => battleBeat.play({ volume: 0.21 }));
        }
        battleCall.play({ volume: 0.65 });
    }

    _setupOverlapping() {
        this._overlaps = [];
        if (!this._airDefenseRun) {
            this._overlaps.push(this._createOverlap(this._player, this._enemies),
                this._createOverlap(this._player.fires, this._enemies.fires),
                this._createOverlap(this._player.fires, this._enemies));
        }
        this._overlaps.push(this._createOverlap(this._enemies.fires, this._player));
        if (this._escort) {
            const vip = this._escort.aircraft;
            const hit = (first, second) => this._onEscortHit(first === vip ? second : first);
            const isPursuingDrone = (first, second) => {
                const enemy = first === vip ? second : first;
                return enemy.category === 'drone' && enemy.attackTarget === vip && enemy.hasEnteredScreen;
            };
            this._overlaps.push(this.physics.add.overlap(vip, this._enemies.fires, hit),
                this.physics.add.overlap(vip, this._enemies, hit, isPursuingDrone));
        }
        if (this._f16Support) {
            const { fires, aircraft } = this._f16Support;
            this._overlaps.push(this._createOverlap(fires, this._enemies),
                this._createOverlap(fires, this._enemies.fires),
                this.physics.add.overlap(aircraft, this._enemies.fires, (jet, missile) => {
                    if (this._roundEnding || !jet.active || !missile.active || missile.groundFlight?.misses) return;
                    this._onF16Hit(jet, missile);
                }));
        }
        const world = this.physics.world;
        const worldStep = Phaser.Physics.Arcade.Events.WORLD_STEP;
        world.on(worldStep, this._afterPhysicsStep, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => world.off(worldStep, this._afterPhysicsStep, this));
    }

    _createOverlap(source, target) {
        return this.physics.add.overlap(source, target, this._onOverlap, undefined, this);
    }

    _removeOverlaps() {
        this.physics.world.off(Phaser.Physics.Arcade.Events.WORLD_STEP, this._afterPhysicsStep, this);
        this._overlaps.forEach(overlap => overlap.destroy());
    }

    _onF16Hit(jet, target) {
        const destroyed = this._f16Support.hit(jet);
        this._destroyTarget(target);
        if (destroyed) {
            if (!this.info.assault) Boom.generate(this, jet.x, jet.y);
            jet.destroy();
        }
    }

    _afterPhysicsStep() {
        this._checkMissileProximity();
        if (this._f16Support) {
            for (const { jet } of this._f16Support.wing) {
                if (this._roundEnding || !jet.active) continue;
                const enemy = this._f16Support.frontalContact(jet);
                if (!enemy) continue;
                if (!this.info.isUnlim) this._recordMissionHit(enemy, true, enemy.texture.key);
                recordTarget(this.stats, true, enemy);
                this._onF16Hit(jet, enemy);
            }
        }
        if (!this._roundEnding && this._escort?.arrived) {
            this._onLevelComplete(true);
        }
    }

    _checkMissileProximity() {
        if (this._roundEnding || !this._player.active) {
            return;
        }
        const missiles = this._enemies.fires.groundMissiles;
        // Destroying a missile removes it from the group immediately.
        for (let i = missiles.length - 1; i >= 0 && !this._roundEnding && this._player.active; i--) {
            const missile = missiles[i];
            const flight = missile.groundFlight;
            const target = flight?.target;
            if (missile.active && missile.body?.enable && target?.active && flight.passedNear(target.body)) {
                const { x, y } = missile.body.center;
                Boom.fragmentBurst(this, x, y);
                if (target === this._player) {
                    this.sounds.explosion_small.play({ volume: 0.45 });
                    this._onPlayerHit(this._player, missile, GROUND_MISSILE_FRAGMENT_DAMAGE);
                    missile.setAlive(false);
                } else {
                    this._onEscortHit(missile, false);
                }
            }
        }
    }

    _updateGroundMissileTargetMarks(delta) {
        const marks = this._groundMissileTargetMarks;
        const missiles = this._markedMissiles;
        missiles.length = 0;
        for (const fire of this._enemies.fires.groundMissiles) {
            if (fire.active && fire.groundFlight.phase === 'eject'
                && fire.y - fire.displayWidth / 2 < battleBounds.bottom) missiles.push(fire);
        }
        if (!missiles.length) {
            marks.setVisible(false);
            return;
        }

        const { x, y } = this._player.body.center;
        marks.clear().setPosition(x, y).setVisible(true);
        missiles.forEach((missile, index) => {
            const age = (this._groundMissileMarkAges.get(missile) ?? -delta) + delta;
            this._groundMissileMarkAges.set(missile, age);
            const pulse = (1 + Math.cos((age / GROUND_MISSILE_MARK_BLINK_MS + index * 0.23) * Math.PI * 2)) / 2;
            const r = 45 + index * GROUND_MISSILE_MARK_SPACING + pulse * 3;
            if (index === 0) marks.fillStyle(0xff1734, 0.06 + 0.09 * pulse).fillCircle(0, 0, r);
            marks.lineStyle(6, 0x430618, 0.48).strokeCircle(0, 0, r);
            marks.lineStyle(3.5, 0xff223d, 0.55 + 0.4 * pulse).strokeCircle(0, 0, r);
            for (const side of [-1, 1]) {
                marks.lineBetween(0, side * (r - 10), 0, side * (r + 7))
                    .lineBetween(side * (r - 10), 0, side * (r + 7), 0);
            }
        });
    }

    _onOverlap(source, target) {
        if (this._roundEnding || !source.active || !target.active) {
            return;
        }
        // Arcade may supply group members before the individual player object.
        if (target === this._player) {
            [source, target] = [target, source];
        }
        const aircraft = this._enemies.contains(target);
        if (aircraft && !target.hasEnteredScreen) {
            return;
        }

        if (source === this._player) {
            if (target.groundFlight?.misses) return;
            if (aircraft) {
                if (target.body.center.x < source.body.center.x
                    && target.body.right <= source.body.left + source.body.width * AIRCRAFT_COLLISION.dragonRearInset) return;
                StorageService.batch(() => {
                    this.model.achievements.recordRam();
                    if (!this.info.isUnlim) this._recordMissionHit(target, true, target.texture.key);
                    recordTarget(this.stats, true, target);
                });
            }
            this._onPlayerHit(source, target);
            if (aircraft && source.active && !this._roundEnding) {
                this.skills.recordKill(target, true);
                if (this.isCampaign) notifyGoal(this);
            }
        } else {
            this._onProjectileHit(source, target);
        }
        if (aircraft) {
            this.sounds.explosion_small.play(this.info.assault ? { volume: 0.42 } : undefined);
        }
        else if (source !== this._player) {
            this.sound.play(SOUND_KEYS.MISSILE_INTERCEPT, { volume: 0.36 });
        }
        this._destroyTarget(target);
    }

    _onProjectileHit(projectile, target) {
        const allied = Boolean(this._f16Support?.fires.contains(projectile));
        if (!allied && this.skills.fireTier >= 2) {
            playSkillPulse(this, 'impact', target.x, target.y, target.displayWidth * 0.75, SKILLS.impactFadeMs, DEPTH_LAYERS.DEFAULT);
        }
        if (--projectile.targetsRemaining === 0) {
            projectile.setAlive(false);
        }
        this._onTargetHit(target, !allied);
    }

    _onTargetHit(target, playerKill = true) {
        StorageService.batch(() => this._scoreHit(target, playerKill));
    }

    _scoreHit(target, playerKill) {
        const aircraft = this._enemies.contains(target);
        const texture = target.interceptTexture ?? target.texture.key;
        this.model.achievements.recordHit(target.groundFlight ? 'airDefense' : texture, aircraft, this.info.isUnlim);
        const difficultyLevel = this.info.difficultyLevel ?? this._currentLevelScene;
        const reward = Number((target.reward * Math.pow(LEVEL_SCORE_MULTIPLIER, difficultyLevel - 1)).toFixed(0));
        this._currentScore += reward;
        this.scoreText.text = this._currentScore;
        if (!this.info.isUnlim) {
            this._recordMissionHit(target, aircraft, texture);
        }
        const multiplier = this.skills.experienceMultiplier;
        this.model.addTotalScore(reward, multiplier);
        this._experienceHud.update(this.model.applyExperienceProgress(), reward * multiplier);
        recordTarget(this.stats, aircraft, target);
        if (playerKill) this.skills.recordKill(target, aircraft);
        if (this.isCampaign) notifyGoal(this);
    }

    _recordMissionHit(target, aircraft, texture) {
        if (aircraft) {
            this._aircraftShotDown++;
            if (this.info.isDlc) {
                this.model.voices.recordKills(this.info.index, this._aircraftShotDown);
            } else {
                this.model.recordMissionKills(this._currentLevelScene, this._aircraftShotDown);
            }
        }
        let casualtiesName = target.category ?? texture;
        if (casualtiesName === ENEMIES.STRATEGIC_JET.texture) {
            casualtiesName = ENEMIES.JET.texture;
        }
        if (casualtiesName === WEAPONS.MISSILE_2.texture) {
            casualtiesName = WEAPONS.MISSILE.texture;
        }
        this.model.increaseCasualties(casualtiesName);
    }

    _updateRemaining(remaining) {
        this._remainingLabel.setText(this._getText('REMAINING').replace('{count}', remaining));
        this._layoutRemaining();
    }

    _updateEscortHud() {
        const { integrity, config, secondsLeft, departing } = this._escort;
        this._remainingLabel.setText(this._getText(departing ? 'ESCORT_EXIT_HUD' : 'ESCORT_HUD')
            .replace('{hp}', integrity).replace('{max}', config.integrity).replace('{seconds}', secondsLeft))
            .setColor(integrity <= 1 ? '#ff957a' : '#bcefff');
        this._layoutRemaining();
    }

    _updateAirDefenseHud() {
        const { secondsLeft } = this._airDefenseRun;
        if (secondsLeft !== this._airDefenseSeconds) {
            this._airDefenseSeconds = secondsLeft;
            this._remainingLabel.setText(this._getText('AIR_DEFENSE_HUD').replace('{seconds}', secondsLeft));
            this._layoutRemaining();
        }
    }

    _onEscortHit(target, explode = true) {
        if (this._roundEnding || !target.active) {
            return;
        }
        this._destroyTarget(target, explode);
        const lost = this._escort.hit();
        this._updateEscortHud();
        if (lost) {
            const { x, y } = this._escort.aircraft;
            Boom.generate(this, x, y);
            this._onLevelComplete(false);
        }
    }

    _layoutRemaining() {
        if (!this._remainingLabel?.active) {
            return;
        }
        const x = screenData.width / 2;
        const y = screenData.bottom - 37 - safeInsets(this).bottom;
        const width = this._remainingLabel.width + 34;
        this._remainingLabel.setPosition(x, y);
        paintHudFrame(this._remainingFrame.clear(), x - width / 2, y - REMAINING_PANEL_HEIGHT / 2,
            width, REMAINING_PANEL_HEIGHT);
    }

    _destroyTarget(target, explode = true) {
        if (explode) {
            if (this.info.assault && this._enemies.contains(target) && target.category !== 'drone') {
                this._f16Support.wreck(target);
            } else Boom.generate(this, target.x, target.y);
        }
        target.setAlive(false);
    }

    _onPlayerHit(source, target, damageMultiplier = 1) {
        const aircraft = this._enemies.contains(target);
        if (aircraft) this.stats.collisions++;
        else this.stats.hits++;
        if (this.skills.blockHit()) {
            if (aircraft && this.isCampaign) notifyGoal(this);
            damageFeedback(this, 0);
            return;
        }
        const { maxHealth } = this._player;
        const baseDamage = (aircraft ? target.contactDamage : target.damage) * this.model.player.defense;
        const run = this.info.airDefenseRun;
        const damage = damageMultiplier * (this.info.assault ? ASSAULT.damageScale : 1) * (run
            ? Phaser.Math.Clamp(baseDamage, maxHealth * run.minDamageFraction, maxHealth * run.maxDamageFraction) : baseDamage);
        this.stats.damage += damage;
        this._player.currentHealth -= damage;
        if (this.isCampaign && this.player.currentHealth > 0) notifyGoal(this);
        if (this._player.currentHealth > 0) {
            this.sound.play(SOUND_KEYS.DRAGON_HURT, { volume: 0.54 });
        }

        damageFeedback(this, damage / maxHealth, aircraft);
        this._healthBar.updateHealthBar();

        if (this._player.currentHealth <= 0) {
            source.setAlive(false);
        }
    }

    _skillTargets() {
        const aircraft = this._enemies.getChildren().filter(enemy => enemy.hasEnteredScreen);
        return [...this._enemies.fires.getChildren(), ...aircraft]
            .filter(target => target.active && target.body?.enable);
    }

    _applyBeamDamage(band, origin) {
        const targets = this._skillTargets();
        const withinBeamLength = ({ body }) => body.right > band.left && body.left < band.right;
        const directHits = new Set(targets.filter(target => withinBeamLength(target)
            && target.body.bottom > band.top && target.body.top < band.bottom));
        const electricHits = new Set();
        if (this.skills.fireTier >= DLC_SKILL_TIER) {
            const aircraft = targets.filter(target => this._enemies.contains(target) && target.visible
                && target.body.right > screenData.left && target.body.left < battleBounds.right
                && target.body.bottom > screenData.top && target.body.top < battleBounds.bottom);
            const struck = aircraft.filter(target => directHits.has(target));
            const nearby = aircraft.filter(target => !directHits.has(target) && withinBeamLength(target)
                && target.body.bottom >= origin.y - SKILLS.beamLightningHalfWidth
                && target.body.top <= origin.y + SKILLS.beamLightningHalfWidth);
            const showLightning = points => playLightning(this, { points, highGraphics: this.model.highGraphics,
                depth: DEPTH_LAYERS.UI - 0.1 });
            for (const target of nearby) {
                electricHits.add(target);
                const x = Phaser.Math.Clamp(target.x, band.left, band.right);
                showLightning([{ x, y: origin.y }, target]);
            }
            const distance = actor => (actor.x - origin.x) ** 2 + (actor.y - origin.y) ** 2;
            const sources = struck.length ? struck : nearby;
            const source = sources.reduce((nearest, target) => !nearest || distance(target) < distance(nearest) ? target : nearest, null);
            if (source) {
                const chain = selectLightningChain(source, aircraft.filter(target => !directHits.has(target) && !electricHits.has(target)));
                if (struck.length || chain.length) {
                    showLightning([source, ...chain]);
                    chain.forEach(target => electricHits.add(target));
                }
            }
        }
        this._applySkillHits([...directHits, ...electricHits], electricHits);
    }

    _applyStormDamage(graphics, progress) {
        const { x, y } = this._player;
        const hits = this._skillTargets().filter(({ body }) => bodyInStorm(x, y, body));
        // Use the closest point on the hitbox so the arc stays inside the pulse's radius.
        const points = hits.map(({ body }) => ({
            x: Math.max(body.left, Math.min(x, body.right)), y: Math.max(body.top, Math.min(y, body.bottom)),
        }));
        drawLightning(graphics.clear(), { points: [{ x, y }, ...points], radius: SKILLS.stormRadius,
            highGraphics: this.model.highGraphics, progress });
        this._applySkillHits(hits, new Set(hits));
    }

    _applySkillHits(targets, electricHits) {
        let hitAircraft = false;
        let hitProjectile = false;
        for (const target of targets) {
            if (this._roundEnding) {
                break;
            }
            if (!target.active || !target.body) {
                continue;
            }
            const electric = electricHits.has(target);
            if (!electric) {
                playSkillPulse(this, 'impact', target.x, target.y, target.displayWidth * 0.95, SKILLS.healFadeMs, DEPTH_LAYERS.DEFAULT);
            }
            this._onTargetHit(target);
            if (this._enemies.contains(target)) {
                hitAircraft = true;
            }
            else {
                hitProjectile = true;
            }
            this._destroyTarget(target, !electric);
        }
        if (hitAircraft) {
            this.sounds.explosion_small.play();
        }
        else if (hitProjectile) {
            this.sound.play(SOUND_KEYS.MISSILE_INTERCEPT, { volume: 0.36 });
        }
    }

    _onLevelComplete(isWin = this._player.active) {
        if (this._roundEnding) {
            return;
        }
        this._roundEnding = true;
        if (!isWin && !this.info.isUnlim) this.sound.play(SOUND_KEYS.DEFEAT, { volume: 0.5 });
        this.tutorial?.close(false);
        this.stats.hp = Phaser.Math.Clamp(this.player.currentHealth / this.player.maxHealth, 0, 1);
        this._resultLabel = {};
        StorageService.batch(() => {
            if (isWin) {
                this._successLevelComplete(this._resultLabel);
                if (this.isCampaign) {
                    const mask = earnedMask(this.info.index, this.stats, isWin);
                    this.stats.added = this.model.claimMission(this.info.index, mask);
                }
            } else this._failureLevelComplete(this._resultLabel);
        });
        this._groundMissileTargetMarks.setVisible(false);
        this._fadeMoscowAnthem(isWin);
        this._removeOverlaps();
        this._escort?.stop();
        this._f16Support?.stop(isWin && !!this._assaultCamera);
        if (this.sounds.assault) {
            const track = this.sounds.assault;
            this.tweens.killTweensOf(track);
            this.tweens.add({ targets: track, volume: 0, duration: TIMING.ASSAULT.musicFadeMs,
                onComplete: () => track.stop() });
        }
        if (this._airDefenseRun) {
            this._updateAirDefenseHud();
            this._airDefenseRun.stop();
        }
        this._player.stopControls();
        this.controls.releaseFire();
        this.skills.stop();
        this._enemies.stopSpawning();
        this._enemies.children.entries.forEach(enemy => enemy.stopTimer());

        if (isWin) {
            if (this._isMoscowMission && this._cityTexture) {
                this._moscowVictory = new MoscowVictory(this, this._background.sky.texture.key, this._cityTexture);
            }
            if (this._assaultCamera) {
                this._assaultCamera.transition(1, TIMING.ASSAULT.exitMs, () => this._showRoundResult(true));
                return;
            }
            const delay = this._moscowVictory ? TIMING.GAME_SCENE.MOSCOW_VICTORY_DISPLAY_MS : 1500;
            this.time.delayedCall(delay, () => this._showRoundResult(true));
        }
        else {
            this._showRoundResult(false);
        }
    }

    _fadeMoscowAnthem(isWin) {
        const anthem = this.sounds.moscowAnthem;
        if (!anthem) return;
        if (!anthem.isPlaying || !isWin) {
            anthem.stop();
            return;
        }
        this.tweens.add({
            targets: anthem, volume: 0, duration: TIMING.GAME_SCENE.MOSCOW_ANTHEM_FADE_MS,
            ease: 'Sine.Out', onComplete: () => anthem.stop(),
        });
    }

    _showRoundResult(isWin) {
        if (this._result) {
            return;
        }
        this._resultWon = isWin;
        if (!isWin) {
            this._playTransitionSound(SOUND_KEYS.LOSE);
        }
        this._result = this.add.container().setDepth(DEPTH_LAYERS.MAX);
        const backdrop = this.add.image(0, 0, isWin ? TEXTURE_KEYS.VICTORY_BG : TEXTURE_KEYS.BG);
        this._blackBG = this.add.rectangle(0, 0, 1, 1, isWin ? 0x112322 : 0x161b28, isWin ? 0.30 : 0.75).setInteractive();
        this._result.add([backdrop, this._blackBG]);
        this._resultArt = backdrop;
        this._resultFrame = this.add.graphics();
        const message = this.add.text(0, 0, '', {
            ...uiText(38, '#ffdf9e'), align: 'center', fontStyle: 'bold',
        }).setOrigin(0.5);
        const status = this.add.text(0, 0, this._getText(isWin ? 'RESULT_WIN' : 'RESULT_LOSE'),
            uiText(23, '#d9e0d4')).setOrigin(0.5);
        message.text = this._resultLabel.text;
        this._resultSummary = resultSummary(this);
        this._result.add([this._resultFrame, this._resultSummary, status, message]);
        this._resultStatus = status;
        this._resultMessage = message;
        this._resultActions = [];
        if (!this.info.isUnlim || !isWin) {
            this._resultActions.push(createButton(this, { x: 0, y: 0, width: 216, height: 84, fontSize: 27,
                text: this._getText('RESULT_RETRY'), canPress: () => this._resultReady && !this._resultLeaving, parent: this._result, variant: isWin ? 'secondary' : 'primary',
                onPress: () => this._leaveResult(true) }).root);
        }
        this._resultActions.push(createButton(this, { x: 0, y: 0, width: 216, height: 84, fontSize: 27,
            text: this._getText('RESULT_CONTINUE'), canPress: () => this._resultReady && !this._resultLeaving, parent: this._result, variant: isWin ? 'primary' : 'secondary',
            onPress: () => this._leaveResult() }).root);
        resizeOverlay(this._blackBG);
        this._layoutResult();
        this._result.setAlpha(0);
        if (isWin) {
            this._playVictorySound();
        }
        this.tweens.add({
            targets: this._result, alpha: 1, duration: TIMING.MISSION_RESULT.FADE_IN_MS, ease: 'Sine.Out',
            onComplete: () => {
                this._moscowVictory?.root.destroy();
                this._moscowVictory = null;
            },
        });
        this._resultActions.forEach(button => button.setAlpha(0));
        this.tweens.add({
            targets: this._resultActions, alpha: 1,
            delay: this.isCampaign ? TIMING.MISSION_RESULT.CAMPAIGN_ACTIONS_DELAY_MS : TIMING.MISSION_RESULT.ACTIONS_DELAY_MS,
            duration: TIMING.MISSION_RESULT.ACTIONS_FADE_MS, ease: 'Sine.Out', onComplete: () => { this._resultReady = true; },
        });
    }

    _playVictorySound() {
        if (this.sound.mute || this.sound.locked || !this.cache.audio.exists(SOUND_KEYS.WIN)) {
            return;
        }
        const sound = this.sound.add(SOUND_KEYS.WIN);
        if (!sound.play()) {
            sound.destroy();
            return;
        }
        this._victorySound = sound;
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sound.destroy());
    }

    _layoutResult() {
        const { width, height } = screenData;
        const x = width / 2;
        const y = height / 2;
        const h = this.isCampaign ? 548 : 394;
        const art = this._resultArt;
        art.setPosition(x, y).setScale(Math.max(width / art.width, height / art.height));
        if (!this._resultCard?.active) {
            this._resultCard = this.add.container();
            this._result.add(this._resultCard);
            this._resultCard.add([this._resultFrame, this._resultStatus, this._resultMessage,
                this._resultSummary, ...this._resultActions]);
        }
        this._resultCard.setPosition(x, y).setScale(Math.min(1, (width - 24) / 660, (height - 24) / h));
        const top = -h / 2;
        paintHudFrame(this._resultFrame.clear(), -330, top, 660, h);
        this._resultStatus.setPosition(0, top + 31);
        this._resultMessage.setPosition(0, top + 83).setWordWrapWidth(605);
        this._resultMessage.setScale(Math.min(1, 66 / this._resultMessage.height));
        this._resultSummary.setPosition(0, top + 150);
        this._resultActions.forEach((button, i, actions) =>
            button.setPosition((i - (actions.length - 1) / 2) * 246, h / 2 - 62));
    }

    _successLevelComplete(label) {
        if (this.info.isUnlim) {
            this._failureLevelComplete(label);
            label.text = this._getText(TEXT_KEYS.FINAL_TEXT_WIN);
            return;
        }
        label.text = this._getText(TEXT_KEYS.FINAL_TEXT_WIN);

        this.model.achievements.recordVictory(this._player.currentHealth, this._player.maxHealth);
        if (this.info.isDlc) {
            if (this._escort) {
                label.text = this._getText('ESCORT_WIN');
            } else if (this._airDefenseRun) {
                label.text = this._getText('AIR_DEFENSE_WIN');
                this._currentScore = Phaser.Math.Clamp(this.player.currentHealth / this.player.maxHealth * 100, 0, 100);
            }
            this.stats.added = this.model.finishVoices(this.info.index, this._currentScore, this._aircraftShotDown);
            return;
        }
        if (this.model.getLevelHiScore(this._currentLevelScene) < this._currentScore) {
            const hiScores = this.model.hiScores.split(LEVEL_HI_SCORES_SEPARATOR);
            hiScores[this._currentLevelScene - 1] = this._currentScore;
            this.model.setHiScores(hiScores.join());
        }

        if (this.model.currentLevelScene <= this._currentLevelScene) {
            this.model.increaseSceneLevel();
            if (this._currentLevelScene === CAMPAIGN_SKILL_MISSIONS[0] && this.model.canChooseCampaignSkillBranch) StorageService.set('branchOffer', true);
        }
    }

    _failureLevelComplete(label) {
        label.text = this._getText(this._escort?.integrity === 0 ? 'ESCORT_LOST' : TEXT_KEYS.FINAL_TEXT_LOSE);
        this.saveSurvivalResult();
    }

    saveSurvivalResult() {
        if (this.info.isUnlim) {
            this.model.recordSurvivalScore(this._currentScore);
        }
    }

    async _leaveResult(retry = false) {
        if (!this._resultReady || this._resultLeaving) {
            return;
        }
        this._resultLeaving = true;
        this._playClick();
        if (retry) {
            this.scene.restart(this.info);
            return;
        }
        if (this._resultWon) {
            await this._fadeVictoryResult();
            if (!this.sys.isActive() || !this._resultLeaving) {
                return;
            }
            if (this._isMoscowMission) {
                this.scene.start(SCENE_NAMES.CREDITS);
                return;
            }
        }
        if (StorageService.get('branchOffer') === 'true' && this.model.canChooseCampaignSkillBranch) {
            StorageService.remove('branchOffer');
            this.scene.start(SCENE_NAMES.UPGRADE, { showSkills: true, fromCampaign: !this.model.menuTour });
            return;
        }
        if (this.model.menuTour) {
            this.scene.start(SCENE_NAMES.MAIN_MENU);
            return;
        }
        this.scene.start(this.info?.isUnlim ? SCENE_NAMES.MAIN_MENU : SCENE_NAMES.CAMPAIGN, { voices: !!this.info.isDlc });
    }

    _fadeVictoryResult() {
        const duration = TIMING.GAME_SCENE.VICTORY_EXIT_MS;
        const sound = this._victorySound;
        if (sound?.isPlaying) {
            this.tweens.add({ targets: sound, volume: 0, duration, ease: 'Sine.Out' });
        }
        const camera = this.cameras.main;
        return new Promise(resolve => {
            camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, resolve);
            camera.fadeOut(duration);
        });
    }

    openPause() {
        if (this._roundEnding || !this.controls || this._openingPause) return;
        this._openingPause = true;
        this.events.once(Phaser.Scenes.Events.RESUME, () => { this._openingPause = false; });
        this.controls.resetInput();
        const sounds = this.sound.sounds.filter(sound => sound.isPlaying)
            .map(sound => ({ sound, volume: sound.currentConfig?.volume ?? sound.volume }));
        this.scene.launch(SCENE_NAMES.PAUSE, { sounds });
        this.scene.pause();
    }

    _createPauseButton() {
        this._openingPause = false;
        this._pauseButton = createButton(this, {
            x: screenData.left + 55, y: screenData.top + 55, width: 88, height: 88, text: '',
            canPress: () => !this._roundEnding,
            onPress: () => this.openPause(),
        });
        this._pauseButton.root.setDepth(DEPTH_LAYERS.UI).add(this.add.image(0, 0, TEXTURE_KEYS.PAUSE)
            .setDisplaySize(34, 34).setTintFill(0xf3eddd));
    }

    _createHealthBar(){
        this._healthBar = new HealthBar(this);
        this._healthBar.setDepth(DEPTH_LAYERS.UI);
        this._updateHealthBarPosition();
    }

    _updateHealthBarPosition() {
        const { left = 0, top = 0, scale = 1 } = this._assaultCamera ?? {};
        this._healthBar.setPosition((this._player.x - left) * scale,
            (this._player.y - top - this._player.displayHeight * 0.5) * scale);
        const bounds = this._healthBar.getBounds();
        const margin = 4;
        this._healthBar.x += Math.max(0, screenData.left + margin - bounds.left)
            - Math.max(0, bounds.right - screenData.right + margin);
    }

    _createExperienceHud() {
        this._experienceHud = new ExperienceHud(this, {
            progress: StorageService.batch(() => this.model.applyExperienceProgress()),
            multiplier: this.skills.experienceMultiplier,
            locale: languageCatalog.languages.find(language => language.id === this.model.lang)?.locale,
            words: this._translationTexts,
            onLevelUp: () => this.sounds.level_up.play({ volume: 0.5 }),
        });
    }

    _updateFPSDebugText(value) {
        if (!this.debugFPSText) {
            return;
        }

        if (Math.round(value) === this._lastFps) return;
        this._lastFps = Math.round(value);
        this.debugFPSText.text = this._getText('FPS_VALUE').replace('{value}', Math.round(value));
    }
}
