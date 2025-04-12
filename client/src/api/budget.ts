import { Transaction } from "./types"

interface CategorizedTransactions {
	[month: string]: {
		[type: string]: Transaction[]
	}
}

export function categorizeTransactions(
	transactions: Transaction[]
): CategorizedTransactions {
	const categorized: CategorizedTransactions = {}

	for (const txn of transactions) {
		const { date, category } = txn

		if (!category) continue
        const month = date.slice(0, 7)

		if (!categorized[month]) {
			categorized[month] = {}
		}

		if (!categorized[month][category]) {
			categorized[month][category] = []
		}

		categorized[month][category].push(txn)
	}

	return categorized
}

