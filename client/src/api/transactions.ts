import useSWR, { mutate } from "swr"
import { Receiver, Transaction } from "./types"
import { API, fetcher } from "./api"
import {
	decryptTransactionData,
	encryptReceiverData,
	encryptTransactionData,
} from "./secureTransaction"

export const sampleTransactions: Transaction[] = [
	{
		id: 1,
		amount: 250.0,
		from_user_id: 1,
		to_receiver_id: 101,
		receiver: {
			id: 101,
			vpa: "ACC123456",
			name: "Alice Johnson",
			user_id: 1, // Placeholder value; replace as needed
			default_category: "Utilities",
		},
		category: "Utilities",
		name: "Alice Johnson",
		date: "01 Apr 2025",
	},
	{
		id: 2,
		amount: 99.99,
		from_user_id: 1,
		to_receiver_id: 102,
		receiver: {
			id: 102,
			vpa: "ACC789101",
			name: "Bob Smith",
			user_id: 1,
			default_category: "Groceries",
		},
		category: "Groceries",
		name: "Bob Smith",
		date: "03 Apr 2025",
	},
	{
		id: 3,
		amount: 560.75,
		from_user_id: 1,
		to_receiver_id: 103,
		receiver: {
			id: 103,
			vpa: "ACC654321",
			name: "Charlie Nguyen",
			user_id: 1,
			default_category: null,
		},
		category: null,
		name: "Charlie Nguyen",
		date: "05 Apr 2025",
	},
	{
		id: 4,
		amount: 45.2,
		from_user_id: 1,
		to_receiver_id: 104,
		receiver: {
			id: 104,
			vpa: "ACC112233",
			name: "Diana Cruz",
			user_id: 1,
			default_category: "Dining",
		},
		category: "Dining",
		name: "Diana Cruz",
		date: "07 Apr 2025",
	},
	{
		id: 5,
		amount: 1200.0,
		from_user_id: 1,
		to_receiver_id: 105,
		receiver: {
			id: 105,
			vpa: "ACC998877",
			name: "Ethan Brown",
			user_id: 1,
			default_category: "Rent",
		},
		category: "Rent",
		name: "Ethan Brown",
		date: "09 Apr 2025",
	},
]

export function useTransactions() {
	return useSWR<Transaction[] | null | undefined>(
		`/transactions/browse`,
		async (url: string) => {
			const txs = await fetcher(url)
			if (!txs) return null
			const decrypted = (await Promise.all(
				txs.map(decryptTransactionData)
			)) as Transaction[]
			return decrypted.sort(
				(a, b) =>
					new Date(b.date).valueOf() - new Date(a.date).valueOf()
			)
		}
	)
}

export async function editTransaction(
	newTransaction: Transaction,
	oldTransaction: Transaction
): Promise<void> {
	if (!newTransaction.id || !newTransaction.receiver?.id) {
		throw new Error("Transaction or Receiver ID is missing.")
	}

	// Step 1: Compare and update receiver if needed
	const receiverDiff: Partial<Receiver> = {}
	const newReceiver = newTransaction.receiver
	const oldReceiver = oldTransaction.receiver

	if (newReceiver.name !== oldReceiver.name) {
		receiverDiff.name = newReceiver.name
	}
	if (newReceiver.vpa !== oldReceiver.vpa) {
		receiverDiff.vpa = newReceiver.vpa
	}
	if (newReceiver.default_category !== oldReceiver.default_category) {
		receiverDiff.default_category = newReceiver.default_category
	}
	if (newReceiver.user_set_name !== oldReceiver.user_set_name) {
		receiverDiff.user_set_name = newReceiver.user_set_name
	}

	if (Object.keys(receiverDiff).length > 0) {
		try {
			const encryptedReceiver = await encryptReceiverData({
				...oldReceiver,
				...receiverDiff,
			})

			await API.post(
				`/receivers/${newReceiver.id}/edit`,
				encryptedReceiver
			)
		} catch (error: any) {
			const message =
				error.response?.data?.error || error.message || "Unknown error"
			throw new Error(`Failed to edit receiver: ${message}`)
		}
	}

	// Step 2: Prepare transaction update data
	const txDiff: Partial<Transaction> = {}
	if (newTransaction.amount !== oldTransaction.amount) {
		txDiff.amount = newTransaction.amount
	}
	if (newTransaction.category !== oldTransaction.category) {
		txDiff.category = newTransaction.category
	}
	if (newTransaction.name !== oldTransaction.name) {
		txDiff.name = newTransaction.name
	}
	if (newTransaction.date !== oldTransaction.date) {
		txDiff.date = newTransaction.date
	}
	if (newTransaction.to_receiver_id !== oldTransaction.to_receiver_id) {
		txDiff.to_receiver_id = newTransaction.to_receiver_id
	}

	if (Object.keys(txDiff).length > 0) {
		try {
			// In editTransaction function before `API.post(...)`
			const encryptedTx = await encryptTransactionData({
				...oldTransaction,
				...txDiff,
			})

			// Send the encrypted diff
			await API.post(
				`/transactions/${newTransaction.id}/edit`,
				encryptedTx
			)
		} catch (error: any) {
			const message =
				error.response?.data?.error || error.message || "Unknown error"
			throw new Error(`Failed to edit transaction: ${message}`)
		}
	}

	mutate(`/transactions/browse`)
}

export async function addTransaction(tx: Transaction): Promise<void> {
	let receiverId = tx.receiver.id

	// If receiver is new, create it first
	if (!receiverId || receiverId === 0) {
		try {
			const encryptedReceiver = await encryptReceiverData({
				...tx.receiver,
				vpa: tx.receiver.vpa || "placeholder@bank",
				default_category: tx.receiver.default_category || "",
			})

			console.log([tx.receiver, encryptedReceiver])

			const res = await API.post("/receivers/add", {
				...encryptedReceiver,
			})

			receiverId = res.data.id
		} catch (err: any) {
			throw new Error(
				"Failed to add receiver: " + (err.message ?? "Unknown error")
			)
		}
	}

	// Encrypt transaction data
	const encryptedTx = await encryptTransactionData(tx)

	console.log([tx, encryptedTx])

	try {
		await API.post("/transactions/add", {
			from_user_id: tx.from_user_id,
			to_receiver_id: receiverId,
			amount: encryptedTx.amount,
			name: encryptedTx.name,
			category: encryptedTx.category,
			date: tx.date,
		})

		mutate("/transactions/browse")
	} catch (err: any) {
		throw new Error(
			"Failed to add transaction: " + (err.message ?? "Unknown error")
		)
	}
}

export async function deleteTransaction(tx: Transaction) {
	try {
		await API.post(`/transactions/delete`, {
			id: tx.id ?? 0,
		})
		mutate("/transactions/browse")
	} catch {
		console.log("Error deleting!")
	}
}
