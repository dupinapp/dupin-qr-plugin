import { storage } from 'dupin';

/** Frees images from earlier searches so repeated use does not fill the package quota. */
export async function clearStoredImages(): Promise<void> {
	let before: string | undefined;
	do {
		const page = await storage.list({ ...(before ? { before } : {}), limit: 200 });
		for (const record of page.records) await storage.delete(record.id);
		before = page.next;
	} while (before);
}

export async function storeQrImages(
	type: string,
	payload: string,
	displayImage: Uint8Array,
	clipboardImage: Uint8Array,
): Promise<{ displayHandle?: string; clipboardHandle?: string }> {
	await clearStoredImages();
	const record = await storage.put({ type, payload }, { blobs: [displayImage, clipboardImage] });
	return {
		displayHandle: record.blobs[0]?.handle,
		clipboardHandle: record.blobs[1]?.handle,
	};
}
