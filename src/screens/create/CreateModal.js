import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  Image,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import * as FileSystem from "expo-file-system/legacy";
import { SegmentedControl } from "../../components/SegmentedControl";
import { Input } from "../../components/Input";
import { Button } from "../../components/Button";
import {
  databases,
  storage,
  IDs,
  APPWRITE_DATABASE_ID,
  APPWRITE_BUCKET_ID,
  COLLECTION_POSTS_ID,
  COLLECTION_STORIES_ID,
  COLLECTION_REELS_ID,
  InputFile,
  Permission,
  Role,
  appwriteConfig,
} from "../../lib/Appwrite";
import { useAppTheme } from "../../theme";
import { colors, spacing, radii } from "../../theme/tokens";
import { guardNSFW } from "../../utils/validators";
import {
  hydratePosts,
  createPostOptimistic,
  createPostSuccess,
  createPostFailure,
} from "../../store/slices/postsSlice";
import { addStory } from "../../store/slices/storiesSlice";
import { Buffer } from "buffer";
import { normalizeLikeTokenArray } from "../../utils/socialEncoding";

global.Buffer = global.Buffer || Buffer;

const ensureFilePolyfill = () => {
  if (typeof File !== "undefined") {
    return;
  }

  class RNFile extends Blob {
    constructor(parts, filename, options = {}) {
      const { lastModified, ...blobOptions } = options || {};
      super(parts, blobOptions);

      const resolvedLastModified = lastModified ?? Date.now();

      try {
        this.name = filename;
      } catch (assignNameError) {
        Object.defineProperty(this, "name", {
          value: filename,
          enumerable: true,
          configurable: true,
        });
      }

      try {
        this.lastModified = resolvedLastModified;
      } catch (assignModifiedError) {
        Object.defineProperty(this, "lastModified", {
          value: resolvedLastModified,
          enumerable: true,
          configurable: true,
        });
      }
    }
  }

  global.File = RNFile;
};

const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";

const decodeBase64ToBytes = (input = "") => {
  if (typeof atob === "function") {
    const binary = atob(input);
    const length = binary.length;
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  const sanitized = (input || "").replace(/[^A-Za-z0-9+/=]/g, "");
  const output = [];

  for (let i = 0; i < sanitized.length; i += 4) {
    const enc1 = BASE64_CHARS.indexOf(sanitized.charAt(i));
    const enc2 = BASE64_CHARS.indexOf(sanitized.charAt(i + 1));
    const enc3 = BASE64_CHARS.indexOf(sanitized.charAt(i + 2));
    const enc4 = BASE64_CHARS.indexOf(sanitized.charAt(i + 3));

    if (enc1 < 0 || enc2 < 0) {
      continue;
    }

    const chr1 = (enc1 << 2) | (enc2 >> 4);
    output.push(chr1 & 255);

    if (enc3 >= 0 && enc3 !== 64) {
      const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      output.push(chr2 & 255);
    }

    if (enc4 >= 0 && enc4 !== 64) {
      const chr3 = ((enc3 & 3) << 6) | enc4;
      output.push(chr3 & 255);
    }
  }

  return Uint8Array.from(output);
};

const createDocumentWithPermissions = async (
  collectionId,
  payload,
  permissions
) => {
  return databases.createDocument(
    APPWRITE_DATABASE_ID,
    collectionId,
    IDs.unique(),
    payload,
    permissions
  );
};

const parseHashtags = (value = "") =>
  Array.from(
    new Set(
      (value || "")
        .split(/[\s,]+/)
        .map((token) => token.trim())
        .filter(Boolean)
        .map((token) => (token.startsWith("#") ? token.slice(1) : token))
    )
  );

const ensureUrlString = (value) => {
  const coerce = (candidate) => {
    if (typeof candidate !== "string") {
      return null;
    }
    const trimmed = candidate.trim();
    if (
      !trimmed ||
      trimmed === "[object Object]" ||
      trimmed === "[object ArrayBuffer]"
    ) {
      return null;
    }
    return trimmed;
  };

  const direct = coerce(value);
  if (direct) {
    return direct;
  }

  if (value && typeof value.href === "string") {
    const href = coerce(value.href);
    if (href) {
      return href;
    }
  }

  if (value && typeof value.url === "string") {
    const urlString = coerce(value.url);
    if (urlString) {
      return urlString;
    }
  }

  if (value && typeof value.uri === "string") {
    const uriString = coerce(value.uri);
    if (uriString) {
      return uriString;
    }
  }

  if (value && typeof value.toString === "function") {
    try {
      const candidate = value.toString();
      const coerced = coerce(candidate);
      if (coerced) {
        return coerced;
      }
    } catch (stringifyError) {
      // ignore and fall through to null
    }
  }

  return null;
};

const prepareUploadSource = async (file) => {
  console.log("prepareUploadSource called with", file);
  if (!file) {
    return null;
  }

  if (Platform.OS === "android" && file.type && file.type.includes("video")) {
    console.log("Copying video file to persistent location");
    const filename = file.name;
    const dest = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.copyAsync({ from: file.uri, to: dest });
    file.uri = dest;
    console.log("Copied video to", dest);
  }

  if (file.raw) {
    console.log("File has raw");
    if (typeof File !== "undefined" && file.raw instanceof File) {
      return file.raw;
    }

    if (file.raw instanceof Blob) {
      ensureFilePolyfill();
      return new File([file.raw], file.name, {
        type: file.type || file.raw.type || "application/octet-stream",
      });
    }
  }

  if (Platform.OS === "web") {
    console.log("Platform web");
    if (typeof File !== "undefined" && file instanceof File) {
      return file;
    }

    ensureFilePolyfill();
    return new File([file], file.name, { type: file.type });
  }

  console.log("Trying InputFile.fromFile");
  if (InputFile && typeof InputFile.fromFile === "function") {
    try {
      // Try different path formats for better compatibility
      const pathsToTry = [
        file.uri, // Full URI
        file.uri.replace("file://", ""), // Remove file:// prefix
        file.uri.replace("file://", "/"), // Ensure leading slash
      ];

      for (const path of pathsToTry) {
        try {
          const inputFile = InputFile.fromFile(path, file.name);
          console.log("InputFile.fromFile success with path:", path);
          return inputFile;
        } catch (pathError) {
          console.log(`InputFile.fromFile failed with path ${path}:`, pathError.message);
        }
      }
    } catch (error) {
      console.log("All InputFile.fromFile attempts failed:", error.message);
    }
  }

  // Try InputFile.fromBlob for React Native compatibility
  if (InputFile && typeof InputFile.fromBlob === "function") {
    try {
      console.log("Trying InputFile.fromBlob");
      const response = await fetch(file.uri);
      const blob = await response.blob();
      const inputFile = InputFile.fromBlob(blob, file.name);
      console.log("InputFile.fromBlob success");
      return inputFile;
    } catch (blobError) {
      console.log("InputFile.fromBlob failed:", blobError.message);
    }
  }

  // For large files (especially videos), avoid base64 conversion to prevent OOM
  if (file.size > 5 * 1024 * 1024) { // 5MB threshold
    console.log("File too large for base64 conversion, size:", file.size, "bytes");
    // Return null to let the caller use the file object directly
    return null;
  }

  console.log("Trying base64 for small file");
  try {
    const base64 = await FileSystem.readAsStringAsync(file.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    console.log("Base64 read success, length:", base64.length);

    if (InputFile && typeof InputFile.fromBase64 === "function") {
      console.log("Using InputFile.fromBase64");
      return InputFile.fromBase64(base64, file.name, file.type);
    }

    const buffer = Buffer.from(base64, "base64");

    if (InputFile && typeof InputFile.fromBuffer === "function") {
      console.log("Using InputFile.fromBuffer");
      return InputFile.fromBuffer(buffer, file.name);
    }

    ensureFilePolyfill();
    const bytes = Uint8Array.from(buffer);

    try {
      console.log("Creating new File from buffer");
      return new File([bytes], file.name, {
        type: file.type || "application/octet-stream",
      });
    } catch (error) {
      console.log("New File failed", error);
      return null;
    }
  } catch (base64Error) {
    console.log("Base64 conversion failed:", base64Error.message);
    return null;
  }
};

export const CreateModal = ({ navigation, route }) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const currentUserId = useSelector((state) => state.auth.userId);

  // Check for shared content from share intent
  const sharedMedia = route?.params?.sharedMedia;

  // Allow backend-configured attribute name for storing file references without hardcoding schema assumptions.
  const storageFileAttributeKey =
    typeof appwriteConfig?.storageFileAttribute === "string" &&
    appwriteConfig.storageFileAttribute.trim().length > 0
      ? appwriteConfig.storageFileAttribute.trim()
      : null;

  const [tab, setTab] = useState("post");
  const [text, setText] = useState("");
  const [media, setMedia] = useState([]);
  const [previewLoading, setPreviewLoading] = useState({});
  const [pickingMedia, setPickingMedia] = useState(false);
  const [hashtags, setHashtags] = useState("");
  const [visibility, setVisibility] = useState("friends");
  const [donations, setDonations] = useState(false);
  const [remix, setRemix] = useState(true);
  const [eligibleReels, setEligibleReels] = useState(false);
  const [warning, setWarning] = useState(null);
  const [publishing, setPublishing] = useState(false);

  const lastPublishRef = useRef(null);

  // Process shared media when component mounts
  useEffect(() => {
    if (sharedMedia && Array.isArray(sharedMedia) && sharedMedia.length > 0) {
      const processedMedia = sharedMedia.map((item, index) => ({
        ...item,
        assetId: item.assetId || `shared-${Date.now()}-${index}`,
        uri: item.uri || item.url,
      }));
      
      setMedia(processedMedia);
      
      // Auto-select appropriate tab based on media type
      const hasVideo = processedMedia.some(item => 
        (item.mimeType || item.type || "").toLowerCase().includes("video")
      );
      
      if (hasVideo) {
        setTab("reel");
        setEligibleReels(true);
      }
    }
  }, [sharedMedia]);

  const markPreviewLoading = useCallback((uri, value) => {
    if (!uri) {
      return;
    }

    setPreviewLoading((prev) => ({
      ...prev,
      [uri]: value,
    }));
  }, []);

  const pickMedia = useCallback(async () => {
    if (pickingMedia) {
      return;
    }
    setPickingMedia(true);
    try {
      const allowsMultipleSelection = tab === "post";
      const pickerMediaTypes =
        tab === "reel"
          ? ImagePicker.MediaTypeOptions.Videos
          : ImagePicker.MediaTypeOptions.All;

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsMultipleSelection,
        mediaTypes: pickerMediaTypes,
        quality: tab === "reel" ? 1 : 0.8,
      });

      if (
        result.canceled ||
        !Array.isArray(result.assets) ||
        !result.assets.length
      ) {
        return;
      }

      const incoming = allowsMultipleSelection
        ? result.assets
        : [result.assets[0]];

      const sanitized = incoming.filter((asset) => {
        if (!asset?.uri) {
          return false;
        }

        if (tab === "reel") {
          const type = (asset.mimeType || asset.type || "").toLowerCase();
          return type.includes("video");
        }

        return true;
      });

      if (tab === "reel" && sanitized.length === 0) {
        setWarning(
          "Reels need a video clip. Please select a video to continue."
        );
        return;
      }

      const limit = allowsMultipleSelection ? 4 : 1;
      let finalMedia = [];

      setMedia((prev) => {
        const combined = [...prev, ...sanitized];
        finalMedia = combined.slice(0, limit);
        return finalMedia;
      });

      setPreviewLoading((prev) => {
        const next = { ...prev };
        finalMedia.forEach((asset) => {
          if (asset?.uri && sanitized.some((item) => item.uri === asset.uri)) {
            next[asset.uri] = true;
          }
        });
        return next;
      });

      setWarning(null);
    } catch (pickError) {
      setWarning("Unable to access your media right now.");
    } finally {
      setPickingMedia(false);
    }
  }, [pickingMedia, tab]);

  const reset = useCallback(() => {
    setText("");
    setMedia([]);
    setPreviewLoading({});
    setHashtags("");
    setDonations(false);
    setRemix(true);
    setEligibleReels(false);
    setWarning(null);
  }, []);

  const handlePublish = useCallback(async () => {
    console.log("handlePublish called");
    if (publishing) {
      console.log("Already publishing, returning");
      return;
    }

    if (lastPublishRef.current && Date.now() - lastPublishRef.current < 3000) {
      console.log("Too soon since last publish, returning");
      return;
    }

    if (!currentUserId) {
      console.log("No currentUserId, setting warning");
      setWarning("Please sign in again before publishing.");
      return;
    }

    if (!media || !media.length) {
      console.log("No media selected, setting warning");
      setWarning("Please pick a photo or video before publishing.");
      return;
    }

    const asset = media[0];
    if (!asset || !asset.uri) {
      console.log("Invalid media asset, setting warning");
      setWarning("Invalid media. Please select again.");
      return;
    }

    const mediaType = (asset.mimeType || asset.type || "image").includes(
      "video"
    )
      ? "video"
      : "image";
    console.log("Media type:", mediaType);

    if (tab === "reel" && mediaType !== "video") {
      console.log("Tab is reel but not video, setting warning");
      setWarning("Reels require a video clip to share.");
      return;
    }

    if (tab === "story" && eligibleReels && mediaType !== "video") {
      console.log("Tab is story with eligibleReels but not video, setting warning");
      setWarning("Stories shared to Reels also need a video clip.");
      return;
    }

    const nsfwHits = guardNSFW(`${text} ${hashtags}`);
    if (nsfwHits) {
      console.log("NSFW hits:", nsfwHits);
      setWarning(`We keep Auri warm. Please avoid: ${nsfwHits.join(", ")}`);
      return;
    }

    const normalizedTags = parseHashtags(hashtags);
    console.log("Normalized tags:", normalizedTags);
    const mediaTypes = media.map(asset => (asset.mimeType || asset.type || "image").includes("video") ? "video" : "image");
    console.log("Media types:", mediaTypes);
    let resolvedFileUrls = [];
    let optimisticPreviewUrls = media.map(asset => String(asset.uri));
    console.log("Optimistic preview URLs:", optimisticPreviewUrls);

    // Check all files exist
    for (const asset of media) {
      console.log("Checking file:", asset.uri);
      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      if (!fileInfo.exists) {
        console.log("File does not exist:", asset.uri);
        setWarning("We couldn't locate one of the files. Try picking them again.");
        return;
      }
      console.log("File exists:", asset.uri);
    }

    setPublishing(true);
    console.log("Set publishing to true");

    let optimisticLocalId = null;

    try {
      console.log("Starting try block");
      if (tab === "post") {
        console.log("Dispatching optimistic post");
        const optimisticAction = dispatch(
          createPostOptimistic({
            userId: currentUserId,
            caption: text,
            text,
            mediaUrl: optimisticPreviewUrls,
            mediaType: mediaTypes,
            tags: normalizedTags,
            hashtags: normalizedTags,
            visibility: String(visibility || "public"),
            donationsEnabled: donations,
            remixEnabled: remix,
            eligibleForReels: eligibleReels,
            archived: false,
          })
        );
        optimisticLocalId = optimisticAction?.payload?.localId ?? null;
        console.log("Optimistic localId:", optimisticLocalId);
      }

      console.log("Starting to upload media files");
      // Upload all media files
      const storagePermissions = [
        Permission.read(Role.any()),
        Permission.read(Role.user(currentUserId)),
        Permission.update(Role.user(currentUserId)),
        Permission.delete(Role.user(currentUserId)),
      ];

      let fileName;
      let localStorageFileId = null;
      let storageFieldEntry = null;
      for (const asset of media) {
        const fileUri = asset.uri;
        fileName =
          asset.fileName || fileUri.split("/").pop() || `auri-${Date.now()}.jpg`;
        const fileType = asset.mimeType || asset.type || "image/jpeg";

        const fileInfo = await FileSystem.getInfoAsync(fileUri);

        const fileObject = {
          name: fileName,
          type: fileType,
          size: fileInfo.size,
          uri: fileUri,
        };

        const uploadSource =
          (await prepareUploadSource(fileObject)) || fileObject;

        console.log("Uploading file:", fileName, "uploadSource type:", typeof uploadSource);

        // If prepareUploadSource returned null or a plain object, try to create a proper InputFile
        let finalUploadSource = uploadSource;
        if (!uploadSource || typeof uploadSource === 'object' && !uploadSource.constructor.name.includes('InputFile')) {
          console.log("Upload source is not an InputFile, trying to create blob");
          try {
            // Use the correct URI (might have been updated by prepareUploadSource)
            const uriToFetch = uploadSource?.uri || fileUri;
            console.log("Fetching from URI:", uriToFetch);
            const response = await fetch(uriToFetch);
            const blob = await response.blob();

            if (InputFile && typeof InputFile.fromBlob === 'function') {
              finalUploadSource = InputFile.fromBlob(blob, fileName);
              console.log("Created InputFile from blob");
            } else {
              // For React Native, try to create InputFile from buffer instead of File object
              console.log("InputFile.fromBlob not available, trying buffer approach");
              const arrayBuffer = await blob.arrayBuffer();
              if (InputFile && typeof InputFile.fromBuffer === 'function') {
                finalUploadSource = InputFile.fromBuffer(arrayBuffer, fileName);
                console.log("Created InputFile from buffer");
              } else {
                // Last resort: create a simple object that Appwrite might understand
                finalUploadSource = {
                  name: fileName,
                  type: fileType,
                  size: blob.size,
                  data: blob,
                  uri: uriToFetch
                };
                console.log("Created fallback object with blob");
              }
            }
          } catch (blobError) {
            console.log("Blob creation failed:", blobError.message);
            // Final fallback: use the original file object
            finalUploadSource = uploadSource;
          }
        }

        const uploadedFile = await storage.createFile(
          APPWRITE_BUCKET_ID,
          IDs.unique(),
          finalUploadSource,
          storagePermissions
        );
        console.log("Uploaded file:", uploadedFile.$id);

        const fileUrl = `${appwriteConfig.endpoint}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${uploadedFile.$id}/view?project=${appwriteConfig.projectId}`;

        const resolvedFileUrlString =
          ensureUrlString(fileUrl) ?? ensureUrlString(fileUri);

        resolvedFileUrls.push(resolvedFileUrlString);
        console.log("Resolved file URL:", resolvedFileUrlString);
      }



      const basePermissions = [
        Permission.read(Role.any()),
        Permission.update(Role.user(currentUserId)),
        Permission.update(Role.users()),
        Permission.delete(Role.user(currentUserId)),
      ];

      const now = new Date();

      if (tab === "story") {
        const storyItemId = IDs.unique();
        /* const storyPayload = {
          userId: currentUserId,
          caption: text,
          items: [
            {
              id: storyItemId,
              mediaUrl: resolvedFileUrls[0],
              mediaType,
              caption: text,
              ...(storageFieldEntry || {}),
            },
          ],
          expiresAt: new Date(
            now.getTime() + 24 * 60 * 60 * 1000
          ).toISOString(),
        }; */
        const storyPayload = {
          userId: currentUserId,
          caption: text,
          mediaUrl: resolvedFileUrls[0],
          mediaType,
          expiresAt: new Date(
            now.getTime() + 24 * 60 * 60 * 1000
          ).toISOString(),
          archived: false,
        };

        await createDocumentWithPermissions(
          COLLECTION_STORIES_ID,
          storyPayload,
          basePermissions
        );

        dispatch(
          addStory({
            userId: currentUserId,
            mediaUri: resolvedFileUrls[0],
            mediaType,
            caption: text,
            storageFileId: localStorageFileId,
          })
        );

        if (eligibleReels && mediaType === "video") {
          const reelPayload = {
            userId: currentUserId,
            caption: text,
            videoUrl: resolvedFileUrls[0],
            likes: [],
            tags: normalizedTags,
            hashtags: normalizedTags,
            remixEnabled: remix,
            donationsEnabled: donations,
            ...(storageFieldEntry || {}),
          };

          await createDocumentWithPermissions(
            COLLECTION_REELS_ID,
            reelPayload,
            basePermissions
          );
        }

        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => undefined);

        reset();
        navigation.goBack();
        return;
      }

      if (tab === "reel") {
        const reelPayload = {
          userId: currentUserId,
          caption: text,
          videoUrl: resolvedFileUrls[0],
          likes: [],
          tags: normalizedTags,
          hashtags: normalizedTags,
          remixEnabled: remix,
          donationsEnabled: donations,
          ...(storageFieldEntry || {}),
        };

        await createDocumentWithPermissions(
          COLLECTION_REELS_ID,
          reelPayload,
          basePermissions
        );

        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => undefined);

        reset();
        navigation.goBack();
        return;
      }

      const permissions = basePermissions;
      // Create post payload with safe spread of storageFieldEntry
      const postPayload = {
        userId: currentUserId,
        name: fileName,
        caption: text,
        mediaUrl: resolvedFileUrls, // use the array of uploaded URLs
        mediaType: mediaTypes,
        likes: [],
        visibility: String(visibility || "public"),
        tags: Array.isArray(normalizedTags) ? normalizedTags : [],
        hashtags: Array.isArray(normalizedTags) ? normalizedTags : [],
        remixEnabled: Boolean(remix),
        archived: false,
        storageFileId: localStorageFileId,
        ...(storageFieldEntry !== null && storageFieldEntry !== undefined ? storageFieldEntry : {}),
      };
      postPayload.mediaUrl = Array.isArray(postPayload.mediaUrl)
        ? postPayload.mediaUrl
            .map((entry) => ensureUrlString(entry))
            .filter((entry) => typeof entry === "string" && entry.length > 0)
        : resolvedFileUrls;
      if (!postPayload.mediaUrl.length) {
        postPayload.mediaUrl = resolvedFileUrls;
      }
      let remotePostPayload = postPayload;
      if (storageFieldEntry === null) {
        // eslint-disable-next-line no-unused-vars
        const {
          storageFileId: _omitStorageFileId,
          ...postPayloadWithoutLocalId
        } = postPayload;
        remotePostPayload = postPayloadWithoutLocalId;
      }

      console.log("Creating post document");
      const newPost = await createDocumentWithPermissions(
        COLLECTION_POSTS_ID,
        remotePostPayload,
        permissions
      );
      console.log("Post created:", newPost.$id);

      const normalizedPost = {
        id: newPost.$id,
        ...newPost,
        mediaUrl: Array.isArray(newPost.mediaUrl)
          ? newPost.mediaUrl
          : resolvedFileUrls,
        hashtags: Array.isArray(newPost.hashtags)
          ? newPost.hashtags
          : normalizedTags,
        storageFileId: newPost.storageFileId || localStorageFileId,
      };
      normalizedPost.likes = normalizeLikeTokenArray(newPost.likes);
      normalizedPost.comments = [];
      normalizedPost.commentCount =
        typeof newPost.commentCount === "number"
          ? newPost.commentCount
          : Array.isArray(newPost.comments)
          ? newPost.comments.length
          : 0;
      normalizedPost.mediaUrl = Array.isArray(normalizedPost.mediaUrl)
        ? normalizedPost.mediaUrl
            .map((entry) => ensureUrlString(entry))
            .filter((entry) => typeof entry === "string" && entry.length > 0)
        : resolvedFileUrls;
      if (!normalizedPost.mediaUrl.length) {
        normalizedPost.mediaUrl = resolvedFileUrls;
      }

      if (optimisticLocalId) {
        dispatch(
          createPostSuccess({
            localId: optimisticLocalId,
            post: normalizedPost,
          })
        );
      } else {
        dispatch(hydratePosts([normalizedPost]));
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );

      reset();
      navigation.goBack();
    } catch (error) {
      console.log("Error in publishing:", error);
      setWarning("Something went wrong while publishing.");

      if (optimisticLocalId) {
        dispatch(createPostFailure({ localId: optimisticLocalId }));
      }
    } finally {
      setPublishing(false);
      lastPublishRef.current = Date.now();
    }
  }, [
    currentUserId,
    dispatch,
    eligibleReels,
    hashtags,
    media,
    navigation,
    donations,
    remix,
    tab,
    text,
    visibility,
    publishing,
    reset,
    storageFileAttributeKey,
  ]);

  const hasVideoSelected = media.some((item) =>
    (item?.mimeType || item?.type || "").toLowerCase().includes("video")
  );

  const canPublish =
    tab === "reel"
      ? hasVideoSelected
      : tab === "story"
      ? media.length > 0 || text.trim().length > 0
      : text.trim().length > 0 || media.length > 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={8}
            style={[
              styles.backButton,
              { borderColor: theme.border, backgroundColor: theme.card },
            ]}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </Pressable>

          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Create
          </Text>

          <Pressable
            hitSlop={8}
            style={[
              styles.backButton,
              { borderColor: theme.border, backgroundColor: theme.card, opacity: 0.75 },
            ]}
          >
            <Feather name="camera" size={18} color={theme.text} />
          </Pressable>
        </View>

        <SegmentedControl
          value={tab}
          onChange={(value) => {
            setTab(value);
            setMedia([]);
            setPreviewLoading({});
            setWarning(null);
            if (value !== "story") {
              setEligibleReels(false);
            }
          }}
          options={[
            { label: "Post", value: "post" },
            { label: "Story", value: "story" },
            { label: "Reel", value: "reel" },
          ]}
        />

        <Input
          label={
            tab === "post"
              ? "Post text"
              : tab === "story"
              ? "Story caption"
              : "Reel caption"
          }
          value={text}
          onChangeText={setText}
          multiline
          style={styles.textArea}
        />

        <Button
          title="Add media"
          variant="ghost"
          onPress={pickMedia}
          loading={pickingMedia}
        />

        {media.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.previewRow}
          >
            {media.map((asset, index) => {
              const key = asset.assetId ?? asset.uri ?? String(index);
              const uri = asset.uri;
              const loading = !!previewLoading[uri];

              return (
                <View key={key} style={styles.previewWrapper}>
                  <Image
                    source={{ uri }}
                    style={styles.previewImage}
                    onLoadStart={() => markPreviewLoading(uri, true)}
                    onLoadEnd={() => markPreviewLoading(uri, false)}
                  />

                  {loading && (
                    <View style={styles.previewSpinner} pointerEvents="none">
                      <ActivityIndicator color={colors.white} size="small" />
                    </View>
                  )}

                  <Pressable
                    style={styles.removeBtn}
                    onPress={() => {
                      setMedia((prev) => prev.filter((_, i) => i !== index));
                      setPreviewLoading((prev) => {
                        if (!uri) {
                          return prev;
                        }
                        const next = { ...prev };
                        delete next[uri];
                        return next;
                      });
                    }}
                  >
                    <Feather name="x" size={16} color={colors.white} />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        ) : null}

        {tab === "post" && (
          <>
            <Input
              label="Hashtags"
              value={hashtags}
              onChangeText={setHashtags}
              placeholder="#auri #sunset"
            />

            <View style={styles.toggleRow}>
              <Text style={{ color: theme.text }}>
                Visibility:{" "}
                {visibility === "friends" ? "Friends & Family" : "Public"}
              </Text>
              <Switch
                value={visibility === "public"}
                onValueChange={(value) =>
                  setVisibility(value ? "public" : "friends")
                }
                trackColor={{ true: colors.peach }}
              />
            </View>

            <View style={styles.toggleRow}>
              <Text style={{ color: theme.text }}>Allow Donations</Text>
              <Switch
                value={donations}
                onValueChange={setDonations}
                trackColor={{ true: colors.gold }}
              />
            </View>

            <View style={styles.toggleRow}>
              <Text style={{ color: theme.text }}>Allow Remix/Reshare</Text>
              <Switch
                value={remix}
                onValueChange={setRemix}
                trackColor={{ true: colors.peach }}
              />
            </View>
          </>
        )}

        {tab === "story" && (
          <View style={styles.toggleRow}>
            <Text style={{ color: theme.text }}>Also eligible for Reels</Text>
            <Switch
              value={eligibleReels}
              onValueChange={setEligibleReels}
              trackColor={{ true: colors.peach }}
            />
          </View>
        )}

        {tab === "reel" && (
          <View style={{ gap: spacing.md }}>
            <View style={styles.toggleRow}>
              <Text style={{ color: theme.text }}>Allow Remix/Reshare</Text>
              <Switch
                value={remix}
                onValueChange={setRemix}
                trackColor={{ true: colors.peach }}
              />
            </View>
            <View style={styles.toggleRow}>
              <Text style={{ color: theme.text }}>Allow Donations</Text>
              <Switch
                value={donations}
                onValueChange={setDonations}
                trackColor={{ true: colors.gold }}
              />
            </View>
            {!hasVideoSelected && (
              <Text style={styles.reelHint}>
                Pick a video clip to share as a reel.
              </Text>
            )}
          </View>
        )}

        {warning ? (
          <Text style={{ color: colors.error }}>{warning}</Text>
        ) : null}

        <Button
          title={publishing ? "Publishing..." : "Publish"}
          onPress={handlePublish}
          disabled={!canPublish || publishing}
          loading={publishing}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  previewRow: {
    flexGrow: 0,
  },
  previewWrapper: {
    position: "relative",
    marginRight: spacing.md,
  },
  previewImage: {
    width: 96,
    height: 96,
    borderRadius: radii.input,
  },
  previewSpinner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radii.input,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 12,
    padding: 4,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reelHint: {
    color: colors.slate100,
    fontSize: 12,
  },
});
