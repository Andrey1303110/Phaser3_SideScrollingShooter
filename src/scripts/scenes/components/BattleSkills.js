import { BRANCH, CAMPAIGN_SKILL_BALANCE as SKILLS, DLC_SKILL_TIER } from '../../campaignSkills';
import { DEPTH_LAYERS } from '../../constants';
import { SOUND_KEYS } from '../../identifiers';
import { createSkillBeam, dragonMouth, playLifeDrain, playSkillPulse, poseSkillBeam, skillImage } from '../../skillEffects';
import { UI, uiText } from '../../ui';
import { getSceneTexts, screenData } from '../../Utils';

export class BattleSkills {
    constructor(scene, healthBar, { canFire, hitWithBeam, hitWithStorm, offenseEnabled = true }) {
        this.scene = scene;
        this.player = scene.player;
        this.healthBar = healthBar;
        this.canFire = canFire;
        this.hitWithBeam = hitWithBeam;
        this.hitWithStorm = hitWithStorm;
        const branch = scene.model.campaignSkillBranch;
        const tier = scene.model.campaignSkillTier;
        this.fireTier = branch === BRANCH.FIRE ? tier : 0;
        this.survivalTier = branch === BRANCH.SURVIVAL ? tier : 0;
        this._vampirismKills = 0;
        this._shield = null;
        this._beamTimer = null;
        this._stormTimer = null;
        this._createHud(offenseEnabled);
    }

    get experienceMultiplier() {
        return this.survivalTier >= 3 ? SKILLS.experienceMultiplier : 1;
    }

    blockHit() {
        if (!this._shield?.visible) {
            return false;
        }
        this._shield.setVisible(false);
        this._shieldTimer = this.scene.time.delayedCall(SKILLS.shieldRechargeMs, () => {
            this._shieldTimer = null;
            if (!this.player.active || !this._shield.active) return;
            const shield = this._shield.setVisible(true);
            this.scene.tweens.add({
                targets: shield, duration: 320, ease: 'Back.Out',
                scaleX: { from: shield.scaleX * 0.5, to: shield.scaleX },
                scaleY: { from: shield.scaleY * 0.5, to: shield.scaleY },
            });
        });
        this.scene.sound.play(SOUND_KEYS.SHIELD_BREAK, { volume: 0.52 });
        const player = this.player;
        playSkillPulse(this.scene, 'shatter', player.x, player.y, player.displayWidth * 1.28, SKILLS.healFadeMs, DEPTH_LAYERS.DEFAULT);
        return true;
    }

    _createHud(offenseEnabled) {
        this._skillTexts = getSceneTexts(this.scene, 'Skills');
        this._skillHud = null;
        if (this.survivalTier > 0) {
            this._createShield();
        }
        if (offenseEnabled && this.fireTier >= 3) {
            this._beamTimer = this.scene.time.addEvent({
                delay: SKILLS.beamIntervalMs,
                loop: true,
                callback: () => this.fireBeam(),
            });
        }
        if (offenseEnabled && this.survivalTier >= DLC_SKILL_TIER) {
            this._stormTimer = this.scene.time.addEvent({
                delay: SKILLS.stormIntervalMs,
                loop: true,
                callback: () => {
                    if (this.canFire() && this.player.active) {
                        this.hitWithStorm(this.player.x, this.player.y);
                    }
                },
            });
        }
        if (this._beamTimer || this._shield) {
            this._skillHud = this.scene.add.text(0, 0, '',
                uiText(UI.type.caption, UI.colors.accent)
            ).setOrigin(0.5, 1).setDepth(DEPTH_LAYERS.UI);
            this.update();
        }
    }

    _createShield() {
        const shield = skillImage(this.scene, 'shield').setPosition(this.player.x, this.player.y)
            .setDisplaySize(this.player.displayWidth * 1.22 + 12, this.player.displayHeight * 1.25 + 10)
            .setDepth(DEPTH_LAYERS.DEFAULT).setAlpha(0.94);
        this.scene.tweens.add({ targets: shield, alpha: 0.74, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this._shield = shield;
        this.player.once(Phaser.GameObjects.Events.DESTROY, () => shield.destroy());
    }

    layout(bottom = screenData.bottom - 16) {
        this._skillHud?.setPosition(screenData.width / 2, bottom);
    }

    stop() {
        this._shieldTimer?.remove();
        this._beamTimer?.remove();
        this._stormTimer?.remove();
    }

    update() {
        this._shield?.setPosition(this.player.x, this.player.y);
        if (!this._skillHud) {
            return;
        }
        const labels = [];
        if (this._shieldTimer) {
            labels.push(this._skillTexts.SHIELD_TIMER.replace('{seconds}', Math.ceil(this._shieldTimer.getRemaining() / 1000)));
        }
        if (this._beamTimer) {
            labels.push(this._skillTexts.BEAM_TIMER.replace('{seconds}', Math.ceil(this._beamTimer.getRemaining() / 1000)));
        }
        if (this._stormTimer) {
            labels.push(this._skillTexts.STORM_TIMER.replace('{seconds}', Math.ceil(this._stormTimer.getRemaining() / 1000)));
        }
        if (this.survivalTier >= 2) {
            labels.push(this._skillTexts.VAMPIRISM_COUNTER.replace('{count}', this._vampirismKills).replace('{total}', SKILLS.vampirismKills));
        }
        if (this.survivalTier >= 3) {
            labels.push(this._skillTexts.XP_SHORT + ' ×2');
        }
        this._skillHud.setText(labels.join('   ·   '));
        this._skillHud.setScale(Math.min(1, (screenData.width - 32) / Math.max(1, this._skillHud.width)));
    }

    recordKill({ x, y }) {
        if (this.survivalTier < 2) {
            return;
        }
        if (++this._vampirismKills < SKILLS.vampirismKills) {
            return;
        }
        this._vampirismKills = 0;
        const player = this.player;
        if (player.currentHealth >= player.maxHealth) {
            return;
        }
        player.currentHealth = Math.min(player.maxHealth, player.currentHealth + player.maxHealth * SKILLS.vampirismHealFraction);
        this.healthBar.updateHealthBar(true);
        this.scene.sound.play(SOUND_KEYS.VAMPIRISM_HEAL, { volume: 0.28 });
        playLifeDrain(this.scene, x, y, player, 520, DEPTH_LAYERS.DEFAULT);
    }

    fireBeam() {
        if (!this.canFire() || !this.player.active) {
            return;
        }
        const { x, y } = dragonMouth(this.player);
        const width = this.scene.cameras.main.worldView.right - x;
        if (width <= 0) {
            return;
        }
        const band = new Phaser.Geom.Rectangle(x, y - SKILLS.beamWidth / 2, width, SKILLS.beamWidth);
        this._animateBeam();
        this.hitWithBeam(band, { x, y });
    }

    _animateBeam() {
        const beam = createSkillBeam(this.scene).setDepth(this.player.depth - 0.1);
        const state = { progress: 0 };
        const draw = () => {
            if (!this.player.active) {
                beam.setVisible(false);
                return;
            }
            const mouth = dragonMouth(this.player);
            const width = this.scene.cameras.main.worldView.right - mouth.x;
            poseSkillBeam(beam, mouth.x, mouth.y, width, SKILLS.beamWidth, 1 - state.progress);
        };
        draw();
        this.scene.sound.play(SOUND_KEYS.DRAGON_FIRE_BEAM, { volume: 0.52 });
        this.scene.tweens.add({ targets: state, progress: 1, duration: SKILLS.beamFadeMs,
            onUpdate: draw, onComplete: () => beam.destroy() });
    }
}
