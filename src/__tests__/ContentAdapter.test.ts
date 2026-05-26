import { Vault, MetadataCache, TFile } from 'obsidian';
import { ContentAdapter } from '../data/adapters/ContentAdapter';
import { ArticleStatus } from '../types';

function makeVault(): { vault: Vault; metadataCache: MetadataCache } {
	const vault = new Vault();
	const metadataCache = new MetadataCache();
	return { vault, metadataCache };
}

function addFile(vault: Vault, path: string, title?: string, tags?: string[], extra?: Record<string, unknown>): void {
	vault._addFile(path, 'content', path.split('/').pop()?.replace('.md', '') ?? '');
}

function setCache(metadataCache: MetadataCache, path: string, fm: Record<string, unknown>): void {
	metadataCache._setCache(path, fm);
}

describe('ContentAdapter', () => {
	let vault: Vault;
	let metadataCache: MetadataCache;
	let adapter: ContentAdapter;

	beforeEach(() => {
		const env = makeVault();
		vault = env.vault;
		metadataCache = env.metadataCache;
		adapter = new ContentAdapter(vault, metadataCache);
	});

	afterEach(() => {
		vault._clear();
		metadataCache._clear();
	});

	describe('detectStatus() — 路径 → 状态映射', () => {
		test('已发布路径 → published', async () => {
			addFile(vault, '20-创作/已发布/N01-测试.md');
			const result = await adapter.refresh();
			expect(result[0]?.status).toBe('published');
		});

		test('草稿路径 → draft', async () => {
			addFile(vault, '20-创作/草稿/草稿.md');
			const result = await adapter.refresh();
			expect(result[0]?.status).toBe('draft');
		});

		test('废弃路径 → abandoned', async () => {
			addFile(vault, '20-创作/废弃/旧文章.md');
			const result = await adapter.refresh();
			expect(result[0]?.status).toBe('abandoned');
		});

		test('不匹配路径默认 → draft', async () => {
			addFile(vault, '20-创作/其他/未知.md');
			const result = await adapter.refresh();
			expect(result[0]?.status).toBe('draft');
		});

		test('review 状态不存在于路径映射中', async () => {
			addFile(vault, '20-创作/审核/待定.md');
			const result = await adapter.refresh();
			expect(result[0]?.status).toBe('draft'); // fallback
		});
	});

	describe('extractTitle() — 标题提取', () => {
		test('frontmatter 有 title 则使用', async () => {
			addFile(vault, '20-创作/已发布/N01-测试.md');
			setCache(metadataCache, '20-创作/已发布/N01-测试.md', { title: '自定义标题' });
			const result = await adapter.refresh();
			expect(result[0]?.title).toBe('自定义标题');
		});

		test('frontmatter 无 title 则用文件名', async () => {
			addFile(vault, '20-创作/已发布/N01-测试.md');
			setCache(metadataCache, '20-创作/已发布/N01-测试.md', { date: '2026-01-01' });
			const result = await adapter.refresh();
			expect(result[0]?.title).toBe('N01-测试');
		});
	});

	describe('extractPlatform() — 平台识别', () => {
		test('tags 含"公众号" → wechat', async () => {
			addFile(vault, '20-创作/已发布/N01-测试.md');
			setCache(metadataCache, '20-创作/已发布/N01-测试.md', { tags: ['公众号', '原创'] });
			const result = await adapter.refresh();
			expect(result[0]?.platform).toBe('wechat');
		});

		test('tags 含"小红书" → xiaohongshu', async () => {
			addFile(vault, '20-创作/已发布/N02-测试.md');
			setCache(metadataCache, '20-创作/已发布/N02-测试.md', { tags: ['小红书'] });
			const result = await adapter.refresh();
			expect(result[0]?.platform).toBe('xiaohongshu');
		});

		test('tags 含"知乎" → zhihu', async () => {
			addFile(vault, '20-创作/已发布/N03-测试.md');
			setCache(metadataCache, '20-创作/已发布/N03-测试.md', { tags: ['知乎'] });
			const result = await adapter.refresh();
			expect(result[0]?.platform).toBe('zhihu');
		});

		test('无匹配 tag → other', async () => {
			addFile(vault, '20-创作/已发布/N04-测试.md');
			setCache(metadataCache, '20-创作/已发布/N04-测试.md', {});
			const result = await adapter.refresh();
			expect(result[0]?.platform).toBe('other');
		});
	});

	describe('数值字段：零值不被丢失', () => {
		test('readCount = 0 保留为零', async () => {
			addFile(vault, '20-创作/已发布/N01-测试.md');
			setCache(metadataCache, '20-创作/已发布/N01-测试.md', {
				title: '测试', readCount: 0, wordCount: 0, likeCount: 0,
			});
			const result = await adapter.refresh();
			expect(result[0]?.readCount).toBe(0);
			expect(result[0]?.wordCount).toBe(0);
			expect(result[0]?.likeCount).toBe(0);
		});

		test('readCount 未定义 → undefined', async () => {
			addFile(vault, '20-创作/已发布/N01-测试.md');
			setCache(metadataCache, '20-创作/已发布/N01-测试.md', { title: '测试' });
			const result = await adapter.refresh();
			expect(result[0]?.readCount).toBeUndefined();
		});
	});

	describe('getCountByStatus() — 按状态统计', () => {
		test('多篇文章统计正确', async () => {
			['20-创作/已发布/A.md', '20-创作/已发布/B.md', '20-创作/草稿/C.md'].forEach(p => addFile(vault, p));
			const result = await adapter.refresh();
			const counts = adapter.getCountByStatus();
			expect(counts.published).toBe(2);
			expect(counts.draft).toBe(1);
			expect(counts.abandoned).toBe(0);
			expect(counts.review).toBe(0);
		});
	});
});
