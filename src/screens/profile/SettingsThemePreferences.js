import React, { useState } from "react";
import {
  View,
  Text,
  Switch,
  Pressable,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../../theme";
import { spacing, colors } from "../../theme/tokens";
import {
  setTheme,
  toggleHaptics,
  toggleReduceMotion,
  toggleDataSaver,
  toggleShowStatusReels,
} from "../../store/slices/uiSlice";
import { styles } from "./SettingsScreen.styles";

const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "amoled", label: "AMOLED" },
  { value: "blush", label: "Blush" },
  { value: "mint", label: "Mint" },
];

// Memoized Row component - only re-renders if props change
const Row = React.memo(({ label, subtext, right, onPress, icon }) => {
  const [busy, setBusy] = useState(false);
  const theme = useAppTheme();

  const handlePress = async () => {
    if (busy) return;
    setBusy(true);
    try {
      onPress?.();
      await new Promise(res => setTimeout(res, 400));
    } finally {
      setBusy(false);
    }
  };

  const content = (
    <View style={styles.row}>
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, flex: 1 }}
      >
        {icon && <Feather name={icon} size={20} color={theme.text} />}
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
          {subtext ? (
            <Text style={[styles.rowSubtext, { color: theme.subText }]}>
              {subtext}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        {busy ? (
          <ActivityIndicator size="small" color={theme.text} />
        ) : (
          right
        )}
      </View>
    </View>
  );

  if (typeof onPress === "function") {
    return (
      <Pressable
        onPress={handlePress}
        disabled={busy}
        style={({ pressed }) => [styles.row, { opacity: pressed && !busy ? 0.7 : 1 }]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
});

Row.displayName = "Row";

// Memoized Section component
const Section = React.memo(({ title, children }) => {
  const theme = useAppTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {children}
    </View>
  );
});

Section.displayName = "Section";

// Theme switches component
const ThemeSwitches = React.memo(() => {
  const dispatch = useDispatch();
  const ui = useSelector((state) => state.ui);

  return (
    <Section title="Theme">
      {themes.map((option) => (
        <Row
          key={option.value}
          label={option.label}
          onPress={() => {
            dispatch(setTheme(option.value));
          }}
          right={
            <View pointerEvents="none">
              <Switch
                value={ui.theme === option.value}
                onValueChange={() => {}}
                disabled={true}
                trackColor={{ true: colors.peach }}
              />
            </View>
          }
        />
      ))}
    </Section>
  );
});

ThemeSwitches.displayName = "ThemeSwitches";



// Preference switches component
const PreferenceSwitches = React.memo(() => {
  const dispatch = useDispatch();
  const ui = useSelector((state) => state.ui);

  return (
    <Section title="Preferences">
      <Row
        label="Haptics"
        onPress={() => {
          dispatch(toggleHaptics());
        }}
        right={
          <View pointerEvents="none">
            <Switch
              value={ui.haptics}
              onValueChange={() => {}}
              disabled={true}
              trackColor={{ true: colors.peach }}
            />
          </View>
        }
        icon="smartphone"
      />
      <Row
        label="Reduce Motion"
        onPress={() => {
          dispatch(toggleReduceMotion());
        }}
        right={
          <View pointerEvents="none">
            <Switch
              value={ui.reduceMotion}
              onValueChange={() => {}}
              disabled={true}
              trackColor={{ true: colors.peach }}
            />
          </View>
        }
        icon="activity"
      />
      <Row
        label="Data Saver"
        onPress={() => {
          dispatch(toggleDataSaver());
        }}
        right={
          <View pointerEvents="none">
            <Switch
              value={ui.dataSaver}
              onValueChange={() => {}}
              disabled={true}
              trackColor={{ true: colors.peach }}
            />
          </View>
        }
        icon="wifi-off"
      />
      <Row
        label="Show stories in Reels"
        onPress={() => {
          dispatch(toggleShowStatusReels());
        }}
        right={
          <View pointerEvents="none">
            <Switch
              value={ui.showStatusReels}
              onValueChange={() => {}}
              disabled={true}
              trackColor={{ true: colors.peach }}
            />
          </View>
        }
        icon="film"
      />
    </Section>
  );
});

PreferenceSwitches.displayName = "PreferenceSwitches";

// Participation switches component
const ParticipationSwitches = React.memo(() => {
  const [auriGiveaways, setAuriGiveaways] = useState(true);
  const [showAndTell, setShowAndTell] = useState(false);
  const theme = useAppTheme();

  return (
    <Section title="Participation">
      <Row
        label="Auri Giveaways"
        onPress={() => setAuriGiveaways(!auriGiveaways)}
        right={
          <View pointerEvents="none">
            <Switch
              value={auriGiveaways}
              onValueChange={() => {}}
              disabled={true}
              trackColor={{ true: colors.peach }}
            />
          </View>
        }
        icon="gift"
      />
      <Row
        label="Show and Tell"
        onPress={() => setShowAndTell(!showAndTell)}
        right={
          <View pointerEvents="none">
            <Switch
              value={showAndTell}
              onValueChange={() => {}}
              disabled={true}
              trackColor={{ true: colors.peach }}
            />
          </View>
        }
        icon="star"
      />
      <TouchableOpacity
        style={[styles.secondaryButton, { borderColor: colors.peach, marginTop: spacing.md }]}
        onPress={() => Alert.alert("Learn about this", "Participation features allow you to engage with Auri's community events and sharing opportunities.")}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Learn about this
        </Text>
      </TouchableOpacity>
    </Section>
  );
});

ParticipationSwitches.displayName = "ParticipationSwitches";

export { ThemeSwitches, PreferenceSwitches, ParticipationSwitches, Row, Section };

