import { TFile } from 'obsidian';

/**
 * FileIndex: 增量文件索引。
 * 通过 mtime 追踪文件变更状态，避免全量扫描。
 * 同一文件在 mtime 未变化时不需重解析。
 */
export class FileIndex {
	private mtimes = new Map<string, number>();

	/** 返回需要重解析的文件（新文件或 mtime 变化的文件） */
	getStaleFiles(files: TFile[]): TFile[] {
		return files.filter(f => this.mtimes.get(f.path) !== f.stat.mtime);
	}

	/** 标记文件为已解析 */
	markFresh(files: TFile[]): void {
		for (const f of files) {
			this.mtimes.set(f.path, f.stat.mtime);
		}
	}

	/** 标记单个文件为过期（文件变更事件触发时调用） */
	invalidate(path: string): void {
		this.mtimes.delete(path);
	}

	/** 全部重置（强制全量刷新） */
	reset(): void {
		this.mtimes.clear();
	}

	get size(): number {
		return this.mtimes.size;
	}
}
