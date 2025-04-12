/* eslint-disable no-unsafe-finally */
import axios from "axios"
import { API, BASE_URL } from "./api"
import { Receiver, Transaction } from "./types"
import { addTransaction, editTransaction } from "./transactions"

interface EmailTransaction {
	id?: number | null
	amount?: number
	vpa?: string
	date?: string
	name?: string
	originalTransaction?: Transaction
	category?: string
}

export async function getTransactionsFromEmails(email: string) {
	let isAuthError = false
	let isNetworkError = false
	try {
		const res = await API.get(`/email/get_emails?email=${email}`)

		if (res.status === 403) {
			// open authorization window
			isAuthError = true
		}

		console.log(res.status, res.data)

		if (res.status < 300) {
			console.log("returning value!", res.data)
			return {
				ok: true,
				error: null,
				redirect: null,
				transactions: res.data,
			}
		}
	} catch (error: any) {
		if (axios.isAxiosError(error)) {
			if (error.status === 403) {
				// open authorization window
				isAuthError = true
			}
		} else {
			// network error
			isNetworkError = true
		}
	}
	if (isAuthError) {
		// open new tab with auth link
		return {
			ok: false,
			error: "Unauthorized!",
			redirect: `${BASE_URL}/email/authorize`,
			transactions: [],
		}
	}
	if (isNetworkError) {
		return {
			ok: false,
			error: "Unknown error!",
			redirect: null,
			transactions: [],
		}
	}
	return {
		ok: true,
		error: null,
		redirect: null,
		transactions: [],
	}
}

export async function addTransactionsFromEmails(
	transactions: EmailTransaction[],
	existingTransactions: Transaction[],
	existingReceivers: Receiver[]
) {
	const validTransactions: Transaction[] = []

	for (const tx of transactions) {
		const filtered = existingTransactions.filter((existingTx) => {
			return (
				parseInt(existingTx.amount) === tx.amount &&
				existingTx.receiver?.vpa === tx.vpa &&
				existingTx.date === tx.date
			)
		})

		const filteredReceivers = existingReceivers.filter(
			(existingReceiver) => existingReceiver.vpa === tx.vpa
		)
		const existingReceiverId = filteredReceivers?.[0]?.id ?? null

		const alreadyExists = filtered.length > 0

		if (!alreadyExists) {
			const d: Transaction = {
				amount: `${tx.amount}`,
				date: tx.date,
				name: "",
			}

			if (!existingReceiverId) {
				d.receiver = {
					name: tx.name,
					vpa: tx.vpa,
				}
			} else {
				d.to_receiver_id = existingReceiverId
			}

			validTransactions.push(d)

			console.log([tx, filtered, filteredReceivers, d])
		}
	}

	console.log([transactions, validTransactions])

	Promise.all(validTransactions.map(addTransaction))

	return validTransactions
}

export async function classifyTransactionsFromEmails(
	transactions: Transaction[]
) {
	// Prepare email-like transaction format
	const emailTxs: EmailTransaction[] = transactions.map((e) => ({
		id: e.id,
		amount: parseInt(e.amount),
		vpa: e.receiver?.vpa ?? "",
		date: e.date,
		name: e.receiver?.name,
	}))

	// Map to retain original transactions by ID
	const originalTxMap = new Map(transactions.map((tx) => [tx.id, tx]))

	try {
		const res = await API.post("/gpt/classify", {
			transactions: emailTxs,
		})

		const categorizedEmailTxs = (res.data ?? []) as (EmailTransaction & {
			category?: string
		})[]

		const actualTransactions = categorizedEmailTxs.map((cat) => {
			const originalTx = originalTxMap.get(cat.id)
			return {
				updatedTx: {
					...(originalTx ?? {}),
					category: cat.category ?? "",
					amount: `${cat.amount}`,
				},
				originalTx: {
					...(originalTx ?? {}),
					amount: `${cat.amount}`,
				},
			}
		})

		// Update only if category was added
		const updatePromises = actualTransactions
			.filter((tx) => tx.updatedTx.category.length > 0)
			// @ts-ignore
			.map((tx) => editTransaction(tx.updatedTx, tx.originalTx))

		await Promise.all(updatePromises)

		return { error: null }
	} catch {
		return { error: "Error classifying!" }
	}
}
