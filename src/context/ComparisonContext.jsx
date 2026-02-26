import { createContext, useReducer } from "react";

export const ComparisonContext = createContext();

const initialState = {
  comparisonItems: [],
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_COMPARISON_ITEMS":
      return {
        ...state,
        comparisonItems: action.payload,
      };

    case "SELECT_VENDOR":
      return {
        ...state,
        comparisonItems: state.comparisonItems.map((item) =>
          item.productId === action.payload.productId
            ? { ...item, selectedVendorId: action.payload.vendorId }
            : item
        ),
      };

    case "CLEAR_COMPARISON":
      return initialState;

    default:
      return state;
  }
}

export function ComparisonProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const setComparisonItems = (items) =>
    dispatch({
      type: "SET_COMPARISON_ITEMS",
      payload: items,
    });

  const selectVendor = (productId, vendorId) =>
    dispatch({
      type: "SELECT_VENDOR",
      payload: { productId, vendorId },
    });

  const clearComparison = () =>
    dispatch({ type: "CLEAR_COMPARISON" });

  return (
    <ComparisonContext.Provider
      value={{
        comparisonItems: state.comparisonItems,
        setComparisonItems,
        selectVendor,
        clearComparison,
      }}
    >
      {children}
    </ComparisonContext.Provider>
  );
}