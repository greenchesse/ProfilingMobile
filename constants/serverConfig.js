// Server configuration for WorkerApp
// Update this URL to point to your actual backend server

export const SERVER_CONFIG = {
  // For development/testing on local network
  // Examples:
  // - 'http://192.168.1.100:3000/api' (common local dev setup)
  // - 'http://localhost:3000/api' (if testing on web/Android emulator with localhost)
  // - 'http://10.0.2.2:3000/api' (Android emulator to localhost)
  // - 'http://localhost:3000/api' (iOS simulator to localhost)

  BASE_URL: 'http://192.168.1.100:3000/api', // UPDATE THIS TO YOUR SERVER

  // API Endpoints
  ENDPOINTS: {
    HEALTH_CHECK: '/health',
    PROFILES_UPLOAD: '/profiles/upload'
  },

  // Request configuration
  TIMEOUT: 10000, // 10 seconds
  HEADERS: {
    'Content-Type': 'application/json'
    // Add authentication headers here if needed later
  }
};