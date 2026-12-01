"use client";

import { useEffect, useRef, useState } from "react";
import Sidebar from "@/components/Sidebar";
import BulkSellModal from "@/app/inventory/BulkSellModal";
import { apiGet, apiPost } from "@/lib/apiClient";
import { Product } from "../../types";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { createSaleIdempotencyKey } from "@/lib/saleIdempotency";

type ProductListPayload = Product[] | { products?: Product[] };
type SaleMetadata = {
  order_id?: string;
  customer_name?: string;
  customer_address?: string;
  customer_phone?: string;
  paid?: boolean;
};

export default function SellMultiplePage() {
  const { loading } = useRequireAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const pendingSaleKey = useRef<{ signature: string; key: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoadingProducts(true);
      try {
        const res = await apiGet<ProductListPayload>('/api/products?limit=1000');
        const payload = res?.data;
        const items: Product[] = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.products)
          ? payload.products
          : [];
        setProducts(items);
      } catch (err) {
        setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load products' });
      } finally {
        setLoadingProducts(false);
      }
    };

    if (!loading) load();
  }, [loading]);

  const handleConfirm = async (
    items: Array<{ productId: string; quantity: number; unit?: 'base' | 'converted' }>,
    metadata?: SaleMetadata
  ) => {
    try {
      const payload = {
        items: items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
          unit: item.unit || 'base',
        })),
        order_id: metadata?.order_id,
        customer_name: metadata?.customer_name,
        customer_address: metadata?.customer_address,
        customer_phone: metadata?.customer_phone,
        paid: metadata?.paid,
      };

      const signature = JSON.stringify(payload);
      const key = pendingSaleKey.current?.signature === signature
        ? pendingSaleKey.current.key
        : createSaleIdempotencyKey();
      pendingSaleKey.current = { signature, key };
      const res = await apiPost('/api/sales', { ...payload, idempotency_key: key });
      if (res.success) {
        pendingSaleKey.current = null;
        setMessage({ type: 'success', text: 'Bulk sale completed successfully.' });
        return true;
      }
      setMessage({ type: 'error', text: res.error || 'Bulk sale failed' });
      return false;
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Bulk sale failed' });
      return false;
    }
  };

  const showMessage = (type: "success" | "error", text: string) => setMessage({ type, text });

  return (
    <div className="min-h-screen bg-theme-bg text-theme-primary">
      <Sidebar />
      <main className="p-6 lg:pl-72">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl font-semibold mb-4">Sell Multiple Items</h1>
          <p className="mb-6 text-theme-secondary">A dedicated page for selling multiple items at once. Uses the existing bulk sell UI.</p>

          {message && (
            <div className={`mb-4 p-3 rounded ${message.type === 'success' ? 'bg-green-700/20 text-green-300' : 'bg-red-700/20 text-red-300'}`}>
              {message.text}
            </div>
          )}

          <BulkSellModal
            isOpen={true}
            pageMode={true}
            products={products}
            onClose={() => {
              pendingSaleKey.current = null;
              window.history.back();
            }}
            onConfirm={handleConfirm}
            showMessage={showMessage}
          />

          {loadingProducts && <p className="text-theme-secondary">Loading products...</p>}
        </div>
      </main>
    </div>
  );
}
