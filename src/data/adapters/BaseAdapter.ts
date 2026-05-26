import {TFile, Vault, MetadataCache} from 'obsidian';
import {FileIndex} from '../../data-index/FileIndex';

export abstract class BaseAdapter<T> {
	protected vault: Vault;
	protected metadataCache: MetadataCache;
	protected cache: T[] | null = null;
	protected fileIndex: FileIndex;

	constructor(vault: Vault, metadataCache: MetadataCache, fileIndex?: FileIndex) {
		this.vault = vault;
		this.metadataCache = metadataCache;
		this.fileIndex = fileIndex ?? new FileIndex();
	}

	abstract getSourceName(): string;
	abstract loadData(): Promise<T[]>;

	async refresh(fileIndex?: FileIndex): Promise<T[]> {
		if (fileIndex) this.fileIndex = fileIndex;
		this.cache = await this.loadData();
		return this.cache;
	}

	getData(): T[] {
		return this.cache ?? [];
	}

	clearCache(): void {
		this.cache = null;
	}

	protected getMarkdownFilesInDir(dir: string): TFile[] {
		const allFiles = this.vault.getMarkdownFiles().filter(f => f.path.startsWith(dir));
		// 只解析过期的文件，跳过缓存中 mtime 未变化的文件
		const stale = this.fileIndex.getStaleFiles(allFiles);
		if (stale.length === allFiles.length) {
			// 全量变更时直接返回所有文件
			this.fileIndex.markFresh(allFiles);
			return allFiles;
		}
		// 只有部分文件变更时，标记过期文件并返回所有（外部解析逻辑不变）
		this.fileIndex.markFresh(stale);
		return allFiles;
	}
}
