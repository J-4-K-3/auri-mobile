import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Platform,
  ActivityIndicator,
  Alert,
  TextInput,
  TouchableOpacity,
  Switch,
  Dimensions,
  Modal,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Feather, MaterialIcons, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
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
import { colors, spacing, radii, gradients, shadows } from "../../theme/tokens";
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

const { width, height } = Dimensions.get("window");

// Reuse utility functions from CreateModal
const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";

const decodeBase64ToBytes = (input = "") => {
  // ... same as CreateModal
};

const createDocumentWithPermissions = async (
  collectionId,
  payload,
  permissions,
) => {
  return databases.createDocument(
    APPWRITE_DATABASE_ID,
    collectionId,
    IDs.unique(),
    payload,
    permissions,
  );
};

const parseHashtags = (value = "") =>
  Array.from(
    new Set(
      (value || "")
        .split(/[\s,]+/)
        .map((token) => token.trim())
        .filter(Boolean)
        .map((token) => (token.startsWith("#") ? token.slice(1) : token)),
    ),
  );

const ensureUrlString = (value) => {
  // ... same as CreateModal
};

const prepareUploadSource = async (file) => {
  console.log("prepareUploadSource called with", file);
  if (!file) return null;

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
      const pathsToTry = [
        file.uri,
        file.uri.replace("file://", ""),
        file.uri.replace("file://", "/"),
      ];

      for (const path of pathsToTry) {
        try {
          const inputFile = InputFile.fromFile(path, file.name);
          console.log("InputFile.fromFile success with path:", path);
          return inputFile;
        } catch (pathError) {
          console.log(
            `InputFile.fromFile failed with path ${path}:`,
            pathError.message,
          );
        }
      }
    } catch (error) {
      console.log("All InputFile.fromFile attempts failed:", error.message);
    }
  }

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

  if (file.size > 5 * 1024 * 1024) {
    console.log(
      "File too large for base64 conversion, size:",
      file.size,
      "bytes",
    );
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

const ensureFilePolyfill = () => {
  // ... same as CreateModal
};

export default function Create() {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const currentUserId = useSelector((state) => state.auth.userId);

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

  // Premium features
  const [scheduledTime, setScheduledTime] = useState(null);
  const [location, setLocation] = useState("");
  const [filter, setFilter] = useState("none"); // For media filters
  const [music, setMusic] = useState(""); // For reels
  const [template, setTemplate] = useState("none"); // Post templates

  const lastPublishRef = useRef(null);

  const markPreviewLoading = useCallback((uri, value) => {
    if (!uri) return;
    setPreviewLoading((prev) => ({ ...prev, [uri]: value }));
  }, []);

  const pickMedia = useCallback(async () => {
    if (pickingMedia) return;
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
      )
        return;

      const incoming = allowsMultipleSelection
        ? result.assets
        : [result.assets[0]];
      const sanitized = incoming.filter((asset) => {
        if (!asset?.uri) return false;
        if (tab === "reel") {
          const type = (asset.mimeType || asset.type || "").toLowerCase();
          return type.includes("video");
        }
        return true;
      });

      if (tab === "reel" && sanitized.length === 0) {
        setWarning(
          "Reels need a video clip. Please select a video to continue.",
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
    setScheduledTime(null);
    setLocation("");
    setFilter("none");
    setMusic("");
    setTemplate("none");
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
      "video",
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
      console.log(
        "Tab is story with eligibleReels but not video, setting warning",
      );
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
    const mediaTypes = media.map((asset) =>
      (asset.mimeType || asset.type || "image").includes("video")
        ? "video"
        : "image",
    );
    console.log("Media types:", mediaTypes);
    let resolvedFileUrls = [];
    let optimisticPreviewUrls = media.map((asset) => String(asset.uri));
    console.log("Optimistic preview URLs:", optimisticPreviewUrls);

    // Check all files exist
    for (const asset of media) {
      console.log("Checking file:", asset.uri);
      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      if (!fileInfo.exists) {
        console.log("File does not exist:", asset.uri);
        setWarning(
          "We couldn't locate one of the files. Try picking them again.",
        );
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
            // Premium fields
            location,
            scheduledTime,
            filter,
            template,
          }),
        );
        optimisticLocalId = optimisticAction?.payload?.localId ?? null;
        console.log("Optimistic localId:", optimisticLocalId);
      }

      console.log("Starting to upload media files");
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
          asset.fileName ||
          fileUri.split("/").pop() ||
          `auri-${Date.now()}.jpg`;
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

        console.log(
          "Uploading file:",
          fileName,
          "uploadSource type:",
          typeof uploadSource,
        );

        let finalUploadSource = uploadSource;
        if (
          !uploadSource ||
          (typeof uploadSource === "object" &&
            !uploadSource.constructor.name.includes("InputFile"))
        ) {
          console.log(
            "Upload source is not an InputFile, trying to create blob",
          );
          try {
            const uriToFetch = uploadSource?.uri || fileUri;
            console.log("Fetching from URI:", uriToFetch);
            const response = await fetch(uriToFetch);
            const blob = await response.blob();

            if (InputFile && typeof InputFile.fromBlob === "function") {
              finalUploadSource = InputFile.fromBlob(blob, fileName);
              console.log("Created InputFile from blob");
            } else {
              console.log(
                "InputFile.fromBlob not available, trying buffer approach",
              );
              const arrayBuffer = await blob.arrayBuffer();
              if (InputFile && typeof InputFile.fromBuffer === "function") {
                finalUploadSource = InputFile.fromBuffer(arrayBuffer, fileName);
                console.log("Created InputFile from buffer");
              } else {
                finalUploadSource = {
                  name: fileName,
                  type: fileType,
                  size: blob.size,
                  data: blob,
                  uri: uriToFetch,
                };
                console.log("Created fallback object with blob");
              }
            }
          } catch (blobError) {
            console.log("Blob creation failed:", blobError.message);
            finalUploadSource = uploadSource;
          }
        }

        const uploadedFile = await storage.createFile(
          APPWRITE_BUCKET_ID,
          IDs.unique(),
          finalUploadSource,
          storagePermissions,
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
        const storyPayload = {
          userId: currentUserId,
          caption: text,
          mediaUrl: resolvedFileUrls[0],
          mediaType,
          expiresAt: new Date(
            now.getTime() + 24 * 60 * 60 * 1000,
          ).toISOString(),
          archived: false,
        };

        await createDocumentWithPermissions(
          COLLECTION_STORIES_ID,
          storyPayload,
          basePermissions,
        );

        dispatch(
          addStory({
            userId: currentUserId,
            mediaUri: resolvedFileUrls[0],
            mediaType,
            caption: text,
            storageFileId: localStorageFileId,
          }),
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
            basePermissions,
          );
        }

        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => undefined);

        reset();
        Alert.alert("Success", "Story published!");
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
          music, // Premium field
          ...(storageFieldEntry || {}),
        };

        await createDocumentWithPermissions(
          COLLECTION_REELS_ID,
          reelPayload,
          basePermissions,
        );

        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => undefined);

        reset();
        Alert.alert("Success", "Reel published!");
        return;
      }

      const permissions = basePermissions;
      const postPayload = {
        userId: currentUserId,
        name: fileName,
        caption: text,
        mediaUrl: resolvedFileUrls,
        mediaType: mediaTypes,
        likes: [],
        visibility: String(visibility || "public"),
        tags: Array.isArray(normalizedTags) ? normalizedTags : [],
        hashtags: Array.isArray(normalizedTags) ? normalizedTags : [],
        remixEnabled: Boolean(remix),
        archived: false,
        storageFileId: localStorageFileId,
        // Premium fields
        location,
        scheduledTime,
        filter,
        template,
        ...(storageFieldEntry !== null && storageFieldEntry !== undefined
          ? storageFieldEntry
          : {}),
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
        permissions,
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
          }),
        );
      } else {
        dispatch(hydratePosts([normalizedPost]));
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );

      reset();
      Alert.alert("Success", "Post published with premium features!");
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
    donations,
    remix,
    tab,
    text,
    visibility,
    publishing,
    reset,
    location,
    scheduledTime,
    filter,
    template,
    music,
  ]);

  // Allow text-only posts
  const canPublish =
    tab === "reel"
      ? media.length > 0 &&
        media.some((item) =>
          (item?.mimeType || item?.type || "").toLowerCase().includes("video"),
        )
      : text.trim().length > 0 || media.length > 0;

  // Content Type Options
  const CONTENT_TYPES = [
    { key: "post", label: "Post", icon: "image" },
    { key: "story", label: "Story", icon: "camera" },
    { key: "reel", label: "Reel", icon: "play-circle" },
    { key: "connections", label: "Connections", icon: "users" },
  ];

  // Schedule Time Options
  const SCHEDULE_OPTIONS = [
    { key: "none", label: "None", value: null },
    { key: "minutes", label: "Minutes", options: [10, 20, 30, 40, 50] },
    {
      key: "hours",
      label: "Hours",
      options: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 24],
    },
    { key: "days", label: "Days", options: ["24hr", "2", "3", "5", "1 week"] },
  ];

  // UI State
  const [showContentTypePopup, setShowContentTypePopup] = useState(false);
  const [showSchedulePopup, setShowSchedulePopup] = useState(false);

  // Word count for caption
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const MAX_WORDS = 300;

  // Format schedule time label
  const formatTimeLabel = () => {
    if (!scheduledTime) return "Not scheduled";
    const { value, unit } = scheduledTime;
    if (unit === "none") return "Not scheduled";
    if (unit === "minutes") return `In ${value} min`;
    if (unit === "hours") return `In ${value}h`;
    if (unit === "days") {
      if (value === "24hr") return "In 24 hours";
      if (value === "1 week") return "In 1 week";
      return `In ${value} days`;
    }
    return "Not scheduled";
  };

  // Handle content type selection
  const handleContentTypeSelect = (key) => {
    setTab(key);
    setMedia([]);
    setPreviewLoading({});
    setWarning(null);
    if (key !== "story") setEligibleReels(false);
    setShowContentTypePopup(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Handle schedule selection
  const handleScheduleSelect = (value, unit) => {
    setScheduledTime(value ? { value, unit } : null);
    setShowSchedulePopup(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Create
          </Text>
          <TouchableOpacity
            style={[styles.cameraButton, { backgroundColor: theme.card }]}
            onPress={pickMedia}
          >
            <Feather name="camera" size={22} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Content Type & Schedule Row */}
        <View style={styles.selectorsRow}>
          <TouchableOpacity
            style={[styles.selectorButton, { backgroundColor: theme.card }]}
            onPress={() => setShowContentTypePopup(true)}
          >
            <View style={styles.selectorLeft}>
              <Feather
                name={CONTENT_TYPES.find((t) => t.key === tab)?.icon || "image"}
                size={20}
                color={colors.blush}
              />
              <Text style={[styles.selectorLabel, { color: theme.text }]}>
                {CONTENT_TYPES.find((t) => t.key === tab)?.label || "Post"}
              </Text>
            </View>
            <Feather name="chevron-down" size={18} color={theme.subText} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.selectorButton, { backgroundColor: theme.card }]}
            onPress={() => setShowSchedulePopup(true)}
          >
            <View style={styles.selectorLeft}>
              <Feather name="clock" size={20} color={colors.peach} />
              <View>
                <Text style={[styles.selectorLabel, { color: theme.text }]}>
                  Schedule
                </Text>
                <Text
                  style={[styles.selectorSubLabel, { color: theme.subText }]}
                >
                  {formatTimeLabel()}
                </Text>
              </View>
            </View>
            <Feather name="chevron-down" size={18} color={theme.subText} />
          </TouchableOpacity>
        </View>

        {/* Content Type Popup */}
        <Modal
          visible={showContentTypePopup}
          transparent
          animationType="fade"
          onRequestClose={() => setShowContentTypePopup(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowContentTypePopup(false)}
          >
            <View style={styles.popupContainer}>
              <View style={styles.popupHeader}>
                <Text style={styles.popupTitle}>Content Type</Text>
                <TouchableOpacity
                  onPress={() => setShowContentTypePopup(false)}
                >
                  <Feather name="x" size={20} color={colors.slate700} />
                </TouchableOpacity>
              </View>
              <View style={styles.popupContent}>
                {CONTENT_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    style={[
                      styles.popupItem,
                      tab === type.key && { backgroundColor: colors.peach },
                    ]}
                    onPress={() => handleContentTypeSelect(type.key)}
                  >
                    <Feather
                      name={type.icon}
                      size={20}
                      color={tab === type.key ? colors.white : colors.slate700}
                    />
                    <Text
                      style={[
                        styles.popupItemText,
                        {
                          color:
                            tab === type.key ? colors.white : colors.slate700,
                        },
                      ]}
                    >
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Pressable>
        </Modal>

        {/* Schedule Popup */}
        <Modal
          visible={showSchedulePopup}
          transparent
          animationType="fade"
          onRequestClose={() => setShowSchedulePopup(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowSchedulePopup(false)}
          >
            <View style={styles.popupContainer}>
              <View style={styles.popupHeader}>
                <Text style={styles.popupTitle}>Schedule Post</Text>
                <TouchableOpacity onPress={() => setShowSchedulePopup(false)}>
                  <Feather name="x" size={20} color={colors.slate700} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.popupContent} nestedScrollEnabled>
                {SCHEDULE_OPTIONS.map((section) => (
                  <View key={section.key}>
                    <Text style={styles.popupSectionTitle}>
                      {section.label}
                    </Text>
                    <View style={styles.popupGrid}>
                      {section.key === "none" ? (
                        <TouchableOpacity
                          style={[
                            styles.timeChip,
                            !scheduledTime && { backgroundColor: colors.blush },
                          ]}
                          onPress={() => handleScheduleSelect(null, "none")}
                        >
                          <Text
                            style={[
                              styles.timeChipText,
                              {
                                color: !scheduledTime
                                  ? colors.white
                                  : colors.slate700,
                              },
                            ]}
                          >
                            None
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        section.options.map((option) => {
                          const optionValue =
                            typeof option === "string" ? option : option;
                          const isSelected =
                            scheduledTime &&
                            scheduledTime.value === optionValue &&
                            scheduledTime.unit === section.key;
                          return (
                            <TouchableOpacity
                              key={optionValue}
                              style={[
                                styles.timeChip,
                                isSelected && { backgroundColor: colors.blush },
                              ]}
                              onPress={() =>
                                handleScheduleSelect(optionValue, section.key)
                              }
                            >
                              <Text
                                style={[
                                  styles.timeChipText,
                                  {
                                    color: isSelected
                                      ? colors.white
                                      : colors.slate700,
                                  },
                                ]}
                              >
                                {option}
                              </Text>
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>

        {/* Media Picker */}
        <View style={styles.section}>
          <View style={styles.mediaHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Media
            </Text>
            <Text style={[styles.optionalNote, { color: theme.subText }]}>
              Optional - text only is allowed too
            </Text>
          </View>

          {media.length === 0 ? (
            <TouchableOpacity
              style={[
                styles.mediaPlaceholder,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
              onPress={pickMedia}
            >
              <View style={styles.mediaPlaceholderContent}>
                <Feather name="image" size={40} color={colors.blush} />
                <Text style={[styles.placeholderTitle, { color: theme.text }]}>
                  Add Media
                </Text>
                <Text
                  style={[styles.placeholderSubtext, { color: theme.subText }]}
                >
                  Photos or videos for your post
                </Text>
              </View>
              <View style={styles.addButtonContainer}>
                <View
                  style={[styles.addButton, { backgroundColor: colors.blush }]}
                >
                  <Feather name="plus" size={24} color={colors.white} />
                </View>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.mediaGrid}>
              <FlatList
                data={media}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item, index) => item.uri || index}
                renderItem={({ item, index }) => (
                  <View
                    style={[styles.mediaItem, { backgroundColor: theme.card }]}
                  >
                    {previewLoading[item.uri] && (
                      <View style={styles.mediaLoading}>
                        <ActivityIndicator color={colors.blush} />
                      </View>
                    )}
                    <Image
                      source={{ uri: item.uri }}
                      style={styles.mediaImage}
                      onLoadEnd={() => markPreviewLoading(item.uri, false)}
                    />
                    <TouchableOpacity
                      style={[
                        styles.removeButton,
                        { backgroundColor: colors.error },
                      ]}
                      onPress={() => {
                        setMedia((prev) => prev.filter((_, i) => i !== index));
                      }}
                    >
                      <Feather name="x" size={14} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                )}
              />
              {media.length < 4 && (
                <TouchableOpacity
                  style={[
                    styles.addMediaItem,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                  onPress={pickMedia}
                >
                  <Feather name="plus" size={24} color={colors.blush} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Caption Input */}
        <View style={styles.section}>
          <View style={styles.captionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Caption
            </Text>
            <Text
              style={[
                styles.wordCount,
                wordCount > MAX_WORDS
                  ? { color: colors.error }
                  : { color: theme.subText },
              ]}
            >
              {wordCount}/{MAX_WORDS}
            </Text>
          </View>
          <View
            style={[
              styles.captionInputContainer,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <TextInput
              style={[styles.captionInput, { color: theme.text }]}
              placeholder="Write your caption here..."
              placeholderTextColor={theme.subText}
              value={text}
              onChangeText={setText}
              multiline
              maxLength={1500}
            />
          </View>
        </View>

        {/* Enhance Your Post */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Enhance Your Post
          </Text>
          <View style={styles.enhanceGrid}>
            <TouchableOpacity
              style={[styles.enhanceItem, { backgroundColor: theme.card }]}
              onPress={() => setHashtags(hashtags ? "" : "#auri #premium")}
            >
              <Ionicons name="pricetag-outline" size={22} color={colors.gold} />
              <Text style={[styles.enhanceLabel, { color: theme.text }]}>
                Hashtags
              </Text>
              <Text
                style={[styles.enhanceValue, { color: theme.subText }]}
                numberOfLines={1}
              >
                {hashtags || "Add tags"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.enhanceItem, { backgroundColor: theme.card }]}
              onPress={() => setLocation(location ? "" : "Add location")}
            >
              <Ionicons
                name="location-outline"
                size={22}
                color={colors.peach}
              />
              <Text style={[styles.enhanceLabel, { color: theme.text }]}>
                Location
              </Text>
              <Text
                style={[styles.enhanceValue, { color: theme.subText }]}
                numberOfLines={1}
              >
                {location || "Pin your spot"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.enhanceItem, { backgroundColor: theme.card }]}
              onPress={() =>
                setFilter(filter === "vintage" ? "none" : "vintage")
              }
            >
              <Ionicons
                name="color-palette-outline"
                size={22}
                color={colors.blush}
              />
              <Text style={[styles.enhanceLabel, { color: theme.text }]}>
                Filter
              </Text>
              <Text style={[styles.enhanceValue, { color: theme.subText }]}>
                {filter === "none" ? "None" : "Vintage"}
              </Text>
            </TouchableOpacity>

            {tab === "reel" && (
              <TouchableOpacity
                style={[styles.enhanceItem, { backgroundColor: theme.card }]}
                onPress={() => setMusic(music ? "" : "Select music")}
              >
                <Ionicons
                  name="musical-notes-outline"
                  size={22}
                  color={colors.teal}
                />
                <Text style={[styles.enhanceLabel, { color: theme.text }]}>
                  Music
                </Text>
                <Text
                  style={[styles.enhanceValue, { color: theme.subText }]}
                  numberOfLines={1}
                >
                  {music || "Add soundtrack"}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.enhanceItem, { backgroundColor: theme.card }]}
              onPress={() =>
                setTemplate(template === "carousel" ? "none" : "carousel")
              }
            >
              <Ionicons name="grid-outline" size={22} color={colors.gold} />
              <Text style={[styles.enhanceLabel, { color: theme.text }]}>
                Layout
              </Text>
              <Text style={[styles.enhanceValue, { color: theme.subText }]}>
                {template === "none" ? "Single" : "Carousel"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Warning */}
        {warning && (
          <View style={styles.warningContainer}>
            <Ionicons name="warning-outline" size={20} color={colors.warn} />
            <Text style={[styles.warningText, { color: colors.warn }]}>
              {warning}
            </Text>
          </View>
        )}

        {/* Publish Button */}
        <LinearGradient
          colors={gradients.warm}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.publishButtonGradient}
        >
          <TouchableOpacity
            style={styles.publishButton}
            onPress={handlePublish}
            disabled={!canPublish || publishing}
          >
            {publishing ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Text style={styles.publishText}>Publish</Text>
              </>
            )}
          </TouchableOpacity>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xl,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
  },
  cameraButton: {
    width: 44,
    height: 44,
    borderRadius: radii.chip,
    alignItems: "center",
    justifyContent: "center",
  },
  selectorsRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  selectorButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.chip,
  },
  selectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  selectorLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  selectorSubLabel: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  popupContainer: {
    width: width * 0.85,
    maxHeight: height * 0.7,
    backgroundColor: colors.white,
    borderRadius: radii.card,
    overflow: "hidden",
  },
  popupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  popupTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.slate800,
  },
  popupContent: {
    padding: spacing.lg,
  },
  popupItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.chip,
    marginBottom: spacing.xs,
  },
  popupItemText: {
    fontSize: 16,
    fontWeight: "500",
  },
  popupSectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    color: colors.slate500,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  popupGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  imeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  timeChipText: {
    fontSize: 14,
    fontWeight: "500",
  },
  section: {
    marginBottom: spacing.xl,
  },
  mediaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  optionalNote: {
    fontSize: 12,
  },
  mediaPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxl,
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: radii.chip,
  },
  mediaPlaceholderContent: {
    alignItems: "center",
    gap: spacing.sm,
  },
  placeholderTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  placeholderSubtext: {
    fontSize: 14,
  },
  addButtonContainer: {
    marginTop: spacing.lg,
  },
  addButton: {
    width: 56,
    height: 56,
    borderRadius: radii.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  mediaGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  mediaItem: {
    position: "relative",
    marginRight: spacing.sm,
  },
  mediaImage: {
    width: 80,
    height: 80,
    borderRadius: radii.lg,
  },
  mediaLoading: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  removeButton: {
    position: "absolute",
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  addMediaItem: {
    width: 80,
    height: 80,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  captionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  wordCount: {
    fontSize: 14,
    fontWeight: "500",
  },
  captionInputContainer: {
    borderWidth: 1,
    borderRadius: radii.chip,
    padding: spacing.md,
    minHeight: 120,
  },
  captionInput: {
    fontSize: 16,
    lineHeight: 24,
    textAlignVertical: "top",
  },
  enhanceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.md,
  },
  enhanceItem: {
    width: "47%",
    padding: spacing.lg,
    borderRadius: radii.chip,
    alignItems: "center",
    gap: spacing.sm,
  },
  enhanceLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  enhanceValue: {
    fontSize: 12,
    textAlign: "center",
  },
  warningContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(245, 166, 35, 0.1)",
    borderWidth: 1,
    borderColor: colors.warn,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: colors.warn,
  },
  publishButtonGradient: {
    borderRadius: radii.chip,
    overflow: "hidden",
    marginTop: spacing.lg,
  },
  publishButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  publishText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
});
