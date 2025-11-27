import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAud1L1dnvyWv_LqA94b5osewE_zZpfVSw",
  authDomain: "studyhub-6d1d9.firebaseapp.com",
  projectId: "studyhub-6d1d9",
  storageBucket: "studyhub-6d1d9.firebasestorage.app",
  messagingSenderId: "148581066587",
  appId: "1:148581066587:web:5df16bde8417f6f04cdc7e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;
