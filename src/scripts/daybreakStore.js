// Only the packaged Android game uses Play Billing. Never store ownership in the save.
const android = typeof location !== 'undefined' && location.href.startsWith('file:///android_asset/');
export const daybreak = { status: android ? 'loading' : 'owned', price: '' };

export function requestDaybreak(action) {
    if (android) window.prompt('imd:daybreak:' + action, '');
}

if (android) {
    window.addEventListener('daybreak-state', ({ detail }) => {
        Object.assign(daybreak, detail);
        window.dispatchEvent(new Event('daybreak-change'));
    });
}
