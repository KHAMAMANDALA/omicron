// Firebase Configuration
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail, createUserWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore, collection, getDocs, doc, deleteDoc, addDoc, serverTimestamp, updateDoc, orderBy, query } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';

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
const storage = getStorage(app);

// Login Page
if (document.getElementById('loginForm')) {
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
      await signInWithEmailAndPassword(auth, email, password);
      window.location.href = 'dashbord.html';
    } catch (error) {
      document.getElementById('error-message').textContent = 'Login failed: ' + error.message;
    }
  });
}

// Dashboard Page
if (document.getElementById('menuToggle')) {
  const sidebar = document.getElementById('sidebar');
  const menuToggle = document.getElementById('menuToggle');
  const mainContent = document.querySelector('.main-content');

  // Auth check
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = 'index.html';
    } else {
      initializeDashboard();
      loadDashboardData();
    }
  });

  // Initialize dashboard - show overview by default
  function initializeDashboard() {
    document.querySelectorAll('.card').forEach(card => {
      card.style.display = 'none';
    });
    document.getElementById('overview').style.display = 'block';
  }

  // Function to close sidebar
  function closeSidebar() {
    sidebar.classList.add('closed');
    mainContent.classList.remove('expanded');
  }

  // Drawer toggle
  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('closed');
    mainContent.classList.toggle('expanded');
  });

  // Close sidebar button
  const sidebarClose = document.getElementById('sidebarClose');
  if (sidebarClose) {
    sidebarClose.addEventListener('click', closeSidebar);
  }

  // Close sidebar when clicking backdrop
  document.addEventListener('click', (e) => {
    const isClickOnSidebar = sidebar.contains(e.target);
    const isClickOnToggle = menuToggle.contains(e.target);
    
    if (!isClickOnSidebar && !isClickOnToggle && !sidebar.classList.contains('closed')) {
      closeSidebar();
    }
  });

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = 'index.html';
  });

  // Navigation
  document.querySelectorAll('.sidebar nav a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = e.target.getAttribute('href').substring(1);
      
      // Hide all sections
      document.querySelectorAll('.card').forEach(card => {
        card.style.display = 'none';
      });
      
      // Show target section
      const targetSection = document.getElementById(targetId);
      if (targetSection) {
        targetSection.style.display = 'block';
        
        // Load data when sections are shown
        if (targetId === 'notifications') {
          loadUsersList();
          loadNotifications();
          setupNotificationHandlers();
        } else if (targetId === 'reports') {
          loadReports();
        } else if (targetId === 'help') {
          loadHelpTickets();
        } else if (targetId === 'settings') {
          loadAdminSettings();
        } else if (targetId === 'messages') {
          loadGlobalMessages();
          setupGlobalMessageHandlers();
        }
      }
      
      // Close drawer on mobile
      if (window.innerWidth <= 768) {
        sidebar.classList.add('closed');
        mainContent.classList.remove('expanded');
      }
    });
  });

  // Setup notification handlers
  function setupNotificationHandlers() {
    const sendNotificationBtn = document.getElementById('sendNotificationBtn');
    if (sendNotificationBtn && !sendNotificationBtn.hasAttribute('data-listener')) {
      sendNotificationBtn.setAttribute('data-listener', 'true');
      
      // Setup radio button handlers after a short delay to ensure DOM is ready
      setTimeout(() => {
        document.querySelectorAll('input[name="targetType"]').forEach(radio => {
          radio.addEventListener('change', (e) => {
            const userSelectionBox = document.getElementById('userSelectionBox');
            if (e.target.value === 'specific') {
              userSelectionBox.style.display = 'block';
            } else {
              userSelectionBox.style.display = 'none';
            }
          });
        });
        
        // Search functionality
        const userSearch = document.getElementById('userSearch');
        if (userSearch) {
          userSearch.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const userItems = document.querySelectorAll('.user-item');
            userItems.forEach(item => {
              const email = item.querySelector('span').textContent.toLowerCase();
              if (email.includes(searchTerm)) {
                item.style.display = 'block';
              } else {
                item.style.display = 'none';
              }
            });
          });
        }
      }, 100);
      
      sendNotificationBtn.addEventListener('click', async () => {
        const notificationText = document.getElementById('notificationText').value.trim();
        const targetTypeElement = document.querySelector('input[name="targetType"]:checked');
        
        if (!notificationText) {
          alert('Please enter a notification message');
          return;
        }
        
        if (!targetTypeElement) {
          alert('Please select a target type');
          return;
        }
        
        const targetType = targetTypeElement.value;
        let selectedUsers = [];
        let targetDisplay = 'All Users';
        
        if (targetType === 'specific') {
          const checkedUsers = document.querySelectorAll('.user-checkbox:checked');
          if (checkedUsers.length === 0) {
            alert('Please select at least one user');
            return;
          }
          selectedUsers = Array.from(checkedUsers).map(cb => cb.value);
          const userEmails = Array.from(checkedUsers).map(cb => cb.dataset.email);
          targetDisplay = userEmails.join(', ');
        }
        
        // Show sending state
        sendNotificationBtn.textContent = 'Sending...';
        sendNotificationBtn.disabled = true;
        
        try {
          const notificationData = {
            message: notificationText,
            timestamp: new Date(),
            type: targetType === 'all' ? 'global' : 'user',
            targetUsers: targetType === 'all' ? null : selectedUsers
          };
          
          const docRef = await addDoc(collection(db, 'notifications'), notificationData);
          
          console.log('Notification sent successfully');
          document.getElementById('notificationText').value = '';
          
          // Reset selections
          if (targetType === 'specific') {
            document.querySelectorAll('.user-checkbox:checked').forEach(cb => cb.checked = false);
          }
          
          // Immediately add to table
          addNotificationToTable({
            id: docRef.id,
            message: notificationText,
            timestamp: new Date(),
            target: targetDisplay
          });
          
        } catch (error) {
          console.error('Error sending notification:', error);
          alert('Error sending notification: ' + error.message);
        } finally {
          sendNotificationBtn.textContent = 'Send Notification';
          sendNotificationBtn.disabled = false;
        }
      });
    }
  }

  // Load users list for notification selection
  async function loadUsersList() {
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersList = document.getElementById('usersList');
      
      if (!usersList) {
        console.error('usersList element not found');
        return;
      }
      
      usersList.innerHTML = '';
      
      if (usersSnapshot.empty) {
        usersList.innerHTML = '<div style="padding: 10px; color: #888;">No users found</div>';
        return;
      }
      
      usersSnapshot.forEach((doc) => {
        const user = doc.data();
        if (user.email) {
          const userItem = document.createElement('div');
          userItem.className = 'user-item';
          userItem.style.cssText = 'padding: 8px; border-bottom: 1px solid #444; display: flex; align-items: center;';
          
          userItem.innerHTML = `
            <input type="checkbox" class="user-checkbox" value="${doc.id}" data-email="${user.email}" style="margin-right: 8px;">
            <span>${user.email}</span>
          `;
          
          usersList.appendChild(userItem);
        }
      });
      
      console.log('Users loaded:', usersList.children.length);
    } catch (error) {
      console.error('Error loading users:', error);
      const usersList = document.getElementById('usersList');
      if (usersList) {
        usersList.innerHTML = '<div style="padding: 10px; color: #ff4444;">Error loading users</div>';
      }
    }
  }

  // Add notification to table
  function addNotificationToTable(notification) {
    const tbody = document.querySelector('#notificationsTable tbody');
    if (!tbody) return;
    
    // Clear "no notifications" message if present
    if (tbody.innerHTML.includes('No notifications sent')) {
      tbody.innerHTML = '';
    }
    
    const row = document.createElement('tr');
    let timestamp;
    
    if (notification.timestamp instanceof Date) {
      timestamp = notification.timestamp.toLocaleString();
    } else if (notification.timestamp && notification.timestamp.toDate) {
      timestamp = notification.timestamp.toDate().toLocaleString();
    } else {
      timestamp = new Date().toLocaleString();
    }
    
    row.innerHTML = `
      <td>${notification.message}</td>
      <td>${timestamp}</td>
      <td>
        <button class="resetBtn" onclick="editNotif('${notification.id}', '${notification.message.replace(/'/g, "&apos;")}')">Edit</button>
        <button class="deleteBtn" onclick="deleteNotif('${notification.id}')">Delete</button>
      </td>
    `;
    
    // Add to top of table
    tbody.insertBefore(row, tbody.firstChild);
  }

  // Load notifications
  async function loadNotifications() {
    const tbody = document.querySelector('#notificationsTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="3">Loading notifications...</td></tr>';
    
    try {
      const notificationsSnapshot = await getDocs(collection(db, 'notifications'));
      tbody.innerHTML = '';
      
      if (notificationsSnapshot.empty) {
        tbody.innerHTML = '<tr><td colspan="3">No notifications sent</td></tr>';
        return;
      }
      
      const notifications = [];
      notificationsSnapshot.forEach((doc) => {
        notifications.push({ id: doc.id, ...doc.data() });
      });
      
      // Sort by timestamp (newest first)
      notifications.sort((a, b) => {
        const aTime = a.timestamp instanceof Date ? a.timestamp : new Date(a.timestamp);
        const bTime = b.timestamp instanceof Date ? b.timestamp : new Date(b.timestamp);
        return bTime - aTime;
      });
      
      notifications.forEach((notification) => {
        addNotificationToTable(notification);
      });
      
    } catch (error) {
      console.error('Error loading notifications:', error);
      tbody.innerHTML = '<tr><td colspan="3">Error loading notifications</td></tr>';
    }
  }

  // Global functions for edit/delete
  window.editNotif = async function(id, currentMessage) {
    const newMessage = prompt('Edit notification:', currentMessage.replace(/&apos;/g, "'"));
    if (newMessage && newMessage.trim() !== currentMessage.replace(/&apos;/g, "'")) {
      try {
        await updateDoc(doc(db, 'notifications', id), {
          message: newMessage.trim()
        });
        loadNotifications();
      } catch (error) {
        alert('Error updating notification: ' + error.message);
      }
    }
  };

  window.deleteNotif = async function(id) {
    if (confirm('Delete this notification?')) {
      try {
        await deleteDoc(doc(db, 'notifications', id));
        loadNotifications();
      } catch (error) {
        alert('Error deleting notification: ' + error.message);
      }
    }
  };

  // Load reports
  async function loadReports() {
    const tbody = document.querySelector('#reportsTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="6">Loading reports...</td></tr>';
    
    try {
      const reportsSnapshot = await getDocs(collection(db, 'reports'));
      const usersSnapshot = await getDocs(collection(db, 'users'));
      
      // Create users map
      const usersMap = {};
      usersSnapshot.forEach((doc) => {
        const user = doc.data();
        usersMap[doc.id] = user.email || 'Unknown User';
      });
      
      tbody.innerHTML = '';
      
      if (reportsSnapshot.empty) {
        tbody.innerHTML = '<tr><td colspan="6">No reports found</td></tr>';
        return;
      }
      
      // Group reports by reported user
      const reportsByUser = {};
      reportsSnapshot.forEach((doc) => {
        const report = doc.data();
        const reportedUserId = report.reportedUserId;
        
        if (!reportsByUser[reportedUserId]) {
          reportsByUser[reportedUserId] = {
            reports: [],
            count: 0
          };
        }
        
        reportsByUser[reportedUserId].reports.push({
          id: doc.id,
          ...report
        });
        reportsByUser[reportedUserId].count++;
      });
      
      // Display grouped reports
      Object.keys(reportsByUser).forEach(userId => {
        const userReports = reportsByUser[userId];
        const latestReport = userReports.reports.sort((a, b) => 
          new Date(b.timestamp) - new Date(a.timestamp)
        )[0];
        
        const row = document.createElement('tr');
        const reportedUserEmail = usersMap[userId] || 'Unknown User';
        const timestamp = latestReport.timestamp ? new Date(latestReport.timestamp).toLocaleString() : 'Unknown';
        
        row.innerHTML = `
          <td>${reportedUserEmail}</td>
          <td>${latestReport.title || 'No title'}</td>
          <td style="max-width: 200px; word-wrap: break-word;">${latestReport.reason || 'No reason provided'}</td>
          <td><span style="background: #ff4444; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px;">${userReports.count}</span></td>
          <td>${timestamp}</td>
          <td>
            <button class="resetBtn" onclick="sendWarning('${userId}', '${reportedUserEmail.replace(/'/g, "&apos;")}')">Send Warning</button>
            <button class="deleteBtn" onclick="disableAccount('${userId}', '${reportedUserEmail.replace(/'/g, "&apos;")}')">Disable Account</button>
          </td>
        `;
        
        tbody.appendChild(row);
      });
      
    } catch (error) {
      console.error('Error loading reports:', error);
      tbody.innerHTML = '<tr><td colspan="6">Error loading reports</td></tr>';
    }
  }

  // Send warning to reported user
  window.sendWarning = async function(userId, userEmail) {
    const reason = prompt(`Send warning to ${userEmail.replace(/&apos;/g, "'")}. Enter warning message:`, 'Your account has received reports. Please review our community guidelines.');
    
    if (reason && reason.trim()) {
      try {
        await addDoc(collection(db, 'notifications'), {
          message: `⚠️ WARNING: ${reason.trim()}`,
          timestamp: new Date(),
          type: 'user',
          targetUsers: [userId]
        });
        
        alert('Warning sent successfully!');
      } catch (error) {
        alert('Error sending warning: ' + error.message);
      }
    }
  };

  // Disable user account
  window.disableAccount = async function(userId, userEmail) {
    if (confirm(`Disable account for ${userEmail.replace(/&apos;/g, "'")}? This action can be reversed later.`)) {
      try {
        await updateDoc(doc(db, 'users', userId), {
          status: 'disabled',
          disabledAt: new Date(),
          disabledReason: 'Account disabled due to reports'
        });
        
        // Send notification to user
        await addDoc(collection(db, 'notifications'), {
          message: '🚫 Your account has been disabled due to multiple reports. Contact support for assistance.',
          timestamp: new Date(),
          type: 'user',
          targetUsers: [userId]
        });
        
        alert('Account disabled successfully!');
        loadReports();
        loadDashboardData();
      } catch (error) {
        alert('Error disabling account: ' + error.message);
      }
    }
  };

  // Load help tickets
  async function loadHelpTickets() {
    const tbody = document.querySelector('#helpTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="6">Loading help tickets...</td></tr>';
    
    try {
      const helpSnapshot = await getDocs(collection(db, 'help'));
      const usersSnapshot = await getDocs(collection(db, 'users'));
      
      // Create users map
      const usersMap = {};
      usersSnapshot.forEach((doc) => {
        const user = doc.data();
        usersMap[doc.id] = user.email || 'Unknown User';
      });
      
      tbody.innerHTML = '';
      
      if (helpSnapshot.empty) {
        tbody.innerHTML = '<tr><td colspan="6">No help tickets found</td></tr>';
        return;
      }
      
      const tickets = [];
      helpSnapshot.forEach((doc) => {
        tickets.push({ id: doc.id, ...doc.data() });
      });
      
      // Sort by timestamp (newest first)
      tickets.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      tickets.forEach((ticket) => {
        const row = document.createElement('tr');
        const userEmail = usersMap[ticket.userId] || 'Unknown User';
        const timestamp = ticket.timestamp ? new Date(ticket.timestamp).toLocaleString() : 'Unknown';
        const status = ticket.status || 'open';
        
        row.innerHTML = `
          <td>${userEmail}</td>
          <td>${ticket.subject || 'No subject'}</td>
          <td style="max-width: 250px; word-wrap: break-word;">${ticket.message || 'No message'}</td>
          <td>${timestamp}</td>
          <td><span style="background: ${status === 'closed' ? '#00ff88' : '#ff8800'}; color: ${status === 'closed' ? '#000' : '#fff'}; padding: 2px 8px; border-radius: 12px; font-size: 12px;">${status}</span></td>
          <td>
            <button class="resetBtn" onclick="replyToTicket('${ticket.id}', '${ticket.userId}', '${userEmail.replace(/'/g, "&apos;")}')">Reply</button>
            <button class="deleteBtn" onclick="closeTicket('${ticket.id}')">Close</button>
          </td>
        `;
        
        tbody.appendChild(row);
      });
      
    } catch (error) {
      console.error('Error loading help tickets:', error);
      tbody.innerHTML = '<tr><td colspan="6">Error loading help tickets</td></tr>';
    }
  }

  // Reply to help ticket
  window.replyToTicket = async function(ticketId, userId, userEmail) {
    const reply = prompt(`Reply to ${userEmail.replace(/&apos;/g, "'")}:`, 'Thank you for contacting support. ');
    
    if (reply && reply.trim()) {
      try {
        // Send notification to user
        await addDoc(collection(db, 'notifications'), {
          message: `💬 Support Reply: ${reply.trim()}`,
          timestamp: new Date(),
          type: 'user',
          targetUsers: [userId]
        });
        
        // Update ticket status
        await updateDoc(doc(db, 'help', ticketId), {
          status: 'replied',
          lastReply: reply.trim(),
          repliedAt: new Date()
        });
        
        alert('Reply sent successfully!');
        loadHelpTickets();
      } catch (error) {
        alert('Error sending reply: ' + error.message);
      }
    }
  };

  // Close help ticket
  window.closeTicket = async function(ticketId) {
    if (confirm('Close this help ticket?')) {
      try {
        await updateDoc(doc(db, 'help', ticketId), {
          status: 'closed',
          closedAt: new Date()
        });
        
        alert('Ticket closed successfully!');
        loadHelpTickets();
      } catch (error) {
        alert('Error closing ticket: ' + error.message);
      }
    }
  };

  // Load admin settings
  async function loadAdminSettings() {
    loadUsersForPromotion();
    loadCurrentAdmins();
    setupAdminHandlers();
  }

  // Setup admin management handlers
  function setupAdminHandlers() {
    const createAdminBtn = document.getElementById('createAdminBtn');
    const promoteUserBtn = document.getElementById('promoteUserBtn');
    
    if (createAdminBtn && !createAdminBtn.hasAttribute('data-listener')) {
      createAdminBtn.setAttribute('data-listener', 'true');
      createAdminBtn.addEventListener('click', createAdminAccount);
    }
    
    if (promoteUserBtn && !promoteUserBtn.hasAttribute('data-listener')) {
      promoteUserBtn.setAttribute('data-listener', 'true');
      promoteUserBtn.addEventListener('click', promoteUserToSuperAdmin);
    }
  }

  // Create admin account
  async function createAdminAccount() {
    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;
    const role = document.getElementById('adminRole').value;
    const createBtn = document.getElementById('createAdminBtn');
    
    if (!email || !password) {
      alert('Please enter email and password');
      return;
    }
    
    if (password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }
    
    // Show loading state
    createBtn.textContent = 'Creating...';
    createBtn.disabled = true;
    
    try {
      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const userId = userCredential.user.uid;
      
      // Add user to users collection with admin role
      await addDoc(collection(db, 'users'), {
        email: email,
        role: role,
        status: 'active',
        createdAt: new Date(),
        createdBy: auth.currentUser.uid
      });
      
      alert(`✅ ${role} account created successfully!`);
      
      // Clear form
      document.getElementById('adminEmail').value = '';
      document.getElementById('adminPassword').value = '';
      
      loadCurrentAdmins();
      loadUsersForPromotion();
      
    } catch (error) {
      alert('❌ Error creating admin: ' + error.message);
    } finally {
      createBtn.textContent = 'Create Admin';
      createBtn.disabled = false;
    }
  }

  // Load users for promotion dropdown
  async function loadUsersForPromotion() {
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const select = document.getElementById('promoteUserSelect');
      
      if (!select) {
        console.error('promoteUserSelect element not found');
        return;
      }
      
      select.innerHTML = '<option value="">Select a user...</option>';
      
      if (usersSnapshot.empty) {
        select.innerHTML = '<option value="">No users found</option>';
        return;
      }
      
      let userCount = 0;
      usersSnapshot.forEach((doc) => {
        const user = doc.data();
        if (user.email && (!user.role || user.role === 'user')) {
          const option = document.createElement('option');
          option.value = doc.id;
          option.textContent = user.email;
          select.appendChild(option);
          userCount++;
        }
      });
      
      if (userCount === 0) {
        select.innerHTML = '<option value="">No regular users found</option>';
      }
      
      console.log('Users for promotion loaded:', userCount);
    } catch (error) {
      console.error('Error loading users for promotion:', error);
      const select = document.getElementById('promoteUserSelect');
      if (select) {
        select.innerHTML = '<option value="">Error loading users</option>';
      }
    }
  }

  // Promote user to super admin
  async function promoteUserToSuperAdmin() {
    const userId = document.getElementById('promoteUserSelect').value;
    const promoteBtn = document.getElementById('promoteUserBtn');
    
    if (!userId) {
      alert('Please select a user to promote');
      return;
    }
    
    const userEmail = document.getElementById('promoteUserSelect').options[document.getElementById('promoteUserSelect').selectedIndex].text;
    
    if (confirm(`Promote ${userEmail} to Super Admin?`)) {
      // Show loading state
      promoteBtn.textContent = 'Promoting...';
      promoteBtn.disabled = true;
      
      try {
        await updateDoc(doc(db, 'users', userId), {
          role: 'superadmin',
          promotedAt: new Date(),
          promotedBy: auth.currentUser.uid
        });
        
        // Send notification to promoted user
        await addDoc(collection(db, 'notifications'), {
          message: '🎉 Congratulations! You have been promoted to Super Admin.',
          timestamp: new Date(),
          type: 'user',
          targetUsers: [userId]
        });
        
        alert('✅ User promoted to Super Admin successfully!');
        loadCurrentAdmins();
        loadUsersForPromotion();
        
      } catch (error) {
        alert('❌ Error promoting user: ' + error.message);
      } finally {
        promoteBtn.textContent = 'Promote to Super Admin';
        promoteBtn.disabled = false;
      }
    }
  }

  // Load current admins
  async function loadCurrentAdmins() {
    const tbody = document.querySelector('#adminsTable tbody');
    if (!tbody) {
      console.error('adminsTable tbody not found');
      return;
    }
    
    tbody.innerHTML = '<tr><td colspan="4">Loading admins...</td></tr>';
    
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      tbody.innerHTML = '';
      
      if (usersSnapshot.empty) {
        tbody.innerHTML = '<tr><td colspan="4">No users found in database</td></tr>';
        return;
      }
      
      const admins = [];
      usersSnapshot.forEach((doc) => {
        const user = doc.data();
        if (user.role && (user.role === 'admin' || user.role === 'superadmin')) {
          admins.push({ id: doc.id, ...user });
        }
      });
      
      if (admins.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4">No admins found</td></tr>';
        return;
      }
      
      admins.forEach((admin) => {
        const row = document.createElement('tr');
        let createdAt = 'Unknown';
        
        if (admin.createdAt) {
          try {
            if (admin.createdAt.toDate) {
              createdAt = admin.createdAt.toDate().toLocaleDateString();
            } else {
              createdAt = new Date(admin.createdAt).toLocaleDateString();
            }
          } catch (e) {
            createdAt = 'Invalid Date';
          }
        }
        
        row.innerHTML = `
          <td>${admin.email || 'No email'}</td>
          <td><span style="background: ${admin.role === 'superadmin' ? '#ff8800' : '#00d4ff'}; color: ${admin.role === 'superadmin' ? '#fff' : '#000'}; padding: 2px 8px; border-radius: 12px; font-size: 12px;">${admin.role}</span></td>
          <td>${createdAt}</td>
          <td>
            ${admin.role !== 'superadmin' ? `<button class="deleteBtn" onclick="removeAdmin('${admin.id}', '${admin.email || 'Unknown'}')">Remove Admin</button>` : '<span style="color: #888;">Protected</span>'}
          </td>
        `;
        
        tbody.appendChild(row);
      });
      
      console.log('Admins loaded:', admins.length);
      
    } catch (error) {
      console.error('Error loading admins:', error);
      tbody.innerHTML = '<tr><td colspan="4">Error loading admins: ' + error.message + '</td></tr>';
    }
  }

  // Remove admin
  window.removeAdmin = async function(userId, userEmail) {
    if (confirm(`Remove admin privileges from ${userEmail}?`)) {
      const button = event.target;
      const originalText = button.textContent;
      
      // Show loading state
      button.textContent = 'Removing...';
      button.disabled = true;
      
      try {
        await updateDoc(doc(db, 'users', userId), {
          role: 'user',
          removedAt: new Date(),
          removedBy: auth.currentUser.uid
        });
        
        alert('✅ Admin privileges removed successfully!');
        loadCurrentAdmins();
        loadUsersForPromotion();
        
      } catch (error) {
        alert('❌ Error removing admin: ' + error.message);
      } finally {
        button.textContent = originalText;
        button.disabled = false;
      }
    }
  };

  // Setup global message handlers
  function setupGlobalMessageHandlers() {
    const sendBtn = document.getElementById('sendGlobalMessageBtn');
    if (sendBtn && !sendBtn.hasAttribute('data-listener')) {
      sendBtn.setAttribute('data-listener', 'true');
      sendBtn.addEventListener('click', sendGlobalMessage);
    }
  }

  // Send global message with attachments
  async function sendGlobalMessage() {
    const messageText = document.getElementById('globalMessageText').value.trim();
    const attachments = document.getElementById('messageAttachments').files;
    const sendBtn = document.getElementById('sendGlobalMessageBtn');
    
    if (!messageText && attachments.length === 0) {
      alert('Please enter a message or select attachments');
      return;
    }
    
    sendBtn.textContent = 'Sending...';
    sendBtn.disabled = true;
    
    try {
      const attachmentUrls = [];
      
      // Upload attachments if any
      if (attachments.length > 0) {
        for (let i = 0; i < attachments.length; i++) {
          const file = attachments[i];
          
          if (file.size > 10 * 1024 * 1024) {
            alert(`File ${file.name} is too large. Max size is 10MB.`);
            continue;
          }
          
          const storageRef = ref(storage, `global-messages/${Date.now()}_${file.name}`);
          const snapshot = await uploadBytes(storageRef, file);
          const downloadURL = await getDownloadURL(snapshot.ref);
          
          attachmentUrls.push({
            name: file.name,
            url: downloadURL,
            type: file.type,
            size: file.size
          });
        }
      }
      
      // Save message to database
      await addDoc(collection(db, 'globalMessages'), {
        message: messageText,
        attachments: attachmentUrls,
        timestamp: new Date(),
        sentBy: auth.currentUser.uid
      });
      
      alert('✅ Global message sent successfully!');
      
      // Clear form
      document.getElementById('globalMessageText').value = '';
      document.getElementById('messageAttachments').value = '';
      
      loadGlobalMessages();
      
    } catch (error) {
      alert('❌ Error sending message: ' + error.message);
    } finally {
      sendBtn.textContent = 'Send Global Message';
      sendBtn.disabled = false;
    }
  }

  // Load global messages
  async function loadGlobalMessages() {
    const tbody = document.querySelector('#globalMessagesTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="4">Loading messages...</td></tr>';
    
    try {
      const messagesSnapshot = await getDocs(collection(db, 'globalMessages'));
      tbody.innerHTML = '';
      
      if (messagesSnapshot.empty) {
        tbody.innerHTML = '<tr><td colspan="4">No global messages sent</td></tr>';
        return;
      }
      
      const messages = [];
      messagesSnapshot.forEach((doc) => {
        messages.push({ id: doc.id, ...doc.data() });
      });
      
      // Sort by timestamp (newest first)
      messages.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      messages.forEach((message) => {
        const row = document.createElement('tr');
        const timestamp = message.timestamp ? new Date(message.timestamp).toLocaleString() : 'Unknown';
        
        let attachmentsDisplay = 'None';
        if (message.attachments && message.attachments.length > 0) {
          attachmentsDisplay = message.attachments.map(att => 
            `<a href="${att.url}" target="_blank" style="color: #00d4ff; text-decoration: none;">${att.name}</a>`
          ).join(', ');
        }
        
        row.innerHTML = `
          <td style="max-width: 250px; word-wrap: break-word;">${message.message || 'No text'}</td>
          <td style="max-width: 200px; word-wrap: break-word;">${attachmentsDisplay}</td>
          <td>${timestamp}</td>
          <td>
            <button class="deleteBtn" onclick="deleteGlobalMessage('${message.id}')">Delete</button>
          </td>
        `;
        
        tbody.appendChild(row);
      });
      
    } catch (error) {
      console.error('Error loading global messages:', error);
      tbody.innerHTML = '<tr><td colspan="4">Error loading messages</td></tr>';
    }
  }

  // Delete global message
  window.deleteGlobalMessage = async function(messageId) {
    if (confirm('Delete this global message?')) {
      const button = event.target;
      button.textContent = 'Deleting...';
      button.disabled = true;
      
      try {
        await deleteDoc(doc(db, 'globalMessages', messageId));
        alert('✅ Message deleted successfully!');
        loadGlobalMessages();
      } catch (error) {
        alert('❌ Error deleting message: ' + error.message);
      } finally {
        button.textContent = 'Delete';
        button.disabled = false;
      }
    }
  };

  // Load data
  async function loadDashboardData() {
    try {
      // Show loading states
      document.getElementById('totalUsers').textContent = 'Loading...';
      document.getElementById('activeUsers').textContent = 'Loading...';
      document.getElementById('pendingReports').textContent = 'Loading...';
      
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const users = [];
      
      usersSnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });

      // Update stats
      document.getElementById('totalUsers').textContent = users.length;
      document.getElementById('activeUsers').textContent = users.filter(u => u.status === 'active').length;
      
      // Load reports count
      try {
        const reportsSnapshot = await getDocs(collection(db, 'reports'));
        document.getElementById('pendingReports').textContent = reportsSnapshot.size;
      } catch (error) {
        console.warn('Reports collection not found:', error);
        document.getElementById('pendingReports').textContent = '0';
      }

      // Update users table
      const tbody = document.querySelector('#usersTable tbody');
      tbody.innerHTML = '';
      
      if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3">No users found</td></tr>';
        return;
      }
      
      users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${user.email || 'N/A'}</td>
          <td><span class="status-badge ${user.status || 'active'}">${user.status || 'Active'}</span></td>
          <td>
            <button class="deleteBtn" data-id="${user.id}" data-email="${user.email}">Delete</button>
            <button class="resetBtn" data-email="${user.email}">Reset Password</button>
          </td>
        `;
        tbody.appendChild(row);
      });

      // Add event listeners for action buttons
      document.querySelectorAll('.deleteBtn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const userId = e.target.dataset.id;
          const userEmail = e.target.dataset.email;
          
          if (confirm(`Delete user: ${userEmail}?`)) {
            try {
              await deleteDoc(doc(db, 'users', userId));
              alert('User deleted successfully');
              loadDashboardData();
            } catch (error) {
              alert('Error deleting user: ' + error.message);
            }
          }
        });
      });

      document.querySelectorAll('.resetBtn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const userEmail = e.target.dataset.email;
          
          if (confirm(`Send reset email to: ${userEmail}?`)) {
            try {
              await sendPasswordResetEmail(auth, userEmail);
              alert('Reset email sent successfully');
            } catch (error) {
              alert('Error sending reset email: ' + error.message);
            }
          }
        });
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      document.getElementById('totalUsers').textContent = 'Error';
      document.getElementById('activeUsers').textContent = 'Error';
      document.getElementById('pendingReports').textContent = 'Error';
      
      const tbody = document.querySelector('#usersTable tbody');
      tbody.innerHTML = '<tr><td colspan="3">Error loading users</td></tr>';
    }
  }
}
