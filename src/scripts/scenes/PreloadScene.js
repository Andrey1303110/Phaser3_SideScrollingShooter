import { TIMING } from '../timing';
import { CACHE_KEYS, LIFECYCLE_EVENTS, PLUGIN_KEYS, SOUND_KEYS, TEXTURE_KEYS, resourceKey } from '../identifiers';
import { ATLAS_FILES, AUDIO_FILES, CAMPAIGN_LEVELS, IMAGE_FILES, PARALLAX_IMAGE_FILES, SCENE_NAMES } from '../constants';
import { CommonScene } from './CommonScene';
import { LoadingBar } from '../classes/LoadingBar';
import { tweenPromise } from '../Utils';
import { refreshDragonAppearance } from '../dragonAppearance';
import dialogueCatalog from '../dialogueCatalog.json';

const WEBP_TEXTURES = new Set([
    TEXTURE_KEYS.MARTA, TEXTURE_KEYS.DARYNA, TEXTURE_KEYS.CHIEF_COMMANDER, TEXTURE_KEYS.COMMANDER,
    TEXTURE_KEYS.PRESIDENT, TEXTURE_KEYS.SKOBEEVA, TEXTURE_KEYS.TREES_MID, TEXTURE_KEYS.TREES_NEAR,
    TEXTURE_KEYS.SUN, TEXTURE_KEYS.SUN_SUNSET, TEXTURE_KEYS.MOON, TEXTURE_KEYS.CLOUDS_DAWN, TEXTURE_KEYS.CLOUDS_SUNSET,
]);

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
        this.load.spritesheet(TEXTURE_KEYS.ACHIEVEMENT_PATCHES, './assets/sprites/achievement_patches.webp',
            { frameWidth: 160, frameHeight: 160 });
        this.load.image(TEXTURE_KEYS.VICTORY_BG, "./assets/sprites/victory_bg.webp");
        this.load.image(TEXTURE_KEYS.SKILL_PREVIEW_BG, './assets/sprites/skill_preview_bg.webp');
        this.load.image(TEXTURE_KEYS.SKILL_ICONS, './assets/sprites/skill_icons.png');
        this.load.image(TEXTURE_KEYS.VIP_HELICOPTER, './assets/sprites/vip_helicopter.png');
        this._assetLoadReport.expect('./assets/sprites/vip_helicopter.png', () => this.textures.exists(TEXTURE_KEYS.VIP_HELICOPTER));
        CAMPAIGN_LEVELS.forEach(level => this.load.image(resourceKey.background(level.index), `./assets/sprites/bg${level.index}.webp`));

        ATLAS_FILES.forEach(name => this.load.atlas(name, `./assets/sprites/${name}.png`, `./assets/sprites/${name}.json`));
        for (const name of [...IMAGE_FILES, ...PARALLAX_IMAGE_FILES]) {
            if (this.textures.exists(name)) continue;
            const extension = WEBP_TEXTURES.has(name) ? 'webp' : 'png';
            this.load.image(name, './assets/sprites/' + name + '.' + extension);
        }
        this.cache.audio.remove(SOUND_KEYS.BATTLE_CALL);
        this.load.audio(SOUND_KEYS.BATTLE_CALL, `./assets/sounds/battle_call_${this.model.lang}.mp3`);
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
