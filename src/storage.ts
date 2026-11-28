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

export async function storeQrImage(type: string, payload: string, image: Uint8Array): Promise<string | undefined> {
	await clearStoredImages();
	const record = await storage.put({ type, payload }, { blobs: [image] });
	return record.blobs[0]?.handle;
}
