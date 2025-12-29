import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_POSTS_ID,
  COLLECTION_COMMENTS_ID,
  IDs,
  Query,
  Permission,
  Role,
} from "./Appwrite";
import {
  encodeLikeToken,
  normalizeLikeTokenArray,
} from "../utils/socialEncoding";
import { createNotification, sendPushNotification } from "./notificationsApi";
import { fetchUserById } from "./usersApi";

const ensureArray = (value) => {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== null && item !== undefined);
  }
  if (typeof value === "string" && value.length) {
    return [value];
  }
  return [];
};

const resolveCollection = (collectionId) => collectionId ?? COLLECTION_POSTS_ID;

const sanitizePostId = (postId) => {
  const value =
    typeof postId === "string" && postId.length ? postId : String(postId ?? "");

  if (!value || value === "undefined") {
    throw new Error("A valid postId is required.");
  }

  return value;
};

export const mapPostDocument = (doc) => {
  if (!doc) return null;

  const base = {
    id: doc.$id || doc.id,
    ...doc,
  };

  const likes = normalizeLikeTokenArray(doc.likes);
  const commentCount =
    typeof doc.commentCount === "number"
      ? doc.commentCount
      : typeof doc.commentsCount === "number"
      ? doc.commentsCount
      : Array.isArray(doc.comments)
      ? doc.comments.length
      : 0;

  return {
    ...base,
    likes,
    comments: [],
    commentCount,
    caption: doc.caption ?? doc.text ?? "",
    text: doc.text ?? doc.caption ?? "",
    createdAt: doc.createdAt ?? doc.$createdAt ?? new Date().toISOString(),
  };
};

const mapCommentDocument = (doc) => {
  if (!doc) return null;

  return {
    id: doc.$id || doc.id,
    commentId: doc.commentId,
    postId: doc.postId ? String(doc.postId) : "",
    userId: doc.userId,
    content: doc.content ?? doc.text ?? "",
    text: doc.text ?? doc.content ?? "",
    createdAt: doc.createdAt ?? doc.$createdAt ?? new Date().toISOString(),
    likes: typeof doc.likes === "number" ? doc.likes : 0,
    parentId: doc.parentId ?? null,
    replies: Array.isArray(doc.replies) ? [...doc.replies] : [],
  };
};

const toggleLikeForDocument = async ({
  collectionId,
  documentId,
  userId,
  currentLikes = [],
}) => {
  const likeToken = encodeLikeToken(userId);
  if (!likeToken) {
    throw new Error("Unable to encode like token for user.");
  }

  const likesSet = new Set(normalizeLikeTokenArray(currentLikes));
  let liked;

  if (likesSet.has(likeToken)) {
    likesSet.delete(likeToken);
    liked = false;
  } else {
    likesSet.add(likeToken);
    liked = true;
  }

  const likes = Array.from(likesSet);

  const updatedDocument = await databases.updateDocument(
    APPWRITE_DATABASE_ID,
    collectionId,
    documentId,
    { likes }
  );

  return { likes, liked, document: updatedDocument };
};

export const likePost = async ({
  postId,
  userId,
  currentLikes = [],
  ownerId,
  collectionId,
}) => {
  const postIdValue = sanitizePostId(postId);

  if (!userId) {
    throw new Error("likePost requires userId.");
  }

  const resolvedCollection = resolveCollection(collectionId);
  const { likes, liked, document } = await toggleLikeForDocument({
    collectionId: resolvedCollection,
    documentId: postIdValue,
    userId,
    currentLikes: normalizeLikeTokenArray(currentLikes),
  });

  if (liked && ownerId && ownerId !== userId) {
    (async () => {
      try {
        await createNotification({
          toUserId: ownerId,
          actorId: userId,
          type: "like",
          postId: postIdValue,
        });
      } catch (error) {
        // Notification creation failed silently
      }

      try {
        const actor = await fetchUserById(userId).catch(() => null);
        const actorName = actor?.name ?? "Someone";
        await sendPushNotification(
          ownerId,
          "New Like",
          `${actorName} liked your post.`,
          { type: "like", actorId: userId, postId: postIdValue }
        );
      } catch (pushError) {
        // Push notification failed silently
      }
    })();
  }

  return { likes: normalizeLikeTokenArray(likes), liked, document };
};

export const fetchCommentsByPost = async ({ postId, limit = 50, queries = [] }) => {
  const postIdValue = sanitizePostId(postId);

  const filters = [Query.equal("postId", postIdValue), ...queries];
  if (limit) {
    filters.push(Query.limit(limit));
  }

  const response = await databases.listDocuments(
    APPWRITE_DATABASE_ID,
    COLLECTION_COMMENTS_ID,
    filters
  );

  const comments = (response.documents || []).map((doc) => mapCommentDocument(doc));

  return { comments, total: response.total ?? comments.length };
};

export const createCommentRemote = async ({
  postId,
  userId,
  text,
  content,
  ownerId,
  parentId = null,
}) => {
  const normalizedText =
    typeof text === "string" && text.trim().length
      ? text.trim()
      : typeof content === "string"
      ? content.trim()
      : "";

  if (!userId || !normalizedText) {
    throw new Error("createCommentRemote requires postId, userId, and text.");
  }

  const postIdValue = sanitizePostId(postId);
  const commentId = IDs.unique();
  const payload = {
    commentId,
    userId,
    postId: postIdValue,
    content: normalizedText,
    text: normalizedText,
    createdAt: new Date().toISOString(),
    likes: 0,
    parentId,
    replies: [],
  };

  const permissions = [
    Permission.read(Role.any()),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ];

  const document = await databases.createDocument(
    APPWRITE_DATABASE_ID,
    COLLECTION_COMMENTS_ID,
    IDs.unique(),
    payload,
    permissions
  );

  if (ownerId && ownerId !== userId) {
    (async () => {
      try {
        await createNotification({
          toUserId: ownerId,
          actorId: userId,
          type: "comment",
          postId: postIdValue,
        });
      } catch (error) {
        // Notification creation failed silently
      }

      try {
        const actor = await fetchUserById(userId).catch(() => null);
        const actorName = actor?.name ?? "Someone";
        await sendPushNotification(
          ownerId,
          "New Comment",
          `${actorName} commented on your post.`,
          { type: "comment", actorId: userId, postId: postIdValue }
        );
      } catch (pushError) {
        // Push notification failed silently
      }
    })();
  }

  return mapCommentDocument(document);
};

export const addComment = async ({
  postId,
  userId,
  text,
  ownerId,
  parentId = null,
}) => {
  return createCommentRemote({ postId, userId, text, ownerId, parentId });
};

export const setPostArchived = async ({ postId, archived = true, collectionId }) => {
  const postIdValue = sanitizePostId(postId);

  const resolvedCollection = resolveCollection(collectionId);
  const document = await databases.updateDocument(
    APPWRITE_DATABASE_ID,
    resolvedCollection,
    postIdValue,
    { archived: Boolean(archived) }
  );

  return mapPostDocument(document);
};

export const deletePostRemote = async ({ postId, collectionId }) => {
  const postIdValue = sanitizePostId(postId);

  const resolvedCollection = resolveCollection(collectionId);
  await databases.deleteDocument(
    APPWRITE_DATABASE_ID,
    resolvedCollection,
    postIdValue
  );

  return { success: true };
};
export const toggleLikeRemote = async ({ postId, userId, currentLikes, collectionId, ownerId }) => {
  const { likes } = await likePost({
    postId,
    userId,
    currentLikes,
    collectionId,
    ownerId,
  });
  return likes;
};

export const appendCommentRemote = async ({ postId, userId, text, ownerId }) => {
  if (!postId || !userId) {
    throw new Error("appendCommentRemote requires postId and userId.");
  }

  await createCommentRemote({ postId, userId, text, ownerId, parentId: null });

  const { comments } = await fetchCommentsByPost({
    postId,
    queries: [Query.orderAsc("createdAt")],
  });

  return comments;
};

export const updatePostRemote = async ({ postId, updates, collectionId }) => {
  if (!postId || !updates) {
    throw new Error("updatePostRemote requires postId and updates.");
  }

  const postIdValue = sanitizePostId(postId);
  const resolvedCollection = resolveCollection(collectionId);
  const document = await databases.updateDocument(
    APPWRITE_DATABASE_ID,
    resolvedCollection,
    postIdValue,
    updates
  );

  return mapPostDocument(document);
};
