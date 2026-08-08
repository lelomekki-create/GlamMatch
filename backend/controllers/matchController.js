const db = require("../config/firebase");

// جلب الماتشز
exports.getMatches = async (req, res) => {
  try {
    const snapshot = await db.collection("matches").get();

    const matches = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json(matches);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};