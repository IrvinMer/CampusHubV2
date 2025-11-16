// public/js/script.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

// Web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBpaHswsg-JffG0_S_y8-uVmOYK6rHpqkE",
  authDomain: "campushub-61cb9.firebaseapp.com",
  projectId: "campushub-61cb9",
  storageBucket: "campushub-61cb9.firebasestorage.app",
  messagingSenderId: "44279948039",
  appId: "1:44279948039:web:3ce6675fdd71b8e3995ba2",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app); // Get the authentication service

// --- Backend API Base URL ---

const BACKEND_URL = "http://localhost:3000";

document.addEventListener("DOMContentLoaded", () => {
  // Get references to HTML elements
  const loginButton = document.getElementById("login-button");
  const logoutButton = document.getElementById("logout-button");
  const authPromptLoginButton = document.getElementById(
    "auth-prompt-login-button"
  );
  const userDisplay = document.getElementById("user-display");
  const authPromptSection = document.getElementById("auth-prompt");
  const notesSection = document.getElementById("notes-section");
  const noteForm = document.getElementById("note-form");
  const noteTitleInput = document.getElementById("note-title");
  const noteContentInput = document.getElementById("note-content");
  const notesList = document.getElementById("notes-list");

  // State variable to track user info from our backend session
  let currentBackendUser = null;

  // --- Functions to interact with the Backend for Session Management ---

  async function createBackendSession(idToken) {
    try {
      const response = await fetch(`${BACKEND_URL}/api/sessionLogin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ idToken: idToken }),
      });

      if (response.ok) {
        console.log("Backend session successfully established!");
        // Check the backend auth status to get user data and update UI
        await checkBackendAuthStatus();
      } else {
        const errorData = await response.json();
        console.error(
          "Failed to establish backend session:",
          errorData.message
        );
        alert("Backend session failed: " + errorData.message);

        await signOut(auth);
      }
    } catch (error) {
      console.error("Network error during backend session creation:", error);
      alert("Network error during login.");
      await signOut(auth); // Force client-side logout if network fails
    }
  }

  async function destroyBackendSession() {
    try {
      const response = await fetch(`${BACKEND_URL}/api/sessionLogout`, {
        method: "POST",
        credentials: "include",
      });
      if (response.ok) {
        console.log("Backend session successfully destroyed!");
        currentBackendUser = null; // Clear local backend user state
        updateUI(); // Update UI
      } else {
        const errorData = await response.json();
        console.error("Failed to destroy backend session:", errorData.message);
        alert("Backend logout failed: " + errorData.message);
      }
    } catch (error) {
      console.error("Network error during backend session destruction:", error);
      alert("Network error during logout.");
    }
  }

  async function checkBackendAuthStatus() {
    try {
      const response = await fetch(`${BACKEND_URL}/api/me`, {
        credentials: "include",
      }); // 'include' to send session cookie
      if (response.ok) {
        const userData = await response.json();
        currentBackendUser = userData; // Store user data from backend session
        console.log("Backend authenticated user:", userData);
      } else if (response.status === 401) {
        currentBackendUser = null; // No active backend session
        console.log("No active backend session.");
        if (auth.currentUser) {
          console.warn(
            "Firebase still logged in client-side, but backend session is gone. Forcing Firebase logout."
          );
          await signOut(auth);
        }
      } else {
        console.error(
          "Error checking backend authentication status:",
          await response.text()
        );
        currentBackendUser = null;
      }
    } catch (error) {
      console.error(
        "Network error checking backend authentication status:",
        error
      );
      currentBackendUser = null;
    } finally {
      updateUI(); // Always update UI after checking status
    }
  }

  // --- Firebase Auth State Listener ---
  // This listens for changes in Firebase authentication state (login/logout client-side)
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // User is signed in with Firebase client-side
      console.log(
        "Firebase client-side user detected. Checking/creating backend session..."
      );
      if (!currentBackendUser) {
        // Only attempt to create if no backend session is active yet
        try {
          const idToken = await user.getIdToken();
          await createBackendSession(idToken);
        } catch (error) {
          console.error(
            "Failed to get Firebase ID token or create backend session:",
            error
          );
          await signOut(auth);
          updateUI();
        }
      } else {
        updateUI(); // Backend session already active, just update UI
      }
    } else {
      // User is signed out from Firebase client-side
      console.log(
        "Firebase client-side user signed out. Ensuring backend session is clear."
      );
      // If Firebase is signed out, ensure backend session is also cleared
      if (currentBackendUser) {
        await destroyBackendSession();
      } else {
        updateUI(); // Update UI if no backend session was active
      }
    }
  });

  // --- Event Listeners ---

  // Handle login button clicks
  loginButton.addEventListener("click", async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider); // onAuthStateChanged will handle the rest
      console.log("Google Sign-In initiated.");
    } catch (error) {
      console.error("Error during Google Sign-In:", error);
      alert("Login failed: " + error.message);
    }
  });

  authPromptLoginButton.addEventListener("click", async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider); // onAuthStateChanged will handle the rest
      console.log("Google Sign-In initiated (from prompt).");
    } catch (error) {
      console.error("Error during Google Sign-In (from prompt):", error);
      alert("Login failed: " + error.message);
    }
  });

  // Handle logout button click
  logoutButton.addEventListener("click", async () => {
    try {
      await signOut(auth); // onAuthStateChanged will handle the backend logout
      console.log("Firebase sign out initiated.");
    } catch (error) {
      console.error("Error during Firebase logout:", error);
      alert("Failed to log out from Firebase: " + error.message);
    }
  });

  // working progress part 3 of project
  // Handle note form submission
  noteForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = noteTitleInput.value.trim();
    const content = noteContentInput.value.trim();

    if (title && content && currentBackendUser) {
      // Check for backend user
      console.log("Attempting to add note for user:", currentBackendUser.uid);
      await addNote(title, content); // Call backend to add note
      noteTitleInput.value = "";
      noteContentInput.value = "";
    } else if (!currentBackendUser) {
      alert("Please log in to add notes.");
    } else {
      alert("Please enter both a title and content for your note.");
    }
  });

  // --- UI Update Function ---
  function updateUI() {
    if (currentBackendUser) {
      // User is logged in via backend session
      authPromptSection.style.display = "none";
      notesSection.style.display = "block";
      loginButton.style.display = "none";
      logoutButton.style.display = "inline-block";
      userDisplay.textContent = `Hello, ${
        currentBackendUser.displayName || currentBackendUser.email
      }!`;
      userDisplay.style.display = "inline-block";
      console.log("UI updated: Logged In via backend session");
      fetchAndDisplayNotes(); // Fetch and display notes for the current backend user
    } else {
      // User is logged out
      authPromptSection.style.display = "block";
      notesSection.style.display = "none";
      loginButton.style.display = "inline-block";
      logoutButton.style.display = "none";
      userDisplay.style.display = "none";
      userDisplay.textContent = "";
      console.log("UI updated: Logged Out");
      displayNotes([]); // Clear notes on logout
    }
  }

  // --- Functions to interact with backend for Notes --- **** still working progress part 3

  async function fetchAndDisplayNotes() {
    try {
      const response = await fetch(`${BACKEND_URL}/api/notes`, {
        credentials: "include",
      });
      if (response.ok) {
        const notes = await response.json();
        displayNotes(notes);
      } else if (response.status === 401) {
        // Backend session expired or invalid while trying to get notes
        console.warn(
          "Backend session expired while fetching notes. Forcing logout."
        );
        await signOut(auth); // Sign out from Firebase too
        await destroyBackendSession(); // Ensure backend session is cleared
      } else {
        console.error("Error fetching notes:", await response.text());
        displayNotes([]); // Show empty state on error
      }
    } catch (error) {
      console.error("Network error fetching notes:", error);
      displayNotes([]);
    }
  }

  async function addNote(title, content) {
    try {
      const response = await fetch(`${BACKEND_URL}/api/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, content }),
        credentials: "include", // Important: send the session cookie
      });

      if (response.ok) {
        console.log("Note added successfully!");
        fetchAndDisplayNotes(); // Refresh notes list after adding
      } else if (response.status === 401) {
        // Backend session expired or invalid while trying to add note
        console.warn(
          "Backend session expired while adding note. Forcing logout."
        );
        await signOut(auth);
        await destroyBackendSession();
      } else {
        console.error("Error adding note:", await response.text());
        alert("Failed to add note.");
      }
    } catch (error) {
      console.error("Network error adding note:", error);
      alert("Network error while adding note.");
    }
  }

  // --- Placeholder function to display notes --- ***** still working progress part 3 of notes
  function displayNotes(notes) {
    notesList.innerHTML = ""; // Clear existing notes

    if (!notes || notes.length === 0) {
      notesList.innerHTML =
        '<p class="empty-state">You don\'t have any notes yet. Add one above!</p>';
      return;
    }

    notes.forEach((note) => {
      const noteItem = document.createElement("div");
      noteItem.className = "note-item";
      noteItem.innerHTML = `
                <h3>${note.title}</h3>
                <p>${note.content}</p>
                <div class="note-actions">
                    <button class="edit-btn" data-id="${note.id}">Edit</button>
                    <button class="delete-btn" data-id="${note.id}">Delete</button>
                </div>
            `;
      notesList.appendChild(noteItem);
    });

    notesList.querySelectorAll(".edit-btn").forEach((button) => {
      button.addEventListener("click", (event) => {
        const noteId = event.target.dataset.id;
        console.log("Edit note:", noteId);
        alert("Edit functionality not yet implemented."); // This would also need backend interaction
      });
    });

    notesList.querySelectorAll(".delete-btn").forEach((button) => {
      button.addEventListener("click", (event) => {
        const noteId = event.target.dataset.id;
        console.log("Delete note:", noteId);
        alert("Delete functionality not yet implemented."); // This would also need backend interaction
      });
    });
  }

  // Initial check of backend authentication status on page load
  // For users who refresh the page while already logged in.
  checkBackendAuthStatus();
});
