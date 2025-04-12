import { useEffect, useRef, useState } from "react"
import { loadPin, savePin } from "../api/pin"
import { useEnsureAuthenticated } from "../api/ensureAuthenticated"
import { useLocation } from "wouter"
import { API } from "../api/api"
import { decryptTransactionData } from "../api/secureTransaction"
import { Transaction } from "../api/types"

function validatePinAndShowTransaction(
	pin: string,
	transactions: Transaction[]
): { isValid: boolean; transaction?: Transaction; message: string } {
	savePin(pin)

	if (transactions.length === 0) {
		return {
			isValid: true,
			message: "No transactions to process.",
		}
	}

	const firstTransaction = transactions[0]

	console.log(firstTransaction)

	if (firstTransaction.amount === "" || firstTransaction.amount === null) {
		return {
			isValid: false,
			transaction: firstTransaction,
			message: "PIN is invalid – transaction blocked.",
		}
	}

	return {
		isValid: true,
		transaction: firstTransaction,
		message: "Transaction approved.",
	}
}

export default function PinPage() {
	useEnsureAuthenticated(true, false)
	const [_, redirect] = useLocation()

	const PIN_LENGTH = 6
	const [pinArray, setPinArray] = useState(Array(PIN_LENGTH).fill(""))
	const inputsRef = useRef<HTMLInputElement[]>([])
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const storedPin = loadPin()
		if (storedPin) {
			const splitPin = storedPin.split("").slice(0, PIN_LENGTH)
			setPinArray([
				...splitPin,
				...Array(PIN_LENGTH - splitPin.length).fill(""),
			])
		}
	}, [])

	async function onSavePin() {
		setError(null)
		const pin = pinArray.join("")

		savePin(pin)

		let transactions: Transaction[] = []
		try {
			const rawTransactions = (await API.get("/transactions/browse"))
				.data as Transaction[]
			transactions = await Promise.all(
				rawTransactions.map(decryptTransactionData)
			)
		} catch {
			setError("Could not fetch transactions!")
			return
		}

		const result = validatePinAndShowTransaction(pin, transactions)

		if (!result.isValid) {
			console.log(result.message)
			if (result.transaction) {
				console.log("Blocked transaction:", result.transaction)
			}
			setError(result.message)
			return
		}
		// else {
		// 	console.log(result.message)
		// 	console.log("Transaction details:", result.transaction)
		// }

		if (loadPin() !== pin) {
			try {
				savePin(pin)
				console.log("Saved pin! Redirecting to login..")
			} catch {
				setError("Invalid PIN! Could not save")
			}
		}

		if (loadPin()?.length === 6) {
			redirect("/")
		}
	}

	const handleChange = (index: number, value: string) => {
		if (!/^\d?$/.test(value)) return // Allow only single digit
		const newPin = [...pinArray]
		newPin[index] = value
		setPinArray(newPin)

		// Move to next input
		if (value && index < PIN_LENGTH - 1) {
			inputsRef.current[index + 1]?.focus()
		}
	}

	const handleKeyDown = (
		e: React.KeyboardEvent<HTMLInputElement>,
		index: number
	) => {
		if (e.key === "Backspace" && !pinArray[index] && index > 0) {
			inputsRef.current[index - 1]?.focus()
		}
	}

	return (
		<div className="w-screen h-screen flex justify-center items-center">
			<div className="bg-white p-8 flex flex-col gap-4 rounded-xl shadow-md w-full md:w-[30rem]">
				<label
					htmlFor="pin"
					className="text-lg font-medium text-center"
				>
					Enter PIN
				</label>
				<div className="flex justify-center gap-1 md:gap-4">
					{pinArray.map((digit, index) => (
						<input
							key={index}
							type="text"
							inputMode="numeric"
							maxLength={1}
							value={digit}
							ref={(el) => {
								if (el) inputsRef.current[index] = el
							}}
							onChange={(e) =>
								handleChange(index, e.target.value)
							}
							onKeyDown={(e) => handleKeyDown(e, index)}
							className="w-10 h-10 text-xl md:w-12 md:h-12 md:text-2xl text-center border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
						/>
					))}
				</div>

				<button
					className="w-full p-2 shadow-md bg-blue-600 text-white py-2 rounded hover:bg-blue-700 cursor-pointer"
					onClick={onSavePin}
				>
					Save PIN
				</button>

				{error ? (
					<p className="text-red-600 text-center">{error}</p>
				) : null}
			</div>
		</div>
	)
}
