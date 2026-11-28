import type { QrMatrix } from './qr.ts';

const QUIET_ZONE_MODULES = 4;
const PIXELS_PER_MODULE = 8;

/** Writes a 1-bit uncompressed TIFF that stays below Dupin storage's per-record size limit. */
export function encodeTiff(qr: QrMatrix): Uint8Array {
	const size = (qr.size + QUIET_ZONE_MODULES * 2) * PIXELS_PER_MODULE;
	const rowBytes = Math.ceil(size / 8);
	const pixelsOffset = 8 + 2 + 9 * 12 + 4;
	const bytes = new Uint8Array(pixelsOffset + rowBytes * size);
	const view = new DataView(bytes.buffer);

	writeHeader(bytes, view);
	writeImageDirectory(view, pixelsOffset, size, rowBytes);
	writePixels(bytes, pixelsOffset, rowBytes, size, qr);
	return bytes;
}

function writeHeader(bytes: Uint8Array, view: DataView): void {
	bytes[0] = 0x49;
	bytes[1] = 0x49;
	view.setUint16(2, 42, true);
	view.setUint32(4, 8, true);
}

function writeImageDirectory(view: DataView, pixelsOffset: number, size: number, rowBytes: number): void {
	view.setUint16(8, 9, true);
	let entry = 10;
	const long = (tag: number, value: number) => {
		view.setUint16(entry, tag, true);
		view.setUint16(entry + 2, 4, true);
		view.setUint32(entry + 4, 1, true);
		view.setUint32(entry + 8, value, true);
		entry += 12;
	};
	const short = (tag: number, value: number) => {
		view.setUint16(entry, tag, true);
		view.setUint16(entry + 2, 3, true);
		view.setUint32(entry + 4, 1, true);
		view.setUint16(entry + 8, value, true);
		entry += 12;
	};
	long(256, size); long(257, size); short(258, 1); short(259, 1); short(262, 1);
	long(273, pixelsOffset); short(277, 1); long(278, size); long(279, rowBytes * size);
	view.setUint32(entry, 0, true);
}

function writePixels(bytes: Uint8Array, pixelsOffset: number, rowBytes: number, size: number, qr: QrMatrix): void {
	// BlackIsZero: a zero bit is a black pixel; a one bit is a white pixel.
	for (let y = 0; y < size; y++) {
		const moduleY = Math.floor(y / PIXELS_PER_MODULE) - QUIET_ZONE_MODULES;
		for (let x = 0; x < size; x++) {
			const moduleX = Math.floor(x / PIXELS_PER_MODULE) - QUIET_ZONE_MODULES;
			const inCode = moduleX >= 0 && moduleY >= 0 && moduleX < qr.size && moduleY < qr.size;
			const dark = inCode && qr.getModule(moduleX, moduleY);
			if (!dark) bytes[pixelsOffset + y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
		}
	}
}
