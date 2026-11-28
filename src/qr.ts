import qrcodegen from 'nayuki-qr-code-generator';

export interface QrMatrix {
	size: number;
	getModule(x: number, y: number): boolean;
}

/** Creates an ECC-M symbol with an explicit UTF-8 ECI marker. */
export function makeQr(payload: string): QrMatrix {
	return qrcodegen.QrCode.encodeSegments([
		qrcodegen.QrSegment.makeEci(26),
		qrcodegen.QrSegment.makeBytes(utf8Bytes(payload)),
	], qrcodegen.QrCode.Ecc.MEDIUM);
}

function utf8Bytes(text: string): number[] {
	const bytes: number[] = [];
	for (const char of text) {
		const point = char.codePointAt(0) ?? 0;
		if (point <= 0x7f) bytes.push(point);
		else if (point <= 0x7ff) bytes.push(0xc0 | (point >> 6), 0x80 | (point & 0x3f));
		else if (point <= 0xffff) bytes.push(0xe0 | (point >> 12), 0x80 | ((point >> 6) & 0x3f), 0x80 | (point & 0x3f));
		else bytes.push(0xf0 | (point >> 18), 0x80 | ((point >> 12) & 0x3f), 0x80 | ((point >> 6) & 0x3f), 0x80 | (point & 0x3f));
	}
	return bytes;
}
