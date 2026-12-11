import { BRANCH, CAMPAIGN_SKILL_BRANCHES, CAMPAIGN_SKILL_MISSIONS, DLC_SKILL_TIER } from '../../campaignSkills';
import { FRAME_KEYS, TEXTURE_KEYS } from '../../identifiers';
import { screenData } from '../../Utils';
import { drawLightningIcon } from '../../skillEffects';
import { renderCampaignSkillPreview } from './CampaignSkillPreview';
import { TREE_GOLD, TREE_MUTED, TREE_TEXT } from './workshopStyle';

export class CampaignSkillTree {
    constructor(scene, words, onChange) {
        this.scene = scene;
        this.model = scene.model;
        this.words = words;
        this.onChange = onChange;
        this.selection = { branch: this.model.campaignSkillBranch || BRANCH.FIRE, index: 0 };
        this.confirming = false;
        this._prepareSkillIcons();
    }

    _treePanel(x, y, width, height, color) {
        const u = this.unit;
        return this.scene.add.graphics().fillStyle(0x080f11, 0.64)
            .fillRoundedRect(x, y + 3 * u, width, height, 14 * u)
            .fillStyle(0x102529, 0.92).fillRoundedRect(x, y, width, height, 14 * u)
            .lineStyle(u, color, 0.52).strokeRoundedRect(x, y, width, height, 14 * u)
            .lineStyle(u, color, 0.22).lineBetween(x + 12 * u, y + 4 * u, x + width - 12 * u, y + 4 * u);
    }

    _prepareSkillIcons() {
        const texture = this.scene.textures.get(TEXTURE_KEYS.SKILL_ICONS);
        const source = texture.getSourceImage();
        const cellWidth = Math.floor(source.width / 3);
        const cellHeight = Math.floor(source.height / 2);
        Object.values(CAMPAIGN_SKILL_BRANCHES).forEach(({ skills }, row) => {
            skills.slice(0, CAMPAIGN_SKILL_MISSIONS.length).forEach((skill, col) => {
                if (!texture.has(skill)) {
                    texture.add(skill, 0, col * cellWidth, row * cellHeight, cellWidth, cellHeight);
                }
            });
        });
    }

    render(top, unit, style) {
        this.unit = unit;
        this.style = style;
        const u = this.unit;
        const texts = this.words;
        const left = screenData.left + 16 * u;
        const right = screenData.right - 16 * u;
        const treeWidth = (right - left) * 0.62;
        const detailLeft = left + treeWidth + 12 * u;
        const detailWidth = right - detailLeft;
        const height = screenData.bottom - top - 12 * u;
        const columns = this.model.campaignSkillTier >= DLC_SKILL_TIER ? DLC_SKILL_TIER : CAMPAIGN_SKILL_MISSIONS.length;
        const rootX = left + 25 * u;
        const nodeLeft = left + Math.min(116 * u, treeWidth * 0.285);
        const step = (left + treeWidth - 10 * u - nodeLeft) / columns;
        const head = 55 * u;
        const tracks = height - head;
        const rootY = top + head + tracks / 2;
        this._treePanel(left, top, treeWidth, height, TREE_GOLD);
        const links = this.scene.add.graphics();
        this.scene.add.circle(rootX, rootY, 19 * u, 0x102426).setStrokeStyle(1.5 * u, TREE_GOLD);
        this.scene.add.sprite(rootX, rootY, TEXTURE_KEYS.DRAGON, FRAME_KEYS.DRAGON1).setDisplaySize(31 * u, 25 * u);
        this.style.label((nodeLeft + left + treeWidth) / 2, top + 13 * u,
            columns === DLC_SKILL_TIER ? texts.UNLOCKS : texts.FIRST_WINS, treeWidth, TREE_MUTED, 13);
        this._renderSkillMilestones({ nodeLeft, step, top, columns });
        const layout = { rootX, rootY, top, left, head, tracks, nodeLeft, step, links, columns };
        Object.entries(CAMPAIGN_SKILL_BRANCHES).forEach(([branch, data], row) => {
            this._renderSkillBranch(branch, data, row, layout);
        });
        this._renderSkillDetails(detailLeft, top, detailWidth, height);
    }

    _renderSkillMilestones({ nodeLeft, step, top, columns }) {
        const u = this.unit;
        const texts = this.words;
        for (let index = 0; index < columns; index++) {
            const x = nodeLeft + step * (index + 0.5);
            const badge = Math.min(step - 9 * u, 99 * u);
            const active = Boolean(this.model.campaignSkillBranch) && index < this.model.campaignSkillTier;
            this.scene.add.graphics().fillStyle(active ? 0x315340 : 0x1b3435, 0.95)
                .lineStyle(u, active ? 0x91dbad : TREE_GOLD, active ? 1 : 0.38)
                .fillRoundedRect(x - badge / 2, top + 24 * u, badge, 25 * u, 9 * u)
                .strokeRoundedRect(x - badge / 2, top + 24 * u, badge, 25 * u, 9 * u);
            const title = index === DLC_SKILL_TIER - 1 ? texts.DLC_TIER
                : texts.LEVEL.replace('{level}', CAMPAIGN_SKILL_MISSIONS[index]);
            const label = this.style.label(x, top + 36 * u, title, badge, active ? '#c0f3cc' : TREE_TEXT, 16);
            label.setWordWrapWidth(0).setScale(Math.min(1, (badge - 8 * u) / label.width));
        }
    }

    _renderSkillBranch(branch, data, row, layout) {
        const u = this.unit;
        const texts = this.words;
        const { rootX, rootY, top, left, head, tracks, nodeLeft, step, links, columns } = layout;
        const chosen = this.model.campaignSkillBranch;
        const pillWidth = nodeLeft - left - 29 * u;
        const pillX = nodeLeft - pillWidth / 2 - 7 * u;
        const y = top + head + tracks * (row === 0 ? 0.25 : 0.75);
        const color = '#' + data.color.toString(16).padStart(6, '0');
        const dimmed = Boolean(chosen && chosen !== branch);
        const lastNode = nodeLeft + step * (columns - 0.5);
        links.lineStyle(6 * u, data.color, 0.11).beginPath().moveTo(rootX, rootY)
            .lineTo(rootX + 20 * u, y).lineTo(lastNode, y).strokePath();
        links.lineStyle(2 * u, data.color, dimmed ? 0.36 : 0.87).beginPath().moveTo(rootX, rootY)
            .lineTo(rootX + 20 * u, y).lineTo(lastNode, y).strokePath();
        this.scene.add.graphics().fillStyle(0x173134).lineStyle(u, data.color, 0.76)
            .fillRoundedRect(pillX - pillWidth / 2, y - 13 * u, pillWidth, 26 * u, 8 * u)
            .strokeRoundedRect(pillX - pillWidth / 2, y - 13 * u, pillWidth, 26 * u, 8 * u);
        this.style.label(pillX, y, texts[data.title], pillWidth, color, 14).setStyle(this.style.title(15, color));
        const cardHeight = Math.min(119 * u, tracks * 0.43);
        const cards = { y, nodeLeft, step, cardHeight, branch, dimmed, color: data.color };
        data.skills.slice(0, columns).forEach((skill, index) => this._renderSkillCard(skill, index, cards));
    }

    _renderSkillCard(skill, index, { y, nodeLeft, step, cardHeight, branch, dimmed, color }) {
        const u = this.unit;
        const texts = this.words;
        const tier = this.model.campaignSkillTier;
        const chosen = this.model.campaignSkillBranch;
        const x = nodeLeft + step * (index + 0.5);
        const focused = this.selection.branch === branch && this.selection.index === index;
        const active = branch === chosen && index < tier;
        const compactLabel = skill === 'BEAM' || step < 116 * u;
        const title = (compactLabel && texts[skill + '_SHORT']) || texts[skill];
        const button = this.style.button({
            x, y, width: step - 6 * u, height: cardHeight, text: title, fontSize: step < 115 * u ? 14 : 16,
            color, selected: focused,
            onPress: () => {
                this.selection = { branch, index };
                this.confirming = false;
                this.scene.sounds.click.play({ volume: 0.3 });
                this.onChange();
            },
        });
        button.label.setColor(dimmed && !focused ? TREE_MUTED : TREE_TEXT);
        if (compactLabel) {
            button.label.setWordWrapWidth(0).setText(title.replace(' ', '\n'));
            button.label.setScale(Math.min(1, (step - 14 * u) / button.label.width, cardHeight * 0.39 / button.label.height));
        }
        button.label.setY(cardHeight * 0.23);
        this._addSkillIcon(button.root, skill, -cardHeight * 0.2, Math.min(step * 0.68, cardHeight * 0.62), dimmed && !focused);
        if (active) {
            const badgeX = step / 2 - 17 * u;
            const badgeY = -cardHeight / 2 + 15 * u;
            button.root.add(this.scene.add.circle(badgeX, badgeY, 11 * u, 0x124139).setStrokeStyle(u, 0x91dbad));
            button.root.add(this.style.label(badgeX, badgeY, '✓', 21 * u, '#c0f3cc', 17));
        } else if (index >= tier || dimmed) {
            this._addSkillLock(button.root, step / 2 - 17 * u, -cardHeight / 2 + 15 * u, color);
        }
    }

    _addSkillIcon(root, skill, y, size, dimmed) {
        if (skill === 'CHAIN_LIGHTNING' || skill === 'STORM_PULSE') {
            const icon = this.scene.add.graphics().setPosition(0, y).setAlpha(dimmed ? 0.58 : 1);
            drawLightningIcon(icon, size, skill === 'STORM_PULSE');
            root.add(icon);
            return;
        }
        const icon = this.scene.add.image(0, y, TEXTURE_KEYS.SKILL_ICONS, skill);
        icon.setScale(size / Math.max(icon.width, icon.height)).setAlpha(dimmed ? 0.58 : 1);
        root.add(icon);
    }

    _addSkillLock(root, x, y, color) {
        const u = this.unit;
        root.add(this.scene.add.graphics().fillStyle(0x0a2226).fillCircle(x, y, 11 * u)
            .lineStyle(u, color, 0.75).beginPath().arc(x, y - u, 3.5 * u, Math.PI, Math.PI * 2).strokePath()
            .fillStyle(color, 0.8).fillRoundedRect(x - 5 * u, y - u, 10 * u, 7 * u, u));
    }

    _renderSkillDetails(x, y, width, height) {
        const u = this.unit;
        const texts = this.words;
        const { branch, index } = this.selection;
        const branchInfo = CAMPAIGN_SKILL_BRANCHES[branch];
        const skill = branchInfo.skills[index];
        const xCenter = x + width / 2;
        const labelWidth = width - 22 * u;
        this._treePanel(x, y, width, height, branchInfo.color);
        const title = this.scene.add.text(x + 11 * u, y + 11 * u,
            this.confirming ? texts.CHOOSE_HEADER.replace('{branch}', texts[branchInfo.title]) : texts[skill],
            { ...this.style.title(width / u < 200 ? 19 : 23), wordWrap: { width: labelWidth } });
        const description = this.scene.add.text(x + 11 * u, 0,
            this.confirming ? texts.CHOICE_PERMANENT : texts[skill + '_DETAIL'],
            { ...this.style.text(width / u < 200 ? 13 : 15, TREE_TEXT), wordWrap: { width: labelWidth } });
        const canChoose = this.model.canChooseCampaignSkillBranch;
        const previewTop = y + Math.min(72 * u, height * 0.2);
        const previewHeight = Math.min(168 * u, height * (canChoose ? 0.34 : 0.45));
        title.setScale(Math.min(1, (previewTop - title.y - 5 * u) / title.height));
        if (!this.confirming) {
            renderCampaignSkillPreview(this.scene, {
                x: x + 11 * u, y: previewTop, width: labelWidth, height: previewHeight,
                skill, color: branchInfo.color, label: texts.PREVIEW, xpLabel: texts.XP_SHORT, unit: u,
            });
        }
        const descriptionTop = this.confirming ? previewTop : previewTop + previewHeight + 8 * u;
        const descriptionBottom = y + height - (canChoose ? 61 : 11) * u;
        const status = this._getSkillStatus(branch, index);
        const state = this.scene.add.text(xCenter, descriptionBottom, status, {
            ...this.style.text(13, TREE_MUTED), align: 'center', wordWrap: { width: labelWidth },
        }).setOrigin(0.5, 1).setVisible(Boolean(status));
        const available = descriptionBottom - descriptionTop - (status ? state.height + 5 * u : 0);
        description.setY(descriptionTop).setScale(Math.max(0.1, Math.min(1, available / description.height)));
        this._renderBranchActions({ x: xCenter, y: y + height - 33 * u, labelWidth, compact: width < 195 * u });
    }

    _getSkillStatus(branch, index) {
        if (this.confirming) {
            return '';
        }
        const texts = this.words;
        const chosen = this.model.campaignSkillBranch;
        const tier = this.model.campaignSkillTier;
        if (chosen === branch && index < tier) {
            return texts.ACTIVE;
        }
        if (chosen && chosen !== branch) {
            return texts.OTHER_BRANCH;
        }
        if (index >= tier) {
            return texts.AFTER_LEVEL.replace('{level}', CAMPAIGN_SKILL_MISSIONS[index]);
        }
        return '';
    }

    _renderBranchActions({ x: xCenter, y: bottom, labelWidth, compact }) {
        const u = this.unit;
        const texts = this.words;
        const { branch } = this.selection;
        const branchInfo = CAMPAIGN_SKILL_BRANCHES[branch];
        if (!this.confirming) {
            if (!this.model.canChooseCampaignSkillBranch) {
                return;
            }
            this.style.button({
                x: xCenter, y: bottom, width: labelWidth, height: 51 * u,
                text: texts.CHOOSE_BRANCH.replace('{branch}', texts[branchInfo.title]),
                color: branchInfo.color, featured: true, pulse: true,
                onPress: () => {
                    this.confirming = true;
                    this.onChange();
                },
            });
            return;
        }
        const chooser = (offset, label, featured, onPress) => this.style.button({
            x: xCenter + offset * labelWidth / 4, y: bottom, width: labelWidth / 2 - 4 * u,
            height: 51 * u, text: label, color: branchInfo.color, featured, fontSize: compact ? 13 : 16, onPress,
        });
        chooser(-1, texts.CANCEL, false, () => {
            this.confirming = false;
            this.onChange();
        });
        chooser(1, texts.CONFIRM, true, () => {
            if (!this.model.chooseCampaignSkillBranch(branch)) {
                return;
            }
            this.scene.sounds.upgrade.play({ volume: 0.2 });
            this.confirming = false;
            this.selection.index = this.model.campaignSkillTier - 1;
            this.onChange();
        });
    }
}
