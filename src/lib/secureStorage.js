import * as SecureStore from 'expo-secure-store';

const ACCOUNTS_KEY = '@auri_user_accounts';

export const saveAccountCredentials = async (accountId, email, password) => {
  try {
    const accounts = await getAllAccounts();
    const existingIndex = accounts.findIndex(acc => acc.id === accountId);
    if (existingIndex >= 0) {
      accounts[existingIndex] = { ...accounts[existingIndex], email, password };
    } else {
      accounts.push({ id: accountId, email, password });
    }
    await SecureStore.setItemAsync(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (error) {
    console.error('Error saving credentials:', error);
    throw error;
  }
};

export const getAccountCredentials = async (accountId) => {
  try {
    const accounts = await getAllAccounts();
    const account = accounts.find(acc => acc.id === accountId);
    return account ? { email: account.email, password: account.password } : null;
  } catch (error) {
    console.error('Error getting credentials:', error);
    return null;
  }
};

export const getAllAccounts = async () => {
  try {
    const stored = await SecureStore.getItemAsync(ACCOUNTS_KEY);
    if (!stored) return [];
    const accounts = JSON.parse(stored);
    return accounts.map(({ id, email }) => ({ id, email }));
  } catch (error) {
    console.error('Error getting accounts:', error);
    return [];
  }
};

export const deleteAccountCredentials = async (accountId) => {
  try {
    const accounts = await getAllAccounts();
    const filtered = accounts.filter(acc => acc.id !== accountId);
    await SecureStore.setItemAsync(ACCOUNTS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Error deleting credentials:', error);
  }
};
