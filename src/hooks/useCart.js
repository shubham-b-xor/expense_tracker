import { useContext } from "react";
import { CartContext } from "../context/CartContext";

export default function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }

  const {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
  } = context;

  const isInCart = (productId) =>
    cartItems.some((item) => item.productId === productId);

  const getQuantity = (productId) => {
    const item = cartItems.find(
      (item) => item.productId === productId
    );
    return item ? item.quantity : 0;
  };

  const getCartCount = () =>
    cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isInCart,
    getQuantity,
    getCartCount,
  };
}