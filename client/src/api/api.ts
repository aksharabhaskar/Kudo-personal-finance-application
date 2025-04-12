import axios from "axios"

export const BASE_URL = "https://server.techtank.ranjithrd.in"

export const API = axios.create({
	baseURL: BASE_URL,
	headers: {
		"Content-Type": "application/json",
	},
	withCredentials: true,
})

export const fetcher = (url: string) => API.get(url, {}).then((res) => res.data)
