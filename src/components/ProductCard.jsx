import Card from "./ui/Card";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import QuantitySelector from "./QuantitySelector";

export default function ProductCard({
  product,
  quantity,
  onIncrease,
  onDecrease,
  onQuantityChange,
  onAddToCart,
  inCart,
}) {
  return (
    <Card>
      <div className="mb-4">
        <img
          src={product.image}
          alt={product.name}
          className="h-40 w-full object-contain rounded-lg mb-4"
        />

        <h3 className="text-lg font-semibold text-gray-800">
          {product.name}
        </h3>

        <p className="text-sm text-gray-500">
          {product.description}
        </p>

        {/* ✅ NEW: Lowest Price Display */}
        {product.lowestPrice && (
          <p className="text-sm text-gray-600 mt-2 mb-3">
            Starts from{" "}
            <span className="font-semibold text-gray-800">
              ${product.lowestPrice}
            </span>
          </p>
        )}
        <Badge variant="blue">{product.category}</Badge>

      </div>

      <div className="flex items-center justify-between mt-4">
        <QuantitySelector
          quantity={quantity}
          onIncrease={onIncrease}
          onDecrease={onDecrease}
          onChange={onQuantityChange}
        />

        <Button
          variant={inCart ? "danger" : "primary"}
          onClick={onAddToCart}
        >
          {inCart ? "Remove" : "Add"}
        </Button>
      </div>
    </Card>
  );
}