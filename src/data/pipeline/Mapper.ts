import { Article, ArticleStatus, DailyStats, Platform } from '../../types';

/** Mapper: 将提取的原始字段映射为类型化的数据模型。纯函数，无 Obsidian 依赖。 */
export class ArticleMapper {
	toArticle(params: {
		path: string;
		basename: string;
		frontmatter: Record<string, unknown>;
		status: ArticleStatus;
		platform: Platform;
		createdDate: string;
	}): Article {
		const fm = params.frontmatter;
		return {
			id: params.path,
			title: params.status === 'draft' && !fm.title
				? params.basename
				: (fm.title as string) ?? params.basename,
			status: params.status,
			platform: params.platform,
			createdDate: params.createdDate,
			publishedDate: fm.publishDate as string | undefined,
			wordCount: (fm.wordCount as number) ?? undefined,
			readCount: (fm.readCount as number) ?? undefined,
			shareCount: (fm.shareCount as number) ?? undefined,
			likeCount: (fm.likeCount as number) ?? undefined,
			favoriteCount: (fm.favoriteCount as number) ?? undefined,
			commentCount: (fm.commentCount as number) ?? undefined,
			tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
			filePath: params.path,
			frontmatter: fm,
		};
	}
}

export class DailyStatsMapper {
	toDailyStats(params: {
		date: string;
		filePath: string;
		frontmatter: Record<string, unknown>;
	}): DailyStats | null {
		const fm = params.frontmatter;
		if (!fm || fm.type !== 'daily-stats') return null;

		const date = (fm.date as string) || params.date;
		if (!date) return null;

		return {
			date,
			totalFans: (fm.totalFans as number) ?? 0,
			newFollowers: (fm.newFollowers as number) ?? 0,
			readCount: (fm.readCount as number) ?? 0,
			shareCount: (fm.shareCount as number) ?? 0,
			likeCount: (fm.likeCount as number) ?? undefined,
			commentCount: (fm.commentCount as number) ?? undefined,
			filePath: params.filePath,
			frontmatter: fm,
		};
	}
}
