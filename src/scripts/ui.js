import { INPUT_EVENTS, TEXTURE_KEYS } from './identifiers';
import { getFontName, screenData } from './Utils';

export const UI = {
    type: { title: 28, section: 24, body: 20, button: 25, caption: 20, dialogue: 48 },
    dialogueButtonSize: 96,
    buttonHeight: 44,
    gap: 12,
    padding: 16,
    radius: 10,
    panelRadius: 14,
    colors: {
        panel: 0x203a38, border: 0x48635b, primary: 0x367e56, primaryPressed: 0x448e60,
        secondary: 0x27433f, secondaryPressed: 0x345451,
        danger: 0xa34537, dangerPressed: 0xb65546, disabled: 0x2b3e3e,
        text: '#f3eddd', muted: '#adc2b4', disabledText: '#85978e', accent: '#e4c284',
    },
};

export function uiText(size = UI.type.body, color = UI.colors.text, language) {
    return { fontFamily: getFontName(language) + ', sans-serif', fontSize: size, color,
        resolution: Math.max(1, window.devicePixelRatio || 1) };
}

export function createButton(scene, { x, y, width, height = UI.buttonHeight, text,
    onPress, parent, variant = 'secondary', enabled = true, canPress = () => true,
    fontSize = UI.type.button, round = false }) {
    const root = scene.add.container(x, y);
    if (parent) {
        parent.add(root);
    }
    const background = scene.add.graphics();
    const label = scene.add.text(0, 0, text, {
        ...uiText(fontSize), align: 'center', padding: { top: 2, bottom: 2 },
    }).setOrigin(0.5);
    const hitArea = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });
    root.add([background, label, hitArea]);
    let pointerId = null;
    let selected = false;
    let hovered = false;
    const draw = () => {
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
            fitButtonLabel(label, { width, height, fontSize });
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
    fitButtonLabel(label, { width, height, fontSize });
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

function fitButtonLabel(label, { width, height, fontSize }) {
    const availableWidth = width - 12;
    const availableHeight = height - 4;
    const minimum = Math.min(fontSize, UI.type.caption);
    let size = fontSize;
    label.setScale(1).setWordWrapWidth(width - 16, true).setFontSize(size);
    while (size > minimum && (label.width > availableWidth || label.height > availableHeight)) {
        size = Math.max(minimum, size - 1);
        label.setFontSize(size);
    }
    label.setScale(Math.min(1, availableWidth / Math.max(1, label.width), availableHeight / Math.max(1, label.height)));
}

export function createBackArrow(scene, { parent, canPress, x, y, size } = {}) {
    const width = size ?? 78;
    const button = createButton(scene, {
        x: x ?? screenData.left + 49, y: y ?? screenData.top + 49,
        width, height: width, text: '', round: true, parent, canPress,
        onPress: () => scene._onReturnButtonClick(),
    });
    const icon = scene.add.image(0, 0, TEXTURE_KEYS.RETURN).setTintFill(0xe4c284);
    icon.setScale(width * 0.42 / Math.max(icon.width, icon.height));
    button.root.add(icon);
    return { ...button, icon };
}
