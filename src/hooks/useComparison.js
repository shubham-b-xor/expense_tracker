import { useContext } from "react";
import { ComparisonContext } from "../context/ComparisonContext";

export default function useComparison() {
  const context = useContext(ComparisonContext);

  if (!context) {
    throw new Error(
      "useComparison must be used within ComparisonProvider"
    );
  }

  const {
    comparisonItems,
    setComparisonItems,
    selectVendor,
    clearComparison,
  } = context;

  const isVendorSelected = (productId) => {
    const item = comparisonItems.find(
      (item) => item.productId === productId
    );
    return item?.selectedVendorId || null;
  };

  const allVendorsSelected = () =>
    comparisonItems.length > 0 &&
    comparisonItems.every(
      (item) => item.selectedVendorId
    );

  return {
    comparisonItems,
    setComparisonItems,
    selectVendor,
    clearComparison,
    isVendorSelected,
    allVendorsSelected,
  };
}