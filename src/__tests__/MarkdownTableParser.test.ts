import { MarkdownTableParser } from '../parsers/MarkdownTableParser';

describe('MarkdownTableParser', () => {
	describe('parse() 解析单个表格', () => {
		test('标准表格：表头 + 分隔行 + 数据行', () => {
			const md = [
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | AI 写作 | 🟢 |',
				'| 2 | 知识管理 | 🟡 |',
			].join('\n');
			const result = MarkdownTableParser.parse(md);
			expect(result).not.toBeNull();
			expect(result!.headers).toEqual(['序号', '选题', '状态']);
			expect(result!.rows).toHaveLength(2);
			expect(result!.rows[0]).toEqual({ '序号': '1', '选题': 'AI 写作', '状态': '🟢' });
			expect(result!.rows[1]).toEqual({ '序号': '2', '选题': '知识管理', '状态': '🟡' });
		});

		test('空表格（只有表头分隔行）返回空行数组', () => {
			const md = '| 标题 | 内容 |\n|------|------|\n';
			const result = MarkdownTableParser.parse(md);
			expect(result).not.toBeNull();
			expect(result!.headers).toEqual(['标题', '内容']);
			expect(result!.rows).toHaveLength(0);
		});

		test('表格前后有无关文本，只提取表格', () => {
			const md = [
				'一些前言文字',
				'',
				'| 日期 | 阅读量 |',
				'|------|--------|',
				'| 2026-01-01 | 100 |',
				'',
				'<!-- 注释 -->',
			].join('\n');
			const result = MarkdownTableParser.parse(md);
			expect(result).not.toBeNull();
			expect(result!.rows).toHaveLength(1);
			expect(result!.rows[0]!['阅读量']).toBe('100');
		});

		test('空输入返回 null', () => {
			expect(MarkdownTableParser.parse('')).toBeNull();
			expect(MarkdownTableParser.parse('   \n\n  ')).toBeNull();
		});

		test('无表格的行返回 null', () => {
			expect(MarkdownTableParser.parse('# 只有标题\n\n普通段落')).toBeNull();
		});

		test('单元格包含空值', () => {
			const md = [
				'| 序号 | 备注 |',
				'|------|------|',
				'| 1 | |',
				'| 2 | 普通备注 |',
			].join('\n');
			const result = MarkdownTableParser.parse(md);
			expect(result).not.toBeNull();
			expect(result!.rows[0]!['备注']).toBe('');
			expect(result!.rows[1]!['备注']).toBe('普通备注');
		});

		test('列数不匹配的数据行被过滤', () => {
			const md = [
				'| A | B | C |',
				'|---|---|---|',
				'| 1 | 2 | 3 |',
				'| 4 | 5 |',  // 少一列
				'| 6 | 7 | 8 | 9 |',  // 多一列
			].join('\n');
			const result = MarkdownTableParser.parse(md);
			expect(result).not.toBeNull();
			expect(result!.rows).toHaveLength(1); // 只有第一行合法
			expect(result!.rows[0]!['A']).toBe('1');
		});
	});

	describe('parseAll() 解析多个表格', () => {
		test('提取文档中所有表格', () => {
			const md = [
				'## 表格1',
				'| 序号 | 选题 |',
				'|------|------|',
				'| 1 | 主题A |',
				'',
				'## 表格2',
				'| 日期 | 数据 |',
				'|------|------|',
				'| 周一 | 100  |',
			].join('\n');
			const tables = MarkdownTableParser.parseAll(md);
			expect(tables).toHaveLength(2);
			expect(tables[0]!.headers).toEqual(['序号', '选题']);
			expect(tables[1]!.headers).toEqual(['日期', '数据']);
		});

		test('无表格返回空数组', () => {
			expect(MarkdownTableParser.parseAll('纯文本')).toEqual([]);
			expect(MarkdownTableParser.parseAll('')).toEqual([]);
		});

		test('历史选题记录表格只匹配"序号+选题+状态"的表格', () => {
			const md = [
				'### 当前选题',
				'| 序号 | 选题 | 状态 |',
				'|------|------|------|',
				'| 1 | 选题A | 🟢 |',
				'',
				'### 历史选题记录',
				'| 日期 | 选题 | 标题 | 状态 | 备注 |',
				'|------|------|------|------|------|',
				'| 2026-01 | 旧选题 | 文章 | ✅ | 已完成 |',
			].join('\n');
			const tables = MarkdownTableParser.parseAll(md);
			expect(tables).toHaveLength(2);
			// 验证列数不同
			expect(tables[0]!.headers).toHaveLength(3);
			expect(tables[1]!.headers).toHaveLength(5);
		});
	});
});
