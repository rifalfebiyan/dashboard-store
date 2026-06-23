"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  ShoppingCart, 
  Ban, 
  ReceiptText, 
  Plus, 
  Minus,
  CheckCircle2, 
  XCircle, 
  Package, 
  Search, 
  Trash2, 
  History, 
  Sparkles, 
  Printer, 
  Check, 
  Armchair, 
  Bed, 
  Utensils, 
  Bath, 
  Lightbulb,
  CreditCard,
  QrCode,
  Coins
} from "lucide-react";
import { API_URL } from "@/lib/utils";

type Product = {
  id: number;
  name: string;
  price: string;
  stock: number;
  category_id?: number | null;
};

type Category = {
  id: number;
  name: string;
  description?: string;
};

type Purchase = {
  id: number;
  transaction_id: string;
  product_name: string;
  quantity: number;
  total_price: string;
  status: string;
  created_at: string;
};

type CartItem = {
  product: Product;
  quantity: number;
};

type GroupedTransaction = {
  transaction_id: string;
  created_at: string;
  status: string;
  items: {
    product_name: string;
    quantity: number;
    total_price: string;
  }[];
  total_price: number;
};

export function ManagePurchases() {
  const [products, setProducts] = useState<Product[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"cashier" | "history">("cashier");

  // Cashier POS states
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "qris" | "card">("cash");
  const [cashReceived, setCashReceived] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Receipt Modal state
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<{
    receiptId: string;
    items: CartItem[];
    subtotal: number;
    tax: number;
    total: number;
    paymentMethod: string;
    cashReceived: number;
    change: number;
    date: string;
  } | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Group purchases by transaction_id
  const groupedTransactions: GroupedTransaction[] = Object.values(
    purchases.reduce((acc, p) => {
      const txId = p.transaction_id || `TX-SINGLE-${p.id}`;
      if (!acc[txId]) {
        acc[txId] = {
          transaction_id: txId,
          created_at: p.created_at,
          status: p.status,
          items: [],
          total_price: 0,
        };
      }
      acc[txId].items.push({
        product_name: p.product_name,
        quantity: p.quantity,
        total_price: p.total_price,
      });
      acc[txId].total_price += parseFloat(p.total_price);
      
      // If any item in the transaction is cancelled, treat the transaction status as CANCELLED
      if (p.status === 'CANCELLED') {
        acc[txId].status = 'CANCELLED';
      }
      return acc;
    }, {} as Record<string, GroupedTransaction>)
  ).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const totalPages = Math.ceil(groupedTransactions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedTransactions = groupedTransactions.slice(startIndex, startIndex + itemsPerPage);

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_URL}/api/dashboard`);
      const data = await res.json();
      setProducts(data.products || []);
      setPurchases(data.purchases || []);
      setCategories(data.categories || []);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      toast.error("Failed to load cashier data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Cart operations
  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      toast.error(`"${product.name}" is out of stock`);
      return;
    }

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const currentQty = prevCart[existingIndex].quantity;
        if (currentQty >= product.stock) {
          toast.error(`Cannot add more. Limit reached (Stock: ${product.stock})`);
          return prevCart;
        }
        const newCart = [...prevCart];
        newCart[existingIndex].quantity += 1;
        toast.success(`Incremented quantity for ${product.name}`);
        return newCart;
      } else {
        toast.success(`Added ${product.name} to cart`);
        return [...prevCart, { product, quantity: 1 }];
      }
    });
  };

  const updateCartQuantity = (productId: number, qty: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }

    if (qty > product.stock) {
      toast.error(`Only ${product.stock} items available in stock`);
      return;
    }

    setCart((prevCart) =>
      prevCart.map((item) =>
        item.product.id === productId ? { ...item, quantity: qty } : item
      )
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.product.id !== productId));
    toast.success("Removed product from cart");
  };

  const clearCart = () => {
    setCart([]);
    setCashReceived("");
    toast.success("Cleared shopping cart");
  };

  // Calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + parseFloat(item.product.price) * item.quantity, 0);
  const taxRate = 0.11; // 11% PPN
  const cartTax = cartSubtotal * taxRate;
  const cartTotal = cartSubtotal + cartTax;

  const numericCashReceived = cashReceived === "" ? 0 : parseFloat(cashReceived);
  const cashChange = numericCashReceived - cartTotal;
  const isPaymentSufficient = paymentMethod !== "cash" || numericCashReceived >= cartTotal;

  // Checkout process
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Shopping cart is empty");
      return;
    }

    if (paymentMethod === "cash" && numericCashReceived < cartTotal) {
      toast.error("Cash amount received is insufficient");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/purchases/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            product_id: item.product.id.toString(),
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        // Generate receipt data
        const checkoutReceipt = {
          receiptId: data.transaction_id || "TX-" + Math.floor(100000 + Math.random() * 900000),
          items: [...cart],
          subtotal: cartSubtotal,
          tax: cartTax,
          total: cartTotal,
          paymentMethod: paymentMethod.toUpperCase(),
          cashReceived: paymentMethod === "cash" ? numericCashReceived : cartTotal,
          change: paymentMethod === "cash" ? Math.max(0, cashChange) : 0,
          date: new Date().toLocaleString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        };

        setReceiptData(checkoutReceipt);
        setShowReceipt(true);
        
        toast.success("Checkout successfully processed!");
        setCart([]);
        setCashReceived("");
        fetchData();
      } else {
        toast.error(`Checkout failed: ${data.error}`);
      }
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Failed to submit checkout transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelTransaction = async (transactionId: string) => {
    if (!confirm(`Are you sure you want to cancel transaction ${transactionId}? All products stock will be restored.`)) return;

    try {
      const res = await fetch(`${API_URL}/api/purchases/cancel-transaction/${transactionId}`, {
        method: "POST",
      });
      if (res.ok) {
        toast.success("Transaction cancelled successfully!");
        fetchData();
      } else {
        const errorData = await res.json();
        toast.error("Error: " + errorData.error);
      }
    } catch (error) {
      toast.error("Failed to cancel transaction");
    }
  };

  // Helper styles & icons
  const getCategoryIcon = (categoryId: number | null | undefined, name?: string) => {
    const id = categoryId || 0;
    const n = name?.toLowerCase() || "";
    if (id === 1 || n.includes("tamu") || n.includes("sofa") || n.includes("kursi") || n.includes("kivik")) {
      return <Armchair className="h-4 w-4" />;
    }
    if (id === 2 || n.includes("tidur") || n.includes("ranjang") || n.includes("kasur") || n.includes("malm")) {
      return <Bed className="h-4 w-4" />;
    }
    if (id === 3 || n.includes("dapur") || n.includes("makan") || n.includes("pisau") || n.includes("jokkmokk")) {
      return <Utensils className="h-4 w-4" />;
    }
    if (id === 4 || n.includes("mandi") || n.includes("wastafel") || n.includes("handuk") || n.includes("godmorgon")) {
      return <Bath className="h-4 w-4" />;
    }
    if (id === 5 || n.includes("cahaya") || n.includes("lampu") || n.includes("hektar") || n.includes("aröd")) {
      return <Lightbulb className="h-4 w-4" />;
    }
    return <Package className="h-4 w-4" />;
  };

  const getCategoryStyles = (categoryId: number | null | undefined) => {
    switch (categoryId) {
      case 1:
        return "from-amber-500/10 to-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-200/50";
      case 2:
        return "from-sky-500/10 to-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/50";
      case 3:
        return "from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/50";
      case 4:
        return "from-rose-500/10 to-pink-500/10 text-rose-600 dark:text-rose-400 border-rose-200/50";
      case 5:
        return "from-yellow-500/10 to-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200/50";
      default:
        return "from-purple-500/10 to-violet-500/10 text-purple-600 dark:text-purple-400 border-purple-200/50";
    }
  };

  // Filter products based on search & category
  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || p.category_id?.toString() === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getProductCartQty = (productId: number) => {
    const item = cart.find((i) => i.product.id === productId);
    return item ? item.quantity : 0;
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading cashier screen...</div>;
  }

  // Grouped stats
  const completedCount = groupedTransactions.filter(t => t.status === 'COMPLETED').length;
  const cancelledCount = groupedTransactions.filter(t => t.status === 'CANCELLED').length;
  const totalRevenue = purchases.filter(p => p.status === 'COMPLETED').reduce((sum, p) => sum + parseFloat(p.total_price), 0);

  return (
    <div className="space-y-6">
      {/* Top Header & Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-md shadow-violet-500/20">
            <ShoppingCart className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">XIONCO Store POS</h1>
            <p className="text-sm text-muted-foreground">Premium cash register cashier terminal.</p>
          </div>
        </div>

        <div className="flex items-center bg-muted p-1 rounded-xl w-fit self-start sm:self-center">
          <button
            onClick={() => setActiveTab("cashier")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === "cashier"
                ? "bg-white text-violet-700 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Coins className="h-4 w-4" />
            Cashier (POS)
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === "history"
                ? "bg-white text-violet-700 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <History className="h-4 w-4" />
            History & Stats
          </button>
        </div>
      </div>

      {activeTab === "cashier" ? (
        /* ==================== CASHIER POS TAB ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: PRODUCT CATALOG GRID */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Search & Category Filter */}
            <div className="flex flex-col gap-4 bg-card border rounded-2xl p-4 shadow-sm">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Cari produk interior / furniture..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11 bg-muted/40 border-0 focus-visible:ring-1 focus-visible:ring-violet-500/50 rounded-xl"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery("")} 
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground bg-secondary/80 px-1.5 py-0.5 rounded"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Horizontal Scroll Categories */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                <button
                  onClick={() => setSelectedCategory("all")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${
                    selectedCategory === "all"
                      ? "bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/10"
                      : "bg-secondary/40 text-muted-foreground border-transparent hover:bg-secondary/80"
                  }`}
                >
                  Semua Kategori
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id.toString())}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${
                      selectedCategory === cat.id.toString()
                        ? "bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/10"
                        : "bg-secondary/40 text-muted-foreground border-transparent hover:bg-secondary/80"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Catalog Grid */}
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProducts.map((p) => {
                  const cartQty = getProductCartQty(p.id);
                  const isOutOfStock = p.stock <= 0;
                  const isLowStock = p.stock > 0 && p.stock <= 10;
                  
                  return (
                    <Card 
                      key={p.id} 
                      className={`overflow-hidden border transition-all duration-200 flex flex-col group select-none hover:shadow-md hover:border-violet-300 dark:hover:border-zinc-700 ${
                        cartQty > 0 ? "border-violet-500/50 bg-violet-50/20 dark:bg-violet-950/5" : ""
                      }`}
                    >
                      {/* Product Thumbnail / Category Color */}
                      <div className={`h-24 bg-gradient-to-br flex items-center justify-center relative border-b ${
                        getCategoryStyles(p.category_id)
                      }`}>
                        <div className="scale-150 transition-transform duration-300 group-hover:scale-175 opacity-90">
                          {getCategoryIcon(p.category_id, p.name)}
                        </div>
                        {cartQty > 0 && (
                          <Badge className="absolute top-2 right-2 bg-violet-600 text-white hover:bg-violet-600 animate-in zoom-in-50">
                            {cartQty} di keranjang
                          </Badge>
                        )}
                      </div>

                      <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground truncate">
                              {categories.find((c) => c.id === p.category_id)?.name || "Produk"}
                            </span>
                            <Badge 
                              variant="secondary" 
                              className={`text-[10px] py-0 px-1.5 font-semibold ${
                                isOutOfStock 
                                  ? "bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400" 
                                  : isLowStock 
                                  ? "bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400" 
                                  : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400"
                              }`}
                            >
                              {isOutOfStock ? "Out of Stock" : `Stok: ${p.stock}`}
                            </Badge>
                          </div>
                          <h3 className="font-bold text-sm text-foreground line-clamp-2 leading-tight group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            {p.name}
                          </h3>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed">
                          <div className="flex flex-col">
                            <span className="text-[10px] text-muted-foreground">Harga</span>
                            <span className="font-extrabold text-sm text-foreground tabular-nums">
                              Rp {Number(p.price).toLocaleString("id-ID")}
                            </span>
                          </div>

                          {cartQty > 0 ? (
                            <div className="flex items-center bg-violet-100 dark:bg-zinc-800 rounded-lg p-0.5 border border-violet-200 dark:border-zinc-700">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 rounded-md hover:bg-white dark:hover:bg-zinc-700 text-violet-700 dark:text-violet-400"
                                onClick={() => updateCartQuantity(p.id, cartQty - 1)}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-6 text-center font-bold text-xs text-violet-900 dark:text-white tabular-nums">
                                {cartQty}
                              </span>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 rounded-md hover:bg-white dark:hover:bg-zinc-700 text-violet-700 dark:text-violet-400"
                                onClick={() => updateCartQuantity(p.id, cartQty + 1)}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              className="h-8 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold px-3 text-xs gap-1 transition-all"
                              disabled={isOutOfStock}
                              onClick={() => addToCart(p)}
                            >
                              <Plus className="h-3.5 w-3.5" /> Beli
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 bg-card border rounded-2xl text-center text-muted-foreground shadow-sm">
                <Package className="h-10 w-10 mb-3 opacity-25" />
                <p className="font-semibold">Produk tidak ditemukan</p>
                <p className="text-sm opacity-80">Ganti kata kunci pencarian Anda atau pilih kategori lain.</p>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: CASHIER CART & CHECKOUT PANEL */}
          <div className="lg:col-span-4 sticky top-24">
            <Card className="border shadow-md bg-card rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-13rem)] min-h-[520px]">
              {/* Header */}
              <div className="p-4 border-b bg-muted/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4.5 w-4.5 text-violet-600" />
                  <h2 className="font-bold text-sm">Keranjang Belanja</h2>
                  <Badge className="bg-violet-100 text-violet-700 border-0 hover:bg-violet-100 font-semibold py-0 text-xs">
                    {cart.reduce((sum, item) => sum + item.quantity, 0)} item
                  </Badge>
                </div>
                {cart.length > 0 && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={clearCart}
                    className="h-8 px-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 text-xs"
                  >
                    Clear All
                  </Button>
                )}
              </div>

              {/* Cart Item List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                {cart.length > 0 ? (
                  cart.map((item) => (
                    <div 
                      key={item.product.id} 
                      className="flex items-start justify-between gap-3 bg-muted/20 p-2.5 rounded-xl border border-muted"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs truncate text-foreground leading-tight">
                          {item.product.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          Rp {Number(item.product.price).toLocaleString("id-ID")}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <div className="flex items-center bg-white dark:bg-zinc-800 rounded-md border text-foreground scale-90 origin-right">
                          <button
                            className="h-6 w-6 flex items-center justify-center hover:bg-muted"
                            onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center font-bold text-[11px] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            className="h-6 w-6 flex items-center justify-center hover:bg-muted"
                            onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-[11px] font-bold text-foreground tabular-nums">
                          Rp {(parseFloat(item.product.price) * item.quantity).toLocaleString("id-ID")}
                        </span>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-muted-foreground hover:text-red-500 self-center p-1 rounded hover:bg-muted"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground/60 py-12">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-50/50 dark:bg-zinc-800 mb-3 text-violet-400">
                      <ShoppingCart className="h-6 w-6" />
                    </div>
                    <p className="font-semibold text-xs">Keranjang Kosong</p>
                    <p className="text-[11px] max-w-[180px] mt-1 mx-auto">
                      Pilih produk dari katalog di sebelah kiri untuk ditambahkan ke kasir.
                    </p>
                  </div>
                )}
              </div>

              {/* Summary and Pay Panel */}
              <div className="border-t bg-muted/40 p-4 space-y-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="tabular-nums">Rp {cartSubtotal.toLocaleString("id-ID")}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>PPN (11%)</span>
                    <span className="tabular-nums">Rp {cartTax.toLocaleString("id-ID")}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-foreground pt-1.5 border-t border-border/40">
                    <span>Total Belanja</span>
                    <span className="text-violet-600 dark:text-violet-400 tabular-nums">
                      Rp {cartTotal.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                {/* Payment Selection */}
                {cart.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-border/40">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod("cash");
                          setCashReceived("");
                        }}
                        className={`flex-1 flex flex-col items-center justify-center py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                          paymentMethod === "cash"
                            ? "bg-violet-600 border-violet-600 text-white shadow-sm"
                            : "bg-white border-border text-muted-foreground hover:bg-muted/50 dark:bg-zinc-900"
                        }`}
                      >
                        <Coins className="h-4 w-4 mb-0.5" /> Tunai
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod("qris");
                          setCashReceived(cartTotal.toString());
                        }}
                        className={`flex-1 flex flex-col items-center justify-center py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                          paymentMethod === "qris"
                            ? "bg-violet-600 border-violet-600 text-white shadow-sm"
                            : "bg-white border-border text-muted-foreground hover:bg-muted/50 dark:bg-zinc-900"
                        }`}
                      >
                        <QrCode className="h-4 w-4 mb-0.5" /> QRIS
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod("card");
                          setCashReceived(cartTotal.toString());
                        }}
                        className={`flex-1 flex flex-col items-center justify-center py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                          paymentMethod === "card"
                            ? "bg-violet-600 border-violet-600 text-white shadow-sm"
                            : "bg-white border-border text-muted-foreground hover:bg-muted/50 dark:bg-zinc-900"
                        }`}
                      >
                        <CreditCard className="h-4 w-4 mb-0.5" /> Kartu
                      </button>
                    </div>

                    {paymentMethod === "cash" && (
                      <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                        <div className="flex gap-2 items-center">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 w-24">
                            Uang Diterima:
                          </label>
                          <div className="relative flex-1">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-bold">Rp</span>
                            <Input
                              type="number"
                              placeholder="0"
                              value={cashReceived}
                              onChange={(e) => setCashReceived(e.target.value)}
                              className="pl-8 h-8 text-xs font-semibold bg-white text-gray-900 border"
                            />
                          </div>
                        </div>

                        {/* Quick cash pills */}
                        <div className="flex flex-wrap gap-1 items-center justify-end">
                          <button
                            type="button"
                            onClick={() => setCashReceived(Math.ceil(cartTotal).toString())}
                            className="text-[9px] font-bold bg-white text-violet-700 hover:bg-violet-50 px-2 py-1 rounded border border-violet-200"
                          >
                            Uang Pas
                          </button>
                          {[50000, 100000, 200000, 500000].map((val) => {
                            // Only suggest if it is greater or equal to total, or close to it
                            if (val < cartTotal && val * 2 < cartTotal) return null;
                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() => setCashReceived(val.toString())}
                                className="text-[9px] font-bold bg-white text-muted-foreground hover:bg-secondary px-2 py-1 rounded border"
                              >
                                {val / 1000}k
                              </button>
                            );
                          })}
                        </div>

                        {/* Change calculations */}
                        <div className="flex justify-between items-center text-xs pt-1.5 border-t border-dashed">
                          <span className="text-muted-foreground font-medium">Uang Kembalian:</span>
                          <span 
                            className={`font-extrabold tabular-nums ${
                              cashChange >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"
                            }`}
                          >
                            {cashChange >= 0 
                              ? `Rp ${Math.max(0, cashChange).toLocaleString("id-ID")}`
                              : `Kurang Rp ${Math.abs(cashChange).toLocaleString("id-ID")}`
                            }
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Checkout Action Button */}
                <Button
                  className="w-full h-11 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold shadow-md shadow-violet-500/10 text-sm gap-2 transition-all flex items-center justify-center"
                  disabled={cart.length === 0 || !isPaymentSufficient || isSubmitting}
                  onClick={handleCheckout}
                >
                  {isSubmitting ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Proses Transaksi & Bayar
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        /* ==================== TRANSACTION HISTORY TAB ==================== */
        <div className="space-y-6">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border bg-gradient-to-br from-violet-50 to-violet-100/50 dark:from-violet-950/20 dark:to-violet-900/10 border-violet-200 dark:border-violet-800">
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10">
                  <ShoppingCart className="h-4 w-4 text-violet-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Total Pendapatan</p>
                  <p className="text-lg font-extrabold text-violet-700 dark:text-violet-400 tabular-nums">
                    Rp {totalRevenue.toLocaleString("id-ID")}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="border bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-emerald-900/10 border-emerald-200 dark:border-emerald-800">
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Transaksi Selesai</p>
                  <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {completedCount}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="border bg-gradient-to-br from-red-50 to-red-100/50 dark:from-red-950/20 dark:to-red-900/10 border-red-200 dark:border-red-800">
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10">
                  <XCircle className="h-4 w-4 text-red-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Transaksi Dibatalkan</p>
                  <p className="text-xl font-bold text-red-700 dark:text-red-400 tabular-nums">
                    {cancelledCount}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* History Data Table */}
          <Card className="border shadow-sm rounded-lg">
            <CardHeader className="pb-4 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Riwayat Transaksi</CardTitle>
                <CardDescription>Log data pembelian barang dari terminal kasir</CardDescription>
              </div>
              <Badge variant="secondary" className="text-xs">{groupedTransactions.length} Nota Transaksi</Badge>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="font-semibold">Tanggal</TableHead>
                    <TableHead className="font-semibold">ID Transaksi</TableHead>
                    <TableHead className="font-semibold">Daftar Barang Belanja</TableHead>
                    <TableHead className="font-semibold text-right">Total Transaksi</TableHead>
                    <TableHead className="font-semibold text-center">Status</TableHead>
                    <TableHead className="font-semibold text-center w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedTransactions.length > 0 ? (
                    displayedTransactions.map((tx) => (
                      <TableRow key={tx.transaction_id} className="group transition-colors">
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(tx.created_at).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                          <span className="block text-xs opacity-60">
                            {new Date(tx.created_at).toLocaleTimeString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs font-bold text-violet-700 dark:text-violet-400">
                          {tx.transaction_id}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {tx.items.map((item, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-xs">
                                <span className="font-medium text-foreground">{item.product_name}</span>
                                <Badge variant="secondary" className="text-[10px] px-1 py-0 font-semibold h-4 text-violet-700 bg-violet-50 dark:bg-violet-950/20">
                                  {item.quantity}x
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-bold text-sm tabular-nums">
                          <span
                            className={
                              tx.status === "COMPLETED"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground line-through font-normal"
                            }
                          >
                            Rp {tx.total_price.toLocaleString("id-ID")}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant={tx.status === "COMPLETED" ? "default" : "secondary"}
                            className={
                              tx.status === "COMPLETED"
                                ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 gap-1"
                                : "bg-gray-100 text-gray-500 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-400 gap-1"
                            }
                          >
                            {tx.status === "COMPLETED" ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )}
                            {tx.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {tx.status === "COMPLETED" ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCancelTransaction(tx.transaction_id)}
                              className="h-8 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 gap-1 text-xs opacity-60 group-hover:opacity-100 transition-opacity font-semibold"
                            >
                              <Ban className="w-3.5 h-3.5" /> Batalkan
                            </Button>
                          ) : (
                            <span className="text-muted-foreground/40 text-xs">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-40 text-center">
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <ReceiptText className="w-10 h-10 mb-3 opacity-20" />
                          <p className="font-medium">Belum ada transaksi</p>
                          <p className="text-sm">Gunakan tab Kasir untuk membuat transaksi baru.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <div className="text-sm text-muted-foreground">
                    Menampilkan {startIndex + 1} hingga {Math.min(startIndex + itemsPerPage, groupedTransactions.length)} dari {groupedTransactions.length} transaksi
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Sebelumnya
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Berikutnya
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ==================== SUCCESS RECEIPT MODAL OVERLAY ==================== */}
      {showReceipt && receiptData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-950 border dark:border-zinc-800 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 text-zinc-900 dark:text-zinc-100">
            {/* Header Success */}
            <div className="bg-emerald-500 p-6 text-white text-center flex flex-col items-center">
              <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center mb-3">
                <Check className="h-6 w-6 text-white stroke-[3px]" />
              </div>
              <h2 className="text-lg font-bold">Transaksi Berhasil!</h2>
              <p className="text-xs text-emerald-100/90 mt-1">Struk Belanja Toko XIONCO</p>
            </div>

            {/* Receipt Body */}
            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto font-mono text-xs">
              <div className="flex justify-between text-[11px] text-muted-foreground border-b pb-2">
                <span>Receipt: {receiptData.receiptId}</span>
                <span>{receiptData.date}</span>
              </div>

              {/* Items List */}
              <div className="space-y-3 pb-3 border-b border-dashed">
                {receiptData.items.map((item) => (
                  <div key={item.product.id} className="flex justify-between leading-tight">
                    <div className="flex-1 pr-4">
                      <div>{item.product.name}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {item.quantity} x Rp {Number(item.product.price).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <span className="font-semibold tabular-nums shrink-0 self-end">
                      Rp {(parseFloat(item.product.price) * item.quantity).toLocaleString("id-ID")}
                    </span>
                  </div>
                ))}
              </div>

              {/* Financial Sum */}
              <div className="space-y-2 border-b border-dashed pb-3 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">Rp {receiptData.subtotal.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex justify-between">
                  <span>PPN (11%)</span>
                  <span className="tabular-nums">Rp {receiptData.tax.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex justify-between font-bold text-xs pt-1">
                  <span>Total Belanja</span>
                  <span className="tabular-nums text-sm font-extrabold text-violet-600 dark:text-violet-400">
                    Rp {receiptData.total.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              {/* Payment Details */}
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Metode Pembayaran</span>
                  <span className="font-bold">{receiptData.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span>Jumlah Bayar</span>
                  <span className="tabular-nums">Rp {receiptData.cashReceived.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex justify-between font-semibold text-emerald-600 dark:text-emerald-400 border-t pt-1 mt-1">
                  <span>Uang Kembalian</span>
                  <span className="tabular-nums">Rp {receiptData.change.toLocaleString("id-ID")}</span>
                </div>
              </div>

              {/* Footnote */}
              <div className="text-center text-[10px] text-muted-foreground pt-4 leading-normal">
                <p className="font-semibold text-zinc-600 dark:text-zinc-400">Terima Kasih Telah Berbelanja</p>
                <p>XIONCO - Home & Interior Solution</p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="bg-muted/40 p-4 border-t flex gap-2">
              <Button
                variant="outline"
                className="flex-1 text-xs gap-1 border-border"
                onClick={() => {
                  toast.success("Sending to receipt printer...");
                }}
              >
                <Printer className="h-3.5 w-3.5" /> Cetak Struk
              </Button>
              <Button
                className="flex-1 text-xs bg-violet-600 hover:bg-violet-700 text-white"
                onClick={() => {
                  setShowReceipt(false);
                  setReceiptData(null);
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
