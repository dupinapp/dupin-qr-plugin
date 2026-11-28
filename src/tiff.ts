import type { QrRaster } from './raster.ts';

/** Writes a 1-bit uncompressed TIFF used to display the QR image in Dupin. */
export function encodeTiff(raster: QrRaster): Uint8Array {
	const pixelsOffset = 8 + 2 + 9 * 12 + 4;
	const bytes = new Uint8Array(pixelsOffset + raster.pixels.length);
	const view = new DataView(bytes.buffer);
	writeHeader(bytes, view);
	writeImageDirectory(view, pixelsOffset, raster);
	bytes.set(raster.pixels, pixelsOffset);
	return bytes;
}

function writeHeader(bytes: Uint8Array, view: DataView): void {
	bytes[0] = 0x49;
	bytes[1] = 0x49;
	view.setUint16(2, 42, true);
	view.setUint32(4, 8, true);
}

function writeImageDirectory(view: DataView, pixelsOffset: number, raster: QrRaster): void {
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
	long(256, raster.width); long(257, raster.height); short(258, 1); short(259, 1); short(262, 1);
	long(273, pixelsOffset); short(277, 1); long(278, raster.height); long(279, raster.pixels.length);
	view.setUint32(entry, 0, true);
}
