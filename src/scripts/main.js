import { StorageService } from './StorageService';
import { installFrameLimit } from './frameRate';
import { GameModel } from './GameModel';
import * as Phaser from 'phaser';
import { installTvInput } from './tvInput';
import { desktop, androidTV } from './platform';
import { startupText } from './startupLanguage';
import languageCatalog from '../assets/texts/languages.json';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { CreditsScene } from './scenes/CreditsScene';
import { GameTypeSelect } from './scenes/GameTypeSelect';
import { CampaignScene } from './scenes/CampaignScene';
import { PauseScene } from './scenes/PauseScene';
import { UpgradeScene } from './scenes/UpgradeScene';
import { PreloadScene } from './scenes/PreloadScene';
import { SetLanguageScene } from './scenes/SetLanguageScene';
import { DisclaimerScene } from './scenes/DisclaimerScene';
import { InfoScene } from './scenes/InfoScene';
import { SettingsScene } from './scenes/SettingsScene';
import { AchievementsScene } from './scenes/AchievementsScene';
import { AchievementNotice } from './scenes/AchievementNotice';
import { SCENE_NAMES } from './constants';
import { getFontName } from './Utils';
import { RENDER_SCALE, restartStandard, screenData, STARTUP_VIEWPORT_READY, VIEW_HEIGHT } from './viewport';

const renderHeight = VIEW_HEIGHT * RENDER_SCALE;
const renderWidth = (width, height) => Math.round(renderHeight * (desktop ? 16 / 9 : Math.max(1.5, width / height)));
document.documentElement.classList.toggle('desktop', desktop);
const config = {
    type: Phaser.AUTO,
    // Keep filtered textures, avoid multisampling the entire WebGL framebuffer.
    antialiasGL: false,
    antialias: true,
    height: renderHeight,
    input: {
		activePointers: 5,
	},
    callbacks: {
        preBoot: instance => {
            installFrameLimit(instance.loop, GameModel.getInstance());
            instance.scale.on(Phaser.Scale.Events.RESIZE, gameSize => {
                screenData.width = gameSize.width / RENDER_SCALE;
                screenData.right = gameSize.width / RENDER_SCALE;
                screenData.height = VIEW_HEIGHT;
                screenData.bottom = VIEW_HEIGHT;
            });
        },
        postBoot: instance => {
            const gl = instance.renderer.gl;
            if (RENDER_SCALE > 1 && gl && (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096
                || gl.drawingBufferHeight < renderHeight)) {
                restartStandard();
                return;
            }
            instance.events.once(STARTUP_VIEWPORT_READY, () => {
                instance.events.on(Phaser.Core.Events.POST_STEP, () => {
                    if (desktop || suspended || portrait.matches) return;
                    const battle = instance.scene.getScene(SCENE_NAMES.GAME);
                    if (battle?.sys.isActive() || battle?.sys.isPaused()) return;
                    const bounds = gameHost.getBoundingClientRect();
                    if (bounds.height && bounds.width >= bounds.height) {
                        const width = renderWidth(bounds.width, bounds.height);
                        if (instance.scale.gameSize.width !== width) instance.scale.setGameSize(width, renderHeight);
                    }
                });
                const { width, height } = gameHost.getBoundingClientRect();
                if (height > 0 && width >= height) {
                    instance.scale.setGameSize(renderWidth(width, height), renderHeight);
                }
            });
            // The page lifecycle owns sound pausing, including overlapping pause reasons.
            instance.sound.pauseOnBlur = false;
            instance.renderer?.on(Phaser.Renderer.Events.LOSE_WEBGL, updatePageLifecycle);
            instance.renderer?.on(Phaser.Renderer.Events.RESTORE_WEBGL, updatePageLifecycle);
            if (androidTV) installTvInput(instance);
            queueMicrotask(updatePageLifecycle);
        },
    },
    physics: {
        default: 'arcade',
        arcade: {
            debug: false,
        }
    },

    backgroundColor: '#000000',
    orientation: Phaser.Scale.LANDSCAPE,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        parent: 'gameDiv',
        fullscreenTarget: document.documentElement,
    },

    scene: [BootScene, DisclaimerScene, SetLanguageScene, PreloadScene, GameTypeSelect, CampaignScene, GameScene, CreditsScene, PauseScene, UpgradeScene, InfoScene, SettingsScene, AchievementsScene, AchievementNotice],
};

document.title = startupText('PageTitle');

const rotateDeviceText = document.getElementById('rotate-device-text');
languageCatalog.languages.forEach((language, index) => {
    if (index > 0) {
        rotateDeviceText.appendChild(document.createElement('br'));
    }
    const line = document.createElement('span');
    line.style.fontFamily = getFontName(language.id) + ', sans-serif';
    line.textContent = language.rotate;
    rotateDeviceText.appendChild(line);
});

const portrait = window.matchMedia('(orientation: portrait)');
const gameHost = document.getElementById('gameDiv');
export let game;
let suspended = false;
let pageHidden = false;
let pageFrozen = false;
let windowBlurred = false;
let androidPaused = false;
let pausedSounds = [];

window.addEventListener('android-safe-area', event => {
    for (const side of ['left', 'right', 'top', 'bottom']) {
        document.documentElement.style.setProperty('--safe-' + side, Math.max(0, event.detail[side] || 0) + 'px');
    }
    const battle = game?.scene.getScene(SCENE_NAMES.GAME);
    if (battle?.sys.isActive() || battle?.sys.isPaused()) battle.controls && battle._layoutBattle();
});

window.addEventListener('android-lifecycle', event => {
    androidPaused = event.detail;
    updatePageLifecycle();
});

function handleBattlePause(event) {
    if (!game?.isRunning) return;
    const battle = game.scene.getScene(SCENE_NAMES.GAME);
    const pause = game.scene.getScene(SCENE_NAMES.PAUSE);
    if (pause?.sys.isActive()) {
        event.preventDefault();
        if (!suspended) pause.resumeBattle();
    } else if (battle?.sys.isActive() || battle?.sys.isPaused()) {
        event.preventDefault();
        if (!suspended && battle.sys.isActive()) {
            if (battle._roundEnding && event.type === 'android-back') battle._leaveResult();
            else if (!battle._roundEnding) battle.openPause();
        }
    } else if (event.type === 'android-back') {
        const scene = game.scene.getScenes(true).find(item => item.sys.settings.key !== SCENE_NAMES.ACHIEVEMENT_NOTICE);
        const key = scene?.sys.settings.key;
        if ([SCENE_NAMES.SETTINGS, SCENE_NAMES.INFO, SCENE_NAMES.ACHIEVEMENTS, SCENE_NAMES.UPGRADE, SCENE_NAMES.CAMPAIGN, SCENE_NAMES.CREDITS].includes(key)) {
            event.preventDefault();
            if (scene._hasDialog) {
                scene._confirmingReset = scene._choosingMovement = scene._fpsWarning = false;
                scene._render();
            } else if (scene._modal?.active) {
                scene._closeModal();
            } else if (scene._dialogBoxController?.showing) {
                scene._dialogBoxController.cancel();
            } else if (key === SCENE_NAMES.CREDITS) {
                scene.scene.start(SCENE_NAMES.MAIN_MENU);
            } else scene._onReturnButtonClick();
        }
    }
}
window.addEventListener('android-back', handleBattlePause);
if (desktop) {
    window.addEventListener('keydown', event => {
        if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
        if (['Escape', 'KeyP'].includes(event.code)) handleBattlePause(event);
    });
}

function releaseHeldInput() {
    const battle = game.scene.getScene(SCENE_NAMES.GAME);
    if (battle?.sys.isActive() || battle?.sys.isPaused()) {
        battle.controls?.resetInput();
    }
    game.input.pointers.forEach(pointer => pointer.reset());
}

function resumeAudioContext() {
    const sound = game?.sound;
    const context = sound?.context;
    if (!suspended && !sound?.locked && context && ['suspended', 'interrupted'].includes(context.state)) {
        context.resume().catch(() => {});
    }
}

function refreshGameDisplay(force = false) {
    if (!game?.isRunning || (!desktop && portrait.matches)) {
        return;
    }
    const boundsChanged = game.scale.getParentBounds();
    if (boundsChanged || force) {
        game.scale.refresh();
    }
}

function updatePageLifecycle() {
    const shouldPause = androidPaused || (!desktop && portrait.matches) || document.hidden || pageHidden || pageFrozen || windowBlurred
        || Boolean(game?.renderer?.contextLost);
    if (!game) {
        const { width, height } = gameHost.getBoundingClientRect();
        if (!shouldPause && height > 0 && width > 0 && (desktop || width >= height)) {
            // Use the window dimensions provisionally until the disclaimer completes.
            game = new Phaser.Game({ ...config, width: renderWidth(width, height) });
        }
        return;
    }
    if (!game.isRunning) {
        return;
    }
    if (shouldPause === suspended) {
        resumeAudioContext();
        return;
    }
    suspended = shouldPause;
    if (suspended) {
        game.input.enabled = false;
        releaseHeldInput();
        game.pause();
        pausedSounds = game.sound.sounds.filter(sound => sound.isPlaying && sound.pause());
        return;
    }

    refreshGameDisplay(true);
    game.loop.resetDelta();
    releaseHeldInput();
    resumeAudioContext();
    pausedSounds.forEach(sound => {
        if (sound.manager && sound.isPaused) sound.resume();
    });
    pausedSounds = [];
    game.input.enabled = true;
    game.resume();
    if (!desktop) {
        const battle = game.scene.getScene(SCENE_NAMES.GAME);
        if (battle?.sys.isActive() && !battle._roundEnding) battle.openPause();
    }
}

const fonts = languageCatalog.languages.map(({ id }) => document.fonts.load(`16px ${getFontName(id)}`));
function showStartupMessage(message) {
    const panel = document.createElement('div');
    panel.className = 'asset-load-report';
    panel.textContent = message;
    document.body.appendChild(panel);
}

async function startWithSaveAccess() {
    StorageService.load();
    if (StorageService.unsupportedSave) {
        showStartupMessage(startupText('UnsupportedSave'));
        return;
    }
    if (StorageService.needsRecovery) {
        if (!window.confirm(startupText('DamagedSave'))) {
            showStartupMessage(startupText('Restart'));
            return;
        }
        StorageService.startNewSave();
    }
    if (StorageService.recoveryMessage) window.alert(startupText(StorageService.recoveryMessage));
    await Promise.allSettled(fonts);

    portrait.addEventListener('change', updatePageLifecycle);
    const hostResize = new ResizeObserver(() => {
        updatePageLifecycle();
        refreshGameDisplay();
    });
    hostResize.observe(gameHost);
    const onOrientationChange = () => {
        if (game?.isRunning) releaseHeldInput();
        updatePageLifecycle();
    };
    if (screen.orientation?.addEventListener) {
        screen.orientation.addEventListener('change', onOrientationChange);
    } else {
        window.addEventListener('orientationchange', onOrientationChange);
    }
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) windowBlurred = false;
        updatePageLifecycle();
    });
    document.addEventListener('freeze', () => {
        pageFrozen = true;
        updatePageLifecycle();
    });
    document.addEventListener('resume', () => {
        pageFrozen = false;
        updatePageLifecycle();
    });
    window.addEventListener('pagehide', () => {
        pageHidden = true;
        updatePageLifecycle();
    });
    window.addEventListener('pageshow', () => {
        pageHidden = false;
        pageFrozen = false;
        windowBlurred = false;
        updatePageLifecycle();
    });
    window.addEventListener('blur', () => {
        windowBlurred = true;
        updatePageLifecycle();
    });
    window.addEventListener('focus', () => {
        windowBlurred = false;
        updatePageLifecycle();
    });
    window.addEventListener('pointerup', resumeAudioContext, true);
    updatePageLifecycle();
}

if (navigator.locks && !location.href.startsWith('file:///android_asset/')) {
    navigator.locks.request('imd.save.writer', { ifAvailable: true }, async lock => {
        if (!lock) {
            showStartupMessage(startupText('OtherTab'));
            return;
        }
        await startWithSaveAccess();
        await new Promise(() => {});
    });
} else {
    startWithSaveAccess();
}
