export class Component {
	unload(): void {}
}

export class Plugin extends Component {
	app: App;
	constructor() {
		super();
		this.app = new App();
	}
	async loadData(): Promise<unknown> { return {}; }
	async saveData(): Promise<void> {}
	registerEvent(): void {}
	registerView(): void {}
	addCommand(): void {}
	addRibbonIcon(): HTMLElement { return document.createElement('div'); }
	addSettingTab(): void {}
}

export class App {
	vault: Vault;
	metadataCache: MetadataCache;
	workspace: Workspace;

	constructor() {
		this.vault = new Vault();
		this.metadataCache = new MetadataCache();
		this.workspace = new Workspace();
	}
}

export class Vault {
	private files: Map<string, { content: string; basename: string; path: string; stat: { ctime: number; mtime: number } }> = new Map();

	getMarkdownFiles(): TFile[] {
		return Array.from(this.files.values())
			.filter(f => f.path.endsWith('.md'))
			.map(f => {
				const tf = new TFile();
				(tf as any).path = f.path;
				(tf as any).basename = f.basename;
				(tf as any).stat = f.stat;
				return tf;
			});
	}

	async read(file: TFile): Promise<string> {
		return this.files.get(file.path)?.content ?? '';
	}

	async create(path: string, content: string): Promise<TFile> {
		const basename = path.split('/').pop()?.replace('.md', '') ?? 'file';
		this.files.set(path, { content, basename, path, stat: { ctime: Date.now(), mtime: Date.now() } });
		const tf = new TFile();
		(tf as any).path = path;
		(tf as any).basename = basename;
		return tf;
	}

	async createFolder(path: string): Promise<void> {}

	getAbstractFileByPath(path: string): TFile | null {
		return this.files.has(path) ? new TFile() : null;
	}

	_addFile(path: string, content: string, basename?: string): void {
		this.files.set(path, {
			content,
			basename: basename ?? path.split('/').pop()?.replace('.md', '') ?? 'file',
			path,
			stat: { ctime: Date.now(), mtime: Date.now() },
		});
	}

	_getFileContent(path: string): string {
		return this.files.get(path)?.content ?? '';
	}

	_clear(): void {
		this.files.clear();
	}
}

export class MetadataCache {
	private caches: Map<string, Record<string, unknown>> = new Map();

	getFileCache(file: TFile): { frontmatter?: Record<string, unknown> } | null {
		return this.caches.get(file.path) ?? null;
	}

	_setCache(path: string, frontmatter: Record<string, unknown>): void {
		this.caches.set(path, { frontmatter });
	}

	_clear(): void {
		this.caches.clear();
	}
}

export class Workspace {
	getLeavesOfType(): any[] { return []; }
	revealLeaf(): void {}
	getRightLeaf(): any { return null; }
	onLayoutReady(cb: () => void): void { cb(); }
	openLinkText(): void {}
}

export class TFile {
	path: string = '';
	basename: string = '';
	stat: { ctime: number; mtime: number } = { ctime: 0, mtime: 0 };
}

export class ItemView {
	containerEl: HTMLElement;
	constructor() {
		this.containerEl = document.createElement('div');
	}
	getViewType(): string { return ''; }
	getDisplayText(): string { return ''; }
	getIcon(): string { return ''; }
	async onOpen(): Promise<void> {}
	async onClose(): Promise<void> {}
}

export class Notice {
	constructor(_msg: string) {}
}

export class PluginSettingTab {
	containerEl: HTMLElement;
	constructor() {
		this.containerEl = document.createElement('div');
	}
	display(): void {}
}

export class Setting {
	constructor(_container: HTMLElement) {}
	setName(): this { return this; }
	setDesc(): this { return this; }
	addText(): this { return this; }
	addButton(): this { return this; }
	setWarning(): this { return this; }
}
