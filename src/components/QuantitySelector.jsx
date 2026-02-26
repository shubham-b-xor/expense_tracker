export default function QuantitySelector({
  quantity,
  onIncrease,
  onDecrease,
  onChange,
}) {
  return (
    <div className="flex items-center border rounded-lg overflow-hidden">
      <button
        onClick={onDecrease}
        className="px-3 py-1 text-sm text-gray-600"
        type="button"
      >
        -
      </button>

      <input
        type="text"
        min="1"
        value={quantity}
        onChange={(e) => {
          const value = Number(e.target.value);
          if (!isNaN(value) && value >= 1) {
            onChange(value);
          }
        }}
        className="w-16 text-center text-sm font-medium outline-none"
      />

      <button
        onClick={onIncrease}
        className="px-3 py-1 text-sm text-gray-600"
        type="button"
      >
        +
      </button>
    </div>
  );
}