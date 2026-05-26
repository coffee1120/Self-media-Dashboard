import { Vault, MetadataCache } from 'obsidian';
import { DataManager } from '../data/DataManager';

function makeEnv(): { vault: Vault; metadataCache: MetadataCache } {
	const vault = new Vault();
	const metadataCache = new MetadataCache();
	return { vault, metadataCache };
}

/**
 * 回归测试：验证复盘模块和看板模块的标签日期与实际数据日期一致。
 * 过去犯过的错：用 new Date() 推导周数，但数据是 3-4 月的，
 * 导致标签显示"5月25-31日"但数据是 4 月的。
 */
describe('数据日期 vs 显示标签一致性', () => {
	let vault: Vault;
	let metadataCache: MetadataCache;
	let dm: DataManager;

	beforeEach(() => {
		const env = makeEnv();
		vault = env.vault;
		metadataCache = env.metadataCache;
		dm = new DataManager(vault, metadataCache);
	});

	function addDailyStats(date: string, fans: number, followers: number, reads: number, shares: number): void {
		vault._addFile(`30-数据看板/昨日数据/${date}.md`, '');
		metadataCache._setCache(`30-数据看板/昨日数据/${date}.md`, {
			type: 'daily-stats',
			date,
			totalFans: fans,
			newFollowers: followers,
			readCount: reads,
			shareCount: shares,
		});
	}

	function addArticle(path: string, title: string, publishDate: string, reads: number): void {
		vault._addFile(path, '');
		metadataCache._setCache(path, {
			title,
			publishDate,
			readCount: reads,
			shareCount: Math.round(reads / 10),
			tags: ['公众号'],
		});
	}

	test('getWeekFromLatestData 从最新数据日期推导周号（而非系统时间）', async () => {
		// 模拟 4 月数据（3条，4月28-30日）
		addDailyStats('2026-04-28', 100, 1, 50, 3);
		addDailyStats('2026-04-29', 110, 2, 80, 5);
		addDailyStats('2026-04-30', 120, 3, 100, 8);
		// 模拟 3 月发布的文章
		addArticle('20-创作/已发布/N01-测试.md', '三月文章', '2026-03-15', 200);

		await dm.refresh();

		// 最新数据日期是 4 月 30 日 → 周号应为 2026-W18（4月最后一周）
		const weekFromData = dm.getWeekFromLatestData();
		expect(weekFromData).toBe('2026-W18');

		// getWeeklySummary 的标签应使用该周号
		const summary = dm.getWeeklySummary(weekFromData!);
		expect(summary.startDate).toBe('2026-04-27');
		expect(summary.endDate).toBe('2026-05-03');
		// 数据来自 4 月 28-30 日的 3 条记录
		expect(summary.totalReadCount).toBe(50 + 80 + 100);
		expect(summary.totalShareCount).toBe(3 + 5 + 8);
		expect(summary.totalNewFollowers).toBe(1 + 2 + 3);
		expect(summary.avgReadCount).toBe(77); // 230/3 ≈ 77
		// 文章是 3 月发布的，不在 W18 内
		expect(summary.articlesPublished).toBe(0);
	});

	test('无数据时 getWeekFromLatestData 返回 null', () => {
		expect(dm.getWeekFromLatestData()).toBeNull();
	});
});
