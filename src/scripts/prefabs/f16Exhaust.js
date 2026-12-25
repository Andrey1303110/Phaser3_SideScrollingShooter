// Centre of the exhaust lip in the 460px sprite. HD is exactly twice as wide.
export const F16_REFERENCE_WIDTH = 460;
const NOZZLE = { x: 23, y: 110 };

export function drawF16Exhaust(exhaust) {
    exhaust.fillStyle(0x3498ff, 0.44).fillTriangle(0, -8, 0, 8, -54, 0)
        .fillStyle(0x80e5ff, 0.82).fillTriangle(0, -4, 0, 4, -36, 0)
        .fillStyle(0xfff5dd).fillTriangle(0, -2, 0, 2, -19, 0);
}

export function updateF16Exhaust(jet, exhaust, time, thrust, side = 0, scale = 1) {
    const density = jet.width / F16_REFERENCE_WIDTH;
    const tail = (jet.displayOriginX - NOZZLE.x * density) * jet.scaleX;
    const nozzleY = (NOZZLE.y * density - jet.displayOriginY) * jet.scaleY;
    const cos = Math.cos(jet.rotation);
    const sin = Math.sin(jet.rotation);
    const length = thrust < 0 ? Math.max(0.025, 0.19 + thrust * 0.57) : 0.19 + thrust * 0.81;
    const flicker = 0.92 + 0.08 * Math.sin(time / 28 + side);
    exhaust.setPosition(jet.x - cos * tail - sin * nozzleY, jet.y - sin * tail + cos * nozzleY)
        .setRotation(jet.rotation).setScale(length * flicker * scale, (0.55 + length * 0.45) * scale)
        .setAlpha(Math.min(1, 0.25 + length));
}
