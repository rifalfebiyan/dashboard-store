"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Warehouse, Package, TrendingUp, AlertTriangle, Edit } from "lucide-react";
import { API_URL } from "@/lib/utils";

type Product = {
  id: number;
  name: string;
  price: string;
  stock: number;
};

export function ManageStocks() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<string>("");

  // Edit stock modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newStockVal, setNewStockVal] = useState<string>("");
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalPages = Math.ceil(products.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedProducts = products.slice(startIndex, startIndex + itemsPerPage);

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_URL}/api/dashboard`);
      const data = await res.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      toast.error("Failed to load stocks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddStock = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const quantity = formData.get("quantity");
    
    if (!selectedProduct) {
      toast.error("Please select a product first");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/stocks/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: selectedProduct, quantity }),
      });
      if (res.ok) {
        toast.success("Stock added successfully!");
        e.currentTarget.reset();
        setSelectedProduct("");
        fetchData();
      } else {
        const err = await res.json();
        toast.error("Error: " + err.error);
      }
    } catch (e) {
      toast.error("Failed to add stock.");
    }
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setNewStockVal(product.stock.toString());
    setIsEditModalOpen(true);
  };

  const handleEditStock = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProduct) return;

    const qty = parseInt(newStockVal, 10);
    if (isNaN(qty) || qty < 0) {
      toast.error("Please enter a valid stock level");
      return;
    }

    setIsSubmittingEdit(true);
    try {
      const res = await fetch(`${API_URL}/api/stocks/${editingProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: qty }),
      });

      if (res.ok) {
        toast.success("Stock level updated successfully!");
        setIsEditModalOpen(false);
        setEditingProduct(null);
        setNewStockVal("");
        fetchData();
      } else {
        const err = await res.json();
        toast.error("Error: " + err.error);
      }
    } catch (error) {
      toast.error("Failed to update stock level.");
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading stock levels...</div>;
  }

  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const lowStockCount = products.filter(p => p.stock <= 10 && p.stock > 0).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-amber-500/20">
          <Warehouse className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Stocks</h1>
          <p className="text-sm text-muted-foreground">Monitor inventory levels and restock items.</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-emerald-900/10 border-emerald-200 dark:border-emerald-800">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Items</p>
              <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{totalStock.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/20 dark:to-amber-900/10 border-amber-200 dark:border-amber-800">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Low Stock</p>
              <p className="text-xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">{lowStockCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border bg-gradient-to-br from-red-50 to-red-100/50 dark:from-red-950/20 dark:to-red-900/10 border-red-200 dark:border-red-800">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10">
              <Package className="h-4 w-4 text-red-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Out of Stock</p>
              <p className="text-xl font-bold text-red-700 dark:text-red-400 tabular-nums">{outOfStockCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Restock Form */}
      <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-amber-500 to-orange-600">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg text-white/95 flex items-center gap-2">
            <Plus className="h-5 w-5" /> Restock Product
          </CardTitle>
          <CardDescription className="text-white/70">Select a product and add stock quantity.</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleAddStock} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/80">Select Product</label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full h-8 rounded-lg border-0 bg-white text-gray-900 px-2.5 py-1 text-sm shadow-inner focus:ring-2 focus:ring-white/50 outline-none"
                >
                  <option value="">Choose a Product</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id.toString()}>
                      {p.name} (Current: {p.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/80">Quantity to Add</label>
                <div className="flex gap-2">
                  <Input type="number" name="quantity" required placeholder="50" min="1" className="flex-1 bg-white text-gray-900 placeholder:text-gray-500 focus-visible:ring-2 focus-visible:ring-white/50 border-0 shadow-inner" />
                  <Button type="submit" className="bg-white text-amber-700 hover:bg-white/90 shadow-lg font-semibold px-6">
                    <Plus className="w-4 h-4 mr-1" /> Add
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card className="border shadow-sm rounded-lg">
        <CardHeader className="pb-4 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg">Inventory Levels</CardTitle>
            <CardDescription>Real-time stock quantities for all products</CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs">{products.length} products</Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-16 text-center font-semibold">#</TableHead>
                <TableHead className="font-semibold">Product Name</TableHead>
                <TableHead className="font-semibold text-right">Stock Level</TableHead>
                <TableHead className="font-semibold text-center w-28">Status</TableHead>
                <TableHead className="font-semibold text-center w-24">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayedProducts.length > 0 ? (
                displayedProducts.map((p, index) => (
                  <TableRow key={p.id} className="group transition-colors">
                    <TableCell className="text-center text-muted-foreground text-sm">{startIndex + index + 1}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          p.stock > 10 ? 'bg-emerald-100 dark:bg-emerald-900/30' :
                          p.stock > 0 ? 'bg-amber-100 dark:bg-amber-900/30' :
                          'bg-red-100 dark:bg-red-900/30'
                        }`}>
                          <Package className={`h-4 w-4 ${
                            p.stock > 10 ? 'text-emerald-600 dark:text-emerald-400' :
                            p.stock > 0 ? 'text-amber-600 dark:text-amber-400' :
                            'text-red-600 dark:text-red-400'
                          }`} />
                        </div>
                        <span className="font-medium">{p.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-bold text-lg tabular-nums">{p.stock}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={p.stock > 10 ? 'default' : p.stock > 0 ? 'secondary' : 'destructive'}
                        className={p.stock > 10 ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400' : ''}>
                        {p.stock > 10 ? 'In Stock' : p.stock > 0 ? 'Low Stock' : 'Out of Stock'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(p)}
                        className="h-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/20 gap-1 text-xs opacity-60 group-hover:opacity-100 transition-opacity"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <Warehouse className="w-10 h-10 mb-3 opacity-20" />
                      <p className="font-medium">No inventory data</p>
                      <p className="text-sm">Add products first to manage stock.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, products.length)} of {products.length} products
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

      {/* Edit Stock Modal Overlay */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-950 border dark:border-zinc-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <CardHeader className="pb-2 bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <CardTitle className="text-lg flex items-center gap-2">
                <Edit className="h-5 w-5" /> Edit Stock Level
              </CardTitle>
              <CardDescription className="text-white/80">Set absolute stock level for "{editingProduct.name}"</CardDescription>
            </CardHeader>
            
            <form onSubmit={handleEditStock} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Current Stock Level
                </label>
                <div className="text-base font-bold text-foreground bg-secondary/30 px-3 py-2 rounded-lg border">
                  {editingProduct.stock} units
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  New Stock Level (Absolute)
                </label>
                <Input
                  type="number"
                  min="0"
                  required
                  value={newStockVal}
                  onChange={(e) => setNewStockVal(e.target.value)}
                  className="w-full h-10 border bg-white dark:bg-zinc-900 font-semibold"
                  placeholder="e.g. 50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingProduct(null);
                    setNewStockVal("");
                  }}
                  className="text-xs h-9 animate-in duration-200"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs h-9 font-semibold"
                  disabled={isSubmittingEdit}
                >
                  {isSubmittingEdit ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

