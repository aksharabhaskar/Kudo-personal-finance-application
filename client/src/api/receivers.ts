import useSWR from "swr"
import { fetcher } from "./api"
import { decryptReceiverData } from "./secureTransaction"
import { Receiver } from "./types"

export function useReceivers() {
	return useSWR<Receiver[] | null | undefined>(
		`/transactions/browse`,
		async (url: string) => {
			const txs = await fetcher(url)
			if (!txs) return null
			const decrypted = await Promise.all(txs.map(decryptReceiverData))
			return decrypted
		}
	)
}
