import { DataSnapshot } from '../data-model/DataSnapshot';
import { Article, DailyStats, Topic } from '../types';

describe('DataSnapshot', () => {
	test('publishedArticles 只返回已发布文章', () => {
		const articles: Article[] = [
			{ id: '1', title: '已发布', status: 'published', platform: 'wechat', createdDate: '2026-01-01', tags: [], filePath: 'a.md', frontmatter: {} },
			{ id: '2', title: '草稿', status: 'draft', platform: 'other', createdDate: '2026-01-01', tags: [], filePath: 'b.md', frontmatter: {} },
		];
		const snapshot = new DataSnapshot(articles, [], [], Date.now());
		expect(snapshot.publishedArticles).toHaveLength(1);
		expect(snapshot.publishedArticles[0]?.id).toBe('1');
		expect(snapshot.draftArticles).toHaveLength(1);
	});

	test('latestStats 返回第一条（按日期降序已排好）', () => {
		const stats: DailyStats[] = [
			{ date: '2026-05-02', totalFans: 200, newFollowers: 2, readCount: 100, shareCount: 5 },
			{ date: '2026-05-01', totalFans: 190, newFollowers: 1, readCount: 80, shareCount: 3 },
		];
		const snapshot = new DataSnapshot([], stats, [], Date.now());
		expect(snapshot.latestStats?.date).toBe('2026-05-02');
	});

	test('getRecentDays 返回日历日范围内的数据', () => {
		const stats: DailyStats[] = [
			{ date: '2026-05-05', totalFans: 210, newFollowers: 3, readCount: 120, shareCount: 6 },
			{ date: '2026-05-03', totalFans: 200, newFollowers: 2, readCount: 100, shareCount: 5 },
			{ date: '2026-04-28', totalFans: 150, newFollowers: 1, readCount: 60, shareCount: 2 },
		];
		const snapshot = new DataSnapshot([], stats, [], Date.now());
		const recent = snapshot.getRecentDays(7);
		// 5/5 - 7 + 1 = 4/29, 所以 4/28 被排除
		expect(recent).toHaveLength(2);
		expect(recent[0]?.date).toBe('2026-05-05');
	});

	test('空数据时 getRecentDays 返回空数组', () => {
		const snapshot = new DataSnapshot([], [], [], Date.now());
		expect(snapshot.getRecentDays(7)).toEqual([]);
		expect(snapshot.latestStats).toBeNull();
	});
});
