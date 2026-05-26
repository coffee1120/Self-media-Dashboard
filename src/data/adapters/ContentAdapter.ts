import {TFile, Vault, MetadataCache} from 'obsidian';
import {BaseAdapter} from './BaseAdapter';
import {Article, ArticleStatus} from '../../types';
import {Pipeline} from '../pipeline/Pipeline';
import {Scanner} from '../pipeline/Scanner';
import {Extractor} from '../pipeline/Extractor';
import {ArticleMapper} from '../pipeline/Mapper';
import {FileIndex} from '../../data-index/FileIndex';

interface ContentDir {
	prefix: string;
	status: ArticleStatus;
}

const CONTENT_DIRS: ContentDir[] = [
	{prefix: '20-创作/已发布/', status: 'published'},
	{prefix: '20-创作/草稿/', status: 'draft'},
	{prefix: '20-创作/废弃/', status: 'abandoned'},
];

export class ContentAdapter extends BaseAdapter<Article> {
	private contentDir = '20-创作/';
	private pipeline: Pipeline;
	private articleMapper = new ArticleMapper();

	constructor(vault: Vault, metadataCache: MetadataCache, fileIndex?: FileIndex) {
		super(vault, metadataCache, fileIndex);
		this.pipeline = new Pipeline(
			new Scanner(() => this.vault.getMarkdownFiles()),
			new Extractor((file) => this.metadataCache.getFileCache(file)),
		);
	}

	getSourceName(): string {
		return 'ContentAdapter';
	}

	async loadData(): Promise<Article[]> {
		return this.pipeline.process<Article>(this.contentDir, (file, fm) => {
			const status = this.pipeline.extractor.detectStatus(file.path, CONTENT_DIRS);
			const platform = this.pipeline.extractor.extractPlatform(fm);
			const createdDate = this.pipeline.extractor.extractDate(fm, file.stat.ctime);

			return this.articleMapper.toArticle({
				path: file.path,
				basename: file.basename,
				frontmatter: fm,
				status,
				platform,
				createdDate,
			});
		});
	}

	getPublished(): Article[] {
		return (this.cache ?? []).filter(a => a.status === 'published');
	}

	getDrafts(): Article[] {
		return (this.cache ?? []).filter(a => a.status === 'draft');
	}

	getCountByStatus(): Record<ArticleStatus, number> {
		const counts: Record<ArticleStatus, number> = {draft: 0, review: 0, published: 0, abandoned: 0};
		for (const a of this.cache ?? []) {
			counts[a.status]++;
		}
		return counts;
	}
}
