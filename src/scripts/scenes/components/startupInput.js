import { desktop, androidTV, playGamesPC } from '../../platform';
import { LIFECYCLE_EVENTS } from '../../identifiers';

export function bindContinueKeys(scene, proceed) {
    if (!desktop) return;
    const onKey = event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
        if (!['Enter', 'NumpadEnter', 'Space'].includes(event.code)) return;
        event.preventDefault();
        if (!event.repeat) proceed();
    };
    window.addEventListener('keydown', onKey);
    scene.events.once(LIFECYCLE_EVENTS.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
}

export async function requestGameFullscreen(scale) {
    if (androidTV || playGamesPC || scale.isFullscreen || document.fullscreenElement || document.webkitFullscreenElement) {
        return;
    }
    // Request directly inside the native gesture so browser activation is still available.
    const target = document.documentElement;
    try {
        if (target.requestFullscreen && document.fullscreenEnabled !== false) {
            await target.requestFullscreen({ navigationUI: 'hide' });
        } else if (document.webkitFullscreenEnabled !== false) {
            await target.webkitRequestFullscreen?.();
        }
    } catch {
        // Keep entering the game when the browser disallows fullscreen.
    }
}
