// Fake Store API wrapper for Auri app
// https://fakestoreapi.com/

const FAKESTORE_ENDPOINT = "https://fakestoreapi.com/products";

/**
 * Fetch products from Fake Store API and transform into Auri product format
 * @param {string} query - Search term to filter by title/description
 * @param {number} limit - Number of items to fetch
 * @returns {Promise<Array>} - Array of transformed products
 */
export async function fetchFakeStoreItems(query = "", limit = 10) {
  try {
    // If limit is falsy (0, null, undefined) fetch all products
    const url = limit ? `${FAKESTORE_ENDPOINT}?limit=${limit}` : FAKESTORE_ENDPOINT;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`FakeStore API error: ${res.status}`);
    }

    const data = await res.json();

    // Filter by query if provided
    const filtered = (query && query.trim())
      ? data.filter((p) => {
          const q = query.toLowerCase();
          return (
            (p.title && p.title.toLowerCase().includes(q)) ||
            (p.description && p.description.toLowerCase().includes(q)) ||
            (p.category && p.category.toLowerCase().includes(q))
          );
        })
      : data;

    // Transform to Auri product shape
    return filtered.map((item) => ({
      id: `fakestore_${item.id}`,
      name: item.title || "Untitled Item",
      description: item.description || item.title || "FakeStore Product",
      price: parseFloat(item.price) || 0,
      originalPrice: parseFloat(item.price) || 0,
      discount_percent: 0,
      rating: item.rating?.rate || 0,
      images: item.image ? [item.image] : [],
      category: item.category || "General",
      brand: "FakeStore",
      tags: ["fakestore", item.category || "general"],
      seller: { name: "FakeStore", feedback: 100, score: 100 },
      condition: "New",
      shipping: { cost: 0 },
      buyingOptions: ["FIXED_PRICE"],
      url: `https://fakestoreapi.com/products/${item.id}`,
      source: "fakestore",
    }));
  } catch (err) {
    console.error("Failed to fetch FakeStore items:", err);
    return [];
  }
}
