import { RENDER_SCALE as density } from '../../viewport';

// Bake the lattice once, keeping the painted antenna tip and the hill beneath it.
function drawTvMast(ctx, source, { x, top, base }) {
    ctx.save();
    ctx.translate(x, base);
    ctx.clearRect(-8, -49, 16, 47);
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
    ctx.drawImage(source, (x - 8) * density, 255 * density, 16 * density, 39 * density,
        -8, top - base, 16, 39);
    ctx.restore();
}

// Lift the moving pieces out of the painted skyline so the sky shows through as they move.
export class BattleCityParts {
    constructor(scene, texture, { cranes = [], flags = [], tower, tvMast, monument, skyCleanupHeight, featherSkyline }) {
        this.scene = scene;
        this.cranes = [];
        this.texture = texture;
        if (!cranes.length && !flags.length && !tower && !tvMast && !monument && !skyCleanupHeight && !featherSkyline) return;

        const source = scene.textures.get(texture).getSourceImage();
        this.texture = texture + '-scenery';
        const skyline = scene.textures.createCanvas(this.texture, source.width, source.height);
        const context = skyline.getContext();
        context.drawImage(source, 0, 0);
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
        context.scale(density, density);
        if (tvMast) drawTvMast(context, source, tvMast);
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
