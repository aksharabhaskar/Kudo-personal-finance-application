import useSWR from "swr"
import { useTransactions } from "./transactions"
import { API } from "./api"

export default function useAnalysis(budget: number) {
	const {
		data: transactions,
		isLoading: transactionsLoading,
		error: transactionsError,
	} = useTransactions()

	const { data, isLoading, error } = useSWR<string | undefined | null>(
		!transactions || transactions.length < 1 ? null : "/gpt/analysis",
		async (url: string) => {
			const res = await API.post(url, {
				transactions,
				budget: Math.floor(budget),
			})
			return res.data?.result as string
		},
		{
			revalidateOnFocus: false,
			revalidateIfStale: false,
			revalidateOnReconnect: false,
		}
	)

	return {
		data: data ?? null,
		isLoading: isLoading || transactionsLoading,
		error: error || transactionsError,
	}
}

export function useClassification(budget: number) {
	const {
		data: transactions,
		isLoading: transactionsLoading,
		error: transactionsError,
	} = useTransactions()

	const { data, isLoading, error } = useSWR<string | undefined | null>(
		!transactions || transactions.length < 1 ? null : "/gpt/analysis",
		async (url: string) => {
			const res = await API.post(url, {
				transactions,
				budget: Math.floor(budget),
			})
			return res.data?.result as string
		},
		{
			revalidateOnFocus: false,
			revalidateIfStale: false,
			revalidateOnReconnect: false,
		}
	)

	return {
		data: data ?? null,
		isLoading: isLoading || transactionsLoading,
		error: error || transactionsError,
	}
}
