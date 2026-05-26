// 插件常量定义

export const VIEW_TYPE_DASHBOARD = 'self-media-dashboard';

export const PLUGIN_NAME = 'Self-media Dashboard';

// 默认数据目录配置
export const DEFAULT_DATA_DIRECTORIES = {
	knowledge: '10-知识库',
	content: '20-创作',
	dashboard: '30-数据看板',
	asset: '40-素材库',
	review: '50-复盘'
};

// 模块 ID
export const MODULE_IDS = {
	contentCreator: 'content-creator',
	dashboard: 'dashboard',
	review: 'review',
	knowledge: 'knowledge',
	asset: 'asset'
} as const;
