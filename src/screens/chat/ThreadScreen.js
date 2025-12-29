import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Image, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useDispatch, useSelector } from 'react-redux';
import { Input } from '../../components/Input';
import { useAppTheme } from '../../theme';
import { spacing, colors, gradients } from '../../theme/tokens';
import { sendMessage, updateMessageStatus, setTyping } from '../../store/slices/chatSlice';
import { timeAgo } from '../../utils/time';

const GROUP_RADIUS = 18;

export const ThreadScreen = ({ route, navigation }) => {
  const { chatId } = route.params;
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const chat = useSelector((state) => state.chat);
  const users = useSelector((state) => state.users.byId);
  const [text, setText] = useState('');

  const messages = chat.messagesByChatId[chatId] ?? [];
  const chatMeta = chat.chats.find((item) => item.id === chatId);
  const partnerId = chatMeta?.participants.find((id) => id !== 'you');
  const partner = users[partnerId];
  const typing = chat.typing?.[chatId];

  const groupedMessages = useMemo(() => {
    const groups = [];
    messages.forEach((message) => {
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.author === message.fromId) {
        lastGroup.items.push(message);
      } else {
        groups.push({ author: message.fromId, items: [message] });
      }
    });
    return groups;
  }, [messages]);

  const handleSendMessage = (payloadOverrides = {}) => {
    const content = payloadOverrides.payload ?? text.trim();
    if (!content) return;
    const payload = {
      chatId,
      fromId: 'you',
      toId: partnerId,
      kind: payloadOverrides.kind ?? 'text',
      payload: content,
      attachments: payloadOverrides.attachments,
    };
    const result = dispatch(sendMessage(payload));
    const messageId = result.payload.message.id;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setText('');
    dispatch(setTyping({ chatId, isTyping: false }));
    setTimeout(() => {
      dispatch(updateMessageStatus({ chatId, messageId, status: 'read' }));
    }, 600);
  };

  const handleTyping = (value) => {
    setText(value);
    dispatch(setTyping({ chatId, isTyping: Boolean(value) }));
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images });
    if (!result.canceled) {
      const asset = result.assets[0];
      handleSendMessage({ kind: 'image', payload: asset.uri, attachments: [asset.uri] });
    }
  };

  const handleSendGif = () => {
    const preset = 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExb2Y5aHB0eHRoZzNsM3BhZWRlbTl2b2VrdGJ0ZGU1eDkwZHJhazFmdiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/Y4pAQv58ETJgRwoLxj/giphy.gif';
    handleSendMessage({ kind: 'gif', payload: preset, attachments: [preset] });
  };

  const renderGroup = ({ item: group }) => {
    const mine = group.author === 'you';
    const bubbleBackground = mine ? gradients.warm : [theme.card, theme.card];
    const textColor = mine ? '#fff' : theme.text;
    const groupTimestamp = timeAgo(group.items[group.items.length - 1].createdAt);

    return (
      <View style={[styles.groupRow, { justifyContent: mine ? 'flex-end' : 'flex-start' }]}> 
        <View style={styles.groupBubbleWrapper}>
          {group.items.map((message, idx) => (
            <View
              key={message.id}
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                marginBottom: idx === group.items.length - 1 ? spacing.xs : spacing.xs / 2,
              }}
            >
              {bubbleBackground ? (
                <LinearGradient
                  colors={bubbleBackground}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.bubble, mine && styles.bubbleMine]}
                >
                  {message.kind === 'image' || message.kind === 'gif' ? (
                    <Image source={{ uri: message.payload }} style={styles.attachment} />
                  ) : (
                    <Text style={{ color: textColor }}>{message.payload}</Text>
                  )}
                </LinearGradient>
              ) : (
                <View style={[styles.bubble, { backgroundColor: theme.card }]}> 
                  {message.kind === 'image' || message.kind === 'gif' ? (
                    <Image source={{ uri: message.payload }} style={styles.attachment} />
                  ) : (
                    <Text style={{ color: theme.text }}>{message.payload}</Text>
                  )}
                </View>
              )}
            </View>
          ))}
          <Text style={[styles.groupTimestamp, { color: theme.subText }]}>{groupTimestamp}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={navigation.goBack} style={styles.headerIcon}>
            <Feather name="chevron-left" size={24} color={theme.text} />
          </Pressable>
          <View style={styles.headerCenter}>
            {partner?.avatarUri ? (
   <Image
     source={{ uri: partner.avatarUri }}
     style={{ width: 36, height: 36, borderRadius: 18, marginRight: 8 }}
   />
 ) : (
   <View
     style={{
       width: 36,
       height: 36,
       borderRadius: 18,
       backgroundColor: colors.slate800,
       marginRight: 8,
     }}
   />
 )}
            <View>
              <Text style={[styles.headerName, { color: theme.text }]}>{partner?.name ?? 'Friend'}</Text>
              <Text style={[styles.headerStatus, { color: theme.subText }]}>{typing ? 'typing…' : 'Online'}</Text>
            </View>
          </View>
          <View style={styles.headerTrailing}>
            <Feather name="phone" size={20} color={theme.text} />
            <Feather name="video" size={20} color={theme.text} />
          </View>
        </View>
        <FlatList
          data={groupedMessages}
          keyExtractor={(_, idx) => `${chatId}-group-${idx}`}
          renderItem={renderGroup}
          contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl }}
          style={{ flex: 1 }}
        />
        <View style={[styles.composer, { borderColor: theme.border }]}> 
          <Pressable style={styles.composerIcon} onPress={handlePickImage}>
            <Feather name="plus" size={20} color={theme.subText} />
          </Pressable>
          <Pressable style={styles.composerIcon} onPress={handleSendGif}>
            <Feather name="gift" size={20} color={theme.subText} />
          </Pressable>
          <Pressable style={styles.composerIcon} onPress={() => {}}>
            <Feather name="smile" size={20} color={theme.subText} />
          </Pressable>
          <Input
            value={text}
            onChangeText={handleTyping}
            placeholder="Message"
            style={styles.composerInput}
            multiline
          />
          <Pressable
            style={styles.sendButton}
            onPress={() => handleSendMessage({})}
            disabled={!text.trim()}
          >
            <LinearGradient
              colors={gradients.warm}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.sendButtonInner, { opacity: text.trim() ? 1 : 0.4 }]}
            >
              <Feather name="send" size={18} color={colors.white} />
            </LinearGradient>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    gap: spacing.lg,
  },
  headerIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerStatus: {
    fontSize: 12,
  },
  headerTrailing: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  groupRow: {
    marginBottom: spacing.md,
  },
  groupBubbleWrapper: {
    gap: spacing.xs,
    maxWidth: '78%',
  },
  bubble: {
    padding: spacing.md,
    borderRadius: GROUP_RADIUS,
  },
  bubbleOther: {
    backgroundColor: colors.slate100,
  },
  bubbleMine: {
    borderBottomRightRadius: 6,
  },
  groupTimestamp: {
    fontSize: 10,
    alignSelf: 'flex-end',
  },
  attachment: {
    width: 180,
    height: 220,
    borderRadius: 12,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  composerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
  },
  sendButton: {
    width: 44,
    height: 44,
  },
  sendButtonInner: {
    flex: 1,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
