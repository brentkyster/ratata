// Firebase settings for online accounts. These two values are public identifiers, not secrets:
// access is controlled by firestore.rules. See README "Online accounts" to get yours (free, no card).
// Leave blank and the game still works, saving on the device only.
export const firebase = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
};
