import type { ParsedInput } from './command.ts';

type WifiOptions = Record<string, string | boolean>;

export function parseWifi(input: string): ParsedInput {
	const values = parseOptions(tokenize(input));
	const ssid = values.ssid;
	const password = values.password;
	const securityValue = values.security ?? 'WPA';
	if (typeof ssid !== 'string' || !ssid.trim()) {
		throw new Error('Wi-Fi SSID is required. Example: qr wifi --ssid "Cafe WiFi" --password "secret"');
	}
	if (typeof securityValue !== 'string' || !['WPA', 'WEP', 'nopass'].includes(securityValue)) {
		throw new Error('--security must be WPA, WEP, or nopass.');
	}
	const security = securityValue;
	if (security === 'nopass' && password !== undefined) throw new Error('Do not provide --password when using nopass.');
	if (security !== 'nopass' && (typeof password !== 'string' || !password)) {
		throw new Error(`${security} Wi-Fi requires a password. For an open network, use --security nopass.`);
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
			if (values.hidden) throw new Error('--hidden can only be specified once.');
			values.hidden = true;
			continue;
		}
		if (option !== '--ssid' && option !== '--password' && option !== '--security') {
			throw new Error(`Unsupported Wi-Fi option: ${option}. Use --ssid, --password, --security, or --hidden.`);
		}
		const name = option.slice(2);
		if (values[name] !== undefined) throw new Error(`${option} can only be specified once.`);
		const value = tokens[++i];
		if (value === undefined || value.startsWith('--')) throw new Error(`Provide a value for ${option}.`);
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
	if (escaped || quote) throw new Error('Unclosed quote or trailing backslash. Quote SSIDs or passwords that contain spaces.');
	if (active) result.push(token);
	return result;
}

/** Escapes Wi-Fi QR field separators as described by ZXing's Wi-Fi format. */
function escapeWifiValue(value: string): string {
	return value.replace(/[\\;,\":]/g, '\\$&');
}
