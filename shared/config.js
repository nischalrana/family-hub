/* Paste your Firebase web app settings here (README, step 4).
   These values are meant to be public. firestore.rules is what keeps your data private.
   While this is null, everything works on one device without syncing. */
// true shows "Create a family profile" to new visitors. It also needs sign-up turned on in Firebase (README).
export const openSignups = false;
export const firebaseConfig = {
  apiKey: "AIzaSyA9pG08n-7bSN79gxtR-kEegndno8kz-D8",
  authDomain: "family-dashboard-73b19.firebaseapp.com",
  projectId: "family-dashboard-73b19",
  storageBucket: "family-dashboard-73b19.firebasestorage.app",
  messagingSenderId: "980684157206",
  appId: "1:980684157206:web:c2cfb2ca61ff9659ff6037",
  measurementId: "G-E5Z52FS95M"
};

/* Selling FridgeFort. While check is empty, or practice is true, nothing is sold: a trial never pauses, and the hub asks how it is going every 14 days.
   check  the address of the code checker (checker/README.md)
   keys   the checker's public keys. A receipt signed by any of them opens a hub, so a new key can be added without closing old hubs
   price  as shown to families, such as "$39"
   buy    the payment page. Without it, the hub asks for a code and offers no way to buy one
   practice  true while families may only try the payment step: a parent starts it, nothing is charged and no hub is opened for good */
export const shop = {check: '', keys: [], price: '', buy: '', practice: false};
