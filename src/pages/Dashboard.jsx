import { useMemo } from "react";
import useOrders from "../hooks/useOrders";
import products from "../data/products";
import Card from "../components/ui/Card";

const STATUS_COLORS = {
  Approved: "#16a34a",
  Pending: "#d97706",
  Rejected: "#dc2626",
  Completed: "#2563eb",
};

function buildDonutGradient(data) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  if (!total) return "conic-gradient(#e5e7eb 0deg 360deg)";

  let current = 0;
  const slices = data.map((item) => {
    const start = current;
    const slice = (item.count / total) * 360;
    const end = start + slice;
    current = end;
    return `${item.color} ${start}deg ${end}deg`;
  });

  return `conic-gradient(${slices.join(", ")})`;
}

export default function Dashboard() {
  const { orders } = useOrders();
  const nonRejectedOrders = useMemo(
    () => orders.filter((order) => order.status !== "Rejected"),
    [orders]
  );

  const summary = useMemo(() => {
    const totalOrders = orders.length;

    const totalValue = nonRejectedOrders.reduce((sum, order) => {
      const orderTotal = order.items.reduce(
        (itemSum, item) => itemSum + item.total,
        0
      );
      return sum + orderTotal;
    }, 0);

    const avgValue = nonRejectedOrders.length
      ? Math.round(totalValue / nonRejectedOrders.length)
      : 0;

    const maxOrderValue = nonRejectedOrders.reduce((max, order) => {
      const orderTotal = order.items.reduce(
        (itemSum, item) => itemSum + item.total,
        0
      );
      return Math.max(max, orderTotal);
    }, 0);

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
      const total = order.items.reduce((sum, item) => sum + item.total, 0);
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

  const maxStatusValue = Math.max(
    ...statusMetrics.map((s) => s.totalValue),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">
          Dashboard
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Procurement performance and PO distribution overview
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Total POs
          </p>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            {summary.totalOrders}
          </p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Total PO Value (Excl. Rejected)
          </p>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            Rs. {summary.totalValue.toLocaleString()}
          </p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Avg PO Value (Excl. Rejected)
          </p>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            Rs. {summary.avgValue.toLocaleString()}
          </p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Largest PO (Excl. Rejected)
          </p>
          <p className="text-2xl font-semibold text-gray-800 mt-2">
            Rs. {summary.maxOrderValue.toLocaleString()}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Status Distribution
          </h3>
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div
              className="h-52 w-52 rounded-full mx-auto relative"
              style={{ background: buildDonutGradient(statusMetrics) }}
            >
              <div className="absolute inset-7 rounded-full bg-white border border-gray-200 flex items-center justify-center text-center">
                <div>
                  <p className="text-xs text-gray-500">POs</p>
                  <p className="text-xl font-semibold text-gray-800">
                    {summary.totalOrders}
                  </p>
                </div>
              </div>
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
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Status Value (Rs.)
          </h3>
          <div className="space-y-4">
            {statusMetrics.map((item) => (
              <div key={item.status}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">
                    {item.status}
                  </span>
                  <span className="text-gray-600">
                    Rs. {item.totalValue.toLocaleString()}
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
                  <td>Rs. {item.totalValue.toLocaleString()}</td>
                  <td className="min-w-[260px]">
                    <div className="mb-1 flex items-center justify-between text-xs text-gray-600">
                      <span>
                        {summary.totalValue
                          ? `${(
                              (item.totalValue / summary.totalValue) *
                              100
                            ).toFixed(1)}% of non-rejected PO value`
                          : "0% of non-rejected PO value"}
                      </span>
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
