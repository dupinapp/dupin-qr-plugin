import type { QrMatrix } from './qr.ts';

const QUIET_ZONE_MODULES = 4;
const PIXELS_PER_MODULE = 8;

export interface QrRaster {
	width: number;
	height: number;
	rowBytes: number;
	pixels: Uint8Array;
}

/** Renders a QR matrix as packed 1-bit grayscale rows with a four-module quiet zone. */
export function rasterizeQr(qr: QrMatrix): QrRaster {
	const size = (qr.size + QUIET_ZONE_MODULES * 2) * PIXELS_PER_MODULE;
	const rowBytes = Math.ceil(size / 8);
	const pixels = new Uint8Array(rowBytes * size);
	for (let y = 0; y < size; y++) {
		const moduleY = Math.floor(y / PIXELS_PER_MODULE) - QUIET_ZONE_MODULES;
		for (let x = 0; x < size; x++) {
			const moduleX = Math.floor(x / PIXELS_PER_MODULE) - QUIET_ZONE_MODULES;
			const inCode = moduleX >= 0 && moduleY >= 0 && moduleX < qr.size && moduleY < qr.size;
			const dark = inCode && qr.getModule(moduleX, moduleY);
			// A zero bit is black; a one bit is white. Zero-filled bytes already represent black.
			if (!dark) pixels[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
		}
	}
	return { width: size, height: size, rowBytes, pixels };
}
