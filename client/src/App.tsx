import "./App.css"
import { Route, Switch } from "wouter"
import LoginPage from "./pages/login"
import TransactionsPage from "./pages/transactions"
import BudgetPage from "./pages/budget"
import PinPage from "./pages/pin"
import Header from "./components/Header"

export default function App() {
	return (
		<div className="w-screen h-screen y-overflow-auto flex flex-col gap-0 font-bold bg-gray-100">
			<Header />
			<div className="p-6 flex flex-col gap-4">
				<Switch>
					<Route path="/" component={LoginPage} />
					<Route path="/pin" component={PinPage} />
					<Route path="/transactions" component={TransactionsPage} />
					<Route path="/budget" component={BudgetPage} />
				</Switch>
			</div>
		</div>
	)
}
