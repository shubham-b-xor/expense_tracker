import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Globe2,
  PackageCheck,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import { toast } from "react-toastify";
import Card from "../components/ui/Card";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import { fetchOrders, fetchProducts, fetchVendors } from "../services/api";

const STATUS_COLORS = {
  Approved: "#16a34a",
  Pending: "#d97706",
  Rejected: "#dc2626",
  Completed: "#2563eb",
};

function polarToCartesian(cx, cy, radius, angleDeg) {
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

function describeSectorPath(cx, cy, radius, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

function darkenHex(hex, amount = 0.25) {
  const safeHex = hex.replace("#", "");
  const num = parseInt(safeHex, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;

  const dr = Math.max(0, Math.floor(r * (1 - amount)));
  const dg = Math.max(0, Math.floor(g * (1 - amount)));
  const db = Math.max(0, Math.floor(b * (1 - amount)));

  return `#${(dr << 16 | dg << 8 | db).toString(16).padStart(6, "0")}`;
}

function formatMonth(date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
  }).format(date);
}

const MONTH_OPTIONS = [
  { label: "Jan", value: "0" },
  { label: "Feb", value: "1" },
  { label: "Mar", value: "2" },
  { label: "Apr", value: "3" },
  { label: "May", value: "4" },
  { label: "Jun", value: "5" },
  { label: "Jul", value: "6" },
  { label: "Aug", value: "7" },
  { label: "Sep", value: "8" },
  { label: "Oct", value: "9" },
  { label: "Nov", value: "10" },
  { label: "Dec", value: "11" },
];

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [ordersData, productsData, vendorsData] = await Promise.all([
          fetchOrders(),
          fetchProducts(),
          fetchVendors(),
        ]);
        if (!active) return;
        setOrders(ordersData || []);
        setProducts(productsData || []);
        setVendors(vendorsData || []);
      } catch {
        toast.error("Failed to load dashboard");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const availableYears = useMemo(() => {
    const years = Array.from(
      new Set(
        orders.map((order) =>
          new Date(order.createdAt).getFullYear()
        )
      )
    ).sort((a, b) => b - a);

    return years;
  }, [orders]);

  const [selectedYear, setSelectedYear] = useState(
    availableYears[0] || new Date().getFullYear()
  );
  const [selectedMonth, setSelectedMonth] = useState(
    String(new Date().getMonth())
  );
  const [statusTooltip, setStatusTooltip] = useState(null);
  const [activeStatus, setActiveStatus] = useState(null);

  useEffect(() => {
    if (!availableYears.includes(selectedYear)) {
      setSelectedYear(availableYears[0] || new Date().getFullYear());
      setSelectedMonth(String(new Date().getMonth()));
    }
  }, [availableYears, selectedYear]);

  const nonRejectedOrders = useMemo(
    () => orders.filter((order) => order.status !== "Rejected"),
    [orders]
  );

  const orderTotal = (order) =>
    order.items.reduce((sum, item) => sum + item.total, 0);

  const summary = useMemo(() => {
    const totalOrders = orders.length;
    const totalValue = nonRejectedOrders.reduce(
      (sum, order) => sum + orderTotal(order),
      0
    );
    const avgValue = nonRejectedOrders.length
      ? Math.round(totalValue / nonRejectedOrders.length)
      : 0;
    const maxOrderValue = nonRejectedOrders.reduce(
      (max, order) => Math.max(max, orderTotal(order)),
      0
    );

    return {
      totalOrders,
      totalValue,
      avgValue,
      maxOrderValue,
    };
  }, [orders, nonRejectedOrders]);

  const statusMetrics = useMemo(() => {
    const map = new Map();

    orders.forEach((order) => {
      const total = orderTotal(order);
      const prev = map.get(order.status) || { count: 0, totalValue: 0 };
      map.set(order.status, {
        count: prev.count + 1,
        totalValue: prev.totalValue + total,
      });
    });

    return Array.from(map.entries())
      .map(([status, values]) => ({
        status,
        count: values.count,
        totalValue: values.totalValue,
        color: STATUS_COLORS[status] || "#64748b",
      }))
      .sort((a, b) => b.count - a.count);
  }, [orders]);

  const maxStatusValue = Math.max(
    ...statusMetrics.map((s) => s.totalValue),
    0
  );

  const totalStatusCount = useMemo(
    () => statusMetrics.reduce((sum, item) => sum + item.count, 0),
    [statusMetrics]
  );

  const statusSegments = useMemo(() => {
    if (!totalStatusCount) return [];

    let cumulative = 0;
    return statusMetrics.map((item) => {
      const portion = item.count / totalStatusCount;
      const startAngle = cumulative * 360 - 90;
      const endAngle = startAngle + portion * 360;
      const midAngle = (startAngle + endAngle) / 2;
      const explodeDistance =
        activeStatus === item.status ? 22 : 14;
      const offsetX = Math.cos((midAngle * Math.PI) / 180) * explodeDistance;
      const offsetY = Math.sin((midAngle * Math.PI) / 180) * explodeDistance;

      const segment = {
        ...item,
        portion,
        start: cumulative,
        startAngle,
        endAngle,
        midAngle,
        offsetX,
        offsetY,
      };
      cumulative += portion;
      return segment;
    });
  }, [statusMetrics, totalStatusCount, activeStatus]);

  const categoryMetrics = useMemo(() => {
    const productCategoryById = products.reduce((acc, product) => {
      acc[product.id] = product.category;
      return acc;
    }, {});

    const categoryMap = new Map();

    nonRejectedOrders.forEach((order) => {
      order.items.forEach((item) => {
        const category = productCategoryById[item.productId] || "Other";
        const prev = categoryMap.get(category) || {
          orderLines: 0,
          quantity: 0,
          totalValue: 0,
        };

        categoryMap.set(category, {
          orderLines: prev.orderLines + 1,
          quantity: prev.quantity + item.quantity,
          totalValue: prev.totalValue + item.total,
        });
      });
    });

    return Array.from(categoryMap.entries())
      .map(([category, values]) => ({
        category,
        ...values,
      }))
      .sort((a, b) => b.totalValue - a.totalValue);
  }, [nonRejectedOrders]);

  const supplierAndDeliveryMetrics = useMemo(() => {
    const deliveredOrders = orders.filter(
      (order) =>
        String(order.status).toLowerCase() === "completed" ||
        String(order.status).toLowerCase() === "delivered"
    );

    const deliveredQty = deliveredOrders.reduce(
      (sum, order) =>
        sum + order.items.reduce((s, item) => s + item.quantity, 0),
      0
    );

    const totalNonRejectedQty = nonRejectedOrders.reduce(
      (sum, order) =>
        sum + order.items.reduce((s, item) => s + item.quantity, 0),
      0
    );

    const deliveredPct = totalNonRejectedQty
      ? (deliveredQty / totalNonRejectedQty) * 100
      : 0;

    const activeSupplierIds = new Set();
    nonRejectedOrders.forEach((order) => {
      order.items.forEach((item) => activeSupplierIds.add(item.vendorId));
    });

    return {
      deliveredQty,
      totalNonRejectedQty,
      deliveredPct,
      activeSuppliers: activeSupplierIds.size,
    };
  }, [orders, nonRejectedOrders]);

  const regionMetrics = useMemo(() => {
    const map = new Map();
    nonRejectedOrders.forEach((order) => {
      const region = order.destination || "Unknown";
      const prev = map.get(region) || 0;
      map.set(region, prev + orderTotal(order));
    });

    return Array.from(map.entries())
      .map(([region, totalValue]) => ({
        region,
        totalValue,
        sharePct: summary.totalValue
          ? (totalValue / summary.totalValue) * 100
          : 0,
      }))
      .sort((a, b) => b.totalValue - a.totalValue);
  }, [nonRejectedOrders, summary.totalValue]);

  const selectedMonthMetric = useMemo(() => {
    const monthIndex = Number(selectedMonth);
    const filtered = nonRejectedOrders.filter((order) => {
      const d = new Date(order.createdAt);
      return (
        d.getFullYear() === selectedYear &&
        d.getMonth() === monthIndex
      );
    });

    return {
      count: filtered.length,
      totalValue: filtered.reduce(
        (sum, order) => sum + orderTotal(order),
        0
      ),
    };
  }, [nonRejectedOrders, selectedYear, selectedMonth]);

  const selectedYearTotalValue = useMemo(
    () =>
      nonRejectedOrders
        .filter(
          (order) =>
            new Date(order.createdAt).getFullYear() === selectedYear
        )
        .reduce((sum, order) => sum + orderTotal(order), 0),
    [nonRejectedOrders, selectedYear]
  );

  const periodOrderDetails = useMemo(() => {
    return nonRejectedOrders
      .filter((order) => {
        const d = new Date(order.createdAt);
        if (d.getFullYear() !== selectedYear) return false;
        return d.getMonth() === Number(selectedMonth);
      })
      .map((order) => ({
        id: order.id,
        createdAt: order.createdAt,
        status: order.status,
        destination: order.destination || "-",
        itemCount: order.items.length,
        totalValue: orderTotal(order),
      }))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  }, [nonRejectedOrders, selectedYear, selectedMonth]);

  const selectedPeriodTotal = periodOrderDetails.reduce(
    (sum, order) => sum + order.totalValue,
    0
  );

  const topVendors = useMemo(() => {
    const vendorNameById = vendors.reduce((acc, vendor) => {
      acc[vendor.vendorId] = vendor.vendorName;
      return acc;
    }, {});

    const map = new Map();

    nonRejectedOrders.forEach((order) => {
      order.items.forEach((item) => {
        const prev = map.get(item.vendorId) || 0;
        map.set(item.vendorId, prev + item.total);
      });
    });

    return Array.from(map.entries())
      .map(([vendorId, totalValue]) => ({
        vendorId,
        vendorName: vendorNameById[vendorId] || `Vendor #${vendorId}`,
        totalValue,
      }))
      .sort((a, b) => b.totalValue - a.totalValue)
      .slice(0, 5);
  }, [nonRejectedOrders]);

  const maxTopVendorSpend = Math.max(
    ...topVendors.map((v) => v.totalValue),
    0
  );

  return (
    <div className="space-y-6">
      {loading && <LoadingOverlay text="Loading dashboard..." />}
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">
          Dashboard
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Procurement analytics and supplier performance
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Total POs
            </p>
            <PackageCheck size={16} className="text-blue-600" />
          </div>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            {summary.totalOrders}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Total PO Value (Excl. Rejected)
            </p>
            <TrendingUp size={16} className="text-green-600" />
          </div>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            $ {summary.totalValue.toLocaleString()}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Avg PO Value (Excl. Rejected)
            </p>
            <CheckCircle2 size={16} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            $ {summary.avgValue.toLocaleString()}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Largest PO (Excl. Rejected)
            </p>
            <Truck size={16} className="text-orange-600" />
          </div>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            $ {summary.maxOrderValue.toLocaleString()}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Successful Delivered Products
          </h3>
          <p className="text-3xl font-semibold text-gray-800">
            {supplierAndDeliveryMetrics.deliveredPct.toFixed(1)}%
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {supplierAndDeliveryMetrics.deliveredQty} delivered units out of{" "}
            {supplierAndDeliveryMetrics.totalNonRejectedQty} non-rejected units
          </p>
          <div className="mt-4 h-3 w-full rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-3 rounded-full bg-green-600"
              style={{ width: `${supplierAndDeliveryMetrics.deliveredPct}%` }}
            />
          </div>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Current Active Suppliers
          </h3>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
              <Users size={20} />
            </div>
            <p className="text-3xl font-semibold text-gray-800">
              {supplierAndDeliveryMetrics.activeSuppliers}
            </p>
          </div>
          <p className="text-sm text-gray-500 mt-3">
            Unique vendors participating in non-rejected purchase orders.
          </p>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Region Wise Purchase %
          </h3>
          <div className="space-y-3">
            {regionMetrics.slice(0, 4).map((region) => (
              <div key={region.region}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700 flex items-center gap-2">
                    <Globe2 size={14} className="text-slate-500" />
                    {region.region}
                  </span>
                  <span className="text-gray-600">
                    {region.sharePct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-2.5 rounded-full bg-cyan-600"
                    style={{ width: `${region.sharePct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Status Distribution
          </h3>
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="relative h-72 w-72 mx-auto">
              <svg
                viewBox="0 0 300 260"
                className="h-full w-full drop-shadow-[0_16px_14px_rgba(15,23,42,0.22)]"
                onMouseLeave={() => {
                  setStatusTooltip(null);
                  setActiveStatus(null);
                }}
              >
                <ellipse
                  cx="150"
                  cy="232"
                  rx="112"
                  ry="18"
                  fill="rgba(15,23,42,0.18)"
                />
                {statusSegments.map((segment) => {
                  const cx = 150 + segment.offsetX;
                  const cy = 108 + segment.offsetY;
                  const radius = 88;
                  const depth = 22;

                  const topPath = describeSectorPath(
                    cx,
                    cy,
                    radius,
                    segment.startAngle,
                    segment.endAngle
                  );
                  const bottomPath = describeSectorPath(
                    cx,
                    cy + depth,
                    radius,
                    segment.startAngle,
                    segment.endAngle
                  );
                  const labelPoint = polarToCartesian(
                    cx,
                    cy,
                    radius * 0.56,
                    segment.midAngle
                  );

                  return (
                    <g key={segment.status}>
                      <path
                        d={bottomPath}
                        fill={darkenHex(segment.color, 0.35)}
                      />
                      <path
                        d={topPath}
                        fill={segment.color}
                        className="cursor-pointer transition-opacity hover:opacity-90"
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="1.5"
                        onMouseEnter={() =>
                          setActiveStatus(segment.status)
                        }
                        onMouseMove={(e) =>
                          setStatusTooltip({
                            x: e.clientX,
                            y: e.clientY,
                            status: segment.status,
                            count: segment.count,
                            pct: (segment.portion * 100).toFixed(1),
                          })
                        }
                      />
                      <text
                        x={labelPoint.x}
                        y={labelPoint.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="white"
                        fontSize="18"
                        fontWeight="700"
                      >
                        {`${Math.round(segment.portion * 100)}%`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex-1 space-y-3">
              {statusMetrics.map((item) => (
                <div
                  key={item.status}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-3 w-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm font-medium text-gray-700">
                      {item.status}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {item.count} orders
                  </div>
                </div>
              ))}
            </div>
          </div>
          {statusTooltip && (
            <div
              className="fixed z-[60] pointer-events-none rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-lg"
              style={{
                left: statusTooltip.x + 12,
                top: statusTooltip.y + 12,
              }}
            >
              <p className="text-xs font-semibold text-gray-800">
                {statusTooltip.status}
              </p>
              <p className="text-xs text-gray-600">
                {statusTooltip.count} orders
              </p>
              <p className="text-xs text-gray-600">
                {statusTooltip.pct}%
              </p>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Status Value ($)
          </h3>
          <div className="space-y-4">
            {statusMetrics.map((item) => (
              <div key={item.status}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">
                    {item.status}
                  </span>
                  <span className="text-gray-600">
                    $ {item.totalValue.toLocaleString()}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-3 rounded-full"
                    style={{
                      backgroundColor: item.color,
                      width: `${
                        maxStatusValue
                          ? (item.totalValue / maxStatusValue) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Month Wise PO Value Distribution
          </h3>
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => {
                  setSelectedYear(Number(e.target.value));
                }}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Month
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                {MONTH_OPTIONS.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">
                Selected Month
              </p>
              <p className="text-lg font-semibold text-gray-800 mt-2">
                {MONTH_OPTIONS.find((m) => m.value === selectedMonth)?.label}{" "}
                {selectedYear}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">
                PO Count
              </p>
              <p className="text-lg font-semibold text-gray-800 mt-2">
                {selectedMonthMetric.count}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">
                Total Value
              </p>
              <p className="text-lg font-semibold text-gray-800 mt-2">
                $ {selectedMonthMetric.totalValue.toLocaleString()}
              </p>
              <div className="mt-3 h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-2.5 rounded-full bg-blue-600"
                  style={{
                    width: `${
                      selectedYearTotalValue
                        ? (selectedMonthMetric.totalValue /
                            selectedYearTotalValue) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-gray-200 p-4 bg-gray-50">
            <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between mb-3">
              <h4 className="text-sm font-semibold text-gray-800">
                Period Details
              </h4>
              <p className="text-xs text-gray-600">
                {periodOrderDetails.length} orders | $ {" "}
                {selectedPeriodTotal.toLocaleString()} total value
              </p>
            </div>

            {periodOrderDetails.length === 0 ? (
              <p className="text-sm text-gray-500">
                No non-rejected orders found for selected period.
              </p>
            ) : (
              <div className="max-h-56 overflow-auto">
                <table className="w-full text-sm text-gray-700">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 pr-2">Order ID</th>
                      <th className="text-left py-2 pr-2">Date</th>
                      <th className="text-left py-2 pr-2">Status</th>
                      <th className="text-left py-2 pr-2">Destination</th>
                      <th className="text-left py-2 pr-2">Items</th>
                      <th className="text-left py-2 pr-2">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodOrderDetails.map((order) => (
                      <tr key={order.id} className="border-b">
                        <td className="py-2 pr-2">#{order.id}</td>
                        <td className="py-2 pr-2">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2 pr-2">{order.status}</td>
                        <td className="py-2 pr-2">{order.destination}</td>
                        <td className="py-2 pr-2">{order.itemCount}</td>
                        <td className="py-2 pr-2">
                          $ {order.totalValue.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Top Vendors by Spend
          </h3>
          <div className="space-y-4">
            {topVendors.map((vendor) => (
              <div key={vendor.vendorId}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">
                    {vendor.vendorName}
                  </span>
                  <span className="text-gray-600">
                    $ {vendor.totalValue.toLocaleString()}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-2.5 rounded-full bg-emerald-600"
                    style={{
                      width: `${
                        maxTopVendorSpend
                          ? (vendor.totalValue / maxTopVendorSpend) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Category Distribution (Excl. Rejected)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-gray-700">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Category</th>
                <th className="text-left py-2">Order Lines</th>
                <th className="text-left py-2">Quantity</th>
                <th className="text-left py-2">Total Value</th>
                <th className="text-left py-2">Value Share (%)</th>
              </tr>
            </thead>
            <tbody>
              {categoryMetrics.map((item) => (
                <tr key={item.category} className="border-b">
                  <td className="py-3 font-medium">{item.category}</td>
                  <td>{item.orderLines}</td>
                  <td>{item.quantity}</td>
                  <td>$ {item.totalValue.toLocaleString()}</td>
                  <td className="min-w-[260px]">
                    <div className="mb-1 text-xs text-gray-600">
                      {summary.totalValue
                        ? `${(
                            (item.totalValue / summary.totalValue) *
                            100
                          ).toFixed(1)}% of non-rejected PO value`
                        : "0% of non-rejected PO value"}
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-2.5 rounded-full bg-indigo-600"
                        style={{
                          width: `${
                            summary.totalValue
                              ? (item.totalValue / summary.totalValue) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
