import { ArticleMapper, DailyStatsMapper } from '../../data/pipeline/Mapper';

describe('ArticleMapper', () => {
	const mapper = new ArticleMapper();

	test('标准文章映射：所有字段正确', () => {
		const article = mapper.toArticle({
			path: '20-创作/已发布/N01.md',
			basename: 'N01',
			frontmatter: {
				title: '测试文章',
				publishDate: '2026-05-01',
				wordCount: 2000,
				readCount: 150,
				shareCount: 10,
				likeCount: 25,
				favoriteCount: 5,
				commentCount: 3,
				tags: ['公众号', '原创'],
			},
			status: 'published',
			platform: 'wechat',
			createdDate: '2026-04-28',
		});
		expect(article.id).toBe('20-创作/已发布/N01.md');
		expect(article.title).toBe('测试文章');
		expect(article.status).toBe('published');
		expect(article.platform).toBe('wechat');
		expect(article.readCount).toBe(150);
		expect(article.wordCount).toBe(2000);
		expect(article.tags).toEqual(['公众号', '原创']);
		expect(article.filePath).toBe('20-创作/已发布/N01.md');
	});

	test('零值字段保留（不丢失）', () => {
		const article = mapper.toArticle({
			path: '20-创作/已发布/zero.md',
			basename: 'zero',
			frontmatter: { title: '零值测试', readCount: 0, wordCount: 0, likeCount: 0 },
			status: 'published',
			platform: 'other',
			createdDate: '2026-05-01',
		});
		expect(article.readCount).toBe(0);
		expect(article.wordCount).toBe(0);
		expect(article.likeCount).toBe(0);
	});

	test('缺失可选字段 → undefined', () => {
		const article = mapper.toArticle({
			path: '20-创作/已发布/no-stats.md',
			basename: 'no-stats',
			frontmatter: { title: '无统计' },
			status: 'published',
			platform: 'other',
			createdDate: '2026-05-01',
		});
		expect(article.readCount).toBeUndefined();
		expect(article.wordCount).toBeUndefined();
		expect(article.likeCount).toBeUndefined();
	});

	test('tags 非数组 → 空数组', () => {
		const article = mapper.toArticle({
			path: '20-创作/已发布/tags.md',
			basename: 'tags',
			frontmatter: { title: 'Tags测试', tags: '公众号' },
			status: 'published',
			platform: 'other',
			createdDate: '2026-05-01',
		});
		expect(article.tags).toEqual([]);
	});
});

describe('DailyStatsMapper', () => {
	const mapper = new DailyStatsMapper();

	test('type=daily-stats 的标准数据', () => {
		const stats = mapper.toDailyStats({
			date: '2026-05-01',
			filePath: '30-数据看板/昨日数据/2026-05-01.md',
			frontmatter: {
				type: 'daily-stats',
				date: '2026-05-01',
				totalFans: 1000,
				newFollowers: 5,
				readCount: 200,
				shareCount: 15,
				likeCount: 30,
				commentCount: 8,
			},
		});
		expect(stats).not.toBeNull();
		expect(stats!.date).toBe('2026-05-01');
		expect(stats!.totalFans).toBe(1000);
		expect(stats!.newFollowers).toBe(5);
		expect(stats!.readCount).toBe(200);
		expect(stats!.likeCount).toBe(30);
		expect(stats!.filePath).toBe('30-数据看板/昨日数据/2026-05-01.md');
	});

	test('type 不匹配 → null', () => {
		const stats = mapper.toDailyStats({
			date: '2026-05-01',
			filePath: '30-数据看板/昨日数据/2026-05-01.md',
			frontmatter: { type: 'article', date: '2026-05-01', readCount: 100 },
		});
		expect(stats).toBeNull();
	});

	test('缺失可选字段 → undefined', () => {
		const stats = mapper.toDailyStats({
			date: '2026-05-01',
			filePath: '30-数据看板/昨日数据/2026-05-01.md',
			frontmatter: { type: 'daily-stats', date: '2026-05-01', totalFans: 500, newFollowers: 0, readCount: 100, shareCount: 5 },
		});
		expect(stats!.likeCount).toBeUndefined();
		expect(stats!.commentCount).toBeUndefined();
		expect(stats!.filePath).toBe('30-数据看板/昨日数据/2026-05-01.md');
	});
});
