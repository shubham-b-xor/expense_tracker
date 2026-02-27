import Card from "./ui/Card";
import Button from "./ui/Button";

export default function SummaryCard({
  items,
  total,
  onProceed,
  disabled,
}) {
  return (
    <Card>
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        Order Summary
      </h3>

      <div className="max-h-72 overflow-y-auto pr-1 mb-4">
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="text-sm text-gray-600"
            >
              <div className="flex justify-between">
                <span className="font-medium">
                  {item.name}
                </span>
                <span>$ {item.total}</span>
              </div>

              <div className="text-xs text-gray-500">
                Vendor: {item.vendorName}
              </div>

              <div className="text-xs text-gray-500">
                Quantity: {item.quantity}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-between font-semibold text-gray-800 mb-4">
        <span>Total</span>
        <span>$ {total}</span>
      </div>

      <Button
        fullWidth
        onClick={onProceed}
        disabled={disabled}
      >
        Proceed to Order
      </Button>
    </Card>
  );
}
