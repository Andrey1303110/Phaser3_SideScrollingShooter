import { DEPTH_LAYERS } from '../../constants';
import { TIMING } from '../../timing';

const { SLOW_DURATION_MS, ACCELERATION_MS } = TIMING.PAUSE_SCENE;
const { Cubic, Sine } = Phaser.Math.Easing;

// Keep the combat clock, collisions and spawns suspended while the menu owns input.
// Only project motion for rendering. Physics never sees these offsets.
export class PauseMotion {
    constructor(battle) {
        this.battle = battle;
        this.camera = battle._assaultCamera?.world ?? battle.cameras.main;
        this.color = battle.game.renderer.gl ? this.camera.postFX.addColorMatrix() : null;
        this.age = 0;
        this.travel = 0;
        this.focus = 0;
        this.offset = 1;
        this.actors = battle.children.list.filter(item => item.active && (item === battle.player || item.depth < DEPTH_LAYERS.UI)
            && (item.body?.velocity || item.anims?.isPlaying));
        this.hud = battle.children.list.filter(item => item !== battle.player && item.depth === DEPTH_LAYERS.UI && item.setAlpha)
            .map(item => ({ item }));
        this.projections = [];
        for (const actor of this.actors) {
            if (!actor.body?.velocity || actor === battle.player) continue;
            const { x, y } = actor.body.velocity;
            for (const item of [actor, actor.rotors, actor.engines]) {
                if (item?.setPosition) this.projections.push({ item, vx: x, vy: y });
            }
        }
        const { PRE_RENDER, RENDER, SHUTDOWN } = Phaser.Scenes.Events;
        battle.events.on(PRE_RENDER, this.beforeRender, this);
        battle.events.on(RENDER, this.afterRender, this);
        battle.events.once(SHUTDOWN, this.destroy, this);
    }

    advance(time, delta) {
        this.age += delta;
        const fraction = Math.min(1, this.age / SLOW_DURATION_MS);
        const speed = 0.008 + 0.052 * (1 - fraction) ** 2 + 0.94 * Math.exp(-this.age / 75);
        const elapsed = delta * speed;
        this.battle._background.update(elapsed);
        for (const actor of this.actors) {
            if (!actor.active || actor === this.battle.player) continue;
            actor.rotors?.update(time, elapsed);
            if (actor.anims?.repeat === -1) actor.anims.update(time, elapsed);
        }
        this.travel = 0.09 * (1 - Math.exp(-this.age / 850));
        this.focus = 0.76 * Cubic.Out(Math.min(1, this.age / 650)) + 0.24 * Sine.Out(fraction);
    }

    beforeRender() {
        const camera = this.camera;
        const player = this.battle.player;
        this.zoom = camera.zoom;
        this.left = camera.scrollX;
        this.top = camera.scrollY;
        const ratio = 1 + this.focus * 0.13;
        const anchor = 1 - 1 / ratio;
        camera.setZoom(this.zoom * ratio).setScroll(
            this.left + (player.x - this.left - camera.width / 2) * anchor,
            this.top + (player.y - this.top - camera.height / 2) * anchor);
        this.color?.saturate(-0.32 * this.focus);
        for (const entry of this.hud) {
            if (!entry.item.active) continue;
            entry.alpha = entry.item.alpha;
            entry.item.setAlpha(entry.alpha * Math.max(0, 1 - 2 * this.focus));
        }
        const distance = this.travel * this.offset;
        for (const entry of this.projections) {
            const { item, vx, vy } = entry;
            if (!item.active) continue;
            entry.x = item.x;
            entry.y = item.y;
            item.setPosition(item.x + vx * distance, item.y + vy * distance);
        }
    }

    afterRender() {
        this.camera.setZoom(this.zoom).setScroll(this.left, this.top);
        for (const { item, alpha } of this.hud) {
            if (item.active) item.setAlpha(alpha);
        }
        for (const { item, x, y } of this.projections) {
            if (item.active) item.setPosition(x, y);
        }
    }

    resume() {
        const { sys, tweens } = this.battle;
        const focus = this.focus;
        const step = sys.step;
        const scale = tweens.timeScale;
        let elapsed = 0;
        // Scene delta drives Arcade, sprites, timers and custom flight logic.
        // Phaser's TweenManager samples wall time separately.
        this.restoreClock = () => {
            sys.step = step;
            tweens.timeScale = scale;
        };
        sys.step = (time, delta) => {
            elapsed += delta;
            const t = Math.min(1, elapsed / ACCELERATION_MS);
            const speed = 0.04 + 0.96 * Sine.InOut(t);
            this.focus = focus * (1 - Sine.InOut(t));
            this.offset = 1 - t ** 3;
            tweens.timeScale = scale * speed;
            step.call(sys, time, delta * speed);
            if (t === 1) this.destroy();
        };
    }

    destroy() {
        const { PRE_RENDER, RENDER, SHUTDOWN } = Phaser.Scenes.Events;
        this.battle.events.off(PRE_RENDER, this.beforeRender, this);
        this.battle.events.off(RENDER, this.afterRender, this);
        this.battle.events.off(SHUTDOWN, this.destroy, this);
        this.restoreClock?.();
        if (this.color) this.camera.postFX?.remove(this.color);
        this.battle.pauseMotion = null;
    }
}
