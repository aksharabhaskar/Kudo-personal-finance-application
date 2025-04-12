import { Transaction, Receiver } from "./types"
import { encryptData, decryptData } from "./encryption"

export async function encryptTransactionData(
	tx: Transaction
): Promise<Partial<Transaction>> {
	const encrypted: Partial<Transaction> = {
		...tx,
		amount: (await encryptData(tx.amount)) || "",
		category: tx.category ? await encryptData(tx.category) : null,
		name: (await encryptData(tx.name)) || "",
	}

	return encrypted
}

export async function decryptTransactionData(
	tx: Transaction
): Promise<Transaction> {
	const decrypted: Transaction = {
		...tx,
		amount: (await decryptData(tx.amount)) || "",
		category: tx.category ? await decryptData(tx.category) : null,
		name: (await decryptData(tx.name)) || "",
		receiver: await decryptReceiverData(tx.receiver),
	}
	return decrypted
}

export async function encryptReceiverData(
	rx: Receiver
): Promise<Partial<Receiver>> {
	const encrypted: Partial<Receiver> = {
		...rx,
		name: (await encryptData(rx.name)) || "",
		vpa: (await encryptData(rx.vpa)) || "",
		default_category: rx.default_category
			? await encryptData(rx.default_category)
			: null,
		user_set_name: rx.user_set_name
			? (await decryptData(rx.user_set_name)) ?? undefined
			: undefined,
	}
	return encrypted
}

export async function decryptReceiverData(rx: Receiver): Promise<Receiver> {
	const decrypted: Receiver = {
		...rx,
		name: (await decryptData(rx.name)) || "",
		vpa: (await decryptData(rx.vpa)) || "",
		default_category: rx.default_category
			? await decryptData(rx.default_category)
			: null,
		user_set_name: rx.user_set_name
			? (await decryptData(rx.user_set_name)) ?? undefined
			: undefined,
	}
	return decrypted
}
