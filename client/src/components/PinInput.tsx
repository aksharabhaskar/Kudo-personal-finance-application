// PinInput.tsx
import React, { useState } from "react"
import { loadPin, savePin } from "../api/pin"

export function PinInput() {
	const [pin, setPin] = useState(loadPin() || "")
	const [message, setMessage] = useState("")

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value
		if (/^\d{0,6}$/.test(value)) {
			setPin(value)
		}
	}

	const handleSave = () => {
		try {
			savePin(pin)
			setMessage("PIN saved successfully.")
		} catch {
			setMessage("Invalid PIN. Please enter exactly 6 digits.")
		}
	}

	return (
		<div className="max-w-sm mx-auto p-4 border rounded-lg shadow">
			<h2 className="text-lg font-semibold mb-2">Set Your 6-Digit PIN</h2>
			<input
				type="number"
				value={pin}
				onChange={handleChange}
				className="w-full px-3 py-2 border rounded mb-2"
				placeholder="Enter 6-digit PIN"
			/>
			<button
				onClick={handleSave}
				className="w-full bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700"
			>
				Save PIN
			</button>
			{message && <p className="mt-2 text-sm text-gray-700">{message}</p>}
		</div>
	)
}

export default PinInput
