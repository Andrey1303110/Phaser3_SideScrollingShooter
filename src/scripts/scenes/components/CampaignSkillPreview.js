import { getSceneTexts } from '../../Utils';
import { FRAME_KEYS, TEXTURE_KEYS } from '../../identifiers';
import { CAMPAIGN_SKILL_BALANCE } from '../../campaignSkills';
import { WEAPONS } from '../../constants';
import { createLifeDrain, createSkillBeam, dragonMouth, drawLightning, poseLifeDrain, poseSkillBeam, poseSkillPulse, skillImage } from '../../skillEffects';
import { uiText } from '../../ui';

const GREEN = 0x74dd9a;
const clamp = value => {
    return Math.max(0, Math.min(1, value));
};

export function coverSkillArt(scene, x, y, width, height) {
    const art = scene.add.image(x + width / 2, y + height / 2, TEXTURE_KEYS.SKILL_PREVIEW_BG);
    const scale = Math.max(width / art.width, height / art.height);
    const cropWidth = width / scale;
    const cropHeight = height / scale;
    return art.setScale(scale).setCrop((art.width - cropWidth) / 2, (art.height - cropHeight) / 2, cropWidth, cropHeight);
}

export function renderCampaignSkillPreview(scene, { x, y, width, height, skill, color, label, xpLabel, unit }) {
    if (height < 26 * unit) {
        return;
    }
    drawPreviewFrame(scene, { x, y, width, height, color, label, unit });

    const px = fraction => {
        return x + width * fraction;
    };
    const py = fraction => {
        return y + height * fraction;
    };
    const scale = Math.min(height, width * 0.45);
    const dragon = scene.add.sprite(px(0.19), py(0.55), TEXTURE_KEYS.DRAGON, FRAME_KEYS.DRAGON1);
    const dragonWidth = Math.min(width * 0.25, height * 0.55);
    dragon.setScale(dragonWidth / dragon.width);

    const mouth = dragonMouth(dragon);
    const preview = { px, py, scale, dragon, dragonWidth, width, unit,
        start: (mouth.x - x) / width, mouthY: (mouth.y - y) / height };
    const setup = {
        DOUBLE_FIRE: setupVolley,
        DOUBLE_PIERCE: setupVolley,
        BEAM: setupBeam,
        SHIELD: setupShield,
        VAMPIRISM: setupRewardShot,
        DOUBLE_XP: setupRewardShot,
        CHAIN_LIGHTNING: setupLightning,
        STORM_PULSE: setupLightning,
    }[skill];
    const { animate, graphics } = setup(scene, preview, { skill, height, xpLabel });
    const state = { time: 0 };
    let previousFrame = -1;
    function render() {
        const { time } = state;
        const frame = Math.floor(time * 48) % 12;
        if (frame === 3 && previousFrame !== frame && dragon.active && !scene.sounds.wings.isPlaying) {
            scene.sounds.wings.play({ volume: 0.03 });
        }
        previousFrame = frame;
        const dragonY = py(0.55) + Math.sin(time * Math.PI * 8) * scale * 0.022;
        dragon.setY(dragonY).setFrame('dragon' + (1 + frame));
        graphics.clear();
        animate(time);
        graphics.fillStyle(color, 0.78).fillRect(x, y + height - 2 * unit, width * time, 2 * unit);
    }
    render();
    scene.tweens.add({ targets: state, time: 1, duration: skill === 'VAMPIRISM' ? 5500 : 2800,
        repeat: -1, repeatDelay: 240, onUpdate: render });
}

function drawPreviewFrame(scene, { x, y, width, height, color, label, unit }) {
    coverSkillArt(scene, x, y, width, height);
    const shade = scene.add.graphics();
    shade.fillStyle(0x091619, 0.16).fillRect(x, y, width, height);
    shade.fillStyle(0x091619, 0.6).fillRect(x, y, width, 20 * unit);
    shade.lineStyle(unit, color, 0.58).strokeRect(x, y, width, height);
    scene.add.text(x + 7 * unit, y + 3 * unit, label, uiText(12 * unit, '#e3d8bd'));
}

function createTarget(scene, { px, py, scale, width }, fraction, vertical) {
    const jet = scene.add.sprite(px(fraction), py(vertical), TEXTURE_KEYS.JET, '1');
    jet.setScale(Math.min(scale * 0.34, width * 0.19) / jet.width);
    return { fraction, jet, impact: skillImage(scene, 'impact') };
}

function createFlameShot(scene, { dragon, scale }) {
    const shot = scene.add.image(0, 0, TEXTURE_KEYS.FIRE);
    shot.setScale(scale * WEAPONS.FIRE.scale * 0.45 / shot.width);
    scene.children.moveBelow(shot, dragon);
    return shot;
}

function createFlameTrail(scene, { dragon, scale }) {
    if (!scene.model.highGraphics) return null;
    const particleScale = scale * 0.11 / scene.textures.getFrame(TEXTURE_KEYS.EXPLOSION_PARTICLE).width;
    const trail = scene.add.particles(0, 0, TEXTURE_KEYS.EXPLOSION_PARTICLE, {
        ...WEAPONS.FIRE.particlesSetting,
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
        lifespan: { min: 60, max: 180 },
        speedX: { min: -scale * 0.32, max: 0 },
        speedY: { min: -scale * 0.09, max: scale * 0.09 },
        scale: { start: particleScale, end: 0 },
    });
    trail.tintFill = true;
    scene.children.moveBelow(trail, dragon);
    return trail;
}

function setupVolley(scene, preview, { skill, height }) {
    const { start, mouthY, px, py, width, scale, dragon } = preview;
    const piercing = skill === 'DOUBLE_PIERCE';
    const angle = CAMPAIGN_SKILL_BALANCE.doubleFireAngle;
    const slope = Math.tan(angle) * width / height;
    const end = Math.min(0.91, start + 0.30 / slope);
    const pathY = (fraction, direction) => {
        return mouthY + direction * slope * (fraction - start);
    };
    const directions = piercing ? [0] : [-1, 1];
    const distances = piercing ? [0.55, 0.82] : [0.78];
    const targets = directions.flatMap(direction => distances.map(distance => {
        const fraction = start + (end - start) * distance;
        return createTarget(scene, preview, fraction, pathY(fraction, direction));
    }));
    const bolts = [-1, 1].map(direction => ({ image: createFlameShot(scene, preview), direction }));
    const shot = createFlameShot(scene, preview);
    const trail = createFlameTrail(scene, preview);
    const graphics = scene.add.graphics();

    function animate(time) {
        const straight = clamp((time - 0.04) / 0.36);
        shot.setVisible(straight > 0 && straight < 1).setPosition(px(start + (0.93 - start) * straight), py(mouthY));
        if (shot.visible) trail?.emitParticleAt(shot.x, shot.y, 2);
        const progress = clamp((time - 0.49) / 0.40);
        const fraction = start + (end - start) * progress;
        for (const { image, direction } of bolts) {
            image.setVisible(progress > 0 && progress < 1).setPosition(px(fraction), py(pathY(fraction, direction)))
                .setScale(scale * 0.18 * Math.min(1, progress * 10) / image.width);
            if (image.visible) trail?.emitParticleAt(image.x, image.y, 2);
        }
        for (const { fraction, jet, impact } of targets) {
            const hit = piercing ? 0.04 + (fraction - start) / (0.93 - start) * 0.36
                : 0.49 + (fraction - start) / (end - start) * 0.40;
            jet.setVisible(time < hit);
            poseSkillPulse(impact, jet.x, jet.y, scale * 0.32, (time - hit) / 0.22);
        }
    }
    return { animate, graphics };
}

function setupBeam(scene, preview) {
    const { px, scale, mouthY, dragon } = preview;
    const { jet, impact } = createTarget(scene, preview, 0.79, mouthY);
    const beam = createSkillBeam(scene);
    scene.children.moveBelow(beam, dragon);
    const graphics = scene.add.graphics();

    function animate(time) {
        const count = Math.min(20, 17 + Math.floor(time / 0.18));
        graphics.clear();
        for (let i = 0; i < 20; i++) {
            graphics.fillStyle(i < count ? 0xffbc58 : 0x534a44).fillRect(px(0.39 + i * 0.024), preview.py(0.88), scale * 0.028, scale * 0.05);
        }
        const emission = dragonMouth(dragon);
        const active = time >= 0.54 && time < 0.82;
        const strength = active ? 1 - (time - 0.54) / 0.28 : 0;
        jet.setVisible(time < 0.54);
        poseSkillBeam(beam, emission.x, emission.y, px(0.91) - emission.x, scale * 0.12, strength, time < 0.54 ? time / 0.54 : 0);
        poseSkillPulse(impact, jet.x, jet.y, scale * 0.46, (time - 0.54) / 0.28);
    }
    return { animate, graphics };
}

function setupShield(scene, preview) {
    const { px, py, scale, width, dragon, dragonWidth } = preview;
    const start = px(0.91);
    const missile = scene.add.image(start, py(0.55), TEXTURE_KEYS.ROCKET);
    missile.setScale(Math.min(width * 0.16, scale * 0.28) / missile.width);
    const shield = skillImage(scene, 'shield').setDisplaySize(dragonWidth * 1.35, dragonWidth * 1.1);
    const shards = skillImage(scene, 'shatter');
    const graphics = scene.add.graphics();

    function animate(time) {
        const hit = 0.62;
        const rim = dragon.x + shield.displayWidth * 0.42;
        missile.setVisible(time < hit).setX(start + (rim - start) * clamp(time / hit));
        shield.setVisible(time < hit).setPosition(dragon.x, dragon.y).setAlpha(0.88 + 0.1 * Math.sin(time * Math.PI * 4));
        poseSkillPulse(shards, dragon.x, dragon.y, shield.displayWidth, (time - hit) / 0.34);
    }
    return { animate, graphics };
}

function setupLightning(scene, preview, { skill, height }) {
    const { px, py, scale, width, unit, dragon, mouthY } = preview;
    const storm = skill === 'STORM_PULSE';
    const radius = Math.min(height * 0.35, width * 0.16);
    const hop = Math.min(height * 0.24, width * 0.17);
    const targets = storm ? [
        { x: dragon.x + radius * 0.71, y: dragon.y - radius * 0.48 },
        { x: dragon.x + radius * 0.22, y: dragon.y + radius * 0.76 },
    ] : [
        { x: px(0.47), y: py(mouthY) },
        { x: px(0.47) + hop * 0.8, y: py(mouthY) - hop * 0.75 },
        { x: px(0.47) + hop * 1.26, y: py(mouthY) - hop * 0.98 },
        { x: px(0.47) + hop * 1.51, y: py(mouthY) - hop },
    ];
    const sprites = [...targets, { x: px(0.92), y: py(0.79) }].map(({ x, y }, index) => {
        const jet = scene.add.sprite(x, y, TEXTURE_KEYS.JET, '1');
        const size = storm || index === 0 || index === targets.length ? scale * 0.24 : hop * 0.22;
        return jet.setScale(size / jet.width);
    });
    const beam = storm ? null : createSkillBeam(scene);
    if (beam) {
        scene.children.moveBelow(beam, dragon);
    }
    const graphics = scene.add.graphics();

    return { graphics, animate(time) {
        const age = (time - 0.47) / 0.52;
        targets.forEach((point, index) => {
            const delay = storm ? 0.18 : index === 0 ? 0 : (index - 1) * 0.12 + 0.1;
            sprites[index].setVisible(age < delay);
        });
        if (beam) {
            const mouth = dragonMouth(dragon);
            const strength = age >= 0 ? 1 - clamp(age * 4) : 0;
            poseSkillBeam(beam, mouth.x, mouth.y, px(0.94) - mouth.x, scale * 0.075,
                strength, age < 0 ? clamp(time / 0.47) : 0);
        }
        const points = storm ? [dragon, ...targets] : targets;
        drawLightning(graphics, { points, radius: storm ? radius : 0, highGraphics: scene.model.highGraphics,
            progress: age, scale: Math.min(unit, scale / 82) });
    } };
}

function setupRewardShot(scene, preview, { skill, xpLabel }) {
    const { px, py, scale, dragon, mouthY, unit } = preview;
    const vampirism = skill === 'VAMPIRISM';
    const { jet, impact } = createTarget(scene, preview, 0.79, mouthY);
    const reward = vampirism ? createLifeDrain(scene) : skillImage(scene, 'xp');
    const shot = createFlameShot(scene, preview);
    const trail = createFlameTrail(scene, preview);
    const graphics = scene.add.graphics();
    const texts = getSceneTexts(scene, 'Skills');
    const note = scene.add.text(px(0.72), py(0.36), '',
        uiText(15 * unit, vampirism ? '#96ffba' : '#ffd58a')).setOrigin(0.5);
    const hits = vampirism ? CAMPAIGN_SKILL_BALANCE.vampirismKills : 1;

    function animate(time) {
        const round = Math.min(hits - 1, Math.floor(time * hits));
        const sub = time * hits - round;
        const hit = round === hits - 1 ? 0.52 : 0.72;
        const paid = round === hits - 1 && sub >= hit;
        jet.setVisible(sub < hit).setX(px(0.87 - 0.14 * Math.min(sub, hit)));
        animateRewardFlame(shot, dragonMouth(dragon), jet, sub, hit);
        if (shot.visible && shot.alpha > 0) trail?.emitParticleAt(shot.x, shot.y, 2);
        poseSkillPulse(impact, jet.x, jet.y, scale * 0.32, (sub - hit) / 0.45);
        if (vampirism) {
            drawVampirismMeter(graphics, preview, { paid, hits, completed: round + Number(sub >= hit) });
            poseLifeDrain(reward, jet.x, jet.y, dragon.x, dragon.y, preview.dragonWidth * 1.18, paid ? (sub - hit) / 0.48 : -1);
        } else {
            poseSkillPulse(reward, px(0.58), py(0.58), scale * 0.3, (sub - hit) / 0.48);
        }
        note.setVisible(paid).setText(vampirism ? texts.HEAL_PREVIEW : texts.XP_PREVIEW.replace('{xp}', xpLabel));
    }
    return { animate, graphics };
}

function animateRewardFlame(shot, origin, target, time, hit) {
    const progress = clamp(time / hit);
    const distance = progress * (0.3 + 0.7 * progress);
    shot.setVisible(time < hit).setPosition(origin.x + (target.x - origin.x) * distance,
        origin.y + (target.y - origin.y) * distance).setAlpha(Math.min(1, progress * 8));
}

function drawVampirismMeter(fx, { px, py, width, unit }, { paid, hits, completed }) {
    fx.fillStyle(0x102427).fillRoundedRect(px(0.10), py(0.83), width * 0.25, 5 * unit, 2 * unit);
    const health = 0.62 + (paid ? CAMPAIGN_SKILL_BALANCE.vampirismHealFraction : 0);
    fx.fillStyle(GREEN).fillRoundedRect(px(0.10), py(0.83), width * 0.25 * health, 5 * unit, 2 * unit);
    for (let i = 0; i < hits; i++) {
        fx.fillStyle(i < completed ? GREEN : 0x406358).fillCircle(px(0.58 + i * 0.08), py(0.85), 2.5 * unit);
    }
}
