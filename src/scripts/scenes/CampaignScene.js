import { createCrystal } from './components/crystal';
import { TIMING } from '../timing';
import { INPUT_EVENTS, LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS, TEXT_KEYS } from '../identifiers';
import { getSceneTexts, screenData, setEndpoints, delayInMSec, tweenPromise } from '../Utils';
import { DialogBoxController } from '../classes/DialogBoxController';
import { CAMPAIGN_LEVELS, DEPTH_LAYERS, SCENE_NAMES, ENEMIES } from '../constants';
import { config } from '../main';
import { CommonScene } from './CommonScene';
import { CAMPAIGN_SKILL_BRANCHES, CAMPAIGN_SKILL_MISSIONS } from '../campaignSkills';
import { UI, createButton, createBackArrow } from '../ui';
import { CampaignMap } from './components/CampaignMap';

const VOICES_EN = ['First signal', 'Louder', 'The listener', 'Night shift', 'Call sign', 'Letters', 'Echo', 'The choir', 'Two voices', 'Open line', 'Silence', 'On air', 'The answer', 'Morning', 'Home'];
const VOICES_UK = ['Перший сигнал', 'Гучніше', 'Слухач', 'Нічна зміна', 'Позивний', 'Листи', 'Відлуння', 'Хор', 'Два голоси', 'Відкрита лінія', 'Тиша', 'В ефірі', 'Відповідь', 'Ранок', 'Додому'];

// Cities identify the origin of civilian broadcasts.
const BROADCASTS = [
    ['Казань', 'Kazan', 'Оксана', 'Хтось читає прогноз погоди на старій частоті. Чуєте голос?', 'Someone is reading the weather on the old frequency. Can you hear her?'],
    ['Самара', 'Samara', 'Вера', 'Соседка позвонила. Говорит, у меня микрофон тихий. Я прибавила.', 'My neighbour called. Said my microphone was too quiet. I turned it up.'],
    ['Уфа', 'Ufa', 'Вера', 'Первое письмо от слушателя. Он спрашивает, можно ли передать привет сестре.', 'Our first listener wrote in. He wants to say hello to his sister.'],
    ['Перм', 'Perm', 'Оксана', 'Третя ночі. Хтось лишив мікрофон біля вікна. Чути дощ.', 'Three in the morning. Someone left a microphone by a window. Listen to the rain.'],
    ['Томськ', 'Tomsk', 'Вера', 'Нас узнали по скрипу стула. Придётся оставить его в студии.', 'They recognised the squeak of my chair. I suppose it stays in the studio.'],
    ['Омськ', 'Omsk', 'Вера', 'Сегодня пришло столько писем, что прогноз погоды подождёт.', 'So many letters today. The weather forecast will have to wait.'],
    ['Тула', 'Tula', 'Оксана', 'Чуєте відлуння? Це інша студія повторює слова Віри.', 'Hear the echo? Another studio is repeating Vera’s words.'],
    ['Псков', 'Pskov', 'Вера', 'Дети записали песню на один телефон. Слышно даже того, кто забыл слова.', 'The children recorded a song on one phone. You can even hear the one who forgot the words.'],
    ['Твер', 'Tver', 'Вера', 'Папа впервые услышал мой эфир. Сказал: узнаю голос, когда ты волнуешься.', 'Dad heard my show for the first time. Said he always knows when I’m nervous.'],
    ['Іркутськ', 'Irkutsk', 'Оксана', 'Лінія відкрита. Дамо людям договорити, скільки б часу це не зайняло.', 'The line is open. Let them finish, however long it takes.'],
    ['Кіров', 'Kirov', 'Вера', 'Государственная станция замолчала посреди фразы. У нас всё ещё горит лампа эфира.', 'The state station fell silent halfway through a sentence. Our studio light is still on.'],
    ['Вологда', 'Vologda', 'Вера', 'Ведущий впервые назвал своё настоящее имя. Я записала, чтобы он мог потом послушать.', 'The presenter gave his real name for the first time. I recorded it for him.'],
    ['Рязань', 'Ryazan', 'Оксана', 'Усі говорять одночасно. Зачекайте. Хтось читає повідомлення про відставку уряду.', 'Everyone is talking at once. Wait. Someone is reading the government’s resignation.'],
    ['Ярославль', 'Yaroslavl', 'Вера', 'Утренний выпуск составили сами слушатели. Первой новостью стало открытие школы.', 'The listeners wrote the morning bulletin. Their first story was a school reopening.'],
    ['Москва', 'Moscow', 'Бондаренко', 'Оксано, запиши цей ефір. Хочу колись послухати його вдома.', 'Oksana, record this broadcast. One day I want to listen to it at home.'],
];
const CASUALTIES = {
    jet: TEXT_KEYS.TOTAL_CASUALTIES_JEST,
    helicopter: TEXT_KEYS.TOTAL_CASUALTIES_HELICOPTERS,
    rocket: TEXT_KEYS.TOTAL_CASUALTIES_ROCKETS,
    missile: TEXT_KEYS.TOTAL_CASUALTIES_MISSILES,
};

export class CampaignScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.CAMPAIGN);
    }

    init(data) {
        this._returnToVoices = !!data?.voices;
        super.init();
        this._skillTexts = getSceneTexts(this, 'Skills');
        this._selected = CAMPAIGN_LEVELS[Math.min(this.model.currentLevelScene, CAMPAIGN_LEVELS.length) - 1];
        this._lastBriefingLevel = null;
        this._showIntro = this.model.currentLevelScene === 1 && this.model.totalScore === 0;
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
        const music = this.model.currentLevelScene > CAMPAIGN_LEVELS.length
            ? this.sounds.campaign_complete_song : this.sounds.fire_effect;
        music.play({ loop: true, volume: music === this.sounds.fire_effect ? 0.04 : 0.2 });
        const resize = () => {
            setEndpoints();
            if (this._busy) this._needsLayout = true;
            else this._render();
        };
        this.scale.on(LIFECYCLE_EVENTS.RESIZE, resize);
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => this.scale.off(LIFECYCLE_EVENTS.RESIZE, resize));
        if (this._returnToVoices) this._openVoices();
        else if (this._showIntro) this._playBriefing(0);
        else if (newMission) this._playBriefing(this._selected.index);
    }

    _render() {
        this.tweens.killAll();
        this._ui?.destroy();
        this._closeModal();
        this._ui = this.add.container();
        this._unit = screenData.width / document.body.clientWidth;
        const u = this._unit;
        const background = this.add.image(config.width / 2, config.height / 2, TEXTURE_KEYS.BG);
        background.setScale(Math.max(config.width / background.width, config.height / background.height));
        this._ui.add([background, this.add.rectangle(0, 0, config.width, config.height, 0x102323, 0.9).setOrigin(0)]);
        const panelWidth = Math.min(300 * u, Math.max(224 * u, screenData.width * 0.32));
        this._panel = { x: screenData.right - panelWidth - 16 * u, y: screenData.top + 52 * u,
            width: panelWidth, height: screenData.height - 60 * u };
        this._mapView = { x: screenData.left + 16 * u, y: screenData.top + 66 * u,
            width: this._panel.x - screenData.left - 32 * u, height: screenData.height - 110 * u };
        this._createHeader();
        this._map = new CampaignMap(this, this._mapView, this._selected,
            level => {
                if (this._busy) return;
                this.sounds.click.play({ volume: 0.2 });
                this._selectMission(level);
            }, levels => {
                if (this._busy) return;
                this.sounds.click.play({ volume: 0.2 });
                this._openCluster(levels);
            }, this._celebrate);
        this._ui.add(this._map);
        this._createLegend();
        this._renderPanel();
        if (this._celebrate) {
            const toast = this._text(this._mapView.x + this._mapView.width / 2,
                screenData.top + 59 * u,
                this._getText(this.model.currentLevelScene > CAMPAIGN_LEVELS.length ? TEXT_KEYS.CAMPAIGN_COMPLETE : TEXT_KEYS.MISSION_COMPLETE),
                14, '#e4c284').setOrigin(0.5, 0).setWordWrapWidth(this._mapView.width - 12 * u).setAlign('center');
            this._fadeToast(toast);
            this._celebrate = false;
        }
    }

    async _fadeToast(toast) {
        await delayInMSec(this, TIMING.CAMPAIGN_SCENE.RENDER_DELAY_MS);
        if (toast.active) await tweenPromise(this, { targets: toast, alpha: 0, duration: TIMING.CAMPAIGN_SCENE.RENDER_DURATION_MS });
    }

    _text(x, y, text, size = 16, color = '#f2ead8', parent = this._ui) {
        const label = this.add.text(x, y, text, {
            fontFamily: 'Arial', fontSize: Math.max(UI.type.caption, size) * this._unit, color,
        });
        parent.add(label);
        return label;
    }

    _button(parent, x, y, width, height, text, action, enabled = true, primary = false, round = false) {
        return createButton(this, {
            x, y, width, height, text, parent, enabled, round,
            variant: primary ? 'primary' : 'secondary',
            canPress: () => !this._busy,
            onPress: () => { this.sounds.click.play({ volume: 0.2 }); action(); },
        });
    }

    _createHeader() {
        const u = this._unit;
        const left = screenData.left;
        const top = screenData.top;
        this._backButton = createBackArrow(this, { parent: this._ui, canPress: () => !this._busy });
        this._text(left + 56 * u, top + 9 * u, this._getText(TEXT_KEYS.TITLE), UI.type.title);
        const completed = Math.min(this.model.currentLevelScene - 1, CAMPAIGN_LEVELS.length);
        this._text(left + 56 * u, top + 43 * u,
            this._getText(TEXT_KEYS.PROGRESS).replace('{done}', completed).replace('{total}', CAMPAIGN_LEVELS.length), 12, '#a3b9aa');
        const wallet = this._text(screenData.right - 16 * u, top + 26 * u,
            String(this.model.money), 22, '#efd99f').setOrigin(1, 0.5);
        const ruby = createCrystal(this, wallet.getBounds().left - 21 * u, top + 26 * u, 28 * u);
        this._ui.add(ruby);
        this.tweens.add({ targets: ruby, y: ruby.y - 3 * u, duration: 900, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
        this._introButton = this._button(this._ui, ruby.x - 191 * u, top + 26 * u,
            130 * u, 44 * u, this._getText(TEXT_KEYS.INTRO_BRIEFING), () => this._playBriefing(0));
        this._reportButton = this._button(this._ui, ruby.x - 70 * u, top + 26 * u,
            100 * u, 44 * u, this._getText(TEXT_KEYS.REPORT), () => this._openReport());
    }

    _openVoices(mission = Math.min(15, this.model.voicesMission)) {
        const uk = this.model.lang === 'ukr';
        const frame = this._modalFrame(uk ? 'Голоси в ефірі' : 'Voices on Air', Math.min(292 * this._unit, screenData.height - 8 * this._unit));
        const u = this._unit;
        const center = frame.left + frame.width / 2;
        const [cityUk, cityEn, speaker, localLine, englishLine] = BROADCASTS[mission - 1];
        const title = (uk ? VOICES_UK : VOICES_EN)[mission - 1];
        this._text(center, frame.top + 66 * u, mission + '/15 · ' + (uk ? cityUk : cityEn) + ' · ' + title, 18, '#f2ead8', frame.root).setOrigin(0.5);
        const voice = uk ? speaker : ({ 'Оксана': 'Oksana', 'Вера': 'Vera', 'Бондаренко': 'Bondarenko' })[speaker];
        const line = uk ? localLine : englishLine;
        this._text(frame.left + 16 * u, frame.top + 85 * u, voice + ' · ' + line, 14, '#e3e7de', frame.root)
            .setWordWrapWidth(frame.width - 32 * u);
        const playable = this.model.canFlyVoices(mission);
        const caption = playable ? (uk ? 'Почати виліт' : 'Start sortie') : (uk ? 'Заблоковано' : 'Locked');
        this._button(frame.root, center, frame.top + Math.min(244 * u, screenData.height - 58 * u), frame.width - 120 * u, 44 * u, caption, () => {
            if (!this.model.canFlyVoices(mission)) return;
            const level = CAMPAIGN_LEVELS[Math.min(14, 7 + Math.floor(mission / 2))];
            this._gameStart({ ...level, voices: mission, enemies: level.enemies + mission });
        }, playable, true);
        this._button(frame.root, frame.left + 26 * u, frame.top + Math.min(244 * u, screenData.height - 58 * u), 44 * u, 44 * u, '‹',
            () => this._openVoices(mission - 1), mission > 1);
        this._button(frame.root, frame.left + frame.width - 26 * u, frame.top + Math.min(244 * u, screenData.height - 58 * u), 44 * u, 44 * u, '›',
            () => this._openVoices(mission + 1), mission < 15);
    }

    _createLegend() {
        const u = this._unit;
        const y = screenData.bottom - 24 * u;
        if (this.model.currentLevelScene > CAMPAIGN_LEVELS.length) {
            this._button(this._ui, this._mapView.x + this._mapView.width / 2, y, 210 * u, 40 * u,
                this.model.lang === 'ukr' ? 'Голоси в ефірі' : 'Voices on Air', () => this._openVoices());
            return;
        }
        const items = [
            [TEXT_KEYS.LIBERATED, 0x8fbb95], [TEXT_KEYS.CURRENT, 0xe5ba70], [TEXT_KEYS.LOCKED, 0x718c90],
        ];
        const step = this._mapView.width / items.length;
        items.forEach(([key, color], index) => {
            const x = this._mapView.x + index * step;
            this._ui.add(this.add.circle(x + 6 * u, y, 5 * u, color));
            this._text(x + 17 * u, y, this._getText(key), 18, '#c1d1c9').setOrigin(0, 0.5)
                .setWordWrapWidth(step - 18 * u).setAlign('center');
        });
    }

    _renderPanel() {
        this._missionPanel?.destroy();
        const root = this.add.container();
        this._ui.add(root);
        this._missionPanel = root;
        const p = this._panel;
        const u = this._unit;
        const level = this._selected;
        const available = level.index <= this.model.currentLevelScene;
        const completed = level.index < this.model.currentLevelScene;
        const panel = this.add.graphics().fillStyle(0x203a38, 0.96).lineStyle(u, 0x47645b, 0.8)
            .fillRoundedRect(p.x, p.y, p.width, p.height, 14 * u)
            .strokeRoundedRect(p.x, p.y, p.width, p.height, 14 * u);
        root.add(panel);
        this._previousButton = this._button(root, p.x + 24 * u, p.y + 24 * u, 44 * u, 44 * u,
            '‹', () => this._selectMission(CAMPAIGN_LEVELS[level.index - 2]), level.index > 1, false, true);
        this._nextButton = this._button(root, p.x + p.width - 24 * u, p.y + 24 * u, 44 * u, 44 * u,
            '›', () => this._selectMission(CAMPAIGN_LEVELS[level.index]), level.index < CAMPAIGN_LEVELS.length, false, true);
        this._previousButton.label.setFontSize(24 * u);
        this._nextButton.label.setFontSize(24 * u);
        this._text(p.x + p.width / 2, p.y + 24 * u,
            this._getText(TEXT_KEYS.MISSION_NUMBER).replace('{level}', level.index).replace('{total}', CAMPAIGN_LEVELS.length),
            12, '#adc4b2', root).setOrigin(0.5);
        const details = this.add.container(p.x + p.width / 2, p.y + 49 * u);
        root.add(details);
        const innerWidth = p.width - 32 * u;
        const title = this._text(0, 0, this._getText(TEXT_KEYS.LEVEL_ + level.index + '_NAME'),
            UI.type.section, '#f3ead6', details).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(innerWidth);
        let row = title.height + 8 * u;
        const addLine = (value, color) => {
            const line = this._text(-innerWidth / 2, row, value, UI.type.caption, color, details).setWordWrapWidth(innerWidth);
            row += line.height + 5 * u;
        };
        const skillIndex = CAMPAIGN_SKILL_MISSIONS.indexOf(level.index);
        if (skillIndex >= 0) {
            const texts = this._skillTexts;
            const branch = CAMPAIGN_SKILL_BRANCHES[this.model.campaignSkillBranch];
            if (completed && this.model.canChooseCampaignSkillBranch) {
                this._button(details, 0, row + 22 * u, innerWidth, 44 * u, texts.CHOICE_AVAILABLE,
                    () => this.scene.start(SCENE_NAMES.UPGRADE, { showSkills: true, fromCampaign: true }));
                row += 49 * u;
            } else {
                const reward = skillIndex === 0 ? texts.BRANCH_REWARD : branch ? texts[branch.skills[skillIndex]] : texts.TIER_REWARD;
                addLine((completed ? texts.RECEIVED : texts.REWARD).replace('{reward}', reward), '#e4c990');
            }
        }
        addLine(this._getText(!available ? TEXT_KEYS.LOCKED_HINT : completed ? TEXT_KEYS.LIBERATED : TEXT_KEYS.CURRENT)
            .replace('{level}', level.index - 1), available ? '#e4c990' : '#b5c7bd');
        if (available) {
            const best = this.model.getMissionBestKills(level.index);
            addLine(this._getText('BEST_KILLS').replace('{count}', best).replace('{total}', level.enemies), '#f0d7a7');
        }
        const types = Object.values(ENEMIES).filter(enemy => enemy.entryLevel <= level.index)
            .map(enemy => this._getText(TEXT_KEYS.TYPE_ + enemy.texture.toUpperCase()));
        addLine(types.join(' · '), '#b3c9bc');
        if (p.height >= Math.max(370 * u, row + 218 * u)) {
            addLine(this._getText(TEXT_KEYS.TARGETS).replace('{count}', level.enemies), '#d3dfd2');
            addLine(this._getText(TEXT_KEYS.RECORD).replace('{score}', this.model.getLevelHiScore(level.index)), '#a3b9ab');
        }
        const sideBySide = p.height < row + 157 * u;
        details.setScale(Math.min(1, (p.height - (sideBySide ? 105 : 157) * u) / row));
        const width = sideBySide ? (p.width - 40 * u) / 2 : p.width - 32 * u;
        const center = p.x + p.width / 2;
        const offset = sideBySide ? (width + 8 * u) / 2 : 0;
        this._briefingButton = this._button(root, center - offset, p.y + p.height - (sideBySide ? 28 : 80) * u,
            width, 44 * u, this._getText(this._lastBriefingLevel === level.index ? TEXT_KEYS.REPLAY_BRIEFING : TEXT_KEYS.BRIEFING),
            () => this._playBriefing(level.index), available);
        this._startButton = this._button(root, center + offset, p.y + p.height - 28 * u,
            width, 44 * u, this._getText(available ? TEXT_KEYS.START : TEXT_KEYS.LOCKED), () => this._startMission(), available, true);
    }

    _selectMission(level) {
        if (this._busy) return;
        this._selected = level;
        this._render();
    }

    _startMission() {
        if (this._busy || this._selected.index > this.model.currentLevelScene) return;
        this._gameStart(this._selected);
    }

    async _playBriefing(index) {
        if (this._busy) return false;
        this._busy = true;
        this._closeModal();
        try {
            await delayInMSec(this, TIMING.CAMPAIGN_SCENE.PLAY_BRIEFING_DELAY_MS);
            await this._dialogBoxController.flowShow(index);
            if (!this.sys.isActive()) return false;
            if (index > 0) this._lastBriefingLevel = index;
            return true;
        } finally {
            if (this.sys.isActive()) {
                this._busy = false;
                if (this._needsLayout) { this._needsLayout = false; this._render(); }
                else this._renderPanel();
            }
        }
    }

    _modalFrame(title, height) {
        this._closeModal();
        const u = this._unit;
        const width = Math.min(440 * u, screenData.width - 32 * u);
        const x = (screenData.left + screenData.right) / 2;
        const y = (screenData.top + screenData.bottom) / 2;
        const root = this.add.container().setDepth(DEPTH_LAYERS.UI);
        this._modal = root;
        const cover = this.add.rectangle(x, y, screenData.width, screenData.height, 0x071616, 0.8).setInteractive();
        cover.on(INPUT_EVENTS.POINTERUP, () => this._closeModal());
        const panel = this.add.rectangle(x, y, width, height, 0x203a38).setInteractive();
        root.add([cover, panel]);
        this._text(x - width / 2 + 18 * u, y - height / 2 + 18 * u, title, 20, '#f3ead6', root);
        this._modalClose = this._button(root, x + width / 2 - 24 * u, y - height / 2 + 25 * u,
            44 * u, 44 * u, '×', () => this._closeModal());
        this._modalClose.label.setFontSize(22 * u);
        return { root, left: x - width / 2, top: y - height / 2, width };
    }

    _closeModal() {
        this._modal?.destroy();
        this._modal = null;
    }

    _openCluster(levels) {
        if (this._busy) return;
        const u = this._unit;
        const frame = this._modalFrame(this._getText(TEXT_KEYS.KYIV_MISSIONS), 232 * u);
        this._clusterButtons = levels.map((level, index) => this._button(frame.root,
            frame.left + frame.width / 2, frame.top + (82 + index * 52) * u,
            frame.width - 32 * u, 44 * u,
            level.index + ' · ' + this._getText(TEXT_KEYS.LEVEL_ + level.index + '_NAME'),
            () => this._selectMission(level), true, level.index === this._selected.index));
    }

    _openReport() {
        if (this._busy) return;
        const u = this._unit;
        const frame = this._modalFrame(this._getText(TEXT_KEYS.REPORT_TITLE), 264 * u);
        Object.entries(CASUALTIES).forEach(([key, text], index) => {
            const y = frame.top + (76 + index * 36) * u;
            this._text(frame.left + 20 * u, y, this._getText(text), 15, '#b8cdbf', frame.root);
            this._text(frame.left + frame.width - 20 * u, y, String(this.model.casualties[key]), 18,
                '#efdab1', frame.root).setOrigin(1, 0);
        });
        this._text(frame.left + 20 * u, frame.top + 226 * u,
            this._getText(TEXT_KEYS.RECORD).replace('{score}', this.model.getLevelHiScore(this._selected.index)), 13, '#9cb5a6', frame.root);
    }

    _createSounds() {
        this.sounds = {
            click: this.sound.add(SOUND_KEYS.CLICK),
            fire_effect: this.sound.add(SOUND_KEYS.FIRE_EFFECT),
            campaign_complete_song: this.sound.add(SOUND_KEYS.CAMPAIGN_COMPLETE_SONG),
        };
        for (let i = 0; i <= CAMPAIGN_LEVELS.length; i++) {
            const lines = this.cache.json.get('dialogues' + i);
            lines.forEach((line, index) => {
                if (line.audio !== false) {
                    const name = 'level' + i + '_text' + index + '_' + this.model.lang;
                    this.sounds[name] = this.sound.add(name);
                }
            });
        }
    }

    async _gameStart(info) {
        this._busy = true;
        this.sounds.fire_effect.stop();
        this.sounds.campaign_complete_song.stop();
        const cover = this.add.rectangle(config.width / 2, config.height / 2, config.width, config.height,
            0x071616, 0).setInteractive().setDepth(DEPTH_LAYERS.COVER_SCREEN);
        const sound = this._playTransitionSound(SOUND_KEYS.READY);
        await tweenPromise(this, {
            targets: cover, fillAlpha: 1, duration: sound.duration * TIMING.CAMPAIGN_SCENE.GAME_START_DURATION_FACTOR,
        });
        this.scene.start(SCENE_NAMES.GAME, info);
    }
}
