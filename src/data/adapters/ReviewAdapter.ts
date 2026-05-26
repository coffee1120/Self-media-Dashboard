import {TFile} from 'obsidian';
import {BaseAdapter} from './BaseAdapter';
import {WeeklySummary} from '../../types';

export interface ReviewFile {
	path: string;
	name: string;
	weekNumber?: string;
	dateRange?: string;
	createdDate: string;
	type: 'weekly' | 'monthly' | 'other';
}

export class ReviewAdapter extends BaseAdapter<ReviewFile> {
	private reviewDir = '50-复盘/';

	getSourceName(): string {
		return 'ReviewAdapter';
	}

	async loadData(): Promise<ReviewFile[]> {
		const files = this.getMarkdownFilesInDir(this.reviewDir);
		return files
			.map(f => this.parseReviewFile(f))
			.filter((r): r is ReviewFile => r !== null)
			.sort((a, b) => b.createdDate.localeCompare(a.createdDate));
	}

	private parseReviewFile(file: TFile): ReviewFile | null {
		const path = file.path;
		const name = file.basename;
		const fm = this.metadataCache.getFileCache(file)?.frontmatter;

		// 检测类型
		let type: 'weekly' | 'monthly' | 'other' = 'other';
		let weekNumber: string | undefined;
		let dateRange: string | undefined;

		if (path.includes('周复盘') || name.includes('W')) {
			type = 'weekly';
			// 提取周号
			const weekMatch = name.match(/W(\d{2})/);
			if (weekMatch) {
				weekNumber = weekMatch[1];
			}
		} else if (path.includes('月复盘') || name.includes('月')) {
			type = 'monthly';
		}

		// 从 frontmatter 提取日期范围
		if (fm?.dateRange && typeof fm.dateRange === 'string') {
			dateRange = fm.dateRange;
		}

		const createdDate = fm?.date
			? String(fm.date)
			: new Date(file.stat.ctime).toISOString().split('T')[0] ?? '';

		return {path, name, weekNumber, dateRange, createdDate, type};
	}

	getWeeklies(): ReviewFile[] {
		return (this.cache ?? []).filter(r => r.type === 'weekly');
	}

	async getTemplatePath(): Promise<string | null> {
		const files = this.vault.getMarkdownFiles();
		const template = files.find(f =>
			f.path.includes(this.reviewDir) && f.basename.includes('模板')
		);
		return template?.path ?? null;
	}

	async generateWeeklyReview(
		summary: WeeklySummary,
		articles: {title: string; readCount?: number; shareCount?: number}[]
	): Promise<string | null> {
		const templatePath = await this.getTemplatePath();
		if (!templatePath) return null;

		const templateFile = this.vault.getMarkdownFiles().find(f => f.path === templatePath);
		if (!templateFile) return null;

		const template = await this.vault.read(templateFile);

		// 计算本周的起止日期
		const today = new Date();
		const dayOfWeek = today.getDay();
		const monday = new Date(today);
		monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
		const sunday = new Date(monday);
		sunday.setDate(monday.getDate() + 6);

		const dateStr = `${this.formatDate(monday)} ~ ${this.formatDate(sunday)}`;
		const weekNum = summary.weekNumber;

		// 填充模板
		let filled = template
			.replace(/{{date}}/g, dateStr)
			.replace(/\| 发布篇数 \|.*\|/g, `| 发布篇数 | ${summary.articlesPublished} | - | - |`)
			.replace(/\| 总阅读量 \|.*\|/g, `| 总阅读量 | ${summary.totalReadCount} | - | - |`)
			.replace(/\| 平均阅读量 \|.*\|/g, `| 平均阅读量 | ${summary.avgReadCount} | - | - |`)
			.replace(/\| 总分享数 \|.*\|/g, `| 总分享数 | ${summary.totalShareCount} | - | - |`)
			.replace(/\| 新增关注 \|.*\|/g, `| 新增关注 | ${summary.totalNewFollowers} | - | - |`);

		// 填充最佳/最差文章
		if (summary.bestArticle) {
			const ba = summary.bestArticle;
			const bestBlock = `| 标题 | 阅读量 | 分享数 | 成功因素 |\n|------|--------|--------|----------|\n| | | | |`;
			const bestReplacement = `| 标题 | 阅读量 | 分享数 | 成功因素 |\n|------|--------|--------|----------|\n| ${ba.title} | ${ba.readCount ?? '-'} | ${ba.shareCount ?? '-'} | |`;
			filled = filled.replace(bestBlock, bestReplacement);
		}

		if (summary.worstArticle) {
			const wa = summary.worstArticle;
			const worstBlock = `| 标题 | 阅读量 | 分享数 | 问题分析 |\n|------|--------|--------|----------|\n| | | | |`;
			const worstReplacement = `| 标题 | 阅读量 | 分享数 | 问题分析 |\n|------|--------|--------|----------|\n| ${wa.title} | ${wa.readCount ?? '-'} | ${wa.shareCount ?? '-'} | |`;
			filled = filled.replace(worstBlock, worstReplacement);
		}

		// 确保父目录存在
		const dir = '50-复盘/周复盘/';
		if (!this.vault.getAbstractFileByPath(dir)) {
			await this.vault.createFolder(dir);
		}

		// 生成文件名
		const fileName = `${weekNum}-周复盘.md`;
		const filePath = `50-复盘/周复盘/${fileName}`;

		try {
			await this.vault.create(filePath, filled);
			return filePath;
		} catch (err) {
			console.error('生成复盘文件失败:', err);
			return null;
		}
	}

	private formatDate(d: Date): string {
		const y = d.getFullYear();
		const m = String(d.getMonth() + 1).padStart(2, '0');
		const day = String(d.getDate()).padStart(2, '0');
		return `${y}-${m}-${day}`;
	}
}
