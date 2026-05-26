import {App, Notice} from 'obsidian';
import {BaseModule, ModuleInfo} from './BaseModule';
import {DataManager} from '../data/DataManager';

export class ReviewModule extends BaseModule {
	private dataManager: DataManager;
	private bodyEl: HTMLElement | null = null;

	constructor(app: App, info: ModuleInfo, dataManager: DataManager) {
		super(app, info);
		this.dataManager = dataManager;
	}

	render(containerEl: HTMLElement): void {
		this.bodyEl = containerEl;

		// 本周数据概览
		this.renderWeeklySummary(containerEl);

		// 复盘历史
		this.renderReviewHistory(containerEl);

		// 生成复盘按钮
		const btn = containerEl.createEl('button', {
			text: '📝 生成本周复盘',
			cls: 'smd-review-generate-btn'
		});
		btn.addEventListener('click', () => this.handleGenerateReview());
	}

	private renderWeeklySummary(containerEl: HTMLElement): void {
		const weekStr = this.dataManager.getWeekFromLatestData();
		if (!weekStr) {
			containerEl.createDiv({text: '暂无数据', cls: 'smd-module-placeholder'});
			return;
		}
		const summary = this.dataManager.getWeeklySummary(weekStr);

		const section = containerEl.createDiv({cls: 'smd-section'});
		section.createEl('h3', {text: `数据概览 (${summary.startDate} ~ ${summary.endDate})`, cls: 'smd-section-title'});

		const grid = section.createDiv({cls: 'smd-review-grid'});
		this.createReviewStat(grid, '发布篇数', String(summary.articlesPublished));
		this.createReviewStat(grid, '总阅读', String(summary.totalReadCount));
		this.createReviewStat(grid, '总分享', String(summary.totalShareCount));
		this.createReviewStat(grid, '新增关注', String(summary.totalNewFollowers));
	}

	private createReviewStat(parent: HTMLElement, label: string, value: string): void {
		const card = parent.createDiv({cls: 'smd-mini-stat'});
		card.createDiv({text: value, cls: 'smd-mini-stat-value'});
		card.createDiv({text: label, cls: 'smd-mini-stat-label'});
	}

	private renderReviewHistory(containerEl: HTMLElement): void {
		const reviews = this.dataManager.review.getWeeklies();
		if (reviews.length === 0) return;

		const section = containerEl.createDiv({cls: 'smd-section'});
		section.createEl('h3', {text: '复盘历史', cls: 'smd-section-title'});

		const list = section.createDiv({cls: 'smd-module-list'});
		for (const review of reviews.slice(0, 5)) {
			const item = list.createDiv({cls: 'smd-list-item'});
			const link = item.createEl('a', {
				text: review.name,
				cls: 'smd-list-link',
			});
			link.addEventListener('click', (e) => {
				e.preventDefault();
				this.app.workspace.openLinkText(review.path, '');
			});
			item.createSpan({text: review.createdDate, cls: 'smd-list-meta'});
		}
	}

	private async handleGenerateReview(): Promise<void> {
		const weekStr = this.dataManager.getWeekFromLatestData();
		if (!weekStr) {
			new Notice('❌ 没有数据可生成复盘');
			return;
		}
		const summary = this.dataManager.getWeeklySummary(weekStr);
		const articles = this.dataManager.content.getPublished();

		const result = await this.dataManager.review.generateWeeklyReview(
			summary,
			articles.map(a => ({title: a.title, readCount: a.readCount, shareCount: a.shareCount}))
		);

		if (result) {
			new Notice(`✅ 复盘已生成: ${result}`);
		} else {
			new Notice('❌ 生成失败，请检查是否有复盘模板');
		}
	}

	refresh(): void {
		if (this.bodyEl) {
			this.bodyEl.empty();
			this.render(this.bodyEl);
		}
	}
}
