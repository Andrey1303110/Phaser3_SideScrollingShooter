import { StorageService } from '../StorageService';
import { createCrystal } from './components/crystal';
import { ACHIEVEMENTS } from '../achievements';
import { CAMPAIGN_SKILL_BRANCHES } from '../campaignSkills';
import { DLC_LEVELS, SCENE_NAMES } from '../constants';
import { LIFECYCLE_EVENTS, SOUND_KEYS } from '../identifiers';
import { getSceneTexts, screenData } from '../Utils';
import { UI, createButton, createPageArrow, uiText } from '../ui';
import { CommonScene } from './CommonScene';
import { drawAchievementArt } from './components/achievementArt';
import { onViewportResize } from '../viewport';

const TUTORIAL_KEY = "achievements.tutorialSeen";
const allGroups = [...new Set(ACHIEVEMENTS.map(entry => entry.group))];

export class AchievementsScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.ACHIEVEMENTS);
    }

    create() {
        this.group = allGroups[0];
        this.page = 0;
        this.showTutorial = !StorageService.get(TUTORIAL_KEY, false);
        this.renderBook();
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, () => this.renderBook()));
    }

    renderBook() {
        this.tweens.killAll();
        this.children.removeAll(true);
        this._createBg();
        const { top, left, width, height } = screenData;
        this.add.rectangle(left, top, width, height, 0x0e2423, 0.79).setOrigin(0);
        this._createReturnButton({ size: 66, y: top + 44 });
        const boardWidth = Math.min(1020, width - 36);
        const boardLeft = left + (width - boardWidth) / 2;
        this._drawBookHeader(boardLeft, boardWidth);
        this._drawBookTabs(boardLeft, boardWidth);
        const { pages, entries, perPage } = this._drawBookPage(boardLeft, boardWidth);
        if (pages > 1) {
            this._drawPageNavigation(pages, entries, perPage);
        }
        if (this.showTutorial) {
            this._drawTutorial();
        }
    }

    _drawTutorial() {
        const { width, height } = screenData;
        const center = width / 2;
        const y = height / 2;
        const panel = Math.min(670, width - 48);
        const words = this._translationTexts;
        this.add.rectangle(center, y, width, height, 0x071517, 0.78).setInteractive();
        this.add.rectangle(center, y, panel, 300, UI.colors.panel).setStrokeStyle(2, 0xd0a965);
        this.add.text(center, y - 100, words.title, uiText(29, UI.colors.accent)).setOrigin(0.5);
        this.add.text(center, y - 13, words.tutorial, {
            ...uiText(28), align: 'center', wordWrap: { width: panel - 48 },
        }).setOrigin(0.5);
        createButton(this, { x: center, y: y + 99, width: 210, height: 82, text: words.tutorialDone,
            variant: 'primary', onPress: () => {
                StorageService.set(TUTORIAL_KEY, 'true');
                this.showTutorial = false;
                this.renderBook();
            } });
    }

    _drawBookHeader(boardLeft, boardWidth) {
        const { root: back } = this._backButton;
        const words = this._translationTexts;
        const book = this.model.achievements;
        const visible = ACHIEVEMENTS.filter(entry => book.visibleEntry(entry));
        this._bookTitle = this.add.text(Math.max(back.x + 52, boardLeft), back.y, words.title,
            { ...uiText(26), fontStyle: 'bold' }).setOrigin(0, 0.5);
        this._bookTitle.setScale(Math.min(1, boardWidth * 0.38 / this._bookTitle.width));
        this._wallet = this.add.text(boardLeft + boardWidth, back.y, String(this.model.money),
            { ...uiText(32, UI.colors.accent), fontStyle: 'bold' }).setOrigin(1, 0.5);
        this._walletGem = createCrystal(this, 0, back.y, 34);
        this._collectedLabel = this.add.text(0, back.y,
            words.collected.replace('{n}', visible.filter(entry => book.unlocked.has(entry.id)).length).replace('{total}', visible.length),
            { ...uiText(28, UI.colors.accent), fontStyle: 'bold' }).setOrigin(1, 0.5);
        this._layoutBookBalance();
    }

    _layoutBookBalance() {
        this._walletGem.x = this._wallet.getBounds().left - 24;
        this._collectedLabel.x = this._walletGem.x - 26;
        const space = this._collectedLabel.x - this._bookTitle.getBounds().right - 16;
        this._collectedLabel.setScale(Math.min(1, Math.max(1, space) / this._collectedLabel.width));
    }

    _drawBookTabs(boardLeft, boardWidth) {
        const { top } = screenData;
        const words = this._translationTexts;
        const gap = 8;
        const groups = allGroups.filter(group => this.model.achievements.visible(group));
        const tabWidth = (boardWidth - gap * (groups.length - 1)) / groups.length;
        this._unclaimedDots = new Map();
        groups.forEach((group, i) => {
            const button = createButton(this, {
                x: boardLeft + tabWidth / 2 + i * (tabWidth + gap), y: top + 127,
                width: tabWidth, height: 72, text: words.groups[group], fontSize: 23,
                onPress: () => this.navigate(group, 0),
            }).setSelected(this.group === group);
            button.label.setWordWrapWidth(0).setScale(Math.min(1, (tabWidth - 16) / button.label.width));
            if (this.model.achievements.hasUnclaimed(group)) {
                const dot = this.add.circle(tabWidth / 2 - 10, -16, 4, 0xffd28a);
                button.root.add(dot);
                this._unclaimedDots.set(group, dot);
                this.tweens.add({ targets: dot, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
            }
        });

    }

    _drawBookPage(boardLeft, boardWidth) {
        const { top, bottom } = screenData;
        const gap = 8;
        const entries = ACHIEVEMENTS.filter(entry => entry.group === this.group && this.model.achievements.visibleEntry(entry));
        const gridTop = top + 173;
        const gridHeight = bottom - 90 - gridTop;
        const columns = boardWidth >= 650 ? 2 : 1;
        const rows = Math.max(1, Math.min(3, Math.floor((gridHeight + gap) / (142 + gap))));
        const perPage = rows * columns;
        const pages = Math.ceil(entries.length / perPage);
        this.page = Math.min(this.page, pages - 1);
        const cardWidth = (boardWidth - (columns - 1) * gap) / columns;
        const cardHeight = Math.min(170, (gridHeight - (rows - 1) * gap) / rows);
        entries.slice(this.page * perPage, (this.page + 1) * perPage).forEach((entry, i) => {
            this.drawCard(entry, boardLeft + (i % columns) * (cardWidth + gap),
                gridTop + Math.floor(i / columns) * (cardHeight + gap), cardWidth, cardHeight);
        });
        return { pages, entries, perPage };
    }

    _drawPageNavigation(pages, entries, perPage) {
        const { bottom, left, width } = screenData;
        const center = left + width / 2;
        this.add.text(center, bottom - 46, `${this.page + 1} / ${pages}`,
            uiText(16, UI.colors.muted)).setOrigin(0.5);
        for (const direction of [-1, 1]) {
            const next = this.page + direction;
            const candidates = direction < 0 ? entries.slice(0, this.page * perPage) : entries.slice(next * perPage);
            const unclaimed = candidates.some(({ id }) =>
                this.model.achievements.unlocked.has(id) && !this.model.claimedAchievements.has(id));
            const button = createPageArrow(this, direction, { x: center + direction * 90, y: bottom - 46,
                width: 76, height: 72,
                enabled: next >= 0 && next < pages, variant: unclaimed ? 'primary' : 'secondary',
                onPress: () => this.navigate(this.group, next) });
            if (unclaimed) {
                const dot = this.add.circle(25, -21, 4, 0xffe2a3);
                button.root.add(dot);
                this.tweens.add({ targets: dot, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
            }
        }
    }

    navigate(group, page) {
        this.group = group;
        this.page = page;
        this._playClick();
        this.renderBook();
    }

    drawCard(entry, x, y, width, height) {
        const book = this.model.achievements;
        const words = this._translationTexts;
        const earned = book.unlocked.has(entry.id);
        const progress = book.progress(entry);
        const root = this.add.container(x, y);
        const surface = this.add.graphics();
        const paintCard = claimed => {
            const pending = earned && !claimed;
            surface.clear().fillStyle(pending ? 0x344536 : claimed ? 0x233c3f : 0x1d3534)
                .lineStyle(pending ? 2 : 1, pending ? 0xeac175 : claimed ? 0x608c87 : 0x3a524d)
                .fillRoundedRect(0, 0, width, height, 9).strokeRoundedRect(0, 0, width, height, 9);
        };
        const claimed = earned && this.model.claimedAchievements.has(entry.id);
        paintCard(claimed);
        root.add(surface);
        const pad = 12;
        const size = Math.min(104, height - pad * 2, width * 0.24);
        drawAchievementArt(this, root, entry, pad + size / 2, height / 2, size);
        const start = size + pad * 2;
        const available = width - start - pad;
        const reward = this.add.text(width - pad, pad, String(entry.reward), uiText(16, UI.colors.accent)).setOrigin(1, 0);
        const gem = createCrystal(this, reward.x - reward.width - 12, pad + reward.height / 2, 20);
        root.add([reward, gem]);
        reward.setVisible(!claimed);
        gem.setVisible(!claimed);
        const title = this.add.text(start, pad, words.names[entry.id], {
            ...uiText(23, earned && !claimed ? '#f2d392' : UI.colors.text), fontStyle: 'bold', wordWrap: { width: claimed ? available : available - reward.width - 30 },
        });
        let description = words.conditions[entry.metric].replace('{n}', entry.goal);
        if (entry.metric === 'mission') {
            description = entry.location ? description.replace('{city}',
                getSceneTexts(this, SCENE_NAMES.CAMPAIGN)[`LEVEL_${entry.goal}_NAME`]) : words.finale;
        }
        if (entry.metric === 'voicesMission' && entry.goal === DLC_LEVELS.length) {
            description = words.voicesFinale;
        }
        if (entry.metric === 'chooseBranch') {
            const skillWords = getSceneTexts(this, 'Skills');
            description = description.replace('{branch}', skillWords[CAMPAIGN_SKILL_BRANCHES[entry.branch].title]);
        }
        root.add([title, this.add.text(start, title.y + title.height + 3, description, {
            ...uiText(21, UI.colors.muted), wordWrap: { width: available },
        })]);
        if (earned) {
            const rewardOrigin = { x: x + pad + size / 2, y: y + height / 2, size: size * 0.75 };
            this._drawClaimControl(root, entry.id, { start, pad, width, height, rewardOrigin, claimed,
                onClaim: () => {
                    paintCard(true);
                    reward.setVisible(false);
                    gem.setVisible(false);
                    title.setColor(UI.colors.text);
                } });
            return;
        }
        const barWidth = available - 57;
        const barY = height - 17;
        surface.fillStyle(0x0c2221).fillRect(start, barY, barWidth, 5);
        surface.fillStyle(0x83c9a1).fillRect(start, barY, barWidth * progress, 5);
        root.add(this.add.text(width - pad, barY + 2,
            Math.floor((progress + Number.EPSILON) * 100) + '%',
            uiText(14, earned ? UI.colors.accent : UI.colors.text)).setOrigin(1, 0.5));
    }

    _drawClaimControl(root, id, { start, pad, width, height, rewardOrigin, claimed, onClaim }) {
        const words = this._translationTexts;
        const badge = this.add.graphics();
        const check = this.add.graphics().lineStyle(2, 0xb6e1d2)
            .beginPath().moveTo(start + 9, height - pad - 10)
            .lineTo(start + 13, height - pad - 6).lineTo(start + 20, height - pad - 14).strokePath();
        const label = this.add.text(0, height - pad - 10, '',
            { ...uiText(15), fontStyle: 'bold' }).setOrigin(0, 0.5);
        root.add([badge, check, label]);
        const paintStatus = received => {
            check.setVisible(received);
            label.setX(start + (received ? 26 : 10)).setText(received ? words.claimed : words.claim)
                .setColor(received ? '#b6e1d2' : '#21190e');
            badge.clear().fillStyle(received ? 0x294b4e : 0xeac175)
                .fillRoundedRect(start, height - pad - 21, label.x - start + label.width + 10, 22, 6);
        };
        paintStatus(claimed);
        if (claimed) {
            return;
        }

        const hit = this.add.zone(0, 0, width, height).setOrigin(0).setInteractive({ useHandCursor: true });
        root.add(hit);
        hit.once('pointerup', () => {
            if (!this.model.claimAchievement(id)) {
                return;
            }
            hit.disableInteractive();
            if (!this.model.achievements.hasUnclaimed(this.group)) {
                const dot = this._unclaimedDots.get(this.group);
                if (dot) {
                    this.tweens.killTweensOf(dot);
                    dot.setVisible(false);
                }
            }
            onClaim();
            paintStatus(true);
            this._wallet.setText(String(this.model.money));
            this._layoutBookBalance();
            this.sound.play(SOUND_KEYS.COIN_REWARD, { volume: 0.2 });
            this._animateClaim(rewardOrigin);
        });
    }

    _animateClaim({ x, y, size }) {
        const crystal = createCrystal(this, x, y, size);
        this.tweens.add({
            targets: crystal, y: y - 18, duration: 210, ease: 'Sine.Out',
            onComplete: () => this.tweens.add({
                targets: crystal, x: this._walletGem.x, y: this._walletGem.y,
                scaleX: this._walletGem.scaleX, scaleY: this._walletGem.scaleY,
                duration: 650, ease: 'Cubic.InOut', onComplete: () => crystal.destroy(),
            }),
        });
    }
}
