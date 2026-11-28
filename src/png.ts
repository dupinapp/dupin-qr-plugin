import { zlibSync } from 'fflate';
import type { QrRaster } from './raster.ts';

const SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = makeCrcTable();

/** Encodes a 1-bit grayscale PNG for Dupin's clipboard image API. */
export function encodePng(raster: QrRaster): Uint8Array {
	const scanlineBytes = raster.rowBytes + 1;
	const scanlines = new Uint8Array(scanlineBytes * raster.height);
	for (let y = 0; y < raster.height; y++) {
		const targetOffset = y * scanlineBytes;
		scanlines[targetOffset] = 0; // PNG filter: None.
		scanlines.set(raster.pixels.subarray(y * raster.rowBytes, (y + 1) * raster.rowBytes), targetOffset + 1);
	}

	const header = new Uint8Array(13);
	const view = new DataView(header.buffer);
	view.setUint32(0, raster.width, false);
	view.setUint32(4, raster.height, false);
	header[8] = 1; // 1 bit per grayscale pixel
	header[9] = 0; // grayscale
	// Compression, filter and interlace methods are zero.

	return concatenate([
		SIGNATURE,
		chunk('IHDR', header),
		chunk('IDAT', zlibSync(scanlines)),
		chunk('IEND', new Uint8Array()),
	]);
}

function chunk(name: string, data: Uint8Array): Uint8Array {
	const type = new Uint8Array([...name].map((char) => char.charCodeAt(0)));
	const result = new Uint8Array(data.length + 12);
	const view = new DataView(result.buffer);
	view.setUint32(0, data.length, false);
	result.set(type, 4);
	result.set(data, 8);
	view.setUint32(8 + data.length, crc32(result.subarray(4, 8 + data.length)), false);
	return result;
}

function crc32(bytes: Uint8Array): number {
	let crc = 0xffffffff;
	for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
	return (crc ^ 0xffffffff) >>> 0;
}

function makeCrcTable(): Uint32Array {
	const table = new Uint32Array(256);
	for (let value = 0; value < table.length; value++) {
		let crc = value;
		for (let bit = 0; bit < 8; bit++) crc = (crc & 1) ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
		table[value] = crc >>> 0;
	}
	return table;
}

function concatenate(parts: Uint8Array[]): Uint8Array {
	const result = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
	let offset = 0;
	for (const part of parts) {
		result.set(part, offset);
		offset += part.length;
	}
	return result;
}
