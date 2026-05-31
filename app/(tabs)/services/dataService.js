// app/(tabs)/services/dataService.js
import { Platform } from 'react-native';

// Use AsyncStorage for native, fallback to localStorage for web
let AsyncStorage;
if (Platform.OS !== 'web') {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} else {
  // Web fallback using localStorage
  AsyncStorage = {
    getItem: (key) => Promise.resolve(localStorage.getItem(key)),
    setItem: (key, value) => Promise.resolve(localStorage.setItem(key, value)),
    removeItem: (key) => Promise.resolve(localStorage.removeItem(key)),
  };
}

const STORAGE_KEY = 'profiles';

// Initialize storage - ensure the key exists with an empty array
export const initStorage = async () => {
  try {
    const existingData = await AsyncStorage.getItem(STORAGE_KEY);
    if (existingData === null) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    }
  } catch (error) {
    console.error('Failed to initialize storage:', error);
  }
};

// Save data item
export const saveDataItem = async (item) => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    const dataArray = JSON.parse(data);

    // Create new item with required fields (matching the new structure)
    const newItem = {
      id: item.id,
      zone: item.zone,
      householdId: item.householdId,
      firstName: item.firstName,
      lastName: item.lastName,
      middleName: item.middleName || '',
      birthDate: item.birthDate,
      age: item.age, // calculated from birthDate in the form
      relationship: item.relationship, // Head for first member, else selected relationship
      religion: item.religion || '',
      contactNumber: item.contactNumber || '', // only for head (index 0), empty for others
      savedAt: item.savedAt || new Date().toISOString(),
    };

    dataArray.push(newItem);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(dataArray));
    return newItem;
  } catch (error) {
    console.error('Failed to save data item:', error);
    throw error;
  }
};

// Load all data items
export const loadDataItems = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load data items:', error);
    return [];
  }
};

// Delete data item by id
export const deleteDataItem = async (itemId) => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    const dataArray = JSON.parse(data);

    const filteredArray = dataArray.filter(item => item.id !== itemId);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filteredArray));
    return filteredArray;
  } catch (error) {
    console.error('Failed to delete data item:', error);
    throw error;
  }
};