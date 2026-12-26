import { RENDER_SCALE } from './viewport';
import { INPUT_EVENTS, TEXTURE_KEYS } from './identifiers';
import { getFontName, screenData } from './Utils';
import { UI, getUiLayout } from './uiConfig';

export { UI } from './uiConfig';

export function uiText(size = UI.type.body, color = UI.colors.text, language) {
    return { fontFamily: getFontName(language) + ', sans-serif', fontSize: size, color,
        resolution: Math.max(RENDER_SCALE, Math.min(2, window.devicePixelRatio || 1)) };
}

export function createButton(scene, options) {
    const language = scene.model?.lang;
    const { button } = getUiLayout('shared', language);
    const { x, y, width, height = button.height, text, onPress, parent, labelY = 0,
        variant = 'secondary', enabled: initialEnabled = true, canPress = () => true,
        fontSize = button.fontSize, wrap = button.wrap, round = false } = options;
    let enabled = initialEnabled;
    const labelLayout = { ...button, width, height, fontSize, wrap };
    const root = scene.add.container(x, y);
    if (parent) {
        parent.add(root);
    }
    const background = scene.add.graphics();
    const label = scene.add.text(0, 0, text, {
        ...uiText(fontSize, UI.colors.text, language), align: 'center',
        padding: { top: button.textInsetY, bottom: button.textInsetY },
    }).setOrigin(0.5);
    const hitArea = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });
    root.add([background, label, hitArea]);
    let pointerId = null;
    let selected = false;
    let hovered = false;
    const draw = () => {
        label.setY(labelY + (pointerId === null ? 0 : 2));
        const style = selected ? 'primary' : variant;
        const highlight = hovered || pointerId !== null;
        const color = enabled ? UI.colors[style + (highlight ? 'Pressed' : '')] : UI.colors.disabled;
        const rim = enabled && (round || hovered) ? 0xb79a6a : UI.colors.border;
        paintButton(background, { width, height, round, enabled, color, rim });
    };
    const control = {
        root, background, label, hitArea,
        setEnabled(value) {
            enabled = value;
            pointerId = null;
            hovered = false;
            hitArea.input.enabled = enabled;
            label.setColor(enabled ? (round ? UI.colors.accent : UI.colors.text) : UI.colors.disabledText);
            draw();
            return control;
        },
        setText(value) {
            label.setText(value);
            fitButtonLabel(label, labelLayout);
            return control;
        },
        setSelected(value) {
            selected = value;
            draw();
            return control;
        },
    };
    hitArea.on(INPUT_EVENTS.POINTEROVER, () => {
        hovered = enabled && canPress();
        draw();
    });
    hitArea.on(INPUT_EVENTS.POINTERDOWN, pointer => {
        if (!enabled || !canPress()) {
            return;
        }
        pointerId = pointer.id;
        draw();
    });
    hitArea.on(INPUT_EVENTS.POINTEROUT, () => {
        pointerId = null;
        hovered = false;
        draw();
    });
    hitArea.on(INPUT_EVENTS.POINTERUP, pointer => {
        if (pointerId !== pointer.id) {
            return;
        }
        pointerId = null;
        draw();
        if (enabled && canPress()) {
            onPress();
        }
    });
    fitButtonLabel(label, labelLayout);
    control.setEnabled(enabled);
    return control;
}

function paintButton(background, { width, height, round, enabled, color, rim }) {
    background.clear();
    if (round) {
        const radius = Math.min(width, height) * 0.37;
        background.fillStyle(0x0c1919, enabled ? 0.65 : 0.3).fillCircle(0, 2, radius)
            .fillStyle(color).lineStyle(1, rim, 0.88)
            .fillCircle(0, 0, radius).strokeCircle(0, 0, radius);
        return;
    }
    const x = -width / 2;
    const y = -height / 2;
    const radius = Math.min(UI.radius, height / 4);
    background.fillStyle(0x0c1919, enabled ? 0.62 : 0.28)
        .fillRoundedRect(x, y + 2, width, height, radius)
        .fillStyle(color).lineStyle(1, rim, 0.9)
        .fillRoundedRect(x, y, width, height, radius)
        .strokeRoundedRect(x, y, width, height, radius);
}

function fitButtonLabel(label, { width, height, fontSize, minFontSize, textInsetX, textInsetY, wrapInsetX, wrap }) {
    const availableWidth = width - 2 * textInsetX;
    const availableHeight = height - 2 * textInsetY;
    const minimum = Math.min(fontSize, minFontSize);
    let size = fontSize;
    label.setScale(1).setWordWrapWidth(wrap ? width - 2 * wrapInsetX : 0, wrap).setFontSize(size);
    while (size > minimum && (label.width > availableWidth || label.height > availableHeight)) {
        size = Math.max(minimum, size - 1);
        label.setFontSize(size);
    }
    label.setScale(Math.min(1, availableWidth / Math.max(1, label.width), availableHeight / Math.max(1, label.height)));
}

export function createPageArrow(scene, direction, options) {
    const button = createButton(scene, { ...options, text: '' });
    const icon = scene.add.graphics().fillStyle(0xffefd1, options.enabled === false ? 0.35 : 1);
    icon.fillRect(-16, -3, 32, 6).fillTriangle(direction * 20, 0, direction * 3, -15, direction * 3, 15);
    button.root.add(icon);
    return button;
}

export function createBackArrow(scene, { parent, canPress, x, y, size } = {}) {
    const { backArrow } = getUiLayout('shared', scene.model?.lang);
    const width = size ?? Math.max(backArrow.size, 64);
    const button = createButton(scene, {
        x: x ?? screenData.left + backArrow.x, y: y ?? screenData.top + backArrow.y,
        width, height: width, text: '', round: true, parent, canPress,
        onPress: () => scene._onReturnButtonClick(),
    });
    const icon = scene.add.image(0, 0, TEXTURE_KEYS.RETURN).setTintFill(0xe4c284);
    icon.setScale(width * backArrow.iconScale / Math.max(icon.width, icon.height));
    button.root.add(icon);
    return { ...button, icon };
}
