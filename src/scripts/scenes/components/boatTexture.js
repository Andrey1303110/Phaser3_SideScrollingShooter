import { TEXTURE_KEYS } from '../../identifiers';

const LIGHT = {
    [TEXTURE_KEYS.SKY_DAY]: '#bad5df20',
    [TEXTURE_KEYS.SKY_DAWN]: '#e7a88d38',
    [TEXTURE_KEYS.SKY_SUNSET]: '#ac584344',
    [TEXTURE_KEYS.SKY_TWILIGHT]: '#37395e65',
    [TEXTURE_KEYS.SKY_NIGHT]: '#17244896',
};

// Paint at twice the design resolution so the fine rigging and sheer stay soft in motion.
export function boatTexture(textures, sky) {
    const key = 'city-boats-' + sky;
    if (textures.exists(key)) return key;
    const atlas = textures.createCanvas(key, 160, 128);
    const ctx = atlas.getContext();
    ctx.scale(2, 2);

    function paint(color, path, width) {
        const shape = new Path2D(path);
        if (width) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.stroke(shape);
        } else {
            ctx.fillStyle = color;
            ctx.fill(shape);
        }
    }

    function shade(top, bottom, ...colors) {
        const gradient = ctx.createLinearGradient(0, top, 0, bottom);
        colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
        return gradient;
    }

    for (const open of [false, true]) {
        const left = open ? 40 : 0;
        atlas.add(open ? 'launch' : 'cabin', 0, left * 2, 0, 80, 80);
        ctx.save();
        ctx.translate(left + 20, 20);

        // Broken reflection below the keel.
        paint('#15192f80', 'M-16 2 Q-8 1 16 1 L13 3 Q-9 5 -16 2');
        paint(open ? '#72372e55' : '#26304755', 'M-11 4 L13 3.5 L8 5 L-6 5.4 Z M-7 6 H7 L2 7 Z');
        paint('#ffd7a343', 'M-12 3.5 H-4 L-8 4 Z M-7 5 H4 L-4 5.8 Z M-2 7 H6 L1 7.6 Z');

        if (open) {
            // Outboard, cockpit, helmsman and swept windshield.
            paint('#292736', 'M12 -5 Q18 -7 17 -3 L16 2 H14 Z');
            paint('#bda28b', 'M13 -5 Q16 -6 17 -4 L14 -4 Z');
            paint('#432c2b', 'M-17 -5 Q-3 -6 14 -4 L10 0 H-10 Z');
            paint('#242431', 'M1 -4 L2 -8 Q3 -10 5 -9 L7 -4 Z');
            paint('#c48c68', 'M2 -11 H5 L4 -8 H2 Z');
            paint('#322531', 'M1 -10.7 Q4 -14 5 -10 L2 -10.6 Z');
            paint('#f1c293', 'M3 -8 L1 -6 L-2 -6', 0.7);
            paint('#516572', 'M-7 -5 L-3 -9 L-1 -5 Z');
            paint('#ffe3b7', 'M-7 -5 L-3 -9 H-1', 0.6);
        } else {
            paint('#433949', 'M5 -10 L6 -18 M5 -14 H9 M6 -17 L12 -4', 0.55);
            paint('#ffdf9d', 'M5 -18 H7 V-16.5 H5 Z');
            paint(shade(-12, -3, '#ffedc6', '#cfb79b', '#897475'),
                'M-10 -4 L-5 -11 H7 L9 -4 Z');
            paint(shade(-10, -6, '#202439', '#547481'),
                'M-8 -6 L-5 -10 H-3 L-4 -6 Z M-2 -10 H1 V-6 H-3 Z M2 -10 H5 V-6 H2 Z');
            paint('#625054', 'M6 -10 H7 L8 -5 H6 Z');
            paint('#69453c', 'M-7 -11 L-4 -12 H9 L8 -10.5 Z');
            paint('#fff0cb', 'M-6 -12 H8', 0.7);
            paint('#e3ccb0', 'M-15 -5 L-15 -8 L-8 -7 M10 -4 V-7 L14 -6 V-4', 0.5);
        }

        const hull = open ? shade(-5, 2, '#e6ac69', '#995034', '#542c2b', '#252233')
            : shade(-5, 2, '#929e9c', '#385566', '#233043', '#181c2d');
        paint(hull, 'M-18 -6 Q-6 -3 15 -4 L13 1 Q11 3 -10 2 Q-15 1 -18 -6');
        paint('#fff0ce', 'M-18 -6 Q-6 -3 15 -4', 0.94);
        paint('#e9ba866e', 'M-15 -3 Q-5 -1 14 -2', 0.55);
        paint('#fff4d4a8', 'M-19 0 Q-16 -1 -12 1 L-4 2 L-14 1.6 Z M5 2 L17 0 L14 1.5 Z');
        ctx.restore();
    }

    atlas.add('wake', 0, 0, 80, 160, 48);
    ctx.translate(0, 52);
    paint('#e5e6dc40', 'M8 0 Q18 -4 36 -3 L23 -1 L58 1 L29 2 L70 9 Q19 2 8 0');
    paint('#fff7df99', 'M4 0 Q20 -2 31 0 L17 0 L38 4 L20 2 Z M32 -2 L54 -4 L40 -2 Z');
    paint('#ffefd477', 'M12 1 L33 4 M40 5 L54 7 M57 7 L66 8 M20 -1 L30 -2 M49 -3 L62 -5', 0.6);
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = LIGHT[sky];
    ctx.fillRect(0, 0, 160, 128);
    if (sky === TEXTURE_KEYS.SKY_NIGHT || sky === TEXTURE_KEYS.SKY_TWILIGHT) {
        ctx.fillStyle = '#ffca79';
        ctx.fillRect(44, 21, 5, 6);
        ctx.fillRect(51, 4, 3, 3);
    }
    atlas.refresh();
    return key;
}
