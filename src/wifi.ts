import type { ParsedInput } from './command.ts';

type WifiOptions = Record<string, string | boolean>;

export function parseWifi(input: string): ParsedInput {
	const values = parseOptions(tokenize(input));
	const ssid = values.ssid;
	const password = values.password;
	const securityValue = values.security ?? 'WPA';
	if (typeof ssid !== 'string' || !ssid.trim()) {
		throw new Error('Wi-FiのSSIDは必須です。例: qr wifi --ssid "Cafe WiFi" --password "secret"');
	}
	if (typeof securityValue !== 'string' || !['WPA', 'WEP', 'nopass'].includes(securityValue)) {
		throw new Error('--security は WPA、WEP、nopass のいずれかです。');
	}
	const security = securityValue;
	if (security === 'nopass' && password !== undefined) throw new Error('nopass のとき --password は指定しません。');
	if (security !== 'nopass' && (typeof password !== 'string' || !password)) {
		throw new Error(`${security} Wi-Fiにはパスワードが必要です。公開ネットワークの場合は --security nopass を指定してください。`);
	}
	const hidden = values.hidden === true;
	const credential = security === 'nopass' ? '' : `P:${escapeWifiValue(password as string)};`;
	const hiddenField = hidden ? 'H:true;' : '';
	const payload = `WIFI:T:${security};S:${escapeWifiValue(ssid)};${credential}${hiddenField};`;
	return { type: 'wifi', payload, description: `Wi-Fi: ${ssid}` };
}

function parseOptions(tokens: string[]): WifiOptions {
	const values: WifiOptions = {};
	for (let i = 0; i < tokens.length; i++) {
		const option = tokens[i];
		if (option === '--hidden') {
			if (values.hidden) throw new Error('--hidden は一度だけ指定できます。');
			values.hidden = true;
			continue;
		}
		if (option !== '--ssid' && option !== '--password' && option !== '--security') {
			throw new Error(`wifi の指定「${option}」は使えません。--ssid、--password、--security、--hidden を使ってください。`);
		}
		const name = option.slice(2);
		if (values[name] !== undefined) throw new Error(`${option} は一度だけ指定できます。`);
		const value = tokens[++i];
		if (value === undefined || value.startsWith('--')) throw new Error(`${option} の値を入力してください。`);
		values[name] = value;
	}
	return values;
}

/** Supports quoted values and backslash escapes without invoking a shell. */
function tokenize(input: string): string[] {
	const result: string[] = [];
	let token = '';
	let quote = '';
	let escaped = false;
	let active = false;
	for (const char of input) {
		if (escaped) { token += char; escaped = false; active = true; continue; }
		if (char === '\\' && quote !== "'") { escaped = true; active = true; continue; }
		if (quote) {
			if (char === quote) quote = '';
			else token += char;
			active = true;
			continue;
		}
		if (char === '"' || char === "'") { quote = char; active = true; continue; }
		if (/\s/.test(char)) {
			if (active) { result.push(token); token = ''; active = false; }
		} else { token += char; active = true; }
	}
	if (escaped || quote) throw new Error('wifi の値の引用符または \\ が閉じていません。SSIDやパスワードはダブルクォートで囲んでください。');
	if (active) result.push(token);
	return result;
}

/** Escapes Wi-Fi QR field separators as described by ZXing's Wi-Fi format. */
function escapeWifiValue(value: string): string {
	return value.replace(/[\\;,\":]/g, '\\$&');
}
