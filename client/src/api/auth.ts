import { mutate } from "swr"
import { API } from "./api"
import { clearPin } from "./pin"

export async function sign_in({
	email,
	password,
}: {
	email: string
	password: string
	bank?: string
}) {
	try {
		const res = await API.post(`/auth/sign_in`, {
			email,
			password,
		})

		mutate(`/auth/user_info`)

		if (res.status < 300) {
			return { ok: true, error: null }
		} else {
			return { ok: false, error: "Server error or invalid credentials!" }
		}
	} catch {
		mutate(`/auth/user_info`)
		return { ok: false, error: "Unknown error" }
	}
}

export async function sign_up({
	email,
	password,
	bank
}: {
	email: string
	password: string
	bank?: string
}) {
	try {
		const res = await API.post(`/auth/sign_up`, {
			email,
			password,
			bank: bank ?? ""
		})

		if (res.status < 300) {
			return { ok: true, error: null }
		} else {
			return { ok: false, error: "Server error or invalid credentials!" }
		}
	} catch {
		mutate(`/auth/user_info`)
		return { ok: false, error: "Unknown error" }
	}
}

export async function logout() {
	try {
		const res = await API.post(`/auth/logout`)

		if (res.status < 300) {
			clearPin()
			return { ok: true, error: null }
		} else {
			return { ok: false, error: "Server error or invalid credentials!" }
		}
	} catch {
		mutate(`/auth/user_info`)
		return { ok: false, error: "Unknown error" }
	}
}
