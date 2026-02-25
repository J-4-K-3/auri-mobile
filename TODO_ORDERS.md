# TODO - Orders Feature Implementation

## Implementation Summary:

### 1. Appwrite.js
- Added COLLECTION_ORDERS_ID as an alias for COLLECTION_SHOP_ORDERS_ID

### 2. CartOrderScreen.js (NEW FILE)
- Fetches order by orderId from Appwrite
- Displays all order fields (product info, pricing, shipping, payment, status)
- Shows payment method icons (GCash, PayPal, Cards, Cash on Delivery) from SettingsScreen.js
- Has action buttons (track order, contact seller, view receipt)
- Navigation header with back button

### 3. ProfileStack.js
- Imported CartOrderScreen
- Added stack screen: `CartOrder` → CartOrderScreen with headerShown: false

### 4. AccountScreen.js CartRoute
- Imports COLLECTION_ORDERS_ID and Query from Appwrite
- Has useState for orders list, loading, error
- useEffect to fetch orders for current user (Query.equal("userId", userId))
- Displays order cards with minimal info (product image, name, price, status, date)
- Cards are clickable → navigate to CartOrderScreen with orderId param

## Order Data Structure (from Appwrite)
```json
{
  "$id": "document_id",
  "orderId": "order_unique_id",
  "userId": "user_id",
  "products": ["product_id_1", "product_id_2"],
  "totalPrice": 94.5,
  "shippingFee": 0,
  "shippingAddress": ["address_line_1", "city", "country"],
  "paymentMethod": "gcash",
  "order_number": "ORD-001",
  "seller_id": "seller_id",
  "items": ["item_id_1", "item_id_2"],
  "subtotal": 94.5,
  "tax": 0,
  "total_amount": 94.5,
  "currency": "R",
  "payment_method": "gcash",
  "payment_status": "pending",
  "status": "pending",
  "tracking_number": "",
  "receipt_id": "",
  "productId": "product_id",
  "productName": "Pink Dress",
  "productImage": ["https://..."],
  "orderStage": "cart"
}
```