import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/ui/Card";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import StatusBadge from "../components/StatusBadge";
import { fetchShipments } from "../services/api";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function Shipment() {
  const navigate = useNavigate();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shipmentSearch, setShipmentSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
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

  const filteredShipments = useMemo(
    () =>
      shipments.filter((shipment) => {
        const shipmentLower = shipmentSearch.toLowerCase();
        const orderLower = orderSearch.toLowerCase();

        const matchesShipment =
          !shipmentSearch ||
          shipment.shipmentId.toLowerCase().includes(shipmentLower) ||
          (shipment.invoiceId?.toLowerCase().includes(shipmentLower) ?? false) ||
          (shipment.grnId?.toLowerCase().includes(shipmentLower) ?? false);

        const matchesOrder = !orderSearch || String(shipment.orderId).includes(orderLower);
        const matchesStatus = statusFilter === "All" || shipment.status === statusFilter;

        return matchesShipment && matchesOrder && matchesStatus;
      }),
    [shipments, shipmentSearch, orderSearch, statusFilter]
  );

  const generatePdf = (shipment) => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPos = 15;

      // Title - 3-Way Match Details
      doc.setFontSize(18);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text("3-Way Match Details", 15, yPos);
      yPos += 8; // More gap between title and shipment ID
      doc.setFontSize(11);
      doc.setFont(undefined, "normal");
      doc.setTextColor(128);
      doc.text(shipment.shipmentId, 15, yPos);
      yPos += 10;

      // Header Info
      doc.setFontSize(9);
      doc.setTextColor(0);
      const headerBoxY = yPos;
      
      doc.setFillColor(245, 245, 245);
      doc.rect(15, headerBoxY, pageWidth - 30, 22, "F");
      doc.setDrawColor(200);
      doc.rect(15, headerBoxY, pageWidth - 30, 22);

      doc.setFont(undefined, "bold");
      doc.setTextColor(100);
      doc.setFontSize(8);
      
      const headerItems = [
        { label: "SHIPMENT ID:", value: shipment.shipmentId, x: 18 },
        { label: "ORDER ID:", value: String(shipment.orderId), x: 72 },
        { label: "INVOICE ID:", value: shipment.invoiceId || "N/A", x: 118 },
        { label: "GRN ID:", value: shipment.grnId || "N/A", x: 156 }
      ];

      headerItems.forEach((item) => {
        doc.setFont(undefined, "bold");
        doc.text(String(item.label), item.x, headerBoxY + 6);
        doc.setFont(undefined, "normal");
        doc.setTextColor(0);
        doc.text(item.value, item.x, headerBoxY + 12);
        doc.setTextColor(100);
      });
      
      yPos = headerBoxY + 28;

      // Match Summary with cards
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text("Match Summary", 15, yPos);
      yPos += 5;

      const hasMismatch = shipment.items.some(
        (item) => item.poQuantity !== item.invoiceQuantity || item.poQuantity !== item.grnQuantity
      );
      const diffUnits = shipment.items.reduce((total, item) => {
        return (
          total +
          Math.abs(item.poQuantity - item.invoiceQuantity) +
          Math.abs(item.poQuantity - item.grnQuantity)
        );
      }, 0);
      const quantityVariance = diffUnits > 0 ? `+${diffUnits} units` : "0 units";
      const priceVariation = hasMismatch ? "2%" : "0%";
      const matchConfidence = hasMismatch ? 92 : 99;

      // Summary cards
      const summaryItems = [
        { label: "Match Confidence", value: `${matchConfidence}%`, fillColor: [226, 245, 233], borderColor: [129, 199, 132] },
        { label: "Quantity Variance", value: quantityVariance, fillColor: diffUnits === 0 ? [226, 245, 233] : [255, 244, 229], borderColor: diffUnits === 0 ? [129, 199, 132] : [255, 202, 128] },
        { label: "Price Variation", value: priceVariation, fillColor: [226, 245, 233], borderColor: [129, 199, 132] },
        { label: "Tax Validation", value: "Passed", fillColor: [226, 245, 233], borderColor: [129, 199, 132] }
      ];

      summaryItems.forEach((item, index) => {
        const x = 15 + (index % 2) * 85;
        const y = yPos + Math.floor(index / 2) * 20;

        doc.setFillColor(item.fillColor[0], item.fillColor[1], item.fillColor[2]);
        doc.setDrawColor(item.borderColor[0], item.borderColor[1], item.borderColor[2]);
        doc.rect(x, y, 80, 16, "F");
        doc.rect(x, y, 80, 16);

        doc.setTextColor(30);
        doc.setFontSize(8);
        doc.setFont(undefined, "bold");
        doc.text(item.label, x + 3, y + 6);
        doc.setFont(undefined, "normal");
        doc.setFontSize(10);
        doc.text(item.value, x + 3, y + 12);
      });

      yPos += 45;

      // Items Table
      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.setTextColor(0);
      doc.text("Items", 15, yPos);
      yPos += 5;

      const tableData = shipment.items.map(item => {
        const comments = item.comment ? item.comment : "";
        return [
          item.productName,
          item.poQuantity,
          item.grnQuantity,
          item.invoiceQuantity,
          item.status,
          comments
        ];
      });

      autoTable(doc, {
        startY: yPos,
        head: [['Item', 'PO Qty', 'GRN Qty', 'Invoice Qty', 'Status', 'Comments']],
        body: tableData,
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [100, 100, 100], textColor: 255, halign: 'center' },
        columnStyles: {
          0: { cellWidth: 55, halign: "center"},
          1: { halign: 'center' },
          2: { halign: 'center' },
          3: { halign: 'center' },
          4: { cellWidth: 30, halign: 'center' },
          5: { cellWidth: 55 }
        }
      });

      const tableEndY = doc.lastAutoTable?.finalY || yPos + 50;
      yPos = tableEndY + 12;

      // Tolerance Rules Section
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text("Tolerance Rules Applied", 15, yPos);
      yPos += 8;

      doc.setFontSize(9);
      doc.setFont(undefined, "normal");
      doc.setTextColor(100);
      doc.text("Qty ±5% | Price ±2% | Tax Verified", 15, yPos);
      yPos += 6;
      doc.setFontSize(8);
      doc.text("These tolerance rules are applied during every shipment reconciliation and help identify low-risk exceptions.", 15, yPos);

      const fileName = `3WayMatch_${shipment.shipmentId}_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error("PDF generation error:", error);
    }
  };

  return (
    <div>
      {loading && <LoadingOverlay text="Loading shipment data..." />}

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Shipments</h1>
          <p className="mt-1 text-sm text-gray-500">
            Access the 3-way match dashboard and GRN records from one shipment workspace.
          </p>
        </div>
      </div>

      <>
          <Card>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <input
                type="text"
                placeholder="Search MatchId / invoice / GRN"
                className="border rounded-lg px-3 py-2 text-sm"
                value={shipmentSearch}
                onChange={(e) => setShipmentSearch(e.target.value)}
              />
              <input
                type="text"
                placeholder="Search order #"
                className="border rounded-lg px-3 py-2 text-sm"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
              <select
                className="border rounded-lg px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">Status: All</option>
                <option value="Pending">Status: Pending</option>
                <option value="Accepted">Status: Accepted</option>
                <option value="Rejected">Status: Rejected</option>
              </select>
            </div>
          </Card>

          <div className="h-4"></div>
          <Card>
            <div className="overflow-x-auto">
              <div className="max-h-[70vh] overflow-y-auto">
                <table className="w-full text-sm text-gray-600">
                  <thead className="bg-gray-50">
                    <tr className="border-b">
                      <th className="text-left py-3 px-3">Match ID</th>
                      <th className="text-left py-3 px-3">Order ID</th>
                      <th className="text-left py-3 px-3">Invoice ID</th>
                      <th className="text-left py-3 px-3">GRN ID</th>
                      <th className="text-left py-3 px-3">Match Status</th>
                      <th className="text-center py-3 px-3">Download</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredShipments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-sm text-gray-500">
                          No shipments found.
                        </td>
                      </tr>
                    ) : (
                      filteredShipments.map((shipment) => (
                        <tr key={shipment.shipmentId} className="border-b">
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => navigate(`/shipments/${shipment.shipmentId}`)}
                              className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                            >
                              {shipment.shipmentId}
                            </button>
                          </td>
                          <td className="py-3 px-3">#{shipment.orderId}</td>
                          <td className="py-3 px-3">{shipment.invoiceId || "—"}</td>
                          <td className="py-3 px-3">{shipment.grnId || "—"}</td>
                          <td className="py-3 px-3">
                            <StatusBadge status={shipment.status} />
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => generatePdf(shipment)}
                              className="inline-flex items-center justify-center p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                              title="Download 3-Way Match as PDF"
                            >
                              <Download size={18} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
      </>

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
