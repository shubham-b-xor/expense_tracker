import Card from "./ui/Card";
import Button from "./ui/Button";

export default function SummaryCard({
  items,
  total,
  onProceed,
  disabled,
}) {
  return (
    <Card className="sticky top-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        Order Summary
      </h3>

      <div className="space-y-2 mb-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex justify-between text-sm text-gray-600"
          >
            <span>{item.name}</span>
            <span>₹ {item.total}</span>
          </div>
        ))}
      </div>

      <div className="flex justify-between font-semibold text-gray-800 mb-4">
        <span>Total</span>
        <span>₹ {total}</span>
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