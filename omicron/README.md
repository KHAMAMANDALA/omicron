# Omicron Admin Dashboard

## Features Implemented

### 1. Firebase Integration
- Connected to your Firebase project (omicron-b4a9b)
- Authentication using Firebase Auth
- Firestore database for user management

### 2. Login Page (index.html)
- Email/password authentication
- Error handling
- Automatic redirect to dashboard on successful login

### 3. Dashboard (dashbord.html)

#### Sidebar Navigation
- Responsive drawer that can be toggled
- Navigation links for: Users, Reports, Help, Analytics, Settings
- Smooth scrolling to sections

#### Hamburger Menu
- Toggle sidebar visibility
- Works on mobile and desktop
- Smooth animations

#### Logout Button
- Signs out from Firebase
- Redirects to login page

#### Quick Stats
- Total Users count (from Firestore)
- Active Users count
- Pending Reports count

#### User Management Table
- Displays all users from Firestore 'users' collection
- Shows email and status for each user

#### Delete Button
- Deletes user from Firestore
- Confirmation dialog before deletion
- Refreshes table after deletion

#### Reset Password Button
- Sends password reset email via Firebase Auth
- Confirmation dialog before sending
- Success/error notifications

## How to Use

### Setup
1. Make sure you have a web server running (Firebase requires HTTPS or localhost)
2. Open index.html in your browser via localhost or a web server

### Login
- Use your Firebase admin credentials
- Email and password must exist in Firebase Auth

### Dashboard Operations
- Click hamburger menu (☰) to toggle sidebar
- Click on sidebar links to navigate to sections
- Use Delete button to remove users from Firestore
- Use Reset Password to send password reset emails
- Click Logout to sign out

## File Structure
```
omicron/
├── index.html          # Login page
├── dashbord.html       # Dashboard page
├── style.css           # All styles
├── app.js              # Firebase logic and functionality
└── assets/
    └── omicron.jpg     # Logo image
```

## Firebase Collections Used
- `users` - User data and management
- `reports` - Reports tracking

## Browser Requirements
- Modern browser with ES6 module support
- JavaScript enabled
- Internet connection for Firebase

## Security Notes
- Authentication is required to access dashboard
- Automatic redirect if not logged in
- Firebase security rules should be configured properly
- Admin credentials should be kept secure

## Troubleshooting
- If login fails, check Firebase console for user credentials
- Ensure Firestore has 'users' and 'reports' collections
- Check browser console for any errors
- Make sure you're running on localhost or HTTPS
