import { HomeStack } from './HomeStack';
import { ReelsStack } from './ReelsStack';
import { MomentsStack } from './MomentsStack';
import { ChatStack } from './ChatStack';
import { ProfileStack } from './ProfileStack';

/**
 * Shared Tab Configuration
 * Used by MainTabs and all premium layouts for consistent tab navigation
 */
export const tabConfig = [
  { name: 'HomeStack', label: 'Home', icon: 'home', component: HomeStack },
  { name: 'ReelsStack', label: 'Reels', icon: 'play-circle', component: ReelsStack },
  { name: 'MomentsStack', label: 'Moments', icon: 'sun', component: MomentsStack },
  { name: 'ChatStack', label: 'Chat', icon: 'message-circle', component: ChatStack },
  { name: 'ProfileStack', label: 'Profile', icon: 'user', component: ProfileStack },
];

/**
 * Find a tab config by name
 * @param {string} name - The tab name (e.g., 'HomeStack')
 * @returns {object|null} The tab config or null if not found
 */
export const getTabConfig = (name) => {
  return tabConfig.find((tab) => tab.name === name) || null;
};

/**
 * Get tab icon name by tab name
 * @param {string} name - The tab name
 * @returns {string} The icon name
 */
export const getTabIcon = (name) => {
  const tab = getTabConfig(name);
  return tab?.icon || 'circle';
};

/**
 * Get tab label by tab name
 * @param {string} name - The tab name
 * @returns {string} The tab label
 */
export const getTabLabel = (name) => {
  const tab = getTabConfig(name);
  return tab?.label || name;
};

export default tabConfig;

