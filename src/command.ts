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
		if (!payload) throw new Error('Text cannot be empty. Example: qr text Hello');
		return { type, payload, description: 'Text' };
	}
	if (type === 'url') return parseUrl(context);
	if (type === 'wifi') return parseWifi(context);
	throw new Error('Unknown type. Choose text, url, or wifi. Example: qr text Hello');
}

function parseUrl(input: string): ParsedInput {
	const payload = input.trim();
	if (!payload) throw new Error('URL cannot be empty. Example: qr url https://example.com');
	const parts = /^(https?):\/\/(\[[0-9a-f:.]+\]|[^/:?#\s@]+)(?::(\d+))?(?:[/?#][^\s]*)?$/i.exec(payload);
	const host = parts?.[2];
	const port = parts?.[3];
	const validHost = !!host && (host.startsWith('[') || host === 'localhost' ||
		/^(?=.{1,253}$)(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?)(?:\.(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?))*\.?$/u.test(host));
	if (!parts || !validHost || (port !== undefined && (+port < 1 || +port > 65535))) {
		throw new Error('Enter a valid URL beginning with http:// or https://.');
	}
	return { type: 'url', payload, description: host };
}

export function helpItem(): Item {
	return {
		title: 'QR Code Generator',
		subtitle: 'qr <type> <content>',
		text: 'qr text Hello from Dupin',
		detail: { markdown: [
			'Generate QR codes locally. Press Enter to copy an example command.',
			'',
			'- `qr text <content>` — Any text',
			'- `qr url https://example.com` — An HTTP or HTTPS URL',
			'- `qr wifi --ssid "Cafe WiFi" --password "secret" --security WPA`',
			'- Open Wi-Fi: `qr wifi --ssid Guest --security nopass`',
			'- Hidden network: add `--hidden` for WPA or WEP',
			'',
			'Quote SSIDs and passwords that contain spaces. Wi-Fi payload values escape `\\`, `;`, `,`, `:` and `"`.',
		].join('\n') },
	};
}

export function errorItem(message: string): Item {
	return { title: 'QR could not be created', subtitle: message, text: 'qr text Hello from Dupin' };
}

export function utf8Length(text: string): number {
	let size = 0;
	for (const char of text) {
		const point = char.codePointAt(0) ?? 0;
		size += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
	}
	return size;
}
