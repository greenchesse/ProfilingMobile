import { SERVER_CONFIG } from '../../../constants/serverConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Check if server is available/reachable
export const checkServerAvailability = async () => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SERVER_CONFIG.TIMEOUT);

    const response = await fetch(
      `${SERVER_CONFIG.BASE_URL}${SERVER_CONFIG.ENDPOINTS.HEALTH_CHECK}`,
      {
        method: 'GET',
        headers: SERVER_CONFIG.HEADERS,
        signal: controller.signal
      }
    );

    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    // If it's an abort error, it's a timeout
    if (error.name === 'AbortError') {
      console.warn('Server check timed out');
    } else {
      console.warn('Server check failed:', error.message);
    }
    return false;
  }
};

// Upload all profiles to server
export const uploadProfilesToServer = async (profiles) => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SERVER_CONFIG.TIMEOUT);

    const response = await fetch(
      `${SERVER_CONFIG.BASE_URL}${SERVER_CONFIG.ENDPOINTS.PROFILES_UPLOAD}`,
      {
        method: 'POST',
        headers: SERVER_CONFIG.HEADERS,
        body: JSON.stringify({ profiles }),
        signal: controller.signal
      }
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    // If it's an abort error, it's a timeout
    if (error.name === 'AbortError') {
      throw new Error('Upload timed out - server not responding');
    }
    throw error;
  }
};

// Helper function to format profiles for upload (if any transformation needed)
export const prepareProfilesForUpload = (profiles) => {
  // Currently, we send the profiles as-is since they match the expected format
  // Add any transformation logic here if backend expects different format
  return profiles.map(profile => ({
    ...profile,
    // Ensure date strings are properly formatted if needed
    savedAt: profile.savedAt || new Date().toISOString()
  }));
};