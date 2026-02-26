export default function QuantitySelector({
  quantity,
  onIncrease,
  onDecrease,
}) {
  return (
    <div className="flex items-center border rounded-lg">
      <button
        onClick={onDecrease}
        className="px-3 py-1 text-sm text-gray-600"
      >
        -
      </button>

      <span className="px-4 text-sm font-medium">{quantity}</span>

      <button
        onClick={onIncrease}
        className="px-3 py-1 text-sm text-gray-600"
      >
        +
      </button>
    </div>
  );
}