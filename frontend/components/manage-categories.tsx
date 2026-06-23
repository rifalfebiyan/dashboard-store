"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, FolderOpen, Layers } from "lucide-react";
import { API_URL } from "@/lib/utils";

type Category = {
  id: number;
  name: string;
  description?: string;
};

export function ManageCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalPages = Math.ceil(categories.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedCategories = categories.slice(startIndex, startIndex + itemsPerPage);

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_URL}/api/categories`);
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (error) {
      console.error("Failed to fetch categories:", error);
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name");
    const description = formData.get("description");

    try {
      const res = await fetch(`${API_URL}/api/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      if (res.ok) {
        toast.success("Category created successfully!");
        e.currentTarget.reset();
        fetchCategories();
      } else {
        const err = await res.json();
        toast.error("Error: " + err.error);
      }
    } catch (e) {
      toast.error("Failed to create category.");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this category? Products under it will become uncategorized.")) return;
    try {
      const res = await fetch(`${API_URL}/api/categories/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Category deleted!");
        fetchCategories();
      } else {
        toast.error("Failed to delete category.");
      }
    } catch (e) {
      toast.error("Failed to delete category.");
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading categories...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/20">
          <Layers className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Categories</h1>
          <p className="text-sm text-muted-foreground">Organize your products into logical groups.</p>
        </div>
      </div>

      {/* Add Category Form */}
      <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-blue-500 to-indigo-600">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg text-white/95 flex items-center gap-2">
            <Plus className="h-5 w-5" /> Add New Category
          </CardTitle>
          <CardDescription className="text-white/70">Create a new category for your product catalog.</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/80">Category Name</label>
                <Input type="text" name="name" required placeholder="e.g. Electronics" className="bg-white text-gray-900 placeholder:text-gray-500 focus-visible:ring-2 focus-visible:ring-white/50 border-0 shadow-inner" />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/80">Description</label>
                <div className="flex gap-2">
                  <Input type="text" name="description" placeholder="Optional description..." className="flex-1 bg-white text-gray-900 placeholder:text-gray-500 focus-visible:ring-2 focus-visible:ring-white/50 border-0 shadow-inner" />
                  <Button type="submit" className="bg-white text-blue-700 hover:bg-white/90 shadow-lg font-semibold px-6">
                    <Plus className="w-4 h-4 mr-1" /> Save
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Category List */}
      <Card className="border shadow-sm rounded-lg">
        <CardHeader className="pb-4 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg">Category List</CardTitle>
            <CardDescription>All product categories in your store</CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs">{categories.length} categories</Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-16 text-center font-semibold">#</TableHead>
                <TableHead className="font-semibold">Category Name</TableHead>
                <TableHead className="font-semibold">Description</TableHead>
                <TableHead className="w-20 text-center font-semibold">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayedCategories.length > 0 ? (
                displayedCategories.map((c, index) => (
                  <TableRow key={c.id} className="group transition-colors">
                    <TableCell className="text-center text-muted-foreground text-sm">{startIndex + index + 1}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                          <FolderOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <span className="font-medium">{c.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">{c.description || "—"}</TableCell>
                    <TableCell className="text-center">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 opacity-60 group-hover:opacity-100 transition-opacity" onClick={() => handleDelete(c.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <Layers className="w-10 h-10 mb-3 opacity-20" />
                      <p className="font-medium">No categories yet</p>
                      <p className="text-sm">Create your first category above.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, categories.length)} of {categories.length} categories
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
