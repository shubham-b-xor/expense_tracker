import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchProducts } from "../services/api";
import useCart from "../hooks/useCart";
import Button from "./ui/Button";
import Card from "./ui/Card";

export default function CartDrawer({ isOpen, onClose }) {
  const navigate = useNavigate();
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    getQuantity,
  } = useCart();

  const [show, setShow] = useState(false);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchProducts();
        if (active) setProducts(data || []);
      } catch {
        // ignore drawer lookup failures, UI still works
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => setShow(true), 10);
    } else {
      setShow(false);
    }
  }, [isOpen]);

  const getProductDetails = (productId) =>
    products.find((p) => p.id === productId);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${
          show ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="px-6 py-5 border-b">
            <h2 className="text-xl font-semibold text-gray-800">
              Cart Summary
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Review selected products
            </p>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
            {cartItems.length === 0 ? (
              <Card>
                <p className="text-sm text-gray-500 text-center">
                  No products in cart.
                </p>
              </Card>
            ) : (
              cartItems.map((item) => {
                const product = getProductDetails(item.productId);
                const quantity = getQuantity(item.productId);
                if (!product) return null;

                return (
                    <Card key={item.productId}>
                    <div className="flex gap-4">
                        <img
                        src={product.image}
                        alt={product.name}
                        className="h-16 w-16 object-cover rounded-lg"
                        />

                        <div className="flex-1">
                        <h4 className="font-medium text-gray-800">
                            {product.name}
                        </h4>

                        {/* Quantity + Remove Row */}
                        <div className="flex items-center gap-4 mt-3">
                            <div className="flex items-center gap-3">
                            <button
                                className="w-8 h-8 flex items-center justify-center border rounded-lg hover:bg-gray-50 transition"
                                onClick={() =>
                                quantity > 1 &&
                                updateQuantity(
                                    item.productId,
                                    quantity - 1
                                )
                                }
                            >
                                -
                            </button>

                            <input
                                type="text"
                                min="1"
                                value={quantity}
                                onChange={(e) => {
                                const nextQuantity = Number(e.target.value);
                                if (
                                    Number.isInteger(nextQuantity) &&
                                    nextQuantity >= 1
                                ) {
                                    updateQuantity(item.productId, nextQuantity);
                                }
                                }}
                                className="w-14 h-8 text-sm font-medium text-center border rounded-lg outline-none focus:ring-2 focus:ring-blue-200"
                            />

                            <button
                                className="w-8 h-8 flex items-center justify-center border rounded-lg hover:bg-gray-50 transition"
                                onClick={() =>
                                updateQuantity(
                                    item.productId,
                                    quantity + 1
                                )
                                }
                            >
                                +
                            </button>
                            </div>

                            {/* Remove Button Aligned Beside */}
                            <Button
                                variant="danger"
                                className="h-8 px-3 text-xs"
                                onClick={() => removeFromCart(item.productId)}
                                >
                                Remove
                                </Button>
                        </div>
                        </div>
                    </div>
                    </Card>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-5 border-t bg-gray-50">
            <div className="flex gap-4">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={onClose}
              >
                Close
              </Button>

            <Button
            variant="primary"
            className="flex-1"
            onClick={() => {
                onClose();
                navigate("/comparison");
            }}
            disabled={cartItems.length === 0}
            >
            Compare Product
            </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
