"use client";

import { useEffect, useState } from "react";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Delta, DeltaIcon, DeltaValue } from "@/components/delta";
import { API_URL } from "@/lib/utils";

type Stat = {
	label: string;
	value: string;
	delta: number;
	hint: string;
};

export function DashboardStats() {
	const [stats, setStats] = useState<Stat[]>([]);

	useEffect(() => {
		async function fetchStats() {
			try {
				const res = await fetch(`${API_URL}/api/dashboard`);
				const data = await res.json();
				if (data.stats) {
					setStats([
						{
							label: "Total Revenue",
							value: `Rp ${data.stats.totalRevenue.toLocaleString('id-ID')}`,
							delta: 12.5, // Dummy delta
							hint: "vs prior 30 days",
						},
						{
							label: "Total Orders",
							value: data.stats.totalOrders.toString(),
							delta: 5.2,
							hint: "vs prior 30 days",
						},
						{
							label: "Average Order Value",
							value: `Rp ${Math.round(data.stats.avgOrderValue).toLocaleString('id-ID')}`,
							delta: -2.4,
							hint: "vs prior 30 days",
						},
						{
							label: "Items in Stock",
							value: data.stats.itemsInStock.toString(),
							delta: 1.2,
							hint: "vs prior 30 days",
						},
					]);
				}
			} catch (e) {
				console.error("Failed to load stats", e);
			}
		}
		fetchStats();
	}, []);

	if (stats.length === 0) {
		return <div className="animate-pulse text-muted-foreground p-4">Loading stats...</div>;
	}

	return (
		<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			{stats.map((s) => (
				<StatCard key={s.label} stat={s} />
			))}
		</div>
	);
}

function StatCard({ stat }: { stat: Stat }) {
	const { label, value, delta, hint } = stat;
	
	let gradientClass = "from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 text-slate-800 dark:text-slate-100";
	let iconBg = "bg-slate-200/50 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
	
	if (label === "Total Revenue") {
		gradientClass = "from-indigo-500 via-indigo-600 to-violet-700 text-white border-indigo-400/30";
		iconBg = "bg-white/20 text-white";
	}
	if (label === "Total Orders") {
		gradientClass = "from-cyan-500 via-cyan-600 to-blue-700 text-white border-cyan-400/30";
		iconBg = "bg-white/20 text-white";
	}
	if (label === "Average Order Value") {
		gradientClass = "from-amber-400 via-orange-500 to-orange-600 text-white border-orange-400/30";
		iconBg = "bg-white/20 text-white";
	}
	if (label === "Items in Stock") {
		gradientClass = "from-rose-400 via-rose-500 to-red-600 text-white border-rose-400/30";
		iconBg = "bg-white/20 text-white";
	}

	return (
		<Card className={`relative overflow-hidden bg-gradient-to-br ${gradientClass} transition-all hover:-translate-y-1 hover:shadow-xl duration-300 border shadow-md`}>
			{/* Decorative background glow */}
			<div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
			<div className="absolute -left-6 -bottom-6 w-32 h-32 bg-black/10 rounded-full blur-3xl pointer-events-none"></div>

			<CardHeader className="relative z-10 pb-2">
				<CardTitle className="font-medium text-sm text-white/90">
					{label}
				</CardTitle>
			</CardHeader>
			<CardContent className="relative z-10 pb-2">
				<p className="font-bold text-3xl tabular-nums tracking-tight">
					{value}
				</p>
			</CardContent>
			<CardFooter className="relative z-10 gap-2 text-xs pt-4 border-t border-white/10 mt-2 bg-black/5">
				<Delta value={delta} variant="default" className={`px-2 py-0.5 rounded-full font-medium ${iconBg} shadow-sm`}>
					<DeltaIcon />
					<DeltaValue />
				</Delta>
				<span className="text-white/80">{hint}</span>
			</CardFooter>
		</Card>
	);
}
