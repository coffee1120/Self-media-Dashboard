export type ArticleStatus = 'draft' | 'review' | 'published' | 'abandoned';
export type Platform = 'wechat' | 'xiaohongshu' | 'zhihu' | 'other';

export interface Article {
	id: string;
	title: string;
	status: ArticleStatus;
	platform: Platform;
	createdDate: string;
	publishedDate?: string;
	wordCount?: number;
	readCount?: number;
	shareCount?: number;
	likeCount?: number;
	favoriteCount?: number;
	commentCount?: number;
	tags: string[];
	filePath: string;
	frontmatter: Record<string, unknown>;
}

export interface Topic {
	id: number;
	title: string;
	headline: string;
	priority: 1 | 2 | 3 | 4 | 5;
	status: TopicStatus;
	reason: string;
	materials: string[];
	suggestedPublishDate?: string;
	relatedArticleId?: string;
}

export type TopicStatus = 'pending' | 'writing' | 'scheduled' | 'published' | 'abandoned';

export interface DailyStats {
	date: string;
	totalFans: number;
	newFollowers: number;
	readCount: number;
	shareCount: number;
	likeCount?: number;
	commentCount?: number;
	filePath: string;
	frontmatter: Record<string, unknown>;
}

export interface WeeklySummary {
	weekNumber: string;
	startDate: string;
	endDate: string;
	articlesPublished: number;
	totalReadCount: number;
	totalShareCount: number;
	totalNewFollowers: number;
	avgReadCount: number;
	bestArticle?: Article;
	worstArticle?: Article;
}

export interface ModuleConfig {
	id: string;
	position: number;
	size: 'small' | 'medium' | 'large' | 'full';
	visible: boolean;
	config?: Record<string, unknown>;
}
