import {App, MarkdownRenderer, Component} from 'obsidian';
import {BaseModule, ModuleInfo} from './BaseModule';

export interface CustomModuleConfig {
	title: string;
	filePath: string;
}

export class CustomModule extends BaseModule {
	private config: CustomModuleConfig;
	private bodyEl: HTMLElement | null = null;
	private component: Component;

	constructor(app: App, info: ModuleInfo, config: CustomModuleConfig) {
		super(app, info);
		this.config = config;
		this.component = new Component();
	}

	async render(containerEl: HTMLElement): Promise<void> {
		this.bodyEl = containerEl;

		const file = this.app.vault.getMarkdownFiles().find(f => f.path === this.config.filePath);
		if (!file) {
			containerEl.createDiv({
				text: `文件不存在: ${this.config.filePath}`,
				cls: 'smd-dashboard-error'
			});
			return;
		}

		try {
			const content = await this.app.vault.read(file);
			await MarkdownRenderer.render(this.app, content, containerEl, file.path, this.component);
		} catch (err) {
			containerEl.createDiv({
				text: `读取失败: ${err}`,
				cls: 'smd-dashboard-error'
			});
		}
	}

	refresh(): void {
		if (this.bodyEl) {
			this.bodyEl.empty();
			this.render(this.bodyEl);
		}
	}

	destroy(): void {
		this.component.unload();
	}
}
