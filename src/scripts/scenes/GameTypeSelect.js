import { createDeveloperPanel } from './components/developerPanel';
import { createCrystal } from './components/crystal';
import { TIMING } from '../timing';
import { ANIMATION_KEYS, FRAME_KEYS, INPUT_EVENTS, LIFECYCLE_EVENTS, SOUND_KEYS, TEXTURE_KEYS, TEXT_KEYS } from '../identifiers';
import { screenData, tweenPromise } from '../Utils';
import { SCENE_NAMES, UNLIMITED_LEVEL, CAMPAIGN_LEVELS, MENU_UNLOCKS } from '../constants';
import { CommonScene } from './CommonScene';
import { UI, createButton, uiText } from '../ui';
import { syncPreviewFlight } from './components/previewFlight';
import { DESIGN_WIDTH, VIEW_HEIGHT, onViewportResize } from '../viewport';

const ACTIONS = [
    { text: TEXT_KEYS.CAMPAIGN, scene: SCENE_NAMES.CAMPAIGN, icon: TEXTURE_KEYS.FLAG, primary: true },
    { text: TEXT_KEYS.UPGRADE, scene: SCENE_NAMES.UPGRADE, icon: SOUND_KEYS.UPGRADE, caption: TEXT_KEYS.UPGRADE_HINT,
        after: MENU_UNLOCKS.UPGRADE, guide: 'TOUR_UPGRADE' },
    { text: TEXT_KEYS.ACHIEVEMENTS, scene: SCENE_NAMES.ACHIEVEMENTS, icon: TEXTURE_KEYS.ACHIEVEMENT_PATCHES, caption: TEXT_KEYS.ACHIEVEMENTS_HINT,
        after: MENU_UNLOCKS.ACHIEVEMENTS, guide: 'TOUR_ACHIEVEMENTS' },
    { text: TEXT_KEYS.UNLIM, scene: SCENE_NAMES.GAME, icon: 'infinity', caption: TEXT_KEYS.SURVIVAL_HINT,
        after: MENU_UNLOCKS.SURVIVAL, guide: 'TOUR_SURVIVAL' },
];

export class GameTypeSelect extends CommonScene {
    constructor() {
        super(SCENE_NAMES.MAIN_MENU);
    }

    init() {
        super.init();
        this._transitioning = false;
        this._cardsEntered = false;
        this._developerOpen = false;
    }

    create() {
        this.sound.stopByKey(SOUND_KEYS.WINGS);
        this.sounds = { wings: this.sound.add(SOUND_KEYS.WINGS) };
        this._build();
        const resize = () => {
            if (this._transitioning) {
                return;
            }
            this.sounds.wings.stop();
            this.tweens.killAll();
            this.children.removeAll(true);
            this._developerOpen ? this._showDeveloperPanel() : this._build(!this._cardsEntered);
        };
        this.events.once(LIFECYCLE_EVENTS.SHUTDOWN, onViewportResize(this, resize));
    }

    _build(animate = true) {
        const tour = ACTIONS.find(action => action.after === this.model.menuTour);
        if (tour) animate = false;
        const u = this._unit = screenData.height / VIEW_HEIGHT;
        const referenceWidth = Math.min(screenData.width, DESIGN_WIDTH * 1.22 * u);
        const margin = this._sideMargin = (screenData.width - referenceWidth) / 2 + referenceWidth * 0.055;
        const width = screenData.width - margin * 2;
        const actionWidth = width * 0.49;
        const left = screenData.left + margin;
        const actionX = screenData.right - margin - actionWidth;
        this._buttons = [];
        this._createBg();
        this.add.rectangle(screenData.left, screenData.top, screenData.width, screenData.height,
            0x102323, 0.76).setOrigin(0);
        const footerUnit = Math.min(u, width / 1110);
        const footerWidth = (214 + 22 + 368) * footerUnit;
        this._createHero(left + footerWidth / 2, Math.min(footerWidth, actionX - left - 24 * u));

        const cardHeight = 120 * u;
        const titleWidth = actionWidth - Math.min(122 * u, actionWidth * 0.25) - Math.min(49 * u, actionWidth * 0.12) - 10 * u;
        const measure = this.add.text(0, 0, '', { ...uiText(46 * u), fontFamily: 'Arial', fontStyle: 'bold' });
        this._titleScale = Math.min(1, ...ACTIONS.map(action => titleWidth / measure.setText(this._getText(action.text)).width));
        measure.destroy();
        const gap = 18 * u;
        const top = screenData.top + 26 * u;
        ACTIONS.forEach((action, index) => {
            const button = this._createAction(actionX, top + index * (cardHeight + gap),
                actionWidth, cardHeight, action);
            this._buttons.push(button);
            if (animate) {
                button.setAlpha(0);
                button.hitArea.input.enabled = false;
            }
        });
        this._createFooter(left, footerUnit);
        if (tour) {
            this._cardsEntered = true;
            this._showUnlock(tour, left, actionX, actionWidth, cardHeight);
        }
        if (animate) {
            this._showCards(this._buttons);
        }
    }

    async _showCards(buttons) {
        for (const button of buttons) {
            if (!button.active || this._transitioning || buttons !== this._buttons) {
                return;
            }
            const { x, y } = button;
            button.setScale(0.96).setPosition(x + 32 * this._unit, y + 12 * this._unit);
            await tweenPromise(this, {
                targets: button, alpha: 1, scale: 1, x, y,
                duration: TIMING.GAME_TYPE_SELECT.BUILD_DURATION_MS, ease: 'Cubic.Out',
            });
            if (!button.active || buttons !== this._buttons) {
                return;
            }
            button.hitArea.input.enabled = !button.locked;
        }
        this._cardsEntered = true;
    }

    _showUnlock(action, left, actionX, width, height) {
        const u = this._unit;
        const target = this._buttons[ACTIONS.indexOf(action)];
        const shade = this.add.rectangle(screenData.left, screenData.top, screenData.width, screenData.height,
            0x020a0b, 0.92).setOrigin(0).setInteractive();
        target.setDepth(1);
        target.hitArea.input.enabled = false;
        const rim = this.add.graphics().setDepth(2).lineStyle(4 * u, 0xffd18b)
            .strokeRoundedRect(actionX, target.y, width, height, 20 * u);
        const pulse = this.tweens.add({ targets: rim, alpha: 0.4, yoyo: true, repeat: -1, duration: 650 });
        const x = left + width / 2;
        const y = screenData.top + 350 * u;
        const panel = this.add.graphics().fillStyle(0x112928).lineStyle(2 * u, 0x45665b)
            .fillRoundedRect(left, y - 254 * u, width, 540 * u, 26 * u)
            .strokeRoundedRect(left, y - 254 * u, width, 540 * u, 26 * u);
        const innerWidth = width * 0.92;
        const label = (text, offset, size, color, wrap = false) => {
            const item = this.add.text(x, y + offset * u, text, {
                ...uiText(size * u, color), fontFamily: 'Arial', align: 'center', fontStyle: wrap ? 'normal' : 'bold',
                wordWrap: wrap ? { width: innerWidth, useAdvancedWrap: true } : undefined,
            }).setOrigin(0.5);
            return item.setScale(Math.min(1, innerWidth / item.width, (wrap ? 190 : 70) * u / item.height));
        };
        const heading = label(this._getText('UNLOCKED'), -184, 25, '#f4c580');
        const title = label(this._getText(action.text), -112, 52, '#fff4dc');
        const body = label(this._getText(action.guide), 30, 32, '#deede4', true);
        const next = createButton(this, {
            x, y: y + 196 * u, width: Math.min(width, 330 * u), height: 84 * u, fontSize: 34 * u,
            variant: 'primary', text: this._getText('TOUR_DONE'),
            onPress: () => {
                this._playClick();
                pulse.remove();
                target.setDepth(0);
                target.hitArea.input.enabled = true;
                [shade, panel, rim, heading, title, body, next.root].forEach(item => item.destroy());
                this.model.finishMenuTour();
            },
        });
    }

    _createHero(x, width) {
        const u = this._unit;
        const top = screenData.top + 51 * u;
        const tagline = this.add.text(x, top, this._getText(TEXT_KEYS.TAGLINE), {
            ...uiText(Math.min(32 * u, width * 0.065)), fontFamily: 'Arial',
            fontStyle: 'bold', color: '#dfbe87',
        });
        tagline.setScale(Math.min(1, (width - 64 * u) / tagline.width));
        const start = x - (tagline.displayWidth + 64 * u) / 2;
        tagline.setX(start + 64 * u);
        this.add.rectangle(start, top + 15 * u, 42 * u, 4 * u, 0xe0b36b).setOrigin(0, 0.5);
        const title = this.add.text(x, tagline.getBounds().bottom + 23 * u, this._getText('GAME_TITLE'), {
            ...uiText(Math.min(90 * u, width * 0.166)), fontFamily: 'Arial',
            fontStyle: 'bold', color: '#f6edda', lineSpacing: -7 * u, align: 'center',
        }).setOrigin(0.5, 0);
        const areaTop = title.getBounds().bottom + 9 * u;
        const areaBottom = screenData.bottom - 154 * u;
        const dragonWidth = Math.min(267 * u, width * 0.66, (areaBottom - areaTop) * 153 / 119);
        const y = (areaTop + areaBottom) / 2;
        const glow = this.add.graphics();
        for (let i = 4; i >= 1; i--) {
            glow.fillStyle(0x86b787, 0.025).fillCircle(x, y, dragonWidth * (0.35 + i * 0.12));
        }
        this.add.ellipse(x, areaBottom + 3 * u, dragonWidth * 0.78, 13 * u, 0x071516, 0.45);
        if (!this.anims.exists(ANIMATION_KEYS.MENU_FLY)) {
            this.anims.create({
                key: ANIMATION_KEYS.MENU_FLY,
                frames: this.anims.generateFrameNames(TEXTURE_KEYS.DRAGON, { prefix: TEXTURE_KEYS.DRAGON, start: 1, end: 12 }),
                frameRate: TIMING.GAME_TYPE_SELECT.CREATE_HERO_FRAME_RATE_FPS, repeat: -1,
            });
        }
        this._dragon = this.add.sprite(x, y, TEXTURE_KEYS.DRAGON, FRAME_KEYS.DRAGON1)
            .play(ANIMATION_KEYS.MENU_FLY);
        this._dragon.setScale(dragonWidth / this._dragon.width);
        syncPreviewFlight(this._dragon, y, 7 * u, this.sounds.wings);
    }

    _createAction(x, y, width, height, action) {
        const u = this._unit;
        const radius = 20 * u;
        const button = this.add.container(x, y);
        button.locked = this.model.currentLevelScene <= (action.after ?? 0);
        const background = this.add.graphics();
        const draw = pressed => {
            background.clear();
            background.fillStyle(0x061718, 0.3)
                .fillRoundedRect(0, 4 * u, width, height, radius);
            background.fillStyle(action.primary ? (pressed ? UI.colors.primaryPressed : UI.colors.primary)
                : (pressed ? UI.colors.secondaryPressed : UI.colors.secondary))
                .lineStyle(u, action.primary ? 0x79bb8b : 0x3d5754, pressed ? 1 : 0.7)
                .fillRoundedRect(0, 0, width, height, radius)
                .strokeRoundedRect(0, 0, width, height, radius);
        };
        draw(false);
        const firstUpgrade = action.scene === SCENE_NAMES.UPGRADE && this.model.currentLevelScene === 2
            && this.model.money > 0 && Object.values(this.model.currentUpgradableStats).every(level => level === 1);
        if (!button.locked && (firstUpgrade || (action.scene === SCENE_NAMES.ACHIEVEMENTS && this.model.achievements.hasUnclaimed()))) {
            const rim = this.add.graphics().lineStyle(2 * u, 0xe9c17c)
                .strokeRoundedRect(0, 0, width, height, radius);
            button.add([background, rim]);
            this.tweens.add({ targets: rim, alpha: 0.35, duration: 850, yoyo: true, repeat: -1 });
        }
        const titleX = Math.min(122 * u, width * 0.25);
        const arrowInset = Math.min(49 * u, width * 0.12);
        const textWidth = width - titleX - arrowInset - 10 * u;
        const title = this.add.text(titleX, 0, this._getText(action.text), {
            ...uiText(46 * u, '#f6f1e4'), fontFamily: 'Arial', fontStyle: 'bold',
        });
        title.setScale(this._titleScale);
        const hint = button.locked ? this._getText('LOCKED').replace('{level}', action.after) : this._actionCaption(action);
        const caption = this.add.text(titleX, 0, hint, {
            ...uiText(26 * u, action.primary ? '#d4e8d0' : '#c1d1c9'), fontFamily: 'Arial',
            wordWrap: { width: textWidth, useAdvancedWrap: true },
        });
        const gap = 4 * u;
        const fit = Math.min(1, (height - 20 * u - title.displayHeight - gap) / caption.height);
        title.setY((height - title.displayHeight - gap - caption.height * fit) / 2);
        caption.setScale(fit).setY(title.y + title.displayHeight + gap);
        button.add([background, title, caption]);
        if (button.locked) {
            title.setAlpha(0.55);
            caption.setColor('#e4c08e');
        }
        this._drawIcon(button, button.locked ? 'lock' : 'arrow', width - arrowInset + 4.5 * u, height / 2, u);
        this._drawIcon(button, action.icon, titleX * 0.53, height / 2, titleX / 67);
        const hitArea = this.add.zone(width / 2, height / 2, width, height)
            .setInteractive({ useHandCursor: true });
        if (button.locked) hitArea.input.enabled = false;
        else this._bindPress(hitArea, () => this._gameSelect(button, action.scene), draw);
        button.add(hitArea);
        button.hitArea = hitArea;
        button.buttonText = title;
        button.caption = caption;
        return button;
    }

    _actionCaption(action) {
        if (action.caption) {
            return this._getText(action.caption);
        }
        const level = this.model.currentLevelScene;
        const total = CAMPAIGN_LEVELS.length;
        return level > total ? this._getText(TEXT_KEYS.CAMPAIGN_DONE) : this._getText(TEXT_KEYS.MISSION_HINT)
            .replace('{level}', level).replace('{total}', total);
    }

    _drawIcon(parent, icon, x, y, scale) {
        const key = 'mainMenuIcon-' + icon;
        const size = 36;
        if (!this.textures.exists(key)) {
            // Rasterize above the largest Full HD display size, then filter once.
            const density = 3;
            const texture = this.textures.createCanvas(key, size * density, size * density);
            const ctx = texture.getContext();
            ctx.scale(density, density);
            ctx.translate(size / 2, size / 2);
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.lineWidth = 2;
            ctx.strokeStyle = ctx.fillStyle = '#d9e7d0';
            if (icon === 'infinity') {
                ctx.lineWidth = 2.5;
                ctx.stroke(new Path2D('M0 0 C-4 -8 -12 -8 -12 0 C-12 8 -4 8 0 0 C4 -8 12 -8 12 0 C12 8 4 8 0 0 Z'));
            } else if (icon === TEXTURE_KEYS.FLAG) {
                ctx.stroke(new Path2D('M-7 11 V-11'));
                ctx.fill(new Path2D('M-7 -11 L12 -5 L-7 1 Z'));
            } else if (icon === TEXTURE_KEYS.ACHIEVEMENT_PATCHES) {
                ctx.beginPath();
                ctx.arc(0, -3, 8, 0, Math.PI * 2);
                ctx.stroke();
                ctx.stroke(new Path2D('M-5 4 L-7 13 M5 4 L7 13'));
                ctx.beginPath();
                ctx.arc(0, -3, 2.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (icon === SOUND_KEYS.UPGRADE) {
                ctx.stroke(new Path2D('M-9 -2 L0 -10 L9 -2 M-9 8 L0 0 L9 8'));
            } else if (icon === 'lock') {
                ctx.strokeStyle = ctx.fillStyle = '#e4c08e';
                ctx.lineWidth = 3;
                ctx.stroke(new Path2D('M-7 -2 V-7 A7 7 0 0 1 7 -7 V-2'));
                ctx.fillRect(-11, -3, 22, 17);
                ctx.fillStyle = '#102323';
                ctx.fillRect(-2, 2, 4, 7);
            } else if (icon === 'arrow') {
                ctx.strokeStyle = 'rgba(212,225,209,0.8)';
                ctx.lineWidth = 3;
                ctx.stroke(new Path2D('M-4.5 -9 L4.5 0 L-4.5 9'));
            }
            texture.refresh();
        }
        parent.add(this.add.image(x, y, key).setDisplaySize(size * scale, size * scale));
    }

    _bindPress(hitArea, action, draw = () => {}) {
        let pointerId = null;
        hitArea.on(INPUT_EVENTS.POINTEROVER, () => draw(true));
        hitArea.on(INPUT_EVENTS.POINTERDOWN, pointer => {
            if (this._transitioning) {
                return;
            }
            pointerId = pointer.id;
            draw(true);
        });
        hitArea.on(INPUT_EVENTS.POINTEROUT, () => {
            pointerId = null;
            draw(false);
        });
        hitArea.on(INPUT_EVENTS.POINTERUP, pointer => {
            if (pointer.id !== pointerId || this._transitioning) {
                return;
            }
            pointerId = null;
            draw(false);
            action();
        });
    }

    _createFooter(left, u) {
        const y = screenData.bottom - 66 * this._unit;
        this._footerButtons = [TEXT_KEYS.INFO, TEXT_KEYS.SETTINGS].map((key, index) => {
            const text = this._getText(key).toUpperCase();
            const button = createButton(this, {
                x: left + (index ? 420 : 107) * u, y, width: (index ? 368 : 214) * u,
                height: 90 * u, fontSize: 36 * u, text, canPress: () => !this._transitioning,
                onPress: () => this._gameSelect(null, SCENE_NAMES[key]),
            });
            button.label.setFontFamily('Arial');
            button.setText(text);
            return button;
        });
        const wallet = this.add.text(screenData.right - this._sideMargin, y, this.model.money, {
            ...uiText(34 * u), fontFamily: 'Arial', fontStyle: 'bold', color: '#f1deae',
        }).setOrigin(1, 0.5);
        const rubyX = wallet.getBounds().left - 24 * u;
        createCrystal(this, rubyX, y, 26 * u);
        let taps = 0;
        let start = 0;
        this.add.zone(rubyX, y, 64 * u, 80 * u).setInteractive().on('pointerdown', () => {
            if (this._transitioning) return;
            if (!taps || this.time.now - start > TIMING.GAME_TYPE_SELECT.DEV_TAP_WINDOW_MS) {
                taps = 0;
                start = this.time.now;
            }
            if (++taps === 10) this._showDeveloperPanel();
        });
        this.add.text(rubyX - 32 * u, y,
            this._getText(TEXT_KEYS.PLAYER_LEVEL).replace('{level}', this.model.currentLevelPlayer), {
                ...uiText(32 * u), fontFamily: 'Arial', color: '#9db6a8',
            }).setOrigin(1, 0.5);
    }

    _showDeveloperPanel() {
        this._developerOpen = true;
        this.sounds.wings.stop();
        this.tweens.killAll();
        this.children.removeAll(true);
        createDeveloperPanel(this, () => {
            this._developerOpen = false;
            this.children.removeAll(true);
            this._build(false);
        });
    }

    async _gameSelect(button, sceneName) {
        if (this._transitioning) {
            return;
        }
        this._transitioning = true;
        this._dragon.anims.stop();
        this.sounds.wings.stop();
        this._playClick();
        this.tweens.killAll();
        await tweenPromise(this, {
            targets: button ?? this._dragon, alpha: 0.55, duration: TIMING.GAME_TYPE_SELECT.GAME_SELECT_DURATION_MS,
        });
        this._startNewScene(sceneName);
    }

    _startNewScene(sceneName) {
        this.scene.start(sceneName, sceneName === SCENE_NAMES.GAME ? UNLIMITED_LEVEL : {});
    }
}
