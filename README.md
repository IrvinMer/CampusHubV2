# CampusHub: Secure Full-Stack Application with Firebase Authentication and Server-Side Sessions

​CampusHub is a full-stack web application demonstrating secure user authentication using Google Sign-In via Firebase, coupled with a robust server-side session management system.​This project prioritizes security by implementing HttpOnly, Secure, and SameSite cookies to protect user sessions.

## Features

- **Google Sign-In**: Seamless authentication using Google accounts.
- **Secure Server-Side Sessions**: User sessions are managed on the server, enhanced with strong cookie security attributes.
- **Note Management**: Users can create, view, and delete personal notes.
- **Protected Endpoints**: API routes are secured, requiring an active session for access.
- **Session Refresh**: Sessions are automatically extended upon user activity.

## How the App Works (Authentication & Sessions)

CampusHub employs a two-pronged approach for authentication and session management, combining client-side Firebase authentication with server-side session handling for enhanced security.

### 1. Google Login (Firebase Client + Server Session)

1.  **Client-Side Google Sign-In**:

    - When a user clicks "Login with Google", the frontend (`public/js/script.js`) initiates the Google Sign-In process using the Firebase JavaScript SDK (`signInWithPopup`).
    - Firebase handles the OAuth 2.0 flow, redirecting the user to Google for authentication.
    - Upon successful authentication, Google returns an ID token to the Firebase client SDK.

2.  **Server-Side Session Creation**:
    - The `onAuthStateChanged` listener in `script.js` detects the successful Firebase login.
    - It extracts the Firebase ID token from the authenticated user and sends it to the backend's `/api/sessionLogin` endpoint.
    - The backend (`server.js`) uses the Firebase Admin SDK to verify the ID token's authenticity.
    - If valid, the backend creates a server-side session for the user, storing essential user information (`uid`, `email`, `displayName`) in `req.session`.
    - A secure session cookie (`campushub.sid`) is then issued to the user's browser as part of the response.

### 2. Session & Cookie Handling

The session cookie issued by the backend is configured with strict security attributes to protect user data.

A typical `Set-Cookie` header for CampusHub's session might look like this:

- **`HttpOnly`**: Prevents client-side JavaScript from accessing the cookie, guarding against XSS attacks.

- **`Secure`**: Ensures the cookie is only transmitted over encrypted HTTPS connections, preventing interception.

- **`SameSite=Lax`**: Provides protection against Cross-Site Request Forgery (CSRF) by restricting when the browser sends the cookie with cross-site requests.

- **`Max-Age=1800`**: Sets the cookie's expiration to 30 minutes (1800 seconds). This makes sessions short-lived, reducing risk, but they are refreshed with user activity.

### 3. Logout and Session Destruction

The logout process ensures that both client-side and server-side sessions are properly terminated.

1.  **User Initiates Logout**: The user clicks the "Logout" button.

2.  **Client-Side Logout**: The frontend (`script.js`) calls `signOut(auth)` to log the user out of Firebase on the client.

3.  **Server-Side Session Destruction**:

    - The `onAuthStateChanged` listener detects the Firebase client-side logout.

    - It then sends a request to the backend's `/api/sessionLogout` endpoint.

    - The backend (`server.js`) destroys the corresponding server-side session data using `req.session.destroy()`.

    - It also instructs the browser to clear the session cookie (`res.clearCookie("connect.sid")`).

4.  **Unauthorized Access**: After logout, attempts to access protected routes (like `/api/notes` or `/api/me`) will result in a `401 Unauthorized` response, as there is no longer a valid server-side session.

## Technologies Used

- **Frontend**: HTML, CSS, JavaScript

- **Frontend Libraries**: Firebase Client SDK (`firebase/app`, `firebase/auth`)

- **Backend**: Node.js, Express.js

- **Backend Libraries**: Firebase Admin SDK (`firebase-admin`), `express-session`, `cors`

- **Session Storage**: In-memory `express-session` store (for demonstration)

## Getting Started

Follow these steps to set up and run the CampusHub application locally.

### Prerequisites

- Node.js (LTS version recommended) and npm installed.

- A Firebase Project set up in the Firebase Console.

### Setup Instructions

1.  **Clone the Repository**:

2.  **Firebase Project Configuration**:

    - **Create a Firebase Project**: If you don't have one, go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.

    - **Enable Google Sign-In**: In your Firebase project, navigate to "Authentication" > "Sign-in method" and enable "Google".

    - **Add a Web App**: Register a new web app in your Firebase project settings. Copy the `firebaseConfig` object provided by Firebase.

    - **Generate Service Account Key**: Go to `Project settings` > `Service accounts`. Click "Generate new private key" and download the JSON file. Rename this file to `serviceAccountKey.json` and place it in the **root directory of your project** (e.g., alongside `server.js`).

      - **IMPORTANT**: Add `serviceAccountKey.json` to your `.gitignore` file to prevent it from being committed to version control.

3.  **Update Frontend Firebase Configuration**:

    - Open `public/js/script.js`.

    - Replace the existing `firebaseConfig` object with the one you copied from your Firebase web app settings. It should look similar to this:

    git clone <repository-url>

cd CampusHub

```

    *(The provided `script.js` already has a configuration, but it's good practice to ensure it matches your specific Firebase project if you created a new one.)*
```
