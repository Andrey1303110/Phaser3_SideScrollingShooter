import { TEXTURE_KEYS } from '../identifiers';

export function prepareFighterBurstMissile(textures) {
    const key = TEXTURE_KEYS.FIGHTER_BURST_MISSILE;
    if (textures.exists(key)) return;

    const { realWidth: width, realHeight: height } = textures.getFrame(TEXTURE_KEYS.MISSILE);
    const texture = textures.createCanvas(key, width, height);
    const context = texture.getContext();
    context.scale(width / 100, height / 40);

    const fins = new Path2D('M 51 15 L 72 3 H 85 L 81 15 Z M 51 25 L 72 37 H 85 L 81 25 Z');
    context.fillStyle = '#328fba';
    context.strokeStyle = '#11293c';
    context.lineWidth = 2;
    context.fill(fins);
    context.stroke(fins);

    const hull = new Path2D('M 3 20 L 26 12 H 89 L 97 16 V 24 L 89 28 H 26 Z');
    const metal = context.createLinearGradient(0, 12, 0, 28);
    metal.addColorStop(0, '#c2f4ff');
    metal.addColorStop(0.42, '#648da7');
    metal.addColorStop(1, '#233c58');
    context.fillStyle = metal;
    context.fill(hull);
    context.stroke(hull);

    context.fillStyle = '#99faff';
    context.fillRect(33, 17, 8, 6);
    context.fillRect(48, 17, 8, 6);
    context.fillRect(88, 17, 7, 6);
    texture.refresh();
}
