import { TFile } from 'obsidian';
import { Scanner } from './Scanner';
import { Extractor } from './Extractor';

/**
 * Pipeline: 编排 Scanner → Extractor → Mapper 三层管道。
 * 负责组装但不包含业务逻辑，所有转换委托给纯函数。
 */
export class Pipeline {
	constructor(
		public scanner: Scanner,
		public extractor: Extractor,
	) {}

	/** 通用处理流程：扫描目录 → 提取 → 映射 */
	process<T>(
		directory: string,
		mapFn: (file: TFile, frontmatter: Record<string, unknown>) => T,
	): T[] {
		const files = this.scanner.scan(directory);
		return files.map(f => {
			const fm = this.extractor.getFrontmatter(f);
			return mapFn(f, fm);
		});
	}
}
