import { UI, uiText, createButton } from '../../ui';

export const TREE_GOLD = 0xe2ba7e;
export const TREE_TEXT = '#f7e8cf';
export const TREE_MUTED = '#adc7bf';

export function workshopStyle(scene, u, scale) {
    function label(x, y, value, width, color = UI.colors.text, size = UI.type.caption) {
        return scene.add.text(x, y, value, {
            ...text(size, color), wordWrap: { width }, align: 'center',
        }).setOrigin(0.5);
    }

    function title(size, color = TREE_TEXT) {
        return text(size, color);
    }

    function text(size, color) {
        return uiText(size * scale, color);
    }

    function button({ x, y, width, height, color, selected = false, featured = false, pulse = false, fontSize = 16, ...options }) {
        const button = createButton(scene, { x, y, width, height, fontSize: fontSize * scale, ...options });
        button.background.setVisible(false);
        const skin = scene.add.graphics();
        button.root.addAt(skin, 0);
        const r = 8 * u;
        const left = -width / 2;
        const top = -height / 2;
        const paint = hovered => {
            skin.clear().fillStyle(0x071214, 0.9).fillRoundedRect(left, top + 2 * u, width, height, r);
            skin.fillStyle(featured ? 0x365043 : 0x173034, 0.99).fillRoundedRect(left, top, width, height, r);
            skin.fillStyle(color, selected || featured ? 0.19 : hovered ? 0.12 : 0.05)
                .fillRoundedRect(left, top, width, height, r);
            skin.lineStyle((selected || hovered ? 2 : 1) * u, color, selected || featured || hovered ? 0.86 : 0.37)
                .strokeRoundedRect(left, top, width, height, r);
            if (selected || featured) {
                skin.lineStyle(u, color, 0.48).lineBetween(left + 9 * u, top + 4 * u, -left - 9 * u, top + 4 * u);
            }
        };
        paint(false);
        button.hitArea.on('pointerover', () => paint(true)).on('pointerout', () => paint(false));
        button.label.setColor(TREE_TEXT);
        if (pulse) {
            const glow = scene.add.graphics().setAlpha(0.25);
            glow.lineStyle(4 * u, color, 0.45).strokeRoundedRect(left, top, width, height, r)
                .lineStyle(u, color).strokeRoundedRect(left, top, width, height, r);
            button.root.addAt(glow, 1);
            scene.tweens.add({ targets: glow, alpha: 1, duration: 950, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
        }
        return button;
    }

    return { text, title, label, button };
}
