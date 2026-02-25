import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Alert,
  Share,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useDispatch, useSelector } from "react-redux";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Input } from "../../components/Input";
import { Chip } from "../../components/Chip";
import { Button } from "../../components/Button";
import { useAppTheme } from "../../theme";
import { spacing } from "../../theme/tokens";
import { upsertUser } from "../../store/slices/usersSlice";
import { safeUpsertUserProfile } from "../../lib/Auth";
import { fetchUserById } from "../../lib/usersApi";
import {
  storage,
  IDs,
  APPWRITE_BUCKET_ID,
  InputFile,
  Permission,
  Role,
  appwriteConfig,
} from "../../lib/Appwrite";
import * as FileSystem from "expo-file-system/legacy";
import { Buffer } from "buffer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";

const interestOptions = [
  "Travel",
  "Food",
  "Photography",
  "Music",
  "Wellness",
  "Fashion",
  "Tech",
  "Outdoors",
  "Art",
  "Gaming",
  "Books",
  "Film",
  "Fitness",
];

const normalizeLinkValue = (value) => {
  if (typeof value !== "string") {
    return "";
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  const limited = trimmed.slice(0, 260);
  if (/^[a-z][a-z0-9+.-]*:/.test(limited)) {
    return limited;
  }
  if (/^[\w-]+(\.[\w-]+)+/i.test(limited)) {
    return `https://${limited}`;
  }
  return limited;
};

const getAvatarCacheKey = (userId) => (userId ? `auri:avatar:${userId}` : null);

const extractNormalizedLinks = (source) => {
  if (!source) {
    return undefined;
  }

  let working = source;
  if (typeof source === "string") {
    const trimmed = source.trim();
    if (!trimmed) {
      return {};
    }
    try {
      working = JSON.parse(trimmed);
    } catch {
      const single = normalizeLinkValue(trimmed);
      return single ? { donation: single } : {};
    }
  }

  if (typeof working !== "object") {
    return undefined;
  }

  const normalized = {};
  const hasWebsiteKey = Object.prototype.hasOwnProperty.call(
    working,
    "website"
  );
  const website = normalizeLinkValue(working.website);
  if (website) {
    normalized.website = website;
  } else if (hasWebsiteKey) {
    normalized.website = "";
  }

  const hasDonationKey = Object.prototype.hasOwnProperty.call(
    working,
    "donation"
  );
  const donation = normalizeLinkValue(working.donation);
  if (donation) {
    normalized.donation = donation;
  } else if (hasDonationKey) {
    normalized.donation = "";
  }

  const knownKeys = ["website", "donation"].some((key) =>
    Object.prototype.hasOwnProperty.call(working, key)
  );

  if (Object.keys(normalized).length === 0 && !knownKeys) {
    return undefined;
  }

  return normalized;
};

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

const prepareUploadSource = async (file) => {
  if (!file) return null;

  const safeName = file.name || `auri-avatar-${Date.now()}.jpg`;
  const mimeType = file.type || "image/jpeg";
  let base64Data = file.base64 || null;

  // Try reading from file if no base64 provided
  if (!base64Data && file.uri) {
    try {
      base64Data = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
    } catch (err) {
      console.warn("prepareUploadSource readAsStringAsync", err);
    }
  }

  if (!base64Data) {
    console.warn("prepareUploadSource no base64 found");
    return null;
  }

  // ✅ Safe for React Native / Expo
  if (InputFile && typeof InputFile.fromBase64 === "function") {
    try {
      return await InputFile.fromBase64(base64Data, safeName, mimeType);
    } catch (error) {
      console.warn("prepareUploadSource fromBase64", error);
      return null;
    }
  }

  return null;
};

const uploadAvatarAsset = async ({ uri, userId, asset }) => {
  if (!uri || typeof uri !== "string") {
    return { url: null, fileId: null };
  }

  if (/^https?:\/\//i.test(uri)) {
    return { url: uri, fileId: null };
  }

  const pickedAsset = asset && typeof asset === "object" ? asset : null;
  const candidateUri =
    pickedAsset?.fileCopyUri ||
    pickedAsset?.uri ||
    pickedAsset?.localUri ||
    uri;

  let workingUri =
    typeof candidateUri === "string" && candidateUri.length
      ? candidateUri
      : uri;

  const ensureFileInfo = async (target) => {
    if (!target || typeof target !== "string") {
      return null;
    }

    try {
      return await FileSystem.getInfoAsync(target);
    } catch (infoError) {
      console.warn("EditProfile:avatar file info", infoError);
      return null;
    }
  };

  let fileInfo = await ensureFileInfo(workingUri);

  if (
    (!fileInfo || !fileInfo.exists) &&
    pickedAsset?.uri &&
    pickedAsset.uri !== workingUri
  ) {
    fileInfo = await ensureFileInfo(pickedAsset.uri);
    if (fileInfo?.exists) {
      workingUri = pickedAsset.uri;
    }
  }

  if (
    typeof workingUri === "string" &&
    (workingUri.startsWith("content://") ||
      workingUri.startsWith("ph://") ||
      workingUri.startsWith("assets-library://"))
  ) {
    const cacheRoot =
      FileSystem.cacheDirectory || FileSystem.documentDirectory || null;
    if (cacheRoot) {
      const normalizedRoot = cacheRoot.endsWith("/")
        ? cacheRoot
        : `${cacheRoot}/`;
      const fallbackName =
        pickedAsset?.fileName ||
        uri.split("?")[0].split("/").pop() ||
        `avatar-${Date.now()}`;
      const destination = `${normalizedRoot}auri-${fallbackName}`;
      try {
        await FileSystem.copyAsync({ from: workingUri, to: destination });
        const copiedInfo = await ensureFileInfo(destination);
        if (copiedInfo?.exists) {
          workingUri = destination;
          fileInfo = copiedInfo;
        }
      } catch (copyError) {
        console.warn("EditProfile:avatar cache copy", copyError);
      }
    }
  }

  const base64Payload =
    typeof pickedAsset?.base64 === "string" && pickedAsset.base64.length > 0
      ? pickedAsset.base64
      : null;

  console.log("EditProfile:uploadAvatarAsset start", {
    workingUri,
    fileInfoExists: Boolean(fileInfo?.exists),
    fileSize:
      fileInfo?.size ?? pickedAsset?.fileSize ?? pickedAsset?.size ?? null,
    hasInlineBase64: Boolean(base64Payload),
  });

  // If we have base64 payload, we can proceed even if file doesn't exist
  if ((!fileInfo || !fileInfo.exists) && !base64Payload) {
    throw new Error("Selected avatar file does not exist.");
  }

  const fileNameGuess =
    pickedAsset?.fileName ||
    (typeof workingUri === "string"
      ? workingUri.split("?")[0].split("/").pop()
      : null) ||
    uri.split("?")[0].split("/").pop() ||
    `avatar-${Date.now()}`;

  const extension = (fileNameGuess.split(".").pop() || "jpg").toLowerCase();
  const fileName = fileNameGuess.includes(".")
    ? fileNameGuess
    : `${fileNameGuess}.${extension}`;

  const mimeType =
    pickedAsset?.mimeType ||
    (extension === "png"
      ? "image/png"
      : extension === "webp"
      ? "image/webp"
      : "image/jpeg");

  let uploadSource = null;
  let inputFilePayload = null;

  try {
    // Try to use inline base64 first (from image picker)
    let fileBase64 = base64Payload;

    // If no inline base64, try reading from file
    if (!fileBase64 && fileInfo?.exists) {
      try {
        fileBase64 = await FileSystem.readAsStringAsync(workingUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
      } catch (readError) {
        console.warn("EditProfile:avatar file read fallback", readError);
      }
    }

    if (!fileBase64 || !fileBase64.length) {
      throw new Error("Missing base64 payload");
    }

    uploadSource = {
      name: fileName,
      type: mimeType,
      size: fileInfo?.size ?? pickedAsset?.fileSize ?? pickedAsset?.size ?? 0,
      base64: fileBase64,
    };
    console.log("EditProfile:avatar base64 length", uploadSource.base64.length);

    if (InputFile && typeof InputFile.fromBase64 === "function") {
      try {
        inputFilePayload = await InputFile.fromBase64(
          uploadSource.base64,
          uploadSource.name,
          uploadSource.type
        );
      } catch (base64CreateError) {
        console.warn(
          "EditProfile:avatar base64 preparation",
          base64CreateError
        );
      }
    }
  } catch (base64ReadError) {
    console.warn("EditProfile:avatar base64 read", base64ReadError);
  }

  if (!inputFilePayload) {
    uploadSource = await prepareUploadSource({
      uri: workingUri,
      name: fileName,
      type: mimeType,
      size:
        fileInfo?.size ??
        pickedAsset?.fileSize ??
        pickedAsset?.size ??
        undefined,
      base64: base64Payload,
      candidateUris: [
        workingUri,
        pickedAsset?.fileCopyUri,
        pickedAsset?.uri,
        pickedAsset?.localUri,
        uri,
      ].filter(Boolean),
    });

    // Fallback to file object if prepareUploadSource returns null
    if (!uploadSource) {
      uploadSource = {
        name: fileName,
        type: mimeType,
        size:
          fileInfo?.size ??
          pickedAsset?.fileSize ??
          pickedAsset?.size ??
          undefined,
        uri: workingUri,
      };
      console.log("EditProfile:avatar using fallback file object", {
        name: uploadSource.name,
        type: uploadSource.type,
      });
    }

    if (
      InputFile &&
      typeof InputFile.fromBase64 === "function" &&
      uploadSource?.base64 &&
      uploadSource.base64.length
    ) {
      try {
        inputFilePayload = await InputFile.fromBase64(
          uploadSource.base64,
          uploadSource.name || fileName,
          uploadSource.type || mimeType
        );
      } catch (fallbackBase64Error) {
        console.warn("EditProfile:avatar base64 fallback", fallbackBase64Error);
      }
    }

    if (!inputFilePayload) {
      console.warn(
        "EditProfile:avatar unable to derive input payload from fallback"
      );
      inputFilePayload = uploadSource;
    }
  }

  if (!inputFilePayload) {
    console.warn("EditProfile:avatar final payload missing", {
      attemptedBase64: Boolean(uploadSource?.base64),
      workingUri,
    });
    throw new Error("Unable to prepare avatar for upload.");
  }

  const permissions = [
    Permission.read(Role.any()),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ];

  const uploadedFile = await storage.createFile(
    APPWRITE_BUCKET_ID,
    IDs.unique(),
    inputFilePayload,
    permissions
  );

  const endpointBase =
    typeof appwriteConfig?.endpoint === "string"
      ? appwriteConfig.endpoint.replace(/\/$/, "")
      : "https://cloud.appwrite.io/v1";
  const storagePath = `/storage/buckets/${APPWRITE_BUCKET_ID}/files/${uploadedFile.$id}/view`;
  const fallbackUrl = `${endpointBase}${storagePath}?project=${appwriteConfig.projectId}`;

  let fileUrl = "";
  try {
    const result = storage.getFileView(APPWRITE_BUCKET_ID, uploadedFile.$id);
    if (typeof result === "string") {
      fileUrl = result;
    } else if (result?.href) {
      fileUrl = result.href;
    } else if (typeof result?.toString === "function") {
      const stringified = result.toString();
      if (stringified && stringified !== "[object Object]") {
        fileUrl = stringified;
      }
    }
  } catch (viewError) {
    console.warn("EditProfile:avatar view fallback", viewError);
  }

  if (
    !fileUrl ||
    fileUrl === "[object Object]" ||
    !/^https?:\/\//i.test(fileUrl)
  ) {
    fileUrl = fallbackUrl;
  }

  return { url: String(fileUrl || ""), fileId: uploadedFile.$id };
};

const defaultProfile = {
  id: null,
  name: "",
  location: "",
  status: "",
  bio: "",
  avatarUri: null,
  interests: [],
};

export const EditProfileScreen = ({ navigation }) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const authUserId = useSelector((state) => state.auth.userId);
  const storedUser = useSelector((state) =>
    authUserId ? state.users.byId[authUserId] : null
  );

  const user = useMemo(
    () => ({ ...defaultProfile, ...storedUser, id: authUserId }),
    [storedUser, authUserId]
  );

  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [location, setLocation] = useState(user.location);
  const [status, setStatus] = useState(user.status);
  const [avatarUri, setAvatarUri] = useState(user.avatarUri);
  const [avatarAsset, setAvatarAsset] = useState(null);
  const [interests, setInterests] = useState(user.interests ?? []);
  const [saving, setSaving] = useState(false);
  const [avatarDirty, setAvatarDirty] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [links, setLinks] = useState(() => {
    const initial = extractNormalizedLinks(user.links);
    return {
      website: initial?.website ?? user.links?.website ?? "",
      donation: initial?.donation ?? user.links?.donation ?? "",
    };
  });

  const handleGetLocation = async () => {
    setGettingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location permission denied");
        setGettingLocation(false);
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = currentLocation.coords;

      // Reverse geocode to get city/country
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (reverseGeocode && reverseGeocode.length > 0) {
        const { city, country } = reverseGeocode[0];
        const locationString = city && country ? `${city}, ${country}` : `${city || country || "Unknown"}`;
        setLocation(locationString);
      }
    } catch (err) {
      Alert.alert("Unable to get location. Please enter manually.");
    } finally {
      setGettingLocation(false);
    }
  };

  useEffect(() => {
    setName(user.name ?? "");
    setBio(user.bio ?? "");
    setLocation(user.location ?? "");
    setStatus(user.status ?? "");
    const normalizedLinks = extractNormalizedLinks(user.links);
    setLinks({
      website: normalizedLinks?.website ?? user.links?.website ?? "",
      donation: normalizedLinks?.donation ?? user.links?.donation ?? "",
    });
    if (!avatarDirty) {
      setAvatarUri(user.avatarUri ?? null);
      setAvatarAsset(null);
    }
    setInterests(Array.isArray(user.interests) ? user.interests : []);
  }, [user.name, user.bio, user.location, user.status, user.avatarUri, user.interests, user.links, avatarDirty]);

  const toggleInterest = (interest) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  };

  const handleAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      base64: true,
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets?.length) {
      const picked = result.assets[0];
      setAvatarUri(picked?.uri ?? null);
      setAvatarAsset(
        picked
          ? {
              ...picked,
              fileCopyUri: picked.fileCopyUri ?? picked.uri ?? null,
            }
          : null
      );
      setAvatarDirty(Boolean(picked?.uri));
    }
  };

  const handleSave = async () => {
    if (!authUserId) {
      Alert.alert("Unable to save", "Please sign in again and retry.");
      return;
    }

    setSaving(true);

    try {
      let resolvedAvatarUri = avatarUri;
      let resolvedAvatarStorageId = user.avatarStorageId ?? null;

      if (avatarDirty && avatarUri) {
        const uploadResult = await uploadAvatarAsset({
          uri: avatarUri,
          userId: authUserId,
          asset: avatarAsset,
        });
        if (!uploadResult?.url) {
          throw new Error("We couldn't upload your avatar. Please try again.");
        }
        resolvedAvatarUri = uploadResult.url;
        resolvedAvatarStorageId =
          uploadResult.fileId ?? resolvedAvatarStorageId;
        setAvatarUri(resolvedAvatarUri);
        setAvatarAsset(null);
        setAvatarDirty(false);
      }

      const normalizedLinks = extractNormalizedLinks(links) ?? {};
      const payload = {
        ...user,
        id: authUserId,
        name: name.trim() || user.email || "Auri Friend",
        bio: bio.trim(),
        location: location.trim(),
        status: status.trim(),
        avatarUri: resolvedAvatarUri,
        avatarStorageId: resolvedAvatarStorageId ?? undefined,
        interests,
        links: normalizedLinks,
      };

      dispatch(upsertUser(payload));
      await safeUpsertUserProfile(authUserId, payload);

      // Cache avatar if it's a remote URL
      const avatarCacheKey = getAvatarCacheKey(authUserId);
      if (
        avatarCacheKey &&
        resolvedAvatarUri &&
        /^https?:\/\//i.test(resolvedAvatarUri)
      ) {
        AsyncStorage.setItem(avatarCacheKey, resolvedAvatarUri).catch(
          (cacheError) => {
            console.warn("Unable to cache avatar locally", cacheError);
          }
        );
      } else if (avatarCacheKey) {
        AsyncStorage.removeItem(avatarCacheKey).catch(() => undefined);
      }

      const refreshedProfile = await fetchUserById(authUserId).catch(
        (fetchError) => {
          console.warn("EditProfile:refresh fallback", fetchError);
          return null;
        }
      );
      if (refreshedProfile) {
        dispatch(
          upsertUser({
            ...refreshedProfile,
            id: authUserId,
          })
        );
        if (refreshedProfile.avatarUri) {
          setAvatarUri(refreshedProfile.avatarUri);
          setAvatarAsset(null);
          setAvatarDirty(false);
        }
        setLinks({
          website: normalizedLinks.website ?? "",
          donation: normalizedLinks.donation ?? "",
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
      navigation.goBack();
    } catch (error) {
      console.error("EditProfile:save", error);
      Alert.alert(
        "Save failed",
        error?.message ?? "We couldn't save your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']}>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.container}
      >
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
            Edit Profile
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <Pressable 
          style={[styles.avatar, { opacity: 0.75 }]} 
          onPress={handleAvatar}
        >
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : (
            <Text style={{ color: theme.subText }}>Tap to add avatar</Text>
          )}
        </Pressable>

        <Button 
          title="Update Avatar" 
          onPress={handleAvatar} 
          variant="ghost"
        />

        <Input label="Name" value={name} onChangeText={setName} />
        <View style={{ gap: spacing.sm }}>
          <Input label="Location" value={location} onChangeText={setLocation} />
          <Button
            title={gettingLocation ? "Getting location..." : "Set location automatically"}
            onPress={handleGetLocation}
            loading={gettingLocation}
            variant="ghost"
          />
        </View>
        <Input label="Quick Bio" value={status} onChangeText={setStatus} />
        <Input
          label="Bio"
          value={bio}
          onChangeText={setBio}
          multiline
          style={{ minHeight: 100 }}
        />
        <Input
          label="Website or Social Link"
          value={links.website}
          onChangeText={(v) => setLinks({ ...links, website: v })}
          placeholder="https://example.com"
        />
        <Input
          label="Donation Link"
          value={links.donation}
          onChangeText={(v) => setLinks({ ...links, donation: v })}
          placeholder="https://example.com"
        />

        <View style={{ gap: spacing.sm }}>
          <Text style={{ color: theme.text, fontWeight: "600" }}>
            Interests
          </Text>
          <View style={styles.chips}>
            {interestOptions.map((interest) => (
              <Chip
                key={interest}
                label={interest}
                active={interests.includes(interest)}
                onPress={() => toggleInterest(interest)}
              />
            ))}
          </View>
        </View>

        <Button
          title={saving ? "Saving..." : "Save changes"}
          onPress={handleSave}
          disabled={saving}
          loading={saving}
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
  },
  headerSpacer: {
    width: 36,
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
  avatar: {
    width: 120,
    height: 120,
    alignSelf: "center",
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
});
