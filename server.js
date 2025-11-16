// server.js

const express = require("express");
const session = require("express-session");
const admin = require("firebase-admin"); // For Firebase Admin SDK
const cors = require("cors"); // To handle CORS if frontend and backend are on different ports
const path = require("path"); // For serving static files

const app = express();
const PORT = process.env.PORT || 3000;

// --- Initialize Firebase Admin SDK ---
// For local development, you can download a JSON key.

const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});
// --- End Firebase Admin SDK Initialization ---

// --- Middleware ---
// Enable CORS for all requests
app.use(
  cors({
    origin: ["http://localhost:8080", "http://127.0.0.1:8080"],
    credentials: true, // Allow cookies to be sent
  })
);
app.use(express.json()); // To parse JSON request bodies
app.use(express.urlencoded({ extended: true })); // To parse URL-encoded bodies

// --- Session Configuration ---
const MemoryStore = require("express-session").MemoryStore;
const sessionStorage = new MemoryStore();

app.use(
  session({
    secret: process.env.SESSION_SECRET || "63f4945d921d599f27ae4fdf5bada3f1",
    resave: false, // Don't save session if not modified.
    saveUninitialized: false, // Don't create session until something is stored.
    store: sessionStorage, // Use the in-memory store for sessions.
    // Cookie settings.
    cookie: {
      httpOnly: true, // Cookie not accessible via client-side JavaScript.
      secure: process.env.NODE_ENV === "production", // Send cookie over HTTPS in production.
      sameSite: "lax", // Protects against CSRF attacks.
      maxAge: 1800000, // Session expires in 30 minutes (1800000 ms).
    },
  })
);

// --- Check if user is authenticated ---
function isAuthenticated(req, res, next) {
  if (req.session && req.session.uid) {
    // User is authenticated with backend session
    next();
  } else {
    res.status(401).json({ message: "Unauthorized: No active session" });
  }
}

// --- Routes ---

// Static frontend files from the public directory
app.use(express.static(path.join(__dirname, "public")));

// POST /api/sessionLogin
// Endpoint to handle Firebase ID Token
// and create server-side session
app.post("/api/sessionLogin", async (req, res) => {
  const idToken = req.body.idToken;

  if (!idToken) {
    return res.status(400).json({ message: "ID Token is required." });
  }

  try {
    // Verify the ID token using Firebase Admin SDK
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const uid = decodedToken.uid;

    // Create a session for the user on our backend
    req.session.uid = uid; // Store Firebase User ID
    req.session.email = decodedToken.email; // Store email
    req.session.displayName = decodedToken.name; // Store display name

    // Log the session creation
    console.log(`User ${uid} logged in, session created.`);

    // Send success response
    res.status(200).json({ message: "Successfully logged in with session." });
  } catch (error) {
    console.error(
      "Error verifying Firebase ID token or creating session:",
      error
    );
    res.status(401).json({
      message: "Unauthorized: Invalid ID Token or session creation failed.",
    });
  }
});

// POST /api/sessionLogout
// Endpoint to destroy server-side session
app.post("/api/sessionLogout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Failed to log out." });
    }
    res.clearCookie("connect.sid"); // Clear the session cookie
    console.log("User logged out, session destroyed.");
    res.status(200).json({ message: "Successfully logged out." });
  });
});

// GET /api/me
// Example protected route to check user's session status
app.get("/api/me", isAuthenticated, (req, res) => {
  // User is authenticated
  res.status(200).json({
    message: "You are authenticated!",
    uid: req.session.uid,
    email: req.session.email,
    displayName: req.session.displayName,
  });
});

// GET /api/notes ***** Still working on part 3 of the project  *****
// Example protected route to fetch user's notes
app.get("/api/notes", isAuthenticated, (req, res) => {
  const sampleNotes = [
    {
      id: "note1",
      title: `Hello ${req.session.displayName}'s first note`,
      content: "This is a sample note.",
    },
    { id: "note2", title: "Another Note", content: "More content here." },
  ];
  res.status(200).json(sampleNotes);
});

// POST /api/notes
// Example protected route to add a note
app.post("/api/notes", isAuthenticated, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: "Title and content are required." });
  }
  console.log(`User ${req.session.uid} added note: ${title}`);
  res.status(201).json({
    message: "Note added successfully!",
    note: { title, content, authorId: req.session.uid },
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(
    "Ensure you have configured your Firebase serviceAccountKey.json path."
  );
});
