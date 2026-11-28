import { clipboard } from 'dupin';
import type { Item, SearchContext } from 'dupin';
import { errorItem, helpItem, MAX_PAYLOAD_BYTES, parseCommand, utf8Length } from './command.ts';
import { makeQr } from './qr.ts';
import { encodeTiff } from './tiff.ts';
import { storeQrImage } from './storage.ts';

export async function search(query: string, _ctx: SearchContext): Promise<Item[]> {
	const input = query.trimStart();
	if (!input.trim()) return [helpItem()];

	let command;
	try {
		command = parseCommand(input);
	} catch (error) {
		return [errorItem(error instanceof Error ? error.message : '入力を確認してください。')];
	}
	if (utf8Length(command.payload) > MAX_PAYLOAD_BYTES) {
		return [errorItem('入力が長すぎます。QRにできるのはUTF-8で1,800バイトまでです。')];
	}

	try {
		const matrix = makeQr(command.payload);
		const handle = await storeQrImage(command.type, command.payload, encodeTiff(matrix));
		if (!handle) return [errorItem('QR画像を保存できませんでした。もう一度お試しください。')];
		return [qrItem(command.type, command.description, command.payload, handle)];
	} catch (error) {
		const message = error instanceof Error ? error.message : '';
		if (/code length|overflow|too large/i.test(message)) {
			return [errorItem('QRに格納できる長さを超えました。入力を短くしてください。')];
		}
		return [errorItem('QR画像を作成できませんでした。入力形式と storage の許可を確認してください。')];
	}
}

function qrItem(type: string, description: string, payload: string, handle: string): Item {
	return {
		title: `${type.toUpperCase()} QR Code`,
		subtitle: description,
		text: payload,
		image: handle,
		detail: {
			image: handle,
			markdown: `QRに格納した内容です。Enterで内容をコピーできます。\n\n\`\`\`text\n${payload}\n\`\`\``,
		},
		actions: [{ title: 'Copy QR image', run: 'copyImage', data: { handle } }],
	};
}

export const actions = {
	async copyImage(data: { handle?: string }) {
		if (!data.handle) {
			return { type: 'toast' as const, text: 'QR画像が見つかりません。もう一度 qr コマンドを実行してください。' };
		}
		try {
			await clipboard.write({ type: 'image', blob: data.handle });
			return { type: 'toast' as const, text: 'QR image copied' };
		} catch {
			return { type: 'toast' as const, text: 'QR画像をコピーできませんでした。clipboard の許可を確認してください。' };
		}
	},
};
