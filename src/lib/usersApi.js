// usersApi.js
import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_USERS_ID,
  COLLECTION_FOLLOWS_ID,
  Permission,
  Role,
  Query,
  IDs,
} from "./Appwrite";
import { createNotification, sendPushNotification } from "./notificationsApi";

const ensureArray = (value) => {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value.filter((item) => typeof item === "string" && item.length > 0)
    )
  );
};

const normalizeUserDoc = (doc) => {
  if (!doc) return null;

  const preferredId = doc.userId ?? doc.$id ?? doc.id ?? null;
  const documentId = doc.$id ?? preferredId;
  const id = preferredId ?? documentId;
  const avatarUri =
    typeof doc.avatarUri === "string" && doc.avatarUri.startsWith("http")
      ? doc.avatarUri
      : null;
  let parsedLinks = {};
  if (typeof doc.links === "string") {
    const trimmedLinks = doc.links.trim();
    if (trimmedLinks.length) {
      try {
        const maybeObject = JSON.parse(trimmedLinks);
        if (maybeObject && typeof maybeObject === "object") {
          parsedLinks = maybeObject;
        }
      } catch {
        parsedLinks = { donation: trimmedLinks };
      }
    }
  } else if (doc.links && typeof doc.links === "object") {
    parsedLinks = { ...doc.links };
  }
  if (parsedLinks && typeof parsedLinks === "object") {
    parsedLinks = Object.entries(parsedLinks).reduce((acc, [key, value]) => {
      if (typeof value === "string") {
        acc[key] = value.trim();
      } else if (value !== undefined && value !== null) {
        acc[key] = String(value);
      }
      return acc;
    }, {});
  }

  return {
    ...doc,
    id,
    $id: documentId ?? id,
    userId: doc.userId ?? id ?? undefined,
    followers: ensureArray(doc.followers),
    following: ensureArray(doc.following),
    avatarUri,
    links: parsedLinks,
  };
};

const isNotFound = (error) => {
  const code = error?.code ?? error?.response?.code;
  if (code === 404) {
    return true;
  }
  const message = String(error?.message ?? error?.response?.message ?? "")
    .toLowerCase();
  return message.includes("not found");
};

const usersQueryFromIds = (userIds) => {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return [];
  }
  return [Query.equal("$id", userIds)];
};


export const updateUserEdges = async (userId, payload) => {
  if (!userId) return null;
  return databases.updateDocument(
    APPWRITE_DATABASE_ID,
    COLLECTION_USERS_ID,
    userId,
    payload
  );
};

const buildFollowDocumentId = (sourceUserId, targetUserId) =>
  `${sourceUserId}_${targetUserId}`;

const createFollowPermissions = (currentUserId, targetUserId) => [
  Permission.read(Role.any()),
  Permission.delete(Role.user(currentUserId)),
  Permission.update(Role.user(currentUserId)),
];

export const fetchUserById = async (userId) => {
  if (!userId) return null;

  try {
    const doc = await databases.getDocument(
      APPWRITE_DATABASE_ID,
      COLLECTION_USERS_ID,
      userId
    );
    return normalizeUserDoc(doc);
  } catch (error) {
    if (!isNotFound(error)) {
      throw error;
    }

    try {
      const response = await databases.listDocuments(
        APPWRITE_DATABASE_ID,
        COLLECTION_USERS_ID,
        [Query.equal("userId", userId), Query.orderDesc("$updatedAt"), Query.limit(1)]
      );
      const fallbackDoc = response?.documents?.[0];
      if (fallbackDoc) {
        return normalizeUserDoc(fallbackDoc);
      }
      return null;
    } catch (fallbackError) {
      console.warn("fetchUserById:fallback", fallbackError);
      return null;
    }
  }
};

export const listUsersByIds = async (userIds) => {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return [];
  }

  const uniqueIds = Array.from(
    new Set(userIds.filter((value) => typeof value === "string" && value.length))
  );
  if (!uniqueIds.length) {
    return [];
  }

  const response = await databases.listDocuments(
    APPWRITE_DATABASE_ID,
    COLLECTION_USERS_ID,
    usersQueryFromIds(uniqueIds)
  );

  return response.documents.map(normalizeUserDoc);
};

export const followUser = async (currentUserId, targetUserId) => {
  if (!currentUserId || !targetUserId || currentUserId === targetUserId) {
    return { isFollowing: false };
  }

  console.log("[notifications] followUser invoked", {
    currentUserId,
    targetUserId,
  });

  let isFollowing = false;
  let existingFollow = null;

  // check if a follow document already exists
  const followList = await databases.listDocuments(
    APPWRITE_DATABASE_ID,
    COLLECTION_FOLLOWS_ID,
    [
      Query.equal("followerId", currentUserId),
      Query.equal("followedId", targetUserId),
      Query.limit(1),
    ]
  );

  existingFollow = followList?.documents?.[0];

  if (existingFollow) {
    // unfollow: delete existing doc
    await databases.deleteDocument(
      APPWRITE_DATABASE_ID,
      COLLECTION_FOLLOWS_ID,
      existingFollow.$id
    );
    isFollowing = false;
  } else {
    // follow: create new doc (Appwrite auto-generates ID)
    await databases.createDocument(
      APPWRITE_DATABASE_ID,
      COLLECTION_FOLLOWS_ID,
      IDs.unique(),
      {
        followerId: currentUserId,
        followedId: targetUserId,
        status: "active",
        createdAt: new Date().toISOString(),
      },
      createFollowPermissions(currentUserId, targetUserId)
    );
    isFollowing = true;
  }

  // update follower/following edges
  const [currentUserDoc, targetUserDoc] = await Promise.all([
    fetchUserById(currentUserId).catch(() => null),
    fetchUserById(targetUserId).catch(() => null),
  ]);

  let following = ensureArray(currentUserDoc?.following);
  let followers = ensureArray(targetUserDoc?.followers);

  if (isFollowing) {
    if (!following.includes(targetUserId)) following.push(targetUserId);
    if (!followers.includes(currentUserId)) followers.push(currentUserId);
  } else {
    following = following.filter((id) => id !== targetUserId);
    followers = followers.filter((id) => id !== currentUserId);
  }

  await Promise.all([
    updateUserEdges(currentUserId, { following }),
    updateUserEdges(targetUserId, { followers }),
  ]);

  if (isFollowing) {
    const actorName = currentUserDoc?.name ?? "Someone";
    console.log("[notifications] follow: creating notification", {
      currentUserId,
      targetUserId,
      actorName,
    });
    createNotification({
      toUserId: targetUserId,
      actorId: currentUserId,
      type: "follow",
    }).catch((notifyError) => {
      console.error(
        "[notifications] follow: createNotification failed",
        notifyError
      );
    });
    console.log("[notifications] follow: sending push", {
      targetUserId,
      actorName,
    });
    sendPushNotification(
      targetUserId,
      "New Follower",
      `${actorName} started following you.`,
      { type: "follow", actorId: currentUserId }
    ).catch((pushError) => {
      console.error("[notifications] follow: push failed", pushError);
    });
  }

  return { isFollowing, following, followers };
};

export const updateUserPushToken = async (userId, pushToken) => {
  if (!userId) return null;
  try {
    const document = await databases.updateDocument(
      APPWRITE_DATABASE_ID,
      COLLECTION_USERS_ID,
      userId,
      {
        pushToken: pushToken ?? null,
      }
    );
    return normalizeUserDoc(document);
  } catch (error) {
    console.warn("Unable to update push token", error);
    throw error;
  }
};

export const searchUsers = async (term, { limit = 8 } = {}) => {
  const query = typeof term === "string" ? term.trim() : "";
  if (!query) {
    return [];
  }

  const requestedLimit = Number.isFinite(limit) ? Number(limit) : 8;
  const searchLimit = Math.max(1, Math.min(requestedLimit, 25));
  const lowerQuery = query.toLowerCase();

  const queries = [Query.search("name", query), Query.limit(searchLimit)];

  try {
    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_USERS_ID,
      queries
    );

    return response.documents.map((doc) => normalizeUserDoc(doc));
  } catch (searchError) {
    console.warn("usersApi.searchUsers:fallback", searchError);

    try {
      const fallbackResponse = await databases.listDocuments(
        APPWRITE_DATABASE_ID,
        COLLECTION_USERS_ID,
        [Query.limit(50)]
      );

      return fallbackResponse.documents
        .map((doc) => normalizeUserDoc(doc))
        .filter((user) => {
          const haystack = [user?.name, user?.username, user?.email]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(lowerQuery);
        })
        .slice(0, searchLimit);
    } catch (fallbackError) {
      console.error("usersApi.searchUsers:final", fallbackError);
      return [];
    }
  }
};

export const normalizeUser = normalizeUserDoc;
