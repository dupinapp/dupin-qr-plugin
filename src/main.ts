import { clipboard, DupinError } from 'dupin';
import type { Item, SearchContext } from 'dupin';
import { errorItem, helpItem, MAX_PAYLOAD_BYTES, parseCommand, utf8Length } from './command.ts';
import { makeQr } from './qr.ts';
import { encodePng } from './png.ts';
import { rasterizeQr } from './raster.ts';
import { encodeTiff } from './tiff.ts';
import { storeQrImages } from './storage.ts';

export async function search(query: string, _ctx: SearchContext): Promise<Item[]> {
	const input = query.trimStart();
	if (!input.trim()) return [helpItem()];

	let command;
	try {
		command = parseCommand(input);
	} catch (error) {
		return [errorItem(error instanceof Error ? error.message : 'Please check your input.')];
	}
	if (utf8Length(command.payload) > MAX_PAYLOAD_BYTES) {
		return [errorItem('Input is too long. QR codes support up to 1,800 UTF-8 bytes.')];
	}

	try {
		const raster = rasterizeQr(makeQr(command.payload));
		const images = await storeQrImages(command.type, command.payload, encodeTiff(raster), encodePng(raster));
		if (!images.displayHandle || !images.clipboardHandle) {
			return [errorItem('Could not save the QR image. Please try again.')];
		}
		return [qrItem(command.type, command.description, command.payload, images.displayHandle, images.clipboardHandle)];
	} catch (error) {
		const message = error instanceof Error ? error.message : '';
		if (/code length|overflow|too large/i.test(message)) {
			return [errorItem('Payload exceeds QR capacity. Shorten the input.')];
		}
		return [errorItem('Could not create the QR image. Check the input and storage permission.')];
	}
}

function qrItem(type: string, description: string, payload: string, displayHandle: string, clipboardHandle: string): Item {
	return {
		title: `${type.toUpperCase()} QR Code`,
		subtitle: description,
		image: displayHandle,
		detail: {
			image: displayHandle,
			markdown: `Press Enter to copy the QR image. Choose Copy payload to copy its contents.\n\n\`\`\`text\n${payload}\n\`\`\``,
		},
		actions: [
			{ title: 'Copy QR image', run: 'copyImage', data: { handle: clipboardHandle } },
			{ title: 'Copy payload', copy: payload },
		],
	};
}

export const actions = {
	async copyImage(data: { handle?: string }) {
		if (!data.handle) {
			return { type: 'toast' as const, text: 'QR image not found. Run the qr command again.' };
		}
		try {
			await clipboard.write({ type: 'image', blob: data.handle });
			return { type: 'toast' as const, text: 'QR image copied' };
		} catch (error) {
			if (error instanceof DupinError && error.code === 'needs-consent') {
				return {
					type: 'toast' as const,
					text: `Allow ${error.scope ?? 'clipboard:write'} in Settings → Extensions to copy the QR image.`,
				};
			}
			const reason = error instanceof Error ? error.message : 'unknown error';
			return { type: 'toast' as const, text: `Could not copy the QR image: ${reason}` };
		}
	},
};
