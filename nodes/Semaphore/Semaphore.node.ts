import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

interface ISemaphoreData {
	count: number;
	initialCount: number;
	createdAt: number;
}

const semaphoreStore = new Map<string, ISemaphoreData>();

export class Semaphore implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Semaphore',
		name: 'semaphore',
		icon: 'file:semaphore.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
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
					numberStepSize: 1,
				},
			},
			{
				displayName: 'Wait Timeout (seconds)',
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
					numberStepSize: 1,
				},
			},
			{
				displayName: 'Wait Interval (ms)',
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
					numberStepSize: 100,
				},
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

						semaphoreStore.set(semaphoreId, semaphoreData);

						this.sendMessageToUI(
							`Semaphore '${semaphoreId}' created with count: ${initialCount}`,
						);

						result = {
							semaphoreId,
							operation: 'create',
							currentCount: initialCount,
							initialCount,
							status: 'created',
							message: `Semaphore created with initial count: ${initialCount}`,
						};
						break;
					}

					case 'wait': {
						const waitTimeout = this.getNodeParameter('waitTimeout', i) as number;
						const waitInterval = this.getNodeParameter('waitInterval', i) as number;

						const semaphore = semaphoreStore.get(semaphoreId);

						if (!semaphore) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist. Create it first.`,
								{ itemIndex: i },
							);
						}

						const startTime = Date.now();
						const timeoutMs = waitTimeout * 1000;

						while (semaphore.count > 0) {
							if (waitTimeout > 0 && Date.now() - startTime > timeoutMs) {
								throw new NodeOperationError(
									this.getNode(),
									`Wait timeout exceeded for semaphore '${semaphoreId}'. Current count: ${semaphore.count}`,
									{ itemIndex: i },
								);
							}

							this.sendMessageToUI(
								`Waiting for semaphore '${semaphoreId}' (current count: ${semaphore.count})`,
							);

							await new Promise((resolve) => setTimeout(resolve, waitInterval));
						}

						this.sendMessageToUI(
							`Semaphore '${semaphoreId}' reached zero. Continuing execution.`,
						);

						result = {
							semaphoreId,
							operation: 'wait',
							currentCount: 0,
							initialCount: semaphore.initialCount,
							status: 'completed',
							message: 'Semaphore counter reached zero',
							waitedTime: Date.now() - startTime,
						};
						break;
					}

					case 'decrement': {
						const semaphore = semaphoreStore.get(semaphoreId);

						if (!semaphore) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist. Create it first.`,
								{ itemIndex: i },
							);
						}

						if (semaphore.count > 0) {
							semaphore.count -= 1;
							this.sendMessageToUI(
								`Semaphore '${semaphoreId}' decremented. Current count: ${semaphore.count}`,
							);
						} else {
							this.sendMessageToUI(
								`Semaphore '${semaphoreId}' already at zero. No decrement.`,
							);
						}

						result = {
							semaphoreId,
							operation: 'decrement',
							currentCount: semaphore.count,
							initialCount: semaphore.initialCount,
							status: semaphore.count === 0 ? 'zero' : 'active',
							message: `Semaphore decremented to ${semaphore.count}`,
						};
						break;
					}

					case 'getStatus': {
						const semaphore = semaphoreStore.get(semaphoreId);

						if (!semaphore) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist.`,
								{ itemIndex: i },
							);
						}

						result = {
							semaphoreId,
							operation: 'getStatus',
							currentCount: semaphore.count,
							initialCount: semaphore.initialCount,
							status: semaphore.count === 0 ? 'zero' : 'active',
							createdAt: new Date(semaphore.createdAt).toISOString(),
						};
						break;
					}

					case 'reset': {
						const existed = semaphoreStore.has(semaphoreId);

						if (!existed) {
							throw new NodeOperationError(
								this.getNode(),
								`Semaphore '${semaphoreId}' does not exist.`,
								{ itemIndex: i },
							);
						}

						semaphoreStore.delete(semaphoreId);
						this.sendMessageToUI(`Semaphore '${semaphoreId}' has been reset/deleted.`);

						result = {
							semaphoreId,
							operation: 'reset',
							status: 'deleted',
							message: 'Semaphore has been reset/deleted',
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
