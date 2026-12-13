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
