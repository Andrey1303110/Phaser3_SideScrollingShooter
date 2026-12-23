import { refreshDragonAppearance } from '../../dragonAppearance';
import { SOUND_KEYS } from '../../identifiers';
import { screenData } from '../../viewport';
import { uiText } from '../../ui';

const TAU = Math.PI * 2;
const GOLD = 0xffc45d;
const WHITE = 0xfff4cc;
const REVEAL = 1050;
const DURATION = 3050;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => Phaser.Math.Easing.Sine.InOut(clamp(value));

function glowTexture(scene) {
    const key = 'dragon-evolution-glow';
    if (!scene.textures.exists(key)) {
        const texture = scene.textures.createCanvas(key, 256, 256);
        const ctx = texture.getContext();
        const light = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        for (const [stop, alpha] of [[0, 1], [0.18, 0.76], [0.5, 0.23], [1, 0]]) {
            light.addColorStop(stop, 'rgba(255,255,255,' + alpha + ')');
        }
        ctx.fillStyle = light;
        ctx.fillRect(0, 0, 256, 256);
        texture.refresh();
    }
    return key;
}

export function playDragonEvolution(scene, player, finalScale, colors, title, bonus) {
    const { left, top, width, height } = screenData;
    const x = left + width / 2;
    const y = top + height * 0.41;
    const r = Math.min(width * 0.29, height * 0.295);
    const layer = scene.add.container(0, 0).setDepth(20);
    const shade = scene.add.rectangle(left, top, width, height, 0x020d18).setOrigin(0).setInteractive();
    const light = color => scene.add.image(x, y, glowTexture(scene)).setTint(color).setBlendMode(Phaser.BlendModes.ADD);
    const aura = light(0x21caca).setDisplaySize(r * 4, r * 3.6);
    const rays = scene.add.graphics().setPosition(x, y);
    const orbit = scene.add.graphics().setPosition(x, y);
    const dragon = scene.add.image(player.x, player.y, player.texture.key, player.frame.name);
    const flash = light(WHITE);
    const flare = light(GOLD);
    const sparks = scene.add.graphics().setPosition(x, y);
    const label = (text, size, color) => {
        const item = scene.add.text(x, 0, text, {
            ...uiText(r * size, color), fontFamily: 'Arial', fontStyle: 'bold',
            shadow: { offsetY: 3, color: '#031015', blur: 8, fill: true },
        }).setOrigin(0.5);
        return item.setScale(Math.min(1, width * 0.9 / item.width));
    };
    const heading = label(title.toUpperCase(), 0.26, '#ffe3a0');
    const detail = label(bonus, 0.155, '#c4fff3');
    layer.add([shade, aura, rays, orbit, dragon, sparks, flash, flare, heading, detail]);
    player.setVisible(false);
    const polar = (a, d) => ({ x: d * Math.cos(a), y: d * Math.sin(a) });
    for (let i = 0; i < 32; i++) {
        const angle = i * TAU / 32;
        const length = r * (1.45 + (i * 7 % 11) / 10);
        rays.fillStyle(i % 2 ? GOLD : 0x96ffe3, i % 2 ? 0.14 : 0.07)
            .fillPoints([{ x: 0, y: 0 }, polar(angle - 0.045, length), polar(angle + 0.045, length)], true);
    }
    let revealed = false;
    const draw = ms => {
        const t = ms - REVEAL;
        const enter = smooth(ms / 650);
        const exit = smooth((ms - DURATION + 500) / 500);
        const focus = enter * (1 - exit);
        const charge = clamp(ms / REVEAL);
        const burst = Math.exp(-Math.abs(t) / (t < 0 ? 65 : 145));
        if (!revealed && t >= 0) {
            revealed = true;
            refreshDragonAppearance(scene);
            scene.sound.play(SOUND_KEYS.LEVEL_UP, { volume: 0.25 });
        }
        shade.setAlpha(0.985 * focus);
        aura.setAlpha(focus * (0.42 + burst * 0.55));
        rays.setRotation(ms * 0.00013).setAlpha(focus * (0.35 + burst * 0.65));
        const base = revealed ? finalScale : player.scaleX;
        const size = 2.08 - 0.45 * charge ** 5 + (revealed ? 0.45 + 0.38 * burst : 0);
        dragon.setFrame(player.frame.name).setScale(Phaser.Math.Linear(base, r * size / player.width, focus))
            .setPosition(Phaser.Math.Linear(player.x, x, focus), Phaser.Math.Linear(player.y, y, focus) + (player.y - y) * 0.08 * focus);
        flash.setAlpha(burst).setDisplaySize(r * 3.6, r * 3.6);
        flare.setAlpha(burst).setDisplaySize(width * 1.3, r * (0.1 + burst * 0.44));
        orbit.clear();
        sparks.clear();
        if (!revealed) {
            colors.forEach((color, i) => {
                let lastX, lastY;
                for (let j = 0; j < 36; j++) {
                    const p = clamp(charge - j * 0.005);
                    const a = i * TAU / colors.length + 8 * p * p;
                    const d = r * (1.65 - 1.58 * p ** 3);
                    const fade = (1 - j / 36) * enter;
                    const px = Math.cos(a) * d;
                    const py = Math.sin(a) * d * 0.91;
                    if (j) {
                        sparks.lineStyle(r * 0.12 * fade, color, fade * 0.36).lineBetween(lastX, lastY, px, py)
                            .lineStyle(r * 0.042 * fade, color, fade).lineBetween(lastX, lastY, px, py);
                    } else {
                        sparks.fillStyle(WHITE, fade).fillCircle(px, py, r * 0.038);
                    }
                    lastX = px;
                    lastY = py;
                }
            });
        } else {
            const wave = clamp(t / 720);
            orbit.lineStyle(5 - wave * 4, WHITE, 1 - wave).strokeCircle(0, 0, r * (0.2 + 2.2 * (1 - (1 - wave) ** 3)));
            for (let i = 0; i < 64; i++) {
                const p = clamp(t / (850 + i % 9 * 135));
                if (p === 1) continue;
                const angle = i * 2.4;
                const d = r * (0.45 + (1.05 + i % 7 * 0.28) * (1 - (1 - p) ** 3));
                const px = Math.cos(angle) * d;
                const py = Math.sin(angle) * d - p * p * r * 0.55;
                const s = (1 - p) * (2 + i % 5);
                sparks.fillStyle(i % 3 ? GOLD : WHITE, 1 - p)
                    .fillTriangle(px - s, py, px, py - 2 * s, px + s, py)
                    .fillTriangle(px - s, py, px, py + 2 * s, px + s, py);
            }
        }
        const show = smooth((t - 75) / 350) * (1 - exit);
        const line = top + height * 0.735;
        heading.setAlpha(show).setY(line + r * 0.12 * (1 - show));
        detail.setAlpha(smooth((t - 230) / 320) * (1 - exit)).setY(line + r * 0.37);
        const inset = heading.displayWidth / 2 + 24;
        for (const side of [-1, 1]) {
            orbit.lineStyle(2, GOLD, show).lineBetween(side * inset, line - y,
                side * (inset + r * 0.52 * show), line - y);
        }
    };
    draw(0);
    return new Promise(resolve => {
        // Resizing or leaving the workshop can interrupt the reveal before the texture swap.
        layer.once('destroy', () => {
            if (!revealed) refreshDragonAppearance(scene);
            if (player.active) player.setScale(finalScale).setVisible(true);
            resolve();
        });
        scene.tweens.addCounter({
            from: 0, to: DURATION, duration: DURATION,
            onUpdate: tween => draw(tween.getValue()),
            onComplete: () => layer.destroy(),
        });
    });
}
