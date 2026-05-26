import {App, Plugin, TAbstractFile, TFile} from 'obsidian';
import {DashboardView} from './ui/DashboardView';
import {DataManager} from './data/DataManager';
import {VIEW_TYPE_DASHBOARD, PLUGIN_NAME, DEFAULT_DATA_DIRECTORIES} from './constants';
import {MyPluginSettings, DEFAULT_SETTINGS, SelfMediaSettingTab} from './settings';

export default class SelfMediaDashboardPlugin extends Plugin {
	settings: MyPluginSettings;
	dataManager: DataManager;
	private refreshTimer: number | null = null;
	private watchedDirs: string[] = [];

	async onload() {
		await this.loadSettings();

		this.watchedDirs = Object.values(DEFAULT_DATA_DIRECTORIES);
		this.dataManager = new DataManager(this.app.vault, this.app.metadataCache);

		// 注册 Dashboard View
		this.registerView(
			VIEW_TYPE_DASHBOARD,
			(leaf) => {
				const view = new DashboardView(leaf);
				view.setPlugin(this);
				return view;
			}
		);

		// 添加 Ribbon 图标
		this.addRibbonIcon('layout-dashboard', PLUGIN_NAME, () => {
			this.activateDashboardView();
		});

		// 打开 Dashboard 命令
		this.addCommand({
			id: 'open-dashboard',
			name: 'Open Dashboard',
			callback: () => {
				this.activateDashboardView();
			}
		});

		// 打开 Dashboard 快捷键
		this.addCommand({
			id: 'open-dashboard-hotkey',
			name: 'Open Dashboard (Ctrl+Shift+D)',
			hotkeys: [{modifiers: ['Mod', 'Shift'], key: 'D'}],
			callback: () => {
				this.activateDashboardView();
			}
		});

		// 手动刷新命令
		this.addCommand({
			id: 'refresh-dashboard',
			name: 'Refresh Dashboard',
			hotkeys: [{modifiers: ['Mod', 'Shift'], key: 'R'}],
			callback: () => {
				this.refreshDashboard();
			}
		});

		// 自动打开 Dashboard
		this.app.workspace.onLayoutReady(() => {
			this.activateDashboardView();
		});

		// 监听文件变更，自动刷新数据（防抖）
		this.registerEvent(
			this.app.vault.on('modify', (file) => this.onFileChanged(file))
		);
		this.registerEvent(
			this.app.vault.on('create', (file) => this.onFileChanged(file))
		);
		this.registerEvent(
			this.app.vault.on('delete', (file) => this.onFileChanged(file))
		);

		// 添加设置 Tab
		this.addSettingTab(new SelfMediaSettingTab(this.app, this));
	}

	onunload() {
		this.app.workspace.detachLeavesOfType(VIEW_TYPE_DASHBOARD);
		if (this.refreshTimer !== null) {
			clearTimeout(this.refreshTimer);
			this.refreshTimer = null;
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<MyPluginSettings>);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	async activateDashboardView(): Promise<void> {
		const {workspace} = this.app;

		const existingLeaf = workspace.getLeavesOfType(VIEW_TYPE_DASHBOARD)[0];

		if (existingLeaf) {
			workspace.revealLeaf(existingLeaf);
			return;
		}

		const leaf = workspace.getRightLeaf(false);
		if (leaf) {
			await leaf.setViewState({type: VIEW_TYPE_DASHBOARD});
			workspace.revealLeaf(leaf);
		}
	}

	async refreshDashboard(): Promise<void> {
		await this.dataManager.refresh();
		// 通知 DashboardView 刷新
		const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_DASHBOARD);
		for (const leaf of leaves) {
			const view = leaf.view;
			if ('refreshModules' in view && typeof (view as DashboardView).refreshModules === 'function') {
				(view as DashboardView).refreshModules();
			}
		}
	}

	private onFileChanged(file: TAbstractFile): void {
		// 只处理文件（忽略文件夹），且只关注监控目录下的文件
		if (!('stat' in file)) return;
		const isWatched = this.watchedDirs.some(dir => file.path.startsWith(dir));
		if (!isWatched) return;

		// 增量标记：通知 FileIndex 该文件已过期，下次 refresh 时只重解析变动的文件
		this.dataManager.notifyFileChanged(file.path);

		// 防抖：500ms 内的多次变更合并为一次刷新
		if (this.refreshTimer !== null) {
			clearTimeout(this.refreshTimer);
		}
		this.refreshTimer = window.setTimeout(async () => {
			this.refreshTimer = null;
			try {
				await this.refreshDashboard();
			} catch (err) {
				console.error('自动刷新失败:', err);
			}
		}, 500);
	}
}
