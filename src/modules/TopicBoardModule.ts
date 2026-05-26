import {App} from 'obsidian';
import {BaseModule, ModuleInfo} from './BaseModule';
import {DataManager} from '../data/DataManager';
import {Topic, TopicStatus} from '../types';

const COLUMNS: {id: TopicStatus; label: string}[] = [
	{id: 'pending', label: '待写'},
	{id: 'writing', label: '写作中'},
	{id: 'scheduled', label: '已排期'},
	{id: 'published', label: '已发布'},
];

export class TopicBoardModule extends BaseModule {
	private dataManager: DataManager;
	private bodyEl: HTMLElement | null = null;

	constructor(app: App, info: ModuleInfo, dataManager: DataManager) {
		super(app, info);
		this.dataManager = dataManager;
	}

	render(containerEl: HTMLElement): void {
		this.bodyEl = containerEl;
		const topicsByStatus = this.dataManager.knowledge.getTopicsByStatus();

		const board = containerEl.createDiv({cls: 'smd-topic-board'});

		for (const col of COLUMNS) {
			const column = board.createDiv({cls: 'smd-topic-column'});
			const header = column.createDiv({cls: 'smd-topic-column-header'});
			header.createSpan({text: col.label, cls: 'smd-topic-column-title'});
			const count = topicsByStatus[col.id]?.length ?? 0;
			header.createSpan({text: String(count), cls: 'smd-topic-column-count'});

			const list = column.createDiv({cls: 'smd-topic-column-list'});

			const topics = topicsByStatus[col.id] ?? [];
			for (const topic of topics) {
				const card = list.createDiv({cls: 'smd-topic-card'});
				this.renderTopicCard(card, topic);
			}

			if (topics.length === 0) {
				list.createDiv({
					text: '暂无',
					cls: 'smd-topic-empty'
				});
			}
		}
	}

	private renderTopicCard(card: HTMLElement, topic: Topic): void {
		// 高亮高优先级
		if (topic.priority >= 4) {
			card.addClass('smd-topic-card-high');
		}

		// 标题
		card.createDiv({text: topic.headline || topic.title, cls: 'smd-topic-card-title'});

		// 推荐度
		const meta = card.createDiv({cls: 'smd-topic-card-meta'});
		meta.createSpan({text: '★'.repeat(topic.priority), cls: 'smd-topic-card-stars'});

		// 关联文章
		const articles = this.dataManager.content.getPublished();
		const related = articles.find(a =>
			a.title.includes(topic.title) || topic.title.includes(a.title)
		);
		if (related) {
			const link = meta.createEl('a', {
				text: `📄 ${related.readCount ?? '-'}阅读`,
				cls: 'smd-topic-card-link',
			});
			link.addEventListener('click', (e) => {
				e.preventDefault();
				this.app.workspace.openLinkText(related.filePath, '');
			});
		}
	}

	refresh(): void {
		if (this.bodyEl) {
			this.bodyEl.empty();
			this.render(this.bodyEl);
		}
	}
}
