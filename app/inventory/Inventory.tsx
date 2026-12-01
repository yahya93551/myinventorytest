"use client";

import { useEffect, useRef, useState } from "react";
import { Product, ProductWithCustomData, CustomField, BulkSaleItem, ProductForm, Sale } from "../../types";
import ProductTable from "./ProductTable";
import SellModal from "./SellModal";
import BulkSellModal from "./BulkSellModal";

import AddProductForm from "./components/AddProductForm";
import RestockModal from "./components/RestockModal";
import LoadModal from "./components/LoadModal";
import DropModal from "./components/DropModal";
import ReturnModal from "./components/ReturnModal";
import EditProductModal from "./components/EditProductModal";
import { getVisibleSystemFieldNames } from "@/lib/customFields";
import { apiGet } from "@/lib/apiClient";
import { supabase } from "@/lib/supabase";


type InventoryProps = {
  products: ProductWithCustomData[];
  sales?: Array<Sale & {
    created_at?: string;
    product_id?: string;
    product_name?: string;
    order_id?: string;
    customer_name?: string;
  }>;
  customFields?: CustomField[];
  categories: string[];
  loading: {
    isLoading: boolean;
    error: string | null;
  };

  updateProduct: (id: string, updates: Partial<ProductForm>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  restockProduct: (id: string, amount: number) => Promise<boolean>;

  sellItem: Product | null;
  sellQty: number | "";
  setSellQty: (qty: number | "") => void;
  setSellItem: (item: Product | null) => void;
  openSell: (product: Product) => void;
  confirmSell: (metadata?: {
    order_id?: string;
    customer_name?: string;
    customer_address?: string;
    customer_phone?: string;
  }) => Promise<boolean>;
  sellProducts: (items: BulkSaleItem[], metadata?: {
    order_id?: string;
    customer_name?: string;
    customer_address?: string;
    customer_phone?: string;
  }) => Promise<boolean>;
  returnProduct: (productId: string, quantity: number, metadata?: {
    order_id?: string;
    customer_name?: string;
    customer_address?: string;
    customer_phone?: string;
    paid?: boolean;
    refund_reason?: string;
  }) => Promise<boolean>;
  discardSaleIdempotencyKey: (kind: "sale" | "bulk" | "return") => boolean;
  addProduct: (product: ProductForm) => Promise<boolean>;
  addProductWithResult?: (product: ProductForm) => Promise<Product | null>;
  loadProduct: (id: string, quantity: number, reason?: string) => Promise<boolean>;
  dropProduct: (id: string, quantity: number) => Promise<boolean>;
  
  // Pagination
  currentPage: number;
  totalCount: number;
  itemsPerPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
};

export default function Inventory(props: InventoryProps) {
  const {
    products,
    sales = [],
    customFields = [],
    categories,
    loading,
    updateProduct,
    deleteProduct,
    restockProduct,
    loadProduct,
    dropProduct,
    sellItem,
    sellQty,
    setSellQty,
    setSellItem,
    openSell,
    confirmSell,
    sellProducts,
    returnProduct,
    discardSaleIdempotencyKey,
    addProductWithResult,
    currentPage,
    totalCount,
    itemsPerPage,
    totalPages,
    setCurrentPage,
    searchQuery,
    setSearchQuery,
  } = props;

  const [name, setName] = useState("");
  const [category, setCategory] = useState(categories?.[0] ?? "");
  const [costPrice, setCostPrice] = useState<number | "">("");
  const [price, setPrice] = useState<number | "">("");
  const [stock, setStock] = useState<number | "">("");
  const [baseUnit, setBaseUnit] = useState("");
  const [convertedUnit, setConvertedUnit] = useState("");
  const [conversionRate, setConversionRate] = useState<number | "">("");
  const [customData, setCustomData] = useState<Record<string, string | number | boolean | null>>({});

  const [editItem, setEditItem] = useState<Product | null>(null);
  const [restockItem, setRestockItem] = useState<Product | null>(null);
  const [restockAmount, setRestockAmount] = useState<number | "">("");
  const [loadItem, setLoadItem] = useState<Product | null>(null);
  const [loadAmount, setLoadAmount] = useState<number | "">(1);
  const [loadNote, setLoadNote] = useState("");
  const [dropItem, setDropItem] = useState<Product | null>(null);
  const [dropAmount, setDropAmount] = useState<number | "">(1);
  const [returnItem, setReturnItem] = useState<Product | null>(null);
  const [returnAmount, setReturnAmount] = useState<number | "">(1);
  const [returnReason, setReturnReason] = useState("");
  const [returnContext, setReturnContext] = useState({
    invoiceNumber: "",
    customerName: "Walk-in customer",
    returnDate: "",
  });
  const [bulkSellOpen, setBulkSellOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const isAddingRef = useRef(false);

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [tenantRole, setTenantRole] = useState<string>("");
  const [storageBucketExists, setStorageBucketExists] = useState<boolean | null>(null);

  const visibleStandardFieldNames = getVisibleSystemFieldNames(customFields);
  const totalProducts = products.length;
  const lowStockCount = products.filter((product) => product.stock > 0 && product.stock < 5).length;
  const outOfStockCount = products.filter((product) => product.stock === 0).length;

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const [previousCategories, setPreviousCategories] = useState(categories);
  if (categories !== previousCategories) {
    setPreviousCategories(categories);
    if (!category && categories.length > 0) {
      setCategory(categories[0]);
    }
  }

  useEffect(() => {
    const loadTenantRole = async () => {
      try {
        const result = await apiGet<{ role: string }>("/api/tenant-role");
        setTenantRole(result.data?.role ?? "");
      } catch (error) {
        console.error("Failed to load tenant role:", error);
      }
    };

    loadTenantRole();
  }, []);

  // Lightweight check to detect whether the `product-images` storage bucket exists.
  useEffect(() => {
    (async () => {
      try {
        const { error } = await supabase.storage.from('product-images').list('', { limit: 1 });
        if (error) {
          console.warn('Storage bucket check:', error.message);
          setStorageBucketExists(false);
        } else {
          setStorageBucketExists(true);
        }
      } catch (err) {
        console.warn('Storage bucket check error:', err);
        setStorageBucketExists(false);
      }
    })();
  }, []);

  // =====================================================
  // ✅ API FUNCTION
  // =====================================================
  const addProductHandler = async (imageFile?: File | null) => {
    if (isAddingRef.current || isAdding) return;

    isAddingRef.current = true;
    setIsAdding(true);
    try {
    if (!name.trim()) {
      showMessage("error", "Product name is required");
      return;
    }

    const costPriceVisible = visibleStandardFieldNames.includes("cost_price");
    const priceVisible = visibleStandardFieldNames.includes("price");
    const stockVisible = visibleStandardFieldNames.includes("stock");

    const parsedCostPrice = costPrice === "" ? 0 : costPrice;
    const parsedPrice = price === "" ? 0 : price;
    const parsedStock = stock === "" ? 0 : stock;
    const parsedBaseUnit = baseUnit.trim() || null;
    const parsedConvertedUnit = convertedUnit.trim() || null;
    const parsedConversionRate = conversionRate === "" ? null : conversionRate;

    const normalizedName = name.trim();
    const normalizedCategory = category.trim();
    const duplicateProduct = products.some((product) =>
      product.name.trim().toLowerCase() === normalizedName.toLowerCase() &&
      product.category.trim().toLowerCase() === normalizedCategory.toLowerCase() &&
      Number(product.cost_price ?? 0) === Number(parsedCostPrice ?? 0) &&
      Number(product.price ?? 0) === Number(parsedPrice ?? 0) &&
      Number(product.stock ?? 0) === Number(parsedStock ?? 0)
    );

    if (duplicateProduct) {
      showMessage("error", "A product with the same name, category, cost price, sell price, and stock already exists.");
      return;
    }

    if (costPriceVisible && costPrice === "") {
      showMessage("error", "Cost price is required");
      return;
    }

    if (costPriceVisible && parsedCostPrice < 0) {
      showMessage("error", "Cost price cannot be negative");
      return;
    }

    if (priceVisible && price === "") {
      showMessage("error", "Sell price is required");
      return;
    }

    if (priceVisible && parsedPrice <= 0) {
      showMessage("error", "Sell price must be greater than 0");
      return;
    }

    if (stockVisible && stock === "") {
      showMessage("error", "Stock is required");
      return;
    }

    if (stockVisible && parsedStock < 0) {
      showMessage("error", "Stock cannot be negative");
      return;
    }

    if (parsedConvertedUnit && !parsedBaseUnit) {
      showMessage("error", "Base unit is required when a converted unit is provided");
      return;
    }

    if (parsedConvertedUnit && parsedConversionRate === null) {
      showMessage("error", "Conversion rate is required when a converted unit is provided");
      return;
    }

    if (!parsedConvertedUnit && parsedConversionRate !== null) {
      showMessage("error", "Converted unit is required when a conversion rate is provided");
      return;
    }

    // Create product first (fast). If image provided, upload asynchronously and attach later.
    const created = await (addProductWithResult
      ? addProductWithResult({
          name: name.trim(),
          category,
          cost_price: parsedCostPrice,
          price: parsedPrice,
          stock: parsedStock,
          base_unit: parsedBaseUnit ?? undefined,
          converted_unit: parsedConvertedUnit ?? undefined,
          conversion_rate: parsedConversionRate ?? undefined,
          custom_data: customData,
        })
      : null);

    if (!created) {
      showMessage("error", "Failed to add product");
      return;
    }

    // Clear form and close modal immediately for snappy UX
    setName("");
    setCostPrice("");
    setPrice("");
    setStock("");
    setBaseUnit("");
    setConvertedUnit("");
    setConversionRate("");
    setCustomData({});
    showMessage("success", "Product added successfully");
    setIsAddModalOpen(false);

    // If image present, upload in background and patch product with image_url
    if (imageFile && storageBucketExists !== false) {
      (async () => {
        try {
          // Try to compress/resize the image in the browser to reduce upload time
          let uploadBlob: Blob | File = imageFile;
          try {
            if (typeof createImageBitmap === 'function') {
              const bitmap = await createImageBitmap(imageFile as Blob);
              const maxDim = 1024;
              let { width, height } = bitmap;
              if (width > maxDim || height > maxDim) {
                const scale = maxDim / Math.max(width, height);
                width = Math.round(width * scale);
                height = Math.round(height * scale);
              }

              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(bitmap, 0, 0, width, height);
                const compressed = await new Promise<Blob | null>((resolve) =>
                  canvas.toBlob(resolve, 'image/jpeg', 0.8)
                );
                if (compressed) uploadBlob = compressed;
              }
            }
          } catch (compressErr) {
            console.warn('Image compression failed, uploading original file:', compressErr);
            uploadBlob = imageFile;
          }

          const filePath = `products/${Date.now()}_${imageFile.name.replace(/\s+/g, '_')}`;
          const { error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(filePath, uploadBlob, { upsert: false });

          if (uploadError) {
            console.warn('Background image upload failed:', uploadError.message);
            return;
          }

          const { data: urlData } = await supabase.storage
            .from('product-images')
            .getPublicUrl(filePath);

          if (!urlData?.publicUrl) {
            console.warn('Failed to get public URL for uploaded image.');
            return;
          }

          if (created?.id) {
            await updateProduct(created.id, { image_url: urlData.publicUrl });
          }
        } catch (err) {
          console.warn('Background image upload error:', err);
        }
      })();
    }
    } finally {
      isAddingRef.current = false;
      setIsAdding(false);
    }
  };

  // =====================================================
  // EDIT
  // =====================================================
  const saveEdit = async (id: string, updates: Partial<ProductForm>) => {
    if (Object.keys(updates).length === 0) {
      showMessage("error", "No changes made to save.");
      return false;
    }

    try {
      const success = await updateProduct(id, updates);
      if (success) {
        showMessage("success", "Product updated successfully");
        setEditItem(null);
      } else {
        showMessage("error", "Failed to update product");
      }
      return success;
    } catch (error) {
      showMessage(
        "error",
        error instanceof Error ? error.message : "Failed to update product"
      );
      return false;
    }
  };

  // =====================================================
  // DELETE
  // =====================================================
  const deleteProductHandler = async (id: string) => {
    const product = products.find((p) => p.id === id);
    if (!product) return;

    const confirmed = confirm(
      `Delete ${product.name}? This will delete only your own product.`
    );
    if (!confirmed) return;

    const success = await deleteProduct(id);

    if (success) {
      showMessage("success", "Product deleted successfully");
    } else {
      showMessage("error", "Failed to delete product. Only your own products can be removed.");
    }
  };

  // =====================================================
  // RESTOCK
  // =====================================================
  const openRestockModal = (product: Product) => {
    setRestockItem(product);
    setRestockAmount("");
  };

  const saveRestock = async () => {
    if (!restockItem) return false;

    if (restockAmount === "" || restockAmount <= 0) {
      showMessage("error", "Restock amount must be greater than 0");
      return false;
    }

    const success = await restockProduct(restockItem.id, restockAmount);

    if (success) {
      showMessage("success", "Stock updated successfully");
    } else {
      showMessage("error", "Failed to restock product");
    }

    setRestockAmount("");
    return success;
  };

  const openLoadModal = (product: Product) => {
    setLoadItem(product);
    setLoadAmount(1);
    setLoadNote("");
  };

  const saveLoad = async () => {
    if (!loadItem) return;

    const quantity = typeof loadAmount === "number" ? loadAmount : Number(loadAmount);
    if (!quantity || quantity <= 0) {
      showMessage("error", "Quantity must be greater than 0");
      return;
    }

    if (quantity > loadItem.stock) {
      showMessage("error", "Quantity cannot exceed available stock");
      return;
    }

    const success = await loadProduct(loadItem.id, quantity, loadNote);

    if (success) {
      showMessage("success", "Stock taken successfully");
    } else {
      showMessage("error", "Failed to take stock from product");
    }

    setLoadItem(null);
    setLoadAmount(1);
    setLoadNote("");
  };

  const openDropModal = (product: Product) => {
    setDropItem(product);
    setDropAmount(1);
  };

  const openReturnModal = (product: Product) => {
    discardSaleIdempotencyKey("return");
    const matchingSale = [...sales]
      .filter((sale) => {
        const saleProductId = sale?.product_id ?? sale?.productId;
        const saleProductName = sale?.product_name ?? sale?.productName;
        return (
          saleProductId === product.id ||
          saleProductName === product.name
        );
      })
      .sort((a, b) => {
        const dateA = new Date(a?.created_at ?? a?.createdAt ?? a?.date ?? 0).getTime();
        const dateB = new Date(b?.created_at ?? b?.createdAt ?? b?.date ?? 0).getTime();
        return dateB - dateA;
      })[0];

    setReturnItem(product);
    setReturnAmount(1);
    setReturnReason("");
    setReturnContext({
      invoiceNumber:
        matchingSale?.order_id ??
        matchingSale?.orderId ??
        `INV-${Date.now()}`,
      customerName:
        matchingSale?.customer_name ??
        matchingSale?.customerName ??
        "Walk-in customer",
      returnDate:
        matchingSale?.created_at ??
        matchingSale?.createdAt ??
        matchingSale?.date ??
        new Date().toLocaleString(),
    });
  };

  const saveReturn = async () => {
    if (!returnItem) return;

    const quantity = typeof returnAmount === "number" ? returnAmount : Number(returnAmount);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      showMessage("error", "Please enter a valid return quantity above 0.");
      return;
    }

    if (!Number.isInteger(quantity)) {
      showMessage("error", "Return quantity must be a whole number.");
      return;
    }

    if (quantity > 1000000) {
      showMessage("error", "Return quantity is too large to process.");
      return;
    }

    const success = await returnProduct(returnItem.id, quantity, {
      refund_reason: returnReason || undefined,
    });

    if (success) {
      showMessage("success", `${returnItem.name} has been returned to inventory.`);
    } else {
      showMessage("error", "Unable to process this return. Please check the quantity and try again.");
    }

    setReturnItem(null);
    setReturnAmount(1);
    setReturnReason("");
  };

  const saveDrop = async () => {
    if (!dropItem) return;

    const available = dropItem.allocated_quantity ?? 0;
    const quantity = typeof dropAmount === "number" ? dropAmount : Number(dropAmount);
    if (!quantity || quantity <= 0 || quantity > available) {
      showMessage("error", "Quantity must be between 1 and the taken stock amount");
      return;
    }

    const success = await dropProduct(dropItem.id, quantity);

    if (success) {
      showMessage("success", "Taken stock dropped successfully");
    } else {
      showMessage("error", "Failed to drop taken stock");
    }

    setDropItem(null);
    setDropAmount(1);
  };

  return (
    <div className="w-full min-w-0 space-y-8 px-2 sm:px-4 lg:px-6">

      {loading.isLoading && (
        <div className="p-3 rounded-xl text-sm font-medium bg-sky-500/10 text-sky-200">
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            Loading inventory...
          </span>
        </div>
      )}

      {loading.error && (
        <div className="p-3 rounded-xl text-sm font-medium bg-red-500/10 text-red-300">
          Error loading inventory: {loading.error}
        </div>
      )}

      {/* MESSAGE */}
      {message && (
        <div
          className={`p-3 rounded-xl text-sm font-medium ${
            message.type === "success"
              ? "bg-green-500/20 text-green-400"
              : "bg-red-500/20 text-red-400"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-3xl sm:text-4xl font-bold">Inventory</h2>
          <p className="mt-2 text-sm text-theme-secondary">
            Manage products, stock, and sales from one dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(tenantRole === 'owner' || tenantRole === 'accountant') && (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              disabled={isAdding}
              className={`rounded-2xl px-5 py-3 min-h-11 text-sm font-semibold text-slate-950 shadow-sm transition ${
                isAdding
                  ? "bg-slate-600/60 cursor-not-allowed"
                  : "bg-theme-accent hover:bg-cyan-400"
              }`}
            >
              {isAdding ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Adding...
                </span>
              ) : (
                "+ Add Product"
              )}
            </button>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => {
                discardSaleIdempotencyKey("bulk");
                setBulkSellOpen(true);
              }}
              className="rounded-2xl border border-theme bg-theme-card px-5 py-3 min-h-11 text-sm font-semibold text-theme-primary transition hover:bg-theme-surface"
            >
              Sell multiple items
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 py-4">
        <div className="rounded-2xl border-theme bg-theme-card p-2 shadow-soft">
          <p className="text-[9px] uppercase tracking-[0.16em] text-theme-secondary">Products</p>
          <p className="mt-1 text-base font-semibold text-theme-primary">{totalProducts}</p>
          <p className="mt-1 text-[10px] text-theme-secondary">Total inventory items.</p>
        </div>
        <div className="rounded-2xl border-theme bg-theme-card p-2 shadow-soft">
          <p className="text-[9px] uppercase tracking-[0.16em] text-theme-secondary">Low stock</p>
          <p className="mt-1 text-base font-semibold text-theme-primary">{lowStockCount}</p>
          <p className="mt-1 text-[10px] text-theme-secondary">Products below threshold.</p>
        </div>
        <div className="rounded-2xl border-theme bg-theme-card p-2 shadow-soft">
          <p className="text-[9px] uppercase tracking-[0.16em] text-theme-secondary">Out of stock</p>
          <p className="mt-1 text-base font-semibold text-theme-primary">{outOfStockCount}</p>
          <p className="mt-1 text-[10px] text-theme-secondary">Need restocking now.</p>
        </div>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl max-h-[calc(100vh-4rem)] overflow-y-auto rounded-2xl border border-theme bg-theme-card p-6 shadow-2xl">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-xl font-semibold text-theme-primary">Add Product</h3>
                <p className="mt-1 text-sm text-theme-secondary">Create a new product without leaving the page.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-2xl border border-theme bg-theme-input px-4 py-2 text-sm font-semibold text-theme-primary transition hover:bg-theme-surface"
              >
                Close
              </button>
            </div>

            <AddProductForm
              name={name}
              setName={setName}
              category={category}
              setCategory={setCategory}
              costPrice={costPrice}
              setCostPrice={setCostPrice}
              price={price}
              setPrice={setPrice}
              stock={stock}
              setStock={setStock}
              baseUnit={baseUnit}
              setBaseUnit={setBaseUnit}
              convertedUnit={convertedUnit}
              setConvertedUnit={setConvertedUnit}
              conversionRate={conversionRate}
              setConversionRate={setConversionRate}
              categories={categories}
              loadingCategories={false}
              customFields={customFields}
              customData={customData}
              setCustomData={setCustomData}
              addProductHandler={addProductHandler}
              isSubmitting={isAdding}
            />
          </div>
        </div>
      )}

      {/* TABLE */}
      <section>
        <div className="rounded-2xl overflow-y-auto max-h-none md:max-h-[65vh] bg-theme-card border border-theme shadow-soft">
          <ProductTable
            products={products}
            customFields={customFields}
            loading={loading.isLoading}
            searchQuery={searchQuery}
            onSearch={(value) => {
              setCurrentPage(1);
              setSearchQuery(value);
            }}
            openSell={openSell}
            onEdit={setEditItem}
            onRestock={openRestockModal}
            onLoad={openLoadModal}
            onReturn={tenantRole === 'owner' || tenantRole === 'sales' ? openReturnModal : undefined}
            onDrop={openDropModal}
            onDelete={deleteProductHandler}
            canEdit={tenantRole === 'owner' || tenantRole === 'accountant'}
            canDelete={tenantRole === 'owner' || tenantRole === 'accountant'}
            canRestock={tenantRole === 'owner'}
            canLoad={
              tenantRole === 'accountant' ||
              tenantRole === 'sales'
            }
            tenantRole={tenantRole}
          />
        </div>
      </section>

      {/* PAGINATION */}
      {totalCount > 0 && (
        <section className="flex items-center justify-between gap-4">
          <div className="text-sm text-theme-secondary">
            Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalCount)} of {totalCount} products
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <div className="flex items-center gap-2">
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`rounded-lg px-3 py-2 text-sm ${
                      currentPage === page
                        ? "bg-blue-600 text-white"
                        : "bg-slate-800 text-white hover:bg-slate-700"
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </section>
      )}

      {/* MODALS */}
      {sellItem ? (
        <SellModal
          key={sellItem.id}
          sellItem={sellItem}
          sellQty={sellQty}
          setSellQty={setSellQty}
          setSellItem={setSellItem}
          confirmSell={confirmSell}
          tenantRole={tenantRole}
        />
      ) : null}

      {bulkSellOpen ? (
        <BulkSellModal
          isOpen
          products={products}
          onClose={() => {
            discardSaleIdempotencyKey("bulk");
            setBulkSellOpen(false);
          }}
          onConfirm={sellProducts}
          showMessage={showMessage}
        />
      ) : null}

      {editItem ? (
        <EditProductModal
          key={editItem.id}
          editItem={editItem}
          categories={categories}
          customFields={customFields}
          setEditItem={setEditItem}
          saveEdit={saveEdit}
        />
      ) : null}

      <RestockModal
        restockItem={restockItem}
        restockAmount={restockAmount}
        setRestockAmount={setRestockAmount}
        setRestockItem={setRestockItem}
        saveRestock={saveRestock}
      />

      <LoadModal
        loadItem={loadItem}
        loadAmount={loadAmount}
        loadNote={loadNote}
        setLoadAmount={setLoadAmount}
        setLoadNote={setLoadNote}
        setLoadItem={setLoadItem}
        saveLoad={saveLoad}
      />

      <DropModal
        dropItem={dropItem}
        dropAmount={dropAmount}
        setDropAmount={setDropAmount}
        setDropItem={setDropItem}
        saveDrop={saveDrop}
      />

      <ReturnModal
        returnItem={returnItem}
        returnAmount={returnAmount}
        setReturnAmount={setReturnAmount}
        returnReason={returnReason}
        setReturnReason={setReturnReason}
        setReturnItem={(item) => {
          if (!item) discardSaleIdempotencyKey("return");
          setReturnItem(item);
        }}
        saveReturn={saveReturn}
        returnContext={returnContext}
      />
    </div>
  );
}