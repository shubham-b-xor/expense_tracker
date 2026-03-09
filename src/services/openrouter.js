import { OpenRouter } from "@openrouter/sdk";

const openRouter = new OpenRouter({
  apiKey: import.meta.env.VITE_OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": window.location.origin,
    "X-OpenRouter-Title": "FlowVerse Procurement",
  },
});

function getErrorMessage(error) {
  return (
    error?.response?.data?.error?.message ||
    error?.message ||
    "OpenRouter request failed"
  );
}

export async function getVendorRecommendation({ product, vendors }) {
  if (!import.meta.env.VITE_OPENROUTER_API_KEY) {
    throw new Error("Missing VITE_OPENROUTER_API_KEY");
  }

  const vendorData = vendors.map((vendor) => ({
    name: vendor.vendorName,
    price: vendor.unitPrice,
    deliveryDays: vendor.deliveryDays,
    rating: vendor.rating,
    warrantyMonths: vendor.warrantyMonths,
    stock: vendor.stock,
  }));

  const prompt = [`Analyze the following vendor comparison data for the product "${product?.name || "unknown"}".`,
  "Determine which vendor is the best choice, and explain why (e.g., lowest price, highest rating, fastest delivery).",
  "Provide a brief recommendation (1-2 sentences).",
  "Return only the recommendation and reasoning.",
  "",
  `Product: ${product?.name || "unknown"}`,
  "Vendors:",
  ...vendorData.map((v, i) =>
    `- ${i + 1}. ${v.name}: price $${v.price}, delivery ${v.deliveryDays}d, rating ${v.rating}, warranty ${v.warrantyMonths}m, stock ${v.stock}`
  ),
].join("\n");

  try {
    const completion = await openRouter.chat.send({
      httpReferer: window.location.origin,
      xTitle: "FlowVerse Procurement",
      chatGenerationParams: {
        model: "openrouter/free",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        stream: false,
      },
    });

    return completion.choices?.[0]?.message?.content?.trim();
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

export async function getChatbotAnswer({ message, history = [], products = [], vendors = [] }) {
  if (!import.meta.env.VITE_OPENROUTER_API_KEY) {
    throw new Error("Missing VITE_OPENROUTER_API_KEY");
  }

  const compactProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
  }));

  const compactVendors = vendors.map((vendor) => ({
    vendorId: vendor.vendorId,
    productId: vendor.productId,
    vendorName: vendor.vendorName,
    unitPrice: vendor.unitPrice,
    deliveryDays: vendor.deliveryDays,
    rating: vendor.rating,
    warrantyMonths: vendor.warrantyMonths,
    stock: vendor.stock,
  }));

  const context = [
    "You are a procurement assistant for FlowVerse.",
    "Answer ONLY using the provided products and vendors data.",
    "If the user asks for unavailable data, say it is not available in the dataset.",
    "Keep answers concise and practical.",
    "",
    `Products dataset: ${JSON.stringify(compactProducts)}`,
    `Vendors dataset: ${JSON.stringify(compactVendors)}`,
  ].join("\n");

  const messages = [
    { role: "system", content: context },
    ...history
      .filter((item) => item?.role && item?.content)
      .map((item) => ({ role: item.role, content: item.content })),
    { role: "user", content: message },
  ];

  try {
    const completion = await openRouter.chat.send({
      httpReferer: window.location.origin,
      xTitle: "FlowVerse Procurement",
      chatGenerationParams: {
        model: "openrouter/free",
        messages,
        stream: false,
      },
    });

    return completion.choices?.[0]?.message?.content?.trim();
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}
