import { createNavigationContainerRef } from '@react-navigation/native';

// This ref will be set by MainTabs when it mounts
export const tabNavigationRef = createNavigationContainerRef();

// Store the navigation state to prevent issues with navigation before ready
let navigationReady = false;
let pendingNavigations = [];

/**
 * Called by MainTabs when navigation is ready
 * @param {boolean} ready - Whether navigation is ready
 */
export function setNavigationReady(ready) {
  navigationReady = ready;
  
  if (ready && pendingNavigations.length > 0) {
    // Process any pending navigations
    pendingNavigations.forEach(({ action, params }) => {
      if (action === 'navigate') {
        navigateToTab(params);
      } else if (action === 'switchTab') {
        switchTab(params.name);
      }
    });
    pendingNavigations = [];
  }
}

/**
 * Navigate to a screen within the Tab Navigator from outside the navigator.
 * Use this when you need to switch tabs from a premium layout overlay.
 * 
 * @param {string} name - The screen name to navigate to (e.g., 'HomeStack', 'ChatStack')
 * @param {object} params - Optional params to pass to the screen
 */
export function navigateToTab(name, params) {
  if (tabNavigationRef.isReady()) {
    tabNavigationRef.navigate(name, params);
  } else {
    // Queue the navigation for when ready
    pendingNavigations.push({ action: 'navigate', params: name });
  }
}

/**
 * Reset the Tab Navigator's state to a specific screen.
 * 
 * @param {string} name - The screen name to reset to
 * @param {object} params - Optional params to pass
 */
export function resetToTab(name, params) {
  if (tabNavigationRef.isReady()) {
    tabNavigationRef.reset({
      index: 0,
      routes: [{ name, params }],
    });
  } else {
    // Queue the reset for when ready
    pendingNavigations.push({ action: 'reset', params: { name, params } });
  }
}

/**
 * Switch to a specific tab by name.
 * This is the recommended way to switch tabs from premium layouts.
 * 
 * @param {string} tabName - The tab name to switch to (e.g., 'HomeStack')
 */
export function switchTab(tabName) {
  if (tabNavigationRef.isReady()) {
    tabNavigationRef.navigate(tabName);
  } else {
    // Queue the tab switch for when ready
    pendingNavigations.push({ action: 'switchTab', params: { name: tabName } });
  }
}

/**
 * Jump to a specific tab (useful for deep linking within tabs)
 * 
 * @param {string} tabName - The tab name to jump to
 * @param {object} screen - Optional screen name within the tab
 * @param {object} params - Optional params for the screen
 */
export function jumpToTab(tabName, screen, params) {
  if (tabNavigationRef.isReady()) {
    tabNavigationRef.navigate({
      name: tabName,
      params,
      screen,
    });
  }
}

/**
 * Get the current active tab name
 * @returns {string|null} The current active tab name or null if not ready
 */
export function getCurrentTab() {
  if (!tabNavigationRef.isReady()) return null;
  
  const state = tabNavigationRef.getRootState();
  if (state && state.routes && state.routes.length > 0) {
    // Find the active route in the tab navigator
    const activeRoute = state.routes.find(route => route.state?.index !== undefined) || state.routes[0];
    return activeRoute?.name || null;
  }
  return null;
}

/**
 * Check if navigation is ready
 * @returns {boolean} Whether navigation is ready
 */
export function isNavigationReady() {
  return navigationReady && tabNavigationRef.isReady();
}

export default {
  tabNavigationRef,
  navigateToTab,
  resetToTab,
  switchTab,
  jumpToTab,
  getCurrentTab,
  isNavigationReady,
  setNavigationReady,
};

