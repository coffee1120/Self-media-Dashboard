import {App, PluginSettingTab, Setting} from "obsidian";
import SelfMediaDashboardPlugin from "./main";
import {DEFAULT_DATA_DIRECTORIES} from "./constants";

export interface DataDirectories {
	knowledge: string;
	content: string;
	dashboard: string;
	asset: string;
	review: string;
}

export interface ModuleLayout {
	id: string;
	position: number;
	size: 'small' | 'medium' | 'large' | 'full';
	visible: boolean;
	config?: Record<string, unknown>;
}

export interface CustomModuleEntry {
	title: string;
	filePath: string;
}

export interface MyPluginSettings {
	mySetting: string;
	dataDirectories: DataDirectories;
	refreshInterval: number;
	moduleLayouts: ModuleLayout[];
	customModules: CustomModuleEntry[];
}

export const DEFAULT_MODULE_LAYOUTS: ModuleLayout[] = [
	{id: 'content-creator', position: 0, size: 'large', visible: true},
	{id: 'topic-board', position: 1, size: 'medium', visible: true},
	{id: 'dashboard', position: 2, size: 'medium', visible: true},
	{id: 'knowledge', position: 3, size: 'medium', visible: true},
	{id: 'review', position: 4, size: 'small', visible: true},
];

export const DEFAULT_SETTINGS: MyPluginSettings = {
	mySetting: 'default',
	dataDirectories: DEFAULT_DATA_DIRECTORIES,
	refreshInterval: 60,
	moduleLayouts: DEFAULT_MODULE_LAYOUTS,
	customModules: [],
}

export class SelfMediaSettingTab extends PluginSettingTab {
	plugin: SelfMediaDashboardPlugin;

	constructor(app: App, plugin: SelfMediaDashboardPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;
		containerEl.empty();

		containerEl.createEl('h2', {text: 'Self-media Dashboard 设置'});

		new Setting(containerEl)
			.setName('自动刷新间隔')
			.setDesc('Dashboard 数据自动刷新的间隔时间（秒）')
			.addText(text => text
				.setPlaceholder('60')
				.setValue(String(this.plugin.settings.refreshInterval))
				.onChange(async (value) => {
					const num = parseInt(value);
					if (!isNaN(num) && num > 0) {
						this.plugin.settings.refreshInterval = num;
						await this.plugin.saveSettings();
					}
				}));

		// 数据格式参考
		containerEl.createEl('h3', {text: '数据格式参考', cls: 'smd-settings-section-title'});
		const formatInfo = containerEl.createDiv({cls: 'smd-settings-hint'});
		formatInfo.innerHTML = `
<b>30-数据看板/昨日数据/</b> — 每日数据文件（frontmatter）<br>
<code>type: daily-stats</code><br>
<code>date: 2026-04-30</code><br>
<code>totalFans: 120</code><br>
<code>newFollowers: 3</code><br>
<code>readCount: 100</code><br>
<code>shareCount: 8</code><br>
<code>likeCount: 10</code>（可选）<br>
<code>commentCount: 2</code>（可选）<br><br>
<b>10-知识库/选题库.md</b> — 选题表格<br>
表头需要包含：<code>序号 | 选题 | 状态 | 推荐度</code><br>
状态支持 emoji（🟢🟡🔵✅❌）或中文（待写/写作中/已排期/已发布/已放弃）<br>
推荐度用 ★ 颗星表示<br><br>
<b>20-创作/已发布/</b> — 已发布文章（frontmatter）<br>
<code>title: 文章标题</code><br>
<code>publishDate: 2026-04-30</code><br>
<code>readCount: 200</code><br>
<code>wordCount: 3000</code>（可选）<br>
<code>tags: [公众号]</code>（可选，影响平台识别）<br><br>
<b>50-复盘/周复盘/</b> — 复盘模板<br>
文件名包含"模板"的 md 文件会被自动识别为复盘模板<br>
模板中使用 <code>{{date}}</code> 作为日期占位符
		`;

		// 自定义模块
		containerEl.createEl('h3', {text: '自定义模块', cls: 'smd-settings-section-title'});

		this.renderCustomModules();
		this.renderAddCustomModule();
	}

	private renderCustomModules(): void {
		const {containerEl} = this;
		const modules = this.plugin.settings.customModules;

		if (modules.length === 0) {
			containerEl.createDiv({
				text: '暂无自定义模块，添加一个来自定义 Dashboard 内容',
				cls: 'smd-settings-hint'
			});
			return;
		}

		for (let i = 0; i < modules.length; i++) {
			const mod = modules[i]!;
			new Setting(containerEl)
				.setName(mod.title)
				.setDesc(mod.filePath)
				.addButton(btn => btn
					.setButtonText('移除')
					.setWarning()
					.onClick(async () => {
						this.plugin.settings.customModules.splice(i, 1);
						await this.plugin.saveSettings();
						this.display();
					}));
		}
	}

	private renderAddCustomModule(): void {
		const {containerEl} = this;

		let title = '';
		let filePath = '';

		new Setting(containerEl)
			.setName('添加自定义模块')
			.setDesc('输入模块标题和 Markdown 文件路径')
			.addText(text => text
				.setPlaceholder('模块标题')
				.onChange(v => { title = v; }))
			.addText(text => text
				.setPlaceholder('文件路径，如 10-知识库/选题库.md')
				.onChange(v => { filePath = v; }))
			.addButton(btn => btn
				.setButtonText('添加')
				.onClick(async () => {
					if (!title || !filePath) return;
					this.plugin.settings.customModules.push({title, filePath});
					await this.plugin.saveSettings();
					this.display();
				}));
	}
}
