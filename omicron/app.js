// Firebase Configuration
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail, deleteUser } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore, collection, getDocs, doc, deleteDoc, query, where, updateDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyBUUFSct407qcNv806NjYfaguejAIqvtLw',
  appId: '1:277223665493:web:77da0558d7172d396689dc',
  messagingSenderId: '277223665493',
  projectId: 'omicron-b4a9b',
  authDomain: 'omicron-b4a9b.firebaseapp.com',
  storageBucket: 'omicron-b4a9b.firebasestorage.app',
  measurementId: 'G-3C6C11R915',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Test Firebase connection
console.log('Firebase initialized:', app);
console.log('Auth instance:', auth);

// Check if on login page
if (document.getElementById('loginForm')) {
  const loginForm = document.getElementById('loginForm');
  const errorMessage = document.getElementById('error-message');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    // Clear previous error
    errorMessage.textContent = '';
    
    // Show loading state
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;

    try {
      console.log('Attempting login with:', email);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('Login successful:', userCredential.user);
      
      // Redirect to dashboard
      window.location.href = 'dashbord.html';
    } catch (error) {
      console.error('Login error:', error);
      errorMessage.textContent = 'Login failed: ' + error.message;
      
      // Reset button
      submitBtn.textContent = 'Login';
      submitBtn.disabled = false;
    }
  });
}

// Check if on dashboard page
if (document.getElementById('menuToggle')) {
  const sidebar = document.getElementById('sidebar');
  const menuToggle = document.getElementById('menuToggle');
  const mainContent = document.querySelector('.main-content');
  const logoutBtn = document.getElementById('logoutBtn');

  // Check authentication
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = 'index.html';
    } else {
      loadDashboardData();
    }
  });

  // Hamburger menu toggle
  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('closed');
    mainContent.classList.toggle('expanded');
  });

  // Logout functionality
  logoutBtn.addEventListener('click', async () => {
    try {
      await signOut(auth);
      window.location.href = 'index.html';
    } catch (error) {
      alert('Logout failed: ' + error.message);
    }
  });

  // Load dashboard data
  async function loadDashboardData() {
    console.log('Loading dashboard data...');
    
    try {
      console.log('Fetching users from Firestore...');
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const users = [];
      
      usersSnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });

      console.log('Users loaded:', users.length);

      // Update stats
      document.getElementById('totalUsers').textContent = users.length;
      document.getElementById('activeUsers').textContent = users.filter(u => u.status === 'active' || !u.status).length;
      
      // Load reports count
      try {
        const reportsSnapshot = await getDocs(collection(db, 'reports'));
        document.getElementById('pendingReports').textContent = reportsSnapshot.size;
      } catch (error) {
        console.log('No reports collection found, setting to 0');
        document.getElementById('pendingReports').textContent = '0';
      }

      // Populate users table
      const tbody = document.querySelector('#usersTable tbody');
      tbody.innerHTML = '';
      
      if (users.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="3">No users found</td>';
        tbody.appendChild(row);
      } else {
        users.forEach(user => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>${user.email || 'N/A'}</td>
            <td><span class="status-badge ${(user.status || 'active').toLowerCase()}">${user.status || 'Active'}</span></td>
            <td>
              <button class="deleteBtn" data-id="${user.id}" data-email="${user.email}">Delete</button>
              <button class="resetBtn" data-email="${user.email}">Reset Password</button>
            </td>
          `;
          tbody.appendChild(row);
        });
      }

      // Add event listeners to buttons
      document.querySelectorAll('.deleteBtn').forEach(btn => {
        btn.addEventListener('click', handleDeleteUser);
      });

      document.querySelectorAll('.resetBtn').forEach(btn => {
        btn.addEventListener('click', handleResetPassword);
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      
      // Update UI to show error state
      document.getElementById('totalUsers').textContent = 'Error';
      document.getElementById('activeUsers').textContent = 'Error';
      document.getElementById('pendingReports').textContent = 'Error';
      
      const tbody = document.querySelector('#usersTable tbody');
      tbody.innerHTML = '<tr><td colspan="3">Error loading users. Check console for details.</td></tr>';
      
      alert('Error loading data: ' + error.message);
    }
  }

  // Delete user handler
  async function handleDeleteUser(e) {
    const userId = e.target.dataset.id;
    const userEmail = e.target.dataset.email;
    
    if (!confirm(`Are you sure you want to delete user: ${userEmail}?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'users', userId));
      alert('User deleted successfully');
      loadDashboardData();
    } catch (error) {
      alert('Error deleting user: ' + error.message);
    }
  }

  // Reset password handler
  async function handleResetPassword(e) {
    const userEmail = e.target.dataset.email;
    
    if (!confirm(`Send password reset email to: ${userEmail}?`)) {
      return;
    }

    try {
      await sendPasswordResetEmail(auth, userEmail);
      alert('Password reset email sent successfully');
    } catch (error) {
      alert('Error sending reset email: ' + error.message);
    }
  }

  // Navigation handlers
  document.querySelectorAll('.sidebar nav a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = e.target.getAttribute('href').substring(1);
      
      // Close drawer when clicking nav item
      sidebar.classList.add('closed');
      mainContent.classList.add('expanded');
      
      // Hide all sections first
      document.querySelectorAll('.card').forEach(section => {
        section.style.display = 'none';
      });
      
      // Show the target section
      if (target === 'overview') {
        // Show both overview and users for dashboard view
        document.getElementById('overview').style.display = 'block';
        document.getElementById('users').style.display = 'block';
      } else {
        const targetSection = document.getElementById(target);
        if (targetSection) {
          targetSection.style.display = 'block';
        }
      }
    });
  });
  
  // Initialize view - show overview and users by default
  document.getElementById('overview').style.display = 'block';
  document.getElementById('users').style.display = 'block';
  
  // Initialize drawer state
  sidebar.classList.remove('closed');
  mainContent.classList.remove('expanded');
}
