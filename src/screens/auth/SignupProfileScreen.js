import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useDispatch } from "react-redux";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Chip } from "../../components/Chip";
import { safeLogin, safeUpsertUserProfile, createFirstUserAccount, setActiveAccountId } from "../../lib/Auth";
import { account } from "../../lib/Appwrite";
import { useAppTheme } from "../../theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { Buffer } from "buffer";
import {
  storage,
  IDs,
  APPWRITE_BUCKET_ID,
  InputFile,
  Permission,
  Role,
  appwriteConfig,
} from "../../lib/Appwrite";
import { colors, spacing } from "../../theme/tokens";
import { validateAge } from "../../utils/validators";
import { signupComplete } from "../../store/slices/authSlice";
import { upsertUser } from "../../store/slices/usersSlice";
import { primeExperience } from "../../utils/prime";
const DEFAULT_AVATAR_URI = require("../../../assets/photos/blank_profile.png");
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
  if (!file) {
    return null;
  }

  if (file.raw) {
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
    if (typeof File !== "undefined" && file instanceof File) {
      return file;
    }

    ensureFilePolyfill();
    return new File([file], file.name, { type: file.type });
  }

  if (InputFile && typeof InputFile.fromFile === "function") {
    const normalized = file.uri.startsWith("file://")
      ? file.uri.replace("file://", "")
      : file.uri;

    return InputFile.fromFile(normalized, file.name);
  }

  const base64 = await FileSystem.readAsStringAsync(file.uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const buffer = Buffer.from(base64, "base64");

  if (InputFile && typeof InputFile.fromBuffer === "function") {
    return InputFile.fromBuffer(buffer, file.name);
  }

  ensureFilePolyfill();
  const bytes = Uint8Array.from(buffer);

  try {
    return new File([bytes], file.name, {
      type: file.type || "application/octet-stream",
    });
  } catch (error) {
    return null;
  }
};
const getAvatarCacheKey = (userId) => (userId ? `auri:avatar:${userId}` : null);

const uploadAvatarAsset = async ({ uri, userId, asset }) => {
  if (!uri || typeof uri !== "string") {
    return { url: null, fileId: null };
  }

  if (/^https?:\/\//i.test(uri)) {
    return { url: uri, fileId: null };
  }

  const pickedAsset = asset && typeof asset === "object" ? asset : null;
  const candidateUri =
    pickedAsset?.uri ||
    pickedAsset?.fileCopyUri ||
    pickedAsset?.localUri ||
    uri;

  let workingUri =
    typeof candidateUri === "string" && candidateUri.length
      ? candidateUri
      : uri;

  if (!workingUri.startsWith("file://")) {
    workingUri = `file://${workingUri.replace(/^\/+/, "")}`;
  }

  let fileInfo = await FileSystem.getInfoAsync(workingUri);
  if (!fileInfo?.exists && pickedAsset?.base64) {
    try {
      const cacheRoot =
        FileSystem.cacheDirectory || FileSystem.documentDirectory || "";
      if (cacheRoot) {
        const normalizedCacheRoot = cacheRoot.endsWith("/")
          ? cacheRoot
          : `${cacheRoot}/`;
        const fallbackName = `avatar-${userId || Date.now()}.jpg`;
        const fallbackPath = `${normalizedCacheRoot}${fallbackName}`;
        await FileSystem.writeAsStringAsync(fallbackPath, pickedAsset.base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        workingUri = fallbackPath.startsWith("file://")
          ? fallbackPath
          : `file://${fallbackPath.replace(/^\/+/, "")}`;
        fileInfo = await FileSystem.getInfoAsync(workingUri);
      }
    } catch (regenError) {
      console.warn("SignupProfile:avatar fallback regen failed", regenError);
    }
  }
  if (!fileInfo?.exists) {
    throw new Error("Selected avatar file does not exist.");
  }

  const fileNameGuess =
    pickedAsset?.fileName ||
    workingUri.split("?")[0].split("/").pop() ||
    `avatar-${Date.now()}.jpg`;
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

  const fileObject = {
    name: fileName,
    type: mimeType,
    size:
      fileInfo.size ?? pickedAsset?.fileSize ?? pickedAsset?.size ?? undefined,
    uri: workingUri,
  };

  const uploadSource = (await prepareUploadSource(fileObject)) || fileObject;
  if (!uploadSource) {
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
    uploadSource,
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
    console.warn("SignupProfile:avatar view fallback", viewError);
  }

  if (
    !fileUrl ||
    fileUrl === "[object Object]" ||
    fileUrl.startsWith("http") === false
  ) {
    fileUrl = fallbackUrl;
  }
  try {
    const parsed = new URL(fileUrl);
    if (!parsed.searchParams.has("project") && appwriteConfig.projectId) {
      parsed.searchParams.set("project", appwriteConfig.projectId);
    }
    if (
      endpointBase.includes("/v1") &&
      !parsed.pathname.includes("/v1/") &&
      parsed.href.includes("/storage/")
    ) {
      const normalizedBase = endpointBase;
      const rebuilt = `${normalizedBase}${storagePath}?${parsed.searchParams.toString()}`;
      fileUrl = rebuilt;
    } else {
      fileUrl = parsed.toString();
    }
  } catch (urlNormalizeError) {
    console.warn("SignupProfile:avatar url normalize", urlNormalizeError);
  }

  return { url: String(fileUrl || ""), fileId: uploadedFile.$id };
};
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

export const SignupProfileScreen = ({ navigation, route }) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const [name, setName] = useState("You");
  const [age, setAge] = useState("24");
  const [avatar, setAvatar] = useState(null);
  const [avatarAsset, setAvatarAsset] = useState(null);
  const [location, setLocation] = useState("Lisbon, PT");
  const [interests, setInterests] = useState([
    "Travel",
    "Photography",
    "Music",
  ]);
  const [mantra, setMantra] = useState("Staying close, softly.");
  const [status, setStatus] = useState("Available for cozy coffee chats.");
  const [donationLink, setDonationLink] = useState("");
  const [referral, setReferral] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [avatarPicking, setAvatarPicking] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  const handleGetLocation = async () => {
    setGettingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission denied");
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
        const locationString =
          city && country
            ? `${city}, ${country}`
            : `${city || country || "Unknown"}`;
        setLocation(locationString);
      }
    } catch (err) {
      setError("Unable to get location. Please enter manually.");
    } finally {
      setGettingLocation(false);
    }
  };

  const toggleInterest = (option) => {
    setInterests((prev) => {
      if (prev.includes(option)) {
        return prev.filter((item) => item !== option);
      }
      return [...prev, option];
    });
  };
  const handleAvatarPick = async () => {
    if (avatarPicking) {
      return;
    }
    setAvatarPicking(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        base64: true,
        copyToCacheDirectory: true,
      });

      if (
        result.canceled ||
        !Array.isArray(result.assets) ||
        !result.assets.length
      ) {
        return;
      }

      const pickedAsset = result.assets[0];
      let nextUri =
        typeof pickedAsset.uri === "string" ? pickedAsset.uri : null;
      let fileName =
        pickedAsset.fileName ||
        (nextUri ? nextUri.split("/").pop() : null) ||
        `avatar-${Date.now()}.jpg`;

      if (fileName && !/\.[a-z0-9]+$/i.test(fileName)) {
        fileName = `${fileName}.jpg`;
      }

      if (Platform.OS === "android" && nextUri) {
        const cacheRoot = FileSystem.cacheDirectory || "";
        const destination = `${cacheRoot}${fileName}`;
        try {
          await FileSystem.copyAsync({
            from: nextUri,
            to: destination,
          });
          nextUri = destination;
        } catch (copyError) {
          console.warn("SignupProfile:avatarCopy", copyError);
        }
      }

      if (!nextUri) {
        return;
      }

      const lowerFileName = (fileName || "").toLowerCase();
      const mimeType =
        pickedAsset.mimeType ||
        (lowerFileName.endsWith(".png")
          ? "image/png"
          : lowerFileName.endsWith(".webp")
          ? "image/webp"
          : "image/jpeg");

      setAvatar(nextUri);
      setAvatarAsset({
        uri: nextUri,
        fileCopyUri: nextUri,
        fileName,
        mimeType,
        fileSize: pickedAsset.fileSize ?? pickedAsset.size ?? null,
        base64: pickedAsset.base64 ?? null,
      });

      console.log("SignupProfile:avatar selected", {
        uri: nextUri,
        fileName,
        size: pickedAsset.fileSize ?? pickedAsset.size ?? null,
      });
    } catch (avatarPickError) {
      console.warn("SignupProfile:avatarPick", avatarPickError);
    } finally {
      setAvatarPicking(false);
    }
  };
  const handleFinish = async () => {
    const normalizeField = (value, limit, fallback = "") => {
      const candidate = typeof value === "string" ? value.trim() : "";
      const base =
        candidate || (typeof fallback === "string" ? fallback.trim() : "");
      if (!base) {
        return "";
      }
      return limit ? base.slice(0, limit) : base;
    };
    const normalizeLink = (value) => {
      const candidate = typeof value === "string" ? value.trim() : "";
      if (!candidate) {
        return "";
      }
      const limited = candidate.slice(0, 260);
      if (/^[a-z][a-z0-9+.-]*:/.test(limited)) {
        return limited;
      }
      if (/^[\w-]+(\.[\w-]+)+/i.test(limited)) {
        return `https://${limited}`;
      }
      return limited;
    };
    const ageError = validateAge(age);
    if (ageError) {
      setError(ageError);
      return;
    }
    const signupEmail = route?.params?.email;
    const signupPassword = route?.params?.password;
    if (!signupEmail || !signupPassword) {
      setError("Missing signup credentials. Please start over.");
      return;
    }
    const normalizedName = normalizeField(name, 255);
    if (!normalizedName) {
      setError("Please add your name.");
      return;
    }
    const trimmedInterests = Array.from(
      new Set(
        (interests || [])
          .map((item) => normalizeField(item, 60))
          .filter(Boolean)
      )
    ).slice(0, 20);
    if (trimmedInterests.length < 3) {
      setError("Pick at least three interests.");
      return;
    }
    const parsedAge = Number.parseInt(String(age), 10);
    if (!Number.isFinite(parsedAge)) {
      setError("Age must be a number.");
      return;
    }
    const sanitizedAge = Math.max(13, Math.min(parsedAge, 120));
    const normalizedCity = normalizeField(location, 100);
    const normalizedBio = normalizeField(mantra, 150);
    const normalizedStatus = normalizeField(status, 150);
    const normalizedDonationLink = normalizeLink(donationLink);
    const linksPayload =
      normalizedDonationLink.length > 0
        ? { donation: normalizedDonationLink }
        : { donation: "" };
    const avatarUriValue = normalizeField(
      typeof avatar === "string" ? avatar : "",
      2048,
      DEFAULT_AVATAR_URI
    );
    setError(null);
    setSaving(true);
    try {
      const user = await safeLogin(signupEmail, signupPassword);
      if (!user?.$id) {
        throw new Error("We could not load your account after signup.");
      }
      try {
        await account.updateName(normalizedName);
      } catch (updateError) {
        console.warn("Account name update failed", updateError);
      }
      let finalAvatarUri = avatarUriValue;
      let avatarStorageId = null;
      try {
        const looksRemote =
          typeof finalAvatarUri === "string" &&
          /^https?:\/\//i.test(finalAvatarUri);
        const isDataUri =
          typeof finalAvatarUri === "string" &&
          finalAvatarUri.startsWith("data:");
        if (avatar && !/^https?:\/\//i.test(avatar)) {
          try {
            const uploadResult = await uploadAvatarAsset({
              uri: avatar,
              userId: user.$id,
              asset: avatarAsset,
            });
            if (uploadResult?.url && typeof uploadResult.url === "string") {
              finalAvatarUri = uploadResult.url;
              avatarStorageId = uploadResult.fileId;
              setAvatar(finalAvatarUri); // 👈 ensures UI uses HTTPS URL
            }
          } catch (avatarError) {
            console.warn("Signup avatar upload failed", avatarError);
            finalAvatarUri = DEFAULT_AVATAR_URI;
          }
        } else {
          finalAvatarUri = avatar || DEFAULT_AVATAR_URI;
        }
      } catch (avatarError) {
        console.warn("Signup avatar upload failed", avatarError);
        finalAvatarUri = DEFAULT_AVATAR_URI;
      }
      if (!finalAvatarUri) {
        finalAvatarUri = DEFAULT_AVATAR_URI;
      }
      // Ensure avatarUri is always a string, not an object
      if (typeof finalAvatarUri === "object" && finalAvatarUri.url) {
        finalAvatarUri = finalAvatarUri.url;
      }
      const profileDoc = {
        userId: user.$id,
        name: normalizedName,
        email: user.email,
        avatarUri: finalAvatarUri,
        bio: normalizedBio,
        location: normalizedCity,
        city: normalizedCity,
        status: normalizedStatus,
        links: linksPayload,
        interests: trimmedInterests,
        age: sanitizedAge,
        active: true,
        archived: false,
      };
      if (avatarStorageId) {
        profileDoc.avatarStorageId = avatarStorageId;
      }
      if (typeof finalAvatarUri === "object") {
        // Extract a usable string if possible
        if (finalAvatarUri.url) {
          finalAvatarUri = String(finalAvatarUri.url);
        } else {
          finalAvatarUri = String(finalAvatarUri.uri || DEFAULT_AVATAR_URI);
        }
      }
      console.log("🧠 Avatar before save:", {
        type: typeof finalAvatarUri,
        value: finalAvatarUri,
      });
      const storedProfile = await safeUpsertUserProfile(user.$id, profileDoc);
      console.log("🧠 avatar final check:", finalAvatarUri);
      const resolvedAvatarUri =
        typeof storedProfile?.avatarUri === "string" &&
        storedProfile.avatarUri.trim().length > 0
          ? storedProfile.avatarUri.trim()
          : finalAvatarUri;
      if (
        !avatarStorageId &&
        typeof storedProfile?.avatarStorageId === "string" &&
        storedProfile.avatarStorageId.trim().length > 0
      ) {
        avatarStorageId = storedProfile.avatarStorageId.trim();
      }
      const profile = {
        id: user.$id,
        ...profileDoc,
        avatarUri: resolvedAvatarUri,
        followers: Array.isArray(storedProfile?.followers)
          ? storedProfile.followers
          : [],
        following: Array.isArray(storedProfile?.following)
          ? storedProfile.following
          : [],
      };
      primeExperience(dispatch, profile);
      dispatch(signupComplete({ userId: user.$id, profileComplete: true }));
      dispatch(
        upsertUser({
          id: user.$id,
          name: profile.name,
          email: profile.email,
          avatarUri: resolvedAvatarUri,
          avatarStorageId: avatarStorageId || profile.avatarStorageId,
          bio: profile.bio,
          location: profile.location,
          city: profile.city,
          status: profile.status,
          links: profile.links,
          interests: profile.interests,
          age: profile.age,
          followers: profile.followers,
          following: profile.following,
        })
      );
      const avatarCacheKey = getAvatarCacheKey(user.$id);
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
      if (resolvedAvatarUri && resolvedAvatarUri !== avatar) {
        setAvatar(resolvedAvatarUri);
        setAvatarAsset(null);
      }
      if (normalizedDonationLink !== donationLink) {
        setDonationLink(normalizedDonationLink);
      }

      // Create the first user account for this user
      try {
        console.log("Creating first user account for:", user.$id);
        const firstAccount = await createFirstUserAccount(user.$id, {
          name: normalizedName,
          email: user.email,
          avatarUri: resolvedAvatarUri,
        });
        
        // Set this as the active account in AsyncStorage
        await setActiveAccountId(firstAccount.$id);
        await AsyncStorage.setItem("@auri_active_account_id", firstAccount.$id);
        
        console.log("First user account created successfully:", firstAccount.$id);
      } catch (accountError) {
        console.error("CRITICAL: Failed to create first user account:", accountError);
        // This is critical - show error to user
        setError("Failed to create account. Please try again.");
        setSaving(false);
        return;
      }

      navigation.navigate("Tutorial");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
    } catch (err) {
      console.error("Signup profile error", err);
      const friendly =
        typeof err?.message === "string"
          ? err.message.replace("AppwriteException:", "").trim()
          : null;
      setError(friendly || "Error finishing signup. Please try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>
          Let people meet the real you
        </Text>
        <Pressable style={styles.avatar} onPress={handleAvatarPick}>
          {typeof avatar === "string" && avatar.trim().length > 0 ? (
            <Image source={{ uri: avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={{ color: theme.subText }}>Add avatar</Text>
          )}
        </Pressable>
        <Button
          title="Add Avatar"
          onPress={handleAvatarPick}
          loading={avatarPicking}
          variant="ghost"
          style={{ alignSelf: "center" }}
        />
        <Input label="Full Name" value={name} onChangeText={setName} />
        <Input
          label="Age"
          keyboardType="number-pad"
          value={age}
          onChangeText={setAge}
          error={error}
        />
        <View style={{ gap: spacing.sm }}>
          <Input label="Location" value={location} onChangeText={setLocation} />
          <Button
            title={
              gettingLocation
                ? "Getting location..."
                : "Set location automatically"
            }
            onPress={handleGetLocation}
            loading={gettingLocation}
            variant="ghost"
          />
        </View>
        <Input label="Bio" value={mantra} onChangeText={setMantra} />
        <Input
          label="Donation Link (optional)"
          value={donationLink}
          onChangeText={setDonationLink}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="https://paypal.me/aurisupport"
        />
        <Input
          label="One short interest"
          value={status}
          onChangeText={setStatus}
        />
        <Input
          label="Referral Code (optional)"
          value={referral}
          onChangeText={setReferral}
          placeholder="Enter a code"
        />
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Pick your interests
          </Text>
          <Text style={{ color: theme.subText, marginBottom: spacing.md }}>
            At least three so we can tune your feed.
          </Text>
          <View style={styles.chips}>
            {interestOptions.map((option) => (
              <Chip
                key={option}
                label={option}
                active={interests.includes(option)}
                onPress={() => toggleInterest(option)}
              />
            ))}
          </View>
        </View>
        <Text style={{ color: "tomato", fontSize: 13, textAlign: "center" }}>
          {error}
        </Text>
        <View style={{ marginTop: spacing.xxl }}>
          <Button title="Finish" onPress={handleFinish} loading={saving} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    gap: spacing.xxl,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.slate700,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.12)",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
});
