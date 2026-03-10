import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Loader2, Sparkles } from "lucide-react";

import useCart from "../hooks/useCart";
import useComparison from "../hooks/useComparison";
import useAuth from "../hooks/useAuth";

import Card from "../components/ui/Card";
import SummaryCard from "../components/SummaryCard";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import { createOrder, fetchProducts, fetchVendors } from "../services/api";
import { getVendorRecommendation } from "../services/openrouter";

export default function Comparison() {
  const navigate = useNavigate();

  const { isProductManager } = useAuth();
  const { cartItems, clearCart } = useCart();
  const {
    comparisonItems,
    setComparisonItems,
    selectVendor,
    clearComparison,
  } = useComparison();

  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiLoadingFor, setAiLoadingFor] = useState(null);
  const [aiRecommendations, setAiRecommendations] = useState({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [productsData, vendorsData] = await Promise.all([
          fetchProducts(),
          fetchVendors(),
        ]);
        if (!active) return;
        setProducts(productsData || []);
        setVendors(vendorsData || []);
      } catch {
        toast.error("Failed to load comparison data");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cartItems.length === 0) {
      setComparisonItems([]);
      return;
    }

    const updatedItems = cartItems.map((cartItem) => {
      const existing = comparisonItems.find(
        (item) => item.productId === cartItem.productId
      );

      return {
        productId: cartItem.productId,
        quantity: cartItem.quantity,
        selectedVendorId: existing?.selectedVendorId || null,
      };
    });

    setComparisonItems(updatedItems);
  }, [cartItems]);

  if (cartItems.length === 0) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Your cart is empty. Please add products first.
        </p>
      </Card>
    );
  }

  const handleVendorSelect = (productId, vendorId) => {
    const selectedItem = comparisonItems.find(
      (item) => item.productId === productId
    );

    const selectedVendor = vendors.find((v) => v.vendorId === vendorId);

    if (!selectedItem || !selectedVendor) return;

    if (selectedVendor.stock < selectedItem.quantity) {
      toast.error("Quantity Out Of Stock");
      return;
    }

    selectVendor(productId, vendorId);
  };

  const allVendorsSelected = () =>
    comparisonItems.every((item) => item.selectedVendorId);

  const promptAIRecommendation = async (product, productVendors, productId) => {
    setAiLoadingFor(productId);
    try {
      const response = await getVendorRecommendation({
        product,
        vendors: productVendors,
      });
      setAiRecommendations((prev) => ({
        ...prev,
        [productId]: response || "No recommendation available.",
      }));
    } catch (err) {
      toast.error(err?.message || "AI recommendation failed. Please try again.");
    } finally {
      setAiLoadingFor(null);
    }
  };

  const handleProceed = async () => {
    if (!allVendorsSelected()) return;

    const orderItems = comparisonItems.map((item) => {
      const vendor = vendors.find((v) => v.vendorId === item.selectedVendorId);

      return {
        productId: item.productId,
        vendorId: item.selectedVendorId,
        quantity: item.quantity,
        total: vendor.unitPrice * item.quantity,
        deliveryDays: vendor.deliveryDays,
      };
    });

    const maxDeliveryDays = Math.max(
      ...orderItems.map((item) => item.deliveryDays)
    );

    const expectedDeliveryDate = new Date();
    expectedDeliveryDate.setDate(
      expectedDeliveryDate.getDate() + maxDeliveryDays
    );

    try {
      await createOrder({
        items: orderItems.map(({ deliveryDays, ...rest }) => rest),
        destination: "Germany",
        expectedDeliveryDate: expectedDeliveryDate.toISOString(),
      });
      clearCart();
      clearComparison();
      toast.success("Order created successfully");
      navigate("/orders");
    } catch {
      toast.error("Failed to create order");
    }
  };

  const summaryItems = useMemo(
    () =>
      comparisonItems
        .filter((item) => item.selectedVendorId)
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          const vendor = vendors.find((v) => v.vendorId === item.selectedVendorId);

          return {
            id: item.productId,
            name: product?.name || `Product #${item.productId}`,
            vendorName: vendor?.vendorName || `Vendor #${item.selectedVendorId}`,
            quantity: item.quantity,
            total: (vendor?.unitPrice || 0) * item.quantity,
          };
        }),
    [comparisonItems, products, vendors]
  );

  const grandTotal = summaryItems.reduce((sum, item) => sum + item.total, 0);

  if (!isProductManager) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Comparison page is available only for Product Manager.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      {loading && <LoadingOverlay text="Loading comparison..." />}
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Vendor Comparison
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        <div className="lg:col-span-2 space-y-6 overflow-y-auto pr-2">
          {comparisonItems.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            const productVendors = vendors.filter((v) => v.productId === item.productId);

            return (
              <Card key={item.productId}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-gray-800">
                    {product?.name || `Product #${item.productId}`}
                  </h3>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => promptAIRecommendation(product, productVendors, item.productId)}
                    disabled={aiLoadingFor !== null && aiLoadingFor !== item.productId}
                    aria-label="AI Assist"
                    title="AI Assist"
                  >
                    {aiLoadingFor === item.productId ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-gray-600">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2">Select</th>
                        <th className="text-left py-2">Vendor</th>
                        <th className="text-left py-2">Unit Price</th>
                        <th className="text-left py-2">Quantity</th>
                        <th className="text-left py-2">Delivery</th>
                        <th className="text-left py-2">Rating</th>
                        <th className="text-left py-2">Warranty</th>
                        <th className="text-left py-2">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productVendors.map((vendor) => {
                        const isSelected = vendor.vendorId === item.selectedVendorId;

                        return (
                          <tr
                            key={vendor.vendorId}
                            className={`border-b ${isSelected ? "bg-blue-50" : ""}`}
                          >
                            <td className="py-2">
                              <input
                                type="radio"
                                checked={isSelected}
                                onChange={() =>
                                  handleVendorSelect(item.productId, vendor.vendorId)
                                }
                              />
                            </td>
                            <td>{vendor.vendorName}</td>
                            <td>$ {vendor.unitPrice}</td>
                            <td>{item.quantity}</td>
                            <td>{vendor.deliveryDays} days</td>
                            <td>{vendor.rating}</td>
                            <td>{vendor.warrantyMonths} mo</td>
                            <td>{vendor.stock}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {aiRecommendations[item.productId] ? (
                  <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700 whitespace-pre-line">
                    <p className="font-medium text-gray-800 mb-2">AI Recommendation</p>
                    <p>{aiRecommendations[item.productId]}</p>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>

        <div className="min-h-0">
          <SummaryCard
            items={summaryItems}
            total={grandTotal}
            onProceed={handleProceed}
            disabled={!allVendorsSelected()}
          />
        </div>
      </div>
    </div>
  );
}
