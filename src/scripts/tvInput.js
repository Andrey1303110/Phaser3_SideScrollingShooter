import { SCENE_NAMES } from './constants';

// Use the same canvas handlers as a mouse, including drags, nested containers
// and modal hit testing. The disclaimer also listens for DOM pointer events.
export function installTvInput(game) {
    const cursor = document.createElement('div');
    cursor.style.cssText = 'position:fixed;pointer-events:none;z-index:9999;width:2.6vh;height:2.6vh;' +
        'border:0.35vh solid white;border-radius:50%;box-shadow:0 0 0 0.25vh #15242b,0 2px 7px black;' +
        'background:radial-gradient(#ffca54 22%,#0008 25%,transparent 45%);transform:translate(-50%,-50%)';
    document.body.appendChild(cursor);
    const keys = new Set();
    let x = 0.5, y = 0.5, stickX = 0, stickY = 0, held = 0;
    let pressed = false, scene, controls;
    const send = action => {
        const rect = game.canvas.getBoundingClientRect();
        const clientX = rect.left + x * rect.width, clientY = rect.top + y * rect.height;
        cursor.style.left = clientX + 'px';
        cursor.style.top = clientY + 'px';
        cursor.style.backgroundColor = pressed ? '#ffbc36' : '';
        const options = { clientX, clientY, bubbles: true, cancelable: true, buttons: pressed ? 1 : 0,
            button: 0, pointerId: 1, isPrimary: true, pointerType: 'mouse' };
        game.canvas.dispatchEvent(new PointerEvent('pointer' + action, options));
        game.canvas.dispatchEvent(new MouseEvent('mouse' + action, options));
    };
    const reset = () => {
        keys.clear();
        held = stickX = stickY = 0;
        if (controls) controls.tv = null;
        if (pressed) {
            pressed = false;
            game.input.mousePointer.reset();
            game.canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 }));
        }
    };
    function sync() {
        const active = game.scene.getScenes(true).find(s => s.sys.settings.key !== SCENE_NAMES.ACHIEVEMENT_NOTICE);
        const battle = active?.sys.settings.key === SCENE_NAMES.GAME && !active._roundEnding ? active.controls : null;
        if (scene !== active || controls !== battle) {
            reset();
            scene = active;
            controls = battle;
            cursor.hidden = !!controls || !scene || [SCENE_NAMES.PRELOAD, SCENE_NAMES.BOOT].includes(scene.sys.settings.key);
            if (!controls && scene) {
                const key = scene.sys.settings.key;
                x = key === SCENE_NAMES.SET_LANGUAGE ? 0.32 : key === SCENE_NAMES.MAIN_MENU ? 0.75 : 0.5;
                y = key === SCENE_NAMES.MAIN_MENU ? 0.12 : 0.5;
                send('move');
            }
        }
    }
    function update(delta) {
        const dx = Number(keys.has('right')) - Number(keys.has('left')) || stickX;
        const dy = Number(keys.has('down')) - Number(keys.has('up')) || stickY;
        const length = Math.hypot(dx, dy);
        if (controls) {
            controls.tv = { x: dx, y: dy, force: Math.min(1, length), fire: keys.has('select') };
            return;
        }
        if (!length || !scene) { held = 0; return; }
        if (!delta) return;
        const distance = delta * (0.00032 + 0.00074 * Math.min(held / 380, 1));
        held += delta;
        if (scene.sys.settings.key === SCENE_NAMES.DISCLAIMER) {
            if (scene._textLabel) scene._scrollText(dy * distance * 720);
            return;
        }
        if (scene.sys.settings.key === SCENE_NAMES.INFO && dy && scene._maxScroll > 0) {
            const offset = scene._scrollOffset;
            scene._scrollTo(offset + dy * distance * 720);
            if (offset !== scene._scrollOffset) return;
        }
        const clamp = value => Math.max(0.001, Math.min(0.999, value));
        x = clamp(x + dx * distance * game.canvas.height / game.canvas.width);
        y = clamp(y + dy * distance);
        send('move');
    }
    game.events.on('poststep', (_, delta) => {
        sync();
        update(Math.min(50, delta));
    });
    window.addEventListener('blur', reset);
    window.addEventListener('android-lifecycle', reset);
    window.addEventListener('android-back', reset, true);
    window.addEventListener('tv-input', ({ detail }) => {
        if (detail.reset || game.isPaused || document.hidden) return reset();
        sync();
        const { key, pressed: down } = detail;
        if (!key) {
            const strength = Math.hypot(detail.x, detail.y);
            stickX = strength > 0.22 ? detail.x : 0;
            stickY = strength > 0.22 ? detail.y : 0;
        } else if (key === 'pause') {
            if (down && (controls || scene?.sys.settings.key === SCENE_NAMES.PAUSE)) {
                window.dispatchEvent(new Event('android-back', { cancelable: true }));
            }
            return;
        } else {
            if (down) keys.add(key);
            else keys.delete(key);
            if (controls && down) {
                if (key === 'skip' || (key === 'select' && scene.model.autoFireEnabled)) scene.tutorial?.close(true);
                if (key === 'select') {
                    // Player.shooting reads the current trigger, even for a tap between frames.
                    update(0);
                    controls.tvShoot();
                    return;
                }
            } else if (!controls && key === 'select' && pressed !== down) {
                pressed = down;
                send(down ? 'down' : 'up');
            }
        }
        // Some remotes send both edges of a D-pad tap in one frame.
        update(down && ['left', 'right', 'up', 'down'].includes(key) ? 24 : 0);
    });
}
