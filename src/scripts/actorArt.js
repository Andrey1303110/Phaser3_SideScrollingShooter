import { TEXTURE_KEYS } from './identifiers';

// These textures have twice the pixel density at the same world-space size.
export const ACTOR_ART_DENSITY = 2;
const detailedAtlases = new Set([
    TEXTURE_KEYS.DRAGON, TEXTURE_KEYS.JET, TEXTURE_KEYS.STRATEGIC_JET, TEXTURE_KEYS.HELICOPTER, TEXTURE_KEYS.FIRE,
]);

export function actorArtDensity(texture) {
    return detailedAtlases.has(texture) ? ACTOR_ART_DENSITY : 1;
}
