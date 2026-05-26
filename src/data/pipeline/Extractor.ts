import { TFile } from 'obsidian';
import { ArticleStatus, Platform } from '../../types';

/**
 * Extractor: 从 TFile + MetadataCache 提取原始数据。
 * 每个方法都是纯函数（除 MetadataCache 查询外），可独立测试。
 */
export class Extractor {
	constructor(
		private getFileCache: (file: TFile) => { frontmatter?: Record<string, unknown> } | null,
	) {}

	/** 统一提取 frontmatter（空对象兜底） */
	getFrontmatter(file: TFile): Record<string, unknown> {
		return this.getFileCache(file)?.frontmatter ?? {};
	}

	/** 从路径推断文章状态 */
	detectStatus(path: string, dirs: { prefix: string; status: ArticleStatus }[]): ArticleStatus {
		for (const dir of dirs) {
			if (path.startsWith(dir.prefix)) return dir.status;
		}
		return 'draft';
	}

	/** 从 frontmatter 或文件名提取标题 */
	extractTitle(fm: Record<string, unknown>, fallback: string): string {
		if (fm.title && typeof fm.title === 'string') return fm.title;
		return fallback;
	}

	/** 从 tags 推断发布平台 */
	extractPlatform(fm: Record<string, unknown>): Platform {
		if (fm.tags && Array.isArray(fm.tags)) {
			const tagStr = fm.tags.join(' ');
			if (tagStr.includes('公众号') || tagStr.includes('wechat')) return 'wechat';
			if (tagStr.includes('小红书') || tagStr.includes('xiaohongshu')) return 'xiaohongshu';
			if (tagStr.includes('知乎') || tagStr.includes('zhihu')) return 'zhihu';
		}
		return 'other';
	}

	/** 提取日期：先取 frontmatter.date，再取 frontmatter.publishDate，最后取 ctime */
	extractDate(fm: Record<string, unknown>, ctime: number): string {
		if (fm.date && typeof fm.date === 'string') return fm.date;
		if (fm.publishDate && typeof fm.publishDate === 'string') return fm.publishDate;
		return new Date(ctime).toISOString().split('T')[0] ?? '';
	}

	/** 安全读取可选的数值字段（零值保留） */
	getOptionalNumber(fm: Record<string, unknown>, key: string): number | undefined {
		return (fm[key] as number) ?? undefined;
	}
}
