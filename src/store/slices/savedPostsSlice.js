import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  // { [userId]: { byId: { postId: post }, allIds: [postId1, postId2, ...] } }
  users: {},
};

const savedPostsSlice = createSlice({
  name: 'savedPosts',
  initialState,
  reducers: {
    hydrateSavedPostsForUser(state, action) {
      const { userId, posts } = action.payload;
      if (!userId) return;

      if (!state.users[userId]) {
        state.users[userId] = { byId: {}, allIds: [] };
      }

      (posts || []).forEach((post) => {
        if (!post?.id) {
          return;
        }

        state.users[userId].byId[post.id] = post;

        if (!state.users[userId].allIds.includes(post.id)) {
          state.users[userId].allIds.push(post.id);
        }
      });
    },
    savePostForUser(state, action) {
      const { userId, post } = action.payload;
      if (!userId || !post?.id) {
        console.warn('[savedPostsSlice] savePostForUser: missing userId or post id', { userId, post });
        return;
      }

      if (!state.users[userId]) {
        state.users[userId] = { byId: {}, allIds: [] };
      }

      console.log('[savedPostsSlice] savePostForUser: saving post', post.id, 'for user', userId);
      state.users[userId].byId[post.id] = post;

      if (!state.users[userId].allIds.includes(post.id)) {
        state.users[userId].allIds.push(post.id);
      }
      console.log('[savedPostsSlice] savePostForUser: saved posts now:', state.users[userId].allIds);
    },
    unsavePostForUser(state, action) {
      const { userId, postId } = action.payload;
      const resolvedPostId = typeof postId === 'string' ? postId : postId?.postId;
      if (!userId || !resolvedPostId || !state.users[userId]?.byId[resolvedPostId]) {
        return;
      }

      delete state.users[userId].byId[resolvedPostId];
      state.users[userId].allIds = state.users[userId].allIds.filter((id) => id !== resolvedPostId);
    },
    resetSavedPostsForUser(state, action) {
      const { userId } = action.payload;
      if (userId && state.users[userId]) {
        state.users[userId] = { byId: {}, allIds: [] };
      }
    },
    // Legacy actions for backward compatibility (deprecated)
    hydrateSavedPosts(state, action) {
      console.warn('[savedPostsSlice] hydrateSavedPosts is deprecated, use hydrateSavedPostsForUser');
      // Fallback to current user if available, but this should be updated in calling code
    },
    savePost(state, action) {
      console.warn('[savedPostsSlice] savePost is deprecated, use savePostForUser');
    },
    unsavePost(state, action) {
      console.warn('[savedPostsSlice] unsavePost is deprecated, use unsavePostForUser');
    },
    resetSavedPosts(state) {
      console.warn('[savedPostsSlice] resetSavedPosts is deprecated, use resetSavedPostsForUser');
    },
  },
});

export const {
  hydrateSavedPostsForUser,
  savePostForUser,
  unsavePostForUser,
  resetSavedPostsForUser,
  hydrateSavedPosts,
  savePost,
  unsavePost,
  resetSavedPosts
} = savedPostsSlice.actions;

export default savedPostsSlice.reducer;

