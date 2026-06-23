import { DashboardStats } from "@/components/stats";
import { RevenueChart } from "@/components/revenue-chart";
import { LayoutDashboard } from "lucide-react";

export function Dashboard() {
	return (
		<div className="space-y-8">
			<div className="flex items-center gap-3">
				<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
					<LayoutDashboard className="h-5 w-5 text-white" />
				</div>
				<div>
					<h1 className="text-2xl font-bold tracking-tight">Store Overview</h1>
					<p className="text-sm text-muted-foreground">Welcome back! Here's what's happening with your store today.</p>
				</div>
			</div>
			<DashboardStats />
			<RevenueChart />
		</div>
	);
}
