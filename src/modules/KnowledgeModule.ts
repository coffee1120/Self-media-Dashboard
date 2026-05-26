import {App, Notice, TFile} from 'obsidian';
import {BaseModule, ModuleInfo} from './BaseModule';
import {DEFAULT_DATA_DIRECTORIES} from '../constants';

interface KnowledgeEntry {
	name: string;
	modifiedDate: string;
	path: string;
}

export class KnowledgeModule extends BaseModule {
	private bodyEl: HTMLElement | null = null;
	private knowledgeDir = DEFAULT_DATA_DIRECTORIES.knowledge;

	constructor(app: App, info: ModuleInfo) {
		super(app, info);
	}

	render(containerEl: HTMLElement): void {
		this.bodyEl = containerEl;

		const files = this.scanDir();

		if (files.length === 0) {
			containerEl.createDiv({
				text: '知识库暂无文件',
				cls: 'smd-module-placeholder'
			});
			return;
		}

		const section = containerEl.createDiv({cls: 'smd-section'});
		section.createEl('h3', {text: '最近更新', cls: 'smd-section-title'});

		const list = section.createDiv({cls: 'smd-module-list'});
		for (const entry of files.slice(0, 8)) {
			const item = list.createDiv({cls: 'smd-list-item'});
			const link = item.createEl('a', {
				text: entry.name,
				cls: 'smd-list-link'
			});
			link.addEventListener('click', (e) => {
				e.preventDefault();
				this.app.workspace.openLinkText(entry.path, '');
			});
			item.createSpan({text: entry.modifiedDate, cls: 'smd-list-meta'});
		}

		const newBtn = containerEl.createEl('button', {
			text: '✏️ 从模板新建文章',
			cls: 'smd-knowledge-new-btn'
		});
		newBtn.addEventListener('click', () => this.handleNewFromTemplate());
	}

	private scanDir(): KnowledgeEntry[] {
		return this.app.vault.getMarkdownFiles()
			.filter(f => f.path.startsWith(this.knowledgeDir))
			.map(f => ({
				name: f.basename,
				modifiedDate: (new Date(f.stat.mtime).toISOString().split('T')[0] ?? ''),
				path: f.path,
			}))
			.sort((a, b) => b.modifiedDate.localeCompare(a.modifiedDate));
	}

	private async handleNewFromTemplate(): Promise<void> {
		const today = new Date().toISOString().split('T')[0] ?? '';

		// 优先使用 20-创作/草稿/_模板_草稿.md
		const draftTemplatePath = '20-创作/草稿/_模板_草稿.md';
		let templateFile = this.app.vault.getMarkdownFiles().find(f => f.path === draftTemplatePath);

		// 回退到 10-知识库/ 中的模板
		if (!templateFile) {
			const entries = this.scanDir();
			const found = entries.find(e =>
				e.name.includes('模板') || e.path.includes('写作模板')
			);
			if (found) {
				templateFile = this.app.vault.getMarkdownFiles().find(f => f.path === found.path);
			}
		}

		if (!templateFile) {
			new Notice('未找到模板文件（请先创建 20-创作/草稿/_模板_草稿.md）');
			return;
		}

		let content = await this.app.vault.read(templateFile);
		// 替换模板占位符
		content = content
			.replace(/{{YYYY-MM-DD}}/g, today)
			.replace(/{{文章标题}}/g, '新文章')
			.replace(/{{HH:mm}}/g, new Date().toTimeString().slice(0, 5))
			.replace(/{{字数}}/g, '0')
			.replace(/\{\{.*?\}\}/g, '');

		const newPath = `20-创作/草稿/${today}-新文章.md`;

		try {
			const draftDir = '20-创作/草稿/';
			if (!this.app.vault.getAbstractFileByPath(draftDir)) {
				await this.app.vault.createFolder(draftDir);
			}
			await this.app.vault.create(newPath, content);
			new Notice(`✅ 已创建: ${newPath}`);
			this.app.workspace.openLinkText(newPath, '');
		} catch (err) {
			new Notice(`❌ 创建失败: ${err}`);
		}
	}

	refresh(): void {
		if (this.bodyEl) {
			this.bodyEl.empty();
			this.render(this.bodyEl);
		}
	}
}
