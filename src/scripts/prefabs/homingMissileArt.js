import { RENDER_SCALE } from '../viewport';
import { TEXTURE_KEYS } from '../identifiers';

export function prepareHomingMissileTexture(textures) {
    if (textures.exists(TEXTURE_KEYS.HOMING_MISSILE)) {
        return;
    }

    const { realWidth: width, realHeight: height } = textures.getFrame(TEXTURE_KEYS.ROCKET);
    const texture = textures.createCanvas(TEXTURE_KEYS.HOMING_MISSILE, width * 2, height);
    const context = texture.getContext();

    // Both frames retain the ordinary rocket's size and hitbox.
    for (const [index, frame] of ['lit', 'dim'].entries()) {
        const x = width * index;
        texture.add(frame, 0, x, 0, width, height);
        context.save();
        context.translate(x, 0);
        context.scale(RENDER_SCALE, RENDER_SCALE);
        drawHomingMissile(context, frame === 'lit');
        context.restore();
    }
    texture.refresh();
}

export function drawHomingMissile(context, lit) {
    drawAirframe(context);
    drawSeeker(context, lit);
}

function drawAirframe(context) {
    const fins = new Path2D(
        'M 34 12 L 45 6 L 50 6 L 47 13 Z M 34 23 L 45 29 L 50 29 L 47 22 Z '
        + 'M 55 12 L 66 3 L 75 3 L 73 13 Z M 55 23 L 66 32 L 75 32 L 73 22 Z'
    );
    const finShade = context.createLinearGradient(0, 3, 0, 32);
    finShade.addColorStop(0, '#bac7cd');
    finShade.addColorStop(0.47, '#768891');
    finShade.addColorStop(1, '#a3afb4');
    context.fillStyle = finShade;
    context.strokeStyle = '#56636c';
    context.lineWidth = 0.65;
    context.fill(fins);
    context.stroke(fins);

    const shell = new Path2D(
        'M 12 10.6 C 14 10.2 16 10 20 10 H 64 Q 70 10 75 12 L 78 13.3 '
        + 'V 21.7 L 75 23 Q 70 25 64 25 H 20 C 16 25 14 24.8 12 24.4 Z'
    );
    const metal = context.createLinearGradient(0, 10, 0, 25);
    metal.addColorStop(0, '#9caeb8');
    metal.addColorStop(0.22, '#f4f6f3');
    metal.addColorStop(0.55, '#d9e2e3');
    metal.addColorStop(0.88, '#a3b1b8');
    metal.addColorStop(1, '#687c88');
    context.fillStyle = metal;
    context.fill(shell);
    context.stroke(shell);

    context.save();
    context.clip(shell);
    const blue = context.createLinearGradient(0, 10, 0, 25);
    blue.addColorStop(0, '#517d9c');
    blue.addColorStop(0.3, '#73b4de');
    blue.addColorStop(1, '#345a76');
    context.fillStyle = blue;
    context.fillRect(51, 10, 4, 15);
    context.fillRect(70, 10, 1.5, 15);
    context.fillStyle = 'rgba(68, 92, 108, 0.45)';
    context.fillRect(21, 10, 0.8, 15);
    context.fillRect(62, 10, 0.7, 15);
    context.fillRect(30, 18, 15, 1.5);
    context.fillStyle = 'rgba(255, 255, 255, 0.62)';
    context.fillRect(30, 17, 15, 0.8);
    context.restore();

    context.fillStyle = '#5c6c74';
    context.fillRect(77, 13.8, 3, 7.4);
    context.fillStyle = '#a9b8bd';
    context.fillRect(78, 14, 1, 7);
}

function drawSeeker(context, lit) {
    const lens = new Path2D('M 13 11 C 6 11 1.8 12.5 1.8 17.5 S 6 24 13 24 Z');
    context.save();
    context.clip(lens);

    // The electronics show through the smoked cover; the glass highlight stays fixed.
    context.fillStyle = '#314855';
    context.fillRect(6, 14, 7, 7);
    const glass = context.createLinearGradient(0, 11, 0, 24);
    glass.addColorStop(0, 'rgba(58, 77, 90, 0.79)');
    glass.addColorStop(0.48, 'rgba(11, 19, 25, 0.86)');
    glass.addColorStop(1, 'rgba(12, 22, 33, 0.96)');
    context.fillStyle = glass;
    context.fillRect(1, 10, 13, 15);

    if (lit) {
        const glow = context.createRadialGradient(7.5, 17.5, 0, 7.5, 17.5, 5.5);
        glow.addColorStop(0, '#ffb9ac');
        glow.addColorStop(0.34, '#ff2937');
        glow.addColorStop(1, 'rgba(255, 21, 39, 0)');
        context.fillStyle = glow;
        context.fillRect(2, 12, 11, 11);
    } else {
        context.fillStyle = '#541d27';
        context.fillRect(6.5, 16.5, 2, 2);
    }

    context.fillStyle = 'rgba(184, 219, 230, 0.48)';
    context.beginPath();
    context.ellipse(7.5, 13.3, 3.7, 0.7, -0.25, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.fillStyle = '#82929c';
    context.fillRect(12.6, 10.9, 1.5, 13.2);
    context.fillStyle = '#d8e4e7';
    context.fillRect(13.7, 10.6, 1, 13.8);
}
