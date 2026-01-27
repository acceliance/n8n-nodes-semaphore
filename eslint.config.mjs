import eslintPluginN8nNodes from 'eslint-plugin-n8n-nodes-base';

export default [
	{
		ignores: ['dist/**', 'node_modules/**', '*.js', '*.mjs'],
	},
	{
		files: ['**/*.ts'],
		plugins: {
			'n8n-nodes-base': eslintPluginN8nNodes,
		},
		languageOptions: {
			parser: await import('@typescript-eslint/parser'),
			parserOptions: {
				ecmaVersion: 2020,
				sourceType: 'module',
			},
		},
		rules: {
			'n8n-nodes-base/node-class-description-name-miscased': 'error',
			'n8n-nodes-base/node-dirname-against-convention': 'error',
			'n8n-nodes-base/node-param-display-name-miscased': 'error',
			'n8n-nodes-base/node-param-description-excess-final-period': 'warn',
			'n8n-nodes-base/node-param-description-missing-final-period': 'warn',
			'n8n-nodes-base/node-param-default-missing': 'warn',
		},
	},
];
