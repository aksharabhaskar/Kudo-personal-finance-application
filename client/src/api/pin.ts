// pin.ts

const PIN_KEY = "user_pin"

export function savePin(pin: string): void {
	if (pin.length !== 6 || !/^\d{6}$/.test(pin)) {
		throw new Error("PIN must be exactly 6 digits.")
	}
	localStorage.setItem(PIN_KEY, pin)
}

export function loadPin(): string | null {
	return localStorage.getItem(PIN_KEY)
}

export function clearPin() {
	return localStorage.removeItem(PIN_KEY)
}
