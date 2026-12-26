// Logical pixels in the 576px-high panorama. Keep the entire crossing inside one tile.
export const kazanBridge = {
    width: 2040,
    towers: [1676, 1868],
    road: [[1560, 377.7], [1600, 373], [1676, 367], [1772, 365], [1868, 367], [1944, 373], [1978, 377]],
};

export function paintKazanBridge(ctx, source, density) {
    const { width, towers } = kazanBridge;
    const road = [[1532, 381], ...kazanBridge.road, [2012, 381]];
    ctx.save();
    ctx.scale(density, density);
    const copy = (sx, sy, w, h, x, y, dw = w, dh = h) =>
        ctx.drawImage(source, sx * density, sy * density, w * density, h * density, x, y, dw, dh);
    function line(color, weight, x, y, x2, y2) {
        ctx.strokeStyle = color;
        ctx.lineWidth = weight;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }
    function polygon(color, ...points) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const [x, y] of points) ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fill();
    }
    function light(x, y, radius, intensity) {
        const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
        halo.addColorStop(0, '#fff4bc');
        halo.addColorStop(0.15, '#ffbb60');
        halo.addColorStop(1, '#ff822000');
        ctx.globalAlpha = intensity;
        ctx.fillStyle = halo;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        ctx.globalAlpha = 1;
    }

    // Remove both fragments of the old bridge. Wrap a continuous riverbank
    // around the repeat boundary, leaving the houses further inland.
    ctx.clearRect(1536, 0, width - 1536, 576);
    ctx.clearRect(0, 0, 30, 403);
    copy(1536, 300, 97, 59, 1536, 300);

    // Keep the roofs and facades on the right, but trim the old stays.
    copy(18, 305, 12, 98, 18, 305);
    copy(15, 327, 3, 76, 15, 327);
    copy(1030, 403, 504, 173, 1536, 403);
    for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = (i + 1) / 40;
        copy(39 - i, 403, 1, 173, width - 40 + i, 403);
    }
    ctx.globalAlpha = 1;

    // The opposite bank is visible below the span.
    copy(790, 344, 502, 59, 1536, 374, 504, 29);
    ctx.fillStyle = '#152a4bb0';
    ctx.fillRect(1536, 374, 504, 29);
    copy(1292, 344, 15, 59, 0, 374, 15, 29);
    let seed = 75;
    function random() {
        seed = (1664525 * seed + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    function trees(x, end, canopy, ground, distant) {
        const colors = distant ? ['#263451', '#303d57', '#384361', '#475273']
            : ['#17283a', '#25373e', '#394538', '#51553b', '#847043'];
        for (let i = x; i < end; i += 4) {
            const y = canopy(i) + random() * 5;
            ctx.fillStyle = colors[1];
            ctx.fillRect(i, y, 5, ground - y);
            for (let j = 0; j < 52; j++) {
                const dy = random() * (ground - y - 3);
                const dx = random() * 9 - 4;
                const lit = random() * (dy < 6 ? 1 : 0.77);
                ctx.fillStyle = colors[Math.floor(lit * colors.length)];
                ctx.beginPath();
                ctx.arc(i + dx, y + dy, 0.7 + random() * 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
    trees(1540, 2037, x => 369 + 4 * Math.sin(x / 23) + 2 * Math.sin(x / 7), 390, true);
    trees(1539, 1652, x => 344 + (x - 1539) * 0.13 + 3 * Math.sin(x / 8), 390, true);
    trees(1930, 2039, x => 360 - (x - 1930) * 0.28 + 3 * Math.sin(x / 10), 390, true);
    trees(1624, 1646, x => 339 + (x - 1624) * 0.7, 365, true);
    const deck = x => {
        const i = road.findIndex(([px]) => px >= x);
        const [x0, y0] = road[i - 1];
        const [x1, y1] = road[i];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    };
    for (const x of [1596, ...towers, 1948]) {
        const y = deck(x);
        const w = towers.includes(x) ? 13 : 7;
        polygon('#191e34', [x - w, 404], [x - 4, y], [x + w, y], [x + w + 4, 404]);
        polygon('#796254', [x - w, 403], [x - 5, y], [x, y], [x + 1, 403]);
        line('#c08c59', 1, x - w, 403, x - 5, y);
        line('#101b2e', 3, x - w - 2, 404, x + w + 6, 404);
        for (let i = 0; i < 35; i++) {
            ctx.globalAlpha = 0.65 * (1 - i / 35);
            line('#141d34', 1, x - w + Math.sin(i * 4) * 3, 406 + i, x + w, 406 + i);
        }
        ctx.globalAlpha = 1;
    }

    for (const x of towers) {
        for (const side of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
                const end = x + side * (18 + i * 9);
                line('rgba(202,177,143,0.46)', 0.8, x + 3, 311 - i * 3, end, deck(end));
            }
        }
        polygon('#403e51', [x + 1, 284], [x + 5, 284], [x + 19, 369], [x + 9, 369]);
        line('#efa255', 2, x + 4, 291, x + 12, 367);
        light(x + 13, 363, 12, 0.74);
    }
    for (let i = 1; i < road.length; i++) {
        const [x, y] = road[i - 1];
        const [end, next] = road[i];
        for (const [dy, weight, color] of [[5, 9, '#151d31'], [3, 5, '#464050'], [1, 2, '#af7447'], [0, 0.8, '#f5bc6e']]) {
            line(color, weight, x - 0.5, y + dy, end + 0.5, next + dy);
        }
    }
    for (let x = 1556; x < 2010; x += 24) {
        const y = deck(x);
        line('#574353', 1, x, y, x, y - 9);
        light(x, y - 9, 4, 0.87);
        for (let i = 0; i < 28; i++) {
            ctx.globalAlpha = (1 - i / 28) * (0.23 + 0.15 * Math.sin(i * 9 + x));
            line('#ffd592', 1, x - 2 + Math.cos(i) * 2, 405 + i, x + 2 + Math.sin(i * 7), 405 + i);
        }
        ctx.globalAlpha = 1;
    }
    for (const x of towers) {
        const stone = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
        stone.addColorStop(0, '#37374b');
        stone.addColorStop(0.5, '#8f6757');
        stone.addColorStop(1, '#ffbd70');
        polygon(stone, [x - 8, 402], [x, 284], [x + 5, 284], [x + 6, 402]);
        line('#ffc16c', 1, x + 5, 286, x + 6, 400);
        line('#393041', 2, x - 6, 376, x + 7, 376);
        line('#755543', 1, x - 6, 375, x + 7, 375);
        line('#4c4041', 1, x + 2, 286, x - 2, 375);
        for (let y = 293; y < 363; y += 9) {
            line('#ffffff23', 0.6, x - (y - 284) / 15, y, x + 5, y);
        }
        light(x + 2, 284, 3, 0.9);
    }

    // Tree cover at both abutments hides the traffic entry points.
    function grove(start, end) {
        for (let x = start + 8; x < end; x += 11) {
            const y = 361 + 4 * Math.sin(x / 9);
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(x, y + 20, 13, 20, 0, 0, Math.PI * 2);
            ctx.clip();
            copy(200 + Math.floor(random() * 53), 345, 26, 43, x - 13, y);
            ctx.restore();
        }
        for (let x = start + 6; x < end; x += 28) {
            line('#433434', 1, x, 391, x, 379);
            light(x, 379, 6, 0.98);
        }
    }
    const bankSeed = seed;
    for (const shift of [0, -width]) {
        seed = bankSeed;
        ctx.save();
        ctx.translate(shift, 0);
        trees(1982, 2076, x => 353 - (x - 1982) * 0.22 + 5 * Math.sin(x / 7) - 9 * Math.cos(x / 13), 395, false);
        grove(1982, 2076);
        copy(223, 392, 94, 11, 1982, 392);
        polygon('#3e3841', [1982, 392], [1982, 403], [1966, 403]);
        line('#ab815f', 1, 1966, 403, 1982, 392);
        ctx.restore();
    }
    trees(1496, 1555, x => 349 + (x - 1496) * 0.27 + 5 * Math.sin(x / 8), 394, false);
    grove(1496, 1555);
    copy(223, 392, 66, 11, 1494, 392);
    polygon('#423b41', [1560, 392], [1560, 403], [1576, 403]);
    line('#ae8b6c', 1, 1560, 392, 1576, 403);
    ctx.restore();
}
