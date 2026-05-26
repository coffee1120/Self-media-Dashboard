import { TFile } from 'obsidian';

/**
 * Scanner: 负责文件发现——按目录过滤返回 TFile 列表。
 * 这是整个管道的起点，唯一与 Obsidian Vault API 耦合的环节。
 */
export class Scanner {
	constructor(
		private getMarkdownFiles: () => TFile[],
	) {}

	scan(directory: string): TFile[] {
		return this.getMarkdownFiles().filter(f => f.path.startsWith(directory));
	}
}
