export default function Header() {
	return (
		<div className="px-6 py-6 pt-6 bg-[#083A6E] text-white shadow-md flex flex-row justify-between gap-2 items-center">
			<div className="flex flex-row gap-2 items-center">
				<img src="/kudo_logo.png" height={36} width={36} />
				<h4 className="text-2xl">Kudo</h4>
			</div>
			<div className="flex flex-col text-right text-sm">
				{/* <p>TechTank 2025</p> */}
				<div className="text-xs uppercase tracking-widest font-light">
					Built by
				</div>
				<p className="font-medium">Team Koi Pond</p>
			</div>
		</div>
	)
}
