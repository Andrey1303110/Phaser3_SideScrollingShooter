import ukraineOutline from './ukraineOutline.json';
import ukraineBorderOnMap from './ukraineBorderOnMap.json';
import outline from './russiaOutline.json';
import { TEXTURE_KEYS } from '../../identifiers';
import { TIMING } from '../../timing';
import { DESIGN_WIDTH, screenData, VIEW_HEIGHT } from '../../viewport';
import { createButton, uiText } from '../../ui';
import { campaignMissionGroups, campaignMissionPoint } from './CampaignMap';

// Keep the original 16:9 projection as the reference, then fit it between the button rows.
const MAP_WIDTH = DESIGN_WIDTH - 40;
const MAP_HEIGHT = VIEW_HEIGHT - 86;
const MAP_TOP = 152;
const MAP_BOTTOM_MARGIN = 86;
const EPISODE_BUTTON_HEIGHT = 72;
const BORDER_ART_WIDTH = 639;
const BORDER_ART_HEIGHT = 424;
const ukrainePoints = ukraineOutline.flat();
const ukraineWest = Math.min(...ukrainePoints.map(([lon]) => lon));
const ukraineEast = Math.max(...ukrainePoints.map(([lon]) => lon));
const ukraineMidLatitude = (Math.min(...ukrainePoints.map(([, lat]) => lat))
    + Math.max(...ukrainePoints.map(([, lat]) => lat))) / 2;

export class VoicesMap extends Phaser.GameObjects.Container {
    constructor(scene, { words, progress, onSelect, onBack, canPress }) {
        super(scene);
        this.progress = progress;
        this.words = words;
        this.onSelect = onSelect;
        this.canPress = canPress;
        const availableHeight = screenData.height - MAP_TOP - MAP_BOTTOM_MARGIN;
        const scale = Math.min((screenData.width - 40) / MAP_WIDTH, availableHeight / MAP_HEIGHT);
        const width = MAP_WIDTH * scale;
        const height = MAP_HEIGHT * scale;
        this._mapFrame = {
            x: screenData.left + (screenData.width - width) / 2,
            y: screenData.top + MAP_TOP + (availableHeight - height) / 2,
            width, height,
        };
        scene.add.existing(this);
        this.add(scene.add.rectangle(screenData.left, screenData.top, screenData.width, screenData.height, 0x102323)
            .setOrigin(0).setInteractive());
        this._text(screenData.left + 22, screenData.top + 25, words.TITLE, 28, '#f3ead6');
        this._button({
            x: screenData.right - 112, y: screenData.top + 43, width: 200,
            height: 70, text: words.UKRAINE_MAP, onPress: onBack,
        });
        this._drawEpisodeMarkers(this._drawOverviewTerrain());
        this.selectEpisode(null);
    }

    _text(x, y, text, size, color) {
        const label = this.scene.add.text(x, y, text, uiText(size, color));
        this.add(label);
        return label;
    }

    _button({ onPress, ...options }) {
        return createButton(this.scene, {
            ...options,
            parent: this,
            canPress: this.canPress,
            onPress: () => {
                this.scene._playClick();
                onPress();
            },
        });
    }

    poseFor(image) {
        const map = this._ukraineMap;
        const scale = map.displayWidth / image.displayWidth;
        return {
            scale,
            x: map.x - image.x * scale,
            y: map.y - image.y * scale,
        };
    }

    _projectOverview([lon, lat]) {
        const { x, y, width, height } = this._mapFrame;
        return {
            x: x + (lon - 17) / 177 * width,
            y: y + (83 - lat) / 44 * height,
        };
    }

    _drawOverviewTerrain() {
        const project = coordinates => {
            return this._projectOverview(coordinates);
        };
        // Public-domain Natural Earth 1:110m country outline.
        const shape = this.scene.add.graphics().fillStyle(0x37594f).lineStyle(1, 0x759a88);
        this.add(shape);
        const west = project([ukraineWest, ukraineMidLatitude]);
        const east = project([ukraineEast, ukraineMidLatitude]);
        const map = this._ukraineMap = this.scene.add.image((west.x + east.x) / 2, west.y, TEXTURE_KEYS.MAP);
        map.setScale((east.x - west.x) / map.width).setTint(0x8cbaad);
        this._drawCountryOutline(shape, map, project);
        this.add(map);
        for (const levels of campaignMissionGroups) {
            const { x, y } = campaignMissionPoint(map, levels);
            this.add(this.scene.add.image(x, y, TEXTURE_KEYS.FLAG)
                .setOrigin(1.5 / 50, 73.5 / 74).setDisplaySize(5, 8));
        }
        return shape;
    }

    _drawCountryOutline(shape, map, project) {
        const { south, north, points } = ukraineBorderOnMap;
        const matches = ([lon, lat], reference) => lon === reference[0] && lat === reference[1];
        // The shared land border follows the alpha edge of the campaign map artwork.
        const left = map.x - map.displayWidth / 2;
        const top = map.y - map.displayHeight / 2;
        const seam = points.map(([x, y]) => ({
            x: left + x / BORDER_ART_WIDTH * map.displayWidth,
            y: top + y / BORDER_ART_HEIGHT * map.displayHeight,
        }));
        for (const ring of outline) {
            const path = ring.map(project);
            const start = ring.findIndex(point => matches(point, south));
            const end = ring.findIndex((point, index) => matches(point, north) && !matches(ring[index + 1] ?? [], north));
            if (start >= 0 && end > start) {
                path.splice(start, end - start + 1, ...seam);
            }
            shape.fillPoints(path, true);
            shape.strokePoints(path, true);
        }
    }

    _drawEpisodeMarkers(shape) {
        const { x: left, width } = this._mapFrame;
        const cities = [[49.1,55.8],[50.1,53.2],[56,54.7],[56.2,58],[85,56.5],[73.4,55],[37.6,54.2],
            [28.3,57.8],[35.9,56.9],[104.3,52.3],[49.7,58.6],[20.45,54.71],[39.7,54.6],[39.9,57.6],[37.6,55.8]];
        // Offset controls so nearby stations remain individually selectable.
        this._episodes = cities.map((city, i) => {
            const point = this._projectOverview(city);
            const x = left + (Math.floor(i / 2) + 0.5) * width / 8;
            const y = i % 2 ? screenData.top + 115 : screenData.bottom - 46;
            shape.lineStyle(1, 0x9bb5a2, 0.55).lineBetween(point.x, point.y, x, y);
            this.add(this.scene.add.circle(point.x, point.y, 3, 0xe5ba70));
            const buttonWidth = Math.min(76, width / 8 - 8);
            const button = this._button({
                x, y, width: buttonWidth, height: EPISODE_BUTTON_HEIGHT, text: String(i + 1),
                fontSize: 28,
                onPress: () => this.onSelect(i + 1),
                round: true,
            });
            if (i + 1 === this.progress.mission) {
                this._nextAction = this.scene.add.circle(x, y, Math.min(buttonWidth, EPISODE_BUTTON_HEIGHT) * 0.37 + 3)
                    .setStrokeStyle(2, 0xffda81);
                this.add(this._nextAction);
            }
            return { point, button };
        });
        this._activeRing = this.scene.add.circle(0, 0, 8).setStrokeStyle(2, 0xffda81);
        this.add(this._activeRing);
        if (this._nextAction && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.scene.tweens.add({
                targets: this._nextAction, scale: 1.25, alpha: 0.25,
                yoyo: true, repeat: -1, duration: TIMING.CAMPAIGN_MAP.MARKER_PULSE_DURATION_MS, ease: 'Sine.InOut',
            });
        }
    }

    selectEpisode(openedEpisode) {
        const index = (openedEpisode ?? this.progress.selectedMission) - 1;
        const { point } = this._episodes[index];
        this._activeRing.setPosition(point.x, point.y);
        this._episodes.forEach(({ button }, i) => button.setSelected(i === index));
        this._nextAction?.setVisible(openedEpisode === null);
    }
}
