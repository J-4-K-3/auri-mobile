import { showNotification } from '../context/GlobalNotificationContext';
import {
  notifyPurchase,
  notifyProductListed,
  notifySaleAlert,
  notifyDelivery,
  notifyWishlist,
  notifyOrderConfirmed,
  notifyOrderShipped,
  notifyOrderProcessing,
  notifyOrderCancelled,
  notifyOrderReturned,
} from '../lib/notificationsApi';

/**
 * SHOP NOTIFICATION HELPERS - Quick Reference
 * 
 * Import and use these throughout the shop features to notify users of important events.
 * All functions are non-blocking and can be called after main action completes.
 */

// ============================================================================
// PURCHASE NOTIFICATIONS
// ============================================================================

/**
 * Call when a digital product is purchased
 * Seller notification: Someone bought their product
 */
export const onPurchaseComplete = async (buyerId, sellerId, productName) => {
  try {
    // Notify seller
    await notifyPurchase(buyerId, sellerId, productName);
    
    // Show buyer success (use useGlobalNotification hook in component)
    // showNotification(`${productName} purchased!`, { type: 'success' });
  } catch (error) {
    console.error('Failed to create purchase notification:', error);
  }
};

// ============================================================================
// PRODUCT LISTING NOTIFICATIONS
// ============================================================================

/**
 * Call when seller lists a new product
 * Seller notification: Your product is now live
 */
export const onProductListed = async (sellerId, productName) => {
  try {
    await notifyProductListed(sellerId, productName);
  } catch (error) {
    console.error('Failed to create product listing notification:', error);
  }
};

// ============================================================================
// SALE NOTIFICATIONS
// ============================================================================

/**
 * Call when seller runs a flash sale or discount
 * Seller notification + interested buyers if wishlist feature exists
 */
export const onSaleStarted = async (sellerId, productName, discountPercent) => {
  try {
    await notifySaleAlert(sellerId, productName, discountPercent);
  } catch (error) {
    console.error('Failed to create sale notification:', error);
  }
};

// ============================================================================
// DELIVERY NOTIFICATIONS
// ============================================================================

/**
 * Call when digital product delivery is confirmed
 * Buyer notification: Order delivered
 */
export const onOrderDelivered = async (buyerId, orderId) => {
  try {
    await notifyDelivery(buyerId, orderId);
  } catch (error) {
    console.error('Failed to create delivery notification:', error);
  }
};

// ============================================================================
// WISHLIST NOTIFICATIONS
// ============================================================================

/**
 * Call when someone adds seller's product to wishlist
 * Seller notification: Product added to wishlist
 */
export const onAddedToWishlist = async (productOwnerId, buyerId, productName) => {
  try {
    await notifyWishlist(productOwnerId, buyerId, productName);
  } catch (error) {
    console.error('Failed to create wishlist notification:', error);
  }
};

// ============================================================================
// ORDER TRACKING NOTIFICATIONS
// ============================================================================

/**
 * Call when order payment is confirmed/paid
 * Buyer notification: Order is confirmed and being processed
 */
export const onOrderPaymentConfirmed = async (buyerId, orderNumber, productName) => {
  try {
    await notifyOrderConfirmed(buyerId, orderNumber, productName);
  } catch (error) {
    console.error('Failed to create order confirmed notification:', error);
  }
};

/**
 * Call when order is shipped/moving (status changed to "shipped")
 * Buyer notification: Order is on its way
 */
export const onOrderShipped = async (buyerId, orderNumber, productName, trackingNumber) => {
  try {
    await notifyOrderShipped(buyerId, orderNumber, productName, trackingNumber);
  } catch (error) {
    console.error('Failed to create order shipped notification:', error);
  }
};

/**
 * Call when order is being processed (status changed to "processing")
 * Buyer notification: Order is being prepared
 */
export const onOrderProcessing = async (buyerId, orderNumber, productName) => {
  try {
    await notifyOrderProcessing(buyerId, orderNumber, productName);
  } catch (error) {
    console.error('Failed to create order processing notification:', error);
  }
};

/**
 * Call when order is cancelled
 * Buyer notification: Order has been cancelled
 */
export const onOrderCancelled = async (buyerId, orderNumber, productName) => {
  try {
    await notifyOrderCancelled(buyerId, orderNumber, productName);
  } catch (error) {
    console.error('Failed to create order cancelled notification:', error);
  }
};

/**
 * Call when order is returned
 * Buyer notification: Order has been returned
 */
export const onOrderReturned = async (buyerId, orderNumber, productName) => {
  try {
    await notifyOrderReturned(buyerId, orderNumber, productName);
  } catch (error) {
    console.error('Failed to create order returned notification:', error);
  }
};

/**
 * Helper function to check order status changes and send appropriate notifications
 * Call this function whenever an order's status is updated
 * 
 * @param {string} buyerId - The buyer's user ID
 * @param {object} oldOrder - The order object before update (or null for new orders)
 * @param {object} newOrder - The order object after update
 */
export const checkOrderStatusAndNotify = async (buyerId, oldOrder, newOrder) => {
  if (!newOrder || !buyerId) return;
  
  const orderNumber = newOrder.order_number || newOrder.$id?.substring(0, 8).toUpperCase();
  const productName = newOrder.productName || 'your order';
  
  // Check for payment_status changes
  if (oldOrder) {
    // Payment status changed to "paid"
    if (oldOrder.payment_status !== 'paid' && newOrder.payment_status === 'paid') {
      await notifyOrderConfirmed(buyerId, orderNumber, productName);
    }
  } else {
    // New order created - notify that order is processing
    if (newOrder.payment_status === 'pending') {
      await notifyOrderProcessing(buyerId, orderNumber, productName);
    }
  }
  
  // Check for status changes
  if (oldOrder) {
    // Status changed to "shipped"
    if (oldOrder.status !== 'shipped' && newOrder.status === 'shipped') {
      await notifyOrderShipped(buyerId, orderNumber, productName, newOrder.tracking_number);
    }
    
    // Status changed to "delivered"
    if (oldOrder.status !== 'delivered' && newOrder.status === 'delivered') {
      await notifyDelivery(buyerId, orderNumber);
    }
    
    // Status changed to "cancelled"
    if (oldOrder.status !== 'cancelled' && newOrder.status === 'cancelled') {
      await notifyOrderCancelled(buyerId, orderNumber, productName);
    }
    
    // Status changed to "returned"
    if (oldOrder.status !== 'returned' && newOrder.status === 'returned') {
      await notifyOrderReturned(buyerId, orderNumber, productName);
    }
  }
};

// ============================================================================
// INTEGRATION EXAMPLES
// ============================================================================

/**
 * EXAMPLE: Digital Product Purchase Flow
 * 
 * Location: src/screens/product/DigitalView.js (handlePurchase function)
 * 
 * const handlePurchase = async () => {
 *   setPurchasing(true);
 *   try {
 *     // Create order in database
 *     const orderData = { ... };
 *     await databases.createDocument(..., orderData);
 *     
 *     // Notify seller and show buyer success
 *     await onPurchaseComplete(currentUserId, product.sellerId, product.name);
 *     
 *     showNotification(`${product.name} purchased!`, {
 *       type: 'success'
 *     });
 *     
 *     navigation.goBack();
 *   } catch (error) {
 *     showNotification('Purchase failed', { type: 'error' });
 *   }
 * };
 */

/**
 * EXAMPLE: Add to Wishlist
 * 
 * Location: src/popup/ShopPopups.js (DigitalCategoryPopup.js - renderItem)
 * 
 * const handleWishlist = async (item) => {
 *   try {
 *     // Add to wishlist logic...
 *     await addToWishlist(item.id);
 *     
 *     // Notify seller
 *     await onAddedToWishlist(item.sellerId, currentUserId, item.name);
 *     
 *     showNotification(`${item.name} added to wishlist`, {
 *       type: 'success',
 *       duration: 3000
 *     });
 *   } catch (error) {
 *     showNotification('Failed to add to wishlist', { type: 'error' });
 *   }
 * };
 */

/**
 * EXAMPLE: Product Listing
 * 
 * Location: src/screens/create/CreateProductScreen.js (or similar)
 * 
 * const handlePublishProduct = async () => {
 *   try {
 *     // Create product in database...
 *     const productId = await createProduct(productData);
 *     
 *     // Notify owner
 *     await onProductListed(currentUserId, productData.name);
 *     
 *     showNotification('Product published!', {
 *       type: 'success'
 *     });
 *   } catch (error) {
 *     showNotification('Failed to publish product', { type: 'error' });
 *   }
 * };
 */

/**
 * EXAMPLE: Instant Delivery Notification
 * 
 * Location: src/lib/ordersApi.js or fulfillment service
 * 
 * export const fulfillDigitalOrder = async (orderId, buyerId) => {
 *   try {
 *     // Process delivery...
 *     await markOrderAsDelivered(orderId);
 *     
 *     // Notify buyer
 *     await onOrderDelivered(buyerId, orderId);
 *   } catch (error) {
 *     console.error('Fulfillment failed:', error);
 *   }
 * };
 */

// ============================================================================
// COMMON PATTERNS
// ============================================================================

/**
 * Pattern 1: Notify after async action
 * 
 * const handleAction = async () => {
 *   try {
 *     await doSomething();
 *     await onNotificationEvent(userId, param);
 *     showNotification('Success!', { type: 'success' });
 *   } catch (error) {
 *     showNotification('Error!', { type: 'error' });
 *   }
 * };
 */

/**
 * Pattern 2: Fire and forget (notification in background)
 * 
 * const handleAction = async () => {
 *   try {
 *     await doSomething();
 *     // Don't await notification - let it happen in background
 *     onNotificationEvent(userId, param).catch(console.error);
 *     showNotification('Success!', { type: 'success' });
 *   } catch (error) {
 *     showNotification('Error!', { type: 'error' });
 *   }
 * };
 */

/**
 * Pattern 3: Show loading, then notify
 * 
 * const handleAction = async () => {
 *   setLoading(true);
 *   try {
 *     await doSomething();
 *     await onNotificationEvent(userId, param);
 *     showNotification('Success!', { type: 'success' });
 *   } catch (error) {
 *     showNotification('Error!', { type: 'error' });
 *   } finally {
 *     setLoading(false);
 *   }
 * };
 */

// ============================================================================
// ORDER TRACKING INTEGRATION EXAMPLES
// ============================================================================

/**
 * EXAMPLE: Order Status Update
 * 
 * Call this when updating an order's status in your database
 * 
 * import { checkOrderStatusAndNotify } from '../lib/shopNotificationHelpers';
 * 
 * const updateOrderStatus = async (orderId, newStatus) => {
 *   try {
 *     // Get the current order first
 *     const oldOrder = await getOrderById(orderId);
 *     
 *     // Update the order in database
 *     const updatedOrder = await updateOrder(orderId, { status: newStatus });
 *     
 *     // Check status and send notification
 *     await checkOrderStatusAndNotify(updatedOrder.userId, oldOrder, updatedOrder);
 *     
 *     return updatedOrder;
 *   } catch (error) {
 *     console.error('Failed to update order:', error);
 *   }
 * };
 */

/**
 * EXAMPLE: Manual Order Confirmation (Seller confirms payment)
 * 
 * import { onOrderPaymentConfirmed } from '../lib/shopNotificationHelpers';
 * 
 * const confirmPayment = async (orderId) => {
 *   try {
 *     const order = await getOrderById(orderId);
 *     
 *     // Update payment status to paid
 *     await updateOrder(orderId, { 
 *       payment_status: 'paid',
 *       status: 'processing'
 *     });
 *     
 *     // Notify buyer
 *     await onOrderPaymentConfirmed(
 *       order.userId,
 *       order.order_number,
 *       order.productName
 *     );
 *   } catch (error) {
 *     console.error('Failed to confirm payment:', error);
 *   }
 * };
 */

/**
 * EXAMPLE: Ship Order
 * 
 * import { onOrderShipped } from '../lib/shopNotificationHelpers';
 * 
 * const shipOrder = async (orderId, trackingNumber) => {
 *   try {
 *     const order = await getOrderById(orderId);
 *     
 *     // Update status to shipped
 *     await updateOrder(orderId, { 
 *       status: 'shipped',
 *       tracking_number: trackingNumber
 *     });
 *     
 *     // Notify buyer
 *     await onOrderShipped(
 *       order.userId,
 *       order.order_number,
 *       order.productName,
 *       trackingNumber
 *     );
 *   } catch (error) {
 *     console.error('Failed to ship order:', error);
 *   }
 * };
 */

/**
 * EXAMPLE: Mark Order as Delivered
 * 
 * import { onOrderDelivered } from '../lib/shopNotificationHelpers';
 * 
 * const markDelivered = async (orderId) => {
 *   try {
 *     const order = await getOrderById(orderId);
 *     
 *     // Update status to delivered
 *     await updateOrder(orderId, { status: 'delivered' });
 *     
 *     // Notify buyer
 *     await onOrderDelivered(order.userId, order.order_number);
 *   } catch (error) {
 *     console.error('Failed to mark delivered:', error);
 *   }
 * };
 */
