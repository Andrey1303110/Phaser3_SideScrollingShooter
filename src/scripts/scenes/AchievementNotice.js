import { configureCamera } from '../viewport';
import { SOUND_KEYS } from '../identifiers';
import { GameModel } from '../GameModel';
import { SCENE_NAMES } from '../constants';
import { delayInMSec, getSceneTexts, screenData, tweenPromise } from '../Utils';
import { UI, uiText } from '../ui';
import { drawAchievementArt } from './components/achievementArt';

const NOTICE_BLOCKING_SCENES = [SCENE_NAMES.BOOT, SCENE_NAMES.DISCLAIMER, SCENE_NAMES.SET_LANGUAGE,
    SCENE_NAMES.PRELOAD, SCENE_NAMES.PAUSE];
const MAX_BANNER_WIDTH = 328;

// A separate scene lets queued awards finish even when the sortie or workshop closes.
export class AchievementNotice extends Phaser.Scene {
    constructor() {
        super(SCENE_NAMES.ACHIEVEMENT_NOTICE);
    }

    create() {
        configureCamera(this);
        this.book = GameModel.getInstance().achievements;
        this.input.enabled = false;
        this.banner = null;
        this._blocked = false;
        this._scoreScene = null;
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this._restoreScore, this);
    }

    update() {
        const inCampaign = this.scene.isActive(SCENE_NAMES.CAMPAIGN);
        const battle = this.scene.isActive(SCENE_NAMES.GAME) ? this.scene.get(SCENE_NAMES.GAME) : null;
        const battleSlot = battle?.achievementNoticeSlot;
        const blocked = NOTICE_BLOCKING_SCENES.some(key => this.scene.isActive(key))
            || (this.scene.isActive(SCENE_NAMES.UPGRADE) && this.scene.get(SCENE_NAMES.UPGRADE).showingEvolution)
            || Boolean(battle && !battleSlot)
            || (inCampaign && this.scene.get(SCENE_NAMES.CAMPAIGN).hasOverlay);
        if (blocked !== this._blocked) {
            this._blocked = blocked;
            this.banner?.setVisible(!blocked);
            this.time.paused = blocked;
            if (blocked) {
                this.tweens.pauseAll();
            }
            else {
                this.tweens.resumeAll();
            }
        }
        if (blocked) {
            this._restoreScore();
            return;
        }
        if (this.banner) {
            this._positionBanner(inCampaign, battle, battleSlot);
            return;
        }
        if (!this.book.pending.length) {
            return;
        }
        const words = getSceneTexts(this, SCENE_NAMES.ACHIEVEMENTS);
        if (!words.names) {
            return;
        }
        this._showBanner(this.book.pending.shift(), words, inCampaign, battle, battleSlot);
    }

    _restoreScore() {
        this._scoreScene?.setAchievementNoticeBottom();
        this._scoreScene = null;
    }

    _positionBanner(inCampaign, battle, battleSlot) {
        if (this._scoreScene && this._scoreScene !== battle) {
            this._restoreScore();
        }
        const inWorkshop = this.scene.isActive(SCENE_NAMES.UPGRADE);
        const workshopSlot = inWorkshop ? this.scene.get(SCENE_NAMES.UPGRADE).achievementNoticeSlot : null;
        const width = Math.floor(workshopSlot
            ? Math.min(440, workshopSlot.right - workshopSlot.left)
            : Math.min(MAX_BANNER_WIDTH, battleSlot ? battleSlot.right - battleSlot.left : screenData.width - 32));
        if (this.banner.width !== width || this._workshopBanner !== Boolean(workshopSlot)) {
            this._workshopBanner = Boolean(workshopSlot);
            this._sizeBanner(width, this._workshopBanner);
        }
        const { height } = this.banner;
        if (inCampaign) {
            this.banner.setPosition(screenData.left + 16, screenData.bottom - height - 66);
        } else if (battleSlot) {
            this.banner.setPosition(battleSlot.right - width, screenData.top + 12);
            battle.setAchievementNoticeBottom(this.banner.y + height);
            this._scoreScene = battle;
        } else if (workshopSlot) {
            this.banner.setPosition((workshopSlot.left + workshopSlot.right - width) / 2, workshopSlot.bottom - height);
        } else if (inWorkshop) {
            this.banner.setPosition(screenData.left + 16, screenData.bottom - height - 30);
        } else {
            this.banner.setPosition((screenData.left + screenData.right - width) / 2, screenData.top + 8);
        }
    }

    _sizeBanner(width, workshop) {
        const { frame, art, title, name } = this._bannerParts;
        const compact = width < 225;
        const size = workshop ? Math.min(72, Math.floor(width * 0.25)) : compact ? 32 : 48;
        const x = size + 17;
        const textWidth = width - x - 9;
        title.setPosition(x, 8).setFontSize(workshop ? 17 : compact ? 11 : 13).setWordWrapWidth(textWidth, true);
        name.setPosition(x, title.y + title.height + 3).setFontSize(workshop ? 22 : compact ? 14 : 17)
            .setWordWrapWidth(textWidth, true);
        const height = Math.max(size + 14, name.y + name.height + 9);
        frame.clear().fillStyle(0x112b28, 0.98).lineStyle(1.5, 0xe3b967)
            .fillRoundedRect(0, 0, width, height, 9).strokeRoundedRect(0, 0, width, height, 9);
        art.setPosition(size / 2 + 8, height / 2).setScale(size / 48);
        this.banner.setSize(width, height);
    }

    async _showBanner(entry, words, inCampaign, battle, battleSlot) {
        this.scene.bringToTop();
        const banner = this.add.container(0, -12).setAlpha(0);
        const frame = this.add.graphics();
        const art = this.add.container();
        drawAchievementArt(this, art, entry, 0, 0, 48);
        const title = this.add.text(0, 0, words.unlocked, uiText(13, UI.colors.accent));
        const name = this.add.text(0, 0, words.names[entry.id], { ...uiText(17), fontStyle: 'bold' });
        banner.add([frame, art, title, name]);
        this.banner = this.add.container(0, 0, [banner]);
        this._bannerParts = { frame, art, title, name };
        this._positionBanner(inCampaign, battle, battleSlot);
        await tweenPromise(this, { targets: banner, alpha: 1, y: 0, duration: 180 });
        if (this.cache.audio.exists(SOUND_KEYS.ACHIEVEMENT_UNLOCK)) {
            this.sound.play(SOUND_KEYS.ACHIEVEMENT_UNLOCK, { volume: 0.24 });
        }
        await delayInMSec(this, 2550);
        await tweenPromise(this, { targets: banner, alpha: 0, y: -12, duration: 180 });
        this.banner.destroy();
        this._restoreScore();
        this.banner = null;
        this._bannerParts = null;
    }
}
