declare module 'dupin' {
	export class DupinError extends Error {
		readonly code: string;
		readonly scope?: string;
		readonly description?: string;
	}
	export interface Item {
		title: string;
		subtitle?: string;
		text?: string;
		image?: string;
		detail?: { image?: string; markdown?: string };
		actions?: ({ title: string; run: string; data?: unknown } | { title: string; copy: string })[];
	}
	export interface SearchContext { limit: number }
	export const storage: {
		list(options?: { before?: string; limit?: number }): Promise<{ records: { id: string }[]; next?: string }>;
		delete(id: string): Promise<boolean>;
		put(data: unknown, options?: { blobs?: ArrayBufferView[] }): Promise<{ blobs: { handle: string }[] }>;
	};
	export const clipboard: {
		write(clip: { type: 'image'; blob: string }): Promise<void>;
	};
}
