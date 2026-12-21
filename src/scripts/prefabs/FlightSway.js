import { TIMING } from '../timing';

// Vertical excursion in world pixels and nose pitch in degrees.
const PROFILES = {
    fighter:    { lift: 7, pitch: 2.4 },
    interceptor: { lift: 5, pitch: 1.4 },
    bomber:     { lift: 4, pitch: 0.75 },
    helicopter: { lift: 5, pitch: 1.6 },
    escort:     { lift: 4, pitch: 1.3 },
};

export class FlightSway {
    constructor(type) {
        this.profile = PROFILES[type];
        this.phase = Math.random() * Math.PI * 2;
        this.rate = 2 * Math.PI / TIMING.FLIGHT_CYCLE_MS[type];
        this.update(0);
    }

    update(delta) {
        this.phase += delta * this.rate;
        const slope = Math.cos(this.phase);
        this.offset = this.profile.lift * Math.sin(this.phase);
        // Use the derivative for Arcade bodies so collisions follow the motion.
        this.verticalSpeed = this.profile.lift * this.rate * 1000 * slope;
        this.pitchDegrees = -this.profile.pitch * slope;
    }
}
