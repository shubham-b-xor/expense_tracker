import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Navigation,
  Package,
  Truck,
  X,
  XCircle,
} from "lucide-react";

import products from "../data/products";
import vendors from "../data/vendors";

import useOrders from "../hooks/useOrders";
import useAuth from "../hooks/useAuth";

import Card from "../components/ui/Card";
import StatusBadge from "../components/StatusBadge";

export default function OrdersSummary() {
  const { orders } = useOrders();
  const { isVendor } = useAuth();

  const [vendorFilter, setVendorFilter] = useState(
    isVendor ? "" : "All"
  );
  const [statusFilter, setStatusFilter] = useState("All");
  const [orderQuery, setOrderQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const vendorNameById = useMemo(
    () =>
      vendors.reduce((acc, vendor) => {
        acc[vendor.vendorId] = vendor.vendorName;
        return acc;
      }, {}),
    []
  );

  const vendorOptions = useMemo(
    () => Array.from(new Set(vendors.map((v) => v.vendorName))),
    []
  );

  const statusOptions = useMemo(
    () => ["All", ...Array.from(new Set(orders.map((o) => o.status)))],
    [orders]
  );

  // Filter by vendor, status and date range
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (isVendor && !vendorFilter) return false;

      if (orderQuery) {
        if (!order.id.toString().includes(orderQuery)) return false;
      }

      if (vendorFilter && vendorFilter !== "All") {
        const hasVendor = order.items.some(
          (item) => vendorNameById[item.vendorId] === vendorFilter
        );
        if (!hasVendor) return false;
      }

      if (statusFilter !== "All" && order.status !== statusFilter) {
        return false;
      }

      const createdDate = new Date(order.createdAt);
      if (startDate && createdDate < new Date(startDate)) {
        return false;
      }
      if (endDate && createdDate > new Date(`${endDate}T23:59:59`)) {
        return false;
      }

      return true;
    });
  }, [
    orders,
    isVendor,
    vendorFilter,
    statusFilter,
    startDate,
    endDate,
    vendorNameById,
  ]);

  // Calculate total per order
  const enrichedOrders = useMemo(
    () =>
      filteredOrders.map((order) => {
        const total = order.items.reduce(
          (sum, item) => sum + item.total,
          0
        );

        return {
          ...order,
          total,
        };
      }),
    [filteredOrders]
  );

  const selectedOrder = enrichedOrders.find(
    (order) => order.id === selectedOrderId
  );

  const getDeliveryStageIndex = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "rejected") return -1;
    if (normalized === "completed" || normalized === "delivered") return 3;
    if (normalized === "out_for_delivery" || normalized === "out for delivery") return 2;
    if (normalized === "approved" || normalized === "in transit") return 1;
    return 0;
  };

  const deliveryStages = [
    { label: "Ordered", Icon: Package },
    { label: "In Transit", Icon: Truck },
    { label: "Out for Delivery", Icon: Navigation },
    { label: "Delivered", Icon: CheckCircle2 },
  ];

  const getOrderItemsForDetails = (order) =>
    order.items.map((item) => {
      const product = products.find(
        (p) => p.id === item.productId
      );
      const vendor = vendors.find(
        (v) => v.vendorId === item.vendorId
      );

      return {
        ...item,
        productName: product?.name || `Product #${item.productId}`,
        vendorName: vendor?.vendorName || `Vendor #${item.vendorId}`,
      };
    });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Order Summary
      </h1>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Search Order #"
            className="border rounded-lg px-3 py-2 text-sm"
            value={orderQuery}
            onChange={(e) => setOrderQuery(e.target.value)}
          />
          <select
            className="border rounded-lg px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                Status: {status}
              </option>
            ))}
          </select>

          <select
            className="border rounded-lg px-3 py-2 text-sm"
            value={vendorFilter}
            onChange={(e) =>
              setVendorFilter(e.target.value)
            }
          >
            {isVendor ? (
              <option value="">Select Your Vendor</option>
            ) : (
              <option value="All">Vendor: All</option>
            )}
            {vendorOptions.map((name) => (
              <option key={name} value={name}>
                Vendor: {name}
              </option>
            ))}
          </select>

          <input
            type="date"
            className="border rounded-lg px-3 py-2 text-sm"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            max={endDate || undefined}
          />

          <input
            type="date"
            className="border rounded-lg px-3 py-2 text-sm"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            min={startDate || undefined}
          />
        </div>
      </Card>
      <div className="h-4"></div>
      {enrichedOrders.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-500">
            No orders available.
          </p>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            {/* container with max height and vertical scrolling */}
            <div className="max-h-[60vh] overflow-y-auto">
              <table className="w-full text-sm text-gray-600">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3">Order ID</th>
                    <th className="text-left py-3">Created</th>
                    <th className="text-left py-3">Status</th>
                    <th className="text-left py-3">
                      Total Amount
                    </th>
                    <th className="text-left py-3">Expected Delivery</th>
                    <th className="text-left py-3">Destination</th>
                  </tr>
                </thead>
                <tbody>
                  {enrichedOrders.map((order) => (
                    <tr key={order.id} className="border-b">
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.id)}
                          className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                        >
                          #{order.id}
                        </button>
                      </td>
                      <td>
                        {new Date(
                          order.createdAt
                        ).toLocaleDateString()}
                      </td>
                      <td>
                        <StatusBadge
                          status={order.status}
                        />
                      </td>
                      <td className="font-medium text-gray-800">
                        $ {order.total}
                      </td>
                      <td>
                        {new Date(order.expectedDeliveryDate).toLocaleDateString()}
                      </td>

                      <td>{order.destination}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4"
          onClick={() => setSelectedOrderId(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">
                  Order Details #{selectedOrder.id}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Created on{" "}
                  {new Date(
                    selectedOrder.createdAt
                  ).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                aria-label="Close order details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  Status
                </p>
                <div className="mt-2">
                  <StatusBadge status={selectedOrder.status} />
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  Total
                </p>
                <p className="mt-2 text-base font-semibold text-gray-800">
                  $ {selectedOrder.total}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  Destination
                </p>
                <p className="mt-2 text-base font-semibold text-gray-800">
                  {selectedOrder.destination || "-"}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  Expected Delivery
                </p>
                <p className="mt-2 text-base font-semibold text-gray-800">
                  {selectedOrder.expectedDeliveryDate
                    ? new Date(
                        selectedOrder.expectedDeliveryDate
                      ).toLocaleDateString()
                    : "-"}
                </p>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
                Delivery Progress
              </h3>
              {selectedOrder.status === "Rejected" ? (
                <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-red-700">
                  <XCircle size={18} />
                  <span className="text-sm font-medium">
                    Order was rejected. Delivery flow was stopped.
                  </span>
                </div>
              ) : (
                <div>
                  <div className="space-y-3 md:hidden">
                    {deliveryStages.map((stage, index) => {
                      const stageIndex = getDeliveryStageIndex(
                        selectedOrder.status
                      );
                      const isActive = index <= stageIndex;
                      const Icon = stage.Icon;

                      return (
                        <div
                          key={stage.label}
                          className="flex items-center gap-3"
                        >
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 ${
                              isActive
                                ? "border-blue-600 bg-blue-50 text-blue-700"
                                : "border-gray-300 bg-white text-gray-400"
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                          <p
                            className={`text-sm font-semibold ${
                              isActive
                                ? "text-blue-800"
                                : "text-gray-500"
                            }`}
                          >
                            {stage.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden w-full md:grid md:grid-cols-[1fr_72px_1fr_72px_1fr_72px_1fr] md:items-start md:gap-0">
                    {deliveryStages.map((stage, index) => {
                      const stageIndex = getDeliveryStageIndex(
                        selectedOrder.status
                      );
                      const isActive = index <= stageIndex;
                      const Icon = stage.Icon;

                      return (
                        <div key={stage.label} className="contents">
                          <div className="flex min-w-0 flex-col items-center text-center">
                            <div
                              className={`flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                                isActive
                                  ? "border-blue-600 bg-blue-50 text-blue-700"
                                  : "border-gray-300 bg-white text-gray-400"
                              }`}
                            >
                              <Icon size={18} />
                            </div>
                            <p
                              className={`mt-2 text-xs font-semibold ${
                                isActive
                                  ? "text-blue-800"
                                  : "text-gray-500"
                              }`}
                            >
                              {stage.label}
                            </p>
                          </div>

                          {index < deliveryStages.length - 1 && (
                            <div className="relative h-12 -mx-1">
                              <span
                                className={`absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 ${
                                  index < stageIndex
                                    ? "bg-blue-500"
                                    : "bg-gray-300"
                                }`}
                              />
                              <ArrowRight
                                size={16}
                                className={`absolute right-[-2px] top-1/2 -translate-y-1/2 ${
                                  index < stageIndex
                                    ? "text-blue-600"
                                    : "text-gray-300"
                                }`}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mb-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
                Items
              </h3>
              <div className="max-h-64 overflow-auto rounded-xl border border-gray-200">
                <table className="w-full text-sm text-gray-700">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Product</th>
                      <th className="px-3 py-2 text-left">Vendor</th>
                      <th className="px-3 py-2 text-left">Quantity</th>
                      <th className="px-3 py-2 text-left">Total Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getOrderItemsForDetails(selectedOrder).map(
                      (item, idx) => (
                        <tr key={idx} className="border-t">
                          <td className="px-3 py-2">{item.productName}</td>
                          <td className="px-3 py-2">{item.vendorName}</td>
                          <td className="px-3 py-2">{item.quantity}</td>
                          <td className="px-3 py-2">$ {item.total}</td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                Approver Comment
              </h3>
              <p className="text-sm text-gray-700">
                {selectedOrder.approverComment || "No comment provided."}
              </p>
              {selectedOrder.decisionAt && (
                <p className="mt-2 text-xs text-gray-500">
                  Decision made on{" "}
                  {new Date(
                    selectedOrder.decisionAt
                  ).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
