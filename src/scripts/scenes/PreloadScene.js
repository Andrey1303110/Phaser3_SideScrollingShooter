import { SPRITES, RENDER_SCALE } from '../viewport';
import { prepareAircraftMissiles } from '../prefabs/groundMissileArt';
import { TIMING } from '../timing';
import { CACHE_KEYS, LIFECYCLE_EVENTS, PLUGIN_KEYS, SOUND_KEYS, TEXTURE_KEYS, resourceKey } from '../identifiers';
import { ATLAS_FILES, AUDIO_FILES, IMAGE_FILES, PARALLAX_IMAGE_FILES, SCENE_NAMES } from '../constants';
import { CommonScene } from './CommonScene';
import { LoadingBar } from '../classes/LoadingBar';
import { tweenPromise } from '../Utils';
import { refreshDragonAppearance } from '../dragonAppearance';
import dialogueCatalog from '../dialogueCatalog.json';

const DIALOGUE_IDS = [...dialogueCatalog.campaign, ...dialogueCatalog.dlc];

export class PreloadScene extends CommonScene {
    constructor() {
        super(SCENE_NAMES.PRELOAD);
    }

    init(data) {
        super.init();
        this._destination = data?.returnTo ?? SCENE_NAMES.MAIN_MENU;
    }

    preload() {
        this._createBg();

        this._watchAssetLoading();
        this._preloadTexts();
        this._preloadDialogues();
        this._preloadResources();
        this.load.plugin(PLUGIN_KEYS.REXVIRTUALJOYSTICKPLUGIN, './assets/plugins/rexvirtualjoystickplugin.min.js', true);

        this._setupLoadingBar();
    }

    _preloadTexts() {
        this.cache.json.remove(CACHE_KEYS.TEXTS);
        const path = `./assets/texts/${this.model.lang}.json`;
        this.load.json(CACHE_KEYS.TEXTS, path);
        this._assetLoadReport.expect(path, () => this.cache.json.get(CACHE_KEYS.TEXTS)?.[SCENE_NAMES.MAIN_MENU]);
    }

    _preloadDialogues() {
        const lang = this.model.lang;
        for (const id of DIALOGUE_IDS) {
            const key = resourceKey.dialogues(id);
            const path = `./assets/dialogues/${lang}/${id}.json`;
            this.cache.json.remove(key);
            this.load.once(resourceKey.dialogueLoaded(id), (_, type, lines) => this._preloadVoices(lang, id, lines));
            this.load.json(key, path);
            this._assetLoadReport.expect(path, () => Array.isArray(this.cache.json.get(key)));
        }
    }

    _preloadVoices(lang, id, lines) {
        if (!Array.isArray(lines) || this.game.config.audio?.noAudio) {
            return;
        }
        for (const [index, line] of lines.entries()) {
            if (line.audio === false) {
                continue;
            }
            const key = resourceKey.voice(id, index, lang);
            const path = `./assets/voices/${lang}/${id}/${index}.mp3`;
            this.load.audio(key, path);
            this._assetLoadReport.expect(path, () => this.cache.audio.exists(key));
        }
    }

    _preloadResources() {
        this.load.spritesheet(TEXTURE_KEYS.ACHIEVEMENT_PATCHES, SPRITES + 'achievement_patches.png',
            { frameWidth: 160 * RENDER_SCALE, frameHeight: 160 * RENDER_SCALE });
        this.load.image(TEXTURE_KEYS.VICTORY_BG, SPRITES + "victory_bg.jpg");
        this.load.image(TEXTURE_KEYS.SKILL_PREVIEW_BG, SPRITES + 'skill_preview_bg.png');
        this.load.image(TEXTURE_KEYS.SKILL_ICONS, SPRITES + 'skill_icons.png');
        this.load.image(TEXTURE_KEYS.DLC_SKILL_ICONS, SPRITES + 'dlc_skill_icons.png');
        this.load.image(TEXTURE_KEYS.ALLIED_F16, SPRITES + 'allied_f16.png');
        for (const key of [TEXTURE_KEYS.VIP_HELICOPTER, TEXTURE_KEYS.BLACK_HAWK]) {
            const path = SPRITES + key + '.png';
            if (!this.textures.exists(key)) this.load.image(key, path);
            this._assetLoadReport.expect(path, () => this.textures.exists(key));
        }
        // Only city badges need permanent access to a campaign background.
        for (const index of [4, 8, 12, 14]) this.load.image(resourceKey.background(index), SPRITES + 'bg' + index + '.png');

        ATLAS_FILES.forEach(name => this.load.atlas(name, SPRITES + `${name}.png`, SPRITES + `${name}.json`));
        prepareAircraftMissiles(this.textures);
        IMAGE_FILES.filter(name => !this.textures.exists(name)).forEach(name => this.load.image(name, SPRITES + `${name}.png`));
        PARALLAX_IMAGE_FILES.filter(name => !this.textures.exists(name)).forEach(name => this.load.image(name, SPRITES + `${name}.png`));
        this.cache.audio.remove(SOUND_KEYS.BATTLE_CALL);
        this.load.audio(SOUND_KEYS.BATTLE_CALL, `./assets/sounds/battle_call_${this.model.lang}.mp3`);
        this.load.audio(SOUND_KEYS.DEFEAT, './assets/sounds/defeat.wav');
        this.load.audio(SOUND_KEYS.BATTLE_BEAT, './assets/sounds/battle_beat.wav');
        this.load.audio(SOUND_KEYS.MAP_THEME, './assets/sounds/map_theme.wav');
        this.load.audio(SOUND_KEYS.ESCORT_HULL_HIT, './assets/sounds/escort_hull_hit.wav');
        AUDIO_FILES.filter(name => !this.cache.audio.exists(name)).forEach(name => this.load.audio(name, `./assets/sounds/${name}.mp3`));
    }

    _setupLoadingBar() {
        this._loadingBar = new LoadingBar(this);
        this.load.once(LIFECYCLE_EVENTS.COMPLETE, () => this._onLoadComplete());
    }

    async _onLoadComplete() {
        const retry = () => {
            return this.scene.restart({ returnTo: this._destination });
        };
        const proceed = () => {
            return this._finishLoading();
        };
        if (this._assetLoadReport.show({ retry, proceed, isOptional: path => path.includes('/assets/voices/') })) {
            return;
        }
        await proceed();
    }

    async _finishLoading() {
        refreshDragonAppearance(this);
        await tweenPromise(this, {
            targets: this._loadingBar.graphicsElements,
            alpha: 0,
            ease: 'Power3',
            duration: TIMING.PRELOAD_SCENE.ON_LOAD_COMPLETE_DURATION_MS,
        });
        if (!this.scene.isActive(SCENE_NAMES.ACHIEVEMENT_NOTICE)) {
            this.scene.launch(SCENE_NAMES.ACHIEVEMENT_NOTICE);
        }
        this.scene.start(this._destination);
    }
}
