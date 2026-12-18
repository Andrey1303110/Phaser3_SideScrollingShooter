export const UI = {
    type: { title: 28, section: 24, body: 20, button: 25, caption: 20, dialogue: 48 },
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

const defaults = {
    shared: {
        button: { height: UI.buttonHeight, fontSize: UI.type.button, minFontSize: UI.type.caption,
            textInsetX: 6, textInsetY: 2, wrapInsetX: 8, wrap: true },
        backArrow: { x: 49, y: 49, size: 78, iconScale: 0.42 },
    },
    campaign: {
        background: { tint: 0x102323, opacity: 0.78 },
        panel: { minWidth: 258, maxWidth: 432, widthRatio: 0.34, margin: 16, top: 84 },
        map: { x: 16, y: 66, rightGap: 16, footerHeight: 120 },
        headerBack: { x: 49, y: 49, size: 78 },
        headerTitle: { x: 101, y: 19, fontSize: UI.type.title, color: '#f2ead8' },
        headerProgress: { x: 101, y: 53, fontSize: UI.type.caption, color: '#a3b9aa' },
        headerWallet: { y: 38, fontSize: 47, color: '#efd99f', gap: 28, rubySize: 58,
            rubyOffsetX: -12, textOffsetX: 18 },
        introduction: { maxWidth: 156, widthRatio: 0.18, height: 72, y: 51, gap: 12, wrap: false },
        report: { maxWidth: 156, widthRatio: 0.18, height: 72, y: 51, right: 0 },
        preview: { maxWidth: 776, height: 640, inset: 22, rowsTop: 104, rowHeight: 108,
            artWidth: 174, headingSize: 27, bodySize: 23, buttonHeight: 72 },
        modal: { maxWidth: 620, margin: 16, offsetX: 0, offsetY: 0, titleX: 18, titleY: 23,
            titleFontSize: 29, closeRight: 47, closeY: 46, closeSize: 80, closeFontSize: 32 },
    },
    dialogue: {
        panel: { maxWidth: 1490, margin: 20, padding: 24, offsetX: 0 },
        portrait: { maxSize: 156, widthRatio: 0.17, scale: 1.22, offsetX: 0, offsetY: -3 },
        speaker: { gapFromPortrait: 48, gapFromButton: 24, offsetY: 0, roleGap: 4,
            nameFontSize: 55, roleFontSize: 34 },
        body: { fontSize: UI.type.dialogue, minFontSize: 20, lineSpacing: 6, gap: 24 },
        skip: { width: 96, height: 96, top: 24, right: 24 },
    },
};

// Each language overrides only the fields that need different values.
const localized = {
    eng: { campaign: { introduction: { maxWidth: 224, widthRatio: 0.24 } } },
};

export function getUiLayout(section, language) {
    const overrides = localized[language]?.[section];
    return Object.fromEntries(Object.entries(defaults[section]).map(([element, style]) => [
        element, { ...style, ...overrides?.[element] },
    ]));
}
