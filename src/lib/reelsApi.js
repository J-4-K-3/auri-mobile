import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_REELS_ID,
} from "./Appwrite";
import { listUsersByIds } from "./usersApi";
import { likePost, addComment, mapPostDocument } from "./postsApi";
import { normalizeLikeTokenArray } from "../utils/socialEncoding";

const normalizeMedia = (doc) => {
  if (Array.isArray(doc.media) && doc.media.length) {
    return doc.media.map((item) =>
      typeof item === "string"
        ? { type: "video", uri: item }
        : item
    );
  }

  if (typeof doc.videoUrl === "string" && doc.videoUrl.length) {
    return [
      {
        type: "video",
        uri: doc.videoUrl,
      },
    ];
  }

  if (typeof doc.mediaUrl === "string" && doc.mediaUrl.length) {
    return [
      {
        type: "video",
        uri: doc.mediaUrl,
      },
    ];
  }

  return [];
};

export const mapReelDocument = (doc) => {
  if (!doc) return null;
  const base = mapPostDocument(doc);

  return {
    ...base,
    media: normalizeMedia(doc),
    caption: doc.caption ?? doc.text ?? "",
  };
};

export const listReels = async () => {
  const response = await databases.listDocuments(
    APPWRITE_DATABASE_ID,
    COLLECTION_REELS_ID
  );

  const reels = response.documents.map((doc) => mapReelDocument(doc));
  const authorIds = Array.from(
    new Set(reels.map((reel) => reel.userId).filter(Boolean))
  );

  let authorsById = {};
  if (authorIds.length) {
    const authors = await listUsersByIds(authorIds);
    authorsById = authors.reduce((acc, author) => {
      if (author?.id) {
        acc[author.id] = author;
      }
      return acc;
    }, {});
  }

  return reels.map((reel) => ({
    ...reel,
    author: authorsById[reel.userId] ?? null,
  }));
};

export const likeReel = async ({
  reelId,
  userId,
  currentLikes,
  ownerId,
}) => {
  const { likes, liked } = await likePost({
    postId: reelId,
    userId,
    currentLikes: normalizeLikeTokenArray(currentLikes),
    ownerId,
    collectionId: COLLECTION_REELS_ID,
  });
  return { likes, liked };
};

export const addCommentToReel = async ({
  reelId,
  userId,
  text,
  comment,
  currentComments,
  ownerId,
}) => {
  return addComment({
    postId: reelId,
    userId,
    text,
    comment,
    currentComments,
    ownerId,
    collectionId: COLLECTION_REELS_ID,
  });
};


