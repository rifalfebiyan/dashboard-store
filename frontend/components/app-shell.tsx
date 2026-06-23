import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset className="overflow-y-auto max-h-screen">
				<div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/40 px-4 py-3 md:px-6">
					<AppHeader />
				</div>
				<div className="flex flex-1 flex-col gap-4 p-4 md:p-6">{children}</div>
			</SidebarInset>
		</SidebarProvider>
	);
}
