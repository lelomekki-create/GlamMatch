const express = require("express");
const router = express.Router();
const admin = require("firebase-admin");
const db = admin.firestore();

console.log("DB:", db);
console.log("TYPE:", typeof db);



// ================= CHECK EMAIL =================
router.post("/check-email", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email required" });
    }

    const snapshot = await db.collection("users")
      .where("email", "==", email)
      .get();

    if (snapshot.empty) {
      return res.json({ success: false, message: "Email not found" });
    }

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ================= RESET PASSWORD =================
router.post("/reset-password", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Missing email or password"
    });
  }

  const snapshot = await db.collection("users")
    .where("email", "==", email)
    .get();

  if (snapshot.empty) {
    return res.status(404).json({
      success: false,
      message: "User not found"
    });
  }

  const userDoc = snapshot.docs[0];

  await userDoc.ref.update({
    password: password
  });

  res.json({
    success: true,
    message: "Password updated successfully"
  });
});

module.exports = router;