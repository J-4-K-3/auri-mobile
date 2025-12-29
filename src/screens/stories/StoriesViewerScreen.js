import * as Haptics from "expo-haptics";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Image,
  Animated,
  Pressable,
  PanResponder,
  TextInput,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Video } from "expo-av";
import { Feather } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { colors, spacing, radii } from "../../theme/tokens";
import { shouldAutoplay } from "../../utils/media";
import { addStoryView, isStoryExpired } from "../../store/slices/storiesSlice";

const { width, height } = Dimensions.get("window");
const STORY_DURATION = 6000;

const heartAsset = require("../../../assets/emojis/heart.png");

const ProgressBar = ({ fill }) => (
  <View style={styles.progressTrack}>
    <View
      style={[
        styles.progressFill,
        { width: `${Math.min(Math.max(fill, 0), 1) * 100}%` },
      ]}
    />
  </View>
);

export const StoriesViewerScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const { userId } = route.params ?? {};

  const storiesState = useSelector((state) => state.stories);
  const users = useSelector((state) => state.users.byId);
  const ui = useSelector((state) => state.ui);
  const auth = useSelector((state) => state.auth);
  const autoplay = shouldAutoplay(ui);

  const userStories = storiesState.byUser[userId];
  const items = userStories?.items || [];

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ignoreNextTap, setIgnoreNextTap] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const progressValueRef = useRef(0);
  const [, forceRender] = useState(0);

  const [liked, setLiked] = useState(false);
  const heartScale = useRef(new Animated.Value(1)).current;

  const [reply, setReply] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const activeItem = items[index];

  // Handle story expiration or missing data
  useEffect(() => {
    if (!activeItem || !activeItem.mediaUri || isStoryExpired(userStories)) {
      navigation.goBack();
    }
  }, [activeItem, userStories, navigation]);

  useEffect(() => {
    const sub = progress.addListener(({ value }) => {
      progressValueRef.current = value;
      forceRender(value);
    });
    return () => progress.removeListener(sub);
  }, [progress]);

  useEffect(() => {
    if (!activeItem || userId === auth.userId) return;
    dispatch(
      addStoryView({ userId, itemId: activeItem.id, viewerId: auth.userId })
    );
  }, [activeItem, auth.userId, dispatch, userId]);

  const goNext = useCallback(() => {
    if (index < items.length - 1) {
      setIndex((prev) => prev + 1);
    } else {
      navigation.goBack();
    }
  }, [index, items.length, navigation]);

  const goPrev = useCallback(() => {
    if (index > 0) {
      setIndex((prev) => prev - 1);
    }
  }, [index]);

  useEffect(() => {
    progress.stopAnimation();
    progress.setValue(0);
    progressValueRef.current = 0;
    if (paused) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: STORY_DURATION,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished && !paused) {
        goNext();
      }
    });
    return () => animation.stop();
  }, [index, paused, goNext, progress]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 30,
        onPanResponderRelease: (_, { dy }) => {
          if (dy > 80) navigation.goBack();
        },
      }),
    [navigation]
  );

  const handleTap = useCallback(
    (evt) => {
      if (ignoreNextTap) {
        setIgnoreNextTap(false);
        return;
      }
      const tapX = evt.nativeEvent.locationX;
      if (tapX < width / 2) goPrev();
      else goNext();
    },
    [goNext, goPrev, ignoreNextTap]
  );

  const handlePauseToggle = useCallback(
    (nextState) => {
      setPaused(nextState);
      if (nextState) progress.stopAnimation();
      else {
        const remaining = 1 - progressValueRef.current;
        Animated.timing(progress, {
          toValue: 1,
          duration: remaining * STORY_DURATION,
          useNativeDriver: false,
        }).start(({ finished }) => {
          if (finished) goNext();
        });
      }
    },
    [goNext, progress]
  );

  // heart animation
  const toggleLike = useCallback(() => {
    setLiked((v) => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.timing(heartScale, {
        toValue: 1.35,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.spring(heartScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
    // TODO: dispatch like event to backend
  }, [heartScale]);

  const handleDownload = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // placeholder: implement download logic (save to camera roll or share)
  }, [activeItem]);

  const handleSendReply = useCallback(() => {
    if (!reply.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // placeholder: send reply to backend / DM
    setReply("");
    Keyboard.dismiss();
  }, [reply]);

  const author = users[userId];
  const progressValues = items.map((_, itemIndex) => {
    if (itemIndex < index) return 1;
    if (itemIndex === index) return progressValueRef.current;
    return 0;
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container} {...panResponder.panHandlers}>
        {/* Top progress */}
        <View style={styles.progressRow}>
          {progressValues.map((fill, idx) => (
            <ProgressBar key={items[idx]?.id ?? idx} fill={fill} />
          ))}
        </View>

        {/* Media */}
        <View style={styles.mediaContainer}>
          {activeItem?.mediaType === "video" ? (
            <Video
              source={{ uri: activeItem.mediaUri }}
              style={styles.media}
              shouldPlay={!paused && autoplay}
              isMuted={ui.dataSaver}
              resizeMode="cover"
            />
          ) : (
            <Image
              source={{ uri: activeItem?.mediaUri }}
              style={styles.media}
              resizeMode="cover"
            />
          )}

          {/* Left / Right tap zones */}
          <Pressable
            style={styles.tapLeft}
            onPress={goPrev}
            onLongPress={() => handlePauseToggle(true)}
            onPressOut={() => handlePauseToggle(false)}
          />
          <Pressable
            style={styles.tapRight}
            onPress={goNext}
            onLongPress={() => handlePauseToggle(true)}
            onPressOut={() => handlePauseToggle(false)}
          />

          {/* Pause indicator */}
          <View style={[styles.pauseIndicator, { opacity: paused ? 1 : 0 }]}>
            <Feather name="pause" size={46} color="#fff" />
          </View>
        </View>

        {/* Top author + actions */}
        <View style={styles.overlayTop}>
          <View style={styles.authorRow}>
            <View style={styles.avatarContainer}>
              <Image
                source={{ uri: author?.avatarUri }}
                style={styles.avatar}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.authorName}>{author?.name ?? "Friend"}</Text>
              <Text style={styles.authorMeta}>2h ago</Text>
            </View>

            <View style={styles.topActions}>

              <Pressable
                style={styles.actionButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setIgnoreNextTap(true);
                  navigation.goBack();
                }}
              >
                <Feather name="x" size={18} color="#fff" />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Bottom panel */}
        <View style={styles.bottomPanel}>
          <View style={styles.leftControls}>
            <Pressable onPress={toggleLike} style={styles.actionButton}>
              <Feather name="heart" size={18} color="white" />
            </Pressable>
            <Pressable style={styles.actionButton} onPress={handleDownload}>
                <Feather name="download" size={18} color="#fff" />
              </Pressable>
          </View>

          {/* Reply input area */}
          <View style={styles.replyRow}>
            <TextInput
              value={reply}
              onChangeText={(t) => {
                setReply(t);
                setIsTyping(!!t);
              }}
              style={styles.replyInput}
              placeholder="Reply to story..."
              placeholderTextColor="rgba(255,255,255,0.6)"
              returnKeyType="send"
              onSubmitEditing={handleSendReply}
              maxLength={200}
            />
            <Pressable
              style={[
                styles.sendButton,
                isTyping ? styles.sendButtonActive : null,
              ]}
              onPress={handleSendReply}
            >
              <Feather name="send" size={18} color="#fff" />
            </Pressable>
          </View>
        </View>

        {/* invisible fullscreen tap handler */}
        <Pressable
          style={styles.fullscreenTouch}
          onPress={handleTap}
          onLongPress={() => handlePauseToggle(true)}
          onPressOut={() => handlePauseToggle(false)}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "rgba(12,14,18,1)" },
  container: { flex: 1 },

  /* media */
  mediaContainer: { flex: 1, justifyContent: "center" },
  media: { width, height },

  tapLeft: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: width / 2,
  },
  tapRight: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: width / 2,
  },

  pauseIndicator: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: [{ translateX: -28 }, { translateY: -28 }],
    zIndex: 5,
    backgroundColor: "rgba(0,0,0,0.55)",
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },

  /* top */
  progressRow: {
    position: "absolute",
    top: spacing.xs,
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: "row",
    gap: spacing.xs,
    zIndex: 10,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: "#ff3366",
  },

  overlayTop: {
    position: "absolute",
    top: spacing.xl,
    left: spacing.md, //lg
    right: spacing.md,
    borderRadius: radii.xl,
    zIndex: 9,
  },
  authorRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatarContainer: {
    borderRadius: 22,
    padding: 2,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  authorName: { color: "#fff", fontWeight: "700", fontSize: 16 },
  authorMeta: { color: "rgba(255,255,255,0.7)", fontSize: 12 },
  topActions: { flexDirection: "row", gap: 8 },
  actionButton: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* bottom panel */
  bottomPanel: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.sm,
    zIndex: 9,
    gap: spacing.md,
  },

  leftControls: { flexDirection: "row", alignItems: "center", gap: 12 },

  replyRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 8,
  },
  replyInput: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: "#fff",
    fontSize: 14,
  },
  sendButton: {
    marginLeft: 6,
    padding: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  sendButtonActive: {
    backgroundColor: "#ff3366",
  },

  fullscreenTouch: { ...StyleSheet.absoluteFillObject },
});

export default StoriesViewerScreen;
