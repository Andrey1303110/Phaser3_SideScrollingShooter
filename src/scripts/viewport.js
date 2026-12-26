import { StorageService } from './StorageService';
import { STORAGE_KEYS } from './identifiers';

export const RENDER_SCALE = StorageService.get(STORAGE_KEYS.GRAPHICS_QUALITY, 'high') === 'standard' ? 1 : 1.5;
export const SPRITES = RENDER_SCALE === 1 ? './assets/sprites/' : './assets/hd/sprites/';

export function restartStandard() {
    StorageService.set(STORAGE_KEYS.GRAPHICS_QUALITY, 'standard');
    StorageService.flush();
    if (!StorageService.dirty) window.location.reload();
}

export function configureCamera(scene) {
    const layout = () => {
        const camera = scene.cameras.main;
        camera.setZoom(RENDER_SCALE).setScroll((screenData.width - camera.width) / 2,
            (screenData.height - camera.height) / 2);
        camera.preRender();
    };
    layout();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, onViewportResize(scene, layout));
}

export const VIEW_HEIGHT = 720;
export const DESIGN_WIDTH = 1280;
export const STARTUP_VIEWPORT_READY = 'startup-viewport-ready';

export const screenData = {
    left: 0,
    top: 0,
    right: DESIGN_WIDTH,
    bottom: VIEW_HEIGHT,
    width: DESIGN_WIDTH,
    height: VIEW_HEIGHT,
};

// Only the active battle uses these expanded coordinates. HUD and menus stay in screen space.
export let battleBounds = screenData;

export function setBattleZoom(zoom) {
    const width = screenData.width / zoom;
    const height = screenData.height / zoom;
    battleBounds = zoom === 1 ? screenData : { left: 0, top: 0, width, height, right: width, bottom: height };
}

export function onViewportResize(scene, layout) {
    let { width, height } = screenData;
    let active = true;
    const resize = () => {
        if (active && (width !== screenData.width || height !== screenData.height)) {
            ({ width, height } = screenData);
            layout();
        }
    };
    const event = Phaser.Scale.Events.RESIZE;
    scene.scale.on(event, resize);
    return () => {
        active = false;
        scene.scale.off(event, resize);
    };
}

export function resizeOverlay(overlay) {
    const { width, height } = screenData;
    overlay.setPosition(width / 2, height / 2).setSize(width, height);
}

// Convert browser / Android safe insets from CSS pixels into game coordinates.
export function safeInsets(scene) {
    const style = getComputedStyle(document.documentElement);
    const rect = scene.game.canvas.getBoundingClientRect();
    const scale = rect.height / VIEW_HEIGHT || 1;
    // Ignore safe areas already covered by the margins around the canvas.
    const read = (side, margin) => Math.max(0, (parseFloat(style.getPropertyValue('--safe-' + side)) || 0) - margin) / scale;
    return {
        left: read('left', rect.left), right: read('right', window.innerWidth - rect.right),
        top: read('top', rect.top), bottom: read('bottom', window.innerHeight - rect.bottom),
    };
}
