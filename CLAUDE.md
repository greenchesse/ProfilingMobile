# WorkerApp - Profiling Mobile Application

## Project Overview
This is an Expo project created with `create-expo-app` for household data profiling in Tampadong barangay. The app allows users to login and collect household profiling data including demographic information, occupation, income, and more.

## Key Files and Structure

### Configuration
- **app.json**: Main Expo configuration with app name "WorkerApp", version 1.0.0, features adaptive icons, splash screen, and enables new architecture
- **package.json**: Dependencies include expo-router, @react-navigation/native, react-native-reanimated, and @react-native-async-storage/async-storage

### App Structure
- **app/_layout.tsx**: Root layout with theme provider (dark/light) and stack navigation
- **app/(tabs)/index.tsx**: Login screen with username/password authentication (admin/1234)
- **app/(tabs)/Profiling.tsx**: Main profiling interface with:
  - Tab navigation (Home/Profile/List/Settings)
  - Form for household data collection:
    - Zone selection (1-7) - Dropdown
    - Household Head information: first name, last name, middle name optional, birthdate, religion, contact number (only for household head, relationship fixed as 'Head')
    - Number of Families in Household - Dropdown (1-10)
    - For each family:
      - Head: fixed relationship as "Head" (non-editable), with contact number
      - Additional members: relationship to head (dropdown with predefined options), no contact number
      - "+ Add Resident" button to dynamically add family members
    - All members have: First Name, Last Name, Middle Name (optional), Birthdate (auto-calculates age), Religion (dropdown with predefined options)
  - Data persistence using AsyncStorage/localStorage
  - Logout functionality
  - Save Profile button connected to storage service
  - List tab to view all saved profiles grouped by zone (Zone 1-7) and by household
  - Ability to delete entire households from the list view

### Services
- **app/(tabs)/services/dataService.js**: Data storage layer with:
  - AsyncStorage for native, localStorage fallback for web
  - Functions: initStorage(), saveDataItem(item), loadDataItems(), deleteDataItem(id)
  - Proper data structure: ID, zone, householdId, firstName, lastName, middleName, birthDate, age, relationship, religion, contactNumber, savedAt

### Components
- Reusable components in `/components/`:
  - themed-view.tsx, themed-text.tsx: Theme-aware UI components
  - hello-wave.tsx: Animated welcome component
  - haptic-tab.tsx: Haptic feedback for tab interactions
  - external-link.tsx: External link handling
  - ui/icon-symbol.tsx: Icon component
  - ui/collapsible.tsx: Collapsible panel
- Hooks:
  - use-color-scheme.ts: Detects color scheme
  - use-theme-color.ts: Theme color utilities
- UI Components in Profiling.tsx:
  - Custom Dropdown component for select fields (with disabled state support)
  - Form validation for required fields
  - Auto-calculated age field
  - Dynamic forms based on household member count (using "+ Add Resident" buttons) and family count (using Dropdown selectors)
  - Profile list display organized by zone and household
  - Delete functionality for entire households

### Assets
- Images in `/assets/images/`:
  - BarangayLogo.jpg: App logo
  - Various icon files for adaptive icons and splash screen
  - React logos (likely placeholder)

## Development Instructions
1. Install dependencies: `npm install`
2. Start the app: `npx expo start`
3. Available options: development build, Android emulator, iOS simulator, or Expo Go
4. For fresh project: `npm run reset-project` (moves starter code to app-example and creates blank app directory)

## Important Notes
**Expo HAS CHANGED**: Read the exact versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.

## Data Flow
1. User logs in at HomeScreen (index.tsx)
2. Navigates to ProfilingScreen (Profiling.tsx)
3. User selects Zone and inputs number of families via Dropdown selector
4. For each family:
   - Head: collects personal information (names, birthdate, religion) plus contact number (only head has contact number); relationship fixed as "Head"
   - Additional members: collects personal information (names, birthdate, religion) plus relationship to head (dropdown); no contact number
   - "+ Add Resident" button allows adding additional members dynamically
5. Age auto-calculated from birthdate
6. Data saved via dataService.js to AsyncStorage/localStorage with:
   - Unique ID per member (householdId-H-0 for head, householdId-M-index for members)
   - Same householdId for all members of a household/family
   - SavedAt timestamp
7. Profiles can be viewed in the List tab, grouped by zone then by household:
   - Initially shows buttons for Zones 1-7 with household counts
   - Clicking a zone shows all households in that zone (each household as one entry with head's name, member count, and saved date)
   - Deleting a household removes all member profiles for that household
8. Logout returns to login screen

## Current Limitations
- Settings tab shows "Coming Soon" placeholder
- Upload function placeholder not implemented (would be for server sync)
- Online/offline detection for native needs @react-native-community/netinfo implementation