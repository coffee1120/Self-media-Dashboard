import { Vault, MetadataCache } from 'obsidian';
import { KnowledgeAdapter } from '../data/adapters/KnowledgeAdapter';

function makeEnv(): { vault: Vault; metadataCache: MetadataCache } {
	const vault = new Vault();
	const metadataCache = new MetadataCache();
	return { vault, metadataCache };
}

describe('KnowledgeAdapter', () => {
	let vault: Vault;
	let metadataCache: MetadataCache;
	let adapter: KnowledgeAdapter;

	beforeEach(() => {
		const env = makeEnv();
		vault = env.vault;
		metadataCache = env.metadataCache;
		adapter = new KnowledgeAdapter(vault, metadataCache);
	});

	afterEach(() => {
		vault._clear();
		metadataCache._clear();
	});

	describe('选题库解析 — 状态映射', () => {
		async function loadWithTable(md: string): Promise<void> {
			vault._addFile('10-知识库/选题库.md', md);
			await adapter.refresh();
		}

		test('emoji 状态映射：🟢 → pending', async () => {
			await loadWithTable([
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 测试选题 | 🟢 |',
			].join('\n'));
			const topics = adapter.getActiveTopics();
			expect(topics).toHaveLength(1);
			expect(topics[0]?.status).toBe('pending');
		});

		test('emoji 状态映射：🟡 → writing', async () => {
			await loadWithTable([
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 测试选题 | 🟡 |',
			].join('\n'));
			const topics = adapter.getTopicsByStatus();
			expect(topics.writing).toHaveLength(1);
		});

		test('emoji 状态映射：✅ → published', async () => {
			await loadWithTable([
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 已发布选题 | ✅ |',
			].join('\n'));
			const topics = adapter.getTopicsByStatus();
			expect(topics.published).toHaveLength(1);
		});

		test('中文标签映射：写作中 → writing', async () => {
			await loadWithTable([
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 测试 | 写作中 |',
			].join('\n'));
			const topics = adapter.getTopicsByStatus();
			expect(topics.writing).toHaveLength(1);
		});

		test('中文标签映射：已发布 → published', async () => {
			await loadWithTable([
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 测试 | 已发布 |',
			].join('\n'));
			const topics = adapter.getTopicsByStatus();
			expect(topics.published).toHaveLength(1);
		});

		test('中文标签映射：已放弃 → abandoned', async () => {
			await loadWithTable([
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 放弃的选题 | 已放弃 |',
			].join('\n'));
			const topics = adapter.getTopicsByStatus();
			expect(topics.abandoned).toHaveLength(1);
		});

		test('未知状态 → fallback pending', async () => {
			await loadWithTable([
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 测试 | 🔴 |',
			].join('\n'));
			const topics = adapter.getTopicsByStatus();
			expect(topics.pending).toHaveLength(1);
		});
	});

	describe('优先级解析', () => {
		async function loadWithPriority(priorityCell: string): Promise<void> {
			vault._addFile('10-知识库/选题库.md', [
				'| 序号 | 选题 | 状态 | 推荐度 |',
				'|------|------|------|--------|',
				`| 1 | 测试 | 🟢 | ${priorityCell} |`,
			].join('\n'));
			await adapter.refresh();
		}

		test('5 颗星 → priority=5', async () => {
			await loadWithPriority('★★★★★');
			const topics = adapter.getActiveTopics();
			expect(topics[0]?.priority).toBe(5);
		});

		test('2 颗星 → priority=2', async () => {
			await loadWithPriority('★★');
			const topics = adapter.getActiveTopics();
			expect(topics[0]?.priority).toBe(2);
		});

		test('无星 → fallback 3', async () => {
			await loadWithPriority('无星');
			const topics = adapter.getActiveTopics();
			expect(topics[0]?.priority).toBe(3);
		});
	});

	describe('多表过滤', () => {
		test('只有包含"序号""选题""状态"三列的表才被解析（历史表无"序号"列→被跳过）', async () => {
			vault._addFile('10-知识库/选题库.md', [
				'### 选题',
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 有效选题 | 🟢 |',
				'',
				'### 历史记录',
				'| 日期 | 选题 | 标题 | 状态 | 备注 |',
				'|------|------|------|------|------|',
				'| 2026-01 | 旧选题 | 文章 | ✅ | 完成 |',
			].join('\n'));
			await adapter.refresh();
			const topics = adapter.getActiveTopics();
			expect(topics).toHaveLength(1); // 只有第一张表满足条件
			expect(topics[0]?.title).toBe('有效选题');
		});
	});

	describe('去重', () => {
		test('相同 id 只保留第一个', async () => {
			vault._addFile('10-知识库/选题库.md', [
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 选题A | 🟢 |',
				'| 1 | 选题A(重复) | 🟡 |',
			].join('\n'));
			await adapter.refresh();
			const topics = adapter.getActiveTopics();
			expect(topics).toHaveLength(1);
			expect(topics[0]?.status).toBe('pending');
		});
	});
});
