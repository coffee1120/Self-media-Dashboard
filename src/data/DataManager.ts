import {Vault, MetadataCache, TFile} from 'obsidian';
import {ContentAdapter} from './adapters/ContentAdapter';
import {DashboardAdapter} from './adapters/DashboardAdapter';
import {KnowledgeAdapter} from './adapters/KnowledgeAdapter';
import {ReviewAdapter} from './adapters/ReviewAdapter';
import {Article, DailyStats, WeeklySummary, Topic} from '../types';
import {FileIndex} from '../data-index/FileIndex';
import {DataSnapshot} from '../data-model/DataSnapshot';
import {validateFrontmatter, reportValidationIssues, ValidationIssue} from './FrontmatterValidator';

export class DataManager {
	content: ContentAdapter;
	dashboard: DashboardAdapter;
	knowledge: KnowledgeAdapter;
	review: ReviewAdapter;
	fileIndex: FileIndex;
	private snapshot: DataSnapshot | null = null;

	constructor(vault: Vault, metadataCache: MetadataCache) {
		this.fileIndex = new FileIndex();
		this.content = new ContentAdapter(vault, metadataCache, this.fileIndex);
		this.dashboard = new DashboardAdapter(vault, metadataCache, this.fileIndex);
		this.knowledge = new KnowledgeAdapter(vault, metadataCache, this.fileIndex);
		this.review = new ReviewAdapter(vault, metadataCache, this.fileIndex);
	}

	async refresh(): Promise<void> {
		await Promise.all([
			this.content.refresh(this.fileIndex),
			this.dashboard.refresh(this.fileIndex),
			this.knowledge.refresh(this.fileIndex),
			this.review.refresh(this.fileIndex),
		]);
		// 校验 frontmatter 格式
		this.validateAll();

		// 刷新后生成不可变快照
		this.snapshot = new DataSnapshot(
			this.content.getData(),
			this.dashboard.getData(),
			this.knowledge.getData(),
			Date.now(),
		);
	}

	/** 校验所有已扫描文件的 frontmatter，控制台输出警告 */
	private validateAll(): void {
		const issues: ValidationIssue[] = [];

		for (const article of this.content.getData()) {
			issues.push(...validateFrontmatter(article.filePath, article.frontmatter));
		}
		for (const stats of this.dashboard.getData()) {
			issues.push(...validateFrontmatter(stats.filePath, stats.frontmatter));
		}

		if (issues.length > 0) {
			reportValidationIssues(issues);
		}
	}

	/** 获取当前快照（如果尚未刷新则返回 null） */
	getSnapshot(): DataSnapshot | null {
		return this.snapshot;
	}

	/** 文件变更时的增量刷新：只标记对应文件过期，不触发全量扫描 */
	notifyFileChanged(path: string): void {
		this.fileIndex.invalidate(path);
	}

	/**
	 * 从最新数据日期获取 ISO 周号（而非从系统时间）
	 * 确保看板标签和数据的时间范围一致
	 */
	getWeekFromLatestData(): string | null {
		const latest = this.dashboard.getLatest();
		if (!latest) return null;
		return this.getISOWeek(new Date(latest.date));
	}

	getTopicsWithArticles(): (Topic & {article?: Article})[] {
		const topics = this.knowledge.getActiveTopics();
		const articles = this.content.getPublished();
		return topics.map(t => {
			const article = articles.find(a => a.title.includes(t.title) || t.title.includes(a.title));
			return {...t, article};
		});
	}

	getArticlesWithStats(): (Article & {dailyStats?: DailyStats})[] {
		const articles = this.content.getPublished();
		return articles.map(a => {
			const stats = a.publishedDate
				? this.dashboard.getStatsByDate(a.publishedDate)
				: undefined;
			return {...a, dailyStats: stats};
		});
	}

	getWeeklySummary(weekNumber: string): WeeklySummary {
		const articles = this.content.getPublished();
		const stats = this.dashboard.getRecentDays(7);

		const totalReadCount = stats.reduce((s, d) => s + d.readCount, 0);
		const totalShareCount = stats.reduce((s, d) => s + d.shareCount, 0);
		const totalNewFollowers = stats.reduce((s, d) => s + d.newFollowers, 0);

		const publishedThisWeek = articles.filter(a => {
			if (!a.publishedDate) return false;
			const d = new Date(a.publishedDate);
			const week = this.getISOWeek(d);
			return week === weekNumber;
		});

		const sorted = [...publishedThisWeek].sort((a, b) => (b.readCount ?? 0) - (a.readCount ?? 0));

		// 计算本周起止日期
		const weekDates = this.getWeekDateRange(weekNumber);

		return {
			weekNumber,
			startDate: weekDates.start,
			endDate: weekDates.end,
			articlesPublished: publishedThisWeek.length,
			totalReadCount,
			totalShareCount,
			totalNewFollowers,
			avgReadCount: stats.length ? Math.round(totalReadCount / stats.length) : 0,
			bestArticle: sorted[0],
			worstArticle: sorted[sorted.length - 1],
		};
	}

	getISOWeek(date: Date): string {
		const temp = new Date(date.valueOf());
		const dayNum = (date.getDay() + 6) % 7;
		temp.setDate(temp.getDate() - dayNum + 3);
		const firstThursday = temp.valueOf();
		temp.setMonth(0, 1);
		if (temp.getDay() !== 4) {
			temp.setMonth(0, 1 + ((4 - temp.getDay()) + 7) % 7);
		}
		const weekNum = 1 + Math.ceil((firstThursday - temp.valueOf()) / 604800000);
		return `${date.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
	}

	private getWeekDateRange(weekStr: string): {start: string; end: string} {
		const parts = weekStr.split('-W');
		if (parts.length !== 2) {
			const now = new Date();
			return {
				start: now.toISOString().split('T')[0] ?? '',
				end: now.toISOString().split('T')[0] ?? '',
			};
		}
		const year = parseInt(parts[0]!);
		const week = parseInt(parts[1]!);
		// 简单计算：ISO 周的第 1 天是周一
		const jan1 = new Date(year, 0, 1);
		const jan1Day = (jan1.getDay() + 6) % 7; // 0=Mon
		const daysOffset = (week - 1) * 7 - jan1Day;
		const monday = new Date(year, 0, 1 + daysOffset);
		const sunday = new Date(monday);
		sunday.setDate(monday.getDate() + 6);
		return {
			start: this.formatDate(monday),
			end: this.formatDate(sunday),
		};
	}

	private formatDate(d: Date): string {
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	}
}
