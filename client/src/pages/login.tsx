import { useState } from "react"
import { Link, useLocation } from "wouter"
import { sign_in, sign_up } from "../api/auth"
import { useEnsureAuthenticated } from "../api/ensureAuthenticated"

export default function LoginPage() {
	useEnsureAuthenticated(false, false)
	const [_, redirect] = useLocation()
	const [email, setEmail] = useState("")
	const [password, setPassword] = useState("")
	const [signingUp, setSigningUp] = useState(false)
	const [loginError, setError] = useState<string | null>(null)
	const [bank, setBank] = useState("")

	async function action() {
		setError("Loading...")
		const fnToCall = signingUp ? sign_up : sign_in

		const { ok, error } = await fnToCall({
			email,
			password,
			bank,
		})

		if (!ok) {
			// console.log("ERRORR!!!!")
			setError(error ?? "Unknown error!")
			return
		}

		setError("Successful!")
		// console.log("Successful!")
		setTimeout(() => {
			console.log("Redirecting...")
			redirect("/transactions")
		}, 500)
	}

	// console.log(loginError)

	return (
		<div className="flex justify-center items-center h-screen">
			<div className="bg-white p-8 rounded-xl shadow-md w-full md:w-[30rem]">
				<h2 className="text-2xl font-bold text-center mb-6">
					{signingUp ? "Sign Up for" : "Sign In to"}{" "}Kudo
				</h2>

				<div className="flex flex-col space-y-4">
					<input
						type="email"
						placeholder="Email"
						className="border border-gray-300 rounded px-3 py-2"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
					/>
					<input
						type="password"
						placeholder="Password"
						className="border border-gray-300 rounded px-3 py-2"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
					/>
					{signingUp && (
						<select
							className="border border-gray-300 rounded px-3 py-2"
							value={bank}
							onChange={(e) => setBank(e.target.value)}
						>
							<option value="">Select Bank</option>
							<option value="icici">ICICI Bank</option>
							<option value="idfc">IDFC Bank</option>
							<option value="hdfc">HDFC Bank</option>
						</select>
					)}
					<button
						className="w-full p-2 shadow-md bg-[#083A6E] text-white py-2 rounded hover:bg-blue-900"
						onClick={() => action()}
					>
						{signingUp ? "Sign Up" : "Sign In"}
					</button>
					<button
						onClick={() => setSigningUp(!signingUp)}
						className="text-[#083A6E] hover:underline"
					>
						{signingUp ? "Sign in instead" : "Sign up instead"}
					</button>
					{loginError}
				</div>
			</div>
		</div>
	)
}
