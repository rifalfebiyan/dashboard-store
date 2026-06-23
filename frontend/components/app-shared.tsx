import type { ReactNode } from "react";
import { LayoutGrid, FolderOpen, Package, Warehouse, ShoppingCart } from "lucide-react";

export type SidebarNavItem = {
	title: string;
	path?: string;
	icon?: ReactNode;
	isActive?: boolean;
	subItems?: SidebarNavItem[];
};

export type SidebarNavGroup = {
	label: string;
	items: SidebarNavItem[];
};

export const navGroups: SidebarNavGroup[] = [
	{
		label: "Store Management",
		items: [
			{
				title: "Dashboard",
				path: "/",
				icon: <LayoutGrid />,
			},
			{
				title: "Categories",
				path: "/categories",
				icon: <FolderOpen />,
			},
			{
				title: "Products",
				path: "/products",
				icon: <Package />,
			},
			{
				title: "Stocks",
				path: "/stocks",
				icon: <Warehouse />,
			},
			{
				title: "Purchases",
				path: "/purchases",
				icon: <ShoppingCart />,
			},
		],
	},
];

export const footerNavLinks: SidebarNavItem[] = [];

export const navLinks: SidebarNavItem[] = [
	...navGroups.flatMap((group) =>
		group.items.flatMap((item) =>
			item.subItems?.length ? [item, ...item.subItems] : [item]
		)
	),
	...footerNavLinks,
];
