import { createUserWithEmailAndPassword, GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updatePassword } from 'firebase/auth';
import { auth, db } from '../firebaseConfig.js';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

// Functions for authentication
export const signUpWithEmailAndPass = async (email, password) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);

  await createUserDocument(userCredential, {
    provider: 'email',
    emailVerified: false
  });

  return userCredential;
};

export const signInWithEmailAndPass = (email, password) => {
  return signInWithEmailAndPassword(auth, email, password);
};

export const signInWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  const results = await signInWithPopup(auth, provider);

  await createUserDocument(results, {
    provider: 'google',
    emailVerified: results.user.emailVerified
  });
  
  return results;
};

export const signOut = () => {
  return auth.signOut();
};

export const passwordReset = (email) => {
  return sendPasswordResetEmail(auth, email);
};

export const passwordUpdate = (password) => {
  if (!auth.currentUser) {
    throw new Error('No user is currently signed in');
  }
  return updatePassword(auth.currentUser, password);
};

export const emailVerification = () => {
  if (!auth.currentUser) {
    throw new Error('No user is currently signed in');
  }
  return sendEmailVerification(auth.currentUser, {
    url: `${window.location.origin}/login`
  });
};

// function to create user document
export const createUserDocument = async (userCredential, additionalData = {}) => {
  if (!userCredential || !userCredential.user) return;

  const userRef = doc(db, 'users', userCredential.user.uid);

  const userSnap = await getDoc(userRef);
  
  if (!userSnap.exists()) {
    await setDoc(userRef, {
      uid: userCredential.user.uid,
      email: userCredential.user.email,
      displayName: userCredential.user.displayName || '',
      role: 'User',
      createdAt: new Date(),
      ...additionalData
    });
  } else {
    const existingData = userSnap.data();
    await setDoc(userRef, {
      uid: userCredential.user.uid,
      email: userCredential.user.email,
      displayName: userCredential.user.displayName || existingData.displayName || '',
      lastLoginAt: new Date(),
      ...additionalData
    }, { merge: true });
  }

  return userRef;
};

// Function to get user document
export const getUserDocument = async () => {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('No user is currently signed in');
  }

  try {
    const userRef = doc(db, 'users', currentUser.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return userSnap.data();
    } else {
      throw new Error('No user document found');
    }
  } catch (error) {
    console.error('Error fetching user document:', error);
    throw error;
  }
};

export const getUserData = async (uid) => {
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return userSnap.data();
    }
    return null;
  } catch (error) {
    console.error("Error fetching user data:", error);
    return null;
  }
};

export const getAllUsers = async () => {
  try {
    const usersRef = collection(db, 'users');
    const usersSnap = await getDocs(usersRef);
    
    const users = [];
    usersSnap.forEach((doc) => {
      users.push({
        uid: doc.id,
        ...doc.data()
      });
    });
    
    return users;
  } catch (err) {
    console.error("Error fetching all users:", err);
    throw err;
  }
};