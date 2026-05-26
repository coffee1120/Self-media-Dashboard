import { Vault, MetadataCache } from 'obsidian';
import { ReviewAdapter } from '../data/adapters/ReviewAdapter';
import { WeeklySummary } from '../types';

function makeEnv(): { vault: Vault; metadataCache: MetadataCache } {
	const vault = new Vault();
	// 避免复习文件本身干扰：加一个模板文件
	vault._addFile('50-复盘/周复盘/周复盘模板.md', TEMPLATE);
	vault._addFile('50-复盘/周复盘/2026-W01-周复盘.md', '旧复盘文件');
	const metadataCache = new MetadataCache();
	return { vault, metadataCache };
}

const TEMPLATE = [
	'---',
	'日期范围：{{date}}',
	'tags: [review]',
	'---',
	'',
	'# 周复盘 - {{date}}',
	'',
	'## 本周数据概览',
	'',
	'| 指标 | 本周 | 上周 | 环比 |',
	'|------|------|------|------|',
	'| 发布篇数 | | | |',
	'| 总阅读量 | | | |',
	'| 平均阅读量 | | | |',
	'| 总分享数 | | | |',
	'| 新增关注 | | | |',
	'',
	'---',
	'',
	'## 内容表现',
	'',
	'### 最佳表现文章',
	'',
	'| 标题 | 阅读量 | 分享数 | 成功因素 |',
	'|------|--------|--------|----------|',
	'| | | | |',
	'',
	'### 最差表现文章',
	'',
	'| 标题 | 阅读量 | 分享数 | 问题分析 |',
	'|------|--------|--------|----------|',
	'| | | | |',
].join('\n');

describe('ReviewAdapter', () => {
	let vault: Vault;
	let metadataCache: MetadataCache;
	let adapter: ReviewAdapter;

	beforeEach(() => {
		const env = makeEnv();
		vault = env.vault;
		metadataCache = env.metadataCache;
		adapter = new ReviewAdapter(vault, metadataCache);
	});

	describe('generateWeeklyReview() — 模板填充', () => {
		async function generate(overrides?: Partial<WeeklySummary>): Promise<string | null> {
			const defaultSummary: WeeklySummary = {
				weekNumber: '2026-W20',
				startDate: '2026-05-11',
				endDate: '2026-05-17',
				articlesPublished: 3,
				totalReadCount: 1500,
				totalShareCount: 45,
				totalNewFollowers: 12,
				avgReadCount: 500,
				bestArticle: { title: '最佳文章', readCount: 800, shareCount: 20 },
				worstArticle: { title: '最差文章', readCount: 100, shareCount: 2 },
				...overrides,
			};
			return adapter.generateWeeklyReview(
				defaultSummary,
				[{ title: '最佳文章', readCount: 800, shareCount: 20 }]
			);
		}

		test('替换指标数据行而不是表头', async () => {
			const result = await generate();
			expect(result).not.toBeNull();
			const content = vault._getFileContent(result!);
			// 表头应保持不变
			expect(content).toContain('| 指标 | 本周 | 上周 | 环比 |');
			// 数据行应被填充
			expect(content).toContain('| 发布篇数 | 3 | - | - |');
			expect(content).toContain('| 总阅读量 | 1500 | - | - |');
			expect(content).toContain('| 平均阅读量 | 500 | - | - |');
			expect(content).toContain('| 总分享数 | 45 | - | - |');
			expect(content).toContain('| 新增关注 | 12 | - | - |');
		});

		test('最佳文章填充在数据行而不是替换表头', async () => {
			const result = await generate();
			expect(result).not.toBeNull();
			const content = vault._getFileContent(result!);
			// 表头应保持
			expect(content).toContain('| 标题 | 阅读量 | 分享数 | 成功因素 |');
			// 数据行应有文章数据
			expect(content).toContain('| 最佳文章 | 800 | 20 | |');
		});

		test('最差文章填充在数据行而不是替换表头', async () => {
			const result = await generate();
			expect(result).not.toBeNull();
			const content = vault._getFileContent(result!);
			// 表头应保持
			expect(content).toContain('| 标题 | 阅读量 | 分享数 | 问题分析 |');
			// 数据行应有文章数据
			expect(content).toContain('| 最差文章 | 100 | 2 | |');
		});

		test('无最佳文章时模板保持不变', async () => {
			const result = await generate({ bestArticle: undefined, worstArticle: undefined });
			expect(result).not.toBeNull();
			const content = vault._getFileContent(result!);
			// 表头和数据空行都保持
			expect(content).toContain('| 标题 | 阅读量 | 分享数 | 成功因素 |');
			expect(content).toContain('| | | | |');
		});

		test('无模板文件返回 null', async () => {
			vault._clear();
			// 不添加模板
			const result = await generate();
			expect(result).toBeNull();
		});
	});
});
