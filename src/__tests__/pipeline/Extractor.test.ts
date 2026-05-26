import { Extractor } from '../../data/pipeline/Extractor';
import { TFile } from 'obsidian';

function createFile(path: string, basename?: string): TFile {
	const f = new TFile();
	(f as any).path = path;
	(f as any).basename = basename ?? path.split('/').pop()?.replace('.md', '') ?? '';
	(f as any).stat = { ctime: 1715000000000, mtime: 1715000000000 };
	return f;
}

const CONTENT_DIRS = [
	{ prefix: '20-创作/已发布/', status: 'published' as const },
	{ prefix: '20-创作/草稿/', status: 'draft' as const },
	{ prefix: '20-创作/废弃/', status: 'abandoned' as const },
];

describe('Extractor', () => {
	let extractor: Extractor;

	beforeEach(() => {
		extractor = new Extractor(() => null);
	});

	describe('detectStatus', () => {
		test('已发布路径 → published', () => {
			expect(extractor.detectStatus('20-创作/已发布/N01.md', CONTENT_DIRS)).toBe('published');
		});
		test('草稿路径 → draft', () => {
			expect(extractor.detectStatus('20-创作/草稿/test.md', CONTENT_DIRS)).toBe('draft');
		});
		test('废弃路径 → abandoned', () => {
			expect(extractor.detectStatus('20-创作/废弃/old.md', CONTENT_DIRS)).toBe('abandoned');
		});
		test('不匹配 → draft fallback', () => {
			expect(extractor.detectStatus('其他目录/file.md', CONTENT_DIRS)).toBe('draft');
		});
	});

	describe('extractTitle', () => {
		test('frontmatter 有 title 优先', () => {
			expect(extractor.extractTitle({ title: '自定义标题' }, '文件名')).toBe('自定义标题');
		});
		test('无 title → fallback 文件名', () => {
			expect(extractor.extractTitle({ date: '2026-01-01' }, '文件名')).toBe('文件名');
		});
		test('title 非字符串 → fallback', () => {
			expect(extractor.extractTitle({ title: 123 }, '文件名')).toBe('文件名');
		});
	});

	describe('extractPlatform', () => {
		test('公众号 → wechat', () => {
			expect(extractor.extractPlatform({ tags: ['公众号', '原创'] })).toBe('wechat');
		});
		test('小红书 → xiaohongshu', () => {
			expect(extractor.extractPlatform({ tags: ['小红书'] })).toBe('xiaohongshu');
		});
		test('知乎 → zhihu', () => {
			expect(extractor.extractPlatform({ tags: ['知乎'] })).toBe('zhihu');
		});
		test('无匹配 → other', () => {
			expect(extractor.extractPlatform({})).toBe('other');
		});
		test('tags 非数组 → other', () => {
			expect(extractor.extractPlatform({ tags: '公众号' })).toBe('other');
		});
	});

	describe('extractDate', () => {
		test('frontmatter.date 优先', () => {
			expect(extractor.extractDate({ date: '2026-05-01' }, 0)).toBe('2026-05-01');
		});
		test('再取 publishDate', () => {
			expect(extractor.extractDate({ publishDate: '2026-05-02' }, 0)).toBe('2026-05-02');
		});
		test('最后回退到 ctime', () => {
			const ctime = new Date('2026-05-03').getTime();
			expect(extractor.extractDate({}, ctime)).toBe('2026-05-03');
		});
	});

	describe('getOptionalNumber（零值保留）', () => {
		test('零值保留', () => {
			expect(extractor.getOptionalNumber({ readCount: 0 }, 'readCount')).toBe(0);
		});
		test('undefined 返回 undefined', () => {
			expect(extractor.getOptionalNumber({}, 'readCount')).toBeUndefined();
		});
		test('正常值返回', () => {
			expect(extractor.getOptionalNumber({ readCount: 150 }, 'readCount')).toBe(150);
		});
	});
});
