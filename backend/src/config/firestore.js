const admin = require("firebase-admin");
const path = require("path");

const serviceAccount = require(
  path.join(
    "C:/Users/user/firebase-keys/kashup-fintech.json"
  )
);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

module.exports = db;
