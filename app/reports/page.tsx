"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/apiClient";
import { Sale, SaleSchema } from "../../types";
import Sidebar from "@/components/Sidebar";
import SalesRouteGuard from "@/components/SalesRouteGuard";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useTheme } from "@/lib/theme-context";
import { jsPDF } from "jspdf";
import { mapSaleRecord } from "@/lib/apiMappers";
import { convertSaleQuantityToBaseUnits, formatNetSoldWithUnits, formatQuantityWithUnits, QuantityDisplayMode } from "@/lib/productUnitConversion";

type ProductMetrics = {
  product_id: string;
  product_name: string;
  stock_loaded: number;
  started: number | null;
  sold: number;
  returned: number;
  remaining: number;
  base_unit?: string | null;
  converted_unit?: string | null;
  conversion_rate?: number | null;
  sold_unit_mode?: QuantityDisplayMode;
};

import {
  Download,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Star,
} from "lucide-react";

export default function ReportsPage() {
  const { loading } = useRequireAuth();
  const { dark } = useTheme();

  const [sales, setSales] = useState<Array<Sale & { user_email?: string; user_id?: string }>>([]);
  const [productMetrics, setProductMetrics] = useState<ProductMetrics[]>([]);
  const [filter, setFilter] = useState<"7d" | "30d" | "all">("all");
  const [loadingSales, setLoadingSales] = useState(true);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("Not updated yet");

  const loadMetrics = useCallback(async () => {
    try {
      const response = await apiGet<ProductMetrics[]>(`/api/reports/product-metrics?filter=${filter}`);
      setError(null);
      setProductMetrics(response.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load product metrics"
      );
      setProductMetrics([]);
    } finally {
      setLoadingMetrics(false);
    }
  }, [filter]);

  const loadSales = useCallback(async () => {
    try {
      const response = await apiGet<Record<string, unknown>[]>("/api/sales?limit=100");

      const mapped = (response.data || []).map((record) => {
        const normalized = mapSaleRecord(record);
        const sale = SaleSchema.parse(normalized);
        return {
          ...sale,
          user_email: typeof normalized.user_email === "string" ? normalized.user_email : undefined,
          user_id: typeof normalized.user_id === "string" ? normalized.user_id : undefined,
        };
      });

      setError(null);
      setSales(mapped);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load reports"
      );

      setSales([]);
    } finally {
      setLoadingSales(false);
    }
  }, []);

  const formatMetricValue = (metric: ProductMetrics, field: "stock_loaded" | "started" | "sold" | "returned" | "remaining") => {
    const value = metric[field];
    const numericValue = Number(value ?? 0);
    const baseUnit = metric.base_unit?.trim();
    const convertedUnit = metric.converted_unit?.trim();
    const conversionRate = typeof metric.conversion_rate === "number" && Number.isFinite(metric.conversion_rate) && metric.conversion_rate > 0
      ? metric.conversion_rate
      : null;
    const displayMode = field === "sold" || field === "returned"
      ? metric.sold_unit_mode || "mixed"
      : "mixed";

    if (value === null || value === undefined) {
      return "—";
    }

    if (baseUnit && convertedUnit && conversionRate) {
      return formatQuantityWithUnits(numericValue, {
        base_unit: baseUnit,
        converted_unit: convertedUnit,
        conversion_rate: conversionRate,
      }, displayMode);
    }

    if (baseUnit && Number.isFinite(numericValue)) {
      return `${numericValue} ${baseUnit}`;
    }

    return String(value);
  };

  const getMetricDisplayValue = (
    metric: ProductMetrics,
    field: "stock_loaded" | "started" | "sold" | "returned" | "remaining"
  ) => {
    const value = metric[field];
    if (value === null || value === undefined) {
      return "—";
    }
    return formatMetricValue(metric, field);
  };

  const refreshReports = useCallback(async () => {
    if (loading) return;

    await Promise.all([loadSales(), loadMetrics()]);
    const now = new Date();
    setLastUpdated(
      now.toLocaleString("en-US", {
        timeZone: "Africa/Mogadishu",
        dateStyle: "medium",
        timeStyle: "short",
      })
    );
  }, [loadMetrics, loadSales, loading]);

  const reportsLoaded = useRef(false);
  useEffect(() => {
    if (loading) return;
    const shouldLoadSales = !reportsLoaded.current;
    reportsLoaded.current = true;
    const timeoutId = window.setTimeout(() => {
      if (shouldLoadSales) {
        void refreshReports();
      } else {
        void loadMetrics();
      }
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loading, loadMetrics, refreshReports]);

  // ================= SAFE DATE =================
  const getSaleDate = (sale: Sale): Date | null => {
    const d = new Date(sale.date);

    return isNaN(d.getTime()) ? null : d;
  };

  // ================= FILTER SALES =================
  const filteredSales = useMemo(() => {
    const now = new Date();

    return sales.filter((sale) => {
      const saleDate = getSaleDate(sale);

      if (!saleDate) return false;

      if (filter === "all") return true;

      const diffDays =
        (now.getTime() -
          saleDate.getTime()) /
        (1000 * 60 * 60 * 24);

      if (filter === "7d") {
        return diffDays <= 7;
      }

      if (filter === "30d") {
        return diffDays <= 30;
      }

      return true;
    });
  }, [sales, filter]);

  // ================= TOTAL REVENUE =================
  const revenue = useMemo(() => {
    return filteredSales.reduce(
      (sum, sale) =>
        sum + Number(sale.total || 0),
      0
    );
  }, [filteredSales]);

  // ================= ORDERS =================
  const orders = filteredSales.length;

  // ================= AVERAGE =================
  const average = useMemo(() => {
    if (!orders) return "0.00";

    return (
      revenue / orders
    ).toFixed(2);
  }, [revenue, orders]);

  // ================= LATEST SALE =================
  const latestSale = useMemo(() => {
    if (filteredSales.length === 0) {
      return "No sales yet";
    }

    const latest = filteredSales[0];

    const saleDate = getSaleDate(latest);

    return saleDate
      ? saleDate.toLocaleString(
          "en-US",
          {
            timeZone:
              "Africa/Mogadishu",
          }
        )
      : "Invalid date";
  }, [filteredSales]);

  // ================= TOP PRODUCT =================
  const topProduct = useMemo(() => {
    const map: Record<string, number> =
      {};

    filteredSales.forEach((sale) => {
      const name =
        sale.productName || "Unknown";

      map[name] =
        (map[name] || 0) +
        Number(sale.quantity || 0);
    });

    return (
      Object.entries(map).sort(
        (a, b) => b[1] - a[1]
      )[0]?.[0] || "No sales"
    );
  }, [filteredSales]);

  // ================= PER USER =================
  const perUser = useMemo(() => {
    const map: Record<string, number> = {};

    filteredSales.forEach((sale) => {
      const user = sale.user_email || sale.user_id || "unknown";

      map[user] = (map[user] || 0) + Number(sale.total || 0);
    });

    return map;
  }, [filteredSales]);

  // ================= PER PRODUCT =================
  const perProduct = useMemo(() => {
    const map: Record<
      string,
      {
        quantity: number;
        unit?: string | null;
        base_unit?: string | null;
        converted_unit?: string | null;
        conversion_rate?: number | null;
      }
    > = {};

    filteredSales.forEach((sale) => {
      const name = sale.productName || "Unknown";
      const productMeta = productMetrics.find((metric) => metric.product_name === name);

      const current = map[name] || {
        quantity: 0,
        unit: sale.quantityUnit || sale.quantity_unit || null,
        base_unit: productMeta?.base_unit ?? null,
        converted_unit: productMeta?.converted_unit ?? null,
        conversion_rate: productMeta?.conversion_rate ?? null,
      };

      const saleQuantity = Number(sale.quantity || 0);
      const saleUnit = (sale.unit || "base").toString().toLowerCase();
      current.quantity += saleUnit === "converted" && current.base_unit && current.converted_unit && current.conversion_rate
        ? convertSaleQuantityToBaseUnits(saleQuantity, {
            base_unit: current.base_unit,
            converted_unit: current.converted_unit,
            conversion_rate: current.conversion_rate,
          }, "converted").quantity
        : saleQuantity;

      if (productMeta) {
        current.base_unit = productMeta.base_unit ?? current.base_unit ?? null;
        current.converted_unit = productMeta.converted_unit ?? current.converted_unit ?? null;
        current.conversion_rate = productMeta.conversion_rate ?? current.conversion_rate ?? null;
      }

      if (!current.unit && productMeta?.base_unit) {
        current.unit = productMeta.base_unit;
      }

      map[name] = current;
    });

    return map;
  }, [filteredSales, productMetrics]);

  // ================= DOWNLOAD PDF =================
  const downloadPdf = () => {
    const doc = new jsPDF({
      unit: "pt",
      format: "letter",
    });

    const margin = 40;
    const lineHeight = 18;

    let y = 60;

    doc.setFontSize(20);
    doc.text("Sales Report", margin, y);

    y += lineHeight * 2;

    doc.setFontSize(11);

    doc.text("Product", margin, y);
    doc.text("Qty", margin + 260, y);
    doc.text("Total", margin + 340, y);
    doc.text("Date", margin + 420, y);

    y += lineHeight;

    filteredSales.forEach((sale) => {
      const saleDate =
        getSaleDate(sale);

      if (y > 740) {
        doc.addPage();
        y = 60;
      }

      doc.text(
        sale.productName || "Unknown",
        margin,
        y,
        {
          maxWidth: 200,
        }
      );

      doc.text(
        sale.quantityUnit
          ? `${sale.quantity ?? ""} ${sale.quantityUnit}`
          : sale.quantity_unit
            ? `${sale.quantity ?? ""} ${sale.quantity_unit}`
            : String(sale.quantity ?? ""),
        margin + 260,
        y
      );

      doc.text(
        `$${Number(
          sale.total || 0
        ).toFixed(2)}`,
        margin + 340,
        y
      );

      doc.text(
        saleDate
          ? saleDate.toLocaleString(
              "en-US",
              {
                timeZone:
                  "Africa/Mogadishu",
              }
            )
          : "No date",
        margin + 420,
        y,
        {
          maxWidth: 180,
        }
      );

      y += lineHeight;
    });

    doc.save("sales-report.pdf");
  };

  // ================= THEME =================
  const theme = dark
    ? "bg-slate-950 text-slate-100"
    : "bg-slate-100 text-slate-950";

  // ================= AUTH LOADING =================
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-theme-surface text-theme-primary">
        <div className="flex items-center gap-3">
          <span className="h-5 w-5 rounded-full border-2 border-theme border-opacity-30 border-t-cyan-500 animate-spin" />
          <p>Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-screen items-start flex-col lg:flex-row ${theme}`}
    >
      <SalesRouteGuard />
      <Sidebar />

      <div className="flex-1 p-4 sm:p-6 overflow-x-hidden">
        <div className="mx-auto max-w-7xl">
          {/* HEADER */}
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <Link
                  href="/"
                  className="rounded-full bg-theme-input border border-theme px-3 py-1 text-sm text-theme-primary hover:bg-theme-card transition"
                >
                  ← Back to Dashboard
                </Link>
              </div>

              <h2 className="text-3xl font-semibold">
                Reports
              </h2>

              <p className="text-theme-secondary mt-2">
                Latest sale: {latestSale}
              </p>
              <p className="text-theme-secondary mt-1 text-sm">
                Last updated: {lastUpdated}
              </p>

              {/* FILTERS */}
              <div className="flex flex-wrap gap-2 mt-4 items-center">
                <button
                  onClick={() =>
                    setFilter("7d")
                  }
                  className={`px-3 py-1 rounded-lg text-sm transition ${
                    filter === "7d"
                      ? "bg-cyan-500 text-slate-950"
                      : "bg-theme-input text-theme-secondary"
                  }`}
                >
                  7D
                </button>

                <button
                  onClick={() =>
                    setFilter("30d")
                  }
                  className={`px-3 py-1 rounded-lg text-sm transition ${
                    filter === "30d"
                      ? "bg-cyan-500 text-slate-950"
                      : "bg-theme-input text-theme-secondary"
                  }`}
                >
                  30D
                </button>

                <button
                  onClick={() =>
                    setFilter("all")
                  }
                  className={`px-3 py-1 rounded-lg text-sm transition ${
                    filter === "all"
                      ? "bg-cyan-500 text-slate-950"
                      : "bg-theme-input text-theme-secondary"
                  }`}
                >
                  ALL
                </button>

                <button
                  onClick={() => refreshReports()}
                  className="ml-auto rounded-full border border-theme px-4 py-2 text-sm font-semibold text-theme-primary hover:bg-theme-card transition"
                >
                  Refresh
                </button>
              </div>
            </div>

            {/* DOWNLOAD */}
            <button
              onClick={downloadPdf}
              className="rounded-2xl bg-cyan-500 px-6 py-3 font-semibold text-slate-950 flex items-center gap-2 hover:opacity-90 transition"
            >
              <Download size={20} />
              Download PDF
            </button>
          </div>

          {/* ERROR */}
          {error && (
            <div className="mb-6 rounded-2xl border border-red-300 bg-red-100 p-4 text-sm font-medium text-red-900 shadow-sm">
              {error}
            </div>
          )}

          {/* LOADING */}
          {loadingSales && (
            <div className="mb-6 rounded-2xl bg-theme-card p-4 text-theme-secondary">
              Loading sales report...
            </div>
          )}

          {/* STATS */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <div className="rounded-3xl bg-theme-card p-6 border border-theme flex gap-4">
              <DollarSign className="text-green-400" />

              <div>
                <p>Total Revenue</p>

                <p className="text-2xl font-bold">
                  ${revenue.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-theme-card p-6 border border-theme flex gap-4">
              <ShoppingBag className="text-blue-400" />

              <div>
                <p>Orders</p>

                <p className="text-2xl font-bold">
                  {orders}
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-theme-card p-6 border border-theme flex gap-4">
              <TrendingUp className="text-purple-400" />

              <div>
                <p>Average</p>

                <p className="text-2xl font-bold">
                  ${average}
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-theme-card p-6 border border-theme flex gap-4">
              <Star className="text-yellow-400" />

              <div>
                <p>Top Product</p>

                <p className="text-lg font-bold">
                  {topProduct}
                </p>
              </div>
            </div>
          </div>

          {/* PER USER */}
          <div className="bg-theme-card p-6 rounded-2xl mb-6 border border-theme">
            <h3 className="mb-4 text-lg font-semibold">
              Revenue per User
            </h3>

            {Object.entries(perUser).map(
              ([user, total], index) => (
                <div
                  key={`${user}-${index}`}
                  className="flex justify-between py-2 border-b border-theme"
                >
                  <span className="truncate">
                    {user}
                  </span>

                  <span className="text-green-400">
                    $
                    {Number(total).toFixed(
                      2
                    )}
                  </span>
                </div>
              )
            )}
          </div>

          {/* PER PRODUCT */}
          <div className="bg-theme-card p-6 rounded-2xl mb-6 border border-theme">
            <h3 className="mb-4 text-lg font-semibold">
              Sales per Product
            </h3>

            {Object.entries(perProduct).map(
              ([product, item], index) => {
                const quantityText = item.base_unit && item.converted_unit && item.conversion_rate
                  ? formatQuantityWithUnits(item.quantity, {
                      base_unit: item.base_unit,
                      converted_unit: item.converted_unit,
                      conversion_rate: item.conversion_rate,
                    })
                  : item.unit
                    ? `${item.quantity} ${item.unit}`
                    : `${item.quantity} pcs`;

                return (
                  <div
                    key={`${product}-${index}`}
                    className="flex justify-between py-2 border-b border-theme"
                  >
                    <span>{product}</span>

                    <span>{quantityText}</span>
                  </div>
                );
              }
            )}
          </div>

          <div className="bg-theme-card p-6 rounded-2xl mb-6 border border-theme">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h3 className="text-lg font-semibold">
                Product inventory metrics
              </h3>
              <span className="text-sm text-theme-secondary">
                {loadingMetrics ? "Refreshing..." : `${productMetrics.length} products`}
              </span>
            </div>

            {loadingMetrics ? (
              <div className="rounded-2xl bg-theme-input p-4 text-theme-secondary">
                Loading product metrics...
              </div>
            ) : productMetrics.length === 0 ? (
              <div className="rounded-2xl bg-theme-input p-4 text-theme-secondary">
                No product metrics available.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-175 text-left border border-theme border-collapse">
                  <thead className="text-theme-secondary">
                    <tr>
                      <th className="px-3 py-3 border-r border-b border-theme bg-slate-200/80 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">Product</th>
                      <th className="px-3 py-3 border-r border-b border-theme bg-slate-200/80 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">Started</th>
                      <th className="px-3 py-3 border-r border-b border-theme bg-slate-200/80 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">Added</th>
                      <th className="px-3 py-3 border-r border-b border-theme bg-slate-200/80 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">Sold</th>
                      <th className="px-3 py-3 border-r border-b border-theme bg-slate-200/80 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">Returned</th>
                      <th className="px-3 py-3 border-r border-b border-theme bg-slate-200/80 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">Net sold</th>
                      <th className="px-3 py-3 border-b border-theme bg-slate-200/80 text-slate-900 dark:bg-slate-800/80 dark:text-slate-100">Remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productMetrics.map((metric) => (
                      <tr key={metric.product_id} className="border-b border-theme">
                        <td className="px-3 py-3 border-r border-theme">{metric.product_name}</td>
                        <td className="px-3 py-3 border-r border-theme">{getMetricDisplayValue(metric, "started")}</td>
                        <td className="px-3 py-3 border-r border-theme">{getMetricDisplayValue(metric, "stock_loaded")}</td>
                        <td className="px-3 py-3 border-r border-theme">{getMetricDisplayValue(metric, "sold")}</td>
                        <td className="px-3 py-3 border-r border-theme">{getMetricDisplayValue(metric, "returned")}</td>
                        <td className="px-3 py-3 border-r border-theme">{formatNetSoldWithUnits(
                          Math.max(0, (metric.sold ?? 0) - (metric.returned ?? 0)),
                          {
                            base_unit: metric.base_unit,
                            converted_unit: metric.converted_unit,
                            conversion_rate: metric.conversion_rate,
                          },
                          metric.sold_unit_mode || "mixed"
                        )}</td>
                        <td className="px-3 py-3">{getMetricDisplayValue(metric, "remaining")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* TABLE */}
          <div className="bg-theme-card p-6 rounded-2xl border border-theme overflow-auto">
            <h3 className="mb-4 text-lg font-semibold">
              Recent Sales
            </h3>

            <table className="w-full min-w-175 text-left">
              <thead className="text-theme-secondary">
                <tr>
                  <th className="pb-3">
                    Product
                  </th>

                  <th className="pb-3">
                    Qty
                  </th>

                  <th className="pb-3">
                    Total
                  </th>

                  <th className="pb-3">
                    Date
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredSales.length ===
                0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-6 text-center text-theme-muted"
                    >
                      No sales recorded yet
                    </td>
                  </tr>
                ) : (
                  filteredSales.map(
                    (sale) => {
                      const saleDate =
                        getSaleDate(
                          sale
                        );

                      return (
                        <tr
                          key={sale.id}
                          className="border-t border-theme"
                        >
                          <td className="py-3">
                            {sale.productName ||
                              "Unknown"}
                          </td>

                          <td className="py-3">
                            {
                              sale.quantity
                            }
                          </td>

                          <td className="py-3 text-green-400">
                            $
                            {Number(
                              sale.total ||
                                0
                            ).toFixed(
                              2
                            )}
                          </td>

                          <td className="py-3 text-sm text-theme-secondary">
                            {saleDate
                              ? saleDate.toLocaleString(
                                  "en-US",
                                  {
                                    timeZone:
                                      "Africa/Mogadishu",
                                  }
                                )
                              : "No date"}
                          </td>
                        </tr>
                      );
                    }
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
