import { TEXTURE_KEYS } from './identifiers';

// All age forms share this lower-lip anchor in their 306 × 238 atlas frames.
export function dragonMouth(sprite) {
    return {
        x: sprite.x + (261 / 306 - sprite.originX) * sprite.displayWidth,
        y: sprite.y + (122 / 238 - sprite.originY) * sprite.displayHeight,
    };
}

const clamp = value => {
    return Math.max(0, Math.min(1, value));
};

export function skillImage(scene, frame) {
    return scene.add.image(0, 0, TEXTURE_KEYS.SKILL_FX, frame);
}

export function createSkillBeam(scene) {
    return scene.add.container(0, 0, [skillImage(scene, 'beam').setOrigin(0, 0.52), skillImage(scene, 'impact')]);
}

export function poseSkillBeam(beam, x, y, length, width, strength, charge = 0) {
    beam.setPosition(x, y).setVisible(length > 0 && (strength > 0 || charge > 0));
    const [stream, flare] = beam.list;
    stream.setVisible(strength > 0).setDisplaySize(Math.max(1, length), width * (1.1 + 2.1 * strength))
        .setAlpha(Math.sqrt(strength));
    const flash = Math.max(charge * 0.65, strength);
    flare.setDisplaySize(width * (0.3 + 2.6 * flash), width * (0.3 + 2 * flash)).setAlpha(flash);
}

export function poseSkillPulse(sprite, x, y, width, progress) {
    sprite.setVisible(progress >= 0 && progress < 1);
    if (!sprite.visible) {
        return;
    }
    const p = progress;
    const ease = 1 - (1 - p) ** 2;
    const isXp = sprite.frame.name === 'xp';
    const isShatter = sprite.frame.name === 'shatter';
    const size = isXp ? 0.8 + ease * 0.2 : 0.32 + ease * (isShatter ? 1.1 : 0.85);
    sprite.setPosition(x, y - (isXp ? width * 0.4 * ease : 0)).setScale(width * size / sprite.width)
        .setRotation(isShatter ? ease * 0.22 : 0).setAlpha(1 - p * p);
}

function playEffect(scene, effect, duration, paint) {
    const state = { progress: 0 };
    paint(0);
    scene.tweens.add({ targets: state, progress: 1, duration,
        onUpdate: () => paint(state.progress), onComplete: () => effect.destroy() });
    return effect;
}

export function playSkillPulse(scene, frame, x, y, width, duration, depth) {
    const sprite = skillImage(scene, frame).setDepth(depth);
    return playEffect(scene, sprite, duration, progress => poseSkillPulse(sprite, x, y, width, progress));
}

export function createLifeDrain(scene) {
    return scene.add.container(0, 0, [skillImage(scene, 'siphon'),
        skillImage(scene, 'mote'), skillImage(scene, 'mote'), skillImage(scene, 'mote')]);
}

export function poseLifeDrain(effect, fromX, fromY, toX, toY, width, progress) {
    effect.setVisible(progress >= 0 && progress < 1);
    if (!effect.visible) {
        return;
    }
    const [swirl, ...motes] = effect.list;
    const arrival = clamp((progress - 0.30) / 0.70);
    swirl.setPosition(toX, toY).setScale(width * (1.12 - arrival * 0.34) / swirl.width)
        .setRotation(arrival * 1.75).setAlpha(Math.sin(Math.PI * arrival));
    motes.forEach((mote, index) => {
        const t = (progress - index * 0.09) / 0.63;
        mote.setVisible(t >= 0 && t <= 1);
        if (!mote.visible) {
            return;
        }
        const arc = Math.sin(Math.PI * t);
        mote.setPosition(fromX + (toX - fromX) * t, fromY + (toY - fromY) * t - arc * width * (0.23 + index * 0.12))
            .setScale(width * (0.12 + arc * 0.1) / mote.width).setAlpha(0.5 + arc * 0.5);
    });
}

export function playLifeDrain(scene, fromX, fromY, player, duration, depth) {
    const effect = createLifeDrain(scene).setDepth(depth);
    return playEffect(scene, effect, duration, progress => {
        if (player.active) {
            poseLifeDrain(effect, fromX, fromY, player.x, player.y, player.displayWidth * 1.22, progress);
        }
        else {
            effect.setVisible(false);
        }
    });
}

const STORM_COLORS = { glow: 0x416bff, arc: 0x7bdcff, core: 0xedffff };
const CHAIN_COLORS = { glow: 0xf68a20, arc: 0xffdb52, core: 0xfff8d7 };

export function drawLightningIcon(graphics, size, storm) {
    const colors = storm ? STORM_COLORS : CHAIN_COLORS;
    if (storm) {
        graphics.lineStyle(size * 0.05, colors.arc, 0.7).strokeCircle(0, 0, size * 0.39);
        graphics.lineStyle(size * 0.025, colors.glow, 0.9).strokeCircle(0, 0, size * 0.48);
    } else {
        graphics.fillStyle(colors.arc, 0.86).fillCircle(-size * 0.36, -size * 0.31, size * 0.055)
            .fillCircle(size * 0.36, size * 0.27, size * 0.04);
        graphics.lineStyle(size * 0.035, colors.arc, 0.75).strokePoints([
            { x: -size * 0.36, y: -size * 0.31 }, { x: -size * 0.2, y: -size * 0.23 },
            { x: -size * 0.24, y: -size * 0.07 }, { x: 0, y: 0 },
            { x: size * 0.19, y: size * 0.28 }, { x: size * 0.36, y: size * 0.27 },
        ], false);
    }
    const bolt = [
        { x: size * 0.09, y: -size * 0.45 }, { x: -size * 0.19, y: size * 0.04 },
        { x: -size * 0.02, y: size * 0.04 }, { x: -size * 0.1, y: size * 0.44 },
        { x: size * 0.21, y: -size * 0.1 }, { x: size * 0.035, y: -size * 0.1 },
    ];
    graphics.lineStyle(size * 0.08, colors.glow, 0.58).strokePoints(bolt, true);
    graphics.fillStyle(colors.arc, 1).fillPoints(bolt, true);
    graphics.lineStyle(size * 0.025, colors.core, 0.92).strokePoints(bolt, true);
}

export function drawLightning(graphics, { points, radius = 0, highGraphics, progress, scale = 1 }) {
    if (progress < 0 || progress >= 1) {
        return;
    }
    const colors = radius ? STORM_COLORS : CHAIN_COLORS;
    const [origin] = points;
    if (radius) {
        drawStormPulse(graphics, origin, radius, progress, scale, highGraphics);
    } else if (progress < 0.65) {
        drawLightningImpact(graphics, origin, colors, progress / 0.65, scale, highGraphics);
    }
    for (let index = 1; index < points.length; index++) {
        const from = radius ? origin : points[index - 1];
        const to = points[index];
        const delay = radius ? 0.17 * Math.hypot(to.x - from.x, to.y - from.y) / radius
            : (index - 1) * Math.min(0.12, 0.42 / (points.length - 1));
        const age = (progress - delay) / 0.64;
        if (age >= 0 && age < 1) {
            drawLightningArc(graphics, from, to, colors, age, index, scale, highGraphics);
        }
    }
}

function drawStormPulse(graphics, origin, radius, progress, scale, highGraphics) {
    const { x, y } = origin;
    const colors = STORM_COLORS;
    const wave = radius * (0.08 + 0.92 * (1 - (1 - clamp(progress / 0.7)) ** 2));
    const opacity = 1 - progress ** 1.4;
    graphics.fillStyle(colors.glow, 0.15 * opacity).fillCircle(x, y, wave);
    graphics.lineStyle(20 * scale, colors.glow, 0.48 * opacity).strokeCircle(x, y, wave);
    graphics.lineStyle(8 * scale, colors.arc, 0.92 * opacity).strokeCircle(x, y, wave);
    graphics.lineStyle(3 * scale, colors.core, opacity).strokeCircle(x, y, wave);
    graphics.lineStyle(2 * scale, colors.arc, 0.8 * opacity).strokeCircle(x, y, wave * 0.84);
    if (progress < 0.5) {
        drawLightningImpact(graphics, origin, colors, progress * 2, scale * 2.3, highGraphics);
    }
    const streaks = highGraphics ? 9 : 6;
    for (let index = 0; index < streaks; index++) {
        const angle = index * Math.PI * 2 / streaks + progress * 0.55;
        const inner = wave * (0.32 + index % 3 * 0.12);
        const points = [
            { x: x + Math.cos(angle) * inner, y: y + Math.sin(angle) * inner },
            { x: x + Math.cos(angle + 0.13) * wave * 0.72, y: y + Math.sin(angle + 0.13) * wave * 0.72 },
            { x: x + Math.cos(angle - 0.07) * wave * 0.86, y: y + Math.sin(angle - 0.07) * wave * 0.86 },
            { x: x + Math.cos(angle + 0.04) * wave, y: y + Math.sin(angle + 0.04) * wave },
        ];
        graphics.lineStyle(9 * scale, colors.glow, 0.5 * opacity).strokePoints(points, false);
        graphics.lineStyle(3 * scale, colors.core, 0.9 * opacity).strokePoints(points, false);
    }
}

function drawLightningArc(graphics, from, to, colors, age, seed, scale, highGraphics) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    const reveal = clamp(age * 8);
    const fade = 1 - age ** 1.3;
    const segments = Math.max(2, Math.min(9, Math.ceil(length / (14 * scale))));
    const points = [from];
    for (let step = 1; step < segments; step++) {
        const along = step * reveal / segments;
        const flicker = 0.78 * Math.sin(step * 12.9 + seed * 3.8) + 0.22 * Math.sin(step * 5.1 + age * 26);
        const offset = Math.sin(along * Math.PI) * flicker * Math.min(0.21, 13 * scale / Math.max(1, length));
        points.push({ x: from.x + dx * along - dy * offset, y: from.y + dy * along + dx * offset });
    }
    points.push({ x: from.x + dx * reveal, y: from.y + dy * reveal });
    graphics.lineStyle(19 * scale, colors.glow, fade * 0.38).strokePoints(points, false);
    graphics.lineStyle(8 * scale, colors.arc, fade * 0.85).strokePoints(points, false);
    graphics.lineStyle(3 * scale, colors.core, fade).strokePoints(points, false);
    if (highGraphics && length > 24 * scale) {
        const fork = points[Math.floor(points.length / 2)];
        const side = seed % 2 ? 1 : -1;
        graphics.lineStyle(scale, colors.arc, fade * 0.74).strokePoints([fork,
            { x: fork.x + (dx - dy * side) * 0.13 * reveal, y: fork.y + (dy + dx * side) * 0.13 * reveal },
            { x: fork.x + (dx - dy * side) * 0.24 * reveal, y: fork.y + (dy + dx * side) * 0.18 * reveal },
        ], false);
    }
    if (reveal === 1) {
        drawLightningImpact(graphics, to, colors, (age - 0.125) / 0.875, scale, highGraphics);
    }
}

function drawLightningImpact(graphics, origin, colors, progress, scale, highGraphics) {
    const { x, y } = origin;
    const fade = 1 - progress;
    graphics.fillStyle(colors.glow, fade * 0.48).fillCircle(x, y, (14 + progress * 14) * scale);
    graphics.fillStyle(colors.core, fade).fillCircle(x, y, (9 - progress * 6) * scale);
    graphics.lineStyle(3 * scale, colors.arc, fade).strokeCircle(x, y, (10 + progress * 22) * scale);
    drawLightningSparks(graphics, origin, colors, progress, 40 * scale, highGraphics ? 11 : 5, scale);
}

function drawLightningSparks(graphics, origin, colors, age, reach, count, scale) {
    const progress = clamp(age);
    const opacity = (1 - progress) ** 2;
    for (let index = 0; index < count; index++) {
        const angle = index * 2.39996;
        const distance = reach * (0.45 + (index % 5) * 0.12) * (1 - (1 - progress) ** 2);
        const x = origin.x + Math.cos(angle) * distance;
        const y = origin.y + Math.sin(angle) * distance + progress ** 2 * 8 * scale;
        graphics.fillStyle(index % 2 ? colors.core : colors.arc, opacity)
            .fillCircle(x, y, (1.1 + (index % 3) * 0.42) * scale * (1 - progress * 0.55));
    }
}

export function playLightning(scene, { points, radius, highGraphics, depth }) {
    const positions = points.map(({ x, y }) => ({ x, y }));
    const graphics = scene.add.graphics().setDepth(depth);
    const duration = radius ? 760 : 500 + Math.min(200, Math.max(0, positions.length - 2) * 45);
    return playEffect(scene, graphics, duration, progress => {
        drawLightning(graphics.clear(), { points: positions, radius, highGraphics, progress });
    });
}
