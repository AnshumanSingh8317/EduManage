// ======================================
// LOGIN PROTECTION
// ======================================

if (localStorage.getItem("adminLogin") !== "true") {
  window.location.replace("../index.html");
}

// ======================================
// CURRENT ADMIN IDENTITY
// ======================================

function getCurrentAdmin() {
  try {
    return JSON.parse(localStorage.getItem("adminCurrentUser") || "null");
  } catch (error) {
    return null;
  }
}

function isSuperAdmin() {
  const user = getCurrentAdmin();
  return user?.role === "superadmin" || user?.id === "SUPER_ADMIN";
}

function getCurrentAdminId() {
  const user = getCurrentAdmin();

  // Old existing session fallback
  if (!user) return "SUPER_ADMIN";

  return user.id || "SUPER_ADMIN";
}

// ======================================
// ACCOUNT-WISE STORAGE
// ======================================

// Read records belonging to the logged-in account.
// Old records without ownerId are assigned to Super Admin.

function getScopedRecords(storageKey) {
  let records = [];

  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
    records = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    records = [];
  }

  let changed = false;

  records = records.map(record => {
    if (!record.ownerId) {
      changed = true;
      return {
        ...record,
        ownerId: "SUPER_ADMIN"
      };
    }
    return record;
  });

  // Preserve all records while adding ownership to legacy records.
  if (changed) {
    localStorage.setItem(storageKey, JSON.stringify(records));
  }

  if (isSuperAdmin()) {
    return records;
  }

  const currentId = getCurrentAdminId();

  return records.filter(record =>
    String(record.ownerId) === String(currentId)
  );
}

// Save only the current account's records.
// Other accounts' records are preserved.

function saveScopedRecords(storageKey, newRecords) {
  const currentId = getCurrentAdminId();

  let allRecords = [];

  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
    allRecords = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    allRecords = [];
  }

  // Assign legacy records to Super Admin.
  allRecords = allRecords.map(record => ({
    ...record,
    ownerId: record.ownerId || "SUPER_ADMIN"
  }));

  const recordsToSave = (Array.isArray(newRecords) ? newRecords : [])
    .map(record => ({
      ...record,
      ownerId: record.ownerId || currentId
    }));

  if (isSuperAdmin()) {
    localStorage.setItem(storageKey, JSON.stringify(recordsToSave));
    return;
  }

  // Keep all other accounts' data untouched.
  const otherUsersRecords = allRecords.filter(record =>
    String(record.ownerId) !== String(currentId)
  );

  const combinedRecords = [
    ...otherUsersRecords,
    ...recordsToSave
  ];

  localStorage.setItem(storageKey, JSON.stringify(combinedRecords));
}

// ======================================
// LOGOUT
// ======================================

// ======================================
// LOGOUT - SUPABASE + LOCAL STORAGE
// ======================================

async function logout() {
  try {
    const client = window.supabaseClient;

    if (!client) {
      alert("Supabase connection not available. Please try again.");
      return;
    }

    const { error } = await client.auth.signOut();

    if (error) {
      throw error;
    }

    localStorage.removeItem("adminLogin");
    localStorage.removeItem("adminCurrentUser");

    window.location.replace("../index.html");

  } catch (error) {
    console.error("Logout error:", error);
    alert("Logout failed: " + error.message);
  }
}

// ======================================
// STUDENT DATA FOR DASHBOARD
// ======================================

function getStudents() {
  return getScopedRecords("students");
}

const students = getStudents();

const total = document.getElementById("totalStudents");

if (total) {
  total.textContent = students.length;
}

const recent = document.getElementById("recentStudents");

if (recent) {
  const latest = students.slice(-5).reverse();

  if (latest.length === 0) {
    recent.innerHTML =
      '<tr><td colspan="4" class="empty-state">No students added yet.</td></tr>';
  } else {
    recent.forEach(student => {
      const row = document.createElement("tr");

      [student.name, student.roll, student.course, student.email]
        .forEach(value => {
          const cell = document.createElement("td");
          cell.textContent = value || "";
          row.appendChild(cell);
        });

      recent.appendChild(row);
    });
  }
      }
