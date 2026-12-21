// The Android host adds this token only for Google Play Games on PC.
// A mouse or keyboard connected to a phone must never hide touch controls.
export function detectDesktop(ua, platform, touches, url, finePointer) {
    if (ua.includes('InvadersPC/1')) return true;
    if (url.startsWith('file:///android_asset/') || /Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return false;
    if (platform === 'MacIntel' && touches > 1) return false; // iPadOS desktop browsing
    return /Windows NT|Macintosh|X11|CrOS/.test(ua) || (finePointer && !touches);
}

export const desktop = detectDesktop(navigator.userAgent, navigator.platform,
    navigator.maxTouchPoints, location.href, matchMedia('(pointer: fine)').matches);
