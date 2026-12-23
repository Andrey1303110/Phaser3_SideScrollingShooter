import { TEXTURE_KEYS } from './identifiers';

const ADULT = 4;
export const FINAL_FORM = 6;
const BEATS = 12;

export function dragonGrowthScale(age) {
    return 1 + 0.18 * (age / (age + 3.5));
}

// Every scene animates the same flight frames. Replace only their pixels when the
// youngest skill crosses a five-level milestone, keeping the animation phase and physics body.
export function refreshDragonAppearance(scene) {
    const age = scene.model.dragonAge;
    const forms = scene.textures.get(TEXTURE_KEYS.DRAGON_FORMS);
    const image = forms.getSourceImage();
    const columns = 6;
    const first = forms.get('age0-1');
    let flight;
    if (scene.textures.exists(TEXTURE_KEYS.DRAGON)) {
        flight = scene.textures.get(TEXTURE_KEYS.DRAGON);
        if (flight.dragonAge === age) {
            return;
        }
    } else {
        flight = scene.textures.createCanvas(TEXTURE_KEYS.DRAGON, columns * (first.cutWidth + 2), 2 * (first.cutHeight + 2));
        for (let beat = 1; beat <= BEATS; beat++) {
            const frame = forms.get(`age0-${beat}`);
            flight.add(`dragon${beat}`, 0, (beat - 1) % columns * (frame.cutWidth + 2) + 1,
                Math.floor((beat - 1) / columns) * (frame.cutHeight + 2) + 1, frame.cutWidth, frame.cutHeight);
        }
    }

    const ctx = flight.context;
    function drawRow(row) {
        for (let beat = 1; beat <= BEATS; beat++) {
            const src = forms.get(`age${row}-${beat}`);
            const dest = flight.get(`dragon${beat}`);
            ctx.drawImage(image, src.cutX, src.cutY, src.cutWidth, src.cutHeight,
                dest.cutX, dest.cutY, dest.cutWidth, dest.cutHeight);
        }
    }
    ctx.clearRect(0, 0, flight.width, flight.height);
    drawRow(age >= FINAL_FORM ? FINAL_FORM : Math.min(age, ADULT));
    if (age > ADULT && age < FINAL_FORM) {
        // The elder pigment shares the adult silhouette. Each subsequent milestone
        // brings out more gold on the crest and more rings on the horns.
        const elderStages = age - ADULT;
        ctx.globalAlpha = elderStages / (elderStages + 3);
        drawRow(ADULT + 1);
        ctx.globalAlpha = 1;
    }
    flight.refresh();
    flight.dragonAge = age;
}
