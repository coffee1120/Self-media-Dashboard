import {TFile, Vault, MetadataCache} from 'obsidian';
import {BaseAdapter} from './BaseAdapter';
import {Topic, TopicStatus} from '../../types';
import {MarkdownTableParser, TableRow} from '../../parsers/MarkdownTableParser';
import {FileIndex} from '../../data-index/FileIndex';

const EMOJI_STATUS_MAP: Record<string, TopicStatus> = {
	'🟢': 'pending',
	'🟡': 'writing',
	'🔵': 'scheduled',
	'✅': 'published',
	'❌': 'abandoned',
};

const STATUS_LABEL_MAP: Record<string, string> = {
	'待写': 'pending',
	'写作中': 'writing',
	'已排期': 'scheduled',
	'已发布': 'published',
	'已放弃': 'abandoned',
};

function parseStatus(cell: string): TopicStatus {
	const trimmed = cell.trim();
	for (const [emoji, status] of Object.entries(EMOJI_STATUS_MAP)) {
		if (trimmed.startsWith(emoji)) return status;
	}
	for (const entry of Object.entries(STATUS_LABEL_MAP)) {
		if (trimmed.includes(entry[0])) return entry[1] as TopicStatus;
	}
	return 'pending' as TopicStatus;
}

function parsePriority(cell: string): 1 | 2 | 3 | 4 | 5 {
	const match = cell.match(/★/g);
	const n = match ? match.length : 3;
	if (n >= 1 && n <= 5) return n as 1 | 2 | 3 | 4 | 5;
	return 3;
}

export class KnowledgeAdapter extends BaseAdapter<Topic> {
	private knowledgeFile = '10-知识库/选题库.md';

	getSourceName(): string {
		return 'KnowledgeAdapter';
	}

	async loadData(): Promise<Topic[]> {
		const file = this.getFileByPath(this.knowledgeFile);
		if (!file) return [];

		const content = await this.vault.read(file);
		const tables = MarkdownTableParser.parseAll(content);

		// 找选题相关的表（包含"序号""选题""状态"三列）
		const topicTables = tables.filter(t =>
			t.headers.some(h => h.includes('序号')) &&
			t.headers.some(h => h.includes('选题')) &&
			t.headers.some(h => h.includes('状态'))
		);

		const topics: Topic[] = [];
		for (const table of topicTables) {
			for (const row of table.rows) {
				const topic = this.rowToTopic(row);
				if (topic) topics.push(topic);
			}
		}

		// 去重
		const seen = new Set<number>();
		return topics.filter(t => {
			if (seen.has(t.id)) return false;
			seen.add(t.id);
			return true;
		});
	}

	private rowToTopic(row: TableRow): Topic | null {
		const idStr = this.getCell(row, '序号');
		const title = this.getCell(row, '选题');
		if (!idStr || !title) return null;

		const id = parseInt(idStr);
		if (isNaN(id)) return null;

		const statusCell = this.getCell(row, '状态');

		return {
			id,
			title,
			headline: this.getCell(row, '标题'),
			priority: parsePriority(this.getCell(row, '推荐度')) as 1 | 2 | 3 | 4 | 5,
			status: parseStatus(statusCell),
			reason: this.getCell(row, '理由'),
			materials: this.parseMaterials(this.getCell(row, '可用素材')),
			relatedArticleId: undefined,
		};
	}

	private getCell(row: TableRow, key: string): string {
		for (const [k, v] of Object.entries(row)) {
			if (k.includes(key) || key.includes(k)) return v;
		}
		return '';
	}

	private parseMaterials(cell: string): string[] {
		if (!cell) return [];
		return cell
			.split(/[,，、]/)
			.map(s => s.trim())
			.filter(Boolean);
	}

	private getFileByPath(path: string): TFile | null {
		const files = this.vault.getMarkdownFiles();
		return files.find(f => f.path === path) ?? null;
	}

	getTopicsByStatus(): Record<TopicStatus, Topic[]> {
		const result: Record<TopicStatus, Topic[]> = {
			pending: [], writing: [], scheduled: [], published: [], abandoned: []
		};
		for (const t of this.cache ?? []) {
			result[t.status].push(t);
		}
		return result;
	}

	getActiveTopics(): Topic[] {
		return (this.cache ?? []).filter(t => t.status !== 'abandoned');
	}
}
