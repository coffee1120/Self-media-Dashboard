import {App} from 'obsidian';
import {BaseModule, ModuleInfo} from './BaseModule';
import {DataManager} from '../data/DataManager';
import {DailyStats, Article} from '../types';

const TREND_WIDTH = 280;
const TREND_HEIGHT = 120;
const TREND_PADDING = {top: 8, right: 8, bottom: 24, left: 32};

export class DashboardModule extends BaseModule {
	private dataManager: DataManager;
	private bodyEl: HTMLElement | null = null;

	constructor(app: App, info: ModuleInfo, dataManager: DataManager) {
		super(app, info);
		this.dataManager = dataManager;
	}

	render(containerEl: HTMLElement): void {
		this.bodyEl = containerEl;

		// 指标卡片
		const latest = this.dataManager.dashboard.getLatest();
		if (latest) {
			const statsRow = containerEl.createDiv({cls: 'smd-module-stats'});
			// 在第一个指标卡上显示数据日期
			const firstCard = this.createStat(statsRow, '数据日期', latest.date);
			firstCard.style.opacity = '0.7';
			firstCard.style.fontSize = '0.85em';
			this.createStat(statsRow, '总粉丝', String(latest.totalFans));
			this.createStat(statsRow, '昨日阅读', String(latest.readCount));
			this.createStat(statsRow, '昨日分享', String(latest.shareCount));
			this.createStat(statsRow, '新增关注', String(latest.newFollowers));
		} else {
			containerEl.createDiv({text: '暂无数据，请先在 30-数据看板/昨日数据/ 中创建数据文件', cls: 'smd-module-placeholder'});
		}

		// 最近数据趋势图
		const recent = this.dataManager.dashboard.getRecentDays(7);
		if (recent.length >= 2) {
			const trendSection = containerEl.createDiv({cls: 'smd-section'});
			const firstDate = recent[recent.length - 1]?.date ?? '';
			const lastDate = recent[0]?.date ?? '';
			trendSection.createEl('h3', {text: `阅读趋势 (${firstDate} ~ ${lastDate})`, cls: 'smd-section-title'});

			const svg = this.renderTrendChart(recent, 'readCount');
			trendSection.appendChild(svg);
		}

		// 文章排行
		this.renderRankings(containerEl);

		// 目标达成
		this.renderGoals(containerEl);
	}

	private renderTrendChart(data: DailyStats[], field: 'readCount' | 'shareCount'): SVGElement {
		const values = data.map(d => d[field]).filter((v): v is number => v !== undefined).reverse();
		if (values.length < 2) {
			const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
			svg.setAttribute('width', String(TREND_WIDTH));
			svg.setAttribute('height', String(TREND_HEIGHT));
			return svg;
		}

		const labels = data.map(d => d.date.slice(5)).reverse();
		const max = Math.max(...values);
		const min = Math.min(...values);
		const range = max - min || 1;

		const w = TREND_WIDTH - TREND_PADDING.left - TREND_PADDING.right;
		const h = TREND_HEIGHT - TREND_PADDING.top - TREND_PADDING.bottom;

		const points = values.map((v, i) => {
			const x = TREND_PADDING.left + (i / (values.length - 1)) * w;
			const y = TREND_PADDING.top + h - ((v - min) / range) * h;
			return {x, y, value: v, label: labels[i] ?? ''};
		});

		const svgNS = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(svgNS, 'svg');
		svg.setAttribute('width', String(TREND_WIDTH));
		svg.setAttribute('height', String(TREND_HEIGHT));
		svg.addClass('smd-trend-chart');

		// Y 轴刻度线（3条）
		for (let i = 0; i <= 2; i++) {
			const y = TREND_PADDING.top + h - (i / 2) * h;
			const val = Math.round(min + (i / 2) * range);

			const line = document.createElementNS(svgNS, 'line');
			line.setAttribute('x1', String(TREND_PADDING.left));
			line.setAttribute('y1', String(y));
			line.setAttribute('x2', String(TREND_WIDTH - TREND_PADDING.right));
			line.setAttribute('y2', String(y));
			line.setAttribute('stroke', 'var(--background-modifier-border)');
			line.setAttribute('stroke-width', '1');

			const text = document.createElementNS(svgNS, 'text');
			text.setAttribute('x', String(TREND_PADDING.left - 4));
			text.setAttribute('y', String(y + 4));
			text.setAttribute('text-anchor', 'end');
			text.setAttribute('fill', 'var(--text-muted)');
			text.setAttribute('font-size', '10');
			text.textContent = String(val);

			svg.appendChild(line);
			svg.appendChild(text);
		}

		// 折线
		const polyline = document.createElementNS(svgNS, 'polyline');
		polyline.setAttribute('points', points.map(p => `${p.x},${p.y}`).join(' '));
		polyline.setAttribute('fill', 'none');
		polyline.setAttribute('stroke', 'var(--interactive-accent)');
		polyline.setAttribute('stroke-width', '2');
		polyline.setAttribute('stroke-linejoin', 'round');
		svg.appendChild(polyline);

		// 数据点 + 标签
		for (const p of points) {
			const circle = document.createElementNS(svgNS, 'circle');
			circle.setAttribute('cx', String(p.x));
			circle.setAttribute('cy', String(p.y));
			circle.setAttribute('r', '3');
			circle.setAttribute('fill', 'var(--interactive-accent)');
			svg.appendChild(circle);

			const label = document.createElementNS(svgNS, 'text');
			label.setAttribute('x', String(p.x));
			label.setAttribute('y', String(TREND_HEIGHT - 4));
			label.setAttribute('text-anchor', 'middle');
			label.setAttribute('fill', 'var(--text-muted)');
			label.setAttribute('font-size', '9');
			label.textContent = p.label;
			svg.appendChild(label);
		}

		return svg;
	}

	private renderRankings(containerEl: HTMLElement): void {
		const published = this.dataManager.content.getPublished();
		if (published.length === 0) return;

		const section = containerEl.createDiv({cls: 'smd-section'});
		section.createEl('h3', {text: '文章排行', cls: 'smd-section-title'});

		// 按阅读量排序
		const byRead = [...published].sort((a, b) => (b.readCount ?? 0) - (a.readCount ?? 0));
		const top5 = byRead.slice(0, 5);

		const list = section.createEl('ol', {cls: 'smd-ranking-list'});
		for (const article of top5) {
			const item = list.createEl('li', {cls: 'smd-ranking-item'});
			const link = item.createEl('a', {
				text: article.title,
				cls: 'smd-ranking-link',
			});
			link.addEventListener('click', (e) => {
				e.preventDefault();
				this.app.workspace.openLinkText(article.filePath, '');
			});
			item.createSpan({text: ` ${article.readCount ?? '-'} 阅读`, cls: 'smd-ranking-stat'});
		}
	}

	private renderGoals(containerEl: HTMLElement): void {
		const latest = this.dataManager.dashboard.getLatest();
		if (!latest) return;

		const section = containerEl.createDiv({cls: 'smd-section'});
		section.createEl('h3', {text: '目标达成', cls: 'smd-section-title'});

		const goals: {label: string; current: number; target: number}[] = [
			{label: '日均阅读', current: latest.readCount, target: 100},
			{label: '新增关注', current: latest.newFollowers, target: 1},
			{label: '分享次数', current: latest.shareCount, target: 5},
		];

		for (const goal of goals) {
			const row = section.createDiv({cls: 'smd-goal-row'});
			row.createSpan({text: goal.label, cls: 'smd-goal-label'});

			const barWrap = row.createDiv({cls: 'smd-goal-bar-wrap'});
			const pct = Math.min(goal.current / goal.target * 100, 100);
			const bar = barWrap.createDiv({cls: 'smd-goal-bar'});
			bar.style.width = `${pct}%`;

			const status = pct >= 100 ? '✅' : ` ${Math.round(pct)}%`;
			row.createSpan({text: `${goal.current}/${goal.target} ${status}`, cls: 'smd-goal-value'});
		}
	}

	private createStat(parent: HTMLElement, label: string, value: string): HTMLElement {
		const card = parent.createDiv({cls: 'smd-mini-stat'});
		card.createDiv({text: value, cls: 'smd-mini-stat-value'});
		card.createDiv({text: label, cls: 'smd-mini-stat-label'});
		return card;
	}

	refresh(): void {
		if (this.bodyEl) {
			this.bodyEl.empty();
			this.render(this.bodyEl);
		}
	}
}
