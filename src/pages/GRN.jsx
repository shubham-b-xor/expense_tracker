import { useEffect, useMemo, useState } from "react";
import { X, Save, Truck, ClipboardList, Download } from "lucide-react";
import Card from "../components/ui/Card";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import StatusBadge from "../components/StatusBadge";
import { fetchGrns, saveGrnReceipt } from "../services/api";
import { toast } from "react-toastify";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function GRN() {
  const [grns, setGrns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGrnId, setSelectedGrnId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [supplierFilter, setSupplierFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [editedItems, setEditedItems] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await fetchGrns();
        if (!active) return;
        setGrns(data || []);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const selectedGrn = useMemo(
    () => grns.find((grn) => grn.grnId === selectedGrnId),
    [grns, selectedGrnId]
  );

  const filteredGrns = useMemo(
    () =>
      grns.filter((grn) => {
        if (!searchQuery) {
          // If no search query, apply other filters
        } else {
          const lower = searchQuery.toLowerCase();
          const matchesSearch =
            grn.grnId.toLowerCase().includes(lower) ||
            String(grn.orderId).includes(lower) ||
            grn.supplierName.toLowerCase().includes(lower);
          if (!matchesSearch) return false;
        }

        // Status filter
        if (statusFilter !== "All" && grn.status !== statusFilter) return false;

        // Supplier filter
        if (supplierFilter !== "All" && grn.supplierName !== supplierFilter) return false;

        // Date filters
        const deliveryDate = new Date(grn.deliveryDate);
        if (startDate && deliveryDate < new Date(startDate)) return false;
        if (endDate && deliveryDate > new Date(`${endDate}T23:59:59`)) return false;

        return true;
      }),
    [grns, searchQuery, statusFilter, supplierFilter, startDate, endDate]
  );

  const statusOptions = useMemo(
    () => ["All", ...Array.from(new Set(grns.map((g) => g.status)))],
    [grns]
  );

  const supplierOptions = useMemo(
    () => ["All", ...Array.from(new Set(grns.map((g) => g.supplierName)))],
    [grns]
  );

  const handleItemChange = (itemIndex, field, value) => {
    const key = `${selectedGrnId}-${itemIndex}`;
    setEditedItems((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: field === "remarks" ? value : parseInt(value) || 0,
      },
    }));
  };

  const handleSave = async () => {
    if (!selectedGrn) return;
    try {
      setSaving(true);
      const updatedItems = selectedGrn.items.map((item, idx) => {
        const key = `${selectedGrnId}-${idx}`;
        return { ...item, ...(editedItems[key] || {}) };
      });

      await saveGrnReceipt(selectedGrnId, updatedItems);
      toast.success("GRN receipt data saved successfully");
      setEditedItems({});
      const updated = await fetchGrns();
      setGrns(updated || []);
    } catch (err) {
      toast.error("Failed to save GRN receipt");
    } finally {
      setSaving(false);
    }
  };

  const generatePdf = (grn) => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let yPos = 15;

      // Title - GRN Details
      doc.setFontSize(18);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text("GRN Details", 15, yPos);
      yPos += 6;
      doc.setFontSize(11);
      doc.setFont(undefined, "normal");
      doc.setTextColor(128);
      doc.text(String(grn.grnId), 15, yPos);
      yPos += 12;

      // Header Info Bar - PO, Expected Delivery, Supplier, Warehouse
      doc.setFontSize(9);
      doc.setTextColor(0);
      const headerBoxY = yPos;
      
      // Background for header
      doc.setFillColor(245, 245, 245);
      doc.rect(15, headerBoxY, pageWidth - 30, 22, "F");
      doc.setDrawColor(200);
      doc.rect(15, headerBoxY, pageWidth - 30, 22);

      // Header content - 4 columns
      doc.setFont(undefined, "bold");
      doc.setTextColor(100);
      doc.setFontSize(8);
      
      const headerItems = [
        { label: "PO NUMBER:", value: String(grn.grnId), x: 18 },
        { label: "EXPECTED DELIVERY:", value: new Date(grn.deliveryDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), x: 65 },
        { label: "SUPPLIER:", value: String(grn.supplierName), x: 120 },
        { label: "WAREHOUSE:", value: String(grn.warehouse), x: 170 }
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

      // Delivery Status Box - Left side, Green background with Truck icon
      const boxWidth = (pageWidth - 32) / 2;
      const statusBoxY = yPos;
      
      doc.setFillColor(240, 250, 240);
      doc.setDrawColor(200);
      doc.rect(15, statusBoxY, boxWidth, 24, "FD");
      
      // Truck icon (using Unicode character)
    //   doc.setFontSize(12);
    //   doc.setTextColor(0);
    //   doc.setFont(undefined, "bold");
    //   doc.text("🚚", 18, statusBoxY + 6);
      
      doc.setFontSize(10);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text("Delivery Status", 18, statusBoxY + 6);
      
      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.setTextColor(0);
      doc.text("Received", 18, statusBoxY + 14);
      
      doc.setFontSize(9);
      doc.setFont(undefined, "normal");
      doc.setTextColor(100);
      const deliveryDateStr = new Date(grn.deliveryDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
      doc.text(`${deliveryDateStr}, 10:15 AM`, 18, statusBoxY + 20);

      // Delivery Note Box - Right side, Blue background with Clipboard icon
      const noteBoxX = 15 + boxWidth + 2;
      doc.setFillColor(240, 248, 255);
      doc.setDrawColor(200);
      doc.rect(noteBoxX, statusBoxY, boxWidth, 24, "FD");
      
      // Clipboard icon (using Unicode character)
    //   doc.setFontSize(12);
    //   doc.setTextColor(0);
    //   doc.setFont(undefined, "bold");
    //   doc.text("📋", noteBoxX + 3, statusBoxY + 6);
      
      doc.setFontSize(10);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text("Delivery Note", noteBoxX + 3, statusBoxY + 6);
      
      doc.setFontSize(11);
      doc.setFont(undefined, "bold");
      doc.setTextColor(0);
      doc.text(`Packing Slip #${String(grn.packingSlipNumber)}`, noteBoxX + 3, statusBoxY + 14);
      
      doc.setFontSize(9);
      doc.setFont(undefined, "normal");
      doc.setTextColor(100);
      doc.text(`Total Items: ${String(grn.items.length)}`, noteBoxX + 3, statusBoxY + 20);
      
      yPos = statusBoxY + 30;

      // Received Items heading
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text("Received Items", 15, yPos+7);
      yPos += 10;

      // Manual Table Creation
      const colWidths = [16, 44, 20, 22, 22, 22, 34];
      const rowHeight = 7;
      const tableStartY = yPos;
      const tableStartX = 15;
      const headers = ["Item", "Description", "Ordered Qty", "Received Qty", "Accepted Qty", "Damaged Qty", "Remarks"];

      // Header row with dark background
      doc.setFillColor(100, 100, 100);
      doc.setTextColor(255);
      doc.setFont(undefined, "bold");
      doc.setFontSize(8.5);

      let currentX = tableStartX;
      headers.forEach((header, idx) => {
        // Draw cell background
        doc.setFillColor(100, 100, 100);
        doc.rect(currentX, tableStartY, colWidths[idx], rowHeight, "F");
        
        // Draw cell border
        doc.setDrawColor(100);
        doc.rect(currentX, tableStartY, colWidths[idx], rowHeight);
        
        // Draw header text - centered
        const headerText = String(header);
        const textWidth = doc.getStringUnitWidth(headerText) * doc.internal.getFontSize() / doc.internal.scaleFactor;
        const textX = currentX + (colWidths[idx] - textWidth) / 2;
        doc.setTextColor(255);
        doc.text(headerText, textX, tableStartY + 4.5);
        
        currentX += colWidths[idx];
      });

      yPos = tableStartY + rowHeight;

      // Data rows
      doc.setTextColor(0);
      doc.setFont(undefined, "normal");
      doc.setFontSize(8);

      grn.items.forEach((item, idx) => {
        // Check if need new page
        if (yPos + rowHeight > pageHeight - 15) {
          doc.addPage();
          yPos = 15;
        }

        const rowData = [
          String(item.productId || `ITEM${String(idx + 1).padStart(3, '0')}`),
          String(item.productName || ''),
          String(item.orderedQty),
          String(item.receivedQty),
          String(item.acceptedQty),
          String(item.damagedQty),
          String(item.remarks || ''),
        ];

        currentX = tableStartX;
        rowData.forEach((cellData, colIdx) => {
          doc.setDrawColor(220);
          doc.setFillColor(255, 255, 255);
          doc.rect(currentX, yPos, colWidths[colIdx], rowHeight, "FD");

          const textWidth = doc.getStringUnitWidth(cellData) * doc.internal.getFontSize() / doc.internal.scaleFactor;
            const textX = currentX + (colWidths[colIdx] - textWidth) / 2;
            doc.text(cellData, textX, yPos + 4.5);
          
          // Numeric columns are centered, text columns are left-aligned
        //   const isNumericCol = colIdx >= 2 && colIdx <= 5;
        //   if (isNumericCol) {
        //     const textWidth = doc.getStringUnitWidth(cellData) * doc.internal.getFontSize() / doc.internal.scaleFactor;
        //     const textX = currentX + (colWidths[colIdx] - textWidth) / 2;
        //     doc.text(cellData, textX, yPos + 4.5);
        //   } else {
        //     doc.text(cellData, currentX + 2, yPos + 4.5);
        //   }
          currentX += colWidths[colIdx];
        });

        yPos += rowHeight;
      });

      // Download the PDF
      const fileName = `GRN_${grn.grnId}_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      toast.success(`PDF downloaded: ${fileName}`);
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("Failed to generate PDF");
    }
  };

  return (
    <div className="h-screen bg-gray-50">
      {!selectedGrn ? (
        /* ===== GRN LIST PAGE ===== */
        <div className="flex flex-col h-full">
          {loading && <LoadingOverlay text="Loading GRN records..." />}
          <div className="p-6 border-b bg-white">
            <h1 className="text-2xl font-semibold text-gray-800 mb-6">Goods Receipt Notes</h1>
            <Card className="rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <input
                  type="text"
                  placeholder="Search GRN or Order #"
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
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
                  value={supplierFilter}
                  onChange={(e) => setSupplierFilter(e.target.value)}
                >
                  {supplierOptions.map((supplier) => (
                    <option key={supplier} value={supplier}>
                      Supplier: {supplier}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  max={endDate || undefined}
                  placeholder="Start Date"
                />
                <input
                  type="date"
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate || undefined}
                  placeholder="End Date"
                />
              </div>
            </Card>
          </div>

          <div className="flex-1 overflow-y-auto">
            <Card className="m-6 rounded-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-gray-600">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr className="border-b">
                      <th className="text-left py-3 px-6">GRN ID</th>
                      <th className="text-left py-3 px-6">Order ID</th>
                      <th className="text-left py-3 px-6">Supplier</th>
                      <th className="text-left py-3 px-6">Order Status</th>
                      <th className="text-left py-3 px-6">Delivery Date</th>
                      <th className="text-center py-3 px-6">Download</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredGrns.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-sm text-gray-500">
                          No completed orders available for GRN.
                        </td>
                      </tr>
                    ) : (
                      filteredGrns.map((grn) => (
                        <tr
                          key={grn.grnId}
                          className="border-b hover:bg-blue-50 transition-colors"
                        >
                          <td className="py-3 px-6 cursor-pointer" onClick={() => setSelectedGrnId(grn.grnId)}>
                            <button
                              type="button"
                              className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                            >
                              {grn.grnId}
                            </button>
                          </td>
                          <td className="py-3 px-6 cursor-pointer" onClick={() => setSelectedGrnId(grn.grnId)}>#{grn.orderId}</td>
                          <td className="py-3 px-6 cursor-pointer" onClick={() => setSelectedGrnId(grn.grnId)}>{grn.supplierName}</td>
                          <td className="py-3 px-6 cursor-pointer" onClick={() => setSelectedGrnId(grn.grnId)}>
                            <StatusBadge status={grn.status} />
                          </td>
                          <td className="py-3 px-6 cursor-pointer" onClick={() => setSelectedGrnId(grn.grnId)}>{new Date(grn.deliveryDate).toLocaleDateString()}</td>
                          <td className="py-3 px-6 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                generatePdf(grn);
                              }}
                              className="inline-flex items-center justify-center p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                              title="Download GRN as PDF"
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
            </Card>
          </div>
        </div>
      ) : (
        /* ===== GRN DETAIL PAGE ===== */
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-800">GRN Details</h2>
              <p className="mt-1 text-sm text-gray-500">{selectedGrn.grnId}</p>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Header Info Bar - PO, Expected Delivery, Supplier, Warehouse */}
            <div className="flex items-center justify-between text-sm bg-white p-4 border border-gray-200 rounded-lg overflow-x-auto whitespace-nowrap">
              <div className="flex items-center gap-8">
                <div>
                  <span className="text-gray-500 text-xs uppercase">PO Number:</span>
                  <span className="ml-2 font-semibold text-gray-900">{selectedGrn.grnId}</span>
                </div>
                <div className="border-l border-gray-300 pl-8">
                  <span className="text-gray-500 text-xs uppercase">Expected Delivery:</span>
                  <span className="ml-2 font-semibold text-gray-900">
                    {new Date(selectedGrn.deliveryDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <div className="border-l border-gray-300 pl-8">
                  <span className="text-gray-500 text-xs uppercase">Supplier:</span>
                  <span className="ml-2 font-semibold text-gray-900">{selectedGrn.supplierName}</span>
                </div>
                <div className="border-l border-gray-300 pl-8">
                  <span className="text-gray-500 text-xs uppercase">Warehouse:</span>
                  <span className="ml-2 font-semibold text-gray-900">{selectedGrn.warehouse}</span>
                </div>
              </div>
            </div>

            {/* Delivery Status and Delivery Note */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Delivery Status */}
              <div className="rounded-lg border border-gray-200 bg-white p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <Truck size={32} className="text-green-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-600">Delivery Status</h3>
                    <p className="mt-2 text-lg font-bold text-gray-900">Received</p>
                    <p className="mt-1 text-sm text-gray-600">
                      {new Date(selectedGrn.deliveryDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}, 10:15 AM
                    </p>
                  </div>
                </div>
              </div>

              {/* Delivery Note */}
              <div className="rounded-lg border border-gray-200 bg-white p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <ClipboardList size={32} className="text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-600">Delivery Note</h3>
                    <p className="mt-2 text-base font-semibold text-blue-700">Packing Slip #{selectedGrn.packingSlipNumber}</p>
                    <p className="mt-1 text-sm text-gray-600">Total Items: {selectedGrn.items.length}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Received Items Table */}
            <div className="rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gray-100 px-6 py-3 border-b">
                <h3 className="font-semibold text-gray-900">Received Items</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm bg-white">
                  <thead className="bg-gray-100 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700">Item</th>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700">Description</th>
                      <th className="px-6 py-3 text-center font-semibold text-gray-700">Ordered Qty</th>
                      <th className="px-6 py-3 text-center font-semibold text-gray-700">Received Qty</th>
                      <th className="px-6 py-3 text-center font-semibold text-gray-700">Accepted Qty</th>
                      <th className="px-6 py-3 text-center font-semibold text-gray-700">Damaged Qty</th>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedGrn.items.map((item, idx) => {
                      const key = `${selectedGrnId}-${idx}`;
                      const edited = editedItems[key] || {};
                      const receivedQty = edited.receivedQty !== undefined ? edited.receivedQty : item.receivedQty;
                      const acceptedQty = edited.acceptedQty !== undefined ? edited.acceptedQty : item.acceptedQty;
                      const damagedQty = edited.damagedQty !== undefined ? edited.damagedQty : item.damagedQty;
                      const remarks = edited.remarks !== undefined ? edited.remarks : item.remarks;

                      return (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="px-6 py-4 font-semibold text-gray-900">{item.productId || `ITEM${String(idx + 1).padStart(3, "0")}`}</td>
                          <td className="px-6 py-4 text-gray-800">{item.productName}</td>
                          <td className="px-6 py-4 text-center font-medium text-gray-900">{item.orderedQty}</td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="text"
                              min="0"
                              value={receivedQty}
                              onChange={(e) => handleItemChange(idx, "receivedQty", e.target.value)}
                              className="w-20 border border-gray-300 rounded px-2.5 py-1.5 text-center text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="text"
                              min="0"
                              value={acceptedQty}
                              onChange={(e) => handleItemChange(idx, "acceptedQty", e.target.value)}
                              className="w-20 border border-gray-300 rounded px-2.5 py-1.5 text-center text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="text"
                              min="0"
                              value={damagedQty}
                              onChange={(e) => handleItemChange(idx, "damagedQty", e.target.value)}
                              className="w-20 border border-gray-300 rounded px-2.5 py-1.5 text-center text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <input
                              type="text"
                              value={remarks}
                              onChange={(e) => handleItemChange(idx, "remarks", e.target.value)}
                              placeholder="e.g., 2 pieces scratched"
                              className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Action Buttons - below table */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setSelectedGrnId(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Receipt"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
