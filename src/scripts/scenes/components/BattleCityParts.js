import { RENDER_SCALE as density } from '../../viewport';
import { paintKazanBridge } from './kazanBridge';

// Bake the lattice once, including the antenna, without copying its sky matte.
function drawTvMast(ctx, { x, top, base }) {
    ctx.save();
    ctx.translate(x, base);
    ctx.clearRect(-10, -49, 20, 48);
    const height = base - top - 39;
    const span = y => 3 + 9 * (1 - y / height) ** 2;
    const beam = (a, b, c, d, width, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(a, -b);
        ctx.lineTo(c, -d);
        ctx.stroke();
    };
    for (let i = 0; i < 12; i++) {
        const y = height * i / 12;
        const end = height * (i + 1) / 12;
        const w = span(y);
        const next = span(end);
        const steel = i % 4 < 2 ? '#793d32' : '#c07b48';
        beam(-w, y, next, end, 1.2, steel);
        beam(w, y, -next, end, 1.2, steel);
        beam(-w, y, -next, end, 2, '#593336');
        beam(w, y, next, end, 2, steel);
        beam(w + 1, y, next + 1, end, 0.9, '#ffbd66');
        beam(-next, end, next, end, 1.4, '#653735');
    }
    for (const y of [36, 81, height]) {
        const w = span(y) + 3;
        beam(-w, y, w, y, 4, '#623232');
        beam(-w, y + 2, w, y + 2, 1.3, '#ffbd66');
    }
    beam(0, height, 0, height + 39, 1.6, '#673137');
    beam(0, height + 2, 0, height + 17, 4, '#b86a36');
    beam(0, height + 18, 0, height + 29, 2.5, '#ffc369');
    ctx.restore();
}

// Vinnytsia water tower, in the panorama's 576px design coordinates.
function drawWaterTower(ctx, x) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.clearRect(-40, 172, 80, 151);
    const rect = (color, x, y, w, h) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
    };
    const disc = (color, x, y, radius) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    };
    const arch = (x, y, r, h) => {
        for (const [size, color] of [[r + 1.7, '#f3b671'], [r + 0.8, '#773f31'], [r, '#264759']]) {
            disc(color, x, y, size);
            rect(color, x - size, y, size * 2, h);
        }
        rect('#96bec1', x - r + 1, y, 1.4, h - 1);
    };
    const brick = ctx.createLinearGradient(-35, 0, 35, 0);
    for (const [stop, color] of [[0, '#91472e'], [0.26, '#e18c4d'], [0.27, '#ffb969'],
        [0.7, '#ce703d'], [0.71, '#9c4f36'], [1, '#633634']]) brick.addColorStop(stop, color);
    rect('#604035', -1, 113, 2, 49);
    rect('#ffdc97', 0, 113, 1, 47);
    disc('#36545b', 0, 168, 12);
    disc('#efae64', 0, 160, 5);
    disc('#59362f', 0, 160, 2);
    rect(brick, -12, 166, 24, 32);
    rect('#f6b770', -14, 166, 28, 2);
    arch(0, 175, 4, 13);
    for (const side of [-1, 1]) rect('#ffdfab', side * 6 - 1, 171, 2, 18);
    const dome = ctx.createLinearGradient(-28, 0, 28, 0);
    dome.addColorStop(0, '#739994');
    dome.addColorStop(0.35, '#506f73');
    dome.addColorStop(1, '#183e4e');
    disc(dome, 0, 222, 28);
    for (const side of [-1, 1]) {
        ctx.strokeStyle = '#233d4899';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(side * 6, 195);
        ctx.quadraticCurveTo(side * 14, 201, side * 15, 222);
        ctx.stroke();
    }
    arch(0, 209, 3, 7);
    rect(brick, -35, 222, 70, 160);
    for (let y = 226; y < 380; y += 3) {
        rect('#6c2b201b', -34, y, 68, 0.6);
        for (let x = -32 + y % 2 * 3; x < 34; x += 7) rect('#ffdb952e', x, y, 0.7, 2);
    }
    for (const y of [222, 288, 319, 377]) {
        rect('#71372d', -36, y, 72, 4);
        rect('#ffca80', -36, y, 72, 1.6);
        for (let x = -31; x <= 31; x += 5) rect('#8a452e', x, y + 4, 2, 3);
    }
    for (const x of [-25, 25]) {
        disc('#753e2e', x, 273, 6);
        disc('#ca7741', x, 275, 5);
        rect('#ae6036', x - 5, 275, 10, 13);
        rect('#753e2e', x - 6, 274, 1, 14);
    }
    for (const x of [-25, 0, 25]) arch(x, 304, 4, 12);
    for (const x of [-17, 16]) {
        rect('#743c2d', x, 297, 3, 80);
        rect('#e6a463', x - 1, 297, 2, 80);
    }
    for (const y of [335, 359]) arch(0, y, 3, 11);
    disc('#f5af63', 0, 278, 7);
    disc('#324551', 0, 278, 5);
    disc('#783f31', 1, 250, 14);
    disc('#ffdd8c', 0, 249, 13);
    disc('#894936', 0, 249, 11);
    for (let i = 0; i < 12; i++) disc('#ffe7ae', 9 * Math.cos(i * Math.PI / 6), 249 + 9 * Math.sin(i * Math.PI / 6), 0.85);
    ctx.strokeStyle = '#fff0be';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5, 245);
    ctx.lineTo(0, 249);
    ctx.lineTo(6, 243);
    ctx.stroke();
    rect('#eac09a', -24, 381, 48, 13);
    arch(0, 386, 4, 8);
    ctx.restore();
}

// Lift the moving pieces out of the painted skyline so the sky shows through as they move.
export class BattleCityParts {
    constructor(scene, texture, { kazanBridge, cranes = [], flags = [], waterTower, skyPatches, tower, tvMast, monument, skyCleanupHeight, featherSkyline }) {
        this.scene = scene;
        this.cranes = [];
        this.texture = texture;
        if (!kazanBridge && !cranes.length && !flags.length && !waterTower && !tower && !tvMast && !monument && !skyCleanupHeight && !featherSkyline) return;

        const source = scene.textures.get(texture).getSourceImage();
        this.texture = texture + '-scenery';
        const width = kazanBridge ? kazanBridge.width * density : source.width;
        const skyline = scene.textures.createCanvas(this.texture, width, source.height);
        const context = skyline.getContext();
        context.drawImage(source, 0, 0);
        if (kazanBridge) paintKazanBridge(context, source, density);
        if (featherSkyline) {
            // Fade the bright matte just inside the roofline, preserving thin spires.
            const strip = context.getImageData(0, Math.floor(230 * density), source.width, Math.ceil(140 * density));
            const pixels = strip.data;
            const original = pixels.slice();
            const stride = strip.width * 4;
            const radius = Math.round(2 * density);
            for (let i = radius * stride + 3; i < pixels.length - radius * stride; i += 4) {
                if (!original[i]) continue;
                const x = (i >> 2) % strip.width;
                if (x < radius || x >= strip.width - radius) continue;
                for (let d = 1; d <= radius; d++) {
                    const neighbor = Math.min(original[i - d * stride], original[i + d * stride],
                        original[i - d * 4], original[i + d * 4]);
                    pixels[i] = Math.min(pixels[i], original[i] * (1 - (1 - neighbor / 255) * (1 - d / (radius + 1))));
                }
            }
            context.putImageData(strip, 0, Math.floor(230 * density));
        }
        if (skyCleanupHeight) {
            const height = Math.round(skyCleanupHeight * density);
            const sky = context.getImageData(0, 0, source.width, height);
            // Strip the faint baked sky around chimney and lattice cutouts.
            // Ease out the correction near the roofline to preserve its soft edges.
            const fade = 20 * density;
            for (let y = 0; y < height; y++) {
                const strength = Math.min(1, (height - y) / fade);
                for (let i = (y * source.width * 4) + 3; i < (y + 1) * source.width * 4; i += 4) {
                    const alpha = sky.data[i];
                    const clean = 255 * Math.max(0, Math.min(1, (alpha - 65) / 175));
                    sky.data[i] = alpha + (clean - alpha) * strength;
                }
            }
            context.putImageData(sky, 0, 0);
        }
        // Some cutouts contain opaque pixels from the original painted sky.
        // Restrict color removal to the gaps, so similarly colored roofs survive.
        for (const [x, y, w, h, tint] of skyPatches ?? []) {
            const left = Math.round(x * density);
            const top = Math.round(y * density);
            const patch = context.getImageData(left, top, Math.round(w * density), Math.round(h * density));
            const pixels = patch.data;
            for (let i = 0; i < pixels.length; i += 4) {
                const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
                const sky = tint === 'sunset' ? r > 197 && g < 155 && b > 118
                    : tint === 'blue' ? b > 198 && g > 166 && b > r + 38
                    : b >= 202 && g >= 196 && b >= r - 4;
                if (sky) pixels[i + 3] = 0;
            }
            context.putImageData(patch, left, top);
        }
        context.scale(density, density);
        if (waterTower) drawWaterTower(context, waterTower);
        if (tvMast) drawTvMast(context, tvMast);
        if (monument) {
            const { center, top, base, width, scaleX, scaleY } = monument;
            const height = base - top;
            context.clearRect(center - width / 2, top, width, height);
            context.drawImage(source, (center - width / 2) * density, top * density, width * density, height * density,
                center - width * scaleX / 2, base - height * scaleY, width * scaleX, height * scaleY);
        }
        if (tower) {
            const { left, right, top, ledge, base, lift } = tower;
            const width = right - left;
            const upperHeight = ledge - top;
            const lowerHeight = base - ledge;
            context.clearRect(left, top - lift, width, base - top + lift);
            context.drawImage(source, left * density, top * density, width * density, upperHeight * density,
                left, top - lift, width, upperHeight);
            context.drawImage(source, left * density, ledge * density, width * density, lowerHeight * density,
                left, ledge - lift, width, lowerHeight + lift);
        }
        for (const [x, y, length, height] of flags) {
            context.clearRect(x, y - 4, length + 4, height + 10);
        }

        const textures = [this.texture];
        for (const [index, crane] of cranes.entries()) {
            const { cut, pivot, tip } = crane;
            const left = Math.min(...cut.map(([x]) => x));
            const top = Math.min(...cut.map(([, y]) => y));
            const width = Math.max(...cut.map(([x]) => x)) - left + 2;
            const height = Math.max(...cut.map(([, y]) => y)) - top + 3;
            const key = this.texture + '-crane-' + index;
            const piece = scene.textures.createCanvas(key, Math.ceil(width * density), Math.ceil(height * density));
            const paint = piece.getContext();
            paint.save();
            paint.scale(density, density);
            paint.translate(-left, -top);
            this._trace(paint, cut);
            paint.clip();
            paint.drawImage(skyline.getSourceImage(), 0, 0, source.width / density, source.height / density);
            paint.clearRect(tip[0] - 4, tip[1] + 1, 8, height);
            paint.restore();
            piece.refresh();

            context.globalCompositeOperation = 'destination-out';
            this._trace(context, cut);
            context.fill();
            context.globalCompositeOperation = 'source-over';
            // Keep the stationary pivot under the moving piece.
            const origin = [(pivot[0] - left) / width, (pivot[1] - top) / height];
            this.cranes.push({ ...crane, key, origin, images: [] });
            textures.push(key);
        }
        skyline.refresh();
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            for (const key of textures) scene.textures.remove(key);
        });
    }

    _trace(context, points) {
        context.beginPath();
        context.moveTo(...points[0]);
        for (const [x, y] of points.slice(1)) context.lineTo(x, y);
        context.closePath();
    }

    drawCranes(graphics, firstX, tileWidth, tileCount, scale, cityY, time, daylight) {
        for (const [index, crane] of this.cranes.entries()) {
            const { pivot: [x, y], tip, lift, key, origin, images } = crane;
            const cycle = time * (0.77 + index * 0.05) + index * 1.6;
            const angle = 0.14 * Math.sin(cycle);
            const dx = tip[0] - x;
            const dy = tip[1] - y;
            const pulley = x + dx * Math.cos(angle) - dy * Math.sin(angle);
            const pulleyY = y + dx * Math.sin(angle) + dy * Math.cos(angle);
            const drop = (lift[0] + lift[1]) / 2 + (lift[1] - lift[0]) / 2 * Math.sin(cycle * 0.66 + 1.2);
            const hookY = Math.max(pulleyY + 3, drop);
            const hookDrift = Math.sin(cycle * 1.2) * (hookY - pulleyY) * 0.1;
            while (images.length < tileCount) {
                images.push(this.scene.add.image(0, 0, key).setOrigin(...origin).setDepth(-3.85));
            }
            images.forEach((image, copy) => {
                image.setVisible(copy < tileCount);
                if (copy >= tileCount) return;
                const offset = firstX + tileWidth * copy;
                image.setPosition((offset + x) * scale, cityY + y * scale).setScale(scale / density).setRotation(angle);
                graphics.lineStyle(1.15, daylight ? 0x99bac8 : 0x7285a4, 0.89);
                graphics.lineBetween(offset + pulley, pulleyY, offset + pulley + hookDrift, hookY);
                graphics.fillStyle(daylight ? 0x547989 : 0x9d7963, 0.92);
                graphics.fillRect(offset + pulley + hookDrift - 1.3, hookY - 0.5, 2.6, 3);
            });
        }
    }
}
