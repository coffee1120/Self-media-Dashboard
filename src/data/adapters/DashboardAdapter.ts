import {TFile, Vault, MetadataCache} from 'obsidian';
import {BaseAdapter} from './BaseAdapter';
import {DailyStats} from '../../types';
import {Pipeline} from '../pipeline/Pipeline';
import {Scanner} from '../pipeline/Scanner';
import {Extractor} from '../pipeline/Extractor';
import {DailyStatsMapper} from '../pipeline/Mapper';
import {FileIndex} from '../../data-index/FileIndex';

export class DashboardAdapter extends BaseAdapter<DailyStats> {
	private statsDir = '30-数据看板/昨日数据/';
	private pipeline: Pipeline;
	private statsMapper = new DailyStatsMapper();

	constructor(vault: Vault, metadataCache: MetadataCache, fileIndex?: FileIndex) {
		super(vault, metadataCache, fileIndex);
		this.pipeline = new Pipeline(
			new Scanner(() => this.vault.getMarkdownFiles()),
			new Extractor((file) => this.metadataCache.getFileCache(file)),
		);
	}

	getSourceName(): string {
		return 'DashboardAdapter';
	}

	async loadData(): Promise<DailyStats[]> {
		return this.pipeline.process<DailyStats | null>(this.statsDir, (file, fm) => {
			return this.statsMapper.toDailyStats({
				date: file.basename,
				filePath: file.path,
				frontmatter: fm,
			});
		}).filter((s): s is DailyStats => s !== null)
			.sort((a, b) => b.date.localeCompare(a.date));
	}

	getRecentDays(days: number): DailyStats[] {
		const all = this.getData();
		if (all.length === 0) return [];
		// 从最近一天往前取 days 个日历日
		const latest = new Date(all[0]!.date);
		const cutoff = new Date(latest);
		cutoff.setDate(cutoff.getDate() - days + 1);
		const cutoffStr = cutoff.toISOString().split('T')[0] ?? '';
		return all.filter(s => s.date >= cutoffStr);
	}

	getLatest(): DailyStats | null {
		return this.getData()[0] ?? null;
	}

	getStatsByDate(date: string): DailyStats | undefined {
		return this.getData().find(s => s.date === date);
	}
}
