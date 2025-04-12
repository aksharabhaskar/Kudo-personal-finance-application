import { useEffect, useState } from "react"
import { Link } from "wouter"
import { useEnsureAuthenticated } from "../api/ensureAuthenticated"
import useAnalysis from "../api/gpt"
import { useTransactions } from "../api/transactions"
import { categorizeTransactions } from "../api/budget"
import Markdown from "react-markdown"

export default function BudgetPage() {
	useEnsureAuthenticated()
	const [monthlyBudget, setMonthlyBudget] = useState("")

	// Parse budget safely
	const parsedBudget = parseInt(monthlyBudget)
	const { data, isLoading, error } = useAnalysis(
		!isNaN(parsedBudget) ? parsedBudget : 0
	)

	const {
		data: transactions,
		isLoading: transactionsLoading,
		error: transactionsError,
	} = useTransactions()

	// Only categorize if transactions are available
	const budget = transactions ? categorizeTransactions(transactions) : {}

	useEffect(() => {
		const savedBudget = localStorage.getItem("monthlyBudget")
		if (savedBudget) {
			setMonthlyBudget(savedBudget)
		}
	}, [])

	useEffect(() => {
		localStorage.setItem("monthlyBudget", monthlyBudget)
	}, [monthlyBudget])

	if (transactionsLoading) return <p>Loading transactions...</p>
	if (transactionsError)
		return <p>Error loading transactions: {transactionsError.message}</p>

	return (
		<div className=" bg-gray-100 h-screen overflow-y-auto flex flex-col gap-6">
			<div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2 w-full">
				<h1 className="text-3xl font-bold text-gray-800">Budget</h1>
				<Link href="/transactions">
					<a className="text-[#083A6E] hover:underline">
						Back to transactions
					</a>
				</Link>
			</div>

			<div className="bg-white p-6 rounded-xl shadow w-full">
				<label className="block text-sm font-medium text-gray-700 mb-2">
					Enter your monthly budget
				</label>
				<input
					type="number"
					placeholder="e.g. 2500"
					value={monthlyBudget}
					onChange={(e) => setMonthlyBudget(e.target.value)}
					className="border border-gray-300 rounded px-4 py-2 w-full"
				/>
			</div>

			{/* Budget Table by Month and Category */}
			{Object.entries(budget).map(([month, categories]) => (
				<div
					key={month}
					className="bg-white p-6 rounded-xl shadow w-full flex flex-col"
				>
					<h2 className="text-xl font-semibold mb-4 text-gray-800">
						{month}
					</h2>
					<div className="overflow-x-auto">
						<table className="w-full text-left border-collapse min-w-md">
							<thead>
								<tr className="text-gray-600 border-b">
									<th className="py-2">Category</th>
									<th className="py-2">Transactions</th>
									<th className="py-2">Total</th>
								</tr>
							</thead>
							<tbody>
								{Object.entries(categories).map(
									([category, txns]) => (
										<tr
											key={category}
											className="border-b align-top"
										>
											<td className="py-2">{category}</td>
											<td className="py-2 space-y-1">
												{txns.map((txn, idx) => (
													<div key={idx}>
														₹
														{parseInt(
															txn.amount
														).toFixed(2)}
													</div>
												))}
											</td>
											<td className="py-2 font-semibold">
												₹
												{txns
													.reduce(
														(sum, txn) =>
															sum +
															parseInt(
																txn.amount
															),
														0
													)
													.toFixed(2)}
											</td>
										</tr>
									)
								)}
							</tbody>
						</table>
					</div>
				</div>
			))}

			{/* GPT-based analysis */}
			{isLoading && <p>Loading analysis...</p>}
			{error && (
				<p>
					Error fetching analysis:{" "}
					{JSON.stringify(error.message || error)}
				</p>
			)}
			{data && (
				<>
					<h4 className="uppercase text-bold text-center border-b-1 border-b-black">
						AI Analysis
					</h4>
					<Markdown>{data}</Markdown>
				</>
			)}

			{/* Optional JSON Debug
			<pre className="text-sm text-gray-500">
				{JSON.stringify(budget, null, 2)}
			</pre> */}
		</div>
	)
}
