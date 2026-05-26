import { Article, DailyStats, Topic } from '../types';

/**
 * DataSnapshot: 不可变的数据快照。
 * refresh() 时生成一次，所有模块读取同一份快照，
 * 避免渲染期间数据被外部事件修改。
 */
export class DataSnapshot {
	constructor(
		public readonly articles: Article[],
		public readonly dailyStats: DailyStats[],
		public readonly topics: Topic[],
		public readonly timestamp: number,
	) {}

	get publishedArticles(): Article[] {
		return this.articles.filter(a => a.status === 'published');
	}

	get draftArticles(): Article[] {
		return this.articles.filter(a => a.status === 'draft');
	}

	get latestStats(): DailyStats | null {
		return this.dailyStats[0] ?? null;
	}

	getRecentDays(days: number): DailyStats[] {
		if (this.dailyStats.length === 0) return [];
		const latest = new Date(this.dailyStats[0]!.date);
		const cutoff = new Date(latest);
		cutoff.setDate(cutoff.getDate() - days + 1);
		const cutoffStr = cutoff.toISOString().split('T')[0] ?? '';
		return this.dailyStats.filter(s => s.date >= cutoffStr);
	}
}
