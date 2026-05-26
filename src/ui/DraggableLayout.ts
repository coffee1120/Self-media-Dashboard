import {BaseModule} from '../modules/BaseModule';
import {ModuleConfig} from '../types';

interface LayoutOptions {
	columns: number;
	gap: number;
	onLayoutChange: (modules: ModuleConfig[]) => void;
}

export class DraggableLayout {
	private containerEl: HTMLElement;
	private modules: BaseModule[] = [];
	private options: LayoutOptions;
	private currentConfigs: ModuleConfig[] = [];
	private dragIndex: number | null = null;

	constructor(containerEl: HTMLElement, options: LayoutOptions) {
		this.containerEl = containerEl;
		this.options = options;
		this.containerEl.addClass('smd-layout');
		this.renderGrid();
	}

	async setModules(modules: BaseModule[], configs: ModuleConfig[]): Promise<void> {
		this.modules = modules;
		this.currentConfigs = configs;
		await this.renderAll();
	}

	private renderGrid(): void {
		this.containerEl.style.display = 'grid';
		this.containerEl.style.gridTemplateColumns = `repeat(${this.options.columns}, 1fr)`;
		this.containerEl.style.gap = `${this.options.gap}px`;
	}

	private async renderAll(): Promise<void> {
		this.containerEl.empty();

		const sorted = [...this.currentConfigs]
			.filter(c => c.visible)
			.sort((a, b) => a.position - b.position);

		for (const config of sorted) {
			const module = this.modules.find(m => m.getId() === config.id);
			if (!module) continue;

			const card = await this.createCard(module, config);
			this.containerEl.appendChild(card);
		}
	}

	private async createCard(module: BaseModule, config: ModuleConfig): Promise<HTMLElement> {
		const card = document.createElement('div');
		card.addClass('smd-module-card');
		card.dataset.moduleId = module.getId();
		card.dataset.index = String(config.position);

		// 根据 size 设置样式
		if (config.size === 'large') {
			card.style.gridColumn = 'span 2';
		} else if (config.size === 'full') {
			card.style.gridColumn = '1 / -1';
		}

		// 标题栏（拖拽手柄）
		const header = card.createDiv({cls: 'smd-module-header'});
		header.setAttribute('draggable', 'true');
		this.setupDragEvents(header, card);

		const icon = header.createSpan({cls: 'smd-module-icon'});
		icon.setText(module.getIcon());

		header.createSpan({text: module.getTitle(), cls: 'smd-module-title'});

		// 操作按钮
		const actions = header.createDiv({cls: 'smd-module-actions'});
		const refreshBtn = actions.createEl('button', {cls: 'smd-module-btn clickable-icon'});
		refreshBtn.innerHTML = '↻';
		refreshBtn.addEventListener('click', (e) => {
			e.stopPropagation();
			module.refresh();
		});

		// 内容区
		const body = card.createDiv({cls: 'smd-module-body'});
		await module.render(body);

		return card;
	}

	private setupDragEvents(handle: HTMLElement, card: HTMLElement): void {
		handle.addEventListener('dragstart', (e) => {
			this.dragIndex = Number(card.dataset.index);
			card.addClass('smd-module-dragging');
			e.dataTransfer?.setData('text/plain', String(this.dragIndex));
		});

		handle.addEventListener('dragend', () => {
			this.dragIndex = null;
			this.containerEl.querySelectorAll('.smd-module-card').forEach(el => {
				el.removeClass('smd-module-dragging');
				el.removeClass('smd-module-drop-target');
			});
		});

		card.addEventListener('dragover', (e) => {
			e.preventDefault();
			if (!card.hasClass('smd-module-dragging')) {
				card.addClass('smd-module-drop-target');
			}
		});

		card.addEventListener('dragleave', () => {
			card.removeClass('smd-module-drop-target');
		});

		card.addEventListener('drop', (e) => {
			e.preventDefault();
			card.removeClass('smd-module-drop-target');

			const fromIndex = Number(e.dataTransfer?.getData('text/plain'));
			const toIndex = Number(card.dataset.index);
			if (isNaN(fromIndex) || isNaN(toIndex) || fromIndex === toIndex) return;

			this.swapPositions(fromIndex, toIndex);
		});
	}

	private async swapPositions(from: number, to: number): Promise<void> {
		const configs = [...this.currentConfigs];
		const fromConfig = configs.find(c => c.position === from);
		const toConfig = configs.find(c => c.position === to);
		if (!fromConfig || !toConfig) return;

		fromConfig.position = to;
		toConfig.position = from;

		this.currentConfigs = configs;
		this.options.onLayoutChange(this.currentConfigs);
		await this.renderAll();
	}

	async updateColumns(columns: number): Promise<void> {
		this.options.columns = columns;
		this.renderGrid();
		await this.renderAll();
	}

	destroy(): void {
		this.containerEl.empty();
	}
}
