import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_PRODUCTS_ID,
  COLLECTION_SELLERS_ID,
  Query,
} from "./Appwrite";

// Helper to ensure value is an array
const ensureArray = (value) => {
  if (!Array.isArray(value)) return [];
  return value;
};

// Helper to ensure images is a proper array
const ensureImages = (images) => {
  if (!images) return [];
  if (Array.isArray(images)) return images;
  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

// Normalize product document from Appwrite to match UI format
const normalizeProductDoc = (doc) => {
  if (!doc) return null;

  const images = ensureImages(doc.images);
  
  // Calculate original price if there's a discount
  const price = doc.price || 0;
  const discountPercent = doc.discount_percent || 0;
  const originalPrice = discountPercent > 0 
    ? price / (1 - discountPercent / 100) 
    : price * 1.2;

  return {
    id: doc.$id,
    $id: doc.$id,
    name: doc.name || "",
    slug: doc.slug || "",
    description: doc.description || "",
    price: price,
    originalPrice: originalPrice,
    currency: doc.currency || "ZAR",
    images: images,
    category: doc.category || "Uncategorized",
    location: doc.location || "Local",
    seller_id: doc.seller_id || "",
    rating: doc.rating || 0,
    reviewsCount: doc.reviews_count || 0,
    in_stock: doc.in_stock !== undefined ? doc.in_stock : true,
    stock_quantity: doc.stock_quantity || 0,
    free_shipping: doc.free_shipping || false,
    discount: discountPercent,
    discount_percent: discountPercent,
    tags: ensureArray(doc.tags),
    brand: doc.brand || "",
    weight: doc.weight || "",
    dimensions: doc.dimensions || "",
    warranty: doc.warranty || "",
    color: doc.color || "",
    material: doc.material || "",
    size: ensureArray(doc.size),
    sku: doc.sku || "",
    created_at: doc.created_at || doc.$createdAt,
    updated_at: doc.updated_at || doc.$updatedAt,
    // Digital product fields
    type: doc.type || "",
    delivery: doc.delivery || "instant", // 'instant', 'hours', or 'days'
    // Digital product code and details
    product_code: doc.product_code || "",
    product_details: doc.product_details || "",
  };
};

// Normalize seller document from Appwrite
const normalizeSellerDoc = (doc) => {
  if (!doc) return null;

  return {
    id: doc.$id,
    $id: doc.$id,
    name: doc.name || "",
    userId: doc.userId || "",
    description: doc.description || "",
    logoUrl: doc.logoUrl || "",
    location: doc.location || "",
    rating: doc.rating || 0,
    reviews_count: doc.reviews_count || 0,
    verified: doc.verified || false,
    phone: doc.phone || "",
    website: doc.website || "",
    address: doc.address || "",
    payout_info: doc.payout_info || "",
    payment_method: doc.payment_method || "", // Payment method (PayPal link, payment URL, etc.)
    bank_name: doc.bank_name || "",
    account_number: doc.account_number || "",
    account_holder_name: doc.account_holder_name || "",
    routing_number: doc.routing_number || "",
    bank_branch: doc.bank_branch || "",
    created_at: doc.created_at || doc.$createdAt,
    sellerType: doc.sellerType || "",
    storeName: doc.storeName || "",
    deliverGoods: doc.deliverGoods || "",
    whatMakeSell: doc.whatMakeSell || "",
    productPricing: doc.productPricing || "",
    productionCost: doc.productionCost || 0,
    businessScenario: doc.businessScenario || "",
    ownLaptop: doc.ownLaptop || "",
    itemsProduced: doc.itemsProduced || 0,
    storeVision: doc.storeVision || "",
    newsletter: doc.newsletter || "",
    onboardingComplete: doc.onboardingComplete || false,
    onboardingCompleteAt: doc.onboardingCompleteAt || doc.$createdAt,
  };
};

// Fetch all products from Appwrite
export const fetchProducts = async (options = {}) => {
  try {
    const { limit = 100, category = null, productType = null } = options;
    
    const queries = [Query.limit(limit)];
    
    if (category && category !== "All") {
      queries.push(Query.equal("category", category));
    }

    // Filter by product type: 'mini' for digital, 'shop' for physical
    if (productType) {
      queries.push(Query.equal("type", productType));
    }

    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_PRODUCTS_ID,
      queries
    );

    return response.documents.map(normalizeProductDoc);
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

// Fetch digital (mini) products from Appwrite
export const fetchDigitalProducts = async (options = {}) => {
  try {
    const { limit = 100, category = null } = options;
    
    const queries = [
      Query.equal("type", "mini"),
      Query.equal("mini_status", "approved"),
      Query.limit(limit)
    ];
    
    if (category && category !== "All") {
      queries.push(Query.equal("category", category));
    }

    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_PRODUCTS_ID,
      queries
    );

    return response.documents.map(normalizeProductDoc);
  } catch (error) {
    console.error("Error fetching digital products:", error);
    throw error;
  }
};

// Fetch products by category for digital items
export const fetchDigitalProductsByCategory = async (category, limit = 50) => {
  try {
    const queries = [
      Query.equal("type", "mini"),
      Query.equal("mini_status", "approved"),
      Query.equal("category", category),
      Query.limit(limit)
    ];

    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_PRODUCTS_ID,
      queries
    );

    return response.documents.map(normalizeProductDoc);
  } catch (error) {
    console.error("Error fetching digital products by category:", error);
    throw error;
  }
};

// Fetch a single product by ID
export const fetchProductById = async (productId) => {
  try {
    const doc = await databases.getDocument(
      APPWRITE_DATABASE_ID,
      COLLECTION_PRODUCTS_ID,
      productId
    );
    return normalizeProductDoc(doc);
  } catch (error) {
    console.error("Error fetching product by ID:", error);
    throw error;
  }
};

// Fetch products by seller ID
export const fetchProductsBySellerId = async (sellerId) => {
  try {
    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_PRODUCTS_ID,
      [Query.equal("seller_id", sellerId)]
    );
    return response.documents.map(normalizeProductDoc);
  } catch (error) {
    console.error("Error fetching products by seller:", error);
    throw error;
  }
};

// Fetch seller by ID
export const fetchSellerById = async (sellerId) => {
  try {
    if (!sellerId) {
      console.log("No sellerId provided");
      return null;
    }
    
    const doc = await databases.getDocument(
      APPWRITE_DATABASE_ID,
      COLLECTION_SELLERS_ID,
      sellerId
    );
    return normalizeSellerDoc(doc);
  } catch (error) {
    // Check if it's a "document not found" error
    if (error.code === 404 || error.message?.includes("not found")) {
      console.log("Seller document not found for ID:", sellerId);
      return null;
    }
    console.error("Error fetching seller by ID:", error);
    return null; // Return null instead of throwing to not block the purchase flow
  }
};

// Fetch seller by userId (useful fallback when seller_id might be missing)
export const fetchSellerByUserId = async (userId) => {
  try {
    if (!userId) {
      console.log("No userId provided");
      return null;
    }
    
    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_SELLERS_ID,
      [Query.equal("userId", userId), Query.limit(1)]
    );
    
    if (response.documents && response.documents.length > 0) {
      return normalizeSellerDoc(response.documents[0]);
    }
    
    console.log("No seller found for userId:", userId);
    return null;
  } catch (error) {
    console.error("Error fetching seller by userId:", error);
    return null;
  }
};

// Search products by name, description, or tags
export const searchProducts = async (searchTerm) => {
  try {
    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_PRODUCTS_ID,
      [Query.search("name", searchTerm), Query.limit(50)]
    );
    return response.documents.map(normalizeProductDoc);
  } catch (error) {
    console.error("Error searching products:", error);
    throw error;
  }
};

// Get all unique categories from products
export const fetchCategories = async () => {
  try {
    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_PRODUCTS_ID,
      [Query.limit(1000)]
    );
    
    const categories = new Set();
    response.documents.forEach((doc) => {
      if (doc.category) {
        categories.add(doc.category);
      }
    });
    
    return ["All", ...Array.from(categories)];
  } catch (error) {
    console.error("Error fetching categories:", error);
    throw error;
  }
};

export default {
  fetchProducts,
  fetchDigitalProducts,
  fetchDigitalProductsByCategory,
  fetchProductById,
  fetchProductsBySellerId,
  fetchSellerById,
  fetchSellerByUserId,
  searchProducts,
  fetchCategories,
};

