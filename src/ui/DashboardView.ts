import {ItemView, WorkspaceLeaf} from 'obsidian';
import {VIEW_TYPE_DASHBOARD, PLUGIN_NAME} from '../constants';
import {DraggableLayout} from './DraggableLayout';
import {ContentCreatorModule} from '../modules/ContentCreatorModule';
import {DashboardModule} from '../modules/DashboardModule';
import {TopicBoardModule} from '../modules/TopicBoardModule';
import {ReviewModule} from '../modules/ReviewModule';
import {KnowledgeModule} from '../modules/KnowledgeModule';
import {CustomModule} from '../modules/CustomModule';
import {BaseModule} from '../modules/BaseModule';
import {ModuleConfig} from '../types';
import {ModuleLayout} from '../settings';
import type SelfMediaDashboardPlugin from '../main';

export class DashboardView extends ItemView {
	private plugin: SelfMediaDashboardPlugin | null = null;
	private layout: DraggableLayout | null = null;
	private modules: BaseModule[] = [];

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	setPlugin(plugin: SelfMediaDashboardPlugin): void {
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_DASHBOARD;
	}

	getDisplayText(): string {
		return PLUGIN_NAME;
	}

	getIcon(): string {
		return 'layout-dashboard';
	}

	async onOpen(): Promise<void> {
		const container = this.containerEl.children[1] as HTMLElement;
		container.empty();
		container.addClass('smd-dashboard-container');

		const wrapper = container.createDiv({cls: 'smd-dashboard-wrapper'});

		// 标题栏
		const header = wrapper.createDiv({cls: 'smd-dashboard-header'});
		header.createEl('h2', {text: PLUGIN_NAME, cls: 'smd-dashboard-title'});

		if (!this.plugin) {
			this.renderError(wrapper, '插件未初始化');
			return;
		}

		// 加载数据
		try {
			await this.plugin.dataManager.refresh();
		} catch (err) {
			this.renderError(wrapper, `数据加载失败: ${err}`);
			return;
		}

		// 创建模块
		this.modules = await this.createModules();

		// 创建拖拽布局
		const layoutContainer = wrapper.createDiv({cls: 'smd-layout-container'});
		this.layout = new DraggableLayout(layoutContainer, {
			columns: 2,
			gap: 16,
			onLayoutChange: (configs) => {
				this.saveLayout(configs);
			}
		});

		await this.layout.setModules(this.modules, this.getCurrentConfigs());
	}

	private async createModules(): Promise<BaseModule[]> {
		if (!this.plugin) return [];

		const dm = this.plugin.dataManager;

		return [
			new ContentCreatorModule(this.app, {
				id: 'content-creator',
				title: '内容创作',
				icon: 'pencil',
				size: 'large'
			}, dm),
			new TopicBoardModule(this.app, {
				id: 'topic-board',
				title: '选题看板',
				icon: 'list',
				size: 'medium'
			}, dm),
			new DashboardModule(this.app, {
				id: 'dashboard',
				title: '数据看板',
				icon: 'bar-chart',
				size: 'medium'
			}, dm),
			new KnowledgeModule(this.app, {
				id: 'knowledge',
				title: '知识库',
				icon: 'book',
				size: 'medium'
			}),
			new ReviewModule(this.app, {
				id: 'review',
				title: '复盘',
				icon: 'target',
				size: 'small'
			}, dm),
			// 自定义模块
			...(await this.createCustomModules()),
		];
	}

	private async createCustomModules(): Promise<BaseModule[]> {
		if (!this.plugin) return [];
		const modules: BaseModule[] = [];
		for (let i = 0; i < this.plugin.settings.customModules.length; i++) {
			const cfg = this.plugin.settings.customModules[i]!;
			const id = `custom-${i}`;
			const existing = this.plugin.settings.moduleLayouts.find(l => l.id === id);
			if (!existing) {
				const nextPos = this.plugin.settings.moduleLayouts.length;
				const layout: ModuleLayout = {
					id,
					position: nextPos,
					size: 'medium',
					visible: true,
					config: {title: cfg.title, filePath: cfg.filePath},
				};
				(this.plugin.settings.moduleLayouts as ModuleLayout[]).push(layout);
				await this.plugin.saveSettings();
			}
			modules.push(new CustomModule(this.app, {
				id,
				title: cfg.title,
				icon: 'file-text',
				size: 'medium',
			}, cfg));
		}
		return modules;
	}

	private getCurrentConfigs(): ModuleConfig[] {
		if (!this.plugin) return [];
		return this.plugin.settings.moduleLayouts as ModuleConfig[];
	}

	private async saveLayout(configs: ModuleConfig[]): Promise<void> {
		if (!this.plugin) return;
		this.plugin.settings.moduleLayouts = configs;
		await this.plugin.saveSettings();
	}

	async refreshModules(): Promise<void> {
		if (!this.plugin) return;
		// 数据已在 main.ts:refreshDashboard() 中刷新
		await this.layout?.setModules(this.modules, this.getCurrentConfigs());
	}

	private renderError(wrapper: HTMLElement, msg: string): void {
		const err = wrapper.createDiv({cls: 'smd-dashboard-error'});
		err.setText(msg);
	}

	async onClose(): Promise<void> {
		this.layout?.destroy();
		this.modules.forEach(m => m.destroy());
		this.modules = [];
	}
}
