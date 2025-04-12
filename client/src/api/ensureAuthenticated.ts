import useSWR from "swr"
import { fetcher } from "./api"
import { useEffect } from "react"
import { useLocation } from "wouter"
import { loadPin } from "./pin"

export function useEnsureAuthenticated(
	redirectIfNotAuthenticated: boolean = true,
	redirectIfPinNotFound: boolean = true
) {
	const [_, redirect] = useLocation()

	const {
		data: userDetails,
		isLoading,
		error,
	} = useSWR<{ email: string }>(`/auth/user_info`, fetcher)

	useEffect(() => {
		if (isLoading) return

		// Case 1: Require user to be authenticated
		if (redirectIfNotAuthenticated && (!userDetails || error)) {
			console.log("Redirecting to login...")
			redirect("/")
			return
		}

		// Case 2: User is authenticated and should go to /transactions
		if (!redirectIfNotAuthenticated && userDetails && !error) {
			console.log("Redirecting to transactions...")
			redirect("/transactions")
			return
		}

		// Case 3: Require PIN
		if (redirectIfPinNotFound && (!loadPin() || loadPin()?.length === 0)) {
			console.log("Redirecting to pin page...")
			redirect("/pin")
			return
		}
	}, [
		isLoading,
		userDetails,
		error,
		redirect,
		redirectIfNotAuthenticated,
		redirectIfPinNotFound,
	])

	return { userDetails, isLoading, error }
}
