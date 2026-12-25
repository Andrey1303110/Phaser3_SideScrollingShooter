import { rewardRows } from './components/missionPanel';
import { addEscortRotors } from './components/BattleEscort';
import { addBlackHawkRotors } from './components/AssaultWing';
import { prepareGroundMissileTexture } from '../prefabs/groundMissileArt';
import { createCrystal } from './components/crystal';
import { TIMING } from '../timing';
import { INPUT_EVENTS, LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS, TEXT_KEYS, resourceKey } from '../identifiers';
import { getSceneTexts, screenData, delayInMSec, tweenPromise } from '../Utils';
import { DialogBoxController } from '../classes/DialogBoxController';
import { CAMPAIGN_LEVELS, DLC_LEVELS, DEPTH_LAYERS, SCENE_NAMES, ENEMIES } from '../constants';
import { CommonScene } from './CommonScene';
import { CAMPAIGN_SKILL_BRANCHES, CAMPAIGN_SKILL_MISSIONS, DLC_SKILL_MISSION } from '../campaignSkills';
import { getDlcEncounter } from '../dlcEnemies';
import { UI, uiText, createButton, createBackArrow } from '../ui';
import { getUiLayout } from '../uiConfig';
import { CampaignMap, addCurrentMissionHalo } from './components/CampaignMap';
import { VoicesMap } from './components/VoicesMap';
import { daybreak, requestDaybreak } from '../daybreakStore';
import dialogueCatalog from '../dialogueCatalog.json';
import { onViewportResize } from '../viewport';

const CASUALTIES = {
    drone: 'TOTAL_CASUALTIES_DRONES',
    jet: TEXT_KEYS.TOTAL_CASUALTIES_JEST,
    helicopter: TEXT_KEYS.TOTAL_CASUALTIES_HELICOPTERS,
    rocket: TEXT_KEYS.TOTAL_CASUALTIES_ROCKETS,
    missile: TEXT_KEYS.TOTAL_CASUALTIES_MISSILES,
};
const CAMPAIGN_MUSIC_VOLUME = 0.075;
const DIALOGUE_MUSIC_VOLUME = 0.0125;

export class CampaignScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.CAMPAIGN);
    }

    get hasOverlay() {
        return Boolean(this._modal || this._busy);
    }

    init(data) {
        this._openedEpisode = null;
        super.init();
        this._returnToVoices = !!data?.voices && this.model.canFlyVoices(1);
        this._layout = getUiLayout('campaign', this.model.lang);
        this._returnEpisode = this.model.canFlyVoices(data?.voices) ? data.voices : undefined;
        this._voicesMap = this.model.canFlyVoices(1)
            && this.model.voices.mapRevealed
            && (this._returnToVoices || this.model.voices.lastMapIsVoices);
        this._voices = getSceneTexts(this, 'Voices');
        this._skillTexts = getSceneTexts(this, 'Skills');
        this._selected = CAMPAIGN_LEVELS[Math.min(this.model.currentLevelScene, CAMPAIGN_LEVELS.length) - 1];
        this._lastBriefingLevel = null;
        this._busy = false;
        this._needsLayout = false;
        this._celebrate = this._lastProgress !== undefined && this.model.currentLevelScene > this._lastProgress;
        this._lastProgress = this.model.currentLevelScene;
    }

    create() {
        this._createSounds();
        const newMission = this._celebrate && this.model.currentLevelScene <= CAMPAIGN_LEVELS.length;
        this._render();
        this._dialogBoxController = new DialogBoxController(this);
        this._music = this.model.currentLevelScene > CAMPAIGN_LEVELS.length
            ? this.sounds.campaign_complete_song : this.sounds.map_theme;
        this._music.play({ loop: true, volume: CAMPAIGN_MUSIC_VOLUME });
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, () => this._onResize()));
        this._showOpeningStory(newMission);
    }

    _onResize() {
        if (this._busy) {
            if (this._dialogBoxController.showing) {
                this._render(true);
            } else {
                this._needsLayout = true;
            }
            return;
        }
        const episode = this._openedEpisode;
        const reopen = this._reopenModal;
        this._render();
        if (episode) {
            this._openVoices(episode, false);
        } else {
            reopen?.();
        }
    }

    _showOpeningStory(newMission) {
        if (this.model.currentLevelScene > CAMPAIGN_LEVELS.length && !this.model.voices.epilogueSeen) {
            this._revealVoices();
        } else if (this._returnToVoices) {
            this._openVoices(this._returnEpisode);
        } else if (this._voicesMap) {
            this._showUnseenEpisode();
        } else if (!this.model.campaignIntroSeen) {
            this._playBriefing(0);
        } else if (newMission) {
            this._playBriefing(this._selected.index);
        }
    }

    _render(keepDialogue = false) {
        if (keepDialogue && this._ui?.active) {
            const removeTweens = object => {
                this.tweens.killTweensOf(object);
                if (object instanceof Phaser.GameObjects.Container) {
                    object.list.forEach(removeTweens);
                }
            };
            removeTweens(this._ui);
        } else {
            for (const tween of this.tweens.getTweens()) {
                if (!tween.hasTarget(this._music)) {
                    tween.destroy();
                }
            }
        }
        this._closeModal();
        this._ui?.destroy();
        this._ui = this.add.container();
        const background = this.add.image(screenData.width / 2, screenData.height / 2, TEXTURE_KEYS.BG);
        background.setScale(Math.max(screenData.width / background.width, screenData.height / background.height));
        const { background: backdrop, panel, map } = this._layout;
        this._ui.add([background, this.add.rectangle(0, 0, screenData.width, screenData.height,
            backdrop.tint, backdrop.opacity).setOrigin(0)]);
        const panelWidth = Phaser.Math.Clamp(screenData.width * panel.widthRatio, panel.minWidth, panel.maxWidth);
        this._panel = {
            x: screenData.right - panelWidth - panel.margin,
            y: screenData.top + panel.top + panel.margin,
            width: panelWidth,
            height: screenData.height - panel.top - 2 * panel.margin,
        };
        this._mapView = { x: screenData.left + map.x, y: screenData.top + map.y,
            width: this._panel.x - screenData.left - map.x - map.rightGap,
            height: screenData.height - map.y - map.footerHeight };
        this._createHeader();
        this._map = new CampaignMap(this, this._mapView, this._selected,
            level => {
                if (this._busy) {
                    return;
                }
                this._playClick();
                this._selectMission(level);
            }, this._celebrate);
        this._ui.add(this._map);
        this._createLegend();
        this._renderPanel();
        if (this._voicesMap) {
            this._prepareOverview();
            const { x, y, scale } = this._overview.poseFor(this._map.getAt(0));
            this._map.setPosition(x, y).setScale(scale).setAlpha(0);
        }
        if (this._celebrate) {
            const x = this._voicesMap ? (screenData.left + screenData.right) / 2 : this._mapView.x + this._mapView.width / 2;
            const width = this._voicesMap ? screenData.width * 0.38 : this._mapView.width - 12;
            const toast = this._text(x, this._voicesMap ? screenData.top + 17 : this._mapView.y,
                this._getText(this.model.currentLevelScene > CAMPAIGN_LEVELS.length ? TEXT_KEYS.CAMPAIGN_COMPLETE : TEXT_KEYS.MISSION_COMPLETE),
                14, '#ffe4ab').setBackgroundColor('#142827').setPadding(8, 3).setOrigin(0.5, 0).setWordWrapWidth(width - 16).setAlign('center');
            this._fadeToast(toast);
            this._celebrate = false;
        }
    }

    async _fadeToast(toast) {
        await delayInMSec(this, TIMING.CAMPAIGN_SCENE.RENDER_DELAY_MS);
        if (toast.active) {
            await tweenPromise(this, { targets: toast, alpha: 0, duration: TIMING.CAMPAIGN_SCENE.RENDER_DURATION_MS });
        }
    }

    _text(x, y, text, size = 16, color = '#f2ead8', parent = this._ui) {
        const label = this.add.text(x, y, text, {
            ...uiText(Math.max(UI.type.caption, size), color),
        });
        parent.add(label);
        return label;
    }

    _button(parent, x, y, width, height, text, action,
        { enabled = true, primary = false, round = false, fontSize, wrap } = {}) {
        return createButton(this, {
            x, y, width, height, text, parent, enabled, round, fontSize, wrap,
            variant: primary ? 'primary' : 'secondary',
            canPress: () => !this._busy,
            onPress: () => {
                this._playClick();
                action();
            },
        });
    }

    _createHeader() {
        const { left, top, width } = screenData;
        const { headerBack, headerTitle, headerProgress, headerWallet, introduction, report } = this._layout;
        this._backButton = createBackArrow(this, { parent: this._ui, canPress: () => !this._busy,
            x: left + headerBack.x, y: top + headerBack.y, size: headerBack.size });
        this._text(left + headerTitle.x, top + headerTitle.y,
            this._getText(TEXT_KEYS.TITLE), headerTitle.fontSize, headerTitle.color);
        const completed = Math.min(this.model.currentLevelScene - 1, CAMPAIGN_LEVELS.length);
        this._text(left + headerProgress.x, top + headerProgress.y,
            this._getText(TEXT_KEYS.PROGRESS).replace('{done}', completed).replace('{total}', CAMPAIGN_LEVELS.length),
            headerProgress.fontSize, headerProgress.color);
        const reportWidth = Math.min(report.maxWidth, width * report.widthRatio);
        const introWidth = Math.min(introduction.maxWidth, width * introduction.widthRatio);
        const reportLeft = this._panel.x + this._panel.width - report.right - reportWidth;
        const introLeft = reportLeft - introduction.gap - introWidth;
        const wallet = this._text(0, top + headerWallet.y,
            String(this.model.money), headerWallet.fontSize, headerWallet.color).setOrigin(0, 0.5);
        const center = Math.min(left + width / 2, introLeft - headerWallet.gap - wallet.width / 2);
        const ruby = createCrystal(this, center + headerWallet.rubyOffsetX - wallet.width / 2,
            top + headerWallet.y, headerWallet.rubySize);
        wallet.setX(center + headerWallet.textOffsetX - wallet.width / 2);
        this._ui.add(ruby);
        this.tweens.add({ targets: ruby, y: ruby.y - 3, duration: 900, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
        this._introButton = this._button(this._ui, introLeft + introWidth / 2, top + introduction.y,
            introWidth, introduction.height, this._getText(TEXT_KEYS.INTRO_BRIEFING), () => this._playBriefing(0),
            { enabled: this.model.campaignIntroSeen, wrap: introduction.wrap, fontSize: introduction.fontSize });
        this._introButton.root.setVisible(this.model.campaignIntroSeen);
        this._reportButton = this._button(this._ui, reportLeft + reportWidth / 2, top + report.y,
            reportWidth, report.height, this._getText(TEXT_KEYS.REPORT), () => this._openReport(),
            { wrap: report.wrap, fontSize: report.fontSize });
    }

    async _revealVoices() {
        this._busy = true;
        const shown = await this._showStory('epilogue');
        if (!this.sys.isActive()) {
            return;
        }
        if (!shown) {
            this._finishBriefing();
            return;
        }
        this.model.voices.markEpilogueSeen();
        this._busy = false;
        if (this._voicesMap) {
            this._needsLayout = false;
            this._render();
            this._showUnseenEpisode();
        } else {
            await this._switchMap(true);
        }
    }

    _prepareOverview() {
        this._overview = new VoicesMap(this, {
            words: this._voices,
            progress: this.model.voices,
            onSelect: mission => this._openVoices(mission),
            onBack: () => this._switchMap(false),
            canPress: () => !this._busy,
        });
        this._ui.add(this._overview);
        this._ui.bringToTop(this._map);
        this._map.markers.forEach(({ hitArea }) => hitArea.disableInteractive());
    }

    async _switchMap(toVoices) {
        if (toVoices && !this.model.canFlyVoices(1)) return this._openDaybreakPreview();
        if (this._busy || this._voicesMap === toVoices) {
            return;
        }
        this._busy = true;
        if (toVoices) {
            this._prepareOverview();
            this._overview.setAlpha(0);
        }
        const pose = toVoices ? this._overview.poseFor(this._map.getAt(0)) : { x: 0, y: 0, scale: 1 };
        await Promise.all([
            tweenPromise(this, { targets: this._map, ...pose, alpha: toVoices ? 0 : 1, duration: 1400, ease: 'Sine.InOut' }),
            tweenPromise(this, { targets: this._overview, alpha: toVoices ? 1 : 0, duration: 1400, ease: 'Sine.InOut' }),
        ]);
        if (!this.sys.isActive()) {
            return;
        }
        this.model.voices.selectMap(toVoices);
        this._voicesMap = toVoices;
        this._busy = false;
        this._needsLayout = false;
        this._render();
        if (toVoices) {
            this._showUnseenEpisode();
        }
    }

    _showUnseenEpisode() {
        const mission = this.model.voices.mission;
        if (this.model.voices.complete && !this.model.voices.finaleSeen) {
            this._playVoicesFinale();
        } else if (this.model.canFlyVoices(mission) && !this.model.voices.briefingSeen(mission)) {
            this._openVoices(mission);
        }
    }

    async _playVoicesFinale() {
        if (this._busy || !this.model.voices.complete) {
            return;
        }
        this._busy = true;
        this._closeModal();
        const shown = await this._showStory('daybreak-finale');
        if (!this.sys.isActive()) {
            return;
        }
        if (shown) {
            this.model.voices.markFinaleSeen();
        }
        this._finishBriefing();
        this._openVoices(this.model.voices.selectedMission, false);
    }

    _openVoices(mission = this.model.voices.selectedMission, autoBrief = true) {
        if (!this.model.canFlyVoices(1)) return this._openDaybreakPreview();
        if (autoBrief && this.model.voices.complete
            && !this.model.voices.finaleSeen) {
            this._playVoicesFinale();
            return;
        }
        this._closeModal();
        const root = this._modal = this.add.container().setDepth(DEPTH_LAYERS.UI);
        const cover = this.add.rectangle(screenData.left, screenData.top, screenData.width, screenData.height,
            0x071616, 0.45).setOrigin(0).setInteractive();
        cover.on(INPUT_EVENTS.POINTERUP, () => this._closeModal());
        root.add(cover);
        this._openedEpisode = mission;
        this._overview.selectEpisode(mission);
        this._renderPanel(mission, root);
        const finishedFinalMission = mission === DLC_LEVELS.length && this.model.voices.mission > mission;
        if (autoBrief && !finishedFinalMission && this.model.canFlyVoices(mission) && !this.model.voices.briefingSeen(mission)) {
            this._playBriefing(mission, true);
        }
    }

    _createLegend() {
        const x = this._mapView.x + 18;
        const y = screenData.bottom - 104;
        const current = this.add.container(x, y + 36).setScale(0.56);
        addCurrentMissionHalo(this, current);
        current.add(this.add.circle(0, 0, 10, 0x367e58).setStrokeStyle(1.5, 0xe5ba70));
        this._ui.add([
            this.add.image(x, y, TEXTURE_KEYS.FLAG).setDisplaySize(18, 28),
            current,
            this.add.circle(x, y + 72, 7, 0x29464c).setStrokeStyle(1.5, 0x63848b),
        ]);
        const labels = [TEXT_KEYS.LIBERATED, TEXT_KEYS.CURRENT, TEXT_KEYS.LOCKED].map((key, index) =>
            this._text(x + 24, y + index * 36, this._getText(key), 24, '#c1d1c9').setOrigin(0, 0.5));
        if (this.model.currentLevelScene === 2 && this.model.money > 0
            && Object.values(this.model.currentUpgradableStats).every(level => level === 1)) {
            const right = Math.max(...labels.map(label => label.x + label.width));
            const width = Math.min(230, this._panel.x - right - 24);
            if (width >= 110) {
                const hint = this._button(this._ui, (right + this._panel.x) / 2, y + 36, width, 72,
                    this._getText('UPGRADE_BUTTON'),
                    () => this.scene.start(SCENE_NAMES.UPGRADE, { fromCampaign: true, showSkills: false }),
                    { primary: true });
                this.tweens.add({ targets: hint.root, scale: 1.05, duration: 550, yoyo: true, repeat: 2 });
            }
        }
        if (!this._voicesMap && this.model.currentLevelScene > CAMPAIGN_LEVELS.length) {
            const legendRight = Math.max(...labels.map(label => label.x + label.width));
            const { report } = this._layout;
            const width = Math.min(report.maxWidth, screenData.width * report.widthRatio,
                this._panel.x - legendRight - 2 * UI.gap);
            this._button(this._ui, (legendRight + this._panel.x) / 2, y + 36, width, report.height,
                this._voices.CONTINUE, () => {
                    if (this.model.voices.previewSeen) return this._switchMap(true);
                    this._openDaybreakPreview();
                    this.model.voices.markPreviewSeen();
                }, { wrap: report.wrap, fontSize: report.fontSize });
        }
    }

    _openDaybreakPreview() {
        const style = this._layout.preview;
        const { height, inset, rowsTop, rowHeight, headingSize, bodySize, buttonHeight } = style;
        const { root, left, top, width } = this._modalFrame(this._voices.TITLE, height, style.maxWidth);
        this._reopenModal = () => this._openDaybreakPreview();
        const center = left + width / 2;
        const inner = width - 2 * inset;
        const artWidth = Math.min(style.artWidth, inner * 0.26);
        const textLeft = left + inset + artWidth + UI.padding;
        const textWidth = inner - artWidth - UI.padding;
        const heading = this._voices.PREVIEW_TITLE.replace('{count}', DLC_LEVELS.length);
        this._text(left + inset, top + 60, heading, bodySize, UI.colors.muted, root);
        const words = this._voices;
        const rows = [
            [TEXTURE_KEYS.VIP_HELICOPTER, words.PREVIEW_ESCORT, words.PREVIEW_ESCORT_BODY],
            [TEXTURE_KEYS.BLACK_HAWK, words.PREVIEW_ASSAULT, words.PREVIEW_ASSAULT_BODY],
            [TEXTURE_KEYS.S500_MISSILE, words.PREVIEW_AIR_DEFENSE, words.PREVIEW_AIR_DEFENSE_BODY],
            [TEXTURE_KEYS.DLC_SKILL_ICONS, words.PREVIEW_SKILLS.replace('{level}', DLC_SKILL_MISSION),
                words.PREVIEW_SKILLS_BODY.replace('{fire}', this._skillTexts.CHAIN_LIGHTNING)
                    .replace('{survival}', this._skillTexts.STORM_PULSE)],
        ];
        rows.forEach(([key, title, description], i) => {
            const y = top + rowsTop + i * rowHeight;
            root.add(this.add.rectangle(center, y, inner, 1, UI.colors.border));
            this._previewArt(root, key, left + inset + artWidth / 2, y + rowHeight / 2, artWidth);
            const label = this._text(textLeft, 0, title, headingSize, UI.colors.accent, root);
            const body = this._text(textLeft, 0, description, bodySize, UI.colors.text, root).setWordWrapWidth(textWidth);
            const gap = UI.gap / 2;
            const scale = Math.min(1, textWidth / label.width, (rowHeight - UI.padding - gap) / (label.height + body.height));
            label.setScale(scale).setY(y + (rowHeight - gap - (label.height + body.height) * scale) / 2);
            body.setScale(scale).setY(label.y + label.displayHeight + gap);
        });
        const buttonTop = top + height - inset - buttonHeight;
        const locked = daybreak.status !== 'owned';
        const y = buttonTop + buttonHeight / 2;
        const buyWidth = locked ? inner * 0.62 : inner;
        const action = this._button(root, left + inset + buyWidth / 2, y, buyWidth, buttonHeight, words.PREVIEW_OPEN, () => {
            if (daybreak.status !== 'owned') {
                requestDaybreak(daybreak.status === 'ready' ? 'buy' : 'restore');
                return;
            }
            this._closeModal();
            this._switchMap(true);
        }, { primary: true });
        if (!locked) return;
        const restoreWidth = inner - buyWidth - UI.gap;
        const restore = this._button(root, center + inner / 2 - restoreWidth / 2, y, restoreWidth,
            buttonHeight, words.RESTORE, () => requestDaybreak('restore'));
        const refresh = () => {
            const { status, price } = daybreak;
            const labels = {
                ready: words.BUY.replace('{price}', price), pending: words.PENDING,
                loading: words.CHECKING, buying: words.CHECKING, owned: words.PREVIEW_OPEN
            };
            action.setText(labels[status] || words.RETRY).setEnabled(['owned', 'ready', 'error'].includes(status));
            restore.setEnabled(!['buying', 'loading', 'owned'].includes(status));
        };
        window.addEventListener('daybreak-change', refresh);
        root.once('destroy', () => window.removeEventListener('daybreak-change', refresh));
        refresh();
        if (daybreak.status === 'error') requestDaybreak('restore');
    }

    _previewArt(root, key, x, y, width) {
        if (key === TEXTURE_KEYS.S500_MISSILE) {
            prepareGroundMissileTexture(this.textures, key);
            for (const side of [-1, 1]) {
                const missile = this.add.image(x + side * width * 0.19, y - side * 6, key, 'straight');
                root.add(missile.setScale(width * 0.56 / missile.width).setAngle(44));
            }
            return;
        }
        const image = this.add.image(x, y, key);
        root.add(image);
        if (key === TEXTURE_KEYS.DLC_SKILL_ICONS) {
            image.setScale(width * 0.86 / image.width);
            return;
        }
        const escort = key === TEXTURE_KEYS.VIP_HELICOPTER;
        image.setScale(width * (escort ? 0.66 : 0.8) / image.width).setX(x - width * (escort ? 0.09 : 0.04));
        root.add(escort ? addEscortRotors(this, image) : addBlackHawkRotors(this, image));
    }

    _renderPanel(mission, parent = this._ui) {
        const entry = this._getMissionPanelEntry(mission);
        const root = this.add.container();
        parent.add(root);
        if (!entry.dlc) {
            this._missionPanel?.destroy();
            this._missionPanel = root;
        }
        this._drawMissionPanelFrame(root, entry.dlc);
        this._drawMissionNavigation(root, entry);
        const content = this._drawMissionDetails(root, entry);
        this._drawMissionActions(root, entry, content);
    }

    _getMissionPanelEntry(mission) {
        if (mission === undefined) {
            const level = this._selected;
            const progress = this.model.currentLevelScene;
            return {
                dlc: false, level, number: level.index, total: CAMPAIGN_LEVELS.length,
                available: level.index <= progress, completed: level.index < progress, finale: false,
            };
        }
        const level = DLC_LEVELS[mission - 1];
        const total = DLC_LEVELS.length;
        const completed = mission < this.model.voices.mission;
        return {
            dlc: true, level,
            number: mission, total, completed, available: this.model.canFlyVoices(mission),
            finale: completed && mission === total,
        };
    }

    _drawMissionPanelFrame(root, dlc) {
        const { x, y, width, height } = this._panel;
        if (dlc) {
            root.add(this.add.zone(x, y, width, height).setOrigin(0).setInteractive());
        }
        root.add(this.add.graphics().fillStyle(0x203a38, 0.96).lineStyle(1, 0x47645b, 0.8)
            .fillRoundedRect(x, y, width, height, 14)
            .strokeRoundedRect(x, y, width, height, 14));
    }

    _drawMissionNavigation(root, { dlc, number, total }) {
        const { x, y, width } = this._panel;
        const select = n => {
            return dlc ? this._openVoices(n) : this._selectMission(CAMPAIGN_LEVELS[n - 1]);
        };
        const navY = y + 43;
        for (const direction of [-1, 1]) {
            const target = number + direction;
            const enabled = target >= 1 && target <= total;
            const buttonX = direction < 0 ? x + 43 : x + width - 43;
            const button = this._button(root, buttonX, navY, 74, 74,
                '', () => select(target), { enabled, round: true });
            const chevron = this.add.graphics().lineStyle(2.75, enabled ? 0xe4c284 : 0x85978e);
            chevron.strokePoints([
                { x: -direction * 3.5, y: -7 },
                { x: direction * 3.5, y: 0 },
                { x: -direction * 3.5, y: 7 },
            ]);
            button.root.add(chevron);
        }
        this._text(x + width / 2, navY,
            this._getText(TEXT_KEYS.MISSION_NUMBER).replace('{level}', number).replace('{total}', total),
            22, '#adc4b2', root).setOrigin(0.5);
    }

    _drawMissionDetails(root, entry) {
        const { dlc, level, number, available } = entry;
        const { x, y, width, height } = this._panel;
        const details = this.add.container(x + width / 2, y + 90);
        root.add(details);
        const innerWidth = width - 40;
        const title = this._text(0, 0, this._missionTitle(entry), 29, '#f3ead6', details)
            .setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(innerWidth);
        let row = title.height + 13;
        const addLine = (value, color) => {
            const line = this._text(-innerWidth / 2, row, value, 27, color, details).setWordWrapWidth(innerWidth);
            row += line.height + 13;
        };
        if (!dlc && available) {
            row += rewardRows(this, details, number, -innerWidth / 2, row, innerWidth) + 6;
        }
        const rewardButtonHeight = this._drawMissionReward(entry, { details, row, innerWidth, addLine });
        row += rewardButtonHeight;

        addLine(this._missionStatus(entry), available ? '#e4c990' : '#b5c7bd');
        if (level.airDefenseRun) {
            addLine(this._voices.AIR_DEFENSE_OBJECTIVE, '#ffcf98');
            if (available) {
                const best = this.model.voices.bestScore(number);
                if (best) {
                    addLine(this._voices.AIR_DEFENSE_RECORD.replace('{health}', best < 1 ? '<1' : Math.floor(best)), '#f0d7a7');
                }
            }
            return { details, contentHeight: row };
        }
        if (level.assault) {
            const jets = level.assault.jets;
            addLine(this._voices.ASSAULT_OBJECTIVE + (jets ? ' + ' + jets + ' F-16' : ''), '#bcefff');
        }
        if (level.escort) {
            addLine(this._voices.ESCORT_OBJECTIVE, '#bcefff');
        }
        if (available) {
            const best = dlc ? this.model.voices.bestKills(number, level.enemies) : this.model.getMissionBestKills(number);
            const template = level.escort ? this._voices.ESCORT_BEST_KILLS : this._getText('BEST_KILLS');
            addLine(template.replace('{count}', best).replace('{total}', level.enemies), '#f0d7a7');
        }
        addLine(this._missionEnemyNames(level).join(' · '), '#b3c9bc');
        if (height >= Math.max(370, row + 218)) {
            const score = dlc ? this.model.voices.bestScore(number) : this.model.getLevelHiScore(number);
            if (!level.escort) {
                addLine(this._getText(TEXT_KEYS.TARGETS).replace('{count}', level.enemies), '#d3dfd2');
            }
            addLine(this._getText(TEXT_KEYS.RECORD).replace('{score}', score), '#a3b9ab');
        }
        return { details, contentHeight: row };
    }

    _missionTitle({ dlc, level, number }) {
        if (!dlc) {
            return this._getText(TEXT_KEYS.LEVEL_ + level.index + '_NAME');
        }
        const { city, title } = this._voices.MISSIONS[number - 1];
        return this._voices.EPISODE_TITLE.replace('{city}', city).replace('{title}', title);
    }

    _missionEnemyNames(level) {
        const { index, isDlc, difficultyLevel = index } = level;
        if (isDlc) {
            const { counts, escortAttacks } = getDlcEncounter(level);
            const categories = new Set([...counts.keys(), ...escortAttacks]
                .map(type => ENEMIES[type].category));
            return ['helicopter', 'drone', 'jet', 'strategic_jet']
                .filter(category => categories.has(category))
                .map(category => this._getText(TEXT_KEYS.TYPE_ + (category === 'drone' ? 'FPV' : category.toUpperCase())));
        }
        const types = Object.keys(ENEMIES).filter(type => !ENEMIES[type].dlcOnly && ENEMIES[type].entryLevel <= difficultyLevel);
        return types.map(type => this._getText(TEXT_KEYS.TYPE_ + type));
    }

    _missionStatus({ dlc, completed, available, number, finale }) {
        if (finale) {
            return this._voices.COMPLETE;
        }
        if (!available) {
            return this._getText(TEXT_KEYS.LOCKED_HINT).replace('{level}', number - 1);
        }
        if (!completed) {
            return this._getText(TEXT_KEYS.CURRENT).replace('{level}', number - 1);
        }
        return this._getText(dlc ? TEXT_KEYS.MISSION_COMPLETE : TEXT_KEYS.LIBERATED).replace('{level}', number - 1);
    }

    _drawMissionReward({ dlc, level, completed }, { details, row, innerWidth, addLine }) {
        const index = CAMPAIGN_SKILL_MISSIONS.indexOf(level.index);
        if (dlc || index < 0) {
            return 0;
        }
        const texts = this._skillTexts;
        if (completed && this.model.canChooseCampaignSkillBranch) {
            this._button(details, 0, row + 22, innerWidth, 44, texts.CHOICE_AVAILABLE,
                () => this.scene.start(SCENE_NAMES.UPGRADE, { showSkills: true, fromCampaign: true }));
            return 49;
        }
        const branch = CAMPAIGN_SKILL_BRANCHES[this.model.campaignSkillBranch];
        const reward = index === 0 ? texts.BRANCH_REWARD : texts[branch?.skills[index] ?? 'TIER_REWARD'];
        addLine((completed ? texts.RECEIVED : texts.REWARD).replace('{reward}', reward), '#e4c990');
        return 0;
    }

    _drawMissionActions(root, { dlc, level, number, available, finale }, { details, contentHeight }) {
        const p = this._panel;
        const sideBySide = p.height < contentHeight + 235;
        details.setScale(Math.min(1, (p.height - (sideBySide ? 184 : 266)) / contentHeight));
        const width = sideBySide ? (p.width - 40) / 2 : p.width - 32;
        const center = p.x + p.width / 2;
        const offset = sideBySide ? (width + 8) / 2 : 0;
        const briefing = dlc ? 'voices-' + number : number;
        const briefingKey = this._lastBriefingLevel === briefing ? TEXT_KEYS.REPLAY_BRIEFING : TEXT_KEYS.BRIEFING;
        const briefingLabel = finale ? this._voices.REPLAY_FINALE : this._getText(briefingKey);
        this._button(root, center - offset, p.y + p.height - (sideBySide ? 48 : 132),
            width, 76, briefingLabel, () => finale ? this._playVoicesFinale() : this._playBriefing(number, dlc),
            { enabled: available });
        this._button(root, center + offset, p.y + p.height - 48,
            width, 76, this._getText(available ? TEXT_KEYS.START : TEXT_KEYS.LOCKED),
            () => this._launchPanelMission(dlc, level), { enabled: available, primary: true });
    }

    _launchPanelMission(dlc, level) {
        if (!dlc) {
            return this._startMission();
        }
        if (this.model.canFlyVoices(level.index)) {
            return this._gameStart(level);
        }
    }

    _selectMission(level) {
        if (this._busy) {
            return;
        }
        this._selected = level;
        this._render();
    }

    _startMission() {
        if (this._busy || this._selected.index > this.model.currentLevelScene) {
            return;
        }
        this._gameStart(this._selected);
    }

    async _playBriefing(index, dlc = false) {
        if (this._busy) {
            return;
        }
        this._busy = true;
        this._closeModal();
        await delayInMSec(this, TIMING.CAMPAIGN_SCENE.PLAY_BRIEFING_DELAY_MS);

        const key = dlc ? 'voices-' + index : index;
        const shown = await this._showStory(key);
        if (!this.sys.isActive()) {
            return;
        }
        if (shown && dlc) {
            this.model.voices.markBriefingSeen(index);
        }
        if (shown && index > 0) {
            this._lastBriefingLevel = key;
        }
        if (shown && index === 0) {
            this.model.markCampaignIntroSeen();
            this._introButton.root.setVisible(true);
            this._introButton.setEnabled(true);
        }
        this._finishBriefing();
        if (dlc) {
            this._openVoices(index, false);
        } else if (!this._voicesMap) {
            this._renderPanel();
        }
    }

    async _showStory(id) {
        const music = this._music;
        this.tweens.killTweensOf(music);
        music.setVolume(DIALOGUE_MUSIC_VOLUME);
        try {
            return await this._dialogBoxController.flowShow(id);
        } catch (error) {
            console.error('Could not show dialogue', id, error);
            return false;
        } finally {
            if (this.sys.isActive() && this._music === music) {
                this.tweens.add({
                    targets: music,
                    volume: CAMPAIGN_MUSIC_VOLUME,
                    duration: TIMING.CAMPAIGN_SCENE.RESTORE_MUSIC_DURATION_MS,
                    ease: 'Sine.InOut',
                });
            }
        }
    }

    _finishBriefing() {
        this._busy = false;
        if (this._needsLayout) {
            this._needsLayout = false;
            this._render();
        }
    }

    _modalFrame(title, height, maxWidth = this._layout.modal.maxWidth) {
        this._closeModal();
        const modal = this._layout.modal;
        const width = Math.min(maxWidth, screenData.width - 2 * modal.margin);
        const centerX = (screenData.left + screenData.right) / 2;
        const centerY = (screenData.top + screenData.bottom) / 2;
        const x = centerX + modal.offsetX;
        const y = centerY + modal.offsetY;
        const root = this.add.container().setDepth(DEPTH_LAYERS.UI);
        this._modal = root;
        const cover = this.add.rectangle(centerX, centerY, screenData.width, screenData.height, 0x071616, 0.8).setInteractive();
        cover.on(INPUT_EVENTS.POINTERUP, () => this._closeModal());
        const panel = this.add.rectangle(x, y, width, height, 0x203a38).setInteractive();
        root.add([cover, panel]);
        this._text(x - width / 2 + modal.titleX, y - height / 2 + modal.titleY,
            title, modal.titleFontSize, '#f3ead6', root);
        this._modalClose = this._button(root, x + width / 2 - modal.closeRight, y - height / 2 + modal.closeY,
            modal.closeSize, modal.closeSize, '×', () => this._closeModal(), { fontSize: modal.closeFontSize });
        return { root, left: x - width / 2, top: y - height / 2, width };
    }

    _closeModal() {
        this._modal?.destroy();
        this._modal = null;
        this._reopenModal = null;
        if (this._openedEpisode !== null) {
            this._overview.selectEpisode(null);
        }
        this._openedEpisode = null;
    }

    _openReport() {
        if (this._busy) {
            return;
        }
        const frame = this._modalFrame(this._getText(TEXT_KEYS.REPORT_TITLE), 424);
        this._reopenModal = () => this._openReport();
        Object.entries(CASUALTIES).forEach(([key, text], index) => {
            const y = frame.top + (99 + index * 51);
            this._text(frame.left + 20, y, this._getText(text), 25, '#b8cdbf', frame.root);
            this._text(frame.left + frame.width - 20, y, String(this.model.casualties[key]), 27,
                '#efdab1', frame.root).setOrigin(1, 0);
        });
        this._text(frame.left + 20, frame.top + 372,
            this._getText(TEXT_KEYS.RECORD).replace('{score}', this.model.getLevelHiScore(this._selected.index)), 22, '#9cb5a6', frame.root);
    }

    _createSounds() {
        this.sounds = {
            map_theme: this.sound.add(SOUND_KEYS.MAP_THEME),
            campaign_complete_song: this.sound.add(SOUND_KEYS.CAMPAIGN_COMPLETE_SONG),
        };
        for (const i of [...dialogueCatalog.campaign, ...dialogueCatalog.dlc]) {
            const lines = this.cache.json.get(resourceKey.dialogues(i));
            lines.forEach((line, index) => {
                const name = resourceKey.voice(i, index, this.model.lang);
                if (line.audio !== false && this.cache.audio.exists(name)) {
                    this.sounds[name] = this.sound.add(name);
                }
            });
        }
    }

    _gameStart(info) {
        if (this._busy) return;
        this._busy = true;
        const duration = TIMING.CAMPAIGN_SCENE.MISSION_FADE_OUT_MS;
        const camera = this.cameras.main;
        this.tweens.killTweensOf(this._music);
        this.tweens.add({ targets: this._music, volume: 0, duration, ease: 'Sine.InOut' });
        camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SCENE_NAMES.GAME, info));
        camera.fadeOut(duration);
    }
}
