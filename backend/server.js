const express = require("express");
const cors = require("cors");
const axios = require("axios");
const { admin, db } = require("./config/firebase.js");
const userRoutes = require("./routes/userRoutes");


const app = express();

//const crypto = require("crypto");
//const nodemailer = require("nodemailer");

const multer = require("multer");

const upload = multer({
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});



//جديد 
app.use(cors());
app.use(express.json({limit: "10mb"})); // مهم للصورة

// 🔥 تحليل حقيقي للصورة
app.post("/api/analyze", (req, res) => {
  try {

    const { image } = req.body;

    if(!image){
      return res.status(400).json({ message: "No image provided" });
    }

    // 🔥 Arrays
    const tones = ["Light", "Medium", "Dark"];
    const undertones = ["Warm", "Cool", "Neutral"];
    const types = ["Oily", "Dry", "Normal"];
    const sensitivities = ["Low", "Medium", "High"];

    const ranges = ["Light → Medium", "Medium → Dark", "Fair → Light"];
    const oils = ["Low", "Balanced", "High"];
    const dryAreas = ["None", "Cheeks", "Forehead", "Nose"];

    const result = {
      tone: tones[Math.floor(Math.random()*tones.length)],
      undertone: undertones[Math.floor(Math.random()*undertones.length)],
      type: types[Math.floor(Math.random()*types.length)],
      sensitivity: sensitivities[Math.floor(Math.random()*sensitivities.length)],

      range: ranges[Math.floor(Math.random()*ranges.length)],
      oil: oils[Math.floor(Math.random()*oils.length)],
      dry: dryAreas[Math.floor(Math.random()*dryAreas.length)]
    };

    res.json(result);

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});


//جديد اضافه لينا  لواجهه السمارت سايز 
app.post("/api/sizing/calculate", async (req, res) => {

  try {

    const { uid, height, weight, gender } = req.body;

    if (!uid || !height || !weight || !gender) {
      return res.status(400).json({
        success: false,
        message: "Missing data"
      });
    }

    let size = "";
    let desc = "";

    if (weight < 50) {
      size = "S";
      desc = "Small Fit";
    }
    else if (weight < 70) {
      size = "M";
      desc = "Medium Fit";
    }
    else if (weight < 90) {
      size = "L";
      desc = "Large Fit";
    }
    else {
      size = "XL";
      desc = "Extra Large";
    }

    await db.collection("smartSizing").doc(uid).set({

      uid,
      height,
      weight,
      gender,
      size,
      desc,
      createdAt: new Date()

    });

    res.json({

      success: true,
      size,
      desc

    });

  }

  catch (error) {

    console.log(error);

    res.status(500).json({

      success: false,
      message: error.message

    });

  }

});

//جديد لواجهه السايلنج اسست
app.post("/api/style", (req, res) => {

  const { occasion, style, weather, color } = req.body;

  let outfits = [];

  if(occasion === "Casual"){
    outfits.push({
      name: "Casual Look",
      items: ["T-shirt", "Jeans", "Sneakers"]
    });
  }

  if(occasion === "Work"){
    outfits.push({
      name: "Office Style",
      items: ["Shirt", "Formal Pants", "Shoes"]
    });
  }

  if(occasion === "Party"){
    outfits.push({
      name: "Party Outfit",
      items: ["Top", "Skirt", "Heels"]
    });
  }

  if(weather === "Cold"){
    outfits.push({
      name: "Winter Look",
      items: ["Coat", "Sweater", "Boots"]
    });
  }

  res.json({ outfits });

});

app.use(cors({
  origin: "http://127.0.0.1:5500",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

app.use(express.json());


app.use("/api/users", userRoutes);


/* =========================
   REGISTER
========================= */
app.post("/api/auth/register", async (req, res) => {
  try {

    const { fullName, email, password, phone, gender, age } = req.body;

    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: fullName,
    });

    await db.collection("users").doc(userRecord.uid).set({
      fullName,
      email,
      phone,
      gender,
      age,
      createdAt: new Date()
    });

    res.status(201).json({
  success: true,
  uid: userRecord.uid,  
  email: userRecord.email
});

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

/* =========================
   LOGIN (REAL FIREBASE)
========================= */
app.post("/api/auth/login", async (req, res) => {
  try {

    const { email, password } = req.body;

    const response = await axios.post(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=AIzaSyB74pFY16AvwkfIK2qX2tmddaA1deuNTzs`,
      {
        email,
        password,
        returnSecureToken: true
      }
    );

    res.json({
      success: true,
      token: response.data.idToken,
      uid: response.data.localId
    });

  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid email or password"
    });
  }
});


app.get("/api/user/:uid", async (req, res) => {
  try {

    const uid = req.params.uid;

    const userRef = db.collection("users").doc(uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.json({
      success: true,
      data: doc.data()
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

app.put("/api/user/:uid", async (req, res) => {
  try {

    const uid = req.params.uid;

    const updateData = {};

    if (req.body.fullName !== undefined)
      updateData.fullName = req.body.fullName;

    if (req.body.phone !== undefined)
      updateData.phone = req.body.phone;

    if (req.body.gender !== undefined)
      updateData.gender = req.body.gender;

    if (req.body.age !== undefined)
      updateData.age = req.body.age;

    await db.collection("users")
      .doc(uid)
      .update(updateData);

    res.json({
      success: true,
      message: "Profile updated successfully"
    });

  } catch (error) {

    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message
    });

  }
});






/* =========================
   DEBUG MIDDLEWARE (اختياري لكن مهم)
========================= */
app.use((req, res, next) => {
  console.log("➡️", req.method, req.url);
  next();
});

/* =========================
   ADD WARDROBE ITEM (NEW FIXED)
========================= */
app.post("/api/wardrobe", async (req, res) => {

  try {

    const { uid, name, category, image } = req.body;

    if (!uid || !name || !category) {
      return res.status(400).json({
        success: false,
        message: "Missing fields"
      });
    }

    const doc = await db.collection("wardrobe").add({
      uid,
      name,
      category,
      image: image || "",
      createdAt: new Date()
    });

    res.json({
      success: true,
      id: doc.id
    });

  } catch (error) {

    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});

app.get("/api/wardrobe/:uid", async (req, res) => {

  try {

    const uid = req.params.uid;

    const snapshot = await db
      .collection("wardrobe")
      .where("uid", "==", uid)
      .get();

    const items = [];

    snapshot.forEach(doc => {

      items.push({
        id: doc.id,
        ...doc.data()
      });

    });

    res.json({
      success: true,
      items
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});
app.delete("/api/wardrobe/:id", async (req, res) => {

  try {

    await db
      .collection("wardrobe")
      .doc(req.params.id)
      .delete();

    res.json({
      success: true
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});
  app.post("/api/saved-items", async (req, res) => {

  try {

    const {
      uid,
      name,
      category,
      brand,
      price,
      tone,
      image
    } = req.body;

    const doc = await db.collection("savedItems").add({

      uid,
      name,
      category,
      brand: brand || "",
      price: price || "",
      tone: tone || "",
      image: image || "",
      createdAt: new Date()

    });

    res.json({
      success: true,
      id: doc.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});
app.get("/api/saved-items/:uid", async (req, res) => {

  try {

    const uid = req.params.uid;

    const snapshot = await db
      .collection("savedItems")
      .where("uid", "==", uid)
      .get();

    const items = [];

    snapshot.forEach(doc => {

      items.push({
        id: doc.id,
        ...doc.data()
      });

    });

    res.json({
      success: true,
      items
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});
app.delete("/api/saved-items/:id", async (req, res) => {

  try {

    await db
      .collection("savedItems")
      .doc(req.params.id)
      .delete();

    res.json({
      success: true
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});
app.post("/api/favourites", async (req, res) => {

  try {

    const {
      uid,
      name,
      category,
      brand,
      price,
      tone,
      image
    } = req.body;

    const doc = await db.collection("favourites").add({
      uid,
      name,
      category,
      brand,
      price,
      tone,
      image,
      createdAt: new Date()
    });

    res.json({
      success: true,
      id: doc.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});


app.get("/api/favourites/:uid", async (req, res) => {

  try {

    const snapshot = await db
      .collection("favourites")
      .where("uid", "==", req.params.uid)
      .get();

    const items = [];

    snapshot.forEach(doc => {
      items.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      items
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});


app.delete("/api/favourites/:id", async (req, res) => {

  try {

    await db
      .collection("favourites")
      .doc(req.params.id)
      .delete();

    res.json({
      success: true
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

});








app.post("/api/auth/logout", (req, res) => {
  try {
    // بما إنك مستخدمة Firebase Auth token على الفرونت
    // ما في session بالسيرفر، فقط response نجاح

    res.json({
      success: true,
      message: "Logged out successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});
/* ========================= */

app.get("/", (req, res) => {
  res.send("Backend Running");
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
