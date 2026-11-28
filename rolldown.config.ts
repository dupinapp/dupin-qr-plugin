import type { RolldownOptions } from 'rolldown';

/** Matches the single-module, guest-safe bundle Dupin expects from `dupin ext build`. */
export default {
	input: 'src/main.ts',
	platform: 'neutral',
	external: ['dupin'],
	output: {
		file: 'dist/main.js',
		format: 'esm',
		codeSplitting: false,
	},
	onLog(level, log, handler) {
		handler(log.code === 'UNRESOLVED_IMPORT' ? 'error' : level, log);
	},
} satisfies RolldownOptions;
