import { createContext, useReducer } from "react";

export const OrderContext = createContext();

const initialState = {
  orders: [],
};

function reducer(state, action) {
  switch (action.type) {
    case "CREATE_ORDER":
      return {
        ...state,
        orders: [
          ...state.orders,
          {
            id: Date.now(),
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
            ? { ...order, status: action.payload.status }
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

  const updateStatus = (orderId, status) =>
    dispatch({
      type: "UPDATE_STATUS",
      payload: { orderId, status },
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