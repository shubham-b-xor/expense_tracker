import { useContext } from "react";
import { OrderContext } from "../context/OrderContext";

export default function useOrders() {
  const context = useContext(OrderContext);

  if (!context) {
    throw new Error("useOrders must be used within OrderProvider");
  }

  const { orders, createOrder, updateStatus } = context;

  const getOrdersByStatus = (status) =>
    orders.filter((order) => order.status === status);

  const getOrdersByVendor = (vendorId) =>
    orders.filter((order) =>
      order.items.some(
        (item) => item.vendorId === vendorId
      )
    );

  return {
    orders,
    createOrder,
    updateStatus,
    getOrdersByStatus,
    getOrdersByVendor,
  };
}