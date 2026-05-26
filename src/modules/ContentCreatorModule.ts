import {App} from 'obsidian';
import {BaseModule, ModuleInfo} from './BaseModule';
import {DataManager} from '../data/DataManager';

export class ContentCreatorModule extends BaseModule {
	private dataManager: DataManager;

	constructor(app: App, info: ModuleInfo, dataManager: DataManager) {
		super(app, info);
		this.dataManager = dataManager;
	}

	render(containerEl: HTMLElement): void {
		const counts = this.dataManager.content.getCountByStatus();
		const articles = this.dataManager.content.getPublished();
		const topicCount = this.dataManager.knowledge.getActiveTopics().length;

		// 创作流水线
		const pipeline = containerEl.createDiv({cls: 'smd-pipeline'});
		this.createStage(pipeline, '📋 选题', String(topicCount));
		this.createStage(pipeline, '✏️ 草稿', String(counts.draft));
		this.createStage(pipeline, '✅ 已发布', String(counts.published));
		this.createStage(pipeline, '🗑 废弃', String(counts.abandoned));

		// 文章列表
		if (articles.length > 0) {
			const listEl = containerEl.createDiv({cls: 'smd-module-list'});
			const sorted = [...articles].sort((a, b) => {
				const da = a.publishedDate || a.createdDate;
				const db = b.publishedDate || b.createdDate;
				return db.localeCompare(da);
			});

			for (const article of sorted.slice(0, 5)) {
				const item = listEl.createDiv({cls: 'smd-list-item'});
				const link = item.createEl('a', {
					text: article.title,
					cls: 'smd-list-link',
				});
				link.addEventListener('click', (e) => {
					e.preventDefault();
					this.app.workspace.openLinkText(article.filePath, '');
				});

				const dateStr = article.publishedDate || article.createdDate;
				item.createSpan({text: dateStr, cls: 'smd-list-meta'});
				item.createSpan({text: `${article.readCount ?? '-'} 阅读`, cls: 'smd-list-stat'});
			}
		}
	}

	private createStage(parent: HTMLElement, label: string, count: string): void {
		const stage = parent.createDiv({cls: 'smd-pipeline-stage'});
		stage.createDiv({text: label, cls: 'smd-pipeline-label'});
		stage.createDiv({text: count, cls: 'smd-pipeline-count'});
	}

	refresh(): void {
		// 通过 DashboardView 的全局刷新机制处理
	}
}
