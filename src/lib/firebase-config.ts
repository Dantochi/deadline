// The Firebase project's identity, shared by the phone (firebase.ts) and desktop (firebase.web.ts) builds.
// Fill these in from Firebase → Project settings → Your apps → Web app (see docs/PARTNER.md).
// These values identify the project; they are not secrets.
export const firebaseConfig = {
  apiKey: 'AIzaSyCso9CUElv7bwKgXPlGGOM7RI9pzNBfqyc',
  authDomain: 'deadline-c21d9.firebaseapp.com',
  projectId: 'deadline-c21d9',
  storageBucket: 'deadline-c21d9.firebasestorage.app',
  messagingSenderId: '134720562004',
  appId: '1:134720562004:web:e8c42f1d8fc8d1e6185ec1',
};

/** Firebase App Distribution invite link (App Distribution → Invite links), so invited partners can install. */
export const INSTALL_LINK = '';

export const firebaseReady = !!firebaseConfig.apiKey && !!firebaseConfig.appId;
