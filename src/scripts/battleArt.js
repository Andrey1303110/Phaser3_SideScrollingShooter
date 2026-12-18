// Bake frequently repeated translucent shapes once, shared by all battle scenes.
export const BATTLE_ART = 'battle-effects';

export function prepareBattleArt(textures) {
    if (textures.exists(BATTLE_ART)) return;
    const atlas = textures.createCanvas(BATTLE_ART, 256, 64);
    const ctx = atlas.getContext();
    function ellipse(x, y, rx, ry, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    atlas.add('engine', 0, 0, 0, 120, 32);
    ellipse(57, 16, 55, 13.5, '#528dff33');
    for (const [length, radius, color] of [[90, 9, '#8bd5ff8c'], [42, 4.5, '#fff0cce6']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(18, 16 - radius);
        ctx.lineTo(18 + length, 16);
        ctx.lineTo(18, 16 + radius);
        ctx.fill();
    }

    for (const [name, x, color] of [['lamp', 152, '#ffcb83'], ['beacon', 210, '#ff4b39']]) {
        atlas.add(name, 0, x - 24, 0, 48, 48);
        const glow = ctx.createRadialGradient(x, 24, 0, x, 24, 24);
        glow.addColorStop(0, '#fff8d9');
        glow.addColorStop(0.18, '#ffedd1df');
        glow.addColorStop(0.25, color + '70');
        glow.addColorStop(1, color + '00');
        ellipse(x, 24, 24, 24, glow);
    }
    atlas.add('ripple', 0, 0, 36, 112, 24);
    ellipse(56, 6 + 36, 55, 6, '#a9e1ff');
    ellipse(56, 18 + 36, 55, 6, '#143b638c');
    atlas.refresh();
}

// Recycle the visible part of a scrolling layer without rebuilding a display list.
export class DetailSprites {
    constructor(scene, depth, texture = BATTLE_ART) {
        this.texture = texture;
        this.scene = scene;
        this.depth = depth;
        this.items = [];
        this.used = 0;
    }

    put(frame, x, y, width, height, alpha) {
        const image = this.items[this.used++] ??= this.scene.add.image(0, 0, this.texture, frame).setDepth(this.depth);
        if (image.frame.name !== frame) image.setFrame(frame);
        image.setVisible(true).setPosition(x, y).setDisplaySize(width, height).setAlpha(alpha);
    }

    finish() {
        for (let i = this.used; i < this.items.length; i++) this.items[i].setVisible(false);
        this.used = 0;
    }

    scroll(distance) {
        for (const image of this.items) if (image.visible) image.x -= distance;
    }
}
