import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

// Helper function to sleep without using restricted globals
// Uses Promise.resolve() chaining for non-blocking async delay
async function sleep(ms: number): Promise<void> {
	const start = Date.now();
	while (Date.now() - start < ms) {
		// Yield control back to event loop using Promise microtask
		await Promise.resolve();
	}
}

interface ISemaphoreData {
	count: number;
	initialCount: number;
	createdAt: number;
}

// Global semaphore store shared across all workflow executions
// Using a singleton pattern to ensure persistence
class SemaphoreStore {
	private static instance: SemaphoreStore;
	private store: Map<string, ISemaphoreData>;

	private constructor() {
		this.store = new Map<string, ISemaphoreData>();
	}

	static getInstance(): SemaphoreStore {
		if (!SemaphoreStore.instance) {
			SemaphoreStore.instance = new SemaphoreStore();
		}
		return SemaphoreStore.instance;
	}

	get(id: string): ISemaphoreData | undefined {
		return this.store.get(id);
	}

	set(id: string, data: ISemaphoreData): void {
		this.store.set(id, data);
	}

	has(id: string): boolean {
		return this.store.has(id);
	}

	delete(id: string): boolean {
		return this.store.delete(id);
	}

	getAll(): Map<string, ISemaphoreData> {
		return this.store;
	}
}

export class Semaphore implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Semaphore',
		name: 'semaphore',
		icon: 'file:semaphore.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}} {{$json["currentCount"] !== undefined ? "🔢 Counter: " + $json["currentCount"] + " / " + $json["initialCount"] : ""}}',
		description: 'Manage semaphore counters for workflow synchronization',
		defaults: {
			name: 'Semaphore',
		},
		inputs: ['main'],
		outputs: ['main'],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Create',
						value: 'create',
						description: 'Create a new semaphore with initial count',
						action: 'Create a semaphore',
					},
					{
						name: 'Wait',
						value: 'wait',
						description: 'Wait for semaphore counter to reach zero',
						action: 'Wait for semaphore',
					},
					{
						name: 'Decrement',
						value: 'decrement',
						description: 'Decrease the semaphore counter by 1',
						action: 'Decrement semaphore',
					},
					{
						name: 'Get Status',
						value: 'getStatus',
						description: 'Get current semaphore counter value',
						action: 'Get semaphore status',
					},
					{
						name: 'Reset',
						value: 'reset',
						description: 'Reset or delete a semaphore',
						action: 'Reset semaphore',
					},
				],
				default: 'create',
			},
			{
				displayName: 'Semaphore ID',
				name: 'semaphoreId',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'my-semaphore-id',
				description: 'Unique identifier for this semaphore',
			},
			{
				displayName: 'Initial Count',
				name: 'initialCount',
				type: 'number',
				displayOptions: {
					show: {
						operation: ['create'],
					},
				},
				default: 1,
				required: true,
				description: 'Initial counter value for the semaphore',
				typeOptions: {
					minValue: 0,
				},
			},
			{
				displayName: 'Wait Timeout (Seconds)',
				name: 'waitTimeout',
				type: 'number',
				displayOptions: {
					show: {
						operation: ['wait'],
					},
				},
				default: 300,
				description: 'Maximum time to wait for semaphore to reach zero (0 = no timeout)',
				typeOptions: {
					minValue: 0,
				},
			},
			{
				displayName: 'Wait Interval (Ms)',
				name: 'waitInterval',
				type: 'number',
				displayOptions: {
					show: {
						operation: ['wait'],
					},
				},
				default: 1000,
				description: 'Interval between checks in milliseconds',
				typeOptions: {
					minValue: 100,
				},
			},
			{
				displayName: 'Wait for Creation',
				name: 'waitForCreation',
				type: 'boolean',
				displayOptions: {
					show: {
						operation: ['wait'],
					},
				},
				default: true,
				description: 'Whether to wait for the semaphore to be created if it does not exist yet. If false, will throw an error immediately if semaphore does not exist.',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const operation = this.getNodeParameter('operation', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				const semaphoreId = this.getNodeParameter('semaphoreId', i) as string;

				if (!semaphoreId) {
					throw new NodeOperationError(this.getNode(), 'Semaphore ID is required', {
						itemIndex: i,
					});
				}

				let result: any = {};

				switch (operation) {
					case 'create': {
						const initialCount = this.getNodeParameter('initialCount', i) as number;

						if (initialCount < 0) {
							throw new NodeOperationError(
								this.getNode(),
								'Initial count must be non-negative',
								{ itemIndex: i },
							);
						}

						const semaphoreData: ISemaphoreData = {
							count: initialCount,
							initialCount,
							createdAt: Date.now(),
						};

						SemaphoreStore.getInstance().set(semaphoreId, semaphoreData);

						const counterBar = '█'.repeat(Math.min(initialCount, 20));
						this.sendMessageToUI(
							`🎯 Semaphore '${semaphoreId}' created | Counter: [${initialCount}] ${counterBar}`,
						);

						result = {
							semaphoreId,
							operation: 'create',
							currentCount: initialCount,
							initialCount,
							status: 'created',
							message: `Semaphore created with initial count: ${initialCount}`,
							counterDisplay: `[${initialCount}]`,
							counterBar: counterBar,
							progress: `${initialCount}/${initialCount}`,
						};
						break;
					}

					case 'wait': {
						const waitTimeout = this.getNodeParameter('waitTimeout', i) as number;
						const waitInterval = this.getNodeParameter('waitInterval', i) as number;
						const waitForCreation = this.getNodeParameter('waitForCreation', i) as boolean;

						const startTime = Date.now();
						const timeoutMs = waitTimeout * 1000;

						// Wait for semaphore to be created if it doesn't exist
						let semaphore = SemaphoreStore.getInstance().get(semaphoreId);

						if (!semaphore && waitForCreation) {
							this.sendMessageToUI(
								`⏳ Waiting for semaphore '${semaphoreId}' to be created...`,
							);

							while (!semaphore) {
								if (waitTimeout > 0 && Date.now() - startTime > timeoutMs) {
									throw new NodeOperationError(
										this.getNode(),
										`Wait timeout exceeded. Semaphore '${semaphoreId}' was never created.`,
										{ itemIndex: i },
									);
								}

								await sleep(waitInterval);
								semaphore = SemaphoreStore.getInstance().get(semaphoreId);
							}

							this.sendMessageToUI(
								`✅ Semaphore '${semaphoreId}' found! Starting to wait for zero...`,
							);
						} else if (!semaphore && !waitForCreation) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist. Create it first or enable 'Wait for Creation'.`,
								{ itemIndex: i },
							);
						}

						// Now wait for the counter to reach zero
						while (semaphore!.count > 0) {
							if (waitTimeout > 0 && Date.now() - startTime > timeoutMs) {
								throw new NodeOperationError(
									this.getNode(),
									`Wait timeout exceeded for semaphore '${semaphoreId}'. Current count: ${semaphore!.count}`,
									{ itemIndex: i },
								);
							}

							const counterBar = '█'.repeat(Math.min(semaphore!.count, 20));
							const emptyBar = '░'.repeat(Math.min(Math.max(0, semaphore!.initialCount - semaphore!.count), 20));
							this.sendMessageToUI(
								`⏳ Waiting for semaphore '${semaphoreId}' | Counter: [${semaphore!.count}] ${counterBar}${emptyBar}`,
							);

							await sleep(waitInterval);
						}

						this.sendMessageToUI(
							`✅ Semaphore '${semaphoreId}' reached zero | Counter: [0] - Continuing execution`,
						);

						result = {
							semaphoreId,
							operation: 'wait',
							currentCount: 0,
							initialCount: semaphore!.initialCount,
							status: 'completed',
							message: 'Semaphore counter reached zero',
							waitedTime: Date.now() - startTime,
							counterDisplay: '✅ [0]',
							counterBar: '░'.repeat(Math.min(semaphore!.initialCount, 20)),
							progress: `0/${semaphore!.initialCount}`,
						};
						break;
					}

					case 'decrement': {
						const semaphore = SemaphoreStore.getInstance().get(semaphoreId);

						if (!semaphore) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist. Create it first.`,
								{ itemIndex: i },
							);
						}

						const previousCount = semaphore.count;

						if (semaphore.count > 0) {
							semaphore.count -= 1;
						}

						const countEmoji = semaphore.count === 0 ? '✅' : '🔵';
						const counterBar = '█'.repeat(Math.min(semaphore.count, 20));
						const emptyBar = '░'.repeat(Math.min(Math.max(0, semaphore.initialCount - semaphore.count), 20));

						if (previousCount > 0 && semaphore.count < previousCount) {
							this.sendMessageToUI(
								`⬇️  Semaphore '${semaphoreId}' decremented | Counter: [${previousCount}] → [${semaphore.count}] ${counterBar}${emptyBar}`,
							);
						} else {
							this.sendMessageToUI(
								`⚠️  Semaphore '${semaphoreId}' already at zero | Counter: [0] ${emptyBar}`,
							);
						}

						result = {
							semaphoreId,
							operation: 'decrement',
							currentCount: semaphore.count,
							initialCount: semaphore.initialCount,
							previousCount,
							status: semaphore.count === 0 ? 'zero' : 'active',
							message: `Semaphore decremented to ${semaphore.count}`,
							counterDisplay: `${countEmoji} [${semaphore.count}]`,
							counterBar: counterBar + emptyBar,
							progress: `${semaphore.count}/${semaphore.initialCount}`,
						};
						break;
					}

					case 'getStatus': {
						const semaphore = SemaphoreStore.getInstance().get(semaphoreId);

						if (!semaphore) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist.`,
								{ itemIndex: i },
							);
						}

						const countEmoji = semaphore.count === 0 ? '✅' : '🔵';
						const counterBar = '█'.repeat(Math.min(semaphore.count, 20));
						const emptyBar = '░'.repeat(Math.min(Math.max(0, semaphore.initialCount - semaphore.count), 20));

						this.sendMessageToUI(
							`📊 Status: '${semaphoreId}' | Counter: [${semaphore.count}] ${counterBar}${emptyBar}`,
						);

						result = {
							semaphoreId,
							operation: 'getStatus',
							currentCount: semaphore.count,
							initialCount: semaphore.initialCount,
							status: semaphore.count === 0 ? 'zero' : 'active',
							createdAt: new Date(semaphore.createdAt).toISOString(),
							counterDisplay: `${countEmoji} [${semaphore.count}]`,
							counterBar: counterBar + emptyBar,
							progress: `${semaphore.count}/${semaphore.initialCount}`,
						};
						break;
					}

					case 'reset': {
						const semaphore = SemaphoreStore.getInstance().get(semaphoreId);

												if (!semaphore) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist. Create it first.`,
								{ itemIndex: i },
							);
						}

						semaphore.count = 0;

						this.sendMessageToUI(`🗑️  Semaphore '${semaphoreId}' has been reset | Final Counter: [${semaphore.count}]`);

						result = {
							semaphoreId,
							operation: 'reset',
							status: 'reset',
							message: 'Semaphore has been reset/deleted',
							currentCount: semaphore.count,
							initialCount: semaphore.initialCount,
							counterDisplay: '🗑️ [DELETED]',
						};
						break;
					}

					default:
						throw new NodeOperationError(
							this.getNode(),
							`Unknown operation: ${operation}`,
							{ itemIndex: i },
						);
				}

				const executionData = this.helpers.constructExecutionMetaData(
					[{ json: result }],
					{ itemData: { item: i } },
				);

				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					const errorMessage = error instanceof Error ? error.message : 'Unknown error';
					returnData.push({
						json: {
							error: errorMessage,
						},
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
