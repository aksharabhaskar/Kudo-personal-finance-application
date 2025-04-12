import { loadPin } from "./pin"

const encoder = new TextEncoder()
const decoder = new TextDecoder()

// AES-GCM requires a 12-byte IV (initialization vector)
const IV_LENGTH = 12

// Derive a crypto key from a PIN using SHA-256
async function deriveKey(pin: string): Promise<CryptoKey> {
	const pinBytes = encoder.encode(pin)
	const hash = await crypto.subtle.digest("SHA-256", pinBytes)
	return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, [
		"encrypt",
		"decrypt",
	])
}

export async function encryptData(plainText: string): Promise<string | null> {
	const pin = loadPin()
	if (!pin) return null

	const key = await deriveKey(pin)
	const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
	const encoded = encoder.encode(plainText)

	const encrypted = await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv },
		key,
		encoded
	)

	// Combine IV + encrypted and return as base64
	const combined = new Uint8Array(iv.length + encrypted.byteLength)
	combined.set(iv, 0)
	combined.set(new Uint8Array(encrypted), iv.length)

	return btoa(String.fromCharCode(...combined))
}

export async function decryptData(
	cipherTextBase64: string
): Promise<string | null> {
	const pin = loadPin()
	if (!pin) return null

	const key = await deriveKey(pin)
	const combined = Uint8Array.from(atob(cipherTextBase64), (c) =>
		c.charCodeAt(0)
	)

	const iv = combined.slice(0, IV_LENGTH)
	const encrypted = combined.slice(IV_LENGTH)

	try {
		const decrypted = await crypto.subtle.decrypt(
			{ name: "AES-GCM", iv },
			key,
			encrypted
		)
		return decoder.decode(decrypted)
	} catch {
		return null // decryption failed
	}
}
