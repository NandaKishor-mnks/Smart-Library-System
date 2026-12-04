/* Smart Library Firebase Bridge */
(function () {
  'use strict';

  const cloudReady = () =>
    !!(window.firebaseAuth && window.firebaseDb);
  let cloudStateUnsubscribe = null;

  const safeToast = (message, type) => {
    if (typeof window.toast === 'function') {
      window.toast(message, type);
    }
  };

  const localUser = (email) => {
    const source = typeof window.getLibraryDB === 'function'
      ? window.getLibraryDB()
      : window.db;
    const users = Array.isArray(source?.users) ? source.users : [];

    return users.find(
      u =>
        String(u.email || '').trim().toLowerCase() ===
        String(email || '').trim().toLowerCase()
    );
  };

  const localPass = (email, password) => {
    const user = localUser(email);

    return user &&
      String(user.password || '') === String(password || '')
      ? user
      : null;
  };

  const passwordFreeDatabase = database => ({
    ...database,
    users: (database.users || []).map(({ password, ...user }) => user)
  });

  const isCredentialFailure = error =>
    [
      'auth/invalid-credential',
      'auth/invalid-login-credentials',
      'auth/user-not-found',
      'auth/wrong-password',
      'auth/invalid-email',
      'auth/user-disabled',
      'auth/email-already-in-use'
    ].includes(error?.code);

  /* ---------------------------------------------------------
     FIRESTORE SYNC
  --------------------------------------------------------- */

  async function syncCollection(collectionName, items) {
    if (!cloudReady() || !Array.isArray(items)) return;

    const collection = window.firebaseDb.collection(collectionName);

    for (const item of items) {
      if (!item) continue;

      const clean = { ...item };

      /* Never store passwords in Firestore */
      delete clean.password;

      const id =
        clean.id ||
        clean.uid ||
        clean.email ||
        clean.rollNo ||
        clean.bookId;

      if (!id) continue;

      try {
        await collection.doc(String(id)).set(
          {
            ...clean,
            updatedAt:
              window.firebase.firestore.FieldValue.serverTimestamp()
          },
          { merge: true }
        );
      } catch (error) {
        console.warn(
          `Firebase sync failed for ${collectionName}:`,
          error
        );
      }
    }
  }

  async function syncDatabaseToFirebase() {
    if (!cloudReady() || !window.db) return;

    try {
      const db = typeof window.getLibraryDB === 'function'
        ? window.getLibraryDB()
        : window.db;

      /* Users → students / teachers */
      if (Array.isArray(db.users)) {
        const students = db.users.filter(
          u =>
            String(u.role || '').toLowerCase() === 'student'
        );

        const teachers = db.users.filter(
          u => {
            const role = String(u.role || '').toLowerCase();

            return (
              role === 'teacher' ||
              role === 'faculty'
            );
          }
        );

        const admins = db.users.filter(
          u =>
            ['admin', 'librarian'].includes(
              String(u.role || '').toLowerCase()
            )
        );

        await syncCollection('students', students);
        await syncCollection('teachers', teachers);
        await syncCollection('admins', admins);
      }

      /* Common library data */
      await syncCollection(
        'books',
        db.books || []
      );

      await syncCollection(
        'borrowings',
        db.borrowings ||
        db.loans ||
        db.transactions ||
        []
      );

      await syncCollection(
        'reservations',
        db.reservations || []
      );

      await syncCollection(
        'notifications',
        db.notifications || []
      );

      await syncCollection(
        'academicSchedules',
        db.academicSchedules ||
        db.academicSchedule ||
        []
      );

      console.log('Firebase: database sync completed');

    } catch (error) {
      console.warn(
        'Firebase database sync skipped:',
        error
      );
    }
  }

  /* ---------------------------------------------------------
     DATABASE SAVING

     script.js now writes the complete database directly to
     Firestore at library/state. No second save wrapper is needed.
  --------------------------------------------------------- */

  /* ---------------------------------------------------------
     OPEN USER
  --------------------------------------------------------- */

  function openWithUser(user) {

    if (!user) return false;

    window.currentUser = {
      ...user,
      role:
        user.role === 'librarian'
          ? 'admin'
          : user.role
    };

    localStorage.setItem(
      'munvarCurrentUser',
      JSON.stringify(window.currentUser)
    );

    if (typeof window.addAudit === 'function') {
      window.addAudit('Logged in via Firebase');
    }

    if (typeof window.showApp === 'function') {
      window.showApp();
    }

    return true;
  }

  /* ---------------------------------------------------------
     LOAD CLOUD STATE AFTER FIREBASE AUTHENTICATION

     Firestore rules commonly require an authenticated user.
     The first version tried to read library/state before login,
     which can fail on a new phone/browser. We therefore load the
     authoritative cloud database immediately after Firebase login.
  --------------------------------------------------------- */

  async function loadCloudStateAfterAuth() {
    if (!cloudReady()) {
      throw new Error('Firebase is not initialized.');
    }

    if (!window.firebaseAuth.currentUser) {
      throw new Error('Firebase authentication is not active.');
    }

    try {
      const snapshot = await window.firebaseDb
        .collection('library')
        .doc('state')
        .get({ source: 'server' });

      if (!snapshot.exists || !snapshot.data()?.data) {
        throw new Error('Firestore document library/state was not found.');
      }

      const cloud = snapshot.data().data;

      if (!Array.isArray(cloud.users) || !Array.isArray(cloud.books)) {
        throw new Error('Firestore library/state contains an invalid database structure.');
      }

      if (typeof window.setLibraryDB === 'function') {
        window.setLibraryDB(cloud);
      } else {
        window.db = cloud;
      }

      if (!cloudStateUnsubscribe) {
        cloudStateUnsubscribe = window.firebaseDb
          .collection('library')
          .doc('state')
          .onSnapshot(snapshot => {
            if (!snapshot.exists || !snapshot.data()?.data) return;
            const updated = snapshot.data().data;
            if (!Array.isArray(updated.users) || !Array.isArray(updated.books)) {
              console.error('Firestore live library update has an invalid database structure.');
              return;
            }
            const previousReservations = window.getLibraryDB?.()?.reservations || [];
            const reservationsChanged =
              JSON.stringify(previousReservations) !== JSON.stringify(updated.reservations || []);
            if (typeof window.setLibraryDB === 'function') {
              window.setLibraryDB(updated);
            } else {
              window.db = updated;
            }
            window.refreshNotifCount?.();
            window.refreshNotificationBadge?.();
            window.refreshNotificationViews?.();
            window.refreshReservationViews?.({ reservationsChanged });
            if (document.querySelector(".nav-item.active[data-page='notifications']")) {
              window.renderSmartNotificationsPage?.();
            }
          }, error => {
            console.error('Firestore live library subscription failed:', error);
            cloudStateUnsubscribe = null;
          });
      }

      console.log('Firebase: authoritative library database loaded after login');
      return cloud;
    } catch (error) {
      console.error('Firebase cloud database load after login failed:', error);
      throw error;
    }
  }

  /* ---------------------------------------------------------
     FIREBASE LOGIN
  --------------------------------------------------------- */

  async function firebaseLogin(email, password) {
    if (!cloudReady()) return false;

    try {
      // Capture the legacy/local profile BEFORE loading cloud state.
      // loadCloudStateAfterAuth() replaces window.db with Firestore data, so
      // looking up the old profile afterwards can incorrectly return null.
      const legacyBeforeCloud = localPass(email, password) || localUser(email);

      let credential;
      try {
        credential = await window.firebaseAuth.signInWithEmailAndPassword(email, password);
      } catch (authError) {
        // Older versions of Smart Library created users only in localStorage.
        // If this is one of those legacy accounts AND the supplied password
        // matches the local record, provision the same account in Firebase Auth.
        // This converts the old account to a real cloud-authenticated account.
        if (authError?.code === 'auth/invalid-credential' || authError?.code === 'auth/user-not-found') {
          const legacy = localPass(email, password);
          if (legacy) {
            try {
              credential = await window.firebaseAuth.createUserWithEmailAndPassword(email, password);
            } catch (createError) {
              // If the email already exists, the password simply does not match
              // Firebase. Never overwrite or reset an existing account here.
              if (createError?.code === 'auth/email-already-in-use') {
                throw authError;
              }
              throw createError;
            }
          } else {
            throw authError;
          }
        } else {
          throw authError;
        }
      }

      // Authentication succeeded. Do NOT fall back to localStorage if the
      // Firestore read fails; doing so could display stale phone data and then
      // overwrite the cloud database with that stale data.
      let cloud;
      try {
        cloud = await loadCloudStateAfterAuth();
      } catch (cloudError) {
        // A newly provisioned legacy account may not have a cloud state yet.
        // Seed library/state from the current library DB once, then reload it.
        const localDb = typeof window.getLibraryDB === 'function' ? window.getLibraryDB() : window.db;
        if (localDb && Array.isArray(localDb.users) && Array.isArray(localDb.books)) {
          await window.firebaseDb.collection('library').doc('state').set({
            data: passwordFreeDatabase(localDb),
            updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: false });
          cloud = await loadCloudStateAfterAuth();
        } else {
          throw cloudError;
        }
      }
      const cloudUser = cloud.users.find(
        u => String(u.email || '').trim().toLowerCase() === String(email).trim().toLowerCase()
      );

      if (!cloudUser) {
        // IMPORTANT: library/state is the authoritative database, but an older
        // cloud copy can pre-date a newly registered account. Recover the user
        // from the browser copy first, then from the separate students collection.
        let legacy = legacyBeforeCloud;

        // If the browser copy was already replaced by an older cloud state,
        // recover the student profile directly from Firestore.
        if (!legacy) {
          try {
            const studentSnap = await window.firebaseDb.collection('students')
              .where('email', '==', String(email).trim().toLowerCase())
              .limit(1).get();
            if (!studentSnap.empty) {
              const student = studentSnap.docs[0].data();
              legacy = {
                id: student.id || student.studentId || credential.user.uid,
                email: student.email || email,
                role: 'student',
                name: student.name || credential.user.displayName || email.split('@')[0],
                studentId: student.studentId || student.id || credential.user.uid,
                department: student.department || '',
                semester: student.semester || '',
                mobile: student.mobile || '',
                active: true
              };
            }
          } catch (lookupError) {
            console.warn('Firebase student profile lookup failed:', lookupError);
          }
        }

        if (!legacy) {
          throw new Error('Firebase login succeeded, but no library profile was found for this email. Create the student account again from this version so it is registered in Firebase and library/state.');
        }

        // Link the authenticated Firebase UID to the library profile.
        const linkedUser = { ...legacy, uid: credential.user.uid, email };
        delete linkedUser.password;
        cloud.users = Array.isArray(cloud.users) ? cloud.users : [];
        cloud.users.push(linkedUser);

        await window.firebaseDb.collection('library').doc('state').set({
          data: passwordFreeDatabase(cloud),
          updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        // Keep the in-memory DB consistent with what was just saved.
        if (typeof window.setLibraryDB === 'function') window.setLibraryDB(cloud);
      }

      const finalUser = cloud.users.find(
        u => String(u.email || '').trim().toLowerCase() === String(email).trim().toLowerCase()
      );

      openWithUser({
        ...finalUser,
        uid: credential.user.uid,
        id: finalUser.id ?? credential.user.uid
      });

      // Keep the separate Firebase collections in sync after the authoritative
      // state has been loaded. The main database remains library/state.
      await syncDatabaseToFirebase();
      return true;

    } catch (error) {
      if (isCredentialFailure(error)) {
        console.warn('Firebase sign-in rejected the supplied credentials.');
      } else {
        console.error('Firebase login/cloud load failed.');
      }
      safeToast(
        isCredentialFailure(error)
          ? 'Enter correct email or password.'
          : 'Unable to sign in right now. Please try again.',
        'error'
      );
      return false;
    }
  }

  /* ---------------------------------------------------------
     LOGIN FORM
  --------------------------------------------------------- */

  function installLogin() {

    const oldForm =
      document.getElementById('loginForm');

    if (
      !oldForm ||
      oldForm.dataset.firebaseBridge === '1'
    ) {
      return;
    }

    const form =
      oldForm.cloneNode(true);

    oldForm.parentNode.replaceChild(
      form,
      oldForm
    );

    form.dataset.firebaseBridge = '1';
    window.bindAuthControls?.(form);

    form.addEventListener(
      'submit',
      async function (event) {

        event.preventDefault();

        const email =
          (
            document.getElementById(
              'loginEmail'
            )?.value || ''
          )
            .trim()
            .toLowerCase();

        const password =
          document.getElementById(
            'loginPassword'
          )?.value || '';

        if (!email || !password) {
          safeToast(
            'Enter correct email or password.',
            'error'
          );
          return;
        }

        const button =
          form.querySelector(
            'button[type="submit"]'
          );

        if (button) {
          button.disabled = true;
        }

        try {

          if (!cloudReady()) {
            const fallbackUser = localPass(email, password);
            if (fallbackUser) {
              openWithUser(fallbackUser);
              return;
            }
            safeToast('Enter correct email or password.', 'error');
            return;
          }

          await firebaseLogin(email, password);

        } finally {

          if (button) {
            button.disabled = false;
          }
        }
      }
    );
  }

  /* ---------------------------------------------------------
     FORGOT PASSWORD
  --------------------------------------------------------- */

  window.forgotPassword = function () {
    const accountEmail = document.getElementById('loginEmail')?.value || '';
    const identifier = accountEmail.trim();
    window.modal(`
      <div class="natural-form-modal">
        <div class="modal-title"><div><span class="eyebrow">ACCOUNT RECOVERY</span><h2>Reset Password</h2><p class="muted">Choose whether to recover your account using email or phone number.</p></div></div>
        <form id="forgotPasswordForm">
          <div class="recovery-choices" role="group" aria-label="Password recovery method">
            <button type="button" class="recovery-choice" data-recovery-mode="email" aria-pressed="true">Email</button>
            <button type="button" class="recovery-choice" data-recovery-mode="phone" aria-pressed="false">Phone Number</button>
          </div>
          <div class="form-field" data-recovery-field="email"><label for="forgotEmail">Registered Email</label><input id="forgotEmail" type="email" autocomplete="email" value="${identifier.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}" placeholder="you@university.edu" required></div>
          <div class="form-field" data-recovery-field="phone" hidden><label for="forgotPhone">Registered Phone Number</label><input id="forgotPhone" type="text" inputmode="numeric" maxlength="10" pattern="[0-9]{10}" data-mobile-validation autocomplete="tel-national" placeholder="10-digit phone number" disabled required></div>
          <div class="form-actions"><button type="button" class="ghost" onclick="closeModal()">Cancel</button><button type="submit" class="primary">Send Reset Link</button></div>
        </form>
      </div>`);

    const form = document.getElementById('forgotPasswordForm');
    let recoveryMode = 'email';
    form?.querySelectorAll('[data-recovery-mode]').forEach(button => {
      button.addEventListener('click', () => {
        recoveryMode = button.dataset.recoveryMode;
        form.querySelectorAll('[data-recovery-mode]').forEach(choice => {
          choice.setAttribute('aria-pressed', String(choice === button));
        });
        form.querySelectorAll('[data-recovery-field]').forEach(field => {
          const active = field.dataset.recoveryField === recoveryMode;
          field.hidden = !active;
          field.querySelector('input').disabled = !active;
        });
        form.querySelector(`[data-recovery-field="${recoveryMode}"] input`).focus();
      });
    });

    form?.addEventListener('submit', async event => {
      event.preventDefault();
      const email = document.getElementById('forgotEmail').value.trim().toLowerCase();
      const phone = document.getElementById('forgotPhone').value;
      if (recoveryMode === 'email' && !document.getElementById('forgotEmail').checkValidity()) {
        safeToast('Enter a valid email address.', 'error');
        return;
      }
      if (recoveryMode === 'phone' && !window.isValidMobileNumber?.(phone)) {
        safeToast('Enter a valid 10-digit phone number.', 'error');
        return;
      }
      if (!cloudReady()) {
        safeToast('Password reset is unavailable right now. Please try again later.', 'error');
        return;
      }

      const submit = form.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        let userEmail = email;
        if (recoveryMode === 'phone') {
          const database = typeof window.getLibraryDB === 'function'
            ? window.getLibraryDB()
            : window.db;
          const findEmails = data => [...new Set([
            ...(data?.users || []),
            ...(data?.students || []),
            ...(data?.teachers || [])
          ]
            .filter(profile => String(profile.mobile || '') === phone)
            .map(profile => String(profile.email || '').trim().toLowerCase())
            .filter(Boolean))];

          let matchingEmails = findEmails(database);
          if (!matchingEmails.length && window.firebaseDb) {
            try {
              const snapshot = await window.firebaseDb
                .collection('library')
                .doc('state')
                .get();
              if (snapshot.exists) matchingEmails = findEmails(snapshot.data()?.data);
            } catch (error) {
              console.warn('Firestore phone lookup failed.');
            }
          }
          if (matchingEmails.length > 1) {
            safeToast('More than one account uses this phone number. Contact library support.', 'error');
            return;
          }
          if (!matchingEmails.length) {
            safeToast('No account found with this phone number.', 'error');
            return;
          }
          userEmail = matchingEmails[0];
        }

        await window.firebaseAuth.sendPasswordResetEmail(userEmail);
        safeToast(
          recoveryMode === 'phone'
            ? 'Password reset link has been sent to your registered email address.'
            : 'Password reset link has been sent to your email address.',
          'success'
        );
        window.closeModal?.();
      } catch (error) {
        console.error('Firebase password-reset request failed:', error);
        safeToast(
          error?.code === 'auth/invalid-email'
            ? 'Enter a valid email address.'
            : error?.code === 'auth/too-many-requests'
              ? 'Too many reset attempts. Please wait and try again.'
              : 'Could not send the password reset email. Please check the address and try again.',
          'error'
        );
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  };

  async function installPasswordResetHandler() {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const actionCode = params.get('oobCode');
    if (mode !== 'resetPassword' || !actionCode || !cloudReady()) return;

    try {
      await window.firebaseAuth.verifyPasswordResetCode(actionCode);
      window.modal(`
        <div class="natural-form-modal">
          <div class="modal-title"><div><span class="eyebrow">ACCOUNT RECOVERY</span><h2>Choose a new password</h2><p class="muted">Create a strong password for your Smart Library account.</p></div></div>
          <form id="firebaseResetPasswordForm">
            ${window.authPasswordField('resetPassword','New Password',{strong:true})}
            ${window.authPasswordField('resetPasswordConfirm','Confirm Password')}
            <div class="form-actions"><button type="submit" class="primary">Update Password</button></div>
          </form>
        </div>`);
      document.getElementById('firebaseResetPasswordForm')?.addEventListener('submit', async event => {
        event.preventDefault();
        const password = document.getElementById('resetPassword').value;
        const confirmation = document.getElementById('resetPasswordConfirm').value;
        if (!window.isStrongPassword?.(password)) {
          safeToast('Password must meet all listed requirements.', 'error');
          return;
        }
        if (password !== confirmation) {
          safeToast('Passwords do not match.', 'error');
          return;
        }
        const submit = event.currentTarget.querySelector('button[type="submit"]');
        if (submit) submit.disabled = true;
        try {
          await window.firebaseAuth.confirmPasswordReset(actionCode, password);
          safeToast('Password updated successfully. Please sign in.', 'success');
          window.closeModal?.();
          window.history.replaceState({}, document.title, window.location.pathname);
        } catch (error) {
          console.error('Firebase password update failed:', error);
          safeToast('This password reset link is invalid or expired. Request a new link.', 'error');
        } finally {
          if (submit) submit.disabled = false;
        }
      });
    } catch (error) {
      console.error('Firebase password-reset link validation failed:', error);
      safeToast('This password reset link is invalid or expired. Request a new link.', 'error');
    }
  }

  /* ---------------------------------------------------------
     LOAD CLOUD DATA
  --------------------------------------------------------- */

  async function loadCloudState() {

    if (!cloudReady()) return;

    try {

      const snapshot =
        await window.firebaseDb
          .collection('library')
          .doc('state')
          .get();

      if (
        snapshot.exists &&
        snapshot.data()?.data &&
        (typeof window.getLibraryDB === 'function' || window.db)
      ) {

        const cloud =
          snapshot.data().data;

        if (
          Array.isArray(cloud.users) &&
          Array.isArray(cloud.books)
        ) {

          if (typeof window.setLibraryDB === 'function') {
            window.setLibraryDB(cloud);
          } else {
            window.db = cloud;
            localStorage.setItem(
              'munvarSmartLibraryV3',
              JSON.stringify(cloud)
            );
          }

          if (
            typeof window.route ===
            'function' &&
            window.currentUser
          ) {
            window.route('dashboard');
          }
        }
      }

    } catch (error) {

      console.warn(
        'Cloud state not loaded:',
        error
      );
    }
  }

  /* ---------------------------------------------------------
     START
  --------------------------------------------------------- */

  function start() {
    // Login/forgot-password bridge only.
    // Database loading is handled by script.js boot().
    installLogin();
    installPasswordResetHandler();
  }

  if (
    document.readyState ===
    'loading'
  ) {

    document.addEventListener(
      'DOMContentLoaded',
      start
    );

  } else {

    start();
  }

})();