import React, { useState, useCallback, createContext, useContext } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';

// Layout Components
import { LayoutSocial } from './LayoutSocial';
import { LayoutImmersive } from './LayoutImmersive';
import { LayoutCompact } from './LayoutCompact';
import { LayoutPulse } from './LayoutPulse';
import { LayoutCanvas } from './LayoutCanvas';

// Theme
import { useAppTheme } from '../theme';
import { colors, spacing } from '../theme/tokens';

// Context for layout state
export const PremiumContext = createContext({
  currentLayout: 'social',
  setLayout: () => {},
  isSettingsOpen: false,
  openSettings: () => {},
  closeSettings: () => {},
});

// Layout options configuration
const LAYOUT_OPTIONS = [
  { id: 'default', name: 'Default', icon: 'layout', description: 'Standard Auri layout' },
  { id: 'social', name: 'Social Feed', icon: 'home', description: 'Clean social networking' },
  { id: 'immersive', name: 'Immersive', icon: 'maximize', description: 'Content-first experience' },
  { id: 'compact', name: 'Compact', icon: 'minimize-2', description: 'Information dense' },
  { id: 'pulse', name: 'Auri Pulse', icon: 'heart', description: 'Social activity focus' },
  { id: 'canvas', name: 'Canvas', icon: 'grid', description: 'Fully customizable' },
];

// Settings Modal Component
const LayoutSettingsModal = ({ visible, onClose, currentLayout, onLayoutSelect }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalContent, { backgroundColor: theme.card }]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Auri Premium</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
          </View>

          <Text style={[styles.modalSubtitle, { color: theme.subText }]}>
            Choose your layout experience
          </Text>

          <View style={styles.layoutGrid}>
            {LAYOUT_OPTIONS.map((option) => (
              <Pressable
                key={option.id}
                style={[
                  styles.layoutOption,
                  { backgroundColor: theme.background },
                  currentLayout === option.id && { borderColor: colors.peach, borderWidth: 2 }
                ]}
                onPress={() => onLayoutSelect(option.id)}
              >
                <View style={[styles.layoutIcon, { backgroundColor: theme.border }]}>
                  <Feather name={option.icon} size={24} color={currentLayout === option.id ? colors.peach : theme.text} />
                </View>
                <Text style={[styles.layoutName, { color: theme.text }]}>{option.name}</Text>
                <Text style={[styles.layoutDesc, { color: theme.subText }]}>{option.description}</Text>
                {currentLayout === option.id && (
                  <View style={[styles.activeBadge, { backgroundColor: colors.peach }]}>
                    <Feather name="check" size={12} color={colors.white} />
                  </View>
                )}
              </Pressable>
            ))}
          </View>

          <View style={styles.premiumNote}>
            <Feather name="zap" size={16} color={colors.peach} />
            <Text style={[styles.premiumText, { color: theme.subText }]}>
              Premium layouts unlock full customization
            </Text>
          </View>

          <Pressable
            style={[styles.closeButton, { backgroundColor: colors.peach }]}
            onPress={onClose}
          >
            <Text style={styles.closeButtonText}>Apply Layout</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// Main Premium Layout Provider
export const Premium = ({ children }) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const navigation = useNavigation();
  
  // Get user preference from Redux (or AsyncStorage in production)
  const currentUserId = useSelector((state) => state.auth.userId);
  const currentUser = useSelector((state) => state.users.byId[currentUserId]);
  
  // Layout state - default to 'default', premium users can change
  const [currentLayout, setCurrentLayout] = useState('default');
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  
  const handleLayoutSelect = useCallback((layoutId) => {
    setCurrentLayout(layoutId);
    // In production, save to user preferences in backend
    console.log(`Layout changed to: ${layoutId}`);
  }, []);

  // Render the appropriate layout
  const renderLayout = () => {
    switch (currentLayout) {
      case 'social':
        return <LayoutSocial onOpenSettings={openSettings} />;
      case 'immersive':
        return <LayoutImmersive onOpenSettings={openSettings} />;
      case 'compact':
        return <LayoutCompact onOpenSettings={openSettings} />;
      case 'pulse':
        return <LayoutPulse onOpenSettings={openSettings} />;
      case 'canvas':
        return <LayoutCanvas onOpenSettings={openSettings} />;
      case 'default':
      default:
        return children; // Use default layout
    }
  };

  const contextValue = {
    currentLayout,
    setLayout: handleLayoutSelect,
    isSettingsOpen,
    openSettings,
    closeSettings,
  };

  return (
    <PremiumContext.Provider value={contextValue}>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
        {renderLayout()}
      </SafeAreaView>

      {/* Settings Modal */}
      <LayoutSettingsModal
        visible={isSettingsOpen}
        onClose={closeSettings}
        currentLayout={currentLayout}
        onLayoutSelect={handleLayoutSelect}
      />
    </PremiumContext.Provider>
  );
};

// Export layouts for individual use
export { LayoutDefault } from './LayoutDefault';
export { LayoutSocial } from './LayoutSocial';
export { LayoutImmersive } from './LayoutImmersive';
export { LayoutCompact } from './LayoutCompact';
export { LayoutPulse } from './LayoutPulse';
export { LayoutCanvas } from './LayoutCanvas';

// Export context hook
export const usePremiumLayout = () => useContext(PremiumContext);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 14,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  layoutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.md,
    gap: spacing.md,
  },
  layoutOption: {
    width: '47%',
    borderRadius: 16,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  layoutIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  layoutName: {
    fontSize: 14,
    fontWeight: '600',
  },
  layoutDesc: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  activeBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  premiumText: {
    fontSize: 12,
  },
  closeButton: {
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default Premium;

