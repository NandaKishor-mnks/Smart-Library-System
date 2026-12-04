/**
 * SMART LIBRARY NEXT-GEN ENTERPRISE SUITE (V25)
 * Comprehensive Add-on Features, Modern Notifications & UI Polish:
 * 1. Modern Interactive Notification Flyout Dropdown & Page Overhaul
 * 2. Real-Time Notification Triggers (UPI Payment, Loan Renewal, Seat Booking)
 * 3. Spotlight Command Palette (Ctrl+K / ⌘K)
 * 4. Digital Student & Faculty Library ID Card Generator (Printable + Barcode/QR)
 * 5. Dynamic UPI "Scan to Pay" Fine Clearance & Official Receipt (+ Demo Mode)
 * 6. Self-Service Book Loan Renewal (+7 Days Extension)
 * 7. Instant "No-Dues" Clearance Certificate Generator
 * 8. Smart Study Room / Desk Booking System (Interactive 2D Floor Seat Map)
 * 9. Student Book Reviews & 5-Star Ratings
 * 10. Book Acquisition & Purchase Wishlist Management
 * 11. Academic Syllabus & Semester-Wise Book Hub
 * 12. Smart Shelf Audit & Misplaced Book Scanner
 * 13. AI Smart Library Assistant (Chatbot & Book Locator)
 * 14. Synthesized Web Audio UI Sound Effects (Muteable)
 */

(function () {
  'use strict';

  /* --------------------------------------------------------------------------
     1. WEB AUDIO SYNTHESIS & SOUND FX
     -------------------------------------------------------------------------- */
  let audioCtx = null;
  let soundEnabled = localStorage.getItem("smartLibSound") !== "off";

  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  window.playUiSound = function (type) {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === "click") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(580, now + 0.04);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === "success") {
        // Chord sequence C5 - E5 - G5
        const freqs = [523.25, 659.25, 783.99];
        freqs.forEach((freq, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.connect(g);
          g.connect(ctx.destination);
          o.type = "triangle";
          o.frequency.setValueAtTime(freq, now + idx * 0.06);
          g.gain.setValueAtTime(0.08, now + idx * 0.06);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
          o.start(now + idx * 0.06);
          o.stop(now + idx * 0.06 + 0.18);
        });
      } else if (type === "scan") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1174, now + 0.05);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "error") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(130, now + 0.12);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch (e) {
      console.warn("Audio FX not permitted or unsupported", e);
    }
  };

  window.toggleSoundEffects = function () {
    soundEnabled = !soundEnabled;
    localStorage.setItem("smartLibSound", soundEnabled ? "on" : "off");
    const btn = document.getElementById("soundBtn");
    if (btn) {
      btn.textContent = soundEnabled ? "🔊" : "🔇";
      btn.title = soundEnabled ? "UI sound effects: ON" : "UI sound effects: MUTED";
    }
    if (soundEnabled) window.playUiSound("click");
    if (typeof window.toast === "function") {
      window.toast(soundEnabled ? "Sound effects enabled 🔊" : "Sound effects muted 🔇", "info");
    }
  };

  window.copyToClipboard = function (text, successMsg) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        window.playUiSound("click");
        if (typeof window.toast === "function") window.toast(successMsg || "Copied to clipboard!", "success");
      }).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  };
  function fallbackCopy(text, successMsg) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      window.playUiSound("click");
      if (typeof window.toast === "function") window.toast(successMsg || "Copied to clipboard!", "success");
    } catch (e) {
      prompt("Copy text:", text);
    }
  }

  function compressImage(file, maxWidth, maxHeight, quality, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality || 0.85);
        callback(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* --------------------------------------------------------------------------
     2. DATA INITIALIZATION & RESILIENCE
     -------------------------------------------------------------------------- */
  function ensureSmartData() {
    if (!window.db) return;
    const d = window.db;

    // Settings & Dynamic UPI Gateway
    d.settings = d.settings || {};
    if (!d.settings.upi || typeof d.settings.upi !== 'object') {
      d.settings.upi = {
        upiId: 'smartlibrary@university',
        payeeName: 'Central University Library',
        phone: '9876543210',
        customQrUrl: '',
        qrMode: 'dynamic'
      };
    }

    // A. 24 Reading Room Study Desks (S: Silent, D: Discussion, C: Computer)
    if (!Array.isArray(d.seatBookings) || d.seatBookings.length === 0) {
      d.seatBookings = [];
      const zones = [
        { prefix: 'S', zone: 'Silent Study Zone', count: 8, icon: '🤫' },
        { prefix: 'D', zone: 'Discussion Pods', count: 8, icon: '👥' },
        { prefix: 'C', zone: 'Digital / Computer Lab', count: 8, icon: '💻' }
      ];
      zones.forEach(z => {
        for (let i = 1; i <= z.count; i++) {
          const num = `${z.prefix}-${String(i).padStart(2, '0')}`;
          d.seatBookings.push({
            id: `desk-${num}`,
            deskNo: num,
            zone: z.zone,
            icon: z.icon,
            status: i === 3 && z.prefix === 'S' ? 'occupied' : 'vacant',
            bookedBy: i === 3 && z.prefix === 'S' ? 'STU2026002' : null,
            borrowerName: i === 3 && z.prefix === 'S' ? 'Aarav Sharma' : null,
            borrowerRole: i === 3 && z.prefix === 'S' ? 'student' : null,
            studentName: i === 3 && z.prefix === 'S' ? 'Aarav Sharma' : null,
            startTime: i === 3 && z.prefix === 'S' ? '09:30 AM' : null,
            duration: i === 3 && z.prefix === 'S' ? '2 Hours' : null
          });
        }
      });
    } else {
      d.seatBookings.forEach(desk => {
        if (!desk.borrowerName && desk.studentName) desk.borrowerName = desk.studentName;
        if (!desk.borrowerRole) {
          desk.borrowerRole = (desk.borrowerName && (desk.borrowerName.toLowerCase().includes('dr.') || desk.borrowerName.toLowerCase().includes('prof.'))) ? 'teacher' : 'student';
        }
      });
    }

    // B. Student Book Reviews & Star Ratings
    if (!Array.isArray(d.bookReviews)) {
      d.bookReviews = [
        { id: 1, bookId: 1, studentId: 'STU2026001', studentName: 'Rahul Kumar', rating: 5, comment: 'Crucial for Pandas, NumPy, and data manipulation. Best book for Data Science!', date: '2026-09-15' },
        { id: 2, bookId: 4, studentId: 'STU2026003', studentName: 'Fatima Noor', rating: 5, comment: 'Clean Code changed how I write software. Must-read for every engineer.', date: '2026-09-18' },
        { id: 3, bookId: 5, studentId: 'STU2026005', studentName: 'Aditya Reddy', rating: 4, comment: 'Standard textbook for DBMS semester exams. Explains B-Trees very clearly.', date: '2026-09-22' },
        { id: 4, bookId: 6, studentId: 'STU2026004', studentName: 'Zoya Khan', rating: 5, comment: 'Very lucid coverage of Deadlocks and Virtual Memory.', date: '2026-09-25' }
      ];
    }

    // C. Book Acquisition Wishlist
    if (!Array.isArray(d.bookWishlist)) {
      d.bookWishlist = [
        { id: 101, title: 'Designing Data-Intensive Applications 2nd Edition', author: 'Martin Kleppmann', requestedBy: 'Rahul Kumar', role: 'student', department: 'CSE', date: '2026-09-28', status: 'Approved', reason: 'Prescribed reference for Distributed Systems Sem 7.' },
        { id: 102, title: 'Generative AI on AWS', author: 'Chris Fregly', requestedBy: 'Dr. Priya Sharma', role: 'teacher', department: 'CSE', date: '2026-09-29', status: 'Pending', reason: 'Faculty reference for M.Tech & Final Year Elective.' }
      ];
    } else {
      const DEPT_MAP = {
        "Computer Science & AI": "CSE",
        "Computer Science": "CSE",
        "Data Science": "AI & DS",
        "AI & Data Science": "AI & DS",
        "Artificial Intelligence": "AI & ML",
        "Information Technology": "Cyber Security",
        "IT": "Cyber Security",
        "Electronics & Communication": "ECE",
        "Electrical & Electronics": "EEE",
        "Mech": "Mechanical",
        "Cyber": "Cyber Security"
      };
      d.bookWishlist.forEach(w => {
        if (w.department && DEPT_MAP[w.department]) w.department = DEPT_MAP[w.department];
      });
    }

    // D. Payment Receipts Log
    if (!Array.isArray(d.receipts)) {
      d.receipts = [
        { receiptNo: 'REC-2026-0941', date: '2026-09-20 14:15', borrowerName: 'Fatima Noor', borrowerId: 'STU2026003', amount: 15, method: 'UPI', txnId: 'UPI948271039481' }
      ];
    }

    // Normalize notifications status (Scheduled/Sent to Unread)
    if (Array.isArray(d.notifications)) {
      d.notifications.forEach(n => {
        if (!n.status || n.status === 'Sent' || n.status === 'Scheduled') {
          n.status = 'Unread';
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
     3. NOTIFICATION SYSTEM OVERHAUL: DROPDOWN & REAL-TIME ALERTS
     -------------------------------------------------------------------------- */
  function isNotificationVisibleToUser(item, user) {
    if (!user || !item) return false;
    const role = String(user.role || '').toLowerCase();
    const isAdmin = ['admin', 'staff', 'librarian'].includes(role);
    const isTeacher = role === 'teacher' || role === 'faculty';
    const isStudent = role === 'student';

    const rType = String(item.recipientType || item.audience || '').toLowerCase();
    const rId = String(item.recipientId || '').toLowerCase();

    // 1. System-wide broadcast to all library users
    if (['all', 'broadcast', 'everyone', 'general'].includes(rType) || item.audience === 'all') {
      return true;
    }

    // 2. Admin view: Sees all admin-targeted, staff alerts, and student/faculty activity
    if (isAdmin) {
      if (['admin', 'staff', 'librarian'].includes(rType)) return true;
      if (!item.recipientType && !item.recipientId) return true;
      return false;
    }

    // 3. Teacher view:
    if (isTeacher) {
      if (['teachers', 'teacher_all', 'faculty'].includes(rType) || item.audience === 'teachers') return true;
      if (rType === 'teacher') {
        const teacherIds = [user.id, user.teacherId, user.code, user.email].filter(Boolean).map(x => String(x).toLowerCase());
        if (teacherIds.includes(rId)) return true;
        if (item.teacherId && teacherIds.includes(String(item.teacherId).toLowerCase())) return true;
      }
      return false;
    }

    // 4. Student view:
    if (isStudent) {
      if (['students', 'student_all'].includes(rType) || item.audience === 'students') return true;
      if (rType === 'student') {
        const stu = typeof window.getCurrentStudent === 'function' ? window.getCurrentStudent() : null;
        const studentIds = [
          stu?.id, stu?.studentId, stu?.email,
          user.id, user.studentId, user.email
        ].filter(Boolean).map(x => String(x).toLowerCase());

        if (studentIds.includes(rId)) return true;
        if (item.studentId != null && studentIds.includes(String(item.studentId).toLowerCase())) return true;
      }
      return false;
    }

    return false;
  }

  function getActiveNotifications() {
    const d = window.db;
    if (!d || !Array.isArray(d.notifications)) return [];
    const user = window.currentUser;
    if (!user) return [];
    return d.notifications.filter(item => isNotificationVisibleToUser(item, user));
  }

  // Override global notification getter so script.js uses unified cross-role logic
  window.notificationsForCurrentUser = getActiveNotifications;

  function getNotifMeta(type) {
    const t = String(type || '').toLowerCase();
    if (t.includes('overdue')) return { icon: '⚠️', cls: 'overdue', label: 'Overdue Alert' };
    if (t.includes('due') || t.includes('reminder')) return { icon: '⏰', cls: 'due', label: 'Due Reminder' };
    if (t.includes('fine') || t.includes('upi') || t.includes('paid')) return { icon: '💰', cls: 'fine', label: 'Fine Notice' };
    if (t.includes('renew')) return { icon: '🔄', cls: 'renew', label: 'Loan Renewed' };
    if (t.includes('seat') || t.includes('desk')) return { icon: '💺', cls: 'seat', label: 'Desk Booking' };
    if (t.includes('announcement') || t.includes('notice') || t.includes('broadcast')) return { icon: '📢', cls: 'due', label: 'Announcement' };
    if (t.includes('review')) return { icon: '⭐', cls: 'seat', label: 'Book Review' };
    if (t.includes('register') || t.includes('account')) return { icon: '🎓', cls: 'seat', label: 'Registration' };
    if (t.includes('return')) return { icon: '✅', cls: 'renew', label: 'Book Returned' };
    if (t.includes('issue') || t.includes('book') || t.includes('reservation') || t.includes('request')) return { icon: '📖', cls: 'issue', label: 'Circulation' };
    return { icon: '🔔', cls: 'due', label: 'Library Alert' };
  }

  window.toggleNotificationDropdown = function (e) {
    if (e) e.stopPropagation();
    window.playUiSound("click");
    let panel = document.getElementById("notifDropdownPanel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "notifDropdownPanel";
      panel.className = "notif-dropdown-panel";
      const notifBtn = document.getElementById("notifBtn");
      if (notifBtn && notifBtn.parentNode) {
        notifBtn.parentNode.style.position = "relative";
        notifBtn.parentNode.appendChild(panel);
      } else {
        document.body.appendChild(panel);
      }

      // Close on outside click
      document.addEventListener("click", (evt) => {
        if (!panel.contains(evt.target) && evt.target !== notifBtn && !notifBtn?.contains(evt.target)) {
          panel.classList.add("hidden");
        }
      });
    }

    if (panel.classList.contains("hidden") || panel.style.display === "none") {
      renderNotificationDropdownContent(panel);
      panel.classList.remove("hidden");
      panel.style.display = "flex";
    } else {
      panel.classList.add("hidden");
      panel.style.display = "none";
    }
  };

  function renderNotificationDropdownContent(panel) {
    const notifs = getActiveNotifications();
    const unreadCount = notifs.filter(n => n.status !== "Read").length;
    const recent = notifs.slice(0, 6);
    const isAdmin = ['admin', 'staff', 'librarian'].includes(window.currentUser?.role);

    panel.innerHTML = `
      <div class="notif-drop-head">
        <h3>🔔 Notifications ${unreadCount > 0 ? `<span class="badge red">${unreadCount} Unread</span>` : `<span class="badge green">All Read</span>`}</h3>
        <div style="display:flex;gap:6px;align-items:center;">
          ${isAdmin ? `<button class="btn-sm primary" onclick="closeNotifDropdown(); openAdminBroadcastModal();">📢 Dispatch</button>` : ''}
          ${unreadCount > 0 ? `<button class="btn-sm ghost" onclick="smartMarkAllNotifsRead(event)">Mark all read</button>` : ''}
        </div>
      </div>

      <div class="notif-drop-list">
        ${recent.length ? recent.map(n => {
          const meta = getNotifMeta(n.type);
          const isUnread = n.status !== "Read";
          return `
            <div class="notif-card-mini ${isUnread ? 'is-unread' : ''}" onclick="smartClickNotification('${escapeHtml(n.id)}')">
              <div class="notif-icon-badge ${meta.cls}">${meta.icon}</div>
              <div class="notif-card-mini-body">
                <div class="notif-card-mini-title">${escapeHtml(n.type || meta.label)}${n.priority === 'Urgent' ? ' <span class="badge red" style="font-size:10px;padding:2px 6px;">URGENT</span>' : ''}</div>
                <div class="notif-card-mini-desc">${escapeHtml(n.message || '')}</div>
                <div class="notif-card-mini-time">${window.fmtDate(n.date)}${n.time ? ` · ${escapeHtml(n.time)}` : ''}</div>
              </div>
            </div>
          `;
        }).join('') : '<div class="empty" style="padding:25px;">🎉 All caught up! No notifications.</div>'}
      </div>

      <div class="notif-drop-foot">
        <span style="font-size:11px;color:var(--muted);">${notifs.length} total messages</span>
        <button class="btn-sm primary" onclick="closeNotifDropdown(); route('notifications');">View Full Page →</button>
      </div>
    `;
  }

  window.closeNotifDropdown = function () {
    const panel = document.getElementById("notifDropdownPanel");
    if (panel) {
      panel.classList.add("hidden");
      panel.style.display = "none";
    }
  };

  let notificationMutationInProgress = false;
  window.smartClickNotification = async function (id) {
    if (notificationMutationInProgress) return;
    window.playUiSound("click");
    const d = window.db;
    const item = (d.notifications || []).find(n => String(n.id) === String(id));
    if (!item || item.status === "Read") return;
    notificationMutationInProgress = true;
    const previousStatus = item.status;
    item.status = "Read";
    try {
      await window.saveDB(Boolean(window.firebaseDb && window.firebaseAuth?.currentUser));
    } catch (error) {
      item.status = previousStatus;
      console.error("Could not save notification status:", error);
      window.toast("Could not update notification. Please try again.", "error");
      return;
    } finally {
      notificationMutationInProgress = false;
    }
    window.refreshNotificationBadge();
    const panel = document.getElementById("notifDropdownPanel");
    if (panel && !panel.classList.contains("hidden")) renderNotificationDropdownContent(panel);
    if (document.querySelector(".nav-item.active[data-page='notifications']")) {
      window.renderSmartNotificationsPage();
    }
    window.toast("Notification marked as read", "success");
  };

  window.smartMarkAllNotifsRead = async function (e) {
    if (e) e.stopPropagation();
    if (notificationMutationInProgress) return;
    window.playUiSound("success");
    const notifs = getActiveNotifications();
    if (!notifs.some(n => n.status !== "Read")) return;
    notificationMutationInProgress = true;
    const previousStatuses = notifs.map(n => n.status);
    notifs.forEach(n => { n.status = "Read"; });
    try {
      await window.saveDB(Boolean(window.firebaseDb && window.firebaseAuth?.currentUser));
    } catch (error) {
      notifs.forEach((n, index) => { n.status = previousStatuses[index]; });
      console.error("Could not save notification statuses:", error);
      window.toast("Could not update notifications. Please try again.", "error");
      return;
    } finally {
      notificationMutationInProgress = false;
    }
    window.refreshNotificationBadge();
    const panel = document.getElementById("notifDropdownPanel");
    if (panel && !panel.classList.contains("hidden")) renderNotificationDropdownContent(panel);
    if (document.querySelector(".nav-item.active[data-page='notifications']")) {
      window.renderSmartNotificationsPage();
    }
    window.toast("All notifications marked as read", "success");
  };

  window.refreshNotificationBadge = function () {
    const notifs = getActiveNotifications();
    const unread = notifs.filter(n => n.status !== "Read").length;
    const countEl = document.getElementById("notifCount");
    if (countEl) {
      countEl.textContent = String(unread);
      countEl.classList.toggle("notif-pulse-badge", unread > 0);
      countEl.style.display = unread > 0 ? "inline-block" : "none";
    }
  };

  // Full Page Notification Renderer with category filters & Admin Broadcast
  let curNotifFilter = 'ALL';
  window.renderSmartNotificationsPage = function () {
    window.playUiSound("click");
    ensureSmartData();
    const contentEl = document.getElementById("content");
    if (!contentEl) return;

    const allNotifs = getActiveNotifications();
    const unreadCount = allNotifs.filter(n => n.status !== "Read").length;
    const isAdmin = ['admin', 'staff', 'librarian'].includes(window.currentUser?.role);

    let filtered = allNotifs;
    if (curNotifFilter === 'UNREAD') {
      filtered = allNotifs.filter(n => n.status !== 'Read');
    } else if (curNotifFilter === 'NOTICES') {
      filtered = allNotifs.filter(n => ['announcement', 'notice', 'broadcast', 'holiday', 'alert'].some(k => String(n.type || '').toLowerCase().includes(k)) || ['all', 'broadcast', 'students', 'teachers'].includes(String(n.recipientType || '')));
    } else if (curNotifFilter === 'FINES') {
      filtered = allNotifs.filter(n => String(n.type).toLowerCase().includes('fine') || String(n.type).toLowerCase().includes('overdue') || String(n.type).toLowerCase().includes('payment') || String(n.type).toLowerCase().includes('upi'));
    } else if (curNotifFilter === 'CIRCULATION') {
      filtered = allNotifs.filter(n => ['issue', 'renew', 'return', 'due', 'loan'].some(k => String(n.type || '').toLowerCase().includes(k)));
    } else if (curNotifFilter === 'ACTIONS') {
      filtered = allNotifs.filter(n => ['request', 'reservation', 'review', 'registration', 'seat', 'desk', 'proposal'].some(k => String(n.type || '').toLowerCase().includes(k)));
    }

    contentEl.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">COMMUNICATION & ALERTS CENTER</span>
          <h1>Notifications & Alerts</h1>
          <p>Real-time loan updates, due date reminders, fine clearances, seat reservations and campus notices.</p>
        </div>
        <div class="actions">
          ${isAdmin ? `<button class="primary" onclick="openAdminBroadcastModal()"><span style="font-size:14px;">📢</span> Dispatch Notice / Broadcast</button>` : ''}
          ${unreadCount > 0 ? `<button class="ghost" onclick="smartMarkAllNotifsRead()">Mark all as read</button>` : ''}
          ${allNotifs.length > 0 ? `<button class="danger" onclick="clearAllUserNotifications()">Clear all</button>` : ''}
        </div>
      </div>

      <div class="panel">
        <div class="notif-category-pills">
          <button class="notif-pill ${curNotifFilter === 'ALL' ? 'active' : ''}" onclick="setNotifCategoryFilter('ALL')">All (${allNotifs.length})</button>
          <button class="notif-pill ${curNotifFilter === 'UNREAD' ? 'active' : ''}" onclick="setNotifCategoryFilter('UNREAD')">Unread (${unreadCount})</button>
          <button class="notif-pill ${curNotifFilter === 'NOTICES' ? 'active' : ''}" onclick="setNotifCategoryFilter('NOTICES')">📢 Announcements</button>
          <button class="notif-pill ${curNotifFilter === 'CIRCULATION' ? 'active' : ''}" onclick="setNotifCategoryFilter('CIRCULATION')">📖 Books & Circulation</button>
          <button class="notif-pill ${curNotifFilter === 'FINES' ? 'active' : ''}" onclick="setNotifCategoryFilter('FINES')">💰 Fines & Payments</button>
          ${isAdmin ? `<button class="notif-pill ${curNotifFilter === 'ACTIONS' ? 'active' : ''}" onclick="setNotifCategoryFilter('ACTIONS')">👥 User Activity & Requests</button>` : ''}
        </div>

        <div class="notification-list">
          ${filtered.length ? filtered.map(n => {
            const meta = getNotifMeta(n.type);
            const isUnread = n.status !== 'Read';
            return `
              <div class="notification ${isUnread ? 'is-unread' : 'is-read'}">
                <div style="display:flex;gap:14px;align-items:flex-start;flex:1;">
                  <div class="notif-icon-badge ${meta.cls}">${meta.icon}</div>
                  <div class="notification-main">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;">
                      <b>${escapeHtml(n.type || meta.label)}</b>
                      ${n.priority === 'Urgent' ? '<span class="badge red" style="font-size:10px;padding:2px 6px;">URGENT</span>' : ''}
                      ${['all', 'broadcast', 'students', 'teachers'].includes(String(n.recipientType || '')) ? '<span class="badge blue" style="font-size:10px;padding:2px 6px;">CAMPUS NOTICE</span>' : ''}
                    </div>
                    <div class="muted">${escapeHtml(n.message || '')}</div>
                    <small>${window.fmtDate(n.date)}${n.time ? ` · ${escapeHtml(n.time)}` : ''} · <span class="badge ${isUnread ? 'blue' : 'green'}">${isUnread ? 'Unread' : 'Read'}</span></small>
                  </div>
                </div>
                <div class="notification-actions">
                  ${isUnread ? `<button class="btn-sm" onclick="smartClickNotification('${escapeHtml(n.id)}')">Mark read</button>` : ''}
                  <button class="btn-sm danger" onclick="deleteUserNotification('${escapeHtml(n.id)}')">Delete</button>
                </div>
              </div>
            `;
          }).join('') : '<div class="empty">No notifications in this view.</div>'}
        </div>
      </div>
    `;
  };

  window.setNotifCategoryFilter = function (filter) {
    curNotifFilter = filter;
    window.renderSmartNotificationsPage();
  };

  window.clearAllUserNotifications = async function () {
    if (notificationMutationInProgress) return;
    if (!confirm("Clear all notifications for your account?")) return;
    const notifs = getActiveNotifications();
    if (!notifs.length) return;
    const ids = new Set(notifs.map(n => String(n.id)));
    const previousNotifications = window.db.notifications || [];
    window.db.notifications = previousNotifications.filter(n => !ids.has(String(n.id)));
    notificationMutationInProgress = true;
    try {
      await window.saveDB(Boolean(window.firebaseDb && window.firebaseAuth?.currentUser));
    } catch (error) {
      window.db.notifications = previousNotifications;
      console.error("Could not clear notifications:", error);
      window.toast("Could not clear notifications. Please try again.", "error");
      return;
    } finally {
      notificationMutationInProgress = false;
    }
    window.refreshNotificationBadge();
    window.toast("Notifications cleared", "success");
    window.renderSmartNotificationsPage();
  };

  window.deleteUserNotification = async function (id) {
    if (notificationMutationInProgress) return;
    const previousNotifications = window.db.notifications || [];
    if (!previousNotifications.some(n => String(n.id) === String(id))) return;
    window.db.notifications = previousNotifications.filter(n => String(n.id) !== String(id));
    notificationMutationInProgress = true;
    try {
      await window.saveDB(Boolean(window.firebaseDb && window.firebaseAuth?.currentUser));
    } catch (error) {
      window.db.notifications = previousNotifications;
      console.error("Could not delete notification:", error);
      window.toast("Could not remove notification. Please try again.", "error");
      return;
    } finally {
      notificationMutationInProgress = false;
    }
    window.refreshNotificationBadge();
    window.toast("Notification removed", "success");
    window.renderSmartNotificationsPage();
  };

  /* Helper to push automated notification and update badge */
  function pushSmartNotification(recipientType, recipientId, type, message, options = {}) {
    window.db = window.db || {};
    window.db.notifications = Array.isArray(window.db.notifications) ? window.db.notifications : [];

    const normType = String(recipientType || 'all').toLowerCase();
    const entry = {
      id: Date.now() + Math.floor(Math.random() * 100000),
      recipientType: normType,
      recipientId: String(recipientId || ''),
      type: type || 'Library Alert',
      message: message || '',
      date: window.today(),
      time: window.nowTime(),
      status: 'Unread',
      channel: 'In-app'
    };

    if (options.priority) entry.priority = options.priority;
    if (options.loanId != null) entry.loanId = options.loanId;
    if (options.fineId != null) entry.fineId = options.fineId;
    if (options.author) entry.author = options.author;

    if (normType === 'student' && window.db.students) {
      const p = window.db.students.find(s => String(s.id).toLowerCase() === String(recipientId).toLowerCase() || String(s.studentId).toLowerCase() === String(recipientId).toLowerCase());
      if (p) {
        entry.studentId = p.id;
        entry.recipientId = String(p.studentId || p.id);
      }
    } else if (normType === 'teacher') {
      entry.teacherId = String(recipientId);
    } else if (['all', 'broadcast', 'everyone'].includes(normType)) {
      entry.audience = 'all';
    } else if (normType === 'students') {
      entry.audience = 'students';
    } else if (normType === 'teachers') {
      entry.audience = 'teachers';
    }

    window.db.notifications.unshift(entry);

    if (typeof window.saveDB === 'function') {
      try { window.saveDB(); } catch (e) { console.warn('Notification saveDB error:', e); }
    }

    window.refreshNotificationBadge();
    if (typeof window.refreshNotifCount === 'function') window.refreshNotifCount();

    if (document.querySelector(".nav-item.active[data-page='notifications']")) {
      window.renderSmartNotificationsPage();
    }

    if (window.currentUser && isNotificationVisibleToUser(entry, window.currentUser)) {
      window.playUiSound("alert");
    }

    return entry;
  }
  window.pushSmartNotification = pushSmartNotification;

  // Unify legacy pushLibraryNotification with pushSmartNotification
  window.pushLibraryNotification = function (recipientType, recipientId, type, message, loanId) {
    return pushSmartNotification(recipientType, recipientId, type, message, { loanId });
  };

  /* Admin Broadcast Modal and Submission */
  window.updateBroadcastTargetFields = function (target) {
    const stuField = document.getElementById("specificStudentField");
    const tchField = document.getElementById("specificTeacherField");
    if (stuField) stuField.classList.toggle("hidden", target !== "specific_student");
    if (tchField) tchField.classList.toggle("hidden", target !== "specific_teacher");
  };

  window.openAdminBroadcastModal = function () {
    window.playUiSound("click");
    const students = window.db.students || [];
    const teachers = (window.db.users || []).filter(u => u.role === 'teacher' && u.active !== false);

    window.modal(`
      <div class="natural-form-modal">
        <div class="modal-title">
          <div>
            <span class="eyebrow">COMMUNICATION DISPATCH</span>
            <h2>📢 Send Library Announcement / Notice</h2>
            <p class="muted">Send real-time alerts to all students, faculty or specific library members.</p>
          </div>
        </div>

        <form id="adminBroadcastForm" onsubmit="handleAdminBroadcastSubmit(event)">
          <div class="form-grid">
            <div class="form-field full-width">
              <label for="broadcastTarget">Target Audience</label>
              <select id="broadcastTarget" onchange="updateBroadcastTargetFields(this.value)" required>
                <option value="all">📢 All Users (Students, Teachers & Staff)</option>
                <option value="students">🎓 All Students Only</option>
                <option value="teachers">👨‍🏫 All Faculty / Teachers Only</option>
                <option value="specific_student">🎯 Specific Student</option>
                <option value="specific_teacher">🎯 Specific Faculty Member</option>
              </select>
            </div>

            <div class="form-field full-width hidden" id="specificStudentField">
              <label for="broadcastStudentSelect">Select Student</label>
              <select id="broadcastStudentSelect">
                ${students.map(s => `<option value="${escapeHtml(s.studentId || s.id)}">${escapeHtml(s.name)} (${escapeHtml(s.studentId || s.id)}) — ${escapeHtml(s.department || '')}</option>`).join('')}
              </select>
            </div>

            <div class="form-field full-width hidden" id="specificTeacherField">
              <label for="broadcastTeacherSelect">Select Faculty Member</label>
              <select id="broadcastTeacherSelect">
                ${teachers.map(t => `<option value="${escapeHtml(t.teacherId || t.id)}">${escapeHtml(t.name)} (${escapeHtml(t.teacherId || t.id)}) — ${escapeHtml(t.department || '')}</option>`).join('')}
              </select>
            </div>

            <div class="form-field">
              <label for="broadcastType">Notice Category</label>
              <select id="broadcastType" required>
                <option value="Library Announcement">📢 Library Announcement</option>
                <option value="Urgent Notice">⚠️ Urgent Notice</option>
                <option value="Due Date / Return Alert">⏰ Due Date / Return Notice</option>
                <option value="Holiday Notice">🏖️ Holiday / Schedule Notice</option>
                <option value="General Alert">ℹ️ General Notice</option>
              </select>
            </div>

            <div class="form-field">
              <label for="broadcastPriority">Priority Level</label>
              <select id="broadcastPriority">
                <option value="Normal">Normal</option>
                <option value="High">High / Important</option>
                <option value="Urgent">Urgent Alert</option>
              </select>
            </div>

            <div class="form-field full-width">
              <label for="broadcastMessage">Message Content</label>
              <textarea id="broadcastMessage" rows="3" placeholder="Type your notice or announcement here..." style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid var(--border);background:var(--input-bg);color:var(--text);font-family:inherit;font-size:14px;" required></textarea>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="ghost" onclick="closeModal()">Cancel</button>
            <button type="submit" class="primary"><span>✈️</span> Dispatch Notice</button>
          </div>
        </form>
      </div>
    `);
  };

  window.handleAdminBroadcastSubmit = function (e) {
    e.preventDefault();
    const target = document.getElementById("broadcastTarget").value;
    const type = document.getElementById("broadcastType").value;
    const priority = document.getElementById("broadcastPriority").value;
    const message = document.getElementById("broadcastMessage").value.trim();

    if (!message) return window.toast("Please enter message content.", "error");

    let rType = 'all';
    let rId = 'all';
    let targetDesc = 'All Users';

    if (target === 'students') {
      rType = 'students';
      rId = 'students';
      targetDesc = 'All Students';
    } else if (target === 'teachers') {
      rType = 'teachers';
      rId = 'teachers';
      targetDesc = 'All Faculty Members';
    } else if (target === 'specific_student') {
      rType = 'student';
      rId = document.getElementById("broadcastStudentSelect").value;
      const stuObj = (window.db.students || []).find(s => String(s.studentId || s.id) === String(rId));
      targetDesc = `Student ${stuObj?.name || rId} (${rId})`;
    } else if (target === 'specific_teacher') {
      rType = 'teacher';
      rId = document.getElementById("broadcastTeacherSelect").value;
      const tchObj = (window.db.users || []).find(t => String(t.teacherId || t.id) === String(rId));
      targetDesc = `Faculty ${tchObj?.name || rId} (${rId})`;
    }

    pushSmartNotification(rType, rId, type, message, { priority, author: window.currentUser?.name || 'Administrator' });

    if (rType !== 'all') {
      pushSmartNotification('admin', 'admin', 'Notice Dispatched', `Admin dispatched "${type}" to ${targetDesc}: "${message}"`);
    }

    if (typeof window.addAudit === 'function') {
      window.addAudit(`Dispatched notice "${type}" to ${targetDesc}`);
    }

    window.closeModal();
    window.playUiSound("success");
    window.toast(`Notice dispatched successfully to ${targetDesc}!`, "success");
    window.renderSmartNotificationsPage();
  };

  /* Cross-Role Event Hooks */
  function setupCrossRoleNotificationHooks() {
    // 1. Hook Book Return (Admin -> Student/Teacher & Admin notification)
    if (typeof window.professionalReturnBook === 'function' && !window.professionalReturnBook._hooked) {
      const origReturn = window.professionalReturnBook;
      window.professionalReturnBook = function (id) {
        const l = (window.db.loans || []).find(x => Number(x.id) === Number(id));
        if (l && l.status !== 'Returned') {
          const b = window.book ? window.book(l.bookId) : (window.db.books || []).find(x => Number(x.id) === Number(l.bookId));
          const borrowerType = l.teacherId ? 'teacher' : 'student';
          const borrowerId = l.teacherId || l.studentId;
          const borrowerObj = window.borrower ? window.borrower(l) : null;
          const borrowerName = borrowerObj?.name || (borrowerType === 'teacher' ? 'Faculty Member' : 'Student');
          const bookTitle = b?.title || 'Borrowed Book';

          const res = origReturn.apply(this, arguments);

          // Notify Borrower
          pushSmartNotification(borrowerType, borrowerId, 'Book Returned', `Your loan for "${bookTitle}" has been returned and cleared. Thank you!`, { loanId: id });

          // Notify Admin
          pushSmartNotification('admin', 'admin', 'Book Returned', `Book "${bookTitle}" was returned by ${borrowerName} (${borrowerType === 'teacher' ? 'Faculty' : 'Student'}).`, { loanId: id });

          return res;
        }
        return origReturn.apply(this, arguments);
      };
      window.professionalReturnBook._hooked = true;
    }

    // 2. Hook Due Date Edit (Admin -> Student/Teacher)
    if (typeof window.editDueDate === 'function' && !window.editDueDate._hooked) {
      const origEditDue = window.editDueDate;
      window.editDueDate = function (id) {
        origEditDue.apply(this, arguments);
        const form = document.getElementById("dueEditForm");
        if (form && !form._hooked) {
          form._hooked = true;
          const origSubmit = form.onsubmit;
          form.onsubmit = function (e) {
            const l = (window.db.loans || []).find(x => Number(x.id) === Number(id));
            const oldDue = l?.dueDate;
            const newDue = document.getElementById("newDue")?.value;
            const b = window.book ? window.book(l?.bookId) : null;
            const borrowerType = l?.teacherId ? 'teacher' : 'student';
            const borrowerId = l?.teacherId || l?.studentId;

            if (origSubmit) origSubmit.apply(this, arguments);

            if (newDue && newDue !== oldDue) {
              pushSmartNotification(borrowerType, borrowerId, 'Due Date Extended', `Your due date for "${b?.title || 'your book'}" has been updated to ${window.fmtDate(newDue)} by library administration.`, { loanId: id });
              pushSmartNotification('admin', 'admin', 'Due Date Updated', `Due date for loan #${id} (${b?.title || 'Book'}) was updated to ${window.fmtDate(newDue)}.`);
            }
          };
        }
      };
      window.editDueDate._hooked = true;
    }

    // 3. Hook Student & Teacher Registration (Student/Teacher -> Admin)
    if (typeof window.registerStudentModal === 'function' && !window.registerStudentModal._hooked) {
      const origStudentModal = window.registerStudentModal;
      window.registerStudentModal = function () {
        origStudentModal.apply(this, arguments);
        const form = document.getElementById("registerForm");
        if (form && !form._notifHooked) {
          form._notifHooked = true;
          const origSubmit = form.onsubmit;
          form.onsubmit = async function (e) {
            const sid = document.getElementById("rStudentId")?.value?.trim();
            const name = document.getElementById("rName")?.value?.trim();
            const dept = document.getElementById("rDept")?.value?.trim();
            const res = origSubmit ? await origSubmit.apply(this, arguments) : null;
            if (sid && name) {
              pushSmartNotification('admin', 'admin', 'New Student Registration', `New student registered: ${name} (ID: ${sid}, Dept: ${dept || 'General'}).`);
            }
            return res;
          };
        }
      };
      window.registerStudentModal._hooked = true;
    }

    if (typeof window.registerTeacherModal === 'function' && !window.registerTeacherModal._hooked) {
      const origTeacherModal = window.registerTeacherModal;
      window.registerTeacherModal = function () {
        origTeacherModal.apply(this, arguments);
        const form = document.getElementById("teacherRegisterForm");
        if (form && !form._notifHooked) {
          form._notifHooked = true;
          const origSubmit = form.onsubmit;
          form.onsubmit = async function (e) {
            const tid = document.getElementById("tTeacherId")?.value?.trim();
            const name = document.getElementById("tName")?.value?.trim();
            const dept = document.getElementById("tDept")?.value?.trim();
            const res = origSubmit ? await origSubmit.apply(this, arguments) : null;
            if (tid && name) {
              pushSmartNotification('admin', 'admin', 'New Faculty Registration', `New faculty member registered: ${name} (ID: ${tid}, Dept: ${dept || 'General'}).`);
            }
            return res;
          };
        }
      };
      window.registerTeacherModal._hooked = true;
    }

    // 4. Hook Student Reservation Cancellation (Student -> Admin)
    if (typeof window.sharedCancelReservation === 'function' && !window.sharedCancelReservation._hooked) {
      const origCancelRes = window.sharedCancelReservation;
      window.sharedCancelReservation = function (id) {
        const r = (window.db.reservations || []).find(x => Number(x.id) === Number(id));
        const res = origCancelRes.apply(this, arguments);
        if (r) {
          const b = (window.db.books || []).find(x => Number(x.id) === Number(r.bookId));
          const userName = window.currentUser?.name || 'A user';
          pushSmartNotification('admin', 'admin', 'Reservation Cancelled', `${userName} cancelled reservation for "${b?.title || 'Book'}".`);
          const userType = window.currentUser?.role === 'teacher' ? 'teacher' : 'student';
          const userId = window.currentUser?.studentId || window.currentUser?.teacherId || window.currentUser?.id;
          pushSmartNotification(userType, userId, 'Reservation Cancelled', `Your reservation for "${b?.title || 'Book'}" has been cancelled.`);
        }
        return res;
      };
      window.sharedCancelReservation._hooked = true;
    }
  }

  /* --------------------------------------------------------------------------
     4. SYLLABUS & ACADEMIC CURRICULUM DATABASE
     -------------------------------------------------------------------------- */
  const COMMON_SEM1 = [
    { code: "EN101", name: "Engineering Mathematics I", textbook: "Higher Engineering Mathematics", author: "B.S. Grewal", ref: "Advanced Engineering Mathematics by Erwin Kreyszig", topics: ["Matrices & Eigenvalues", "Differential Calculus", "Partial Derivatives", "Multiple Integrals"], bookId: null },
    { code: "EN102", name: "Engineering Physics & Materials", textbook: "Engineering Physics", author: "G. Senthil Kumar", ref: "Concepts of Modern Physics by Beiser", topics: ["Lasers & Fiber Optics", "Quantum Physics", "Crystallography", "Ultrasonics"], bookId: null },
    { code: "EN103", name: "Basic Electrical & Electronics", textbook: "Basic Electrical Engineering", author: "V.K. Mehta", ref: "Hughes Electrical Technology", topics: ["DC Circuit Analysis", "AC Circuits", "Semiconductor Diodes", "Transformers & Motors"], bookId: null },
    { code: "EN104", name: "Problem Solving & Python", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Think Python by Allen Downey", topics: ["Algorithms & Flowcharts", "Data Types & Conditionals", "Functions & Modules", "File Handling"], bookId: 1 }
  ];

  const COMMON_SEM2 = [
    { code: "EN201", name: "Engineering Mathematics II", textbook: "Higher Engineering Mathematics", author: "B.S. Grewal", ref: "Vector Calculus & Differential Equations", topics: ["Ordinary Differential Equations", "Vector Calculus", "Laplace Transforms", "Complex Variables"], bookId: null },
    { code: "EN202", name: "Programming & Data Structures", textbook: "Clean Code", author: "Robert C. Martin", ref: "The C Programming Language (K&R)", topics: ["Pointers & Dynamic Memory", "Structures & Unions", "Stacks & Queues", "Linked Lists"], bookId: 4 },
    { code: "EN203", name: "Digital Logic & Microprocessors", textbook: "Digital Design", author: "M. Morris Mano", ref: "Fundamentals of Logic Design", topics: ["Boolean Algebra", "Combinational Circuits", "Sequential Circuits", "Counters & Registers"], bookId: null },
    { code: "EN204", name: "Environmental Science & Sustainability", textbook: "Environmental Studies", author: "Benny Joseph", ref: "Ecology & Environment by P.D. Sharma", topics: ["Ecosystems & Biodiversity", "Pollution Control", "Renewable Energy", "Waste Management"], bookId: null }
  ];

  const SYLLABUS_CURRICULUM = {
    "CSE": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "CS301", name: "Data Structures & Algorithms", textbook: "Clean Code / Algorithms", author: "Robert C. Martin", ref: "Introduction to Algorithms (CLRS)", topics: ["Arrays & Linked Lists", "Binary Trees & BST", "Graph Traversals (BFS/DFS)", "Dynamic Programming"], bookId: 4 },
        { code: "CS302", name: "Discrete Mathematical Structures", textbook: "Discrete Mathematics & Applications", author: "Kenneth Rosen", ref: "Discrete Math by Tremblay", topics: ["Set Theory", "Propositional Logic", "Relations & Functions", "Recurrence Relations"], bookId: null },
        { code: "CS303", name: "Computer Organization & Architecture", textbook: "Computer Organization and Embedded Systems", author: "Carl Hamacher", ref: "Computer System Architecture by Mano", topics: ["CPU Instruction Sets", "Memory Hierarchy & Cache", "Pipelining & Hazards", "I/O Organization"], bookId: null }
      ],
      "4": [
        { code: "CS401", name: "Operating Systems", textbook: "Operating System Concepts", author: "Silberschatz, Galvin", ref: "Modern Operating Systems by Tanenbaum", topics: ["Process Synchronization", "CPU Scheduling", "Deadlock Prevention", "Virtual Memory & Paging"], bookId: 6 },
        { code: "CS402", name: "Design & Analysis of Algorithms", textbook: "Clean Code", author: "Robert C. Martin", ref: "Algorithm Design by Kleinberg", topics: ["Divide & Conquer", "Greedy Techniques", "Dynamic Programming", "NP-Completeness"], bookId: 4 },
        { code: "CS403", name: "Python Programming & Scripting", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Fluent Python", topics: ["OOP in Python", "NumPy & Pandas", "File I/O", "Multithreading"], bookId: 1 }
      ],
      "5": [
        { code: "CS501", name: "Database Management Systems", textbook: "Database System Concepts", author: "Silberschatz", ref: "Fundamentals of Database Systems by Elmasri", topics: ["ER Modeling", "Relational Algebra & Calculus", "SQL & Normalization (1NF-BCNF)", "ACID Properties & Transactions"], bookId: 5 },
        { code: "CS502", name: "Theory of Computation & Automata", textbook: "Introduction to Automata Theory", author: "Hopcroft & Ullman", ref: "Elements of the Theory of Computation", topics: ["DFA & NFA", "Context-Free Grammars", "Pushdown Automata", "Turing Machines"], bookId: null },
        { code: "CS503", name: "Machine Learning Foundations", textbook: "Hands-On Machine Learning", author: "Aurélien Géron", ref: "Pattern Recognition & ML by Bishop", topics: ["Linear Regression", "Decision Trees & Random Forests", "SVM", "Model Evaluation (ROC, AUC)"], bookId: 2 }
      ],
      "6": [
        { code: "CS601", name: "Artificial Intelligence & Agents", textbook: "Artificial Intelligence: A Modern Approach", author: "Russell & Norvig", ref: "AI Principles by Rich & Knight", topics: ["Heuristic Search (A*, IDA*)", "Game Playing & Minimax", "Knowledge Graphs", "Bayesian Networks"], bookId: 8 },
        { code: "CS602", name: "Deep Learning Architectures", textbook: "Deep Learning with Python", author: "François Chollet", ref: "Deep Learning by Goodfellow", topics: ["Neural Networks", "CNNs for Vision", "RNNs & LSTMs", "Transfer Learning & Keras"], bookId: 3 },
        { code: "CS603", name: "Compiler Design", textbook: "Compilers: Principles, Techniques, and Tools", author: "Aho, Lam, Sethi, Ullman", ref: "Engineering a Compiler", topics: ["Lexical Analysis", "Syntax Analysis & LR Parsing", "Intermediate Code Gen", "Code Optimization"], bookId: null }
      ],
      "7": [
        { code: "CS701", name: "Data Engineering & Scalable Systems", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Database Internals by Alex Petrov", topics: ["Replication & Partitioning", "Consensus & Raft", "Batch & Stream Processing", "Eventual Consistency"], bookId: 7 },
        { code: "CS702", name: "Cloud Computing & Distributed Systems", textbook: "Distributed Systems: Concepts and Design", author: "Coulouris", ref: "Cloud Computing by Rajkumar Buyya", topics: ["Virtualization & Containers", "Microservices Architecture", "MapReduce & Spark", "Cloud Security"], bookId: null }
      ],
      "8": [
        { code: "CS801", name: "DevOps & MLOps in Production", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "The DevOps Handbook", topics: ["CI/CD Pipelines", "Docker & Kubernetes", "Model Monitoring & Drift", "Infrastructure as Code"], bookId: 7 },
        { code: "CS802", name: "Full Stack Web & System Capstone", textbook: "Clean Code", author: "Robert C. Martin", ref: "Designing Web APIs", topics: ["REST & GraphQL", "Microservices Security", "Production Monitoring", "Capstone Project"], bookId: 4 }
      ]
    },
    "AI & DS": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "DS301", name: "Python for Data Analysis", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Python Data Science Handbook", topics: ["NumPy Arrays", "Pandas DataFrames", "Data Wrangling", "Data Visualization"], bookId: 1 },
        { code: "DS302", name: "Linear Algebra & Probability for DS", textbook: "Practical Statistics for Data Scientists", author: "Bruce & Bruce", ref: "Mathematics for Machine Learning", topics: ["Matrix Decompositions (SVD, PCA)", "Probability Distributions", "Bayesian Statistics", "Hypothesis Testing"], bookId: null },
        { code: "DS303", name: "Data Structures for Data Science", textbook: "Clean Code", author: "Robert C. Martin", ref: "Data Structures with Python", topics: ["Hash Tables", "Trees & Heaps", "Graph Representation", "Search Algorithms"], bookId: 4 }
      ],
      "4": [
        { code: "DS401", name: "Database & Data Warehousing", textbook: "Database System Concepts", author: "Silberschatz", ref: "Data Warehouse Toolkit", topics: ["Relational Schemas", "Star & Snowflake Schema", "ETL Pipelines", "SQL Optimization"], bookId: 5 },
        { code: "DS402", name: "Machine Learning with Python", textbook: "Hands-On Machine Learning", author: "Aurélien Géron", ref: "Introduction to Machine Learning", topics: ["Classification & Regression", "Clustering (K-Means)", "Dimensionality Reduction (PCA)", "Hyperparameter Tuning"], bookId: 2 },
        { code: "DS403", name: "Exploratory Data Analysis", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Interactive Data Visualization", topics: ["Feature Engineering", "Data Cleaning", "Matplotlib & Seaborn", "Statistical Outliers"], bookId: 1 }
      ],
      "5": [
        { code: "DS501", name: "Deep Learning Foundations", textbook: "Deep Learning with Python", author: "François Chollet", ref: "Deep Learning Book", topics: ["Backpropagation", "Convolutional Networks", "Recurrent Networks", "Keras & PyTorch"], bookId: 3 },
        { code: "DS502", name: "Big Data & Distributed Storage", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Hadoop & Spark", topics: ["Distributed Storage", "Data Lakehouse", "Kafka Streaming", "NoSQL Databases"], bookId: 7 },
        { code: "DS503", name: "Operating Systems & Concurrency", textbook: "Operating System Concepts", author: "Silberschatz", ref: "Modern OS by Tanenbaum", topics: ["Multiprocessing", "Memory Management", "File Systems", "Concurrency"], bookId: 6 }
      ],
      "6": [
        { code: "DS601", name: "Natural Language Processing (NLP)", textbook: "Hands-On Machine Learning", author: "Aurélien Géron", ref: "Speech and Language Processing (Jurafsky)", topics: ["Tokenization & Embeddings", "Transformers & BERT", "Sentiment Analysis", "Named Entity Recognition"], bookId: 2 },
        { code: "DS602", name: "Artificial Intelligence Principles", textbook: "Artificial Intelligence: A Modern Approach", author: "Russell & Norvig", ref: "AI Algorithms", topics: ["Search Strategies", "Knowledge Representation", "Probabilistic Reasoning", "Decision Networks"], bookId: 8 },
        { code: "DS603", name: "Data Visualization & Dashboards", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Storytelling with Data", topics: ["Power BI & Tableau", "Web Dashboards", "Visual Perception", "Data Storytelling"], bookId: 1 }
      ],
      "7": [
        { code: "DS701", name: "Scalable Data Engineering", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Streaming Systems", topics: ["Real-time Stream Processing", "Event Sourcing", "Schema Registry", "Batch Pipelines"], bookId: 7 },
        { code: "DS702", name: "Computer Vision & Image Analytics", textbook: "Deep Learning with Python", author: "François Chollet", ref: "Computer Vision by Szeliski", topics: ["Object Detection (YOLO)", "Image Segmentation", "Transfer Learning", "Video Processing"], bookId: 3 }
      ],
      "8": [
        { code: "DS801", name: "Production MLOps & Model Serving", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Building ML Pipelines", topics: ["Model Versioning (MLflow)", "Kubeflow & Docker", "Continuous Training", "Model Monitoring & Drift"], bookId: 7 },
        { code: "DS802", name: "AI Ethics & Data Governance", textbook: "Clean Code", author: "Robert C. Martin", ref: "Weapons of Math Destruction", topics: ["Algorithmic Bias", "Privacy Laws & GDPR", "Explainable AI (XAI)", "Responsible AI"], bookId: 4 }
      ]
    },
    "AI & ML": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "ML301", name: "Mathematics for Machine Learning", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Mathematics for Machine Learning by Deisenroth", topics: ["Linear Algebra & Matrix Calculus", "Multivariate Calculus", "Probability & Distributions", "Vector Spaces"], bookId: 1 },
        { code: "ML302", name: "Data Structures & Computational Complexity", textbook: "Clean Code", author: "Robert C. Martin", ref: "Algorithms by Sedgewick", topics: ["Linked Structures & Trees", "Graph Algorithms", "Asymptotic Analysis", "Recursion & Dynamic Programming"], bookId: 4 },
        { code: "ML303", name: "Object-Oriented Programming & Python", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Effective Python", topics: ["Classes & Metaclasses", "Vectorized Computation", "NumPy & SciPy", "Unit Testing"], bookId: 1 }
      ],
      "4": [
        { code: "ML401", name: "Operating Systems & Systems Programming", textbook: "Operating System Concepts", author: "Silberschatz", ref: "Computer Systems: A Programmer's Perspective", topics: ["Processes & Threads", "Memory Management & Cache", "Storage & File Systems", "Kernel Architecture"], bookId: 6 },
        { code: "ML402", name: "Relational & Vector Databases", textbook: "Database System Concepts", author: "Silberschatz", ref: "Vector Search Foundations", topics: ["Relational Algebra & SQL", "Vector Embeddings & Indexing", "NoSQL Data Stores", "Query Optimization"], bookId: 5 },
        { code: "ML403", name: "Statistical Learning Theory", textbook: "Hands-On Machine Learning", author: "Aurélien Géron", ref: "The Elements of Statistical Learning", topics: ["Bias-Variance Tradeoff", "Empirical Risk Minimization", "PAC Learning", "Regularization (L1/L2)"], bookId: 2 }
      ],
      "5": [
        { code: "ML501", name: "Supervised & Unsupervised Machine Learning", textbook: "Hands-On Machine Learning", author: "Aurélien Géron", ref: "Pattern Recognition and Machine Learning", topics: ["SVM & Kernel Tricks", "Random Forests & Boosting (XGBoost)", "Clustering & Gaussian Mixtures", "Dimensionality Reduction"], bookId: 2 },
        { code: "ML502", name: "Artificial Intelligence & Search", textbook: "Artificial Intelligence: A Modern Approach", author: "Russell & Norvig", ref: "AI Principles", topics: ["A* & Heuristic Search", "Adversarial Search & Games", "Constraint Satisfaction", "Markov Decision Processes"], bookId: 8 },
        { code: "ML503", name: "Optimization Algorithms in ML", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Convex Optimization by Boyd", topics: ["Gradient Descent Variants (Adam, RMSProp)", "Convexity & Duality", "Constrained Optimization", "Stochastic Methods"], bookId: 1 }
      ],
      "6": [
        { code: "ML601", name: "Deep Neural Networks & Architectures", textbook: "Deep Learning with Python", author: "François Chollet", ref: "Deep Learning by Goodfellow", topics: ["Feedforward & Backpropagation", "CNNs for Computer Vision", "RNNs, GRUs & LSTMs", "Attention Mechanisms"], bookId: 3 },
        { code: "ML602", name: "Reinforcement Learning", textbook: "Artificial Intelligence: A Modern Approach", author: "Russell & Norvig", ref: "Reinforcement Learning by Sutton & Barto", topics: ["Q-Learning & SARSA", "Policy Gradient Methods", "Deep Q Networks (DQN)", "Actor-Critic Architectures"], bookId: 8 },
        { code: "ML603", name: "Computer Vision & Image Processing", textbook: "Hands-On Machine Learning", author: "Aurélien Géron", ref: "Deep Learning for Vision", topics: ["Convolution Operations", "ResNet & Vision Transformers", "Object Detection", "Image Segmentation"], bookId: 2 }
      ],
      "7": [
        { code: "ML701", name: "Generative AI & Large Language Models", textbook: "Deep Learning with Python", author: "François Chollet", ref: "Generative Deep Learning by Foster", topics: ["Transformers & Self-Attention", "BERT, GPT & LLM Fine-Tuning", "Diffusion Models & GANs", "Prompt Engineering & RAG"], bookId: 3 },
        { code: "ML702", name: "Distributed ML & GPU Computing", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "CUDA Programming Guide", topics: ["Data & Model Parallelism", "Horovod & PyTorch DDP", "GPU Memory Management", "Distributed Training"], bookId: 7 }
      ],
      "8": [
        { code: "ML801", name: "Production MLOps & Edge Inference", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Machine Learning Engineering", topics: ["Model Serving with Triton/TorchServe", "ONNX & TensorRT Quantization", "Continuous Deployment", "Drift Detection"], bookId: 7 },
        { code: "ML802", name: "Autonomous Systems & Capstone", textbook: "Artificial Intelligence: A Modern Approach", author: "Russell & Norvig", ref: "Probabilistic Robotics", topics: ["Sensor Fusion (Kalman Filter)", "Path Planning (SLAM)", "Robot Operating System (ROS)", "Capstone Project"], bookId: 8 }
      ]
    },
    "ECE": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "EC301", name: "Electronic Devices & Circuit Theory", textbook: "Electronic Devices and Circuit Theory", author: "Boylestad & Nashelsky", ref: "Microelectronic Circuits by Sedra & Smith", topics: ["Semiconductor Diodes & Applications", "Bipolar Junction Transistors (BJT)", "FET & MOSFET Characteristics", "Biasing & Small Signal Amplifiers"], bookId: null },
        { code: "EC302", name: "Digital Electronics & Logic Design", textbook: "Digital Design", author: "M. Morris Mano", ref: "Digital Fundamentals by Floyd", topics: ["Boolean Algebra & DeMorgan's Theorems", "Karnaugh Maps & Quine-McCluskey", "Combinational Logic Circuits", "Flip-Flops, Registers & Counters"], bookId: null },
        { code: "EC303", name: "Signals & Systems", textbook: "Signals and Systems", author: "Alan V. Oppenheim", ref: "Signals & Systems by Simon Haykin", topics: ["Continuous & Discrete Time Signals", "LTI Systems & Convolution", "Fourier Series & Transforms", "Z-Transforms & Laplace Transforms"], bookId: null }
      ],
      "4": [
        { code: "EC401", name: "Analog Integrated Circuits", textbook: "Design of Analog CMOS Integrated Circuits", author: "Behzad Razavi", ref: "Op-Amps and Linear Integrated Circuits by Gayakwad", topics: ["Operational Amplifiers (Op-Amps)", "Active Filters & Oscillators", "Comparators & Schmitt Triggers", "Phase-Locked Loops (PLL) & 555 Timers"], bookId: null },
        { code: "EC402", name: "Electromagnetic Fields & Transmission Lines", textbook: "Elements of Electromagnetics", author: "Matthew N.O. Sadiku", ref: "Engineering Electromagnetics by Hayt", topics: ["Electrostatics & Magnetostatics", "Maxwell's Equations & Boundary Conditions", "Electromagnetic Wave Propagation", "Transmission Line Parameters & Smith Chart"], bookId: null },
        { code: "EC403", name: "Microprocessors & Interfacing", textbook: "Clean Code", author: "Robert C. Martin", ref: "Microprocessor Architecture 8085/8086 by Gaonkar", topics: ["8086 Architecture & Register Set", "Assembly Language Programming", "Memory & I/O Interfacing (8255, 8259)", "Interrupts & DMA (8237)"], bookId: 4 }
      ],
      "5": [
        { code: "EC501", name: "Digital Signal Processing (DSP)", textbook: "Digital Signal Processing", author: "Proakis & Manolakis", ref: "Discrete-Time Signal Processing by Oppenheim", topics: ["Discrete Fourier Transform (DFT & FFT)", "IIR Filter Design (Butterworth, Chebyshev)", "FIR Filter Design (Windowing)", "Finite Word Length Effects & DSP Processors"], bookId: null },
        { code: "EC502", name: "Analog & Digital Communication", textbook: "Communication Systems", author: "Simon Haykin", ref: "Modern Digital and Analog Communication by Lathi", topics: ["Amplitude & Frequency Modulation (AM/FM)", "Pulse Modulation (PAM, PWM, PPM, PCM)", "Digital Keying (ASK, FSK, PSK, QAM)", "Information Theory & Channel Capacity"], bookId: null },
        { code: "EC503", name: "Control Systems Engineering", textbook: "Modern Control Engineering", author: "Katsuhiko Ogata", ref: "Control Systems Engineering by Norman Nise", topics: ["Transfer Functions & Block Diagrams", "Time-Domain Analysis & Steady State Error", "Routh-Hurwitz & Root Locus Techniques", "Bode Plots & Nyquist Stability Criterion"], bookId: null }
      ],
      "6": [
        { code: "EC601", name: "VLSI Design & Technology", textbook: "CMOS VLSI Design: A Circuits and Systems Perspective", author: "Weste & Harris", ref: "Basic VLSI Design by Pucknell", topics: ["MOS Transistor Theory & Inverters", "CMOS Logic Gates & Layout Rules", "Verilog HDL Simulation & Synthesis", "FPGA Architecture & Testing"], bookId: null },
        { code: "EC602", name: "Microcontrollers & Embedded Systems", textbook: "Operating System Concepts", author: "Silberschatz", ref: "The 8051 Microcontroller & Embedded Systems by Mazidi", topics: ["ARM Cortex Architecture", "Embedded C Programming", "RTOS Fundamentals & Task Scheduling", "Sensors, Actuators & IoT Protocols"], bookId: 6 },
        { code: "EC603", name: "Antenna & Microwave Engineering", textbook: "Antenna Theory: Analysis and Design", author: "Constantine A. Balanis", ref: "Microwave Engineering by David M. Pozar", topics: ["Antenna Fundamentals & Radiation Patterns", "Dipoles, Arrays & Aperture Antennas", "Waveguides & Cavity Resonators", "Microwave Tubes & Solid State Devices"], bookId: null }
      ],
      "7": [
        { code: "EC701", name: "Wireless & Mobile Communication", textbook: "Wireless Communications: Principles and Practice", author: "Theodore S. Rappaport", ref: "Mobile Cellular Communications by Lee", topics: ["Cellular Concept & Frequency Reuse", "Fading Channels & Multipath Propagation", "OFDM, MIMO & 4G/5G Architectures", "Spread Spectrum & CDMA"], bookId: null },
        { code: "EC702", name: "Embedded AI & Edge Computing", textbook: "Hands-On Machine Learning", author: "Aurélien Géron", ref: "TinyML by Pete Warden", topics: ["TinyML on Microcontrollers", "Model Quantization & Pruning", "Edge TPU & Neural Accelerators", "Real-Time Sensor Inference"], bookId: 2 }
      ],
      "8": [
        { code: "EC801", name: "Optical Fiber Communications", textbook: "Optical Fiber Communications", author: "Gerd Keiser", ref: "Fiber-Optic Communication Systems by Agrawal", topics: ["Optical Fibers & Attenuation/Dispersion", "Laser Diodes & LEDs", "Photodetectors & Receivers", "WDM Networks & Optical Amplifiers (EDFA)"], bookId: null },
        { code: "EC802", name: "Radar, Satellite & Remote Sensing", textbook: "Introduction to Radar Systems", author: "Merrill I. Skolnik", ref: "Satellite Communications by Timothy Pratt", topics: ["Radar Range Equation & MTI Radar", "Satellite Orbits & Keplerian Laws", "Earth Station Technology & Link Budgets", "Remote Sensing & GPS Systems"], bookId: null }
      ]
    },
    "EEE": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "EE301", name: "Electric Circuit Analysis", textbook: "Engineering Circuit Analysis", author: "Hayt, Kemmerly & Durbin", ref: "Electric Circuits by Nilsson & Riedel", topics: ["Mesh & Nodal Analysis", "Network Theorems (Thevenin, Norton, Superposition)", "Transient Analysis in RL, RC, RLC Circuits", "Three-Phase Circuits & Power Measurement"], bookId: null },
        { code: "EE302", name: "Electrical Machines - I", textbook: "Electric Machinery", author: "Fitzgerald, Kingsley & Umans", ref: "Electrical Machines by P.S. Bimbhra", topics: ["Magnetic Circuits & Magnetization Curves", "DC Generators & Motor Characteristics", "Speed Control & Braking of DC Motors", "Single-Phase & Three-Phase Transformers"], bookId: null },
        { code: "EE303", name: "Electronic Devices & Digital Logic", textbook: "Digital Design", author: "M. Morris Mano", ref: "Electronic Devices by Floyd", topics: ["Diodes, BJTs & MOSFET Switches", "Rectifiers & Voltage Regulators", "Combinational Logic & Adders", "Counters & Registers"], bookId: null }
      ],
      "4": [
        { code: "EE401", name: "Electrical Machines - II", textbook: "Electrical Machinery", author: "P.S. Bimbhra", ref: "Electric Machines by Nagrath & Kothari", topics: ["Three-Phase Induction Motor Operation", "Circle Diagram & Starting Methods", "Synchronous Alternators & Regulation", "Synchronous Motors & V-Curves"], bookId: null },
        { code: "EE402", name: "Electromagnetic Fields & Materials", textbook: "Engineering Electromagnetics", author: "William H. Hayt", ref: "Field and Wave Electromagnetics by Cheng", topics: ["Coulomb's Law & Gauss's Divergence Theorem", "Ampere's Circuital Law & Biot-Savart Law", "Magnetic Materials & Hysteresis", "Electromagnetic Induction & Poynting Vector"], bookId: null },
        { code: "EE403", name: "Measurements & Instrumentation", textbook: "A Course in Electrical and Electronic Measurements", author: "A.K. Sawhney", ref: "Electronic Instrumentation by Kalsi", topics: ["PMMC, MI & Dynamometer Instruments", "AC Bridges (Maxwell, Schering, Wien)", "Current & Potential Transformers (CT/PT)", "Digital Storage Oscilloscopes (DSO)"], bookId: null }
      ],
      "5": [
        { code: "EE501", name: "Power Electronics & Converters", textbook: "Power Electronics: Circuits, Devices, and Applications", author: "Muhammad H. Rashid", ref: "Power Electronics by Ned Mohan", topics: ["SCR, IGBT & MOSFET Triggering", "Phase Controlled Rectifiers", "DC-DC Buck, Boost & Buck-Boost Choppers", "PWM Voltage Source Inverters (VSI)"], bookId: null },
        { code: "EE502", name: "Control Systems Engineering", textbook: "Modern Control Engineering", author: "Katsuhiko Ogata", ref: "Control Systems by B.C. Kuo", topics: ["Transfer Functions & State-Space Models", "Time Response Analysis & P/PI/PID Tuning", "Root Locus & Frequency Response (Bode)", "Nyquist Stability & State Controllability"], bookId: null },
        { code: "EE503", name: "Python for Electrical Engineering", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "SciPy Scientific Computing", topics: ["Numerical Solving with NumPy", "Power Flow Scripts in Python", "Data Plotting & Waveform Analysis", "Optimization Libraries"], bookId: 1 }
      ],
      "6": [
        { code: "EE601", name: "Power System Analysis", textbook: "Power System Analysis", author: "Hadi Saadat", ref: "Modern Power System Analysis by Nagrath & Kothari", topics: ["Transmission Line Modeling & Performance", "Gauss-Seidel & Newton-Raphson Load Flow", "Symmetrical & Unsymmetrical Fault Analysis", "Power System Stability & Equal Area Criterion"], bookId: null },
        { code: "EE602", name: "Switchgear & Power System Protection", textbook: "Power System Protection and Switchgear", author: "Badri Ram & D.N. Vishwakarma", ref: "Switchgear and Protection by Sunil S. Rao", topics: ["Circuit Breakers (SF6, Vacuum, Air Blast)", "Electromagnetic & Numerical Overcurrent Relays", "Differential Protection of Transformers/Generators", "Surge Arresters & Insulation Coordination"], bookId: null },
        { code: "EE603", name: "Microcontrollers & Embedded Applications", textbook: "Clean Code", author: "Robert C. Martin", ref: "The 8051 Microcontroller by Mazidi", topics: ["PIC & ARM Microcontroller Architectures", "PWM Generation & ADC Interfacing", "Motor Speed Control Programming", "Serial Protocols (UART, SPI, I2C)"], bookId: 4 }
      ],
      "7": [
        { code: "EE701", name: "Renewable Energy Systems & Microgrids", textbook: "Renewable Energy: Physics, Engineering, Environmental Impacts", author: "Bent Sorensen", ref: "Solar Energy by Sukhatme", topics: ["Solar Photovoltaic (PV) Arrays & MPPT Algorithms", "Wind Turbine Generator Systems (DFIG)", "Battery Energy Storage Systems (BESS)", "Microgrid Inverters & Islanding Detection"], bookId: null },
        { code: "EE702", name: "Electric Vehicles (EV) & Smart Grids", textbook: "Modern Electric, Hybrid Electric, and Fuel Cell Vehicles", author: "Mehrdad Ehsani", ref: "Smart Grid: Fundamentals by James Momoh", topics: ["EV Powertrain Dynamics & BLDC Motors", "Battery Management Systems (BMS)", "Smart Metering (AMI) & Demand Response", "Vehicle-to-Grid (V2G) Integration"], bookId: null }
      ],
      "8": [
        { code: "EE801", name: "High Voltage Engineering", textbook: "High Voltage Engineering", author: "M.S. Naidu & V. Kamaraju", ref: "High Voltage Engineering Fundamentals by Kuffel", topics: ["Breakdown Mechanisms in Gases, Liquids & Solids", "Generation of High AC, DC & Impulse Voltages", "Measurement of High Voltages & Dividers", "Non-Destructive Insulation Testing"], bookId: null },
        { code: "EE802", name: "Industrial Automation & SCADA", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Programmable Logic Controllers by Petruzella", topics: ["PLC Ladder Logic Programming", "SCADA Architecture & HMI Interfaces", "Distributed Control Systems (DCS)", "Industrial IoT & Fieldbus Networks"], bookId: 7 }
      ]
    },
    "Mechanical": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "ME301", name: "Engineering Mechanics & Statics", textbook: "Engineering Mechanics: Statics & Dynamics", author: "R.C. Hibbeler", ref: "Vector Mechanics for Engineers by Beer & Johnston", topics: ["Equilibrium of Rigid Bodies & Free Body Diagrams", "Trusses, Frames & Cables", "Friction & Centroids/Moments of Inertia", "Virtual Work Principles"], bookId: null },
        { code: "ME302", name: "Engineering Thermodynamics", textbook: "Thermodynamics: An Engineering Approach", author: "Yunus A. Çengel & Boles", ref: "Fundamentals of Classical Thermodynamics by Van Wylen", topics: ["Zeroth, First & Second Laws of Thermodynamics", "Entropy & Exergy Analysis", "Pure Substances & Steam Tables", "Carnot, Rankine, Otto & Diesel Cycles"], bookId: null },
        { code: "ME303", name: "Materials Science & Metallurgy", textbook: "Materials Science and Engineering: An Introduction", author: "William D. Callister", ref: "Physical Metallurgy Principles by Reed-Hill", topics: ["Crystal Structures & Imperfections", "Iron-Carbon Phase Diagram & TTT Curves", "Heat Treatment Processes (Annealing, Quenching)", "Mechanical Testing (Tensile, Hardness, Impact)"], bookId: null }
      ],
      "4": [
        { code: "ME401", name: "Mechanics of Solids & Strength of Materials", textbook: "Strength of Materials", author: "S. Timoshenko", ref: "Mechanics of Materials by Gere & Goodno", topics: ["Stress, Strain & Hooke's Law", "Shear Force & Bending Moment Diagrams (SFD/BMD)", "Bending & Torsion Formulas", "Deflection of Beams & Euler's Columns"], bookId: null },
        { code: "ME402", name: "Fluid Mechanics & Hydraulic Machines", textbook: "Fluid Mechanics: Fundamentals and Applications", author: "Yunus A. Çengel & Cimbala", ref: "Fluid Mechanics by Frank M. White", topics: ["Fluid Statics, Manometers & Buoyancy", "Bernoulli's Equation & Navier-Stokes Equations", "Flow Through Pipes & Darcy-Weisbach Formula", "Pelton, Francis & Kaplan Turbines and Pumps"], bookId: null },
        { code: "ME403", name: "Manufacturing Processes & Machine Tools", textbook: "Manufacturing Engineering and Technology", author: "Serope Kalpakjian & Schmid", ref: "Production Technology by P.C. Sharma", topics: ["Metal Casting & Sand Molding Techniques", "Welding & Joining Processes (MIG, TIG)", "Metal Forming (Forging, Rolling, Extrusion)", "Lathes, Milling, Drilling & Grinding Machines"], bookId: null }
      ],
      "5": [
        { code: "ME501", name: "Kinematics & Dynamics of Machinery", textbook: "Theory of Machines", author: "S.S. Rattan", ref: "Mechanisms and Dynamics of Machinery by Mabie", topics: ["Kinematic Chains & Inversions of Mechanisms", "Velocity & Acceleration Diagrams (Relative Velocity)", "Cams, Followers & Gear Trains", "Flywheels, Governors & Balancing of Rotors"], bookId: null },
        { code: "ME502", name: "Heat and Mass Transfer", textbook: "Fundamentals of Heat and Mass Transfer", author: "Incropera & DeWitt", ref: "Heat Transfer by J.P. Holman", topics: ["Steady & Unsteady Conduction (Fourier's Law)", "Forced & Natural Convection (Nusselt Number)", "Radiation Heat Transfer & Stefan-Boltzmann Law", "Heat Exchanger Design (LMTD & NTU Methods)"], bookId: null },
        { code: "ME503", name: "Computer Aided Design & Drafting (CAD)", textbook: "CAD/CAM: Principles and Applications", author: "P.N. Rao", ref: "Mathematical Elements for Computer Graphics by Rogers", topics: ["Geometric Modeling (Wireframe, Surface, Solid)", "Parametric Curves (Bézier & B-Splines)", "Transformations & Windowing in 2D/3D", "Finite Element Analysis (FEA) Introduction"], bookId: null }
      ],
      "6": [
        { code: "ME601", name: "Design of Machine Elements", textbook: "Design of Machine Elements", author: "V.B. Bhandari", ref: "Shigley's Mechanical Engineering Design", topics: ["Design Against Static & Fatigue Failure (S-N Curve)", "Design of Shafts, Keys & Couplings", "Bolted, Riveted & Welded Joints", "Belt, Rope & Chain Drives and Bearings"], bookId: null },
        { code: "ME602", name: "Internal Combustion Engines & Gas Turbines", textbook: "Internal Combustion Engines", author: "V. Ganesan", ref: "Engineering Fundamentals of the IC Engine by Pulkrabek", topics: ["SI & CI Engine Cycles & Combustion Processes", "Fuel Injection & Carburetion Systems", "Engine Performance, Heat Balance & Emissions", "Gas Turbine Brayton Cycles & Jet Propulsion"], bookId: null },
        { code: "ME603", name: "Metrology, Measurements & Quality Control", textbook: "Engineering Metrology and Measurements", author: "N.V. Raghavendra & Krishnamurthy", ref: "Statistical Quality Control by Montgomery", topics: ["Limits, Fits, Tolerances & Gauges", "Comparators, Interferometry & CMM", "Surface Roughness Measurement", "Six Sigma & Control Charts (X-bar, R-chart)"], bookId: null }
      ],
      "7": [
        { code: "ME701", name: "Refrigeration, Air Conditioning & Cryogenics", textbook: "Refrigeration and Air Conditioning", author: "C.P. Arora", ref: "Principles of Refrigeration by Dossat", topics: ["Vapour Compression & Absorption Systems", "Refrigerants & Environmental Impacts (ODP/GWP)", "Psychrometric Charts & Air Conditioning Processes", "Cooling Load Estimation & Duct Design"], bookId: null },
        { code: "ME702", name: "Robotics, Mechatronics & Automation", textbook: "Introduction to Robotics: Mechanics and Control", author: "John J. Craig", ref: "Mechatronics by W. Bolton", topics: ["Robot Kinematics & Transformation Matrices", "Sensors, Actuators & Stepper Motors", "CNC Part Programming (G-Codes & M-Codes)", "Flexible Manufacturing Systems (FMS)"], bookId: null }
      ],
      "8": [
        { code: "ME801", name: "Computational Fluid Dynamics (CFD)", textbook: "An Introduction to Computational Fluid Dynamics", author: "H.K. Versteeg & Malalasekera", ref: "Computational Fluid Dynamics by J.D. Anderson", topics: ["Governing Equations of Fluid Flow", "Finite Volume Method for Diffusion Problems", "SIMPLE Algorithm for Pressure-Velocity Coupling", "Boundary Conditions & Grid Generation"], bookId: null },
        { code: "ME802", name: "Industrial Engineering & Operations Research", textbook: "Operations Research: An Introduction", author: "Hamdy A. Taha", ref: "Industrial Engineering and Management by O.P. Khanna", topics: ["Linear Programming & Simplex Method", "Transportation & Assignment Models", "Inventory Control (EOQ Models)", "PERT/CPM Project Scheduling"], bookId: null }
      ]
    },
    "Civil": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "CE301", name: "Surveying & Geomatics Engineering", textbook: "Surveying (Vol I & II)", author: "B.C. Punmia & A.K. Jain", ref: "Higher Surveying by A.M. Chandra", topics: ["Chain, Compass & Plane Table Surveying", "Levelling, Contouring & Theodolite Traversal", "Total Station & Trigonometrical Levelling", "Errors, Adjustments & Curve Ranging"], bookId: null },
        { code: "CE302", name: "Mechanics of Solids & Structural Materials", textbook: "Strength of Materials", author: "S. Ramamrutham", ref: "Mechanics of Structures by Junnarkar", topics: ["Stresses, Strains & Elastic Moduli", "Bending Moments & Shear Forces in Beams", "Slope and Deflection (Macaulay's Method)", "Torsion of Circular Shafts & Springs"], bookId: null },
        { code: "CE303", name: "Fluid Mechanics & Open Channel Flow", textbook: "Fluid Mechanics and Hydraulic Machines", author: "R.K. Bansal", ref: "Flow in Open Channels by K. Subramanya", topics: ["Fluid Statics, Hydrostatic Forces & Buoyancy", "Kinematics & Dynamics of Fluid Flow", "Uniform & Non-Uniform Open Channel Flow", "Hydraulic Jump & Specific Energy Curves"], bookId: null }
      ],
      "4": [
        { code: "CE401", name: "Structural Analysis - I", textbook: "Basic Structural Analysis", author: "C.S. Reddy", ref: "Structural Analysis by R.C. Hibbeler", topics: ["Determinacy & Indeterminacy of Structures", "Energy Methods & Castigliano's Theorems", "Influence Lines for Determinate Structures", "Three-Hinged and Two-Hinged Arches"], bookId: null },
        { code: "CE402", name: "Concrete Technology & Construction Materials", textbook: "Concrete Technology: Theory and Practice", author: "M.S. Shetty", ref: "Properties of Concrete by A.M. Neville", topics: ["Cement Chemistry, Aggregates & Water", "Admixtures (Plasticizers, Retarders)", "Concrete Mix Design (IS 10262 Method)", "Workability, Compressive Strength & Durability"], bookId: null },
        { code: "CE403", name: "Building Planning & Computer Aided Drawing", textbook: "Building Planning and Drawing", author: "Dr. N. Kumaraswamy", ref: "National Building Code of India (NBC)", topics: ["Principles of Planning & Byelaws", "Residential & Commercial Building Drawings", "AutoCAD for Civil Architecture", "Stairs, Doors & Windows Detailing"], bookId: null }
      ],
      "5": [
        { code: "CE501", name: "Design of Reinforced Concrete Structures (RCC)", textbook: "Limit State Design of Reinforced Concrete", author: "P.C. Varghese", ref: "Reinforced Concrete Design by B.C. Punmia (IS 456)", topics: ["Limit State Method of Design (Flexure, Shear)", "Design of Singly & Doubly Reinforced Beams", "Design of One-Way & Two-Way Slabs", "Design of Axially & Eccentrically Loaded Columns"], bookId: null },
        { code: "CE502", name: "Geotechnical Engineering & Soil Mechanics", textbook: "Basic and Applied Soil Mechanics", author: "Gopal Ranjan & A.S.R. Rao", ref: "Soil Mechanics in Engineering Practice by Terzaghi", topics: ["Phase Relationships & Index Properties of Soils", "Permeability, Seepage & Flow Nets", "Compaction & Consolidation Theory", "Shear Strength of Soils (Mohr-Coulomb)"], bookId: null },
        { code: "CE503", name: "Water Resources & Hydrology Engineering", textbook: "Engineering Hydrology", author: "K. Subramanya", ref: "Irrigation Engineering by S.K. Garg", topics: ["Hydrologic Cycle, Precipitation & Infiltration", "Hydrograph Analysis & Unit Hydrograph Theory", "Reservoir Planning & Flood Routing", "Gravity Dams & Spillway Design"], bookId: null }
      ],
      "6": [
        { code: "CE601", name: "Design of Steel Structures", textbook: "Design of Steel Structures", author: "N. Subramanian", ref: "Limit State Design of Steel Structures (IS 800)", topics: ["Bolted and Welded Connections", "Design of Tension & Compression Members", "Design of Laterally Supported/Unsupported Beams", "Plate Girders & Industrial Roof Trusses"], bookId: null },
        { code: "CE602", name: "Transportation & Highway Engineering", textbook: "Highway Engineering", author: "Khanna & Justo", ref: "Principles of Transportation Engineering by Chakroborty", topics: ["Highway Geometric Design (Sight Distance, Superelevation)", "Pavement Design (Flexible & Rigid - IRC Methods)", "Traffic Engineering & Signal Design (Webster)", "Highway Materials Testing (Bitumen, Aggregates)"], bookId: null },
        { code: "CE603", name: "Environmental Engineering & Sanitation", textbook: "Water Supply Engineering", author: "S.K. Garg", ref: "Wastewater Engineering by Metcalf & Eddy", topics: ["Water Demand & Quality Standards", "Sedimentation, Filtration & Chlorination", "Sewage Treatment (Activated Sludge Process)", "Solid Waste Management & Disposal"], bookId: null }
      ],
      "7": [
        { code: "CE701", name: "Foundation Engineering & Retaining Walls", textbook: "Foundation Analysis and Design", author: "Joseph E. Bowles", ref: "Principles of Foundation Engineering by Braja M. Das", topics: ["Bearing Capacity of Shallow Foundations (Terzaghi, Meyerhof)", "Deep Foundations (Pile Groups & Load Capacity)", "Earth Pressure Theories (Rankine & Coulomb)", "Design of Gravity & Cantilever Retaining Walls"], bookId: null },
        { code: "CE702", name: "Estimating, Costing & Construction Management", textbook: "Estimating and Costing in Civil Engineering", author: "B.N. Dutta", ref: "Construction Project Management by Chitkara", topics: ["Quantity Estimation of Buildings & Roads", "Rate Analysis & Specifications", "CPM / PERT Project Scheduling", "Tendering, Contracts & Valuation"], bookId: null }
      ],
      "8": [
        { code: "CE801", name: "Earthquake Resistant Design & Structural Dynamics", textbook: "Earthquake Resistant Design of Structures", author: "Pankaj Agarwal & Shrikhande", ref: "Dynamics of Structures by Anil K. Chopra", topics: ["Single Degree of Freedom (SDOF) Systems", "Response Spectra & Seismic Zones (IS 1893)", "Ductile Detailing of RCC Structures (IS 13920)", "Base Isolation & Vibration Absorbers"], bookId: null },
        { code: "CE802", name: "Urban Planning, Remote Sensing & GIS", textbook: "Remote Sensing and GIS", author: "B. Bhatta", ref: "Fundamentals of GIS by Michael N. DeMers", topics: ["Aerial Photography & Satellite Sensors", "Spatial Data Analysis & Raster/Vector Models", "Urban Land Use Zoning & Master Planning", "Smart Cities Infrastructure Planning"], bookId: null }
      ]
    },
    "Cyber Security": {
      "1": COMMON_SEM1,
      "2": COMMON_SEM2,
      "3": [
        { code: "CY301", name: "Fundamentals of Information Security", textbook: "Principles of Information Security", author: "Michael E. Whitman & Mattord", ref: "Security in Computing by Pfleeger", topics: ["CIA Triad & Security Governance", "Threat Modeling & Attack Vectors", "Access Control Models (DAC, MAC, RBAC)", "Risk Assessment & Mitigation"], bookId: null },
        { code: "CY302", name: "Discrete Mathematics & Number Theory for Crypto", textbook: "Discrete Mathematics & Applications", author: "Kenneth Rosen", ref: "Elementary Number Theory by David Burton", topics: ["Modular Arithmetic & Euclidean Algorithm", "Prime Numbers & Fermat/Euler Theorems", "Abstract Algebra (Groups, Rings, Fields)", "Elliptic Curves & Discrete Logarithms"], bookId: null },
        { code: "CY303", name: "Data Structures & Secure Algorithms", textbook: "Clean Code", author: "Robert C. Martin", ref: "Introduction to Algorithms (CLRS)", topics: ["Trees, Graphs & Hash Tables", "Algorithm Complexity", "Secure Memory Allocation", "Data Sanitization"], bookId: 4 }
      ],
      "4": [
        { code: "CY401", name: "Operating Systems & System Hardening", textbook: "Operating System Concepts", author: "Silberschatz", ref: "Practical Unix and Internet Security", topics: ["Kernel Architecture & Process Isolation", "Privilege Escalation & UID/GID Security", "Linux & Windows Hardening Guidelines", "Sandboxing, Containers & SELinux"], bookId: 6 },
        { code: "CY402", name: "Computer Networks & Protocol Analysis", textbook: "Computer Networking: A Top-Down Approach", author: "Kurose & Ross", ref: "TCP/IP Illustrated by Stevens", topics: ["OSI & TCP/IP Layer Deep-Dive", "Wireshark Packet Analysis & PCAP Inspection", "DNS, DHCP, ARP & BGP Security Vulnerabilities", "Routing Security & Firewalls"], bookId: null },
        { code: "CY403", name: "Python Scripting for Ethical Hackers", textbook: "Python for Data Analysis", author: "Wes McKinney", ref: "Black Hat Python by Justin Seitz", topics: ["Socket Programming in Python", "Network Scanners & Port Sweepers", "Automated Web Scrapers & Fuzzers", "Packet Crafting with Scapy"], bookId: 1 }
      ],
      "5": [
        { code: "CY501", name: "Applied Cryptography & PKI", textbook: "Cryptography and Network Security", author: "William Stallings", ref: "Applied Cryptography by Bruce Schneier", topics: ["Symmetric Ciphers (AES, ChaCha20)", "Asymmetric Cryptography (RSA, ECC)", "Cryptographic Hash Functions (SHA-256, SHA-3)", "Digital Signatures & X.509 Certificates"], bookId: null },
        { code: "CY502", name: "Database Security & Secure SQL", textbook: "Database System Concepts", author: "Silberschatz", ref: "Database Security by Castano", topics: ["Relational Database Hardening", "SQL Injection Attacks & Prepared Statements", "Database Encryption (TDE) & Key Management", "Auditing, Logging & Database Activity Monitoring"], bookId: 5 },
        { code: "CY503", name: "Ethical Hacking & Vulnerability Assessment", textbook: "The Web Application Hacker's Handbook", author: "Dafydd Stuttard & Marcus Pinto", ref: "Metasploit: The Penetration Tester's Guide", topics: ["Reconnaissance (OSINT, Nmap)", "Vulnerability Scanning (Nessus, OpenVAS)", "Exploitation Frameworks & Shellcode", "Post-Exploitation & Pivoting"], bookId: null }
      ],
      "6": [
        { code: "CY601", name: "Network Defense & Intrusion Detection (IDS/IPS)", textbook: "Network Security Essentials", author: "William Stallings", ref: "Snort IDS and IPS Toolkit", topics: ["Signature vs Anomaly Detection", "Snort, Suricata & Zeek Configuration", "Next-Gen Firewalls (NGFW) & WAF", "Zero Trust Architecture & Micro-segmentation"], bookId: null },
        { code: "CY602", name: "Web Application & API Security", textbook: "The Web Application Hacker's Handbook", author: "Dafydd Stuttard & Pinto", ref: "OWASP Top 10 Guides", topics: ["OWASP Top 10 Vulnerabilities (XSS, CSRF, SSRF)", "Authentication & Session Hijacking", "REST API & GraphQL Security Testing", "Burp Suite Professional Workflows"], bookId: null },
        { code: "CY603", name: "Secure Software Development (DevSecOps)", textbook: "Clean Code", author: "Robert C. Martin", ref: "Securing DevOps by Julien Vehent", topics: ["Secure Software Development Life Cycle (SSDLC)", "Static & Dynamic Analysis (SAST / DAST)", "Dependency Scanning (SCA) & Software Supply Chain", "Secure CI/CD Pipelines with GitHub Actions"], bookId: 4 }
      ],
      "7": [
        { code: "CY701", name: "Digital Forensics & Incident Response (DFIR)", textbook: "Digital Forensics and Incident Response", author: "Gerard Johansen", ref: "File System Forensic Analysis by Brian Carrier", topics: ["Incident Response Lifecycle (NIST SP 800-61)", "Memory Forensics with Volatility", "Disk Image Acquisition & Chain of Custody", "Windows Registry & Event Log Forensics"], bookId: null },
        { code: "CY702", name: "Cloud & IoT Security Architecture", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Cloud Security and Privacy by Mather", topics: ["AWS/Azure Cloud Security Posture (CSPM)", "IAM Least Privilege & KMS Key Management", "Container Security (Docker, Kubernetes)", "IoT Firmware Analysis & Hardware Hacking"], bookId: 7 }
      ],
      "8": [
        { code: "CY801", name: "Cyber Threat Intelligence & SOC Operations", textbook: "Designing Data-Intensive Applications", author: "Martin Kleppmann", ref: "Applied Incident Response by Steve Anson", topics: ["MITRE ATT&CK Framework Mapping", "SIEM Platforms (Splunk, Elastic SIEM)", "Threat Hunting & Indicator of Compromise (IoC)", "SOAR Playbooks & Automated Defense"], bookId: 7 },
        { code: "CY802", name: "Cyber Laws, Compliance & Auditing", textbook: "Clean Code", author: "Robert C. Martin", ref: "IT Act 2000 & Global Data Privacy Laws", topics: ["Indian IT Act 2000 & Digital Personal Data Protection Act", "ISO/IEC 27001 & NIST Cybersecurity Framework", "GDPR, HIPAA & PCI-DSS Compliance", "Security Auditing & Executive Reporting"], bookId: 4 }
      ]
    }
  };

  // Backwards compatibility aliases
  SYLLABUS_CURRICULUM["Computer Science & AI"] = SYLLABUS_CURRICULUM["CSE"];
  SYLLABUS_CURRICULUM["Data Science"] = SYLLABUS_CURRICULUM["AI & DS"];
  SYLLABUS_CURRICULUM["Information Technology"] = SYLLABUS_CURRICULUM["Cyber Security"];
  SYLLABUS_CURRICULUM["Artificial Intelligence"] = SYLLABUS_CURRICULUM["AI & ML"];

  /* --------------------------------------------------------------------------
     5. FEATURE 1: DIGITAL STUDENT & FACULTY LIBRARY ID CARD
     -------------------------------------------------------------------------- */
  window.openDigitalIdCard = function (identifier) {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const isTeacher = window.currentUser?.role === "teacher";
    let person = null;

    if (identifier) {
      person = (d.students || []).find(x => String(x.id) === String(identifier) || String(x.studentId) === String(identifier));
      if (!person) {
        person = (d.users || []).find(x => x.role === "teacher" && (String(x.teacherId) === String(identifier) || String(x.id) === String(identifier)));
      }
      if (!person && Array.isArray(d.teachers)) {
        person = d.teachers.find(x => String(x.teacherId) === String(identifier) || String(x.id) === String(identifier));
      }
      if (!person && window.currentUser && (String(window.currentUser.teacherId) === String(identifier) || String(window.currentUser.id) === String(identifier))) {
        person = window.currentUser;
      }
    }

    if (!person) {
      if (isTeacher && typeof window.teacher === "function") {
        person = window.teacher(window.currentUser?.teacherId || window.currentUser?.id);
      } else if (typeof window.getCurrentStudent === "function") {
        person = window.getCurrentStudent();
      }
    }

    if (!person && (d.students || []).length > 0) {
      person = d.students[0];
    }

    if (!person) return window.toast ? window.toast("Profile record not found", "error") : alert("Record not found");

    const isTeacherRecord = person.role === "teacher" || person.teacherId != null;
    const roleBadge = isTeacherRecord ? "FACULTY MEMBER" : "ACTIVE STUDENT";
    const idLabel = isTeacherRecord ? "Teacher ID" : "Student Roll ID";
    const idValue = person.teacherId || person.studentId || person.id;
    const deptValue = person.department || "Academic Department";
    const extraInfo = isTeacherRecord 
      ? `Faculty / Teaching Staff • Mobile: ${person.mobile || '—'}` 
      : `Sem ${person.semester || '1'} • Mobile: ${person.mobile || '—'}`;

    const payload = JSON.stringify({
      type: isTeacherRecord ? "FACULTY_LIBRARY_CARD" : "STUDENT_LIBRARY_CARD",
      id: idValue,
      name: person.name,
      department: deptValue,
      issued: person.joined || "2026-08-01"
    });

    const modalHtml = `
      <div style="text-align:center;">
        <span class="eyebrow" style="color:var(--blue);font-weight:800;font-size:11px;letter-spacing:1.5px;">OFFICIAL UNIVERSITY CREDENTIAL</span>
        <h2 style="margin:6px 0 16px;">${isTeacherRecord ? 'Faculty Library Card' : 'Digital Student Library Card'}</h2>
        <p class="muted" style="margin-bottom:18px;">Show this barcode/QR at the circulation counter for instant book checkout.</p>
        
        <div class="id-card-wrapper">
          <div class="digital-id-card ${isTeacherRecord ? 'faculty-card' : ''}" id="printableIdCard">
            <div class="id-card-pattern"></div>
            <div class="id-card-header">
              <div style="text-align:left;">
                <div class="inst-title">Smart University Digital Library</div>
                <div style="font-size:9px;color:#cbd5e1;margin-top:2px;">Central Campus • ${isTeacherRecord ? 'Faculty Identification' : 'Student Identity Card'}</div>
              </div>
              <span class="card-badge">${roleBadge}</span>
            </div>
            
            <div class="id-card-content">
              <div class="id-card-avatar" style="${person.photo ? 'overflow:hidden;padding:0;background:transparent;border:2px solid ' + (isTeacherRecord ? '#eab308' : '#60a5fa') + ';' : (isTeacherRecord ? 'background:#eab308;color:#0f172a;' : '')}">
                ${person.photo 
                  ? `<img src="${person.photo}" alt="${escapeHtml(person.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">` 
                  : escapeHtml((person.name || 'U').charAt(0))}
              </div>
              <div class="id-card-details" style="text-align:left;">
                <h3>${escapeHtml(person.name || 'Library Member')}</h3>
                <div class="student-roll">${idLabel}: ${escapeHtml(idValue)}</div>
                <div class="dept-text">${escapeHtml(deptValue)}</div>
                <div class="dept-text" style="color:#94a3b8;font-size:10px;">${escapeHtml(extraInfo)}</div>
              </div>
            </div>
            
            <div class="id-card-footer">
              <div style="text-align:left;">
                <div class="id-card-meta">Issue Date: <b>${person.joined || '2026-08-01'}</b></div>
                <div class="id-card-meta">Valid Thru: <b>JUN 2027</b></div>
              </div>
              <div class="id-card-qr-box" id="studentCardQr"></div>
            </div>
          </div>
        </div>

        <div class="form-actions" style="justify-content:center;margin-top:22px;gap:10px;flex-wrap:wrap;">
          <button class="ghost" type="button" onclick="closeModal()">Close</button>
          <button class="primary" type="button" onclick="openEditIdCardModal('${escapeHtml(idValue)}')">📷 Edit Details & Photo</button>
          <button class="ghost" type="button" onclick="printDigitalIdCard('${escapeHtml(idValue)}')">🖨️ Print / Save Card</button>
        </div>
      </div>
    `;

    window.modal(modalHtml);

    setTimeout(() => {
      const qrEl = document.getElementById("studentCardQr");
      if (qrEl && window.QRCode) {
        new QRCode(qrEl, {
          text: payload,
          width: 60,
          height: 60,
          colorDark: "#0f172a",
          colorLight: "#ffffff",
          correctLevel: QRCode.CorrectLevel.M
        });
      }
    }, 100);
  };

  window.openEditIdCardModal = function (identifier) {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    let person = (d.students || []).find(x => String(x.id) === String(identifier) || String(x.studentId) === String(identifier));
    let isTeacherRecord = false;

    if (!person) {
      person = (d.users || []).find(x => x.role === "teacher" && (String(x.teacherId) === String(identifier) || String(x.id) === String(identifier)));
      if (person) isTeacherRecord = true;
    }
    if (!person && Array.isArray(d.teachers)) {
      person = d.teachers.find(x => String(x.teacherId) === String(identifier) || String(x.id) === String(identifier));
      if (person) isTeacherRecord = true;
    }
    if (!person && window.currentUser && (String(window.currentUser.teacherId) === String(identifier) || String(window.currentUser.id) === String(identifier))) {
      person = window.currentUser;
      if (window.currentUser.role === 'teacher' || window.currentUser.teacherId) isTeacherRecord = true;
    }
    if (!person) {
      if (window.currentUser?.role === 'teacher' && typeof window.teacher === 'function') {
        person = window.teacher(window.currentUser.teacherId || window.currentUser.id);
        isTeacherRecord = true;
      } else if (typeof window.getCurrentStudent === 'function') {
        person = window.getCurrentStudent();
      }
    }
    if (!person) return window.toast ? window.toast("Record not found", "error") : alert("Record not found");

    if (person.role === 'teacher' || person.teacherId != null) {
      isTeacherRecord = true;
    }

    const idValue = person.teacherId || person.studentId || person.id;
    window._tempIdCardPhoto = person.photo || null;

    const departments = ["CSE", "AI & DS", "AI & ML", "ECE", "EEE", "Mechanical", "Civil", "Cyber Security"];
    const currentDept = person.department || "CSE";
    const semesters = ["1", "2", "3", "4", "5", "6", "7", "8"];
    const currentSem = String(person.semester || "1");

    const modalHtml = `
      <div style="max-width:440px;margin:0 auto;text-align:left;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="badge ${isTeacherRecord ? 'orange' : 'blue'}">${isTeacherRecord ? 'FACULTY PROFILE' : 'STUDENT PROFILE'}</span>
          <span style="font-size:11px;color:var(--muted);">${isTeacherRecord ? 'Teacher ID' : 'Roll ID'}: <b>${escapeHtml(idValue)}</b></span>
        </div>
        <h2 style="margin:0 0 6px;">Edit ${isTeacherRecord ? 'Faculty' : 'Student'} ID Card & Photo</h2>
        <p class="muted" style="margin-bottom:16px;">Update profile photograph and personal credentials. Changes reflect immediately across your digital card.</p>

        <div class="photo-upload-container" style="display:flex;align-items:center;gap:16px;padding:12px;background:var(--bg-subtle, rgba(255,255,255,0.04));border:1px dashed var(--line);border-radius:12px;margin-bottom:16px;">
          <div id="idCardPhotoPreview" style="width:72px;height:72px;border-radius:14px;background:${isTeacherRecord ? '#eab308' : '#3b82f6'};color:${isTeacherRecord ? '#0f172a' : '#fff'};border:2px solid ${isTeacherRecord ? '#eab308' : '#60a5fa'};display:grid;place-items:center;font-size:26px;font-weight:bold;overflow:hidden;flex-shrink:0;">
            ${person.photo ? `<img src="${person.photo}" alt="Photo" style="width:100%;height:100%;object-fit:cover;">` : escapeHtml((person.name || 'U').charAt(0))}
          </div>
          <div style="flex:1;">
            <input type="file" id="idCardFileInput" accept="image/*" style="display:none;" onchange="handleIdCardPhotoChange(event)">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn-sm primary" onclick="document.getElementById('idCardFileInput').click()">📷 Choose Picture</button>
              <button type="button" class="btn-sm danger" onclick="removeIdCardPhoto('${escapeHtml((person.name || 'U').charAt(0))}', ${isTeacherRecord})">Remove</button>
            </div>
            <small class="muted" style="display:block;margin-top:4px;">Upload passport/headshot photo (JPG/PNG). Auto-optimized.</small>
          </div>
        </div>

        <form id="editIdCardForm" onsubmit="saveIdCardEdits(event, '${escapeHtml(idValue)}', ${isTeacherRecord})">
          <div class="form-field" style="margin-bottom:10px;">
            <label style="font-weight:700;font-size:12px;">Full Name</label>
            <input id="editCardName" value="${escapeHtml(person.name || '')}" required>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Mobile Number</label>
              <input id="editCardMobile" type="tel" value="${escapeHtml(person.mobile || '')}" placeholder="10-digit mobile" pattern="[0-9]{10}" required>
            </div>
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Email Address</label>
              <input id="editCardEmail" type="email" value="${escapeHtml(person.email || '')}" placeholder="name@university.edu" required>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:${isTeacherRecord ? '1fr' : '1fr 1fr'};gap:10px;margin-bottom:14px;">
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Department</label>
              <select id="editCardDepartment" required>
                ${departments.map(d => `<option value="${escapeHtml(d)}" ${d === currentDept ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
              </select>
            </div>
            ${!isTeacherRecord ? `
              <div class="form-field">
                <label style="font-weight:700;font-size:12px;">Current Semester</label>
                <select id="editCardSemester" required>
                  ${semesters.map(s => `<option value="${escapeHtml(s)}" ${s === currentSem ? 'selected' : ''}>Semester ${escapeHtml(s)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
          </div>

          <div class="form-actions" style="justify-content:flex-end;gap:10px;margin-top:18px;">
            <button class="ghost" type="button" onclick="openDigitalIdCard('${escapeHtml(idValue)}')">Cancel</button>
            <button class="primary" type="submit">💾 Save ID Card</button>
          </div>
        </form>
      </div>
    `;

    window.modal(modalHtml);
  };

  window.handleIdCardPhotoChange = function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    compressImage(file, 240, 240, 0.85, (dataUrl) => {
      window._tempIdCardPhoto = dataUrl;
      const preview = document.getElementById("idCardPhotoPreview");
      if (preview) {
        preview.innerHTML = `<img src="${dataUrl}" alt="Preview" style="width:100%;height:100%;object-fit:cover;">`;
      }
    });
  };

  window.removeIdCardPhoto = function (initial, isTeacher) {
    window._tempIdCardPhoto = "";
    const preview = document.getElementById("idCardPhotoPreview");
    if (preview) {
      preview.innerHTML = escapeHtml(initial || "U");
    }
  };

  window.saveIdCardEdits = async function (e, idValue, isTeacherRecord) {
    e.preventDefault();
    ensureSmartData();
    const d = window.db;
    const newName = document.getElementById("editCardName")?.value.trim();
    const newMobile = document.getElementById("editCardMobile")?.value.trim();
    const newEmail = document.getElementById("editCardEmail")?.value.trim();
    const newDept = document.getElementById("editCardDepartment")?.value;
    const newSem = document.getElementById("editCardSemester")?.value;
    const photo = window._tempIdCardPhoto;

    if (isTeacherRecord) {
      let teacherUser = (d.users || []).find(u => u.role === 'teacher' && (String(u.teacherId) === String(idValue) || String(u.id) === String(idValue)));
      if (!teacherUser && window.currentUser?.role === 'teacher') {
        teacherUser = window.currentUser;
      }
      if (teacherUser) {
        if (newName) teacherUser.name = newName;
        if (newMobile) teacherUser.mobile = newMobile;
        if (newEmail) teacherUser.email = newEmail;
        if (newDept) teacherUser.department = newDept;
        if (photo !== undefined) teacherUser.photo = photo;
      }
      if (Array.isArray(d.teachers)) {
        const t = d.teachers.find(x => String(x.teacherId) === String(idValue) || String(x.id) === String(idValue));
        if (t) {
          if (newName) t.name = newName;
          if (newMobile) t.mobile = newMobile;
          if (newEmail) t.email = newEmail;
          if (newDept) t.department = newDept;
          if (photo !== undefined) t.photo = photo;
        }
      }
      if (window.currentUser && (String(window.currentUser.teacherId) === String(idValue) || String(window.currentUser.id) === String(idValue) || window.currentUser.role === 'teacher')) {
        if (newName) window.currentUser.name = newName;
        if (newMobile) window.currentUser.mobile = newMobile;
        if (newEmail) window.currentUser.email = newEmail;
        if (newDept) window.currentUser.department = newDept;
        if (photo !== undefined) window.currentUser.photo = photo;
        if (typeof topName !== "undefined" && topName) topName.textContent = newName;
      }
    } else {
      const s = (d.students || []).find(x => String(x.id) === String(idValue) || String(x.studentId) === String(idValue));
      if (s) {
        if (newName) s.name = newName;
        if (newMobile) s.mobile = newMobile;
        if (newEmail) s.email = newEmail;
        if (newDept) s.department = newDept;
        if (newSem) s.semester = newSem;
        if (photo !== undefined) s.photo = photo;
      }
      const u = (d.users || []).find(x => String(x.studentId) === String(idValue) || (s && String(x.email).toLowerCase() === String(s.email).toLowerCase()));
      if (u) {
        if (newName) u.name = newName;
        if (newMobile) u.mobile = newMobile;
        if (newEmail) u.email = newEmail;
        if (newDept) u.department = newDept;
        if (newSem) u.semester = newSem;
        if (photo !== undefined) u.photo = photo;
      }
      if (window.currentUser && (String(window.currentUser.studentId) === String(idValue) || (s && String(window.currentUser.email).toLowerCase() === String(s.email).toLowerCase()))) {
        if (newName) window.currentUser.name = newName;
        if (newMobile) window.currentUser.mobile = newMobile;
        if (newEmail) window.currentUser.email = newEmail;
        if (newDept) window.currentUser.department = newDept;
        if (newSem) window.currentUser.semester = newSem;
        if (photo !== undefined) window.currentUser.photo = photo;
        if (typeof topName !== "undefined" && topName) topName.textContent = newName;
      }
    }

    if (typeof window.updateTopAvatar === 'function') {
      window.updateTopAvatar();
    }

    await window.saveDB();
    window.playUiSound("success");
    window.toast("ID Card and profile updated successfully!", "success");
    window.openDigitalIdCard(idValue);
  };

  window.printDigitalIdCard = function (identifier) {
    const d = window.db;
    const p = (d.students || []).find(x => String(x.studentId) === String(identifier) || String(x.id) === String(identifier)) ||
              (d.users || []).find(x => String(x.teacherId) === String(identifier) || String(x.id) === String(identifier));
    if (!p) return;
    const w = window.open("", "_blank", "width=800,height=600");
    if (!w) return window.toast ? window.toast("Pop-up blocked. Please allow popups.", "error") : alert("Popup blocked");

    const isTeacher = p.role === "teacher" || p.teacherId != null;
    w.document.write(`
      <html>
        <head>
          <title>Library ID Card - ${p.name}</title>
          <style>
            body { font-family: Inter, Arial, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; background: #f8fafc; }
            .card { width: 360px; background: linear-gradient(135deg, ${isTeacher ? '#1e1b4b, #0f172a' : '#1e3a8a, #0f172a'}); color: #fff; border-radius: 16px; padding: 22px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); }
            .header { display: flex; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 10px; margin-bottom: 15px; }
            .title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #93c5fd; }
            .content { display: flex; gap: 15px; align-items: center; }
            .avatar { width: 60px; height: 60px; background: ${isTeacher ? '#eab308' : '#3b82f6'}; color: ${isTeacher ? '#000' : '#fff'}; border-radius: 12px; display: grid; place-items: center; font-size: 24px; font-weight: 800; overflow: hidden; }
            .details h2 { margin: 0 0 4px; font-size: 18px; }
            .details .roll { font-size: 12px; color: #93c5fd; font-family: monospace; font-weight: bold; }
            .details .dept { font-size: 11px; color: #cbd5e1; margin-top: 3px; }
            .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 15px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.15); font-size: 10px; color: #94a3b8; }
            @media print { body { background: #fff; } button { display: none; } }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <div>
                <div class="title">Smart University Digital Library</div>
                <div style="font-size:9px;color:#cbd5e1;">${isTeacher ? 'Faculty Card' : 'Student Membership Card'}</div>
              </div>
              <div style="font-size:9px;padding:3px 6px;background:#eab308;color:#000;border-radius:4px;font-weight:bold;">${isTeacher ? 'FACULTY' : 'VERIFIED'}</div>
            </div>
            <div class="content">
              <div class="avatar">
                ${p.photo ? `<img src="${p.photo}" style="width:100%;height:100%;object-fit:cover;">` : p.name.charAt(0)}
              </div>
              <div class="details">
                <h2>${p.name}</h2>
                <div class="roll">ID: ${p.teacherId || p.studentId || p.id}</div>
                <div class="dept">${p.department || 'Academic Dept'}</div>
              </div>
            </div>
            <div class="footer">
              <div>
                <div>Issue Date: <b>${p.joined || '2026-08-01'}</b></div>
                <div>Valid Thru: <b>JUN 2027</b></div>
              </div>
              <div style="font-size:11px;font-weight:bold;color:#93c5fd;">CENTRAL LIBRARY</div>
            </div>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  /* --------------------------------------------------------------------------
     6. FEATURE 2: DYNAMIC UPI "SCAN TO PAY" FINE CLEARANCE & RECEIPT
     -------------------------------------------------------------------------- */
  window.openUpiPaymentModal = function (amount, borrowerType, borrowerId) {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const isTeacher = borrowerType === "teacher" || window.currentUser?.role === "teacher";
    const profile = isTeacher ? window.teacher(borrowerId || window.currentUser?.teacherId || window.currentUser?.id) : window.getCurrentStudent();

    let currentFine = amount != null ? Number(amount) : (typeof window.accountFineBalance === 'function' ? window.accountFineBalance(isTeacher ? 'teacher' : 'student', profile?.id || borrowerId) : 0);

    const isDemoPay = currentFine <= 0;
    if (isDemoPay) {
      currentFine = 10;
    }

    const upi = (d.settings && d.settings.upi) ? d.settings.upi : {
      upiId: "smartlibrary@university",
      payeeName: "Central University Library",
      phone: "9876543210",
      customQrUrl: "",
      qrMode: "dynamic"
    };

    const txnId = `UPI${Math.floor(100000000000 + Math.random() * 900000000000)}`;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upi.upiId)}&pn=${encodeURIComponent(upi.payeeName)}&am=${currentFine.toFixed(2)}&cu=INR&tn=FineClearance_${profile?.studentId || profile?.teacherId || 'LIB'}`;
    const isAdmin = ["admin", "staff", "librarian"].includes(String(window.currentUser?.role || "").toLowerCase());
    const hasCustomQr = upi.qrMode === 'custom' && !!upi.customQrUrl;

    const modalHtml = `
      <div class="upi-pay-container">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="badge blue">INSTANT PAYMENT GATEWAY</span>
          ${isAdmin ? `<button class="btn-sm ghost" type="button" onclick="openAdminUpiConfigModal()" title="Edit UPI ID, QR Code & Phone Number">⚙️ UPI Settings (Admin)</button>` : ''}
        </div>
        <h2>Pay Library Fine via UPI</h2>
        <p class="muted">${isDemoPay ? 'Your account fine is currently ₹0.00. You are testing in <b>Demo Verification Mode (₹10.00)</b>.' : 'Scan the UPI QR code with any UPI app to settle your fine instantly.'}</p>
        
        <div class="upi-fine-hero">₹${currentFine.toFixed(2)}</div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:12px;">Borrower: <b>${escapeHtml(profile?.name || 'Library Borrower')}</b> (${escapeHtml(profile?.studentId || profile?.teacherId || borrowerId || 'ID')})</div>
        
        <div class="upi-qr-frame" id="upiQrFrame">
          ${hasCustomQr 
            ? `<img src="${upi.customQrUrl}" alt="Library UPI QR" style="max-width:170px;max-height:170px;object-fit:contain;border-radius:8px;">` 
            : `<div id="dynamicUpiQr" style="width:170px;height:170px;display:flex;align-items:center;justify-content:center;"></div>`}
        </div>

        <!-- Payment Details Card with One-Click Copy -->
        <div class="upi-details-card" style="background:var(--bg-subtle, rgba(255,255,255,0.05));border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:12px auto;max-width:340px;text-align:left;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-size:11px;color:var(--muted);font-weight:600;">UPI ID / VPA:</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <code style="font-weight:700;color:var(--blue);font-size:12px;">${escapeHtml(upi.upiId)}</code>
              <button class="btn-sm ghost" type="button" style="padding:1px 6px;font-size:10px;" onclick="copyToClipboard('${escapeHtml(upi.upiId)}', 'UPI ID Copied!')">📋 Copy</button>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:11px;color:var(--muted);font-weight:600;">PHONE (GPAY / PAYTM):</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <code style="font-weight:700;color:#16a34a;font-size:12px;">${escapeHtml(upi.phone || '9876543210')}</code>
              <button class="btn-sm ghost" type="button" style="padding:1px 6px;font-size:10px;" onclick="copyToClipboard('${escapeHtml(upi.phone || '9876543210')}', 'Phone Number Copied!')">📋 Copy</button>
            </div>
          </div>
        </div>

        <div class="upi-apps-row" style="margin-top:10px;">
          <span class="upi-app-badge">Google Pay</span>
          <span class="upi-app-badge">PhonePe</span>
          <span class="upi-app-badge">Paytm</span>
          <span class="upi-app-badge">BHIM UPI</span>
        </div>

        <div class="form-actions" style="justify-content:center;gap:10px;margin-top:18px;flex-wrap:wrap;">
          <button class="ghost" type="button" onclick="closeModal()">Cancel</button>
          <button class="primary" type="button" onclick="confirmUpiPayment(${currentFine}, '${escapeHtml(borrowerType || (isTeacher ? 'teacher' : 'student'))}', '${escapeHtml(profile?.id || borrowerId || '')}', '${txnId}')">
            ✅ Simulate Successful UPI Pay
          </button>
        </div>
      </div>
    `;

    window.modal(modalHtml);

    if (!hasCustomQr) {
      setTimeout(() => {
        const qrEl = document.getElementById("dynamicUpiQr");
        if (qrEl && window.QRCode) {
          qrEl.innerHTML = "";
          new QRCode(qrEl, {
            text: upiUri,
            width: 170,
            height: 170,
            colorDark: "#111827",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M
          });
        }
      }, 120);
    }
  };

  window.openAdminUpiConfigModal = function () {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    d.settings = d.settings || {};
    const upi = d.settings.upi || {
      upiId: "smartlibrary@university",
      payeeName: "Central University Library",
      phone: "9876543210",
      customQrUrl: "",
      qrMode: "dynamic"
    };

    window._tempUpiCustomQr = upi.customQrUrl || "";

    const modalHtml = `
      <div style="max-width:440px;margin:0 auto;text-align:left;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <span class="badge blue">ADMIN CONTROLS</span>
        </div>
        <h2 style="margin:0 0 6px;">Configure Dynamic UPI Gateway</h2>
        <p class="muted" style="margin-bottom:16px;">Customize the official university UPI ID, contact phone number, and QR code displayed to students & faculty.</p>

        <form id="adminUpiConfigForm" onsubmit="saveAdminUpiConfig(event)">
          <div class="form-field" style="margin-bottom:12px;">
            <label style="font-weight:700;font-size:12px;">UPI ID (VPA)</label>
            <input id="upiConfigVpa" value="${escapeHtml(upi.upiId)}" placeholder="e.g. university@upi or finance@okhdfcbank" required>
            <small class="muted" style="display:block;margin-top:2px;">Official Virtual Payment Address where fine proceeds are deposited.</small>
          </div>

          <div class="form-field" style="margin-bottom:12px;">
            <label style="font-weight:700;font-size:12px;">Payee / Institution Name</label>
            <input id="upiConfigPayee" value="${escapeHtml(upi.payeeName)}" placeholder="e.g. Central University Library" required>
          </div>

          <div class="form-field" style="margin-bottom:14px;">
            <label style="font-weight:700;font-size:12px;">Payment Phone Number (GPay / PhonePe / Paytm)</label>
            <input id="upiConfigPhone" type="tel" value="${escapeHtml(upi.phone)}" placeholder="e.g. 9876543210" pattern="[0-9]{10}" required>
            <small class="muted" style="display:block;margin-top:2px;">10-digit mobile number linked to university UPI / Merchant wallet.</small>
          </div>

          <div class="form-field" style="margin-bottom:14px;">
            <label style="font-weight:700;font-size:12px;">QR Code Display Mode</label>
            <select id="upiConfigQrMode" onchange="toggleUpiQrUploadView(this.value)">
              <option value="dynamic" ${upi.qrMode !== 'custom' ? 'selected' : ''}>⚡ Auto-Generate QR Code dynamically from UPI ID</option>
              <option value="custom" ${upi.qrMode === 'custom' ? 'selected' : ''}>🖼️ Use Custom Static QR Code Image (Upload / URL)</option>
            </select>
          </div>

          <div id="upiCustomQrSection" style="display:${upi.qrMode === 'custom' ? 'block' : 'none'};background:var(--bg-subtle, rgba(255,255,255,0.04));border:1px dashed var(--line);border-radius:10px;padding:14px;margin-bottom:16px;">
            <label style="font-weight:700;font-size:12px;display:block;margin-bottom:6px;">Custom QR Code Image</label>
            
            <div style="display:flex;gap:12px;align-items:center;">
              <div id="upiQrPreviewBox" style="width:80px;height:80px;border-radius:8px;border:1px solid var(--line);background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;">
                ${upi.customQrUrl ? `<img id="upiQrImgPreview" src="${upi.customQrUrl}" style="width:100%;height:100%;object-fit:contain;">` : `<span style="font-size:10px;color:#94a3b8;text-align:center;">No QR Image</span>`}
              </div>
              <div style="flex:1;">
                <input type="file" id="upiCustomQrFile" accept="image/*" style="display:none;" onchange="handleUpiQrFileChange(event)">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-sm primary" onclick="document.getElementById('upiCustomQrFile').click()">📤 Upload QR</button>
                  <button type="button" class="btn-sm danger" onclick="clearUpiCustomQr()">Remove</button>
                </div>
                <small class="muted" style="display:block;margin-top:4px;">Supported: PNG, JPG, WebP. Auto-optimized.</small>
              </div>
            </div>

            <div style="margin-top:10px;">
              <label style="font-size:11px;color:var(--muted);display:block;margin-bottom:2px;">Or Enter Direct Image URL</label>
              <input id="upiCustomQrUrlInput" value="${escapeHtml(upi.customQrUrl || '')}" placeholder="https://example.com/library-qr.png" oninput="handleUpiQrUrlChange(this.value)">
            </div>
          </div>

          <div class="form-actions" style="justify-content:flex-end;gap:10px;margin-top:16px;">
            <button class="ghost" type="button" onclick="openUpiPaymentModal()">Back to Payment</button>
            <button class="primary" type="submit">💾 Save Dynamic UPI Settings</button>
          </div>
        </form>
      </div>
    `;

    window.modal(modalHtml);
  };

  window.toggleUpiQrUploadView = function (mode) {
    const section = document.getElementById("upiCustomQrSection");
    if (section) section.style.display = mode === "custom" ? "block" : "none";
  };

  window.handleUpiQrFileChange = function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    compressImage(file, 300, 300, 0.9, (dataUrl) => {
      window._tempUpiCustomQr = dataUrl;
      const preview = document.getElementById("upiQrPreviewBox");
      if (preview) {
        preview.innerHTML = `<img src="${dataUrl}" style="width:100%;height:100%;object-fit:contain;">`;
      }
      const urlInput = document.getElementById("upiCustomQrUrlInput");
      if (urlInput) urlInput.value = "";
    });
  };

  window.handleUpiQrUrlChange = function (url) {
    window._tempUpiCustomQr = url.trim();
    const preview = document.getElementById("upiQrPreviewBox");
    if (preview) {
      if (url.trim()) {
        preview.innerHTML = `<img src="${escapeHtml(url.trim())}" style="width:100%;height:100%;object-fit:contain;" onerror="this.parentElement.innerHTML='<span style=\\'font-size:10px;color:red;\\'>Invalid URL</span>'">`;
      } else {
        preview.innerHTML = `<span style="font-size:10px;color:#94a3b8;text-align:center;">No QR Image</span>`;
      }
    }
  };

  window.clearUpiCustomQr = function () {
    window._tempUpiCustomQr = "";
    const preview = document.getElementById("upiQrPreviewBox");
    if (preview) {
      preview.innerHTML = `<span style="font-size:10px;color:#94a3b8;text-align:center;">No QR Image</span>`;
    }
    const urlInput = document.getElementById("upiCustomQrUrlInput");
    if (urlInput) urlInput.value = "";
  };

  window.saveAdminUpiConfig = async function (e) {
    e.preventDefault();
    ensureSmartData();
    const d = window.db;
    d.settings = d.settings || {};

    const upiId = document.getElementById("upiConfigVpa")?.value.trim();
    const payeeName = document.getElementById("upiConfigPayee")?.value.trim();
    const phone = document.getElementById("upiConfigPhone")?.value.trim();
    const qrMode = document.getElementById("upiConfigQrMode")?.value || "dynamic";
    const customQrUrl = window._tempUpiCustomQr || document.getElementById("upiCustomQrUrlInput")?.value.trim() || "";

    if (!upiId || !payeeName || !phone) {
      return window.toast("Please fill in UPI ID, payee name, and phone number.", "error");
    }

    d.settings.upi = {
      upiId,
      payeeName,
      phone,
      qrMode,
      customQrUrl
    };

    await window.saveDB();
    window.playUiSound("success");
    window.toast("UPI Gateway settings saved dynamically!", "success");
    window.openUpiPaymentModal();
  };

  window.confirmUpiPayment = async function (amount, type, identifier, txnId) {
    window.playUiSound("success");
    ensureSmartData();
    const d = window.db;
    const isTeacher = type === "teacher";
    const profile = isTeacher ? window.teacher(identifier) : (d.students || []).find(s => String(s.id) === String(identifier) || String(s.studentId) === String(identifier));
    const borrowerName = profile?.name || "Library Borrower";
    const borrowerCode = profile?.studentId || profile?.teacherId || identifier;

    // 1. Clear matching active loan fines
    (d.loans || []).forEach(l => {
      const match = isTeacher ? String(l.teacherId) === String(borrowerCode) || String(l.teacherId) === String(profile?.id)
                              : String(l.studentId) === String(profile?.id) || String(l.studentId) === String(borrowerCode);
      if (match && Number(l.fine) > 0) {
        l.paidFine = (Number(l.paidFine) || 0) + Number(l.fine);
        l.fine = 0;
      }
    });

    // 2. Clear manual account fines
    (d.fines || []).forEach(f => {
      const match = isTeacher ? String(f.teacherId) === String(borrowerCode) || String(f.recipientId) === String(profile?.id)
                              : String(f.studentId) === String(profile?.id) || String(f.recipientId) === String(profile?.id);
      if (match) {
        f.paidAmount = f.amount;
      }
    });

    // 3. Create Receipt
    const receiptNo = `REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const receiptObj = {
      receiptNo,
      date: `${window.today()} ${window.nowTime()}`,
      borrowerName,
      borrowerId: borrowerCode,
      amount: Number(amount),
      method: "UPI / Dynamic QR",
      txnId: txnId || `UPI${Date.now()}`
    };
    d.receipts.unshift(receiptObj);

    // Push automated notification to borrower
    pushSmartNotification(type, profile?.id || borrowerCode, 'Fine Cleared', `Fine of ₹${amount} was paid via UPI and cleared successfully. (Receipt #${receiptNo})`);

    // Push automated notification to Admin
    pushSmartNotification('admin', 'admin', 'Fine Paid (UPI)', `${borrowerName} (${type === 'teacher' ? 'Faculty' : 'Student'} #${borrowerCode}) paid fine of ₹${amount} via UPI. (Receipt #${receiptNo})`);

    if (typeof window.addAudit === 'function') {
      window.addAudit(`UPI fine payment of ₹${amount} cleared for ${borrowerName} (${receiptNo})`);
    }

    if (typeof window.saveDB === 'function') {
      await window.saveDB();
    }

    window.toast(`Payment of ₹${amount} successful! Receipt generated.`, "success");
    window.showPaymentReceipt(receiptObj);
  };

  window.showPaymentReceipt = function (receipt) {
    const modalHtml = `
      <div style="text-align:center;">
        <div class="official-receipt">
          <div class="receipt-stamp">PAID</div>
          <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:var(--blue);text-transform:uppercase;">Central University Library</div>
          <h3 style="margin:6px 0 2px;">Official Fine Payment Receipt</h3>
          <div style="font-size:11px;color:var(--muted);margin-bottom:16px;">Automated Clearance Acknowledgment</div>
          
          <div style="border-top:1px dashed var(--line);border-bottom:1px dashed var(--line);padding:14px 0;margin-bottom:16px;text-align:left;">
            <div class="stat-line"><span>Receipt Number</span><b>${escapeHtml(receipt.receiptNo)}</b></div>
            <div class="stat-line"><span>Date & Time</span><b>${escapeHtml(receipt.date)}</b></div>
            <div class="stat-line"><span>Borrower Name</span><b>${escapeHtml(receipt.borrowerName)}</b></div>
            <div class="stat-line"><span>Borrower ID</span><b>${escapeHtml(receipt.borrowerId)}</b></div>
            <div class="stat-line"><span>Payment Channel</span><b>${escapeHtml(receipt.method)}</b></div>
            <div class="stat-line"><span>UPI Ref / Txn ID</span><b style="font-family:monospace;font-size:11px;">${escapeHtml(receipt.txnId)}</b></div>
            <div class="stat-line" style="font-size:16px;color:#16a34a;border:0;padding-top:10px;">
              <b>Total Amount Paid</b><b>₹${Number(receipt.amount).toFixed(2)}</b>
            </div>
          </div>

          <p style="font-size:11px;color:var(--muted);margin:0;">This is a computer generated receipt and requires no physical signature.</p>
        </div>

        <div class="form-actions" style="justify-content:center;gap:10px;margin-top:18px;">
          <button class="ghost" type="button" onclick="closeModal(); if(typeof window.route==='function') window.route(window.currentUser?.role==='student'?'dashboard':'due');">Done</button>
          <button class="primary" type="button" onclick="printPaymentReceipt('${escapeHtml(receipt.receiptNo)}')">🖨️ Print Receipt</button>
        </div>
      </div>
    `;

    window.modal(modalHtml);
  };

  window.printPaymentReceipt = function (receiptNo) {
    const r = (window.db.receipts || []).find(x => x.receiptNo === receiptNo);
    if (!r) return;
    const w = window.open("", "_blank", "width=700,height=600");
    if (!w) return;
    w.document.write(`
      <html>
        <head>
          <title>Receipt - ${r.receiptNo}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #111; }
            .box { border: 2px dashed #999; padding: 25px; max-width: 480px; margin: auto; position: relative; }
            .stamp { position: absolute; right: 20px; top: 20px; border: 3px solid #16a34a; color: #16a34a; font-weight: bold; font-size: 18px; padding: 5px 12px; transform: rotate(-10deg); }
            h2 { margin-top: 0; }
            .line { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; font-size: 13px; }
            .total { font-size: 18px; font-weight: bold; color: #16a34a; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <div class="box">
            <div class="stamp">PAID</div>
            <h2>Smart University Library</h2>
            <p style="font-size:12px;color:#666;">Fine Clearance Receipt</p>
            <div class="line"><span>Receipt No:</span><b>${r.receiptNo}</b></div>
            <div class="line"><span>Date:</span><b>${r.date}</b></div>
            <div class="line"><span>Borrower:</span><b>${r.borrowerName} (${r.borrowerId})</b></div>
            <div class="line"><span>Method:</span><b>${r.method}</b></div>
            <div class="line"><span>Txn ID:</span><b>${r.txnId}</b></div>
            <div class="line total"><span>Amount:</span><b>₹${r.amount}.00</b></div>
            <p style="font-size:11px;color:#888;margin-top:20px;text-align:center;">Computer Generated Receipt</p>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  /* --------------------------------------------------------------------------
     7. FEATURE 3: SELF-SERVICE BOOK LOAN RENEWAL (+7 DAYS EXTENSION)
     -------------------------------------------------------------------------- */
  window.renewBookLoan = async function (loanId) {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const loan = (d.loans || []).find(l => Number(l.id) === Number(loanId));
    if (!loan) return window.toast("Loan record not found", "error");
    if (loan.status === "Returned") return window.toast("Book has already been returned", "error");

    const renewCount = Number(loan.renewCount) || 0;
    if (renewCount >= 2) {
      window.playUiSound("error");
      return window.toast("Maximum renewal limit (2 times) reached. Please return book to desk.", "error");
    }

    // Add 7 days to due date
    const curDue = new Date(loan.dueDate + "T00:00:00");
    curDue.setDate(curDue.getDate() + 7);
    const newDueDate = curDue.toISOString().split("T")[0];

    loan.dueDate = newDueDate;
    loan.renewCount = renewCount + 1;
    if (typeof window.dueStatus === 'function') {
      loan.status = window.dueStatus(loan);
    }

    const b = window.book ? window.book(loan.bookId) : null;
    const bookTitle = b?.title || `Book #${loan.bookId}`;

    const recipientType = loan.teacherId ? 'teacher' : 'student';
    const recipientId = loan.teacherId || loan.studentId;
    pushSmartNotification(recipientType, recipientId, 'Loan Renewed', `Your loan for "${bookTitle}" was extended by 7 days. New due date is ${window.fmtDate(newDueDate)}.`);

    const borrowerName = (window.borrower ? window.borrower(loan)?.name : null) || window.currentUser?.name || 'Borrower';
    pushSmartNotification('admin', 'admin', 'Loan Renewed', `${borrowerName} (${recipientType === 'teacher' ? 'Faculty' : 'Student'}) renewed loan for "${bookTitle}" (+7 days). Due: ${window.fmtDate(newDueDate)}`);

    if (typeof window.addAudit === 'function') {
      window.addAudit(`Loan renewed for '${bookTitle}' (+7 days, new due: ${newDueDate})`);
    }

    if (typeof window.saveDB === 'function') {
      await window.saveDB();
    }

    window.playUiSound("success");
    window.toast(`Book renewed successfully! New Due Date: ${window.fmtDate(newDueDate)}`, "success");

    // Re-render current view
    if (typeof window.route === 'function') {
      const activeNav = document.querySelector(".nav-item.active")?.dataset.page || "my-books";
      window.route(activeNav);
    }
  };

  /* --------------------------------------------------------------------------
     8. FEATURE 4: ACADEMIC SYLLABUS & SEMESTER-WISE BOOK HUB (DYNAMICALLY EDITABLE)
     -------------------------------------------------------------------------- */
  window.getSyllabusCurriculum = function () {
    ensureSmartData();
    const d = window.db;
    if (!d) return SYLLABUS_CURRICULUM;
    if (!d.syllabusCurriculum || typeof d.syllabusCurriculum !== 'object') {
      d.syllabusCurriculum = JSON.parse(JSON.stringify(SYLLABUS_CURRICULUM));
    }
    const depts = ["CSE", "AI & DS", "AI & ML", "ECE", "EEE", "Mechanical", "Civil", "Cyber Security"];
    depts.forEach(dp => {
      if (!d.syllabusCurriculum[dp]) {
        d.syllabusCurriculum[dp] = {};
      }
      for (let sem = 1; sem <= 8; sem++) {
        if (!Array.isArray(d.syllabusCurriculum[dp][String(sem)])) {
          d.syllabusCurriculum[dp][String(sem)] = (SYLLABUS_CURRICULUM[dp] && SYLLABUS_CURRICULUM[dp][String(sem)]) || [];
        }
      }
    });
    return d.syllabusCurriculum;
  };

  window.renderSyllabusHubPage = function () {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const userRole = window.currentUser?.role;
    const student = (userRole === "student" && typeof window.getCurrentStudent === "function") ? window.getCurrentStudent() : null;
    const teacher = (userRole === "teacher" && typeof window.teacher === "function") ? window.teacher(window.currentUser.teacherId || window.currentUser.id) : null;
    const defaultDept = student?.department || teacher?.department || "CSE";
    const defaultSem = student?.semester || "1";

    const departments = window.DEPARTMENTS || [
      'CSE', 'AI & DS', 'AI & ML', 'ECE', 'EEE', 'Mechanical', 'Civil', 'Cyber Security'
    ];
    const semesters = window.SEMESTERS || ['1','2','3','4','5','6','7','8'];

    const contentEl = document.getElementById("content");
    if (!contentEl) return;

    contentEl.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">ACADEMIC EXCELLENCE</span>
          <h1>Curriculum & Syllabus Book Hub</h1>
          <p>Browse and customize semester-prescribed textbooks, standard reference materials, and live shelf locations.</p>
        </div>
        <div class="actions">
          <button class="primary" onclick="openEditSyllabusModal(document.getElementById('syllabusDeptSelect')?.value, document.getElementById('syllabusSemSelect')?.value)">➕ Add Subject / Book</button>
          <button class="ghost" onclick="route('catalog')">Open Full Catalog</button>
        </div>
      </div>

      <div class="panel">
        <div class="filters" style="align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
            <div>
              <label style="font-size:11px;font-weight:700;display:block;margin-bottom:4px;">SELECT DEPARTMENT</label>
              <select id="syllabusDeptSelect" onchange="updateSyllabusCards()" style="min-width:240px;">
                ${departments.map(dept => `<option value="${escapeHtml(dept)}" ${dept === defaultDept ? 'selected' : ''}>${escapeHtml(dept)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="font-size:11px;font-weight:700;display:block;margin-bottom:4px;">SELECT SEMESTER</label>
              <select id="syllabusSemSelect" onchange="updateSyllabusCards()" style="min-width:140px;">
                ${semesters.map(sem => `<option value="${escapeHtml(sem)}" ${String(sem) === String(defaultSem) ? 'selected' : ''}>Semester ${escapeHtml(sem)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <button class="btn-sm ghost" onclick="openEditSyllabusModal(document.getElementById('syllabusDeptSelect')?.value, document.getElementById('syllabusSemSelect')?.value)">
              ➕ Add Subject to this Semester
            </button>
          </div>
        </div>

        <div id="syllabusGridContainer" class="syllabus-grid"></div>
      </div>
    `;

    window.updateSyllabusCards();
  };

  window.updateSyllabusCards = function () {
    const dept = document.getElementById("syllabusDeptSelect")?.value || "CSE";
    const sem = document.getElementById("syllabusSemSelect")?.value || "1";
    const container = document.getElementById("syllabusGridContainer");
    if (!container) return;

    const curr = window.getSyllabusCurriculum();
    const subjects = (curr[dept] && curr[dept][sem]) || [];
    if (!subjects.length) {
      container.innerHTML = `
        <div class="empty" style="grid-column:1/-1;padding:32px 16px;">
          <div style="font-size:24px;margin-bottom:8px;">📖</div>
          <b>No curriculum mapped for ${escapeHtml(dept)} - Semester ${escapeHtml(sem)} yet.</b>
          <div class="muted" style="margin:8px 0 16px;">You can customize this semester by adding prescribed textbooks and subjects dynamically.</div>
          <button class="primary" onclick="openEditSyllabusModal('${escapeHtml(dept)}', '${escapeHtml(sem)}')">➕ Add First Subject</button>
        </div>`;
      return;
    }

    container.innerHTML = subjects.map(sub => {
      let matchedBook = null;
      if (sub.bookId) {
        matchedBook = (window.db.books || []).find(b => Number(b.id) === Number(sub.bookId));
      }
      if (!matchedBook) {
        matchedBook = (window.db.books || []).find(b => b.title.toLowerCase().includes(sub.textbook.toLowerCase().split(' ')[0]));
      }

      const stockBadge = matchedBook
        ? (Number(matchedBook.stock) > 0 ? `<span class="badge green">Stock: ${matchedBook.stock}/${matchedBook.total} Available</span>` : `<span class="badge red">Currently Issued</span>`)
        : `<span class="badge orange">Digital Copy Available</span>`;

      const shelfLocation = matchedBook ? (matchedBook.rack || 'Rack A-01') : 'Digital Library Vault';

      return `
        <div class="syllabus-card">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <span class="sub-code">${escapeHtml(sub.code)}</span>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                ${stockBadge}
                <button class="btn-sm ghost" style="padding:2px 7px;font-size:11px;" title="Edit Subject & Books" onclick="openEditSyllabusModal('${escapeHtml(dept)}', '${escapeHtml(sem)}', '${escapeHtml(sub.code)}')">✏️ Edit</button>
                <button class="btn-sm danger" style="padding:2px 7px;font-size:11px;" title="Delete Subject" onclick="deleteSyllabusSubject('${escapeHtml(dept)}', '${escapeHtml(sem)}', '${escapeHtml(sub.code)}')">🗑️</button>
              </div>
            </div>
            <h4>${escapeHtml(sub.name)}</h4>
            
            <div class="book-pair">
              <span>📖 PRESCRIBED TEXTBOOK:</span>
              <b>${escapeHtml(sub.textbook)}</b> ${sub.author ? `— <i class="muted">${escapeHtml(sub.author)}</i>` : ''}
            </div>

            <div class="book-pair">
              <span>📚 RECOMMENDED REFERENCE:</span>
              <div>${escapeHtml(sub.ref || 'Standard university reference')}</div>
            </div>

            <div class="topic-tags">
              ${(sub.topics || []).map(t => `<span class="topic-tag">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;">
            <div style="font-size:11px;color:var(--muted);">
              📍 Shelf: <b>${escapeHtml(shelfLocation)}</b>
            </div>
            ${matchedBook
              ? `<button class="btn-sm primary" onclick="if(window.requestCatalogBook){ window.requestCatalogBook(${matchedBook.id}); } else { toast('Book location: ${shelfLocation}', 'success'); }">Reserve / Request</button>`
              : `<button class="btn-sm ghost" onclick="openSuggestBookModal('${escapeHtml(sub.textbook)}')">+ Suggest to Library</button>`}
          </div>
        </div>
      `;
    }).join("");
  };

  window.openEditSyllabusModal = function (dept, sem, subjectCode) {
    window.playUiSound("click");
    ensureSmartData();
    const curr = window.getSyllabusCurriculum();
    dept = dept || "CSE";
    sem = String(sem || "1");

    const existingSubject = subjectCode ? (curr[dept] && curr[dept][sem] ? curr[dept][sem].find(s => s.code === subjectCode) : null) : null;
    const isEditing = !!existingSubject;

    const departments = ["CSE", "AI & DS", "AI & ML", "ECE", "EEE", "Mechanical", "Civil", "Cyber Security"];
    const semesters = ["1", "2", "3", "4", "5", "6", "7", "8"];
    const books = window.db.books || [];

    const modalHtml = `
      <div style="max-width:480px;margin:0 auto;text-align:left;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="badge blue">${isEditing ? 'EDIT SYLLABUS' : 'ADD TO CURRICULUM'}</span>
          <span style="font-size:11px;color:var(--muted);">${escapeHtml(dept)} • Semester ${escapeHtml(sem)}</span>
        </div>
        <h2 style="margin:0 0 6px;">${isEditing ? 'Edit Subject & Textbooks' : 'Add Subject to Curriculum'}</h2>
        <p class="muted" style="margin-bottom:16px;">Configure prescribed textbooks, reference materials, and key syllabus topics for students and faculty.</p>

        <form id="syllabusEditForm" onsubmit="saveSyllabusSubject(event, '${escapeHtml(dept)}', '${escapeHtml(sem)}', ${isEditing ? `'${escapeHtml(subjectCode)}'` : 'null'})">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Department</label>
              <select id="syllabusFormDept" required>
                ${departments.map(d => `<option value="${escapeHtml(d)}" ${d === dept ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Semester</label>
              <select id="syllabusFormSem" required>
                ${semesters.map(s => `<option value="${escapeHtml(s)}" ${s === sem ? 'selected' : ''}>Semester ${escapeHtml(s)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:120px 1fr;gap:10px;margin-bottom:10px;">
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Course Code</label>
              <input id="syllabusFormCode" value="${escapeHtml(existingSubject?.code || '')}" placeholder="e.g. CS501" required>
            </div>
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Subject Name</label>
              <input id="syllabusFormName" value="${escapeHtml(existingSubject?.name || '')}" placeholder="e.g. Database Management Systems" required>
            </div>
          </div>

          <div class="form-field" style="margin-bottom:10px;">
            <label style="font-weight:700;font-size:12px;">Prescribed Textbook</label>
            <input id="syllabusFormTextbook" value="${escapeHtml(existingSubject?.textbook || '')}" placeholder="e.g. Database System Concepts" required>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Textbook Author</label>
              <input id="syllabusFormAuthor" value="${escapeHtml(existingSubject?.author || '')}" placeholder="e.g. Silberschatz, Korth">
            </div>
            <div class="form-field">
              <label style="font-weight:700;font-size:12px;">Link to Library Book</label>
              <select id="syllabusFormBookId">
                <option value="">-- Auto-Match or Digital --</option>
                ${books.map(b => `<option value="${b.id}" ${existingSubject?.bookId === b.id ? 'selected' : ''}>${escapeHtml(b.title)} (${escapeHtml(b.bookId)})</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="form-field" style="margin-bottom:10px;">
            <label style="font-weight:700;font-size:12px;">Recommended Reference Material</label>
            <input id="syllabusFormRef" value="${escapeHtml(existingSubject?.ref || '')}" placeholder="e.g. Fundamentals of Database Systems by Elmasri">
          </div>

          <div class="form-field" style="margin-bottom:14px;">
            <label style="font-weight:700;font-size:12px;">Key Syllabus Topics (comma-separated)</label>
            <textarea id="syllabusFormTopics" rows="2" style="width:100%;font-size:12px;" placeholder="e.g. Relational Algebra, SQL Queries, Normalization, ACID Transactions">${escapeHtml((existingSubject?.topics || []).join(', '))}</textarea>
          </div>

          <div class="form-actions" style="justify-content:flex-end;gap:10px;margin-top:16px;">
            <button class="ghost" type="button" onclick="closeModal()">Cancel</button>
            <button class="primary" type="submit">💾 Save Subject</button>
          </div>
        </form>
      </div>
    `;

    window.modal(modalHtml);
  };

  window.saveSyllabusSubject = async function (e, origDept, origSem, origCode) {
    e.preventDefault();
    ensureSmartData();
    const curr = window.getSyllabusCurriculum();

    const targetDept = document.getElementById("syllabusFormDept")?.value || origDept;
    const targetSem = document.getElementById("syllabusFormSem")?.value || origSem;
    const code = document.getElementById("syllabusFormCode")?.value.trim().toUpperCase();
    const name = document.getElementById("syllabusFormName")?.value.trim();
    const textbook = document.getElementById("syllabusFormTextbook")?.value.trim();
    const author = document.getElementById("syllabusFormAuthor")?.value.trim();
    const ref = document.getElementById("syllabusFormRef")?.value.trim();
    const bookIdVal = document.getElementById("syllabusFormBookId")?.value;
    const topicsRaw = document.getElementById("syllabusFormTopics")?.value || "";
    const topics = topicsRaw.split(',').map(t => t.trim()).filter(Boolean);

    if (!code || !name || !textbook) {
      return window.toast("Please fill in course code, subject name, and prescribed textbook.", "error");
    }

    // Remove old code if editing
    if (origCode) {
      if (curr[origDept] && Array.isArray(curr[origDept][origSem])) {
        curr[origDept][origSem] = curr[origDept][origSem].filter(s => s.code !== origCode);
      }
    }

    curr[targetDept] = curr[targetDept] || {};
    curr[targetDept][targetSem] = curr[targetDept][targetSem] || [];

    // Remove duplicate code in target
    curr[targetDept][targetSem] = curr[targetDept][targetSem].filter(s => s.code !== code);

    curr[targetDept][targetSem].push({
      code,
      name,
      textbook,
      author: author || "Prescribed Author",
      ref: ref || "Recommended reference reading",
      topics: topics.length ? topics : ["Unit 1: Fundamentals", "Unit 2: Core Concepts", "Unit 3: Applied Principles"],
      bookId: bookIdVal ? Number(bookIdVal) : null
    });

    await window.saveDB();
    window.playUiSound("success");
    window.closeModal();
    window.toast(`Subject ${code} (${name}) saved to curriculum!`, "success");

    const deptSel = document.getElementById("syllabusDeptSelect");
    const semSel = document.getElementById("syllabusSemSelect");
    if (deptSel) deptSel.value = targetDept;
    if (semSel) semSel.value = targetSem;

    window.updateSyllabusCards();
  };

  window.deleteSyllabusSubject = async function (dept, sem, code) {
    if (!confirm(`Are you sure you want to remove ${code} from ${dept} Semester ${sem} curriculum?`)) return;
    ensureSmartData();
    const curr = window.getSyllabusCurriculum();
    if (curr[dept] && Array.isArray(curr[dept][sem])) {
      curr[dept][sem] = curr[dept][sem].filter(s => s.code !== code);
      await window.saveDB();
      window.playUiSound("click");
      window.toast(`Subject ${code} removed from curriculum.`, "success");
      window.updateSyllabusCards();
    }
  };

  /* --------------------------------------------------------------------------
     9. FEATURE 5: INSTANT "NO-DUES" CLEARANCE CERTIFICATE GENERATOR
     -------------------------------------------------------------------------- */
  window.openNoDuesModal = function (studentIdentifier) {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    let s = null;
    if (studentIdentifier) {
      s = (d.students || []).find(x => String(x.id) === String(studentIdentifier) || String(x.studentId) === String(studentIdentifier));
    }
    if (!s && typeof window.getCurrentStudent === 'function') {
      s = window.getCurrentStudent();
    }
    if (!s && (d.students || []).length > 0) {
      s = d.students[0];
    }
    if (!s) return window.toast ? window.toast("Student profile not found", "error") : alert("Student not found");

    // Check conditions
    const activeLoans = (d.loans || []).filter(l =>
      (String(l.studentId) === String(s.id) || String(l.studentId) === String(s.studentId)) && l.status !== "Returned"
    );
    const fineBalance = typeof window.studentFineBalance === 'function' ? window.studentFineBalance(s.id) : 0;
    const isCleared = activeLoans.length === 0 && fineBalance === 0;

    if (!isCleared) {
      window.playUiSound("error");
      const blockers = [];
      if (activeLoans.length > 0) {
        blockers.push(`❌ <b>${activeLoans.length} Book(s) Pending Return:</b> ${activeLoans.map(l => {
          const b = window.book ? window.book(l.bookId) : null;
          return escapeHtml(b?.title || `Book #${l.bookId}`);
        }).join(', ')}`);
      }
      if (fineBalance > 0) {
        blockers.push(`❌ <b>Outstanding Fine Balance:</b> ₹${fineBalance.toFixed(2)}`);
      }

      const modalHtml = `
        <div style="text-align:center;">
          <div style="font-size:36px;margin-bottom:8px;">⚠️</div>
          <h2>No-Dues Clearance Pending</h2>
          <p class="muted">You cannot generate a clearance certificate because you have unresolved library obligations.</p>
          
          <div class="no-dues-clause" style="background:#fef2f2;border-color:#fca5a5;color:#991b1b;">
            <div style="font-weight:700;margin-bottom:8px;">Pending Obligations Checklist:</div>
            ${blockers.map(b => `<div style="margin-bottom:6px;">${b}</div>`).join('')}
          </div>

          <div class="form-actions" style="justify-content:center;gap:10px;margin-top:18px;">
            <button class="ghost" type="button" onclick="closeModal()">Close</button>
            ${fineBalance > 0 ? `<button class="primary" type="button" onclick="closeModal(); openUpiPaymentModal(${fineBalance}, 'student', '${escapeHtml(s.id)}')">📱 Clear Fine via UPI</button>` : ''}
          </div>
        </div>
      `;
      return window.modal(modalHtml);
    }

    // Successfully Cleared!
    window.playUiSound("success");
    const certNumber = `NODUES-${new Date().getFullYear()}-${String(s.id).padStart(4, '0')}`;
    const modalHtml = `
      <div style="text-align:center;">
        <div class="no-dues-sheet" id="printableNoDuesCert">
          <div style="display:flex;justify-content:center;align-items:center;gap:12px;margin-bottom:8px;">
            <div style="width:42px;height:42px;background:#1e3a8a;color:#fff;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:20px;">SL</div>
            <div style="text-align:left;">
              <div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#1e3a8a;">SMART UNIVERSITY DIGITAL LIBRARY</div>
              <div style="font-size:10px;color:#64748b;">Office of the University Librarian & Information Center</div>
            </div>
          </div>

          <h2>Library No-Dues Clearance Certificate</h2>
          <div class="cert-subtitle">Certificate Registration: <b>${certNumber}</b> • Issued: ${window.fmtDate(window.today())}</div>

          <div class="no-dues-clause">
            This is to officially certify that <b>${escapeHtml(s.name)}</b> (Student Roll ID: <b>${escapeHtml(s.studentId)}</b>), enrolled in the Department of <b>${escapeHtml(s.department)}</b>, has returned all borrowed catalog volumes, cleared all outstanding overdue fines, and holds <b>ZERO LIABILITIES / NO DUES</b> towards the Central University Library.
          </div>

          <div class="no-dues-footer">
            <div style="text-align:left;">
              <div id="noDuesVerificationQr"></div>
              <div style="font-size:9px;color:#64748b;margin-top:4px;">Scan to Verify Authenticity</div>
            </div>

            <div class="no-dues-sig">
              <div style="font-family:'Courier New', monospace;font-size:14px;color:#1e3a8a;font-weight:bold;">[DIGITALLY VERIFIED]</div>
              <b>Dr. H. K. Singhania</b>
              <span style="font-size:10px;color:#64748b;">Chief University Librarian</span>
            </div>
          </div>
        </div>

        <div class="form-actions" style="justify-content:center;gap:10px;margin-top:18px;">
          <button class="ghost" type="button" onclick="closeModal()">Close</button>
          <button class="primary" type="button" onclick="printNoDuesCertificate('${escapeHtml(s.studentId)}')">🖨️ Print Certificate (PDF)</button>
        </div>
      </div>
    `;

    window.modal(modalHtml);

    setTimeout(() => {
      const qrEl = document.getElementById("noDuesVerificationQr");
      if (qrEl && window.QRCode) {
        new QRCode(qrEl, {
          text: `https://university.edu/verify?cert=${certNumber}&student=${s.studentId}&status=CLEARED`,
          width: 55,
          height: 55,
          colorDark: "#1e3a8a",
          colorLight: "#ffffff"
        });
      }
    }, 120);
  };

  window.printNoDuesCertificate = function (studentId) {
    const s = (window.db.students || []).find(x => String(x.studentId) === String(studentId));
    if (!s) return;
    const w = window.open("", "_blank", "width=850,height=700");
    if (!w) return;
    w.document.write(`
      <html>
        <head>
          <title>No Dues Certificate - ${s.name}</title>
          <style>
            body { font-family: 'Times New Roman', Times, serif; padding: 40px; background: #fff; color: #111; }
            .sheet { border: 6px double #1e3a8a; padding: 40px; border-radius: 10px; text-align: center; }
            h1 { font-size: 26px; color: #1e3a8a; margin: 10px 0; text-transform: uppercase; }
            .clause { font-size: 16px; line-height: 1.8; margin: 30px 0; text-align: justify; padding: 0 20px; }
            .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 50px; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <div class="sheet">
            <h3 style="margin:0;letter-spacing:1px;color:#1e3a8a;">SMART UNIVERSITY CENTRAL LIBRARY</h3>
            <p style="font-size:12px;color:#555;margin:5px 0 20px;">Office of the Chief Librarian & Digital Information Vault</p>
            <h1>Library No-Dues Clearance Certificate</h1>
            <p style="font-size:13px;color:#666;">Registration No: <b>NODUES-${new Date().getFullYear()}-${s.id}</b> • Date: ${new Date().toLocaleDateString()}</p>
            
            <div class="clause">
              This is to certify that <b>${s.name}</b>, bearing University Identification Number <b>${s.studentId}</b> of the Department of <b>${s.department}</b>, has settled all library fines, returned all books, periodicals, and equipment, and holds <b>NO OUTSTANDING DUES</b> toward the University Library.
            </div>

            <div class="footer">
              <div style="text-align:left;font-size:12px;">
                <div>Clearance Status: <b>VERIFIED & APPROVED</b></div>
                <div>Academic Session: <b>2026-2027</b></div>
              </div>
              <div style="text-align:right;">
                <div style="font-weight:bold;font-size:15px;color:#1e3a8a;">Chief University Librarian</div>
                <div style="font-size:12px;color:#666;">Smart University Library System</div>
              </div>
            </div>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  /* --------------------------------------------------------------------------
     10. FEATURE 6: SMART READING ROOM & SEAT BOOKING SYSTEM
     -------------------------------------------------------------------------- */
  window.getActiveBorrower = function () {
    const u = window.currentUser;
    if (!u) return { role: 'guest', id: 'GUEST', name: 'Library Guest', label: 'Guest' };
    const isTeacher = u.role === 'teacher' || u.role === 'faculty';
    if (isTeacher) {
      const t = typeof window.teacher === 'function' ? window.teacher(u.teacherId || u.id) : null;
      return {
        role: 'teacher',
        label: 'Teacher / Faculty',
        id: u.teacherId || u.id || 'TCH',
        name: t?.name || u.name || 'Faculty Member',
        department: t?.department || u.department || 'Academic Department'
      };
    }
    const isStudent = u.role === 'student';
    if (isStudent) {
      const s = typeof window.getCurrentStudent === 'function' ? window.getCurrentStudent() : null;
      return {
        role: 'student',
        label: 'Student',
        id: s?.studentId || s?.id || u.studentId || u.id || 'STU',
        name: s?.name || u.name || 'Student Member',
        department: s?.department || u.department || 'Academic Department'
      };
    }
    return {
      role: u.role || 'staff',
      label: 'Library Staff / Admin',
      id: u.id || 'STAFF',
      name: u.name || 'Library Staff',
      department: u.department || 'Administration'
    };
  };

  window.renderReadingRoomPage = function () {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const contentEl = document.getElementById("content");
    if (!contentEl) return;

    const desks = d.seatBookings || [];
    const totalDesks = desks.length;
    const occupiedDesks = desks.filter(x => x.status === "occupied").length;
    const vacantDesks = totalDesks - occupiedDesks;
    const occupancyRate = totalDesks ? Math.round((occupiedDesks / totalDesks) * 100) : 0;

    const borrower = window.getActiveBorrower();
    const myDesk = desks.find(x => x.bookedBy === borrower.id || (borrower.id && String(x.bookedBy) === String(borrower.id)));

    contentEl.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">IOT SMART CAMPUS</span>
          <h1>Study Room & Desk Booking</h1>
          <p>Real-time visual seat availability in the Central Library Reading Hall for Faculty & Students.</p>
        </div>
        <div class="actions">
          ${myDesk ? `<button class="ghost" onclick="releaseDesk('${myDesk.deskNo}')">Check-Out (${myDesk.deskNo})</button>` : ''}
          ${window.currentUser?.role === 'admin' ? `<button class="danger" onclick="adminClearAllSeats()">Reset All Desks</button>` : ''}
        </div>
      </div>

      <div class="kpis">
        <div class="kpi">
          <div class="label">TOTAL WORKSTATIONS</div>
          <div class="value">${totalDesks}</div>
          <div class="trend">Reading Hall 1</div>
        </div>
        <div class="kpi">
          <div class="label">VACANT DESKS</div>
          <div class="value" style="color:#16a34a;">${vacantDesks}</div>
          <div class="trend">Ready to occupy</div>
        </div>
        <div class="kpi">
          <div class="label">CURRENT OCCUPANCY</div>
          <div class="value" style="color:#dc2626;">${occupancyRate}%</div>
          <div class="trend">${occupiedDesks} active readers studying</div>
        </div>
        <div class="kpi">
          <div class="label">MY WORKSTATION</div>
          <div class="value" style="color:#eab308;">${myDesk ? myDesk.deskNo : 'None'}</div>
          <div class="trend">${myDesk ? `Active until ${myDesk.duration}` : 'No active booking'}</div>
        </div>
      </div>

      <div class="panel">
        <div class="reading-room-header">
          <div class="seat-legend-bar">
            <span><span class="legend-dot vacant"></span> Vacant (Click to book)</span>
            <span><span class="legend-dot occupied"></span> Occupied</span>
            <span><span class="legend-dot mine"></span> Your Reserved Desk</span>
          </div>
          <div>
            <select id="zoneFilterSelect" onchange="filterSeatGrid(this.value)" style="min-width:180px;">
              <option value="ALL">All Reading Zones</option>
              <option value="Silent Study Zone">Silent Study Zone (S)</option>
              <option value="Discussion Pods">Discussion Pods (D)</option>
              <option value="Digital / Computer Lab">Computer Lab (C)</option>
            </select>
          </div>
        </div>

        <div id="seatMapGrid" class="seat-grid-container"></div>
      </div>
    `;

    window.filterSeatGrid("ALL");
  };

  window.filterSeatGrid = function (zone) {
    const d = window.db;
    const grid = document.getElementById("seatMapGrid");
    if (!grid) return;

    const borrower = window.getActiveBorrower();
    const desks = (d.seatBookings || []).filter(x => zone === "ALL" || x.zone === zone);

    grid.innerHTML = desks.map(desk => {
      const isMine = borrower.id && desk.bookedBy === borrower.id;
      const statusClass = isMine ? 'mine' : (desk.status === 'occupied' ? 'occupied' : 'vacant');
      const label = isMine ? 'YOUR DESK' : (desk.status === 'occupied' ? 'OCCUPIED' : 'AVAILABLE');

      const isTeacherOccupant = desk.borrowerRole === 'teacher';
      const occupantDisplayName = desk.borrowerName || desk.studentName || 'Occupied';

      return `
        <div class="desk-card ${statusClass}" onclick="handleDeskClick('${desk.deskNo}')">
          <span class="desk-icon">${desk.icon || '🪑'}</span>
          <span class="desk-num">${escapeHtml(desk.deskNo)}</span>
          <span class="desk-type">${escapeHtml(desk.zone.split(' ')[0])}</span>
          <span class="desk-badge">${label}</span>
          ${desk.status === 'occupied' ? `
            <div style="font-size:9px;color:${isTeacherOccupant ? '#60a5fa;font-weight:700' : 'var(--muted)'};margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${isTeacherOccupant ? `👨‍🏫 ${escapeHtml(occupantDisplayName)} (Faculty)` : `👤 ${escapeHtml(occupantDisplayName.split(' ')[0])}`}
            </div>` : ''}
        </div>
      `;
    }).join("");
  };

  window.handleDeskClick = function (deskNo) {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const desk = (d.seatBookings || []).find(x => x.deskNo === deskNo);
    if (!desk) return;

    const borrower = window.getActiveBorrower();
    const isMine = borrower.id && desk.bookedBy === borrower.id;

    if (isMine) {
      return window.releaseDesk(deskNo);
    }

    if (desk.status === "occupied") {
      const occupantType = desk.borrowerRole === 'teacher' ? 'Faculty Member' : 'Student';
      const occupantName = desk.borrowerName || desk.studentName || 'Member';
      if (window.currentUser?.role === 'admin') {
        if (confirm(`Desk ${deskNo} is occupied by ${occupantType} ${occupantName}. Release this desk?`)) {
          desk.status = "vacant";
          desk.bookedBy = null;
          desk.borrowerName = null;
          desk.borrowerRole = null;
          desk.studentName = null;
          desk.startTime = null;
          desk.duration = null;
          window.saveDB();
          window.playUiSound("click");
          window.toast(`Desk ${deskNo} released.`, "success");
          window.renderReadingRoomPage();
        }
      } else {
        window.playUiSound("error");
        window.toast(`Desk ${deskNo} is currently occupied by ${occupantType} (${escapeHtml(occupantName)}).`, "error");
      }
      return;
    }

    // Vacant desk booking dialog
    const modalHtml = `
      <div style="text-align:center;">
        <span class="badge green">READY TO OCCUPY</span>
        <h2>Reserve Workstation ${escapeHtml(desk.deskNo)}</h2>
        <p class="muted">Zone: <b>${escapeHtml(desk.zone)}</b> • Equipped with power outlet and reading lamp.</p>

        <form id="deskBookingForm" style="margin-top:16px;text-align:left;">
          <div class="form-field">
            <label>${escapeHtml(borrower.label)} Name</label>
            <input value="${escapeHtml(borrower.name)} (${escapeHtml(borrower.id)})" disabled>
          </div>
          <div class="form-field" style="margin-top:10px;">
            <label>Select Duration</label>
            <select id="deskDurationSelect" required>
              <option value="1 Hour">1 Hour (Quick Study / Review)</option>
              <option value="2 Hours" selected>2 Hours (Standard Slot)</option>
              <option value="4 Hours">4 Hours (Deep Work / Research / Exam Prep)</option>
            </select>
          </div>

          <div class="form-actions" style="margin-top:20px;justify-content:flex-end;">
            <button class="ghost" type="button" onclick="closeModal()">Cancel</button>
            <button class="primary" type="submit">Confirm Workstation Booking</button>
          </div>
        </form>
      </div>
    `;

    window.modal(modalHtml);

    document.getElementById("deskBookingForm").onsubmit = async (e) => {
      e.preventDefault();
      const dur = document.getElementById("deskDurationSelect").value;
      desk.status = "occupied";
      desk.bookedBy = borrower.id;
      desk.borrowerName = borrower.name;
      desk.borrowerRole = borrower.role;
      desk.studentName = borrower.name; // preserve backwards compatibility
      desk.startTime = window.nowTime();
      desk.duration = dur;

      if (borrower.role === "teacher") {
        pushSmartNotification("teacher", borrower.id, "Workstation Reserved", `Workstation ${deskNo} (${desk.zone}) reserved for ${dur}. Start time: ${desk.startTime}.`);
      } else if (borrower.role === "student") {
        pushSmartNotification("student", borrower.id, "Workstation Reserved", `Workstation ${deskNo} (${desk.zone}) reserved for ${dur}. Start time: ${desk.startTime}.`);
      }
      pushSmartNotification("admin", "admin", "Workstation Reserved", `Workstation ${deskNo} (${desk.zone}) reserved by ${borrower.label} ${borrower.name} (${borrower.id}) for ${dur}.`);

      if (typeof window.addAudit === 'function') {
        window.addAudit(`Desk ${deskNo} booked by ${borrower.label} ${borrower.name} for ${dur}`);
      }

      await window.saveDB();
      window.playUiSound("success");
      window.closeModal();
      window.toast(`Desk ${deskNo} booked successfully! Enjoy your study & research session.`, "success");
      window.renderReadingRoomPage();
    };
  };

  window.releaseDesk = async function (deskNo) {
    if (!confirm(`Are you sure you want to release / check-out of Desk ${deskNo}?`)) return;
    ensureSmartData();
    const desk = (window.db.seatBookings || []).find(x => x.deskNo === deskNo);
    if (!desk) return;

    const occupantId = desk.bookedBy;
    const occupantRole = desk.borrowerRole || 'student';
    desk.status = "vacant";
    desk.bookedBy = null;
    desk.borrowerName = null;
    desk.borrowerRole = null;
    desk.studentName = null;
    desk.startTime = null;
    desk.duration = null;

    if (occupantId) {
      if (occupantRole === 'teacher') {
        pushSmartNotification("teacher", occupantId, "Seat Checked Out", `You have successfully checked out of Workstation ${deskNo}. Thank you!`);
      } else {
        pushSmartNotification("student", occupantId, "Seat Checked Out", `You have successfully checked out of Workstation ${deskNo}. Thank you!`);
      }
      pushSmartNotification("admin", "admin", "Seat Vacated", `Workstation ${deskNo} has been vacated by ${occupantId}. Desk is now free.`);
    }

    if (typeof window.addAudit === 'function') {
      window.addAudit(`Desk ${deskNo} checked out and released.`);
    }

    await window.saveDB();
    window.playUiSound("click");
    window.toast(`Desk ${deskNo} is now vacant. Thank you!`, "success");
    window.renderReadingRoomPage();
  };

  window.adminClearAllSeats = async function () {
    if (!confirm("Reset and vacate ALL desks in the Reading Hall?")) return;
    ensureSmartData();
    (window.db.seatBookings || []).forEach(d => {
      d.status = "vacant";
      d.bookedBy = null;
      d.borrowerName = null;
      d.borrowerRole = null;
      d.studentName = null;
      d.startTime = null;
      d.duration = null;
    });
    await window.saveDB();
    window.playUiSound("click");
    window.toast("All reading room workstations have been reset to vacant.", "success");
    window.renderReadingRoomPage();
  };

  /* --------------------------------------------------------------------------
     11. FEATURE 7: STUDENT BOOK REVIEWS & 5-STAR RATINGS
     -------------------------------------------------------------------------- */
  window.openBookReviewsModal = function (bookId) {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const b = window.book ? window.book(bookId) : (d.books || []).find(x => Number(x.id) === Number(bookId));
    if (!b) return window.toast("Book not found", "error");

    const reviews = (d.bookReviews || []).filter(r => Number(r.bookId) === Number(bookId));
    const avgRating = reviews.length
      ? (reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
      : '5.0';

    const modalHtml = `
      <div>
        <div style="display:flex;gap:14px;align-items:center;border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:14px;">
          <div style="width:48px;height:48px;background:var(--blue-light);color:var(--blue);border-radius:12px;display:grid;place-items:center;font-size:22px;">📖</div>
          <div>
            <h2 style="margin:0 0 4px;">${escapeHtml(b.title)}</h2>
            <div class="muted">${escapeHtml(b.author)} • <span class="badge blue">${escapeHtml(b.category)}</span></div>
          </div>
          <div style="margin-left:auto;text-align:right;">
            <div style="font-size:24px;font-weight:800;color:#eab308;">★ ${avgRating}</div>
            <div style="font-size:11px;color:var(--muted);">${reviews.length} student reviews</div>
          </div>
        </div>

        <div class="reviews-modal-box">
          ${reviews.length ? reviews.map(r => `
            <div class="review-card-item">
              <div class="review-header">
                <span class="review-user">${escapeHtml(r.studentName || 'Student')}</span>
                <span class="star-display">${'★'.repeat(r.rating || 5)}${'☆'.repeat(5 - (r.rating || 5))}</span>
              </div>
              <p style="margin:4px 0 6px;font-size:13px;line-height:1.4;">${escapeHtml(r.comment)}</p>
              <div class="review-date">${r.date || 'Recent review'}</div>
            </div>
          `).join('') : '<div class="empty">No student reviews yet. Be the first to review this book!</div>'}
        </div>

        <form id="addReviewForm" style="border-top:1px solid var(--line);padding-top:14px;">
          <h4 style="margin:0 0 8px;">Leave your Review & Rating</h4>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
            <span style="font-size:12px;font-weight:700;">Your Rating:</span>
            <div class="interactive-stars" id="interactiveStarPicker">
              <span data-val="1">★</span><span data-val="2">★</span><span data-val="3">★</span><span data-val="4">★</span><span data-val="5" class="active">★</span>
            </div>
            <input type="hidden" id="selectedStarValue" value="5">
          </div>
          <textarea id="reviewCommentInput" rows="2" placeholder="Write advice for your fellow students (e.g., helpful for exam, great explanations...)" required></textarea>
          
          <div class="form-actions" style="margin-top:12px;">
            <button class="ghost" type="button" onclick="closeModal()">Close</button>
            <button class="primary" type="submit">Submit Review</button>
          </div>
        </form>
      </div>
    `;

    window.modal(modalHtml);

    // Star picker logic
    const stars = document.querySelectorAll("#interactiveStarPicker span");
    stars.forEach(s => {
      s.onclick = () => {
        window.playUiSound("click");
        const val = Number(s.dataset.val);
        document.getElementById("selectedStarValue").value = val;
        stars.forEach(star => {
          star.classList.toggle("active", Number(star.dataset.val) <= val);
        });
      };
    });

    document.getElementById("addReviewForm").onsubmit = async (e) => {
      e.preventDefault();
      const rating = Number(document.getElementById("selectedStarValue").value) || 5;
      const comment = document.getElementById("reviewCommentInput").value.trim();
      const s = window.getCurrentStudent ? window.getCurrentStudent() : null;

      d.bookReviews.unshift({
        id: Date.now(),
        bookId: Number(bookId),
        studentId: s?.studentId || 'STUDENT',
        studentName: s?.name || (window.currentUser?.name || 'Library Reader'),
        rating,
        comment,
        date: window.today()
      });

      const b = (window.db.books || []).find(x => Number(x.id) === Number(bookId));
      const reviewerName = s?.name || (window.currentUser?.name || 'A reader');
      pushSmartNotification("admin", "admin", "New Book Review", `${reviewerName} posted a ${rating}★ review for "${b?.title || 'Book'}": "${comment ? comment.slice(0, 50) + '...' : 'Recommended read'}"`);

      await window.saveDB();
      window.playUiSound("success");
      window.toast("Review submitted successfully! Thank you for sharing.", "success");
      window.openBookReviewsModal(bookId);
    };
  };

  /* --------------------------------------------------------------------------
     12. FEATURE 8: BOOK PURCHASE WISHLIST / ACQUISITION MANAGEMENT
     -------------------------------------------------------------------------- */
  window.openSuggestBookModal = function (prefilledTitle = '') {
    window.playUiSound("click");
    const modalHtml = `
      <div>
        <span class="badge blue">ACQUISITION DESK</span>
        <h2>Suggest a Book to the Library</h2>
        <p class="muted">Recommend new textbooks, research volumes, or digital resources for college procurement.</p>

        <form id="suggestBookForm" style="margin-top:16px;">
          <div class="form-field">
            <label>Book Title</label>
            <input id="wishlistTitle" value="${escapeHtml(prefilledTitle)}" placeholder="e.g. Designing Data-Intensive Applications" required>
          </div>
          <div class="form-field" style="margin-top:10px;">
            <label>Author / Publisher</label>
            <input id="wishlistAuthor" placeholder="e.g. Martin Kleppmann / O'Reilly" required>
          </div>
          <div class="form-field" style="margin-top:10px;">
            <label for="wishlistDept">Department</label>
            <select id="wishlistDept" required>
              <option value="" disabled selected>Select Department</option>
              ${(window.DEPARTMENTS || ['CSE','AI & DS','AI & ML','ECE','EEE','Mechanical','Civil','Cyber Security']).map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field" style="margin-top:10px;">
            <label for="wishlistReason">Why should the library purchase this book?</label>
            <textarea id="wishlistReason" rows="2" placeholder="Prescribed reference, exam preparation, research project..." required></textarea>
          </div>

          <div class="form-actions" style="margin-top:16px;">
            <button class="ghost" type="button" onclick="closeModal()">Cancel</button>
            <button class="primary" type="submit">Submit Book Suggestion</button>
          </div>
        </form>
      </div>
    `;

    window.modal(modalHtml);

    document.getElementById("suggestBookForm").onsubmit = async (e) => {
      e.preventDefault();
      ensureSmartData();
      const d = window.db;

      const title = document.getElementById("wishlistTitle").value.trim();
      const author = document.getElementById("wishlistAuthor").value.trim();
      const dept = document.getElementById("wishlistDept").value;
      const reason = document.getElementById("wishlistReason").value.trim();

      d.bookWishlist.unshift({
        id: Date.now(),
        title,
        author,
        department: dept,
        reason,
        requestedBy: window.currentUser?.name || "Library User",
        role: window.currentUser?.role || "student",
        date: window.today(),
        status: "Pending"
      });

      pushSmartNotification("admin", "admin", "New Book Proposal", `${window.currentUser?.name || 'A user'} suggested purchasing "${title}" by ${author}.`);

      if (typeof window.addAudit === 'function') {
        window.addAudit(`Book purchase recommended: '${title}'`);
      }

      await window.saveDB();
      window.playUiSound("success");
      window.closeModal();
      window.toast("Book suggestion submitted to the Library Acquisition Committee!", "success");
    };
  };

  window.renderWishlistPage = function () {
    window.playUiSound("click");
    ensureSmartData();
    const d = window.db;
    const contentEl = document.getElementById("content");
    if (!contentEl) return;

    const list = d.bookWishlist || [];
    const pendingCount = list.filter(x => x.status === "Pending").length;

    contentEl.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">COLLECTION DEVELOPMENT</span>
          <h1>Purchase Wishlist & Acquisitions</h1>
          <p>Review and approve faculty and student recommendations for new library titles.</p>
        </div>
        <div class="actions">
          <button class="primary" onclick="openSuggestBookModal()">+ Add Book Proposal</button>
        </div>
      </div>

      <div class="kpis">
        <div class="kpi">
          <div class="label">TOTAL PROPOSALS</div>
          <div class="value">${list.length}</div>
        </div>
        <div class="kpi">
          <div class="label">PENDING APPROVAL</div>
          <div class="value" style="color:#eab308;">${pendingCount}</div>
        </div>
        <div class="kpi">
          <div class="label">APPROVED FOR PURCHASE</div>
          <div class="value" style="color:#16a34a;">${list.filter(x => x.status === "Approved").length}</div>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Title & Author</th>
                <th>Department</th>
                <th>Requested By</th>
                <th>Date</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.length ? list.map(item => `
                <tr>
                  <td>
                    <b>${escapeHtml(item.title)}</b>
                    <div class="muted">${escapeHtml(item.author)}</div>
                  </td>
                  <td>${escapeHtml(item.department)}</td>
                  <td>${escapeHtml(item.requestedBy)} <span class="badge ${item.role === 'teacher' ? 'orange' : 'blue'}">${item.role}</span></td>
                  <td>${window.fmtDate(item.date)}</td>
                  <td style="max-width:220px;font-size:12px;">${escapeHtml(item.reason)}</td>
                  <td><span class="badge ${item.status === 'Approved' ? 'green' : (item.status === 'Rejected' ? 'red' : 'orange')}">${escapeHtml(item.status)}</span></td>
                  <td>
                    <div class="row-actions">
                      ${item.status === 'Pending' ? `
                        <button class="btn-sm primary" onclick="updateWishlistStatus(${item.id}, 'Approved')">Approve</button>
                        <button class="btn-sm danger" onclick="updateWishlistStatus(${item.id}, 'Rejected')">Decline</button>
                      ` : `
                        <button class="btn-sm ghost" onclick="deleteWishlistItem(${item.id})">Delete</button>
                      `}
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="empty">No book purchase recommendations yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  window.updateWishlistStatus = async function (id, status) {
    ensureSmartData();
    const item = (window.db.bookWishlist || []).find(x => x.id === id);
    if (!item) return;
    item.status = status;
    await window.saveDB();
    window.playUiSound("click");
    window.toast(`Proposal marked as ${status}`, "success");
    window.renderWishlistPage();
  };

  window.deleteWishlistItem = async function (id) {
    if (!confirm("Remove this wishlist entry?")) return;
    ensureSmartData();
    window.db.bookWishlist = (window.db.bookWishlist || []).filter(x => x.id !== id);
    await window.saveDB();
    window.playUiSound("click");
    window.toast("Wishlist item removed", "success");
    window.renderWishlistPage();
  };

  /* --------------------------------------------------------------------------
     13. FEATURE 9: SMART SHELF AUDIT & MISPLACED BOOK SCANNER
     -------------------------------------------------------------------------- */
  window.openShelfAuditModal = function () {
    window.playUiSound("click");
    const racks = (typeof window.libraryRacks === 'function') ? window.libraryRacks() : ["A-01", "A-02", "B-01", "B-02", "C-01"];
    let verifiedCount = 0;
    let misplacedCount = 0;

    const modalHtml = `
      <div>
        <span class="badge blue">ANNUAL PHYSICAL VERIFICATION</span>
        <h2>Smart Shelf Audit & Misplaced Book Scanner</h2>
        <p class="muted">Verify that books are stored on their assigned racks. Instant audio/visual alert if a misplaced book is found.</p>

        <div style="margin:16px 0;">
          <label style="font-weight:700;font-size:12px;display:block;margin-bottom:6px;">SELECT RACK CURRENTLY BEING AUDITED:</label>
          <select id="auditTargetRack" style="font-weight:800;font-size:15px;padding:10px 14px;">
            ${racks.map(r => `<option value="${escapeHtml(r)}">Rack ${escapeHtml(r)}</option>`).join('')}
          </select>
        </div>

        <div class="audit-screen-box">
          <label style="font-weight:700;font-size:13px;display:block;margin-bottom:6px;">Scan Barcode / Enter Book ID or Title:</label>
          <div style="display:flex;gap:8px;">
            <input id="shelfAuditInput" placeholder="Scan barcode or enter e.g. BK004..." autofocus autocomplete="off">
            <button class="primary" type="button" onclick="executeShelfScan()">Verify Book</button>
          </div>

          <div id="auditResultBox" style="margin-top:14px;"></div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding:12px;background:var(--blue-light);border-radius:10px;">
          <div>Session Tally: <b id="auditVerifiedTally" style="color:#16a34a;">0 Verified</b> • <b id="auditMisplacedTally" style="color:#dc2626;">0 Misplaced</b></div>
          <button class="ghost" type="button" onclick="closeModal()">End Shelf Audit</button>
        </div>
      </div>
    `;

    window.modal(modalHtml);

    setTimeout(() => {
      document.getElementById("shelfAuditInput")?.focus();
      document.getElementById("shelfAuditInput")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          window.executeShelfScan();
        }
      });
    }, 150);

    window.executeShelfScan = function () {
      const inputEl = document.getElementById("shelfAuditInput");
      const targetRack = document.getElementById("auditTargetRack")?.value || "A-01";
      const resBox = document.getElementById("auditResultBox");
      const raw = (inputEl?.value || "").trim().toLowerCase();
      if (!raw) return;

      const d = window.db;
      const b = (d.books || []).find(x =>
        String(x.bookId || '').toLowerCase() === raw ||
        String(x.id) === raw ||
        x.title.toLowerCase().includes(raw)
      );

      inputEl.value = "";
      inputEl.focus();

      if (!b) {
        window.playUiSound("error");
        resBox.innerHTML = `<div class="audit-status-badge wrong">⚠️ Book not found in catalog database.</div>`;
        return;
      }

      const assignedRack = b.rack || "A-01";

      if (assignedRack.toLowerCase() === targetRack.toLowerCase()) {
        verifiedCount++;
        window.playUiSound("scan");
        document.getElementById("auditVerifiedTally").textContent = `${verifiedCount} Verified`;
        resBox.innerHTML = `
          <div class="audit-status-badge ok">
            <span>✅</span>
            <div>
              <b>PERFECT: Verified on Rack ${escapeHtml(assignedRack)}!</b>
              <div style="font-size:12px;opacity:0.9;">"${escapeHtml(b.title)}" (${escapeHtml(b.bookId)}) is in its correct shelf position.</div>
            </div>
          </div>
        `;
      } else {
        misplacedCount++;
        window.playUiSound("error");
        document.getElementById("auditMisplacedTally").textContent = `${misplacedCount} Misplaced`;
        resBox.innerHTML = `
          <div class="audit-status-badge wrong">
            <span>🚨</span>
            <div>
              <b>MISPLACED BOOK ALERT!</b>
              <div style="font-size:12px;opacity:0.95;">"${escapeHtml(b.title)}" belongs to <b>Rack ${escapeHtml(assignedRack)}</b>, but was found on <b>Rack ${escapeHtml(targetRack)}</b>.</div>
              <button class="btn-sm ghost" style="margin-top:8px;color:#111;" onclick="reassignBookRack(${b.id}, '${escapeHtml(targetRack)}')">Reassign Book to Rack ${escapeHtml(targetRack)}</button>
            </div>
          </div>
        `;
      }
    };

    window.reassignBookRack = async function (bookId, newRack) {
      const b = (window.db.books || []).find(x => Number(x.id) === Number(bookId));
      if (!b) return;
      b.rack = newRack;
      await window.saveDB();
      window.playUiSound("success");
      window.toast(`Book '${b.title}' shelf location updated to Rack ${newRack}`, "success");
      document.getElementById("auditResultBox").innerHTML = `<div class="audit-status-badge ok">✅ Relocated to Rack ${escapeHtml(newRack)} successfully!</div>`;
    };
  };

  /* --------------------------------------------------------------------------
     14. FEATURE 10: AI SMART LIBRARY ASSISTANT (CHATBOT & BOOK FINDER)
     -------------------------------------------------------------------------- */
  window.toggleLibraryAI = function () {
    window.playUiSound("click");
    let win = document.getElementById("aiChatWindow");
    if (!win) {
      win = document.createElement("div");
      win.id = "aiChatWindow";
      win.className = "ai-chat-window";
      win.innerHTML = `
        <div class="ai-chat-head">
          <div class="ai-head-info">
            <div style="width:32px;height:32px;background:#fff;color:#1e3a8a;border-radius:50%;display:grid;place-items:center;font-size:18px;">🤖</div>
            <div>
              <b>SmartLib AI Assistant</b>
              <span>Online • College Knowledge Base</span>
            </div>
          </div>
          <button class="ai-close-btn" onclick="toggleLibraryAI()">✕</button>
        </div>

        <div class="ai-chat-messages" id="aiChatMessages">
          <div class="ai-bubble bot">
            👋 Hello! I am your <b>SmartLib AI Assistant</b>. How can I help you today?
            <br><br>
            You can ask me to:
            <br>• Recommend books for your branch / subject
            <br>• Find shelf location & live stock of any book
            <br>• Check due dates, renewal rules & fine policies
            <br>• Summarize key topics for exams
          </div>
        </div>

        <div class="ai-chips-bar">
          <button class="ai-chip" onclick="askAiQuick('Best book for DBMS?')">DBMS Books</button>
          <button class="ai-chip" onclick="askAiQuick('Where is Clean Code kept?')">Find Clean Code</button>
          <button class="ai-chip" onclick="askAiQuick('Python books available?')">Python Books</button>
          <button class="ai-chip" onclick="askAiQuick('What is the library fine policy?')">Fine Rules</button>
          <button class="ai-chip" onclick="askAiQuick('How do I get a No-Dues certificate?')">No-Dues Help</button>
        </div>

        <form class="ai-chat-input-bar" id="aiChatForm" onsubmit="handleAiSubmit(event)">
          <input id="aiChatInput" placeholder="Ask about books, racks, exams..." autocomplete="off">
          <button class="primary" type="submit" style="padding:8px 14px;border-radius:8px;">Send</button>
        </form>
      `;
      document.body.appendChild(win);
    } else {
      win.classList.toggle("hidden");
    }

    if (!win.classList.contains("hidden")) {
      setTimeout(() => document.getElementById("aiChatInput")?.focus(), 100);
    }
  };

  window.askAiQuick = function (query) {
    const input = document.getElementById("aiChatInput");
    if (input) {
      input.value = query;
      document.getElementById("aiChatForm")?.dispatchEvent(new Event("submit", { cancelable: true }));
    }
  };

  window.handleAiSubmit = function (e) {
    e.preventDefault();
    const input = document.getElementById("aiChatInput");
    const text = (input?.value || "").trim();
    if (!text) return;

    window.playUiSound("click");
    input.value = "";
    appendAiMessage("user", text);

    // AI intelligent reasoning simulation
    setTimeout(() => {
      const reply = generateAiResponse(text);
      appendAiMessage("bot", reply);
      window.playUiSound("click");
    }, 450);
  };

  function appendAiMessage(sender, html) {
    const box = document.getElementById("aiChatMessages");
    if (!box) return;
    const msg = document.createElement("div");
    msg.className = `ai-bubble ${sender}`;
    msg.innerHTML = html;
    box.appendChild(msg);
    box.scrollTop = box.scrollHeight;
  }

  function generateAiResponse(query) {
    const q = query.toLowerCase();
    const d = window.db || {};
    const books = d.books || [];

    // 1. DBMS
    if (q.includes("dbms") || q.includes("database")) {
      const b = books.find(x => x.title.toLowerCase().includes("database"));
      return `For <b>Database Systems (DBMS)</b>, I recommend <b>${b ? b.title : 'Database System Concepts by Silberschatz'}</b>.
        <br><br>
        📍 <b>Shelf Location:</b> ${b?.rack || 'Rack A-01'}
        <br>📊 <b>Live Stock:</b> ${b ? `${b.stock}/${b.total} copies available` : 'In stock'}
        <br>💡 <b>Key Topics:</b> ER Diagrams, Normalization (1NF-BCNF), SQL, ACID & Concurrency.`;
    }

    // 2. Clean Code / Programming
    if (q.includes("clean code") || q.includes("software engineering")) {
      const b = books.find(x => x.title.toLowerCase().includes("clean code"));
      return `<b>Clean Code</b> by Robert C. Martin is located at <b>${b?.rack || 'Rack A-01'}</b>.
        <br><br>
        📦 <b>Availability:</b> ${b ? `${b.stock} copies currently on shelf` : 'Available'}
        <br>⭐ <b>Rating:</b> 4.9/5 based on student reviews. Essential for software design & industry interviews!`;
    }

    // 3. Python / Data Science
    if (q.includes("python") || q.includes("data analysis") || q.includes("data science")) {
      const b = books.find(x => x.title.toLowerCase().includes("python"));
      return `We have <b>${b ? b.title : 'Python for Data Analysis by Wes McKinney'}</b>!
        <br><br>
        📍 <b>Location:</b> ${b?.rack || 'Rack A-01'}
        <br>📊 <b>Available:</b> ${b ? b.stock : 5} copies
        <br>💡 Great for Pandas, NumPy, and statistical computing.`;
    }

    // 4. Operating Systems
    if (q.includes("operating system") || q.includes("os concepts") || q.includes("os")) {
      const b = books.find(x => x.title.toLowerCase().includes("operating system"));
      return `For Operating Systems, the university standard is <b>${b ? b.title : 'Operating System Concepts'}</b> (Dinosaur Book).
        <br><br>
        📍 <b>Shelf:</b> ${b?.rack || 'Rack A-01'}
        <br>📊 <b>Current Stock:</b> ${b ? b.stock : 7} copies.
        <br>Covers Process Scheduling, Deadlocks, Virtual Memory & File Systems.`;
    }

    // 5. Machine Learning / AI
    if (q.includes("machine learning") || q.includes("ml") || q.includes("deep learning") || q.includes("ai")) {
      const ml = books.find(x => x.title.toLowerCase().includes("machine learning"));
      const dl = books.find(x => x.title.toLowerCase().includes("deep learning"));
      return `Here are the top AI/ML titles in the library:
        <br>1. <b>${ml?.title || 'Hands-On Machine Learning'}</b> (Rack ${ml?.rack || 'A-01'})
        <br>2. <b>${dl?.title || 'Deep Learning with Python'}</b> (Rack ${dl?.rack || 'A-01'})
        <br>3. <b>Artificial Intelligence: A Modern Approach</b> by Russell & Norvig.`;
    }

    // 6. Fine Policy / Rules
    if (q.includes("fine") || q.includes("overdue") || q.includes("late")) {
      const finePerDay = (typeof window.configuredFinePerDay === 'function') ? window.configuredFinePerDay() : 5;
      return `<b>Library Fine Policy:</b>
        <br>• Standard loan period is <b>7 Days</b>.
        <br>• Overdue fine is <b>₹${finePerDay} per day</b> after due date.
        <br>• You can renew books self-service in <b>My Books</b> (+7 days extension).
        <br>• Fines can be settled instantly via the <b>📱 Pay Fine via UPI</b> button!`;
    }

    // 7. No-Dues Certificate
    if (q.includes("no dues") || q.includes("no-dues") || q.includes("clearance") || q.includes("certificate")) {
      return `To generate your <b>Digital No-Dues Clearance Certificate</b>:
        <br>1. Return all active borrowed books.
        <br>2. Clear any outstanding fine balance (₹0.00).
        <br>3. Open <b>My Account</b> and click <b>"Generate No-Dues Certificate"</b>.
        <br>It comes with a digital verification QR code for academic submission!`;
    }

    // 8. General search fallback
    const matched = books.filter(b => b.title.toLowerCase().includes(q) || b.category.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
    if (matched.length > 0) {
      return `Found <b>${matched.length} matching book(s)</b> in our catalog:
        <br>${matched.slice(0, 3).map(m => `• <b>${m.title}</b> (${m.category}) — Rack: ${m.rack || 'A-01'}, Stock: ${m.stock}`).join('<br>')}
        <br><br>Would you like to reserve one of these?`;
    }

    return `I can help you with books, syllabus mapping, reading room seat bookings, and library policies. Try asking:
      <br>• <i>"Which book is best for Operating Systems?"</i>
      <br>• <i>"Find books on Machine Learning"</i>
      <br>• <i>"Where is Database System Concepts kept?"</i>`;
  }

  /* --------------------------------------------------------------------------
     15. FEATURE 11: SPOTLIGHT COMMAND PALETTE (Ctrl + K / ⌘K)
     -------------------------------------------------------------------------- */
  window.openCommandPalette = function () {
    window.playUiSound("click");
    let paletteEl = document.getElementById("cmdPaletteOverlay");
    if (!paletteEl) {
      paletteEl = document.createElement("div");
      paletteEl.id = "cmdPaletteOverlay";
      paletteEl.className = "cmd-palette-backdrop";
      paletteEl.innerHTML = `
        <div class="cmd-palette-modal">
          <div class="cmd-input-wrap">
            <span>⌕</span>
            <input id="cmdPaletteInput" placeholder="Type a command, page, or search books & students..." autocomplete="off">
            <kbd class="cmd-badge">ESC</kbd>
          </div>
          <div class="cmd-results-list" id="cmdPaletteResults"></div>
        </div>
      `;
      paletteEl.onclick = (e) => {
        if (e.target === paletteEl) window.closeCommandPalette();
      };
      document.body.appendChild(paletteEl);
    } else {
      paletteEl.classList.remove("hidden");
    }

    const input = document.getElementById("cmdPaletteInput");
    if (input) {
      input.value = "";
      input.focus();
      input.oninput = () => renderCommandPaletteResults(input.value);
      input.onkeydown = handlePaletteKeynav;
    }

    renderCommandPaletteResults("");
  };

  window.closeCommandPalette = function () {
    const paletteEl = document.getElementById("cmdPaletteOverlay");
    if (paletteEl) paletteEl.classList.add("hidden");
  };

  function getPaletteCommands() {
    const role = window.currentUser?.role || "student";
    const isStudent = role === "student";
    const isAdmin = ["admin", "staff", "librarian"].includes(role);

    const commands = [
      // Quick Actions
      { category: "Quick Actions", icon: "🪪", title: "View Digital Library ID Card", desc: "Generate your official student/faculty card with QR", action: () => window.openDigitalIdCard() },
      { category: "Quick Actions", icon: "📱", title: "Pay Library Fine via UPI", desc: "Scan UPI QR code and clear outstanding dues", action: () => window.openUpiPaymentModal() },
      { category: "Quick Actions", icon: "📄", title: "Generate No-Dues Certificate", desc: "Verify clearance and generate official PDF certificate", action: () => window.openNoDuesModal() },
      { category: "Quick Actions", icon: "🤖", title: "Ask SmartLib AI Assistant", desc: "Chat with the intelligent library chatbot", action: () => window.toggleLibraryAI() },
      { category: "Quick Actions", icon: "💡", title: "Suggest Book to Library", desc: "Propose new textbooks or reference volumes", action: () => window.openSuggestBookModal() },
      { category: "Quick Actions", icon: "🌓", title: "Toggle Light / Dark Mode", desc: "Switch visual appearance", action: () => {
        const themeBtn = document.getElementById("themeBtn");
        if (themeBtn) themeBtn.click();
      }},
      { category: "Quick Actions", icon: "🔊", title: "Toggle Sound Effects", desc: "Enable or mute UI audio feedback", action: () => window.toggleSoundEffects() }
    ];

    if (isAdmin) {
      commands.push({ category: "Quick Actions", icon: "🔍", title: "Smart Shelf Audit Mode", desc: "Scan rack barcodes and detect misplaced books", action: () => window.openShelfAuditModal() });
    }

    // Navigation Pages
    const pages = [
      { title: "Dashboard", page: "dashboard", icon: "⌂", desc: "Overview, circulation statistics and metrics" },
      { title: "Syllabus & Curriculum Hub", page: "syllabus-hub", icon: "📖", desc: "Prescribed textbooks and reference books by semester" },
      { title: "Reading Room Desks", page: "reading-room", icon: "💺", desc: "Real-time 2D seat availability and desk reservations" },
      { title: "Book Catalog", page: isStudent ? "catalog" : "books", icon: "▤", desc: "Search and browse all library books" },
      { title: "My Borrowed Books", page: "my-books", icon: "▣", desc: "Active loans, due dates and 1-click renewal" },
      { title: "Reservations Queue", page: "reservations", icon: "◫", desc: "Hold requests for unavailable books" },
      { title: "Notifications Center", page: "notifications", icon: "🔔", desc: "Alerts, fine updates and reminders" },
      { title: "Semester Calendar", page: "schedule", icon: "□", desc: "Important semester dates and milestones" },
      { title: "My Account", page: "account", icon: "◎", desc: "Profile information and digital credentials" }
    ];

    if (isAdmin) {
      pages.push(
        { title: "Circulation Desk", page: "issue", icon: "⇄", desc: "Issue books, scan returns and verify barcodes" },
        { title: "Due Dates & Fines", page: "due", icon: "◷", desc: "Overdue books and fine management" },
        { title: "Student Records", page: "students", icon: "♙", desc: "Manage student accounts and credentials" },
        { title: "Analytics Studio", page: "analytics", icon: "◌", desc: "Circulation trends and category charts" },
        { title: "Library Floor Map", page: "floor-map", icon: "⌗", desc: "Visual racks and shelf layout" },
        { title: "Purchase Wishlist", page: "book-wishlist", icon: "📝", desc: "Student book proposals and acquisitions" },
        { title: "Reports Center", page: "reports", icon: "▥", desc: "Export Excel and PDF circulation sheets" }
      );
    }

    pages.forEach(p => {
      commands.push({
        category: "Navigation",
        icon: p.icon,
        title: `Go to ${p.title}`,
        desc: p.desc,
        action: () => {
          if (typeof window.route === "function") window.route(p.page);
        }
      });
    });

    return commands;
  }

  function renderCommandPaletteResults(query) {
    const q = query.trim().toLowerCase();
    const box = document.getElementById("cmdPaletteResults");
    if (!box) return;

    const commands = getPaletteCommands();
    const filteredCommands = commands.filter(c =>
      c.title.toLowerCase().includes(q) ||
      c.desc.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );

    // Also match books from database
    const d = window.db;
    const matchedBooks = q.length >= 2 ? (d.books || []).filter(b =>
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      (b.category || '').toLowerCase().includes(q) ||
      String(b.bookId).toLowerCase().includes(q)
    ).slice(0, 5) : [];

    let html = "";

    if (matchedBooks.length > 0) {
      html += `<div class="cmd-section-title">📚 Matching Books (${matchedBooks.length})</div>`;
      matchedBooks.forEach(b => {
        html += `
          <div class="cmd-item" onclick="executePaletteAction(function(){ openBookReviewsModal(${b.id}); })">
            <div class="cmd-item-icon">📖</div>
            <div class="cmd-item-content">
              <div class="cmd-item-title">${escapeHtml(b.title)}</div>
              <div class="cmd-item-desc">${escapeHtml(b.author)} • <b>${escapeHtml(b.rack || 'Rack A-01')}</b> • Stock: ${b.stock}/${b.total}</div>
            </div>
            <span class="cmd-badge">Reviews & Details</span>
          </div>
        `;
      });
    }

    const categories = ["Quick Actions", "Navigation"];
    categories.forEach(cat => {
      const items = filteredCommands.filter(c => c.category === cat);
      if (items.length > 0) {
        html += `<div class="cmd-section-title">${cat}</div>`;
        items.forEach((item, index) => {
          html += `
            <div class="cmd-item" data-cmd-index="${index}" onclick="executePaletteItem(${commands.indexOf(item)})">
              <div class="cmd-item-icon">${item.icon}</div>
              <div class="cmd-item-content">
                <div class="cmd-item-title">${escapeHtml(item.title)}</div>
                <div class="cmd-item-desc">${escapeHtml(item.desc)}</div>
              </div>
              <span class="cmd-item-shortcut">↵ Jump</span>
            </div>
          `;
        });
      }
    });

    if (!html) {
      html = `<div class="empty">No matching commands or books found for "${escapeHtml(query)}".</div>`;
    }

    box.innerHTML = html;

    // Highlight first item
    const first = box.querySelector(".cmd-item");
    if (first) first.classList.add("active");
  }

  window.executePaletteItem = function (cmdIndex) {
    const commands = getPaletteCommands();
    const cmd = commands[cmdIndex];
    if (cmd && typeof cmd.action === "function") {
      window.playUiSound("click");
      window.closeCommandPalette();
      cmd.action();
    }
  };

  window.executePaletteAction = function (fn) {
    window.playUiSound("click");
    window.closeCommandPalette();
    if (typeof fn === "function") fn();
  };

  function handlePaletteKeynav(e) {
    const box = document.getElementById("cmdPaletteResults");
    if (!box) return;
    const items = Array.from(box.querySelectorAll(".cmd-item"));
    if (!items.length) return;

    let activeIdx = items.findIndex(el => el.classList.contains("active"));

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (activeIdx >= 0) items[activeIdx].classList.remove("active");
      activeIdx = (activeIdx + 1) % items.length;
      items[activeIdx].classList.add("active");
      items[activeIdx].scrollIntoView({ block: "nearest" });
      window.playUiSound("click");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (activeIdx >= 0) items[activeIdx].classList.remove("active");
      activeIdx = (activeIdx - 1 + items.length) % items.length;
      items[activeIdx].classList.add("active");
      items[activeIdx].scrollIntoView({ block: "nearest" });
      window.playUiSound("click");
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIdx >= 0 && items[activeIdx]) {
        items[activeIdx].click();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      window.closeCommandPalette();
    }
  }

  /* --------------------------------------------------------------------------
     15B. ADMIN ACCOUNT, STAFF CREATION & DYNAMIC GATEWAY SETTINGS
     -------------------------------------------------------------------------- */
  const ADMIN_DEPARTMENTS = [
    "Computer Science & Engineering",
    "Mechanical Engineering",
    "Electrical & Electronics Engineering",
    "Civil Engineering",
    "Electronics & Communication Engineering",
    "Chemical Engineering",
    "Management Studies & MBA",
    "Applied Sciences & Humanities"
  ];

  window._adminAccountActiveTab = "profile";
  window._adminTempPhoto = null;
  window._adminTempCustomQr = null;

  function compressImageToDataUrl(file, maxWidth, maxHeight, quality, callback) {
    if (!file) return callback(null);
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        callback(canvas.toDataURL("image/jpeg", quality || 0.85));
      };
      img.onerror = () => callback(null);
      img.src = e.target.result;
    };
    reader.onerror = () => callback(null);
    reader.readAsDataURL(file);
  }

  window.switchAdminAccountTab = function (tab) {
    window._adminAccountActiveTab = tab;
    window.renderAdminAccountPage();
  };

  window.renderAdminAccountPage = function () {
    const content = document.getElementById("content");
    if (!content) return;
    const d = window.db;
    const u = window.currentUser || {};
    const activeTab = window._adminAccountActiveTab || "profile";
    const upi = (d.settings && d.settings.upi) || {
      upiId: "smartlibrary@university",
      payeeName: "Central University Library",
      phone: "9876543210",
      qrMode: "dynamic",
      customQrUrl: ""
    };

    const currentPhoto = window._adminTempPhoto !== null ? window._adminTempPhoto : (u.photo || "");

    let tabContentHtml = "";

    // TAB 1: Profile & Admin Details
    if (activeTab === "profile") {
      tabContentHtml = `
        <div class="grid2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h3>Admin Profile Details</h3>
                <small>Update your administrator credentials, contact information and profile picture.</small>
              </div>
              <span class="badge blue">${escapeHtml((u.role || "Admin").toUpperCase())}</span>
            </div>

            <div class="admin-profile-avatar-wrap">
              <div class="admin-avatar-preview" id="adminAvatarPreview">
                ${currentPhoto ? `<img src="${currentPhoto}" alt="${escapeHtml(u.name || 'Admin')}">` : escapeHtml((u.name || 'A')[0].toUpperCase())}
              </div>
              <div>
                <b style="font-size:15px;display:block;margin-bottom:4px;">${escapeHtml(u.name || 'Administrator')}</b>
                <span class="muted" style="font-size:12px;display:block;margin-bottom:10px;">${escapeHtml(u.email || '')}</span>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input type="file" id="adminPhotoInput" accept="image/*" style="display:none;" onchange="window.handleAdminPhotoUpload(event)">
                  <button type="button" class="btn-sm primary" onclick="document.getElementById('adminPhotoInput').click()">📷 Upload Photo</button>
                  ${currentPhoto ? `<button type="button" class="btn-sm danger" onclick="window.clearAdminPhoto()">Remove</button>` : ''}
                </div>
                <small class="muted" style="display:block;margin-top:6px;font-size:11px;">Image is auto-compressed for speed & stored in your profile.</small>
              </div>
            </div>

            <form id="adminProfileForm" onsubmit="window.saveAdminProfile(event)">
              <div class="form-field">
                <label for="adminProfName">Full Name</label>
                <input id="adminProfName" value="${escapeHtml(u.name || '')}" required>
              </div>
              <div class="form-field" style="margin-top:12px;">
                <label for="adminProfEmail">Email Address (Login ID)</label>
                <input id="adminProfEmail" type="email" value="${escapeHtml(u.email || '')}" required>
              </div>
              <div class="form-field" style="margin-top:12px;">
                <label for="adminProfPhone">Phone / Mobile Number</label>
                <input id="adminProfPhone" type="tel" value="${escapeHtml(u.phone || u.mobile || '')}" placeholder="e.g. 9876543210" required>
                <small class="muted">Used for library contact and emergency staff notifications.</small>
              </div>
              <div class="form-field" style="margin-top:12px;">
                <label for="adminProfRole">Account Role</label>
                <input id="adminProfRole" value="${escapeHtml(u.role || 'staff')}" disabled style="opacity:0.75;background:var(--bg-subtle);">
              </div>
              <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line);">
                <h4 style="margin:0 0 8px;font-size:13px;">Security & Password</h4>
                <div class="form-field">
                  <label for="adminProfNewPass">New Password (leave blank to keep current)</label>
                  <input id="adminProfNewPass" type="password" placeholder="Enter new password (min 6 chars)">
                </div>
                <div class="form-field" style="margin-top:10px;">
                  <label for="adminProfConfirmPass">Confirm New Password</label>
                  <input id="adminProfConfirmPass" type="password" placeholder="Confirm password">
                </div>
              </div>
              <div class="form-actions" style="margin-top:20px;">
                <button type="submit" class="primary full">💾 Save Admin Details</button>
              </div>
            </form>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h3>Quick System Summary</h3>
                <small>High-level system records and quick shortcuts.</small>
              </div>
            </div>
            <div class="kpis" style="margin-bottom:16px;">
              <div class="kpi"><div class="label">REGISTERED USERS</div><div class="value">${(d.users || []).length}</div></div>
              <div class="kpi"><div class="label">STUDENTS</div><div class="value">${(d.students || []).length}</div></div>
              <div class="kpi"><div class="label">TEACHERS</div><div class="value">${(d.users || []).filter(x => x.role === 'teacher').length}</div></div>
              <div class="kpi"><div class="label">ACTIVE LOANS</div><div class="value">${(d.loans || []).filter(l => l.status !== 'Returned').length}</div></div>
            </div>
            <div class="action-card" style="margin-bottom:12px;">
              <h4>➕ Need to add new staff or students?</h4>
              <p class="muted">Switch to the "Create Account" tab to instantly generate credentials for faculty, students, or library staff.</p>
              <button class="primary btn-sm" onclick="window.switchAdminAccountTab('create')">Go to Create Account</button>
            </div>
            <div class="action-card">
              <h4>💳 Configure UPI Phone & QR</h4>
              <p class="muted">Update the official payment mobile number (GPay/PhonePe/Paytm) and library QR code dynamically.</p>
              <button class="ghost btn-sm" onclick="window.switchAdminAccountTab('payment')">Configure Payment Gateway</button>
            </div>
          </div>
        </div>
      `;
    }

    // TAB 2: Create Account
    else if (activeTab === "create") {
      tabContentHtml = `
        <div class="panel" style="max-width:760px;margin:0 auto;">
          <div class="panel-head">
            <div>
              <h3>➕ Create New Account</h3>
              <small>Add new Administrators, Staff, Faculty Teachers, or Students directly into the system database.</small>
            </div>
            <span class="badge green">NEW ACCOUNT</span>
          </div>

          <form id="createAccountForm" onsubmit="window.submitCreateAccount(event)">
            <div class="form-field">
              <label for="createAccRole">Account Type / Role</label>
              <select id="createAccRole" onchange="window.handleCreateAccountRoleChange(this.value)">
                <option value="admin">Administrator (Full Admin Access)</option>
                <option value="staff" selected>Library Staff / Librarian</option>
                <option value="teacher">Teacher / Faculty Member</option>
                <option value="student">Student Account</option>
              </select>
              <small class="muted" id="createAccRoleDesc">Staff members can circulate books, collect dues and manage records.</small>
            </div>

            <div class="grid2" style="margin-top:14px;">
              <div class="form-field">
                <label for="createAccName">Full Name</label>
                <input id="createAccName" placeholder="e.g. Dr. Ramesh Kumar" required>
              </div>
              <div class="form-field">
                <label for="createAccEmail">Email Address</label>
                <input id="createAccEmail" type="email" placeholder="e.g. user@university.edu" required>
              </div>
            </div>

            <div class="grid2" style="margin-top:14px;">
              <div class="form-field">
                <label for="createAccPhone">Mobile Number (10 digits)</label>
                <input id="createAccPhone" type="tel" placeholder="e.g. 9876543210" required>
              </div>
              <div class="form-field">
                <label for="createAccPass">Account Password</label>
                <div style="display:flex;gap:6px;">
                  <input id="createAccPass" type="text" placeholder="Password (min 6 chars)" style="flex:1;" required>
                  <button type="button" class="btn-sm ghost" onclick="window.generateRandomPassword()" title="Generate Strong Password">⚡ Gen</button>
                </div>
              </div>
            </div>

            <!-- Role Specific Fields -->
            <div id="roleSpecificFields" style="margin-top:14px;padding:14px;background:var(--bg-subtle, rgba(0,0,0,0.02));border:1px dashed var(--line);border-radius:10px;">
              <!-- Default: Staff / Admin Fields -->
              <div id="staffAdminFields">
                <div class="form-field">
                  <label for="createAccStaffId">Employee / Staff ID</label>
                  <input id="createAccStaffId" placeholder="e.g. STF-102">
                </div>
              </div>

              <!-- Teacher Fields -->
              <div id="teacherFields" style="display:none;">
                <div class="grid2">
                  <div class="form-field">
                    <label for="createAccTeacherId">Teacher / Faculty ID</label>
                    <input id="createAccTeacherId" placeholder="e.g. FAC-205">
                  </div>
                  <div class="form-field">
                    <label for="createAccDesignation">Designation</label>
                    <input id="createAccDesignation" placeholder="e.g. Assistant Professor">
                  </div>
                </div>
                <div class="form-field" style="margin-top:10px;">
                  <label for="createAccTeacherDept">Department</label>
                  <select id="createAccTeacherDept">
                    ${ADMIN_DEPARTMENTS.map(dept => `<option value="${escapeHtml(dept)}">${escapeHtml(dept)}</option>`).join("")}
                  </select>
                </div>
              </div>

              <!-- Student Fields -->
              <div id="studentFields" style="display:none;">
                <div class="grid2">
                  <div class="form-field">
                    <label for="createAccStudentId">Student Roll ID</label>
                    <input id="createAccStudentId" placeholder="e.g. CS-2026-088">
                  </div>
                  <div class="form-field">
                    <label for="createAccSemester">Semester</label>
                    <select id="createAccSemester">
                      ${[1,2,3,4,5,6,7,8].map(s => `<option value="Semester ${s}">Semester ${s}</option>`).join("")}
                    </select>
                  </div>
                </div>
                <div class="form-field" style="margin-top:10px;">
                  <label for="createAccStudentDept">Department</label>
                  <select id="createAccStudentDept">
                    ${ADMIN_DEPARTMENTS.map(dept => `<option value="${escapeHtml(dept)}">${escapeHtml(dept)}</option>`).join("")}
                  </select>
                </div>
              </div>
            </div>

            <div class="form-actions" style="margin-top:20px;display:flex;gap:10px;">
              <button type="button" class="ghost" onclick="window.switchAdminAccountTab('users')">Cancel</button>
              <button type="submit" class="primary" style="flex:1;">✨ Create Account & Grant Access</button>
            </div>
          </form>
        </div>
      `;
    }

    // TAB 3: Payment Phone & QR Codes
    else if (activeTab === "payment") {
      const currentCustomQr = window._adminTempCustomQr !== null ? window._adminTempCustomQr : (upi.customQrUrl || "");

      tabContentHtml = `
        <div class="grid2">
          <!-- Configuration Form -->
          <div class="panel">
            <div class="panel-head">
              <div>
                <h3>💳 Dynamic UPI Payment & QR Setup</h3>
                <small>Change the library payment phone number (GPay/PhonePe/Paytm), official UPI ID, and QR code image dynamically.</small>
              </div>
              <span class="badge blue">GATEWAY</span>
            </div>

            <form id="adminPaymentConfigForm" onsubmit="window.saveAdminPaymentConfig(event)">
              <div class="form-field">
                <label for="adminUpiVpa">Official UPI ID (VPA)</label>
                <input id="adminUpiVpa" value="${escapeHtml(upi.upiId)}" placeholder="e.g. library@okaxis or 9876543210@upi" required>
                <small class="muted">Receives direct bank UPI transfers from all students and teachers.</small>
              </div>

              <div class="form-field" style="margin-top:12px;">
                <label for="adminPayeeName">Merchant / Payee Name</label>
                <input id="adminPayeeName" value="${escapeHtml(upi.payeeName)}" placeholder="e.g. Central University Library" required>
                <small class="muted">Displayed on the recipient banking and UPI screens.</small>
              </div>

              <div class="form-field" style="margin-top:12px;">
                <label for="adminPaymentPhone">Payment Mobile Number (GPay / PhonePe / Paytm)</label>
                <input id="adminPaymentPhone" type="tel" value="${escapeHtml(upi.phone || '9876543210')}" placeholder="e.g. 9876543210" required>
                <small class="muted">Borrowers can directly pay via phone number in GPay, PhonePe, or Paytm.</small>
              </div>

              <div class="form-field" style="margin-top:12px;">
                <label for="adminQrMode">QR Code Mode</label>
                <select id="adminQrMode" onchange="window.toggleAdminQrModeView(this.value)">
                  <option value="dynamic" ${upi.qrMode !== 'custom' ? 'selected' : ''}>⚡ Auto-Generate Dynamic UPI QR (Amount-Coded)</option>
                  <option value="custom" ${upi.qrMode === 'custom' ? 'selected' : ''}>🖼️ Custom Official Library QR Code Image</option>
                </select>
                <small class="muted">Dynamic QR codes automatically embed the student's fine amount for 1-tap payment.</small>
              </div>

              <!-- Custom QR Upload Box -->
              <div id="adminCustomQrWrap" style="display:${upi.qrMode === 'custom' ? 'block' : 'none'};margin-top:14px;padding:14px;background:var(--bg-subtle, rgba(0,0,0,0.02));border:1px dashed var(--line);border-radius:10px;">
                <label style="font-weight:700;font-size:12px;display:block;margin-bottom:8px;">Upload Custom Bank/Counter QR Code</label>
                <div style="display:flex;align-items:center;gap:14px;">
                  <div class="admin-qr-preview-box" id="adminCustomQrThumb">
                    ${currentCustomQr ? `<img src="${currentCustomQr}" alt="Custom QR Preview">` : '<span class="muted" style="font-size:11px;">No image</span>'}
                  </div>
                  <div>
                    <input type="file" id="adminQrFileInput" accept="image/*" style="display:none;" onchange="window.handleAdminCustomQrUpload(event)">
                    <button type="button" class="btn-sm primary" onclick="document.getElementById('adminQrFileInput').click()">📁 Choose QR Image</button>
                    ${currentCustomQr ? `<button type="button" class="btn-sm danger" style="margin-left:6px;" onclick="window.clearAdminCustomQr()">Remove</button>` : ''}
                    <small class="muted" style="display:block;margin-top:6px;font-size:11px;">Supports PNG, JPG, WebP. Compressed automatically.</small>
                  </div>
                </div>
              </div>

              <div class="form-actions" style="margin-top:20px;">
                <button type="submit" class="primary full">💾 Save Payment Phone & QR Settings</button>
              </div>
            </form>
          </div>

          <!-- Live Interactive Preview Card -->
          <div class="panel">
            <div class="panel-head">
              <div>
                <h3>Live Gateway Preview</h3>
                <small>How students and teachers will see the payment screen.</small>
              </div>
              <span class="badge green">LIVE PREVIEW</span>
            </div>

            <div class="upi-pay-container" style="box-shadow:none;border:1px solid var(--line);padding:20px;border-radius:14px;text-align:center;">
              <h4 style="margin:0 0 4px;font-size:16px;">Central Library Payment Gateway</h4>
              <p class="muted" style="font-size:12px;margin-bottom:14px;">Scan with Any UPI App</p>

              <div class="upi-qr-frame" style="margin:0 auto 14px;width:170px;height:170px;background:#fff;border-radius:12px;padding:8px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.08);border:1px solid var(--line);">
                ${(upi.qrMode === 'custom' && currentCustomQr)
                  ? `<img src="${currentCustomQr}" alt="UPI QR" style="max-width:100%;max-height:100%;object-fit:contain;">`
                  : `<div id="adminLiveDynamicQr" style="width:150px;height:150px;display:flex;align-items:center;justify-content:center;"></div>`
                }
              </div>

              <div class="upi-details-card" style="background:var(--bg-subtle, rgba(0,0,0,0.03));border:1px solid var(--line);border-radius:10px;padding:12px;text-align:left;font-size:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <span class="muted">Payee:</span>
                  <b>${escapeHtml(upi.payeeName)}</b>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <span class="muted">UPI VPA:</span>
                  <div>
                    <code style="color:var(--blue);font-weight:700;">${escapeHtml(upi.upiId)}</code>
                    <button class="btn-sm ghost" type="button" style="padding:1px 6px;font-size:10px;margin-left:4px;" onclick="window.copyToClipboard('${escapeHtml(upi.upiId)}')">Copy</button>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="muted">Payment Phone:</span>
                  <div>
                    <code style="color:#16a34a;font-weight:700;">${escapeHtml(upi.phone || '9876543210')}</code>
                    <button class="btn-sm ghost" type="button" style="padding:1px 6px;font-size:10px;margin-left:4px;" onclick="window.copyToClipboard('${escapeHtml(upi.phone || '9876543210')}')">Copy</button>
                  </div>
                </div>
              </div>

              <div class="upi-apps-row" style="margin-top:14px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
                <span class="upi-app-badge">Google Pay</span>
                <span class="upi-app-badge">PhonePe</span>
                <span class="upi-app-badge">Paytm</span>
                <span class="upi-app-badge">BHIM UPI</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // TAB 4: User Accounts Directory
    else if (activeTab === "users") {
      const users = d.users || [];
      tabContentHtml = `
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3>👥 Registered System Accounts</h3>
              <small>${users.length} total registered account(s) across all roles.</small>
            </div>
            <button class="primary btn-sm" onclick="window.switchAdminAccountTab('create')">+ Add Account</button>
          </div>

          <div class="filters" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
            <select id="adminUserRoleFilter" onchange="window.filterAdminUsersList()" style="max-width:180px;">
              <option value="all">All Roles</option>
              <option value="admin">Administrators</option>
              <option value="staff">Staff / Librarians</option>
              <option value="teacher">Teachers / Faculty</option>
              <option value="student">Students</option>
            </select>
            <input id="adminUserSearchInput" placeholder="Search by name, email, roll ID or phone..." oninput="window.filterAdminUsersList()" style="flex:1;">
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Identifier</th>
                  <th>Contact</th>
                  <th>Dept / Semester</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="adminUsersTableBody">
                ${window.renderAdminUserRows(users)}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    content.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">ADMINISTRATOR CONTROL HUB</span>
          <h1>Admin Account & Gateway</h1>
          <p>Manage administrator credentials, create system user accounts, and configure dynamic UPI payment phone & QR codes.</p>
        </div>
        <div class="actions">
          <button class="ghost" onclick="window.openUpiPaymentModal()">📱 Test UPI Pay Modal</button>
          <button class="primary" onclick="window.switchAdminAccountTab('create')">+ Create Account</button>
        </div>
      </div>

      <div class="admin-account-tabs">
        <button class="admin-tab-btn ${activeTab === 'profile' ? 'active' : ''}" onclick="window.switchAdminAccountTab('profile')">👤 My Admin Details</button>
        <button class="admin-tab-btn ${activeTab === 'create' ? 'active' : ''}" onclick="window.switchAdminAccountTab('create')">➕ Create Account</button>
        <button class="admin-tab-btn ${activeTab === 'payment' ? 'active' : ''}" onclick="window.switchAdminAccountTab('payment')">💳 Payment Phone & QR Codes</button>
        <button class="admin-tab-btn ${activeTab === 'users' ? 'active' : ''}" onclick="window.switchAdminAccountTab('users')">👥 Accounts Directory (${(d.users || []).length})</button>
      </div>

      <div id="adminAccountTabContainer">
        ${tabContentHtml}
      </div>
    `;

    // If on payment tab and dynamic mode is active, render QRCode
    if (activeTab === "payment" && upi.qrMode !== "custom" && window.QRCode) {
      setTimeout(() => {
        const qrEl = document.getElementById("adminLiveDynamicQr");
        if (qrEl) {
          qrEl.innerHTML = "";
          try {
            new QRCode(qrEl, {
              text: `upi://pay?pa=${encodeURIComponent(upi.upiId)}&pn=${encodeURIComponent(upi.payeeName)}&cu=INR`,
              width: 140,
              height: 140,
              colorDark: "#0f172a",
              colorLight: "#ffffff",
              correctLevel: QRCode.CorrectLevel.M
            });
          } catch (e) {
            console.warn("QRCode preview render:", e);
          }
        }
      }, 40);
    }
  };

  window.handleAdminPhotoUpload = function (event) {
    const file = event.target.files?.[0];
    if (!file) return;
    compressImageToDataUrl(file, 256, 256, 0.85, (dataUrl) => {
      if (dataUrl) {
        window._adminTempPhoto = dataUrl;
        const prev = document.getElementById("adminAvatarPreview");
        if (prev) prev.innerHTML = `<img src="${dataUrl}" alt="Photo">`;
        window.toast("Photo selected. Press 'Save Admin Details' to commit.", "info");
      }
    });
  };

  window.clearAdminPhoto = function () {
    window._adminTempPhoto = "";
    const prev = document.getElementById("adminAvatarPreview");
    const u = window.currentUser || {};
    if (prev) prev.innerHTML = escapeHtml((u.name || "A")[0].toUpperCase());
    window.toast("Photo removed. Press 'Save Admin Details' to commit.", "info");
  };

  window.saveAdminProfile = async function (e) {
    if (e && e.preventDefault) e.preventDefault();
    const name = document.getElementById("adminProfName")?.value.trim();
    const email = document.getElementById("adminProfEmail")?.value.trim().toLowerCase();
    const phone = document.getElementById("adminProfPhone")?.value.trim();
    const newPass = document.getElementById("adminProfNewPass")?.value;
    const confirmPass = document.getElementById("adminProfConfirmPass")?.value;

    if (!name || !email || !phone) {
      return window.toast("Please fill in Name, Email and Phone Number.", "error");
    }
    if (newPass && newPass.length < 6) {
      return window.toast("New password must be at least 6 characters.", "error");
    }
    if (newPass && newPass !== confirmPass) {
      return window.toast("Passwords do not match.", "error");
    }

    const d = window.db;
    const u = window.currentUser;
    if (!u) return;

    u.name = name;
    u.email = email;
    u.phone = phone;
    u.mobile = phone;
    if (window._adminTempPhoto !== null) {
      u.photo = window._adminTempPhoto;
    }
    if (newPass) {
      u.password = newPass;
    }

    // Sync in db.users
    const userIdx = (d.users || []).findIndex(x => String(x.id) === String(u.id) || String(x.email).toLowerCase() === email);
    if (userIdx >= 0) {
      d.users[userIdx] = { ...d.users[userIdx], ...u };
    }

    localStorage.setItem("sl_user", JSON.stringify(u));
    localStorage.setItem("munvarCurrentUser", JSON.stringify(u));

    // Update topbar UI
    const topName = document.getElementById("topName");
    if (topName) topName.textContent = name;
    if (typeof window.updateTopAvatar === "function") window.updateTopAvatar();

    try {
      if (typeof window.saveDB === "function") await window.saveDB(true);
      window.addAudit(`Admin profile updated for ${name} (${email})`);
      window.toast("Admin profile updated successfully!", "success");
      window._adminTempPhoto = null;
      window.renderAdminAccountPage();
    } catch (err) {
      console.error("Save profile error:", err);
      window.toast("Saved locally. Could not sync to cloud.", "info");
    }
  };

  window.handleCreateAccountRoleChange = function (role) {
    const desc = document.getElementById("createAccRoleDesc");
    const staffAdmin = document.getElementById("staffAdminFields");
    const teacher = document.getElementById("teacherFields");
    const student = document.getElementById("studentFields");

    if (staffAdmin) staffAdmin.style.display = (role === "admin" || role === "staff") ? "block" : "none";
    if (teacher) teacher.style.display = role === "teacher" ? "block" : "none";
    if (student) student.style.display = role === "student" ? "block" : "none";

    if (desc) {
      if (role === "admin") desc.textContent = "Full administrative access across all library settings, database and reports.";
      else if (role === "staff") desc.textContent = "Staff members can circulate books, collect dues and manage records.";
      else if (role === "teacher") desc.textContent = "Faculty accounts have higher borrowing limits and priority book requests.";
      else if (role === "student") desc.textContent = "Students can browse the catalog, view digital ID, and borrow books.";
    }
  };

  window.generateRandomPassword = function () {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%";
    let pass = "";
    for (let i = 0; i < 10; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const input = document.getElementById("createAccPass");
    if (input) {
      input.value = pass;
      window.toast("Strong password generated!", "info");
    }
  };

  window.submitCreateAccount = async function (e) {
    if (e && e.preventDefault) e.preventDefault();
    const role = document.getElementById("createAccRole")?.value || "staff";
    const name = document.getElementById("createAccName")?.value.trim();
    const email = document.getElementById("createAccEmail")?.value.trim().toLowerCase();
    const phone = document.getElementById("createAccPhone")?.value.trim();
    const password = document.getElementById("createAccPass")?.value.trim();

    if (!name || !email || !phone || !password) {
      return window.toast("Please fill in all required fields.", "error");
    }
    if (password.length < 6) {
      return window.toast("Password must be at least 6 characters.", "error");
    }

    const d = window.db;
    d.users = Array.isArray(d.users) ? d.users : [];
    d.students = Array.isArray(d.students) ? d.students : [];

    // Check duplicate email
    if (d.users.some(u => String(u.email).toLowerCase() === email)) {
      return window.toast(`An account with email "${email}" already exists.`, "error");
    }

    const userId = Date.now();
    const newUser = {
      id: userId,
      name,
      email,
      password,
      role,
      phone,
      mobile: phone,
      active: true,
      createdAt: new Date().toISOString()
    };

    if (role === "teacher") {
      const teacherId = document.getElementById("createAccTeacherId")?.value.trim() || `FAC-${Math.floor(100 + Math.random() * 900)}`;
      const department = document.getElementById("createAccTeacherDept")?.value || ADMIN_DEPARTMENTS[0];
      const designation = document.getElementById("createAccDesignation")?.value.trim() || "Assistant Professor";
      newUser.teacherId = teacherId;
      newUser.department = department;
      newUser.designation = designation;
    } else if (role === "student") {
      const studentId = document.getElementById("createAccStudentId")?.value.trim() || `STU-${Date.now().toString().slice(-4)}`;
      const department = document.getElementById("createAccStudentDept")?.value || ADMIN_DEPARTMENTS[0];
      const semester = document.getElementById("createAccSemester")?.value || "Semester 1";
      newUser.studentId = studentId;
      newUser.department = department;
      newUser.semester = semester;

      // Add student record to db.students
      const newStudent = {
        id: Math.max(100, ...d.students.map(s => Number(s.id) || 0)) + 1,
        studentId,
        name,
        email,
        phone,
        department,
        semester,
        joined: new Date().toISOString().slice(0, 10),
        status: "Active"
      };
      d.students.push(newStudent);
    } else {
      const staffId = document.getElementById("createAccStaffId")?.value.trim() || `STF-${Math.floor(10 + Math.random() * 90)}`;
      newUser.staffId = staffId;
    }

    d.users.push(newUser);

    try {
      if (typeof window.saveDB === "function") await window.saveDB(true);
      window.addAudit(`Created new ${role} account: ${name} (${email})`);
      pushSmartNotification("admin", "admin", "Account Created", `Admin created new ${role} account for ${name} (${email}).`);
      window.toast(`Account created successfully for ${name} (${role.toUpperCase()})!`, "success");
      window.switchAdminAccountTab("users");
    } catch (err) {
      console.error("Account creation sync error:", err);
      window.toast("Account created locally. Cloud sync failed.", "info");
      window.switchAdminAccountTab("users");
    }
  };

  window.toggleAdminQrModeView = function (mode) {
    const wrap = document.getElementById("adminCustomQrWrap");
    if (wrap) wrap.style.display = mode === "custom" ? "block" : "none";
  };

  window.handleAdminCustomQrUpload = function (event) {
    const file = event.target.files?.[0];
    if (!file) return;
    compressImageToDataUrl(file, 400, 400, 0.9, (dataUrl) => {
      if (dataUrl) {
        window._adminTempCustomQr = dataUrl;
        const thumb = document.getElementById("adminCustomQrThumb");
        if (thumb) thumb.innerHTML = `<img src="${dataUrl}" alt="Custom QR">`;
        window.toast("Custom QR image uploaded. Press 'Save Payment Phone & QR Settings' to apply.", "info");
      }
    });
  };

  window.clearAdminCustomQr = function () {
    window._adminTempCustomQr = "";
    const thumb = document.getElementById("adminCustomQrThumb");
    if (thumb) thumb.innerHTML = '<span class="muted" style="font-size:11px;">No image</span>';
    window.toast("Custom QR cleared.", "info");
  };

  window.saveAdminPaymentConfig = async function (e) {
    if (e && e.preventDefault) e.preventDefault();
    const upiId = document.getElementById("adminUpiVpa")?.value.trim();
    const payeeName = document.getElementById("adminPayeeName")?.value.trim();
    const phone = document.getElementById("adminPaymentPhone")?.value.trim();
    const qrMode = document.getElementById("adminQrMode")?.value || "dynamic";
    const customQrUrl = window._adminTempCustomQr !== null ? window._adminTempCustomQr : (window.db.settings?.upi?.customQrUrl || "");

    if (!upiId || !payeeName || !phone) {
      return window.toast("Please fill in UPI ID, Payee Name and Payment Phone.", "error");
    }

    const d = window.db;
    d.settings = d.settings || {};
    d.settings.upi = {
      upiId,
      payeeName,
      phone,
      qrMode,
      customQrUrl
    };

    try {
      if (typeof window.saveDB === "function") await window.saveDB(true);
      window.addAudit(`Updated library UPI payment settings (Phone: ${phone}, UPI ID: ${upiId})`);
      window.toast("Payment Phone Number & QR Code updated successfully!", "success");
      window._adminTempCustomQr = null;
      window.renderAdminAccountPage();
    } catch (err) {
      console.error("Save payment config error:", err);
      window.toast("Payment settings saved locally.", "info");
    }
  };

  window.renderAdminUserRows = function (users) {
    if (!users.length) {
      return `<tr><td colspan="7" class="empty">No registered user accounts found.</td></tr>`;
    }
    return users.map(u => {
      const role = String(u.role || "staff").toLowerCase();
      const roleBadge = role === "admin" ? "purple" : role === "staff" ? "blue" : role === "teacher" ? "orange" : "green";
      const code = u.studentId || u.teacherId || u.staffId || u.id || "—";
      const dept = u.department ? `${u.department} ${u.semester ? `(${u.semester})` : ''}` : "General";
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="avatar small" style="${u.photo ? `background:url('${u.photo}') center/cover;` : ''}">
                ${u.photo ? '' : escapeHtml((u.name || '?')[0].toUpperCase())}
              </div>
              <div>
                <b>${escapeHtml(u.name || 'Unnamed')}</b>
                <div class="muted" style="font-size:11px;">${escapeHtml(u.email || '')}</div>
              </div>
            </div>
          </td>
          <td><span class="badge ${roleBadge}">${role.toUpperCase()}</span></td>
          <td><b>${escapeHtml(code)}</b></td>
          <td>${escapeHtml(u.phone || u.mobile || '—')}</td>
          <td>${escapeHtml(dept)}</td>
          <td><span class="badge green">Active</span></td>
          <td>
            <div class="row-actions">
              <button class="btn-sm" type="button" onclick="window.openEditUserModal('${u.id}')">Edit</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  };

  window.filterAdminUsersList = function () {
    const roleFilter = document.getElementById("adminUserRoleFilter")?.value || "all";
    const query = (document.getElementById("adminUserSearchInput")?.value || "").trim().toLowerCase();
    const allUsers = window.db.users || [];

    const filtered = allUsers.filter(u => {
      const roleMatch = roleFilter === "all" || String(u.role).toLowerCase() === roleFilter;
      const text = `${u.name || ''} ${u.email || ''} ${u.studentId || ''} ${u.teacherId || ''} ${u.staffId || ''} ${u.phone || ''} ${u.department || ''}`.toLowerCase();
      const queryMatch = !query || text.includes(query);
      return roleMatch && queryMatch;
    });

    const body = document.getElementById("adminUsersTableBody");
    if (body) body.innerHTML = window.renderAdminUserRows(filtered);
  };

  window.openEditUserModal = function (userId) {
    const u = (window.db.users || []).find(x => String(x.id) === String(userId));
    if (!u) return window.toast("User not found", "error");

    const modalHtml = `
      <h2>Edit User Account</h2>
      <p class="muted">Update details for <b>${escapeHtml(u.name)}</b> (${escapeHtml(u.email)})</p>
      <form id="editUserForm" onsubmit="window.saveEditedUser('${u.id}', event)">
        <div class="form-field">
          <label>Full Name</label>
          <input id="editUserName" value="${escapeHtml(u.name || '')}" required>
        </div>
        <div class="form-field" style="margin-top:10px;">
          <label>Email Address</label>
          <input id="editUserEmail" type="email" value="${escapeHtml(u.email || '')}" required>
        </div>
        <div class="form-field" style="margin-top:10px;">
          <label>Mobile Number</label>
          <input id="editUserPhone" type="tel" value="${escapeHtml(u.phone || u.mobile || '')}" required>
        </div>
        ${u.department !== undefined ? `
          <div class="form-field" style="margin-top:10px;">
            <label>Department</label>
            <select id="editUserDept">
              ${ADMIN_DEPARTMENTS.map(d => `<option value="${escapeHtml(d)}" ${u.department === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join("")}
            </select>
          </div>
        ` : ''}
        ${u.semester !== undefined ? `
          <div class="form-field" style="margin-top:10px;">
            <label>Semester</label>
            <select id="editUserSem">
              ${[1,2,3,4,5,6,7,8].map(s => `<option value="Semester ${s}" ${u.semester === `Semester ${s}` ? 'selected' : ''}>Semester ${s}</option>`).join("")}
            </select>
          </div>
        ` : ''}
        <div class="form-field" style="margin-top:10px;">
          <label>Reset Password (optional)</label>
          <input id="editUserPass" type="password" placeholder="Leave empty to keep existing password">
        </div>
        <div class="form-actions" style="margin-top:20px;">
          <button type="button" class="ghost" onclick="window.closeModal()">Cancel</button>
          <button type="submit" class="primary">Save Changes</button>
        </div>
      </form>
    `;
    window.modal(modalHtml);
  };

  window.saveEditedUser = async function (userId, e) {
    if (e && e.preventDefault) e.preventDefault();
    const u = (window.db.users || []).find(x => String(x.id) === String(userId));
    if (!u) return window.toast("User not found", "error");

    const name = document.getElementById("editUserName")?.value.trim();
    const email = document.getElementById("editUserEmail")?.value.trim().toLowerCase();
    const phone = document.getElementById("editUserPhone")?.value.trim();
    const dept = document.getElementById("editUserDept")?.value;
    const sem = document.getElementById("editUserSem")?.value;
    const pass = document.getElementById("editUserPass")?.value.trim();

    if (!name || !email || !phone) return window.toast("Please fill in all required fields.", "error");

    u.name = name;
    u.email = email;
    u.phone = phone;
    u.mobile = phone;
    if (dept !== undefined) u.department = dept;
    if (sem !== undefined) u.semester = sem;
    if (pass) u.password = pass;

    // If student, also update db.students
    if (u.studentId) {
      const s = (window.db.students || []).find(x => String(x.studentId) === String(u.studentId) || String(x.id) === String(u.id));
      if (s) {
        s.name = name;
        s.email = email;
        s.phone = phone;
        if (dept !== undefined) s.department = dept;
        if (sem !== undefined) s.semester = sem;
      }
    }

    try {
      if (typeof window.saveDB === "function") await window.saveDB(true);
      window.addAudit(`Admin updated account details for ${name} (${email})`);
      window.toast("User account updated successfully!", "success");
      window.closeModal();
      window.renderAdminAccountPage();
    } catch (err) {
      console.error("Save edited user error:", err);
      window.toast("Account updated locally.", "info");
      window.closeModal();
      window.renderAdminAccountPage();
    }
  };

  /* --------------------------------------------------------------------------
     16. NAVIGATION & ROUTING INTEGRATION
     -------------------------------------------------------------------------- */

  function injectFloatingAiButton() {
    const app = document.getElementById("app");
    const signedIn = Boolean(window.currentUser) && app && !app.classList.contains("hidden");
    const existing = document.getElementById("aiFloatingBtn");
    if (!signedIn) {
      existing?.remove();
      document.getElementById("aiChatWindow")?.remove();
      return;
    }
    if (existing) return;
    const btn = document.createElement("button");
    btn.id = "aiFloatingBtn";
    btn.className = "ai-floating-btn";
    btn.title = "Ask SmartLib AI Assistant";
    btn.onclick = window.toggleLibraryAI;
    btn.innerHTML = `<span class="ai-pulse"></span> 🤖 <span>Ask AI</span>`;
    document.body.appendChild(btn);
  }
  window.syncLibraryAssistantButton = injectFloatingAiButton;

  function patchNavigation() {
    // Hook both window.buildNav and window.v24BuildNav so smart items are PERMANENT
    const hookFn = function (originalFn) {
      return function () {
        if (typeof originalFn === "function") {
          originalFn();
        }
        injectFloatingAiButton();

        if (!window.currentUser) return;
        const navEl = document.getElementById("nav");
        if (!navEl) return;

        const role = window.currentUser.role;
        const isStudent = role === "student";
        const isTeacher = role === "teacher";
        const isAdmin = ["admin", "staff", "librarian"].includes(role);

        // Locate or create "Smart Campus" group
        let smartGroup = Array.from(navEl.querySelectorAll(".nav-group")).find(g =>
          g.querySelector(".nav-group-label")?.textContent.includes("Smart") ||
          g.querySelector(".nav-group-label")?.textContent.includes("Academic")
        );

        if (!smartGroup) {
          smartGroup = document.createElement("div");
          smartGroup.className = "nav-group";
          smartGroup.innerHTML = `<div class="nav-group-label">Smart Campus</div>`;
          navEl.appendChild(smartGroup);
        }

        // Add Syllabus Hub
        if (!smartGroup.querySelector('button[data-page="syllabus-hub"]')) {
          const btn = document.createElement("button");
          btn.className = "nav-item";
          btn.dataset.page = "syllabus-hub";
          btn.innerHTML = `<span>📖</span>Syllabus Hub`;
          btn.onclick = () => {
            window.route("syllabus-hub");
            document.getElementById("sidebar")?.classList.remove("open");
            document.getElementById("sidebarOverlay")?.classList.remove("show");
          };
          smartGroup.appendChild(btn);
        }

        // Add Reading Room / Seat Booking
        if (!smartGroup.querySelector('button[data-page="reading-room"]')) {
          const btn = document.createElement("button");
          btn.className = "nav-item";
          btn.dataset.page = "reading-room";
          btn.innerHTML = `<span>💺</span>Reading Room Desks`;
          btn.onclick = () => {
            window.route("reading-room");
            document.getElementById("sidebar")?.classList.remove("open");
            document.getElementById("sidebarOverlay")?.classList.remove("show");
          };
          smartGroup.appendChild(btn);
        }

        // Admin specific smart tools
        if (isAdmin) {
          if (!smartGroup.querySelector('button[data-page="book-wishlist"]')) {
            const btn = document.createElement("button");
            btn.className = "nav-item";
            btn.dataset.page = "book-wishlist";
            btn.innerHTML = `<span>📝</span>Purchase Wishlist`;
            btn.onclick = () => {
              window.route("book-wishlist");
              document.getElementById("sidebar")?.classList.remove("open");
              document.getElementById("sidebarOverlay")?.classList.remove("show");
            };
            smartGroup.appendChild(btn);
          }

          if (!smartGroup.querySelector('button[data-page="shelf-audit"]')) {
            const btn = document.createElement("button");
            btn.className = "nav-item";
            btn.dataset.page = "shelf-audit";
            btn.innerHTML = `<span>🔍</span>Shelf Audit Mode`;
            btn.onclick = () => {
              window.openShelfAuditModal();
              document.getElementById("sidebar")?.classList.remove("open");
              document.getElementById("sidebarOverlay")?.classList.remove("show");
            };
            smartGroup.appendChild(btn);
          }

          if (!navEl.querySelector('button[data-page="admin-account"]')) {
            const btn = document.createElement("button");
            btn.className = "nav-item";
            btn.dataset.page = "admin-account";
            btn.innerHTML = `<span>👤</span>Admin Profile & Gateway`;
            btn.onclick = () => {
              window.route("admin-account");
              document.getElementById("sidebar")?.classList.remove("open");
              document.getElementById("sidebarOverlay")?.classList.remove("show");
            };
            smartGroup.appendChild(btn);
          }
        }
      };
    };

    window.buildNav = hookFn(window.buildNav);
    window.v24BuildNav = hookFn(window.v24BuildNav);
  }

  function patchRouting() {
    const originalRoute = window.route;
    window.route = function (page) {
      injectFloatingAiButton();
      document.body.classList.toggle("notifications-page-active", page === "notifications");
      if (page === "notifications") {
        document.getElementById("aiChatWindow")?.classList.add("hidden");
      }
      window.playUiSound("click");
      document.getElementById("sidebar")?.classList.remove("open");
      document.getElementById("sidebarOverlay")?.classList.remove("show");
      document.querySelectorAll(".nav-item[data-page]").forEach(item => {
        item.classList.toggle("active", item.dataset.page === page);
      });

      if (page === "syllabus-hub") {
        window.renderSyllabusHubPage();
        document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (page === "reading-room") {
        window.renderReadingRoomPage();
        document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (page === "book-wishlist") {
        window.renderWishlistPage();
        document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (page === "notifications") {
        window.renderSmartNotificationsPage();
        document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (page === "admin-account" || (page === "account" && ["admin", "staff", "librarian"].includes(String(window.currentUser?.role).toLowerCase()))) {
        window.renderAdminAccountPage();
        document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (page === "issue") {
        if (typeof window.circulationPage === "function") window.circulationPage();
        else if (typeof window.issuePage === "function") window.issuePage();
        document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
        enhancePageContext("issue");
        return;
      }
      if (page === "due") {
        if (typeof window.professionalDuePage === "function") window.professionalDuePage();
        else if (typeof window.duePage === "function") window.duePage();
        document.scrollingElement?.scrollTo({ top: 0, behavior: "smooth" });
        enhancePageContext("due");
        return;
      }

      // Fallback to existing routing
      if (typeof originalRoute === 'function') {
        originalRoute(page);
      }

      // Inject contextual buttons based on page
      enhancePageContext(page);
    };
  }

  function enhancePageContext(page) {
    const content = document.getElementById("content");
    if (!content) return;

    // A. "My Books" enhancements (Renewal button & UPI pay)
    if (page === "my-books") {
      const rows = content.querySelectorAll("table.data-table tbody tr");
      const d = window.db;
      rows.forEach(tr => {
        const titleEl = tr.querySelector("b");
        if (!titleEl) return;
        const bookTitle = titleEl.textContent.trim();
        const b = (d.books || []).find(x => x.title === bookTitle);
        const l = b ? (d.loans || []).find(loan => Number(loan.bookId) === Number(b.id) && loan.status !== "Returned") : null;

        if (l && !tr.querySelector(".renew-action-btn")) {
          const actionTd = tr.querySelector("td:last-child") || tr.appendChild(document.createElement("td"));
          const btn = document.createElement("button");
          btn.className = "btn-sm ghost renew-action-btn";
          btn.style.marginLeft = "6px";
          btn.textContent = `🔄 Renew (+7d)`;
          btn.onclick = (e) => { e.stopPropagation(); window.renewBookLoan(l.id); };
          actionTd.appendChild(btn);
        }
      });
    }

    // B. "My Account" enhancements (Digital ID Card & No-Dues & UPI Pay)
    if (page === "account") {
      const panel = content.querySelector(".panel");
      if (panel && !panel.querySelector("#smartAccountActions")) {
        const actDiv = document.createElement("div");
        actDiv.id = "smartAccountActions";
        actDiv.style.marginTop = "20px";
        actDiv.style.paddingTop = "16px";
        actDiv.style.borderTop = "1px solid var(--line)";
        actDiv.innerHTML = `
          <h4 style="margin:0 0 10px;">Smart Digital Credentials</h4>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="primary" onclick="openDigitalIdCard()">🪪 View Digital Library ID Card</button>
            <button class="ghost" onclick="openNoDuesModal()">📄 Library No-Dues Clearance</button>
            <button class="ghost" onclick="openUpiPaymentModal()">📱 Settle Fine via UPI</button>
          </div>
        `;
        panel.appendChild(actDiv);
      }
    }

    // C. Student Fine Summary panel (inject UPI button right next to balance)
    const fineSummary = content.querySelector(".student-fine-summary");
    if (fineSummary && !fineSummary.querySelector(".upi-fine-trigger-btn")) {
      const head = fineSummary.querySelector(".panel-head");
      if (head) {
        const payBtn = document.createElement("button");
        payBtn.className = "btn-sm primary upi-fine-trigger-btn";
        payBtn.style.marginLeft = "10px";
        payBtn.textContent = "📱 Pay via UPI";
        payBtn.onclick = () => window.openUpiPaymentModal();
        head.appendChild(payBtn);
      }
    }

    // D. "Book Catalog" enhancements (Student Reviews & Star Ratings)
    if (page === "catalog" || page === "books") {
      const head = content.querySelector(".page-head .actions");
      if (head && !head.querySelector("#suggestBookHeadBtn")) {
        const btn = document.createElement("button");
        btn.id = "suggestBookHeadBtn";
        btn.className = "ghost";
        btn.textContent = "💡 Suggest Book Purchase";
        btn.onclick = () => window.openSuggestBookModal();
        head.appendChild(btn);
      }

      // Add reviews button to catalog items
      const catalogRows = content.querySelectorAll(".catalog-row:not(.catalog-head)");
      catalogRows.forEach(row => {
        const titleEl = row.querySelector(".catalog-book b");
        if (!titleEl) return;
        const title = titleEl.textContent.trim();
        const b = (window.db.books || []).find(x => x.title === title);
        if (b && !row.querySelector(".review-trigger-btn")) {
          const reviewBtn = document.createElement("button");
          reviewBtn.className = "btn-sm ghost review-trigger-btn";
          reviewBtn.style.marginTop = "6px";
          reviewBtn.innerHTML = `⭐ Reviews & Rating`;
          reviewBtn.onclick = (e) => { e.stopPropagation(); window.openBookReviewsModal(b.id); };
          row.querySelector(".catalog-book")?.appendChild(reviewBtn);
        }
      });
    }

    // E. "Students" directory enhancements (Print ID card in row actions)
    if (page === "students") {
      const studentRows = content.querySelectorAll("table.data-table tbody tr");
      studentRows.forEach(tr => {
        const idCell = tr.querySelector("td:first-child b");
        if (!idCell) return;
        const stuId = idCell.textContent.trim();
        const actionWrap = tr.querySelector(".row-actions");
        if (actionWrap && !actionWrap.querySelector(".card-print-btn")) {
          const btn = document.createElement("button");
          btn.className = "btn-sm ghost card-print-btn";
          btn.textContent = "🪪 ID Card";
          btn.onclick = () => window.openDigitalIdCard(stuId);
          actionWrap.appendChild(btn);
        }
      });
    }

    // F. "Due & Fines" enhancements (UPI Dynamic Settings quick button)
    if (page === "due") {
      const head = content.querySelector(".page-head .actions") || content.querySelector(".v8-head .actions");
      if (head && !head.querySelector("#adminUpiConfigHeadBtn")) {
        const btn = document.createElement("button");
        btn.id = "adminUpiConfigHeadBtn";
        btn.className = "primary";
        btn.innerHTML = "📱 Dynamic UPI & QR";
        btn.onclick = () => window.openAdminUpiConfigModal();
        head.insertBefore(btn, head.firstChild);
      }
    }
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m]));
  }

  /* --------------------------------------------------------------------------
     17. GLOBAL KEYBOARD & TOPBAR HOOKS
     -------------------------------------------------------------------------- */
  function setupKeyboardAndSearchHooks() {
    // Intercept Ctrl+K or Cmd+K
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopPropagation();
        window.openCommandPalette();
      }
    }, true);

    // Wire #globalSearchTrigger to open Command Palette
    const trigger = document.getElementById("globalSearchTrigger");
    if (trigger) {
      trigger.onclick = (e) => {
        e.preventDefault();
        window.openCommandPalette();
      };
    }

    const searchInput = document.getElementById("globalSearch");
    if (searchInput) {
      searchInput.onfocus = (e) => {
        e.preventDefault();
        searchInput.blur();
        window.openCommandPalette();
      };
    }

    // Wire #soundBtn in topbar
    const soundBtn = document.getElementById("soundBtn");
    if (soundBtn) {
      soundBtn.onclick = window.toggleSoundEffects;
      soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
    }

    // Wire #notifBtn in topbar to toggle dropdown
    const notifBtn = document.getElementById("notifBtn");
    if (notifBtn) {
      notifBtn.onclick = window.toggleNotificationDropdown;
    }

    // Wire .user-mini in topbar to open account page
    const userMini = document.querySelector(".user-mini");
    if (userMini) {
      userMini.style.cursor = "pointer";
      userMini.title = "View Account Profile";
      userMini.onclick = (e) => {
        e.preventDefault();
        const role = String(window.currentUser?.role || "").toLowerCase();
        if (["admin", "staff", "librarian"].includes(role)) {
          window.route("admin-account");
        } else {
          window.route("account");
        }
      };
    }
  }

  /* --------------------------------------------------------------------------
     18. BOOTSTRAP SMART SUITE
     -------------------------------------------------------------------------- */
  function initSmartSuite() {
    ensureSmartData();
    injectFloatingAiButton();
    patchNavigation();
    patchRouting();
    setupKeyboardAndSearchHooks();
    setupCrossRoleNotificationHooks();
    window.refreshNotificationBadge();

    // If a session is already active, refresh navigation & badge
    if (window.currentUser) {
      if (typeof window.buildNav === 'function') window.buildNav();
      setupCrossRoleNotificationHooks();
      window.refreshNotificationBadge();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSmartSuite);
  } else {
    initSmartSuite();
  }

})();
