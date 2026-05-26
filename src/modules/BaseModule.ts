import {App} from 'obsidian';

export interface ModuleInfo {
	id: string;
	title: string;
	icon: string;
	size: 'small' | 'medium' | 'large' | 'full';
}

export abstract class BaseModule {
	protected app: App;
	protected info: ModuleInfo;

	constructor(app: App, info: ModuleInfo) {
		this.app = app;
		this.info = info;
	}

	getId(): string {
		return this.info.id;
	}

	getTitle(): string {
		return this.info.title;
	}

	getIcon(): string {
		return this.info.icon;
	}

	getSize(): string {
		return this.info.size;
	}

	abstract render(containerEl: HTMLElement): void | Promise<void>;

	abstract refresh(): void;

	destroy(): void {
		// 子类可重写
	}
}
