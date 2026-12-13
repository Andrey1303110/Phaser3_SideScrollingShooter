import { createCrystal } from './crystal';
import { TIMING } from '../../timing';
import { INPUT_EVENTS, TEXTURE_KEYS } from '../../identifiers';
import { CAMPAIGN_LEVELS } from '../../constants';

const KYIV_MISSIONS = [1, 4, 7];
export const campaignMissionGroups = [CAMPAIGN_LEVELS.filter(level => KYIV_MISSIONS.includes(level.index)),
    ...CAMPAIGN_LEVELS.filter(level => !KYIV_MISSIONS.includes(level.index)).map(level => [level])];

export function campaignMissionPoint(image, levels) {
    // Centre of the printed Kyiv dot in the 639 × 424 map artwork.
    const kyiv = levels.length > 1;
    return {
        x: image.x - image.displayWidth / 2 + (kyiv ? 292 / 639 : levels[0].x / 1000) * image.displayWidth,
        y: image.y - image.displayHeight / 2 + (kyiv ? 112 / 424 * image.displayHeight : levels[0].y / 1000 * image.displayWidth),
    };
}

export function addCurrentMissionHalo(scene, marker) {
    const halo = scene.add.circle(0, 0, 14, 0xffc657, 0.18).setStrokeStyle(2.5, 0xffda81);
    const pulse = scene.add.circle(0, 0, 15).setStrokeStyle(2, 0xffcd69);
    marker.add([halo, pulse]);
    scene.tweens.add({ targets: pulse, scale: 1.8, alpha: 0,
        duration: TIMING.CAMPAIGN_MAP.MARKER_PULSE_DURATION_MS, repeat: -1, ease: 'Sine.Out' });
}

export class CampaignMap extends Phaser.GameObjects.Container {
    constructor(scene, view, selected, onSelect, celebrate) {
        super(scene);
        scene.add.existing(this);
        this.markers = [];
        this._onSelect = onSelect;
        const image = this._createMapImage(view);
        const progress = scene.model.currentLevelScene;
        const groups = this._markerGroups(selected.index, progress);
        const flags = [];
        const lines = scene.add.graphics();
        this.add(lines);
        for (const levels of groups) {
            const origin = campaignMissionPoint(image, levels);
            const spread = Math.min(94, image.displayWidth * 0.14);
            for (const [i, mission] of levels.entries()) {
                const point = i === 0 ? origin : {
                    x: origin.x + (i === 1 ? -spread : spread),
                    y: origin.y - spread * 0.55,
                };
                if (i !== 0) {
                    const active = selected.index === mission.index;
                    lines.lineStyle(active ? 2 : 1.5, active ? 0xffda81 : 0x9bb5a2, 0.85)
                        .lineBetween(origin.x, origin.y, point.x, point.y);
                }
                const marker = this._createMarker(mission, point, selected.index, progress);
                const flag = this._createCompletedFlag(marker, mission, progress, celebrate);
                if (flag) flags.push(flag);
                this.add(marker);
            }
        }
        // Draw completed flags over neighboring dots without changing hit priority.
        this.add(flags);
    }

    _createMapImage(view) {
        const image = this.scene.add.image(view.x + view.width / 2, view.y + view.height / 2, TEXTURE_KEYS.MAP);
        image.setScale(Math.min(view.width / image.width, view.height / image.height))
            .setTint(0x8cbaad).setAlpha(0.9);
        this.add(image);
        return image;
    }

    _markerGroups(selected, progress) {
        // Keep the active and selected markers above nearby locked missions.
        const priority = group => Number(group.some(level => level.index === selected)) * 2
            + Number(group.some(level => level.index === progress));
        return [...campaignMissionGroups].sort((a, b) => priority(a) - priority(b));
    }

    _createMarker(mission, { x, y }, selected, progress) {
        const scene = this.scene;
        const current = mission.index === progress;
        const completed = mission.index < progress;
        const marker = scene.add.container(x, y);
        if (current) {
            addCurrentMissionHalo(scene, marker);
        }
        if (mission.index === selected) {
            const ring = scene.add.circle(0, 0, 19).setStrokeStyle(1, 0xf3e7cb, 0.8);
            marker.add(ring);
            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                scene.tweens.add({
                    targets: ring, scale: 1.2, alpha: 0.55, yoyo: true, repeat: -1,
                    duration: TIMING.CAMPAIGN_MAP.MARKER_PULSE_DURATION_MS, ease: 'Sine.InOut',
                });
            }
        }
        // The two offset districts have no printed city dot beneath their flags.
        const offsetFlag = completed && KYIV_MISSIONS.includes(mission.index) && mission.index !== KYIV_MISSIONS[0];
        if (offsetFlag) {
            marker.add(scene.add.circle(0, 0, 8, 0xffdc60).setStrokeStyle(2, 0x18383c));
        } else if (!completed) {
            const available = mission.index <= progress;
            marker.add(scene.add.circle(0, 0, (available ? 10 : 7), available ? 0x367e58 : 0x29464c)
                .setStrokeStyle(1.5, current ? 0xe5ba70 : available ? 0x9ac29e : 0x63848b));
        }
        this._addCrystals(marker, mission, progress, 25);
        this._addHitArea(marker, mission, offsetFlag);
        return marker;
    }

    _addCrystals(marker, mission, progress, y) {
        const scene = this.scene;
        if (mission.index <= progress) {
            const mask = scene.model.missionMask(mission.index);
            [1, 2, 4].forEach((bit, i) => {
                const ruby = createCrystal(scene, (i - 1) * 13, y, 16).stop();
                if (!(mask & bit)) ruby.setTint(0x9aafb2).setAlpha(0.55);
                marker.add(ruby);
            });
        }
    }

    _createCompletedFlag({ x, y }, mission, progress, celebrate) {
        if (mission.index >= progress) {
            return null;
        }
        const scene = this.scene;
        const flag = scene.add.image(x, y, TEXTURE_KEYS.FLAG).setDisplaySize(28, 44).setOrigin(1.5 / 50, 73.5 / 74);
        if (celebrate && mission.index === progress - 1) {
            scene.tweens.add({ targets: flag, alpha: { from: 0, to: 1 },
                y: { from: y + 10, to: y }, duration: TIMING.CAMPAIGN_MAP.MARKER_ENTER_DURATION_MS, ease: 'Cubic.Out' });
        }
        return flag;
    }

    _addHitArea(marker, mission, offsetFlag) {
        const hitArea = (offsetFlag ? this.scene.add.zone(4, -11, 56, 70) : this.scene.add.zone(0, 0, 44, 44))
            .setInteractive({ useHandCursor: true });
        let pointerId = null;
        hitArea.on(INPUT_EVENTS.POINTERDOWN, pointer => {
            pointerId = pointer.id;
        });
        hitArea.on(INPUT_EVENTS.POINTEROUT, () => {
            pointerId = null;
        });
        hitArea.on(INPUT_EVENTS.POINTERUP, pointer => {
            if (pointerId !== pointer.id) {
                return;
            }
            pointerId = null;
            this._onSelect(mission);
        });
        marker.add(hitArea);
        this.markers.push({ levels: [mission], hitArea });
    }
}
