import type { Item } from 'dupin';
import { parseWifi } from './wifi.ts';

export interface ParsedInput {
	type: 'text' | 'url' | 'wifi';
	payload: string;
	description: string;
}

export const MAX_PAYLOAD_BYTES = 1800;

export function parseCommand(input: string): ParsedInput {
	const match = /^(\S+)(?:\s+([\s\S]*))?$/.exec(input);
	const type = match?.[1]?.toLowerCase();
	const context = match?.[2] ?? '';
	if (type === 'text') {
		const payload = context.trim();
		if (!payload) throw new Error('text の内容が空です。例: qr text こんにちは');
		return { type, payload, description: 'テキスト' };
	}
	if (type === 'url') return parseUrl(context);
	if (type === 'wifi') return parseWifi(context);
	throw new Error('type が不明です。text、url、wifi のいずれかを指定してください。例: qr text こんにちは');
}

function parseUrl(input: string): ParsedInput {
	const payload = input.trim();
	if (!payload) throw new Error('URLが空です。例: qr url https://example.com');
	const parts = /^(https?):\/\/(\[[0-9a-f:.]+\]|[^/:?#\s@]+)(?::(\d+))?(?:[/?#][^\s]*)?$/i.exec(payload);
	const host = parts?.[2];
	const port = parts?.[3];
	const validHost = !!host && (host.startsWith('[') || host === 'localhost' ||
		/^(?=.{1,253}$)(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?)(?:\.(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?))*\.?$/u.test(host));
	if (!parts || !validHost || (port !== undefined && (+port < 1 || +port > 65535))) {
		throw new Error('URLは http:// または https:// で始まる有効なURLを入力してください。');
	}
	return { type: 'url', payload, description: host };
}

export function helpItem(): Item {
	return {
		title: 'QR Code Generator',
		subtitle: 'qr <type> <content>',
		text: 'qr text こんにちは',
		detail: { markdown: [
			'QRをローカルで生成します。Enterで例のコマンドをコピーできます。',
			'',
			'- `qr text <内容>` — 任意のテキスト',
			'- `qr url https://example.com` — HTTPまたはHTTPS URL',
			'- `qr wifi --ssid "Cafe WiFi" --password "secret" --security WPA`',
			'- パスワードなしのWi-Fi: `qr wifi --ssid Guest --security nopass`',
			'- 非公開ネットワーク: WPA/WEPに `--hidden` を追加',
			'',
			'Wi-FiのSSID・パスワードに空白がある場合は引用符で囲みます。引用符、`;`、`,`、`:`, `\\` はWi-Fi payload用にエスケープします。',
		].join('\n') },
	};
}

export function errorItem(message: string): Item {
	return { title: 'QRを作成できません', subtitle: message, text: 'qr text こんにちは' };
}

export function utf8Length(text: string): number {
	let size = 0;
	for (const char of text) {
		const point = char.codePointAt(0) ?? 0;
		size += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
	}
	return size;
}
