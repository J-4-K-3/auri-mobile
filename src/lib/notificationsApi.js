import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_NOTIFICATIONS_ID,
  COLLECTION_USERS_ID,
  IDs,
  Permission,
  Role,
  Query,
} from "./Appwrite";

export const mapNotificationDocument = (doc) => {
  if (!doc) return null;

  return {
    id: doc.$id || doc.id,
    toUserId: doc.toUserId,
    type: doc.type,
    actorId: doc.actorId,
    postId: doc.postId ?? null,
    read: Boolean(doc.read),
    archived: Boolean(doc.archived),
    createdAt: doc.createdAt ?? doc.$createdAt ?? new Date().toISOString(),
    updatedAt: doc.updatedAt ?? doc.$updatedAt ?? null,
  };
};

const buildNotificationPermissions = (toUserId, actorId) => [
  Permission.read(Role.users()),
  Permission.update(Role.users()),
  Permission.delete(Role.user(actorId)),
];

export const createNotification = async ({
  toUserId,
  type,
  actorId,
  postId,
}) => {
  if (!toUserId || !type || !actorId || toUserId === actorId) {
    return null;
  }

  const payload = {
    toUserId,
    type,
    actorId,
    postId: postId ?? null,
    read: false,
    archived: false,
    createdAt: new Date().toISOString(),
  };

  const documentId = IDs.unique();

  const document = await databases.createDocument(
    APPWRITE_DATABASE_ID,
    COLLECTION_NOTIFICATIONS_ID,
    documentId,
    payload,
    buildNotificationPermissions(toUserId, actorId)
  );

  return mapNotificationDocument(document);
};

export const listNotificationsForUser = async (userId, { limit = 100 } = {}) => {
  if (!userId) return [];
  const queries = [Query.equal("toUserId", userId), Query.orderDesc("$createdAt"), Query.limit(limit)];
  const response = await databases.listDocuments(
    APPWRITE_DATABASE_ID,
    COLLECTION_NOTIFICATIONS_ID,
    queries
  );
  return (response.documents || [])
    .map((doc) => mapNotificationDocument({ ...doc, id: doc.$id }))
    .filter((notification) => !notification?.archived);
};

export const markNotificationReadRemote = async (notificationId) => {
  if (!notificationId) return null;
  const document = await databases.updateDocument(
    APPWRITE_DATABASE_ID,
    COLLECTION_NOTIFICATIONS_ID,
    notificationId,
    { read: true }
  );
  return mapNotificationDocument(document);
};

export const markNotificationsReadBulk = async (notificationIds = []) => {
  const mapped = await Promise.all(
    notificationIds.map((id) =>
      markNotificationReadRemote(id).catch(() => null)
    )
  );
  return mapped.filter(Boolean);
};

// Shop-related notification helpers
export const createShopNotification = async ({
  toUserId,
  type,
  actorId,
  postId,
  message,
  metadata = {},
}) => {
  return createNotification({
    toUserId,
    type,
    actorId,
    postId,
    message,
    metadata,
  });
};

// Create purchase notification
export const notifyPurchase = async (buyerId, sellerId, productName) => {
  return createShopNotification({
    toUserId: sellerId,
    type: "purchase",
    actorId: buyerId,
    message: `New purchase: ${productName}`,
  });
};

// Create product listing notification
export const notifyProductListed = async (userId, productName) => {
  return createShopNotification({
    toUserId: userId,
    type: "product_listed",
    actorId: userId,
    message: `Your product "${productName}" is now live`,
  });
};

// Create sale notification
export const notifySaleAlert = async (userId, productName, discount) => {
  return createShopNotification({
    toUserId: userId,
    type: "sale",
    actorId: userId,
    message: `${productName} is now on sale - ${discount}% off`,
  });
};

// Create order delivery notification
export const notifyDelivery = async (userId, orderId) => {
  return createShopNotification({
    toUserId: userId,
    type: "delivery",
    actorId: userId,
    message: `Your order ${orderId} has been delivered`,
  });
};

// Create order confirmed/paid notification (buyer receives when payment is confirmed)
export const notifyOrderConfirmed = async (userId, orderNumber, productName) => {
  return createShopNotification({
    toUserId: userId,
    type: "order_confirmed",
    actorId: userId,
    message: `✅ Payment confirmed! Your order ${orderNumber} for "${productName}" is being processed.`,
  });
};

// Create order shipped/moving notification (buyer receives when order is shipped)
export const notifyOrderShipped = async (userId, orderNumber, productName, trackingNumber) => {
  const trackingMsg = trackingNumber ? ` (Tracking: ${trackingNumber})` : '';
  return createShopNotification({
    toUserId: userId,
    type: "order_shipped",
    actorId: userId,
    message: `📦 Your order ${orderNumber} for "${productName}" is on its way!${trackingMsg}`,
  });
};

// Create order processing notification (buyer receives when order is being processed)
export const notifyOrderProcessing = async (userId, orderNumber, productName) => {
  return createShopNotification({
    toUserId: userId,
    type: "order_processing",
    actorId: userId,
    message: `⏳ Your order ${orderNumber} for "${productName}" is being prepared.`,
  });
};

// Create order cancelled notification
export const notifyOrderCancelled = async (userId, orderNumber, productName) => {
  return createShopNotification({
    toUserId: userId,
    type: "order_cancelled",
    actorId: userId,
    message: `❌ Your order ${orderNumber} for "${productName}" has been cancelled.`,
  });
};

// Create order returned notification
export const notifyOrderReturned = async (userId, orderNumber, productName) => {
  return createShopNotification({
    toUserId: userId,
    type: "order_returned",
    actorId: userId,
    message: `↩️ Your order ${orderNumber} for "${productName}" has been returned.`,
  });
};

// Create wishlist notification
export const notifyWishlist = async (productOwnerId, buyerId, productName) => {
  return createShopNotification({
    toUserId: productOwnerId,
    type: "wishlist",
    actorId: buyerId,
    message: `${productName} was added to a wishlist`,
  });
};

export const sendPushNotification = async (
  toUserId,
  title,
  body,
  data = {}
) => {
  if (!toUserId) return;

  try {
    const userDoc = await databases.getDocument(
      APPWRITE_DATABASE_ID,
      COLLECTION_USERS_ID,
      toUserId
    );
    const pushToken = userDoc?.pushToken;

    if (!pushToken || typeof pushToken !== "string") {
      return;
    }

    // TODO: Migrate to Firebase Cloud Messaging (FCM)
    // Firebase tokens start with a different format than ExponentPushToken
    // When migrating:
    // 1. Update useRegisterPushNotifications.js to get FCM token instead of Expo token
    // 2. Use Firebase Admin SDK or HTTP API to send push notifications
    // 3. Update user schema to store fcmToken instead of pushToken
    // 4. Keep Expo token support for older app versions during transition

    // Support both Expo and Firebase tokens
    const isExpoToken =
      pushToken.startsWith("ExpoPushToken") ||
      pushToken.startsWith("ExponentPushToken");
    const isFCMToken =
      pushToken.startsWith("fcm:") ||
      pushToken.match(/^[a-zA-Z0-9_-]{100,}/); // FCM token pattern

    if (isExpoToken) {
      // Send via Expo push service
      await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          to: pushToken,
          title,
          body,
          sound: "default",
          priority: "high",
          data,
        }),
      });
    } else if (isFCMToken) {
      // send using FCM HTTP API (legacy server key). this will only work if
      // you provide `FIREBASE_SERVER_KEY` as an env var on your backend or
      // cloud function; don't ship your real key in the client.
      const serverKey = process.env.FIREBASE_SERVER_KEY || global?.FIREBASE_SERVER_KEY;
      if (serverKey) {
        try {
          await fetch('https://fcm.googleapis.com/fcm/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `key=${serverKey}`,
            },
            body: JSON.stringify({
              to: pushToken,
              notification: { title, body },
              data,
              priority: 'high',
            }),
          });
        } catch (err) {
          console.warn('FCM push failed', err);
        }
      } else {
        console.warn('FCM token detected but no server key configured');
      }
    }
  } catch (error) {
    // Push notification failed silently
  }
};
