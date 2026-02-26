import { useMemo, useState } from "react";
import products from "../data/products";
import vendors from "../data/vendors";

import ProductCard from "../components/ProductCard";
import Input from "../components/ui/Input";
import Card from "../components/ui/Card";
import useCart from "../hooks/useCart";
import useAuth from "../hooks/useAuth";

export default function Products() {
  const { isProductManager } = useAuth();
  const {
    addToCart,
    removeFromCart,
    updateQuantity,
    isInCart,
    getQuantity,
  } = useCart();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("price_low");

  if (!isProductManager) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Products page is available only for Product Manager.
        </p>
      </Card>
    );
  }

  // Extract unique categories
  const categories = useMemo(() => {
    const unique = [...new Set(products.map((p) => p.category))];
    return ["All", ...unique];
  }, []);

  const handleSetQuantity = (productId, value) => {
  if (value < 1) return;

  if (!isInCart(productId)) {
    addToCart({
      productId,
      quantity: value,
    });
  } else {
    updateQuantity(productId, value);
  }
};

  // Attach lowest vendor price to product
  const enrichedProducts = useMemo(() => {
    return products.map((product) => {
      const relatedVendors = vendors.filter(
        (v) => v.productId === product.id
      );

      const lowestPrice = Math.min(
        ...relatedVendors.map((v) => v.unitPrice)
      );

      return {
        ...product,
        lowestPrice,
      };
    });
  }, []);

  // Filtering + Sorting
  const filteredProducts = useMemo(() => {
    let result = enrichedProducts;

    // Search
    if (search) {
      result = result.filter((product) =>
        product.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Category filter
    if (category !== "All") {
      result = result.filter(
        (product) => product.category === category
      );
    }

    // Sorting
    if (sort === "price_low") {
      result = result.sort(
        (a, b) => a.lowestPrice - b.lowestPrice
      );
    }

    if (sort === "price_high") {
      result = result.sort(
        (a, b) => b.lowestPrice - a.lowestPrice
      );
    }

    return [...result];
  }, [search, category, sort, enrichedProducts]);

  const handleAddRemove = (product) => {
    if (isInCart(product.id)) {
      removeFromCart(product.id);
    } else {
      addToCart({
        productId: product.id,
        quantity: 1,
      });
    }
  };

  const handleIncrease = (productId) => {
    const current = getQuantity(productId);
    updateQuantity(productId, current + 1);
  };

  const handleDecrease = (productId) => {
    const current = getQuantity(productId);
    if (current > 1) {
      updateQuantity(productId, current - 1);
    }
  };

  return (
    <div>
      {/* Page Title */}
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Products
      </h1>

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
        <div className="flex-1">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border rounded-lg px-4 py-2 text-sm"
        >
          {categories.map((cat) => (
            <option key={cat}>{cat}</option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="border rounded-lg px-4 py-2 text-sm"
        >
          <option value="price_low">Price Low → High</option>
          <option value="price_high">Price High → Low</option>
        </select>
      </div>

      {/* Grid */}
      {filteredProducts.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-500">
            No products found.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              quantity={getQuantity(product.id) || 1}
              inCart={isInCart(product.id)}
              onIncrease={() => handleIncrease(product.id)}
              onDecrease={() => handleDecrease(product.id)}
              onQuantityChange={(value) =>
                handleSetQuantity(product.id, value)
              }
              onAddToCart={() => handleAddRemove(product)}
            />
          ))}
        </div>
      )}
    </div>
  );
}