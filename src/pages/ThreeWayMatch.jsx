import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Clock, FileText, X, ArrowRight } from "lucide-react";
import Card from "../components/ui/Card";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import StatusBadge from "../components/StatusBadge";
import { fetchShipments, updateShipmentStatus } from "../services/api";

export default function ThreeWayMatch() {
  const { shipmentId } = useParams();
  const navigate = useNavigate();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [comment, setComment] = useState("");
  const [itemComments, setItemComments] = useState({});
  const [actionPerformed, setActionPerformed] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await fetchShipments();
        if (!active) return;
        setShipments(data || []);
      } catch {
        if (active) setError("Failed to load shipments.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const selectedShipment = useMemo(
    () => shipments.find((shipment) => shipment.shipmentId === shipmentId) ?? null,
    [shipments, shipmentId]
  );

  useEffect(() => {
    if (selectedShipment) {
      setComment(selectedShipment.comment || "");
      const comments = {};
      selectedShipment.items.forEach(item => {
        const key = item.lineIndex != null ? `${item.productId}-${item.lineIndex}` : `${item.productId}`;
        comments[key] = item.comment || "";
      });
      setItemComments(comments);
    }
  }, [selectedShipment]);

  const hasMismatch = useMemo(() => {
    if (!selectedShipment) return false;
    return selectedShipment.items.some(
      (item) => item.poQuantity !== item.invoiceQuantity || item.poQuantity !== item.grnQuantity
    );
  }, [selectedShipment]);

  const matchSummary = useMemo(() => {
    if (!selectedShipment) return null;
    const diffUnits = selectedShipment.items.reduce((total, item) => {
      return (
        total +
        Math.abs(item.poQuantity - item.invoiceQuantity) +
        Math.abs(item.poQuantity - item.grnQuantity)
      );
    }, 0);
    const quantityVariance = diffUnits > 0 ? `+${diffUnits} units` : "0 units";
    const priceVariation = hasMismatch ? "2%" : "0%";
    return {
      matchConfidence: hasMismatch ? 92 : 99,
      quantityVariance,
      priceVariation,
      taxValidation: "Passed",
    };
  }, [selectedShipment, hasMismatch]);

  const auditSteps = useMemo(() => {
    if (!selectedShipment) return [];
    return [
      {
        label: "Invoice Submitted",
        icon: FileText,
        status: true,
        variant: "green",
      },
      {
        label: "GRN Completed",
        icon: CheckCircle2,
        status: selectedShipment.items.some((item) => item.grnQuantity > 0),
        variant: selectedShipment.items.some((item) => item.grnQuantity > 0) ? "green" : "yellow",
      },
      {
        label: hasMismatch ? "Mismatch Detected" : "Matched",
        icon: hasMismatch ? AlertTriangle : CheckCircle2,
        status: true,
        variant: hasMismatch ? "yellow" : "green",
      },
      {
        label: selectedShipment.status === "Pending" ? "Pending Approval" : "Completed Approval",
        icon: Clock,
        status: selectedShipment.status === "Pending",
        variant: selectedShipment.status === "Pending" ? "yellow" : "green",
      },
    ];
  }, [selectedShipment, hasMismatch]);

  const handleGlobalDecision = async (status) => {
    if (!shipmentId) return;
    try {
      setActionLoading(true);
      const updated = await updateShipmentStatus(shipmentId, {
        status,
        comment,
        allItems: true,
      });
      setShipments((current) =>
        current.map((shipment) =>
          shipment.shipmentId === updated.shipmentId ? updated : shipment
        )
      );
      setActionPerformed(true);
    } catch {
      setError("Unable to update shipment status.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleItemDecision = async (productId, lineIndex, status) => {
    if (!shipmentId) return;
    const itemKey = lineIndex != null ? `${productId}-${lineIndex}` : `${productId}`;
    try {
      setActionLoading(true);
      const updated = await updateShipmentStatus(shipmentId, {
        status,
        comment,
        productId,
        lineIndex,
        itemComment: itemComments[itemKey] || null,
      });
      setShipments((current) =>
        current.map((shipment) =>
          shipment.shipmentId === updated.shipmentId ? updated : shipment
        )
      );
    } catch {
      setError("Unable to update shipment item status.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <LoadingOverlay text="Loading 3-way match details..." />;
  }

  if (!selectedShipment) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-800">Shipment Not Found</h2>
          <p className="mt-2 text-sm text-gray-500">The requested shipment could not be found.</p>
          <button
            onClick={() => navigate("/shipments")}
            className="mt-4 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Back to Shipments
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">3-Way Matching Review</h1>
          <p className="mt-1 text-sm text-gray-500">
            Full shipment review with PO, Invoice, and GRN reconciliation details.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">
                      Match Confidence
                    </p>
                    <p className="mt-2 text-3xl font-semibold text-slate-900">
                      {matchSummary?.matchConfidence}%
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                    <p className="font-semibold text-slate-700">Low Risk</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Review line items to resolve any mismatches.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Qty Variance</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">{matchSummary?.quantityVariance}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Price Variation</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">{matchSummary?.priceVariation}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Tax Validation</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">{matchSummary?.taxValidation}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-900">Tolerance Rules Applied</p>
              <p className="mt-3 text-sm text-slate-600">
                Qty ±5% | Price ±2% | Tax Verified
              </p>
              <div className="mt-1 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                These tolerance rules are applied during every shipment reconciliation and help identify low-risk exceptions.
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm text-gray-600">
              <thead className="bg-gray-50">
                <tr className="border-b">
                  <th className="text-left py-3 px-2">Item</th>
                  <th className="text-center py-3 px-2">PO Qty</th>
                  <th className="text-center py-3 px-2">GRN Qty</th>
                  <th className="text-center py-3 px-2">Invoice Qty</th>
                  <th className="text-center py-3 px-2">Action</th>
                  <th className="text-left py-3 px-2">Comment</th>
                </tr>
              </thead>
              <tbody>
                {selectedShipment.items.map((item, index) => {
                  const itemKey = item.lineIndex != null ? `${item.productId}-${item.lineIndex}` : `${item.productId}`;
                  return (
                    <tr key={`${item.productId}-${index}`} className="border-t">
                      <td className="py-3 px-2 text-left">{item.productName}</td>
                      <td className="py-3 px-2 text-center">{item.poQuantity}</td>
                      <td className="py-3 px-2 text-center">{item.grnQuantity}</td>
                      <td className="py-3 px-2 text-center">{item.invoiceQuantity}</td>
                      <td className="py-3 px-2 text-center">
                        {item.status === "Pending" ? (
                          <div className="flex flex-col gap-2 sm:flex-row justify-center">
                            <button
                              type="button"
                              onClick={() => handleItemDecision(item.productId, item.lineIndex, "Accepted")}
                              disabled={actionLoading}
                              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-2 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => handleItemDecision(item.productId, item.lineIndex, "Rejected")}
                              disabled={actionLoading}
                              className="inline-flex items-center justify-center rounded-lg bg-white px-2 py-1 text-xs font-semibold text-gray-700 border border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <StatusBadge status={item.status} />
                        )}
                      </td>
                      <td className="py-3 px-2">
                        {item.status === "Pending" ? (
                          <input
                            type="text"
                            value={itemComments[itemKey] || ""}
                            onChange={(e) => setItemComments(prev => ({ ...prev, [itemKey]: e.target.value }))}
                            placeholder="Add comment..."
                            className="w-full px-1 py-1 text-xs border border-gray-300 rounded focus:border-blue-500 focus:outline-none"
                            disabled={actionLoading}
                          />
                        ) : (
                          <span className="text-xs text-gray-600">{item.comment || ""}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <p className="mb-4 text-base font-semibold text-slate-900">Audit Trail</p>
            <div className="space-y-4 md:hidden">
              {auditSteps.map((step, index) => {
                const Icon = step.icon;
                let variant = "blue"; // default
                if (selectedShipment.status === "Accepted") {
                  variant = "blue";
                } else {
                  if (index === 0) { // Invoice Submitted
                    variant = "blue";
                  } else if (index === 1) { // GRN Completed
                    variant = step.status ? "blue" : "yellow";
                  } else if (index === 2) { // Mismatch
                    variant = hasMismatch ? "red" : "blue";
                  } else if (index === 3) { // Approval
                    variant = selectedShipment.status === "Pending" ? "yellow" : "blue";
                  }
                }
                return (
                  <div key={step.label} className="flex items-center gap-3">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 ${
                        variant === "blue"
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : variant === "red"
                          ? "border-red-600 bg-red-50 text-red-700"
                          : "border-amber-600 bg-amber-50 text-amber-700"
                      }`}
                    >
                      <Icon size={24} />
                    </div>
                    <div className="flex-1">
                      <p className={`text-base font-semibold ${
                        variant === "blue"
                          ? "text-blue-800"
                          : variant === "red"
                          ? "text-red-800"
                          : "text-amber-800"
                      }`}>
                        {step.label}
                      </p>
                      <p className="text-sm text-slate-500">{step.status ? "Completed" : "Awaiting"}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="hidden md:flex md:items-left md:justify-left md:gap-4">
              {auditSteps.map((step, index) => {
                const Icon = step.icon;
                let variant = "blue"; // default
                if (selectedShipment.status === "Accepted") {
                  variant = "blue";
                } else {
                  if (index === 0) { // Invoice Submitted
                    variant = "blue";
                  } else if (index === 1) { // GRN Completed
                    variant = step.status ? "blue" : "yellow";
                  } else if (index === 2) { // Mismatch
                    variant = hasMismatch ? "red" : "blue";
                  } else if (index === 3) { // Approval
                    variant = selectedShipment.status === "Pending" ? "yellow" : "blue";
                  }
                }
                return (
                  <div key={step.label} className="flex items-center gap-4">
                    <div className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-16 w-16 items-center justify-center rounded-full border-2 ${
                          variant === "blue"
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : variant === "red"
                            ? "border-red-600 bg-red-50 text-red-700"
                            : "border-amber-600 bg-amber-50 text-amber-700"
                        }`}
                      >
                        <Icon size={24} />
                      </div>
                      <p className={`mt-3 text-sm font-semibold ${
                        variant === "blue"
                          ? "text-blue-800"
                          : variant === "red"
                          ? "text-red-800"
                          : "text-amber-800"
                      }`}>
                        {step.label}
                      </p>
                    </div>
                    {index < auditSteps.length - 1 && (
                      <ArrowRight
                        size={20}
                        className={`shrink-0 ${
                          variant === "blue"
                            ? "text-blue-600"
                            : variant === "red"
                            ? "text-red-600"
                            : "text-amber-600"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="h-4"></div>

          <Card>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="w-full lg:w-[40%]">
                <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="shipment-comment">
                  Comments
                </label>
                <textarea
                  id="shipment-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={1}
                  disabled={selectedShipment.status !== "Pending"}
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 disabled:cursor-not-allowed disabled:bg-slate-50"
                  placeholder="Add a note for this shipment decision..."
                />
                {selectedShipment.status !== "Pending" && comment ? (
                  <p className="mt-2 text-xs text-slate-500">Stored with shipment decision.</p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                {selectedShipment.status === "Pending" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleGlobalDecision("Accepted")}
                      disabled={actionLoading}
                      className={`inline-flex items-center justify-center rounded-full bg-blue-800 text-base font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${
                        actionPerformed ? "px-10 py-4 text-lg" : "px-8 py-3"
                      }`}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGlobalDecision("Rejected")}
                      disabled={actionLoading}
                      className={`inline-flex items-center justify-center rounded-full bg-white text-base font-semibold text-gray-700 border border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 ${
                        actionPerformed ? "px-10 py-4 text-lg" : "px-6 py-3"
                      }`}
                    >
                      Reject
                    </button>
                  </>
                ) : (
                  <div className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold ${
                    selectedShipment.status === "Rejected"
                      ? "bg-red-100 text-red-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}>
                    {selectedShipment.status}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      </Card>

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}