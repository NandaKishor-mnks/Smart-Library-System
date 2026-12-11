# Smart Library Management System

A web-based application designed to make library management easier, faster, and more efficient.

---

## About the Project

The **Smart Library Management System** is a digital platform that helps administrators, librarians, students, and teachers manage library activities. It combines essential library operations with advanced digital features and real-time cloud synchronization via Firebase.

---

## Features

- Role-based user login and dashboards (Admin, Librarian, Student, Teacher)
- Add, update, delete, and search books
- Manage book issuing, returns, and renewals
- Track book availability and overdue fines
- Book reservations and library notifications
- Analytics reports and bulk book management

### Advanced Features

- **AI Library Assistant:** Helps users find books and library information
- **Digital ID Cards:** Generates ID cards with QR codes
- **QR and Barcode Scanning:** Simplifies book identification and check-in/out
- **Smart Shelf Audit:** Helps identify misplaced books
- **Reading Room Booking:** Allows users to reserve study seats
- **Syllabus Hub:** Provides semester-wise book recommendations
- **No-Dues Certificate:** Generates downloadable PDF certificates
- **UPI Payment Interface:** Provides QR-based fine payment
- **Wishlist and Reviews:** Supports book suggestions and feedback
- **Theme Settings:** Supports light and dark modes

---

## Technologies Used

- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Backend & Database:** Firebase Authentication, Cloud Firestore
- **Libraries:** Chart.js, jsPDF, SheetJS (XLSX), HTML5 QR Code, QRCode.js
- **Deployment:** GitHub Pages & GitHub Actions (with encrypted repository secrets)

---

## Project Structure

```text
Smart-library-management-system/
├── .github/
│   └── workflows/
│       └── deploy.yml          # Auto-injects Firebase config secret on GitHub Pages deploy
├── index.html
├── style.css
├── script.js
├── smart-features.js
├── firebase-config.example.js  # Template for Firebase credentials (rename to firebase-config.js)
├── firebase-bridge.js
└── README.md
```

---

## How to Run (With Your Own Firebase API Key)

To keep live credentials secure, this repository includes `firebase-config.example.js` instead of active API keys. Follow these steps to run your own instance:

1. **Clone or download the repository:**
   ```bash
   git clone [https://github.com/NandaKishor-mnks/Smart-library-management-system.git](https://github.com/NandaKishor-mnks/Smart-library-management-system.git)
   cd Smart-library-management-system
   ```
2. **Create a free Firebase project:**
   - Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
   - Register a **Web App** (`</>`) to get your `firebaseConfig` object.
   - Enable **Authentication** (Email/Password sign-in method) and **Cloud Firestore**.
3. **Configure your Firebase credentials:**
   - Make a copy of `firebase-config.example.js` and rename it to **`firebase-config.js`**.
   - Replace the placeholder values (`YOUR_API_KEY`, `YOUR_PROJECT_ID`, etc.) with your own Firebase Web App credentials.
4. **Run locally:**
   - Open the project folder in **Visual Studio Code**.
   - Start the app using the **Live Server** extension and open it in your browser.
5. **Optional — Deploy to your own GitHub Pages:**
   - Add your full `firebase-config.js` contents as a repository secret named `FIREBASE_CONFIG_JS` under **Settings → Secrets and variables → Actions**.
   - Set **Settings → Pages → Source** to **GitHub Actions**.

---

## Demo Admin Login

The following credentials are provided for demonstration and testing purposes on the live demo:

- **Email:** `admin@university.edu`
- **Password:** `admin123`

> **Note:** These are sample credentials intended only for this academic demonstration project.

---

## Project Objective

To develop a modern digital library system that reduces manual work, improves book management, and provides easy, real-time access to library services.

---

## Live Demo

👉 **[Smart Library Management System — Live Demo](https://nandakishor-mnks.github.io/Smart-library-management-system/)**

> **Security Note:** Live API keys are restricted by HTTP referrer and stored via GitHub Actions Secrets so visitors can safely test the live demo while developers can cleanly clone and configure their own Firebase backend.
