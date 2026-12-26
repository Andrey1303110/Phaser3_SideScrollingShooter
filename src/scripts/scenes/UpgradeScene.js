import { syncPreviewFlight } from './components/previewFlight';
import { createCrystal } from './components/crystal';
import { StorageService } from '../StorageService';
import { TIMING } from '../timing';
import { ANIMATION_KEYS, FRAME_KEYS, LIFECYCLE_EVENTS, STORAGE_KEYS, SOUND_KEYS, TEXTURE_KEYS, TEXT_KEYS } from '../identifiers';
import { DRAGON_EVOLUTION, F16_SUPPORT, SCENE_NAMES, UPGRADE_MULTIPLIER } from '../constants';
import { CommonScene } from './CommonScene';
import { delayInMSec, getSceneTexts, screenData } from '../Utils';
import { UI, createButton } from '../ui';
import { CAMPAIGN_SKILL_BRANCHES, CAMPAIGN_SKILL_MISSIONS } from '../campaignSkills';
import { coverSkillArt } from './components/CampaignSkillPreview';
import { CampaignSkillTree } from './components/CampaignSkillTree';
import { TREE_GOLD, TREE_TEXT, workshopStyle } from './components/workshopStyle';
import { dragonGrowthScale, FINAL_FORM } from '../dragonAppearance';
import { playDragonEvolution } from './components/dragonEvolution';
import { onViewportResize } from '../viewport';

const STATS = {
    health: TEXT_KEYS.HEALTH_TITLE, reload: TEXT_KEYS.RELOAD_TITLE,
    velocity: TEXT_KEYS.VELOCITY_TITLE, defense: TEXT_KEYS.DEFENSE_TITLE,
};

const UPGRADE_COLORS = {
    health: 0xee000d,
    reload: 0x9cdd05,
    velocity: 0xffdc45,
    defense: 0x46b3ec,
};

function shieldOutline(x, y, size) {
    return [[-0.95, -0.70], [0, -1], [0.95, -0.70], [0.8, 0.24],
        [0.36, 0.78], [0, 1.02], [-0.36, 0.78], [-0.8, 0.24]]
        .map(([dx, dy]) => ({ x: x + dx * size, y: y + dy * size }));
}

export class UpgradeScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.UPGRADE);
    }

    init(data = {}) {
        super.init();
        this._cooldown = false;
        this._showSkills = data.showSkills ?? (StorageService.get(STORAGE_KEYS.UPGRADE_TAB, 'stats') === 'skills');
        if (data.showSkills !== undefined) {
            this._rememberTab();
        }
        this._fromCampaign = Boolean(data.fromCampaign);
        this._skillTexts = getSceneTexts(this, 'Skills');
    }

    _rememberTab() {
        StorageService.set(STORAGE_KEYS.UPGRADE_TAB, this._showSkills ? 'skills' : 'stats');
    }

    create() {
        this.sounds = { upgrade: this.sound.add(SOUND_KEYS.UPGRADE), wings: this.sound.add(SOUND_KEYS.WINGS) };
        this.skillTree = new CampaignSkillTree(this, this._skillTexts, () => {
            this._render();
        });
        this._render();
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, () => this._render()));
    }

    _render() {
        this.sounds.wings.stop();
        this.tweens.killAll();
        // Destroy the active reveal so its texture swap completes even during a resize.
        this.children.getChildren().slice().reverse().forEach(child => child.destroy());
        this.achievementNoticeSlot = null;
        if (this._showSkills) {
            coverSkillArt(this, screenData.left, screenData.top, screenData.width, screenData.height).setTint(0xb4bdab);
        } else {
            this._createBg().disableInteractive();
        }
        this.add.rectangle(screenData.width / 2, screenData.height / 2,
            screenData.width, screenData.height, 0x0a1c20, this._showSkills ? 0.53 : 0.88);
        const u = Math.min(1.5, screenData.width / 800);
        this._interfaceScale = u;
        this._unit = u;
        this._style = workshopStyle(this, u, this._interfaceScale);
        const singleRow = screenData.width / u >= 760;
        const headerHeight = this._createHeader(singleRow);
        const top = screenData.top + headerHeight + 11 * u;
        if (this._showSkills) {
            this.skillTree.render(top, u, this._style);
        }
        else {
            this._renderStats(top);
        }
    }

    get showingEvolution() {
        return !this._showSkills && this._player?.active && !this._player.visible;
    }

    _createHeader(singleRow) {
        const u = this._unit;
        const backSize = 60 * u;
        const tabHeight = 49 * u;
        const headerY = screenData.top + 34 * u;
        const backBottom = headerY + backSize / 2;
        const tabY = singleRow ? headerY : backBottom + 8 * u + tabHeight / 2;
        const headerHeight = Math.max(backBottom, tabY + tabHeight / 2) - screenData.top + 8 * u;
        this.add.graphics().fillStyle(0x0c1b1c, 0.88)
            .fillRect(screenData.left, screenData.top, screenData.width, headerHeight)
            .lineStyle(u, TREE_GOLD, 0.24)
            .lineBetween(screenData.left + 14 * u, screenData.top + headerHeight, screenData.right - 14 * u, screenData.top + headerHeight);
        this._createReturnButton({ x: screenData.left + 34 * u, y: headerY, size: backSize });
        this._backButton.icon.setTintFill(TREE_GOLD);
        this.add.text(screenData.left + 68 * u, headerY,
            this._getText(TEXT_KEYS.TITLE), this._style.title(30, TREE_TEXT)).setOrigin(0, 0.5);
        this._moneyValueText = this.add.text(screenData.right - 16 * u, headerY,
            String(this.model.money), this._style.text(UI.type.button, UI.colors.accent)).setOrigin(1, 0.5);
        this._moneyIcon = createCrystal(this, this._moneyValueText.getBounds().left - 16 * u,
            headerY, 18 * u);
        const tabWidth = Math.min(176 * u, (screenData.width - 40 * u) / 2);
        [this._skillTexts.STATS, this._skillTexts.TREE].forEach((label, index) => {
            const showSkills = index === 1;
            this._style.button({
                x: screenData.left + (singleRow ? 242 : 16) * u + (tabWidth + 8 * u) * index + tabWidth / 2,
                y: tabY, width: tabWidth, height: tabHeight, text: label,
                color: TREE_GOLD, selected: this._showSkills === showSkills,
                pulse: showSkills && !this._showSkills && this.model.canChooseCampaignSkillBranch,
                onPress: () => {
                    if (this._showSkills === showSkills) {
                        return;
                    }
                    this._showSkills = showSkills;
                    this._rememberTab();
                    this.skillTree.confirming = false;
                    this._playClick();
                    this._render();
                },
            });
        });
        return headerHeight;
    }

    _onReturnButtonClick() {
        this._playClick();
        this.scene.start(this._fromCampaign ? SCENE_NAMES.CAMPAIGN : SCENE_NAMES.MAIN_MENU);
    }

    _renderStats(top) {
        const u = this._unit;
        const compact = screenData.height / u <= 360;
        const left = screenData.left + screenData.width * 0.37;
        const width = screenData.right - left - 16 * u;
        const gap = (compact ? 4 : 8) * u;
        const bottomSpace = (compact ? 37 : 49) * u;
        const height = (screenData.bottom - top - bottomSpace - gap * 4) / 5;
        const iconSize = Math.min(44 * u, height * 0.62);
        const textX = left + 16 * u + iconSize + 10 * u;
        const buttonWidth = Math.min(width * 0.30, 126 * u);
        const buttonHeight = Math.min(66 * u, height * 0.82);
        this.buttons = {};
        this.statsText = {};
        this._upgradeEffects = {};
        const layout = { top, left, width, height, gap, iconSize, textX, buttonWidth, buttonHeight };
        Object.entries(STATS).forEach(([key, title], index) => this._renderStatRow(key, title, index, layout));
        this.achievementNoticeSlot = { left: screenData.left + 12 * u, right: left - 12 * u,
            bottom: screenData.bottom - bottomSpace };
        this._renderF16Support(layout);
        this._renderDragonPreview(top, left, height * 5 + gap * 4);
        this._renderUpgradeHint();
        this._refresh();
    }

    _renderF16Support({ top, left, width, height, gap, textX, buttonWidth, buttonHeight }) {
        const u = this._unit;
        const y = top + Object.keys(STATS).length * (height + gap);
        const unlocked = this.model.isF16SupportUnlocked;
        const owned = this.model.hasF16Support;
        this.add.graphics().fillStyle(UI.colors.panel).lineStyle(u, 0x78cde7, 0.8)
            .fillRoundedRect(left, y, width, height, UI.radius * u)
            .strokeRoundedRect(left, y, width, height, UI.radius * u);
        for (const side of [-1, 1]) {
            const x = (left + textX) / 2 - side * (textX - left) * 0.08;
            const targetY = y + height * (0.5 + side * 0.19);
            const jet = this.add.image(x, targetY, TEXTURE_KEYS.ALLIED_F16);
            jet.setScale(Math.min((textX - left) * 0.74 / jet.width, height * 0.36 / jet.height));
            if (this._launchPair) {
                jet.setPosition(left - jet.displayWidth, targetY + side * height * 0.2).setAlpha(0);
                this.tweens.add({ targets: jet, x, y: targetY, alpha: 1,
                    delay: side > 0 ? 140 : 0, duration: 580, ease: 'Cubic.Out' });
            }
        }
        this._launchPair = false;
        const textWidth = left + width - buttonWidth - 18 * u - textX;
        const title = this.add.text(textX, y + height * 0.27, this._getText('F16_TITLE'),
            this._style.text(UI.type.body)).setOrigin(0, 0.5);
        title.setScale(Math.min(1, textWidth / title.width));
        const availability = this._getText('F16_AVAILABILITY')
            .replace('{first}', F16_SUPPORT.firstMission).replace('{last}', F16_SUPPORT.lastMission);
        const description = unlocked || owned ? availability
            : this._getText('F16_BUY_FROM').replace('{purchase}', F16_SUPPORT.purchaseMission) + '\n' + availability;
        const detail = this.add.text(textX, y + height * 0.67, description, {
            ...this._style.text(UI.type.caption, UI.colors.muted), wordWrap: { width: textWidth },
        }).setOrigin(0, 0.5);
        detail.setScale(Math.min(1, height * 0.49 / detail.height));
        const x = left + width - 8 * u - buttonWidth / 2;
        const button = createButton(this, {
            x, y: y + height / 2, width: buttonWidth, height: buttonHeight,
            variant: 'primary', fontSize: 21 * this._interfaceScale,
            text: owned ? this._getText('F16_OWNED') : String(F16_SUPPORT.price),
            onPress: () => {
                if (this.model.buyF16Support()) {
                    this._launchPair = true;
                    this.sounds.upgrade.play({ volume: 0.10 });
                    this._render();
                }
            },
        });
        this._f16Button = button;
        if (!owned) {
            const size = Math.min(34 * u, buttonHeight * 0.8, buttonWidth * 0.4);
            const gap = 3 * u;
            button.label.x = (size + gap) / 2;
            button.root.add(createCrystal(this, -(button.label.width + gap) / 2, 0, size));
        }
    }

    _renderStatRow(key, title, index, layout) {
        const u = this._unit;
        const { top, left, width, height, gap, iconSize, textX, buttonWidth, buttonHeight } = layout;
        const y = top + index * (height + gap);
        const panel = this.add.graphics().fillStyle(UI.colors.panel).lineStyle(u, UI.colors.border, 0.8);
        panel.fillRoundedRect(left, y, width, height, UI.radius * u)
            .strokeRoundedRect(left, y, width, height, UI.radius * u);
        const color = UPGRADE_COLORS[key];
        const highlight = this.add.graphics().fillStyle(color, 0.3).lineStyle(3 * u, color)
            .fillRoundedRect(left, y, width, height, UI.radius * u)
            .strokeRoundedRect(left, y, width, height, UI.radius * u).setAlpha(0);
        const iconX = left + 12 * u + iconSize / 2;
        const iconY = y + height / 2;
        const icon = this._createUpgradeIcon(key, iconX, iconY, iconSize, color);
        this._upgradeEffects[key] = { highlight, icon };
        const textWidth = left + width - buttonWidth - 18 * u - textX;
        const name = this.add.text(textX, y + height / 2 - 10 * u, this._getText(title),
            this._style.text(UI.type.body)).setOrigin(0, 0.5);
        name.setScale(Math.min(1, textWidth / name.width));
        this.statsText[key] = this.add.text(textX, y + height / 2 + 11 * u, '', this._style.text(UI.type.caption, UI.colors.muted)).setOrigin(0, 0.5);
        const button = createButton(this, {
            x: left + width - 8 * u - buttonWidth / 2, y: y + height / 2, width: buttonWidth, height: buttonHeight,
            fontSize: 21 * this._interfaceScale, text: '',
            variant: 'primary', onPress: () => this._upgrade(key),
        });
        button.crystals = this.add.container();
        button.statTextWidth = textWidth;
        button.root.add(button.crystals);
        this.buttons[key] = button;
    }

    _createUpgradeIcon(key, x, y, size, color) {
        const root = this.add.container(x, y);
        const g = this.add.graphics();
        const r = size * 0.49;
        const frame = [new Phaser.Math.Vector2(0, -r), new Phaser.Math.Vector2(r * 0.88, -r * 0.58),
            new Phaser.Math.Vector2(r * 0.88, r * 0.58), new Phaser.Math.Vector2(0, r),
            new Phaser.Math.Vector2(-r * 0.88, r * 0.58), new Phaser.Math.Vector2(-r * 0.88, -r * 0.58)];
        g.fillStyle(0x101c23).fillPoints(frame, true)
            .lineStyle(1.5, 0x786752).strokePoints(frame, true);
        g.fillStyle(color, 0.19).fillCircle(0, 0, r * 0.71)
            .lineStyle(1, color, 0.65).strokeCircle(0, 0, r * 0.72);
        const ink = 0xffecd0;
        const a = r * 0.51;
        g.fillStyle(ink).lineStyle(Math.max(1.8, r * 0.13), ink);
        if (key === 'health') {
            g.fillRect(-a / 3, -a, a * 2 / 3, a * 2).fillRect(-a, -a / 3, a * 2, a * 2 / 3);
        } else if (key === 'reload') {
            g.beginPath().arc(0, 0, a, -1.3, 3.9).strokePath();
            g.fillTriangle(-a * 0.98, -a * 0.06, -a * 0.94, -a * 0.94, -a * 0.18, -a * 0.54);
        } else if (key === 'velocity') {
            g.strokePoints([new Phaser.Math.Vector2(-a, -a), new Phaser.Math.Vector2(-a * 0.15, 0),
                new Phaser.Math.Vector2(-a, a)]);
            g.fillTriangle(-a * 0.22, -a, a, 0, -a * 0.22, a);
        } else {
            g.fillStyle(color, 0.46).fillPoints(shieldOutline(0, 0, a), true)
                .strokePoints(shieldOutline(0, 0, a), true)
                .lineBetween(0, -a * 0.47, 0, a * 0.45);
        }
        return root.add(g);
    }

    _renderDragonPreview(top, left, statsHeight) {
        const u = this._unit;
        const areaWidth = left - screenData.left - 32 * u;
        const x = screenData.left + 16 * u + areaWidth / 2;
        const y = top + statsHeight * 0.25;
        if (!this.anims.exists(ANIMATION_KEYS.MENU_FLY)) {
            this.anims.create({ key: ANIMATION_KEYS.MENU_FLY, frames: this.anims.generateFrameNames(TEXTURE_KEYS.DRAGON,
                { prefix: TEXTURE_KEYS.DRAGON, start: 1, end: 12 }), frameRate: TIMING.UPGRADE_SCENE.RENDER_FRAME_RATE_FPS, repeat: -1 });
        }
        this._player = this.add.sprite(x, y, TEXTURE_KEYS.DRAGON, FRAME_KEYS.DRAGON1)
            .play(ANIMATION_KEYS.MENU_FLY);
        this._dragonBaseScale = Math.min(306 / this._player.width, areaWidth / this._player.width,
            statsHeight * 0.42 / this._player.height);
        this._player.setScale(this._dragonBaseScale * dragonGrowthScale(this.model.dragonAge));
        syncPreviewFlight(this._player, y, 7 * u, this.sounds.wings, 0.04);
        this._evolution = this.add.container(x, top + statsHeight * 0.47);
        this._previewSpace = { width: areaWidth, height: statsHeight * 0.5 };
        this._showEvolution();
    }

    _showEvolution() {
        const root = this._evolution;
        root.removeAll(true);
        const { width, height } = this._previewSpace;
        const age = this.model.dragonAge;
        const next = (age + 1) * DRAGON_EVOLUTION.levelsPerStage;
        const title = age >= FINAL_FORM ? this._getText('EVOLUTION_FINAL')
            : this._getText('EVOLUTION_NEXT').replace('{level}', next);
        const label = (text, y, size, color, maxHeight = height * 0.15) => {
            const item = this.add.text(0, y, text, { ...this._style.text(size, color), align: 'center' }).setOrigin(0.5);
            item.setScale(Math.min(1, width / item.width, maxHeight / item.height));
            root.add(item);
        };
        label(title, height * 0.08, 18, UI.colors.accent);
        const bonus = Math.round((this.model.dragonEvolutionMultiplier - 1) * 100);
        label(this._getText('EVOLUTION_BONUS').replace('{bonus}', bonus)
            .replace('{step}', DRAGON_EVOLUTION.bonusPercentPerStage)
            .replace('{levels}', DRAGON_EVOLUTION.levelsPerStage)
            .replace(' · ', '\n'), height * 0.28, 20, '#c3d6d2', height * 0.23);
        if (age < FINAL_FORM) {
            const preview = this.add.sprite(0, height * 0.535, TEXTURE_KEYS.DRAGON_FORMS, 'age' + (age + 1) + '-1');
            preview.setScale(Math.min(height * 0.25 / preview.height, width / preview.width)).setAlpha(0.72);
            preview.play({ key: this._previewAnim(age + 1), repeat: -1 });
            root.add(preview);
            const names = this._getText('EVOLUTION_STATS');
            const requirements = Object.keys(STATS).map((key, i) => {
                const missing = next - this.model.currentUpgradableStats[key];
                const text = missing > 0 ? names[i] + ' +' + missing : names[i];
                return this.add.text(0, 0, text, this._style.text(17, missing > 0 ? '#c3d6d2' : '#82ed9c'))
                    .setOrigin(0, 0.5);
            });
            for (let i = 0; i < requirements.length; i += 2) {
                const dot = this.add.text(0, 0, '   ·   ', this._style.text(17, '#91aaa5')).setOrigin(0, 0.5);
                const row = [requirements[i], dot, requirements[i + 1]];
                const rowWidth = row.reduce((sum, item) => sum + item.width, 0);
                const scale = Math.min(1, width / rowWidth, height * 0.15 / Math.max(...row.map(item => item.height)));
                let x = -rowWidth * scale / 2;
                for (const item of row) {
                    item.setScale(scale).setPosition(x, height * (i === 0 ? 0.75 : 0.91));
                    root.add(item);
                    x += item.displayWidth;
                }
            }
        } else {
            const summary = this._getSkillSummary();
            if (!summary) return;
            const skills = this.add.text(0, height * 0.66, summary, {
                ...this._style.text(18, '#d4e6df'), align: 'center', lineSpacing: 4,
                wordWrap: { width },
            }).setOrigin(0.5);
            skills.setScale(Math.min(1, width / skills.width, height * 0.49 / skills.height));
            root.add(skills);
        }
    }

    _previewAnim(age) {
        const key = 'preview-age-' + age;
        if (!this.anims.exists(key)) this.anims.create({ key, frameRate: 12,
            frames: this.anims.generateFrameNames(TEXTURE_KEYS.DRAGON_FORMS, { prefix: 'age' + age + '-', start: 1, end: 12 }) });
        return key;
    }

    _showPurchase(cost) {
        this._showEvolution();
        const debit = this.add.text(this._moneyValueText.x, this._moneyValueText.y, '−' + cost,
            this._style.text(19, '#ffba92')).setOrigin(1, 0).setDepth(5);
        this.tweens.add({ targets: debit, y: debit.y + 52, alpha: 0, duration: 850, onComplete: () => debit.destroy() });
    }

    _getSkillSummary() {
        const texts = this._skillTexts;
        const tier = this.model.campaignSkillTier;
        if (!tier) {
            return texts.BRANCH_REWARD + '\n' + texts.AFTER_LEVEL.replace('{level}', CAMPAIGN_SKILL_MISSIONS[0]);
        }
        const branch = CAMPAIGN_SKILL_BRANCHES[this.model.campaignSkillBranch];
        if (!branch) {
            return '';
        }

        const active = branch.skills.slice(0, tier).map(skill => '• ' + texts[skill]);
        return [texts.ACTIVE + ':', ...active].join('\n');
    }

    _renderUpgradeHint() {
        const u = this._unit;
        this.add.text((screenData.left + screenData.right) / 2, screenData.bottom - 16 * u,
            this._getText(TEXT_KEYS.BOTTOM_DESCRIPTION).replace('{percent}', UPGRADE_MULTIPLIER * 100),
            { ...this._style.text(UI.type.caption, UI.colors.muted), align: 'center',
                wordWrap: { width: screenData.width - 32 * u } }).setOrigin(0.5, 1);
    }

    _formatAbilityValue(key, value) {
        return key === 'defense' ? `${+(value * 100).toFixed(1)}%` : +value.toFixed(1);
    }

    _refresh() {
        const u = this._unit;
        this._moneyValueText.setText(String(this.model.money));
        this._f16Button.setEnabled(this.model.isF16SupportUnlocked && !this.model.hasF16Support
            && this.model.money >= F16_SUPPORT.price && !this._cooldown);
        this._moneyIcon.x = this._moneyValueText.getBounds().left - 16 * u;
        for (const key of Object.keys(STATS)) {
            const level = this.model.currentUpgradableStats[key];
            const button = this.buttons[key];
            const cost = this.model.upgradeCost(key);
            if (button.cost !== cost) {
                this._drawUpgradeCost(button, cost);
            }
            button.active = level < 500 && !this._cooldown && this.model.money >= button.cost;
            button.clicked = this._cooldown;
            button.setEnabled(button.active);
            const current = this._formatAbilityValue(key, this.model.getAbilityValue(key));
            const next = this._formatAbilityValue(key, this.model.getUpgradedAbilityValue(key));
            const label = this.statsText[key].setText(`${current} → ${next} · ${this._getText(TEXT_KEYS.LEVEL_TEXT).trim()} ${level}`);
            label.setScale(Math.min(1, button.statTextWidth / label.width));
        }
    }

    _drawUpgradeCost(button, cost) {
        const u = this._unit;
        button.crystals.removeAll(true);
        const width = button.hitArea.width * 0.88;
        const height = button.hitArea.height * 0.8;
        const columns = Math.min(cost, Math.ceil(Math.sqrt(cost * width / height)));
        const rows = Math.ceil(cost / columns);
        const size = Math.min(width / columns, height / rows, 34 * u);
        for (let i = 0; i < cost; i++) {
            const row = Math.floor(i / columns);
            const rowCount = Math.min(columns, cost - row * columns);
            const x = (i % columns - (rowCount - 1) / 2) * size;
            const y = (row - (rows - 1) / 2) * size;
            button.crystals.add(createCrystal(this, x, y, size));
        }
        button.cost = cost;
    }

    async _upgrade(key) {
        const button = this.buttons[key];
        if (!button.active || this._cooldown) {
            return;
        }
        const previousAge = this.model.dragonAge;
        if (!this.model.purchaseUpgrade(key)) {
            return;
        }
        this._showPurchase(button.cost);
        this._cooldown = true;
        this.sounds.upgrade.play({ volume: 0.10 });
        this._refresh();
        if (this.model.dragonAge > previousAge) {
            const scale = this._dragonBaseScale * dragonGrowthScale(this.model.dragonAge);
            const title = this.model.dragonAge > FINAL_FORM ? 'EVOLUTION_POWER' :
                this.model.dragonAge === FINAL_FORM ? 'EVOLUTION_FINAL' : 'EVOLUTION_UNLOCKED';
            const bonus = this._getText('EVOLUTION_GAIN').replace('{step}', DRAGON_EVOLUTION.bonusPercentPerStage);
            await playDragonEvolution(this, this._player, scale, Object.values(UPGRADE_COLORS), this._getText(title), bonus);
            if (!this.sys.isActive()) return;
        } else {
            this._playUpgradeEffect(key);
            await delayInMSec(this, TIMING.UPGRADE_SCENE.UPGRADE_DELAY_MS);
        }
        this._cooldown = false;
        if (!this._showSkills) {
            this._refresh();
        }
    }

    _playUpgradeEffect(key) {
        const u = this._unit;
        const { highlight, icon } = this._upgradeEffects[key];
        const color = UPGRADE_COLORS[key];
        const textColor = '#' + color.toString(16).padStart(6, '0');
        const stats = this.statsText[key];
        const pulseDuration = TIMING.UPGRADE_SCENE.UPGRADE_DURATION_MS;
        const effectDuration = TIMING.UPGRADE_SCENE.EFFECT_DURATION_MS;
        this.tweens.add({ targets: highlight, alpha: { from: 1, to: 0 },
            duration: effectDuration, ease: 'Sine.In' });
        this.tweens.add({ targets: icon, scaleX: icon.scaleX * 1.25, scaleY: icon.scaleY * 1.25,
            duration: pulseDuration, yoyo: true, ease: 'Sine.InOut' });
        stats.setColor(textColor);
        this.tweens.add({ targets: stats, alpha: { from: 0.75, to: 1 }, duration: effectDuration,
            onComplete: () => stats.setColor(UI.colors.muted) });

        const start = icon.getWorldTransformMatrix();
        for (let i = 0; i < 12; i++) {
            const spark = this.add.circle(start.tx, start.ty, (2 + i % 3) * u, i % 3 ? 0xffdc84 : color).setDepth(6);
            const arc = (i % 2 ? 1 : -1) * (22 + i * 4) * u;
            this.tweens.addCounter({
                from: 0, to: 1, duration: 380, delay: i * 15, ease: 'Sine.InOut',
                onUpdate: tween => {
                    const t = tween.getValue();
                    spark.setPosition(start.tx + (this._player.x - start.tx) * t,
                        start.ty + (this._player.y - start.ty) * t + arc * Math.sin(Math.PI * t));
                    spark.setAlpha(1 - t ** 5);
                },
                onComplete: () => spark.destroy(),
            });
        }
        this.tweens.add({ targets: this._player, delay: 300, scaleX: this._player.scaleX * 1.08,
            scaleY: this._player.scaleY * 1.08, duration: pulseDuration, yoyo: true, ease: 'Sine.InOut' });
        const x = this._player.x;
        const y = this._player.y;
        const radius = Math.min(72 * u, this._player.displayWidth * 0.45);
        this.time.delayedCall(330, () => this._drawUpgradeBurst(key, x, y, radius, color, 390, u));
    }

    _drawUpgradeBurst(key, x, y, radius, color, duration, unit) {
        const layer = this.add.graphics().setDepth(2);
        const effect = { phase: 0 };
        const draw = () => {
            const t = effect.phase;
            const alpha = (1 - t) ** 1.2;
            const size = radius * (0.45 + t * 1.2);
            layer.clear().lineStyle(3 * unit, color, alpha).fillStyle(color, alpha * 0.72);
            if (key === 'health') {
                for (let index = 0; index < 6; index++) {
                    const px = x + Math.cos(index * Math.PI / 3) * size;
                    const py = y + Math.sin(index * Math.PI / 3) * size * 0.66 - t * radius / 3;
                    layer.lineBetween(px - 5 * unit, py, px + 5 * unit, py)
                        .lineBetween(px, py - 5 * unit, px, py + 5 * unit);
                }
            } else if (key === 'reload') {
                for (const side of [0, Math.PI]) {
                    const angle = t * Math.PI * 2 + side;
                    layer.beginPath().arc(x, y, size, angle, angle + 1.5).strokePath();
                }
            } else if (key === 'velocity') {
                for (let index = -2; index <= 2; index++) {
                    const py = y + index * 11 * unit;
                    layer.lineBetween(x - size * 1.8, py, x + size * (1 - Math.abs(index) * 0.23), py);
                }
            } else {
                layer.strokePoints(shieldOutline(x, y, size), true)
                    .lineStyle(unit, color, alpha * 0.5)
                    .strokePoints(shieldOutline(x, y, size * 0.84), true);
            }
        };
        draw();
        this.tweens.add({ targets: effect, phase: 1, duration, ease: 'Cubic.Out',
            onUpdate: draw, onComplete: () => layer.destroy() });
    }
}
