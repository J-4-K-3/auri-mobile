import React from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { Feather } from '@expo/vector-icons';
import { likePost } from '../../lib/postsApi';
import { toggleLike, setPostLikes } from '../../store/slices/postsSlice';
import { useAppTheme } from '../../theme';
import { spacing, colors } from '../../theme/tokens';
import { selectPosts } from '../../store';
import { timeAgo } from '../../utils/time';
import { encodeLikeToken, normalizeLikeTokenArray } from '../../utils/socialEncoding';

export const PostDetailsScreen = ({ route }) => {
  const { postId } = route.params;
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const authUserId = useSelector((state) => state.auth.userId);
  const { byId } = useSelector(selectPosts);
  const users = useSelector((state) => state.users.byId);
  const post = byId[postId];

  const handleLike = async () => {
    if (!post || !authUserId) {
      return;
    }

    const likeToken = encodeLikeToken(authUserId);
    if (!likeToken) {
      return;
    }

    const existingLikes = normalizeLikeTokenArray(post.likes);
    dispatch(toggleLike({ postId, userId: authUserId }));

    try {
      const { likes } = await likePost({
        postId,
        userId: authUserId,
        currentLikes: existingLikes,
        ownerId: post.userId,
      });
      dispatch(setPostLikes({ postId, likes }));
    } catch (error) {
      console.error('Like failed', error);
      dispatch(toggleLike({ postId, userId: authUserId }));
      Alert.alert('Like failed', 'Please try again.');
    }
  };
  if (!post) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background }}>
        <Text style={{ color: theme.subText }}>Post unavailable.</Text>
      </View>
    );
  }

  const author = users[post.userId];

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.title, { color: theme.text }]}>{author?.name}</Text>
      <Text style={{ color: theme.subText, marginBottom: spacing.xl }}>{timeAgo(post.createdAt)}</Text>
      {post.media?.map((media) => (
        <Image key={media.uri} source={{ uri: media.uri }} style={styles.image} />
      ))}
      <Text style={{ color: theme.text, fontSize: 18, marginTop: spacing.xl }}>{post.text}</Text>
      <Text style={{ color: theme.subText, marginTop: spacing.lg }}>Tags: {post.tags?.join(', ')}</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  image: {
    width: '100%',
    height: 300,
    borderRadius: 24,
    marginTop: spacing.md,
  },
});




