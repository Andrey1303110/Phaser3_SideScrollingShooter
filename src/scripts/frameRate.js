export const FPS_LIMITS = Object.freeze([30, 60, 90, 120, 0]); // Zero follows the display.

// Gate before Phaser measures delta and actualFps so both reflect rendered frames.
// Carry fractional deadlines forward on displays such as 144 Hz.
export function installFrameLimit(loop, model) {
    const step = loop.step.bind(loop);
    let previousLimit;
    let deadline = 0;
    loop.step = time => {
        const limit = model.fpsLimit;
        if (limit !== previousLimit) {
            previousLimit = limit;
            deadline = time;
        }
        if (limit) {
            const interval = 1000 / limit;
            if (time + 0.5 < deadline) return;
            if (time - deadline >= interval) deadline = time;
            deadline += interval;
        }
        step(time);
    };
}
