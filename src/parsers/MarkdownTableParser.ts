export interface TableRow {
	[key: string]: string;
}

export interface ParsedTable {
	headers: string[];
	rows: TableRow[];
}

export class MarkdownTableParser {
	/**
	 * 从 Markdown 文本中提取表格数据。
	 * 查找以 | 开头的行序列，识别表头、分隔行和数据行。
	 */
	static parse(markdown: string): ParsedTable | null {
		const lines = markdown.split('\n');
		const tableLines: string[] = [];

		let inTable = false;
		for (const line of lines) {
			if (line.trim().startsWith('|')) {
				tableLines.push(line.trim());
				inTable = true;
			} else if (inTable) {
				// 表格结束后，停止收集
				break;
			}
		}

		if (tableLines.length < 2) return null;

		const parsedHeaders = this.parseRow(tableLines[0]!);
		if (!parsedHeaders || parsedHeaders.length === 0) return null;
		const headers = parsedHeaders.map(h => h.trim());

		// 跳过分隔行（第2行），从第3行开始解析数据
		const dataLines = tableLines.slice(2);
		const rows = dataLines
			.map(line => {
				const cells = this.parseRow(line);
				if (!cells || cells.length !== headers.length) return null;
				const row: TableRow = {};
				headers.forEach((h, i) => {
					row[h] = (cells[i] ?? '').trim();
				});
				return row;
			})
			.filter((r): r is TableRow => r !== null);

		return {headers, rows};
	}

	/**
	 * 从 Markdown 文本中提取所有表格
	 */
	static parseAll(markdown: string): ParsedTable[] {
		const lines = markdown.split('\n');
		const tables: ParsedTable[] = [];
		let i = 0;

		while (i < lines.length) {
			const line = lines[i]!;
			if (line.trim().startsWith('|')) {
				const tableLines: string[] = [];
				while (i < lines.length) {
					const cline = lines[i]!;
					if (!cline.trim().startsWith('|')) break;
					tableLines.push(cline.trim());
					i++;
				}
				if (tableLines.length >= 2) {
					const parsed = this.parse(tableLines.join('\n'));
					if (parsed) tables.push(parsed);
				}
			} else {
				i++;
			}
		}

		return tables;
	}

	private static parseRow(line: string): string[] | null {
		const trimmed = line.trim();
		if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;

		return trimmed
			.split('|')
			.slice(1, -1) // 去掉首尾的空元素
			.map(cell => cell.trim());
	}
}
