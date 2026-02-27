import { createContext, useReducer } from "react";
import seedOrders from "../data/orders";

export const OrderContext = createContext();

const initialState = {
  orders: seedOrders,
};

function reducer(state, action) {
  switch (action.type) {
    case "CREATE_ORDER":
      const maxExistingId = state.orders.reduce(
        (max, order) =>
          typeof order.id === "number" ? Math.max(max, order.id) : max,
        9100
      );

      return {
        ...state,
        orders: [
          ...state.orders,
          {
            id: maxExistingId + 1,
            status: "Pending",
            createdAt: new Date().toISOString(),
            expectedDeliveryDate: action.payload.expectedDeliveryDate,
            destination: action.payload.destination,
            items: action.payload.items,
          },
        ],
      };

    case "UPDATE_STATUS":
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === action.payload.orderId
            ? {
                ...order,
                status: action.payload.status,
                approverComment: action.payload.comment,
                decisionAt: new Date().toISOString(),
              }
            : order
        ),
      };

    default:
      return state;
  }
}

export function OrderProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const createOrder = (orderData) =>
    dispatch({
      type: "CREATE_ORDER",
      payload: orderData,
    });

  const updateStatus = (orderId, status, comment) =>
    dispatch({
      type: "UPDATE_STATUS",
      payload: { orderId, status, comment },
    });

  return (
    <OrderContext.Provider
      value={{
        orders: state.orders,
        createOrder,
        updateStatus,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}
