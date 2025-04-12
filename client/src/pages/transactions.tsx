import { useEffect, useState } from "react"
import { logout } from "../api/auth"
import { useEnsureAuthenticated } from "../api/ensureAuthenticated"
import {
	addTransaction,
	deleteTransaction,
	editTransaction,
	useTransactions,
} from "../api/transactions"
import { Transaction } from "../api/types"
import { Link, useLocation } from "wouter"
import {
	addTransactionsFromEmails,
	classifyTransactionsFromEmails,
	getTransactionsFromEmails,
} from "../api/email"
import { useReceivers } from "../api/receivers"

export default function TransactionsPage() {
	const { userDetails } = useEnsureAuthenticated()
	const [_, redirect] = useLocation()
	const { data, isLoading, error } = useTransactions()
	const {
		data: receivers,
		isLoading: receiversLoading,
		error: receiversError,
	} = useReceivers()

	const transactions: Transaction[] = data ?? []

	const [editingIndex, setEditingIndex] = useState<number | null>(null)
	const [editedTx, setEditedTx] = useState<Transaction | null>(null)

	const [showExtraButtons, setShowExtraButtons] = useState(false)

	const [emailError, setEmailError] = useState<string | null>(null)

	const [newTx, setNewTx] = useState<Transaction>({
		id: null,
		to_receiver_id: 0,
		amount: "",
		name: "",
		category: "",
		date: new Date().toISOString().slice(0, 10),
		receiver: {
			vpa: "placeholder@bank",
			name: "",
			default_category: "",
		},
	})

	// useEffect(() => {
	// 	// handleGetTransactionsFromEmails()
	// }, [])

	const handleNewTxChange = (fieldPath: string, value: any) => {
		const txCopy = { ...newTx }
		const pathParts = fieldPath.split(".")
		if (pathParts.length === 1) {
			;(txCopy as any)[pathParts[0]] = value
		} else if (pathParts[0] === "receiver") {
			txCopy.receiver = {
				...txCopy.receiver,
				[pathParts[1]]: value,
			}
		}
		setNewTx(txCopy)
	}

	const handleNewTxAdd = async () => {
		if (!newTx.receiver.name || !newTx.amount) return
		try {
			await addTransaction(newTx)
			setNewTx({
				id: null,
				from_user_id: 1,
				to_receiver_id: 0,
				amount: "",
				name: "",
				category: "",
				date: new Date().toISOString().slice(0, 10),
				receiver: {
					id: 0,
					vpa: "placeholder@bank",
					name: "",
					user_id: 1,
					default_category: "",
				},
			})
		} catch (err) {
			console.error("Failed to add:", err)
		}
	}

	const handleEditClick = (index: number) => {
		setEditingIndex(index)
		setEditedTx({ ...transactions[index] })
	}

	const handleCancel = () => {
		setEditingIndex(null)
		setEditedTx(null)
	}

	const handleSave = async () => {
		if (editingIndex === null || !editedTx) return
		try {
			await editTransaction(editedTx, transactions[editingIndex])
			setEditingIndex(null)
			setEditedTx(null)
		} catch (err) {
			console.error("Failed to save:", err)
		}
	}

	const handleChange = (fieldPath: string, value: any) => {
		if (!editedTx) return

		const newTx = { ...editedTx }

		const pathParts = fieldPath.split(".")

		if (pathParts.length === 1) {
			;(newTx as any)[pathParts[0]] = value
		} else if (pathParts.length === 2 && pathParts[0] === "receiver") {
			newTx.receiver = {
				...newTx.receiver,
				[pathParts[1]]: value,
			}
		}

		setEditedTx(newTx)
	}

	const handleGetTransactionsFromEmails = async () => {
		setEmailError("Loading transactions from email...")

		const {
			error,
			redirect,
			transactions: emailTransactions,
		} = await getTransactionsFromEmails(userDetails?.email ?? "")

		if (redirect) {
			window.open(redirect, "_blank")
		}

		if (error && !redirect) {
			setEmailError(error)
		}

		console.log([error, redirect, emailTransactions])

		setEmailError("Loaded!")

		await addTransactionsFromEmails(
			emailTransactions,
			transactions,
			receivers ?? []
		)

		setTimeout(() => {
			setEmailError(null)
		}, 1500)
	}

	const handleClassifyTransactions = async () => {
		setEmailError("Classifying transactions......")

		const { error } = await classifyTransactionsFromEmails(transactions)

		if (error) {
			setEmailError(error)
		}

		setEmailError("Classified!")

		setTimeout(() => {
			setEmailError(null)
		}, 1500)
	}

	if (isLoading) return <p>Loading....</p>
	if (error) return <p>Error! {JSON.stringify(error?.message ?? error)}</p>

	return (
		<>
			<div className="flex flex-col md:flex-row md:justify-between w-full gap-2 ">
				<div className="text-3xl font-bold">Transactions</div>
				<div className="flex gap-4 mb-4 items-center flex-wrap md:flex-row">
					<Link href="/budget">
						<a className="bg-[#083A6E] rounded-md shadow-md text-white p-2 px-4 flex h-10">
							Go to budget
						</a>
					</Link>
					<button
						className="border-2 border-[#083A6E] text-[#083A6E] rounded-md shadow-md p-1.5 px-4 flex h-10"
						onClick={handleGetTransactionsFromEmails}
					>
						Sync With Mail
					</button>
					<button
						className="border-2 border-[#083A6E] text-[#083A6E] rounded-md shadow-md p-1.5 px-4 flex h-10"
						onClick={handleClassifyTransactions}
					>
						Auto-Classify
					</button>
					<button
						className="bg-[#083A6E] rounded-md shadow-md text-white p-2 flex h-10"
						onClick={() => setShowExtraButtons(!showExtraButtons)}
					>
						<svg
							className="w-6 h-6 text-gray-800 dark:text-white"
							aria-hidden="true"
							xmlns="http://www.w3.org/2000/svg"
							width="24"
							height="24"
							fill="none"
							viewBox="0 0 24 24"
						>
							<path
								stroke="currentColor"
								strokeLinecap="round"
								strokeWidth="2"
								d="M6 12h.01m6 0h.01m5.99 0h.01"
							/>
						</svg>
					</button>
					{showExtraButtons ? (
						<>
							<Link href="/pin">
								<a className="text-blue-600 hover:underline">
									Change Pin
								</a>
							</Link>
							<button
								className="text-red-600 hover:underline cursor-pointer"
								onClick={() => {
									logout()
									setTimeout(() => redirect("/"), 1000)
								}}
							>
								Logout
							</button>
						</>
					) : (
						<></>
					)}
				</div>
			</div>

			{emailError ? <p>{emailError}</p> : <></>}

			<div className="overflow-auto bg-white rounded-xl shadow">
				<table className="min-w-full text-sm text-left">
					<thead className="bg-gray-50 text-gray-600 uppercase text-xs">
						<tr>
							<th className="px-6 py-3">Date</th>
							<th className="px-6 py-3">Payee</th>
							<th className="px-6 py-3">Notes</th>
							<th className="px-6 py-3">Category</th>
							<th className="px-6 py-3 text-right">Payment</th>
							<th className="px-6 py-3 text-right">Edit</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-gray-200">
						{transactions.map((tx, idx) => {
							const isEditing = idx === editingIndex
							return (
								<tr key={idx} className="hover:bg-gray-50">
									<td className="px-6 py-4">
										{isEditing ? (
											<input
												type="date"
												className="rounded border-1 p-1"
												value={editedTx?.date || ""}
												onChange={(e) =>
													handleChange(
														"date",
														e.target.value
													)
												}
											/>
										) : (
											tx.date
										)}
									</td>
									<td className="px-6 py-4">
										{isEditing ? (
											<input
												type="text"
												className="rounded border-1 p-1"
												value={
													editedTx?.receiver.name ||
													""
												}
												onChange={(e) =>
													handleChange(
														"receiver.name",
														e.target.value
													)
												}
											/>
										) : (
											tx.receiver.name
										)}
									</td>
									<td className="px-6 py-4">
										{isEditing ? (
											<input
												type="text"
												className="rounded border-1 p-1"
												value={editedTx?.name || ""}
												onChange={(e) =>
													handleChange(
														"name",
														e.target.value
													)
												}
											/>
										) : (
											tx.name
										)}
									</td>
									<td className="px-6 py-4">
										{isEditing ? (
											<input
												type="text"
												className="rounded border-1 p-1"
												value={editedTx?.category || ""}
												onChange={(e) =>
													handleChange(
														"category",
														e.target.value
													)
												}
											/>
										) : (
											tx.category
										)}
									</td>
									<td className="px-6 py-4 text-right">
										{isEditing ? (
											<input
												type="number"
												className="rounded border-1 p-1 text-right"
												value={editedTx?.amount || 0}
												onChange={(e) =>
													handleChange(
														"amount",
														parseFloat(
															e.target.value
														)
													)
												}
											/>
										) : (
											tx.amount
										)}
									</td>
									<td className="px-6 py-4 text-right space-x-2">
										{isEditing ? (
											<div className="flex flex-row gap-2">
												<button
													onClick={handleSave}
													className="bg-green-700 text-white p-2 rounded-md"
												>
													Save
												</button>
												<button
													onClick={handleCancel}
													className="bg-red-700 text-white p-2 rounded-md"
												>
													Cancel
												</button>
											</div>
										) : (
											<div className="flex flex-row gap-2">
												<button
													onClick={() =>
														handleEditClick(idx)
													}
													className="bg-blue-700 p-2 rounded-md text-white"
												>
													Edit
												</button>
												<button
													onClick={() =>
														deleteTransaction(tx)
													}
													className="text-red-600 hover:underline"
												>
													Delete
												</button>
											</div>
										)}
									</td>
								</tr>
							)
						})}
						<tr className="bg-gray-100">
							<td className="px-6 py-4">
								<input
									type="date"
									value={newTx.date}
									onChange={(e) =>
										handleNewTxChange(
											"date",
											e.target.value
										)
									}
									className="rounded border-1 p-1"
								/>
							</td>
							<td className="px-6 py-4">
								<input
									type="text"
									value={newTx.receiver.name}
									onChange={(e) =>
										handleNewTxChange(
											"receiver.name",
											e.target.value
										)
									}
									className="rounded border-1 p-1"
								/>
							</td>
							<td className="px-6 py-4">
								<input
									type="text"
									value={newTx.name}
									onChange={(e) =>
										handleNewTxChange(
											"name",
											e.target.value
										)
									}
									className="rounded border-1 p-1"
								/>
							</td>
							<td className="px-6 py-4">
								<input
									type="text"
									value={newTx.category}
									onChange={(e) =>
										handleNewTxChange(
											"category",
											e.target.value
										)
									}
									className="rounded border-1 p-1"
								/>
							</td>
							<td className="px-6 py-4 text-right">
								<input
									type="number"
									value={newTx.amount}
									onChange={(e) =>
										handleNewTxChange(
											"amount",
											e.target.value
										)
									}
									className="rounded border-1 p-1 text-right"
								/>
							</td>
							<td className="px-6 py-4 text-right">
								<button
									onClick={handleNewTxAdd}
									className="bg-green-700 text-white shadow-md rounded-md p-2 px-4"
								>
									Add
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>
		</>
	)
}
