import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import ProductCard from "../components/ProductCard";
import Input from "../components/ui/Input";
import Card from "../components/ui/Card";
import LoadingOverlay from "../components/ui/LoadingOverlay";
import useCart from "../hooks/useCart";
import useAuth from "../hooks/useAuth";
import { fetchProducts } from "../services/api";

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
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [localQuantities, setLocalQuantities] = useState({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await fetchProducts();
        if (active) setProducts(data || []);
      } catch {
        toast.error("Failed to load products");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = [...new Set(products.map((p) => p.category))];
    return ["All", ...unique];
  }, [products]);

  const handleSetQuantity = (productId, value) => {
    if (value < 1) return;

    if (isInCart(productId)) {
      updateQuantity(productId, value);
    } else {
      setLocalQuantities((prev) => ({
        ...prev,
        [productId]: value,
      }));
    }
  };

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search) {
      result = result.filter((product) =>
        product.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (category !== "All") {
      result = result.filter((product) => product.category === category);
    }

    if (sort === "price_low") {
      result.sort((a, b) => (a.lowestPrice ?? a.basePrice) - (b.lowestPrice ?? b.basePrice));
    }

    if (sort === "price_high") {
      result.sort((a, b) => (b.lowestPrice ?? b.basePrice) - (a.lowestPrice ?? a.basePrice));
    }

    return result;
  }, [search, category, sort, products]);

  const handleAddRemove = (product) => {
    if (isInCart(product.id)) {
      removeFromCart(product.id);
    } else {
      addToCart({
        productId: product.id,
        quantity: localQuantities[product.id] || 1,
      });
    }
  };

  const handleIncrease = (productId) => {
    if (isInCart(productId)) {
      const current = getQuantity(productId);
      updateQuantity(productId, current + 1);
    } else {
      const current = localQuantities[productId] || 1;
      setLocalQuantities((prev) => ({
        ...prev,
        [productId]: current + 1,
      }));
    }
  };

  const handleDecrease = (productId) => {
    if (isInCart(productId)) {
      const current = getQuantity(productId);
      if (current > 1) {
        updateQuantity(productId, current - 1);
      }
    } else {
      const current = localQuantities[productId] || 1;
      if (current > 1) {
        setLocalQuantities((prev) => ({
          ...prev,
          [productId]: current - 1,
        }));
      }
    }
  };

  if (!isProductManager) {
    return (
      <Card>
        <p className="text-sm text-gray-500">
          Products page is available only for Product Manager.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      {loading && <LoadingOverlay text="Loading products..." />}
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">Products</h1>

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
          <option value="price_low">Price Low to High</option>
          <option value="price_high">Price High to Low</option>
        </select>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {filteredProducts.length === 0 ? (
          <Card>
            <p className="text-sm text-gray-500">No products found.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pr-2">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={
                  isInCart(product.id)
                    ? getQuantity(product.id)
                    : localQuantities[product.id] || 1
                }
                inCart={isInCart(product.id)}
                onIncrease={() => handleIncrease(product.id)}
                onDecrease={() => handleDecrease(product.id)}
                onQuantityChange={(value) => handleSetQuantity(product.id, value)}
                onAddToCart={() => handleAddRemove(product)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
