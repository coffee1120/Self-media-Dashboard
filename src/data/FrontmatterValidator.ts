import {Notice} from 'obsidian';

interface SchemaField {
	name: string;
	required: boolean;
	type: 'string' | 'number' | 'string[]';
}

const SCHEMAS: Record<string, SchemaField[]> = {
	'20-创作/已发布/': [
		{name: 'title', required: true, type: 'string'},
		{name: 'publishDate', required: true, type: 'string'},
		{name: 'readCount', required: false, type: 'number'},
		{name: 'shareCount', required: false, type: 'number'},
		{name: 'wordCount', required: false, type: 'number'},
		{name: 'tags', required: false, type: 'string[]'},
	],
	'20-创作/草稿/': [
		{name: 'title', required: true, type: 'string'},
		{name: 'tags', required: false, type: 'string[]'},
	],
	'20-创作/废弃/': [
		{name: 'title', required: true, type: 'string'},
		{name: 'tags', required: false, type: 'string[]'},
	],
	'30-数据看板/昨日数据/': [
		{name: 'date', required: true, type: 'string'},
		{name: 'totalFans', required: true, type: 'number'},
		{name: 'newFollowers', required: true, type: 'number'},
		{name: 'readCount', required: true, type: 'number'},
		{name: 'shareCount', required: true, type: 'number'},
	],
};

export interface ValidationIssue {
	filePath: string;
	field: string;
	message: string;
}

export function validateFrontmatter(
	path: string,
	frontmatter: Record<string, unknown> | null,
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	const schema = Object.entries(SCHEMAS).find(([prefix]) =>
		path.startsWith(prefix)
	);
	if (!schema) return issues;

	if (!frontmatter) {
		issues.push({filePath: path, field: '(all)', message: '缺少 frontmatter'});
		return issues;
	}

	for (const field of schema[1]) {
		const value = frontmatter[field.name];
		if (field.required && (value === undefined || value === null || value === '')) {
			issues.push({filePath: path, field: field.name, message: `缺少必填字段: ${field.name}`});
			continue;
		}
		if (value !== undefined && value !== null && value !== '') {
			if (field.type === 'number' && typeof value !== 'number') {
				issues.push({filePath: path, field: field.name, message: `${field.name} 应为数字，实际为 ${typeof value}`});
			}
			if (field.type === 'string' && typeof value !== 'string') {
				issues.push({filePath: path, field: field.name, message: `${field.name} 应为字符串，实际为 ${typeof value}`});
			}
		}
	}

	return issues;
}

export function reportValidationIssues(issues: ValidationIssue[]): void {
	if (issues.length === 0) return;
	const paths = [...new Set(issues.map(i => i.filePath))];
	if (paths.length <= 3) {
		for (const issue of issues) {
			console.warn(`[Self-media Dashboard] ${issue.filePath}: ${issue.message}`);
		}
		new Notice(`⚠️ 发现 ${issues.length} 个数据格式问题，详见控制台`);
	} else {
		console.warn(`[Self-media Dashboard] 发现 ${issues.length} 个数据格式问题（${paths.length} 个文件）:`);
		for (const issue of issues) {
			console.warn(`  ${issue.filePath}: ${issue.message}`);
		}
		new Notice(`⚠️ 发现 ${issues.length} 个数据格式问题（${paths.length} 个文件），详见控制台`);
	}
}
