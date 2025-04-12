export interface User {
	id?: number | null
	email: string
	password: string
	bank?: string | null
	authorized: boolean
	transactions?: Transaction[] | null
}

export interface Receiver {
	id?: number | null
	vpa: string
	name: string
	user_id?: number
	default_category?: string | null
	user_set_name?: string
	transactions?: Transaction[] | null
}

export interface Transaction {
	id?: number | null
	amount: string
	from_user_id?: number
	to_receiver_id?: number
	category?: string | null
	name: string
	date: string
	user?: User | null
	receiver?: Receiver
}

// not needed on fe
// export interface AuthSession {
// 	id?: number | null
// 	user_id: number
// 	session_token: string
// 	created_at: string // Use string if receiving ISO date strings from backend
// }
