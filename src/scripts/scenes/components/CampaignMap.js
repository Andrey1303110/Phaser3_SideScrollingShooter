import { uiText } from '../../ui';
import { TIMING } from '../../timing';
import { INPUT_EVENTS, TEXTURE_KEYS, TEXT_KEYS } from '../../identifiers';
import { CAMPAIGN_LEVELS } from '../../constants';

const KYIV_MISSIONS = [1, 4, 7];
export const campaignMissionGroups = [CAMPAIGN_LEVELS.filter(level => KYIV_MISSIONS.includes(level.index)),
    ...CAMPAIGN_LEVELS.filter(level => !KYIV_MISSIONS.includes(level.index)).map(level => [level])];

export function campaignMissionPoint(image, levels) {
    const average = key => levels.reduce((sum, level) => sum + level[key], 0) / levels.length;
    return {
        x: image.x - image.displayWidth / 2 + average('x') / 1000 * image.displayWidth,
        y: image.y - image.displayHeight / 2 + average('y') / 1000 * image.displayWidth,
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
    constructor(scene, view, selected, onSelect, onCluster, celebrate) {
        super(scene);
        scene.add.existing(this);
        this.markers = [];
        this._onSelect = onSelect;
        this._onCluster = onCluster;
        const image = this._createMapImage(view);
        const progress = scene.model.currentLevelScene;
        const groups = this._markerGroups(selected.index, progress);
        const flags = [];
        for (const levels of groups) {
            const marker = this._createMarker(levels, image, selected.index, progress);
            const flag = this._createCompletedFlag(marker, levels, progress, celebrate);
            if (flag) {
                flags.push(flag);
            }
            this.add(marker);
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

    _createMarker(levels, image, selected, progress) {
        const scene = this.scene;
        const { x, y } = campaignMissionPoint(image, levels);
        const current = levels.some(level => level.index === progress);
        const completed = levels.every(level => level.index < progress);
        const marker = scene.add.container(x, y);
        if (current) {
            addCurrentMissionHalo(scene, marker);
        }
        if (levels.some(level => level.index === selected)) {
            const ring = scene.add.circle(0, 0, 19).setStrokeStyle(1, 0xf3e7cb, 0.8);
            marker.add(ring);
            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                scene.tweens.add({
                    targets: ring, scale: 1.2, alpha: 0.55, yoyo: true, repeat: -1,
                    duration: TIMING.CAMPAIGN_MAP.MARKER_PULSE_DURATION_MS, ease: 'Sine.InOut',
                });
            }
        }
        if (!completed) {
            const available = levels.some(level => level.index <= progress);
            marker.add(scene.add.circle(0, 0, (available ? 10 : 7), available ? 0x367e58 : 0x29464c)
                .setStrokeStyle(1.5, current ? 0xe5ba70 : available ? 0x9ac29e : 0x63848b));
        }
        if (levels.length > 1) {
            marker.add(scene.add.text(0, (completed ? -46 : -25), scene._getText(TEXT_KEYS.KYIV_CLUSTER), { ...uiText(), fontSize: 16,
                color: '#f5e9d2', backgroundColor: '#27483d', padding: { x: 4, y: 2 } }).setOrigin(0.5));
        }
        this._addHitArea(marker, levels);
        return marker;
    }

    _createCompletedFlag({ x, y }, levels, progress, celebrate) {
        if (!levels.every(level => level.index < progress)) {
            return null;
        }
        const scene = this.scene;
        const flag = scene.add.image(x, y, TEXTURE_KEYS.FLAG).setDisplaySize(28, 44).setOrigin(1.5 / 50, 73.5 / 74);
        if (celebrate && levels.some(level => level.index === progress - 1)) {
            scene.tweens.add({ targets: flag, alpha: { from: 0, to: 1 },
                y: { from: y + 10, to: y }, duration: TIMING.CAMPAIGN_MAP.MARKER_ENTER_DURATION_MS, ease: 'Cubic.Out' });
        }
        return flag;
    }

    _addHitArea(marker, levels) {
        const clustered = levels.length > 1;
        const hitArea = this.scene.add.zone(0, clustered ? -6 : 0,
            (clustered ? 64 : 44), (clustered ? 60 : 44)).setInteractive({ useHandCursor: true });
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
            if (clustered) {
                this._onCluster(levels);
            }
            else {
                this._onSelect(levels[0]);
            }
        });
        marker.add(hitArea);
        this.markers.push({ levels, hitArea });
    }
}
