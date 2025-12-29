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

    if (
      !pushToken ||
      typeof pushToken !== "string" ||
      !pushToken.startsWith("ExpoPushToken") &&
        !pushToken.startsWith("ExponentPushToken")
    ) {
      return;
    }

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
  } catch (error) {
    // Push notification failed silently
  }
};
