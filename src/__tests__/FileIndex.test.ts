import { TFile } from 'obsidian';
import { FileIndex } from '../data-index/FileIndex';

function makeFile(path: string, mtime: number): TFile {
	const f = new TFile();
	(f as any).path = path;
	(f as any).stat = { ctime: mtime, mtime };
	return f;
}

describe('FileIndex', () => {
	let index: FileIndex;

	beforeEach(() => {
		index = new FileIndex();
	});

	test('新文件 → 过期（需要重解析）', () => {
		const stale = index.getStaleFiles([makeFile('test.md', 100)]);
		expect(stale).toHaveLength(1);
	});

	test('markFresh 后文件 → 不过期', () => {
		const file = makeFile('test.md', 100);
		index.markFresh([file]);
		const stale = index.getStaleFiles([file]);
		expect(stale).toHaveLength(0);
	});

	test('mtime 变化后文件 → 过期', () => {
		const file = makeFile('test.md', 100);
		index.markFresh([file]);
		(file as any).stat.mtime = 200;
		const stale = index.getStaleFiles([file]);
		expect(stale).toHaveLength(1);
	});

	test('invalidate 后文件 → 过期', () => {
		const file = makeFile('test.md', 100);
		index.markFresh([file]);
		index.invalidate('test.md');
		const stale = index.getStaleFiles([file]);
		expect(stale).toHaveLength(1);
	});

	test('reset 后所有文件都过期', () => {
		index.markFresh([makeFile('a.md', 100), makeFile('b.md', 200)]);
		index.reset();
		expect(index.size).toBe(0);
	});

	test('混合新旧文件：只返回过期的', () => {
		const freshFile = makeFile('fresh.md', 100);
		const staleFile = makeFile('stale.md', 200);
		index.markFresh([freshFile]);
		// staleFile 没有标记过，所以过期
		const stale = index.getStaleFiles([freshFile, staleFile]);
		expect(stale).toHaveLength(1);
		expect(stale[0]?.path).toBe('stale.md');
	});
});
