
const firebaseConfig = {
  apiKey: "AIzaSyBBU8fFnVTavBqNuqnzQ6vTcDY7hIoPDA8",
  authDomain: "project-6446968888915966090.firebaseapp.com",
  projectId: "project-6446968888915966090",
  storageBucket: "project-6446968888915966090.appspot.com",
  messagingSenderId: "405997580542",
  appId: "1:405997580542:web:37be7e9d3d9d0885d9f5af",
  measurementId: "G-HEV6FK7CGM"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
