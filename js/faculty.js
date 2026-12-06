const FACULTY_KEY = "facultyMembers";

const facultyForm = document.getElementById("facultyForm");
const facultyTable = document.getElementById("facultyTable");
const facultySearch = document.getElementById("facultySearch");

function getFaculty() {
  try {
    return JSON.parse(localStorage.getItem(FACULTY_KEY) || "[]");
  } catch (error) {
    return [];
  }
}

function saveFaculty(data) {
  localStorage.setItem(FACULTY_KEY, JSON.stringify(data));
}

function createId() {
  return Date.now().toString() +
    Math.random().toString(16).slice(2);
}

// Safe text output
function addCell(row, value) {
  const cell = document.createElement("td");
  cell.textContent = value || "-";
  row.appendChild(cell);
}

// Update dashboard cards
function updateFacultyStats() {
  const faculty = getFaculty();

  const departments = new Set(
    faculty.map(item => item.department)
  );

  const subjects = new Set(
    faculty.map(item => item.subject.toLowerCase())
  );

  document.getElementById("totalFaculty").textContent =
    faculty.length;

  document.getElementById("totalDepartments").textContent =
    departments.size;

  document.getElementById("totalSubjects").textContent =
    subjects.size;
}

// Display faculty
function displayFaculty(search = "") {
  const faculty = getFaculty();

  facultyTable.innerHTML = "";

  const filtered = faculty.filter(item => {
    const text = [
      item.facultyId,
      item.name,
      item.email,
      item.phone,
      item.department,
      item.subject
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

  if (filtered.length === 0) {
    facultyTable.innerHTML =
      '<tr><td colspan="8">No faculty records found.</td></tr>';

    updateFacultyStats();
    return;
  }

  filtered.forEach(item => {
    const row = document.createElement("tr");

    addCell(row, item.facultyId);
    addCell(row, item.name);
    addCell(row, item.email);
    addCell(row, item.phone);
    addCell(row, item.department);
    addCell(row, item.subject);
    addCell(row, item.joiningDate);

    const actionCell = document.createElement("td");

    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    editButton.className =
      "faculty-btn faculty-action faculty-edit";

    editButton.addEventListener("click", () => {
      editFaculty(item.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className =
      "faculty-btn faculty-action faculty-delete";

    deleteButton.addEventListener("click", () => {
      deleteFaculty(item.id);
    });

    actionCell.appendChild(editButton);
    actionCell.appendChild(deleteButton);

    row.appendChild(actionCell);
    facultyTable.appendChild(row);
  });

  updateFacultyStats();
}

// Add or update faculty
facultyForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const id = document.getElementById("editId").value;

  const facultyId =
    document.getElementById("facultyId").value.trim();

  const name =
    document.getElementById("facultyName").value.trim();

  const email =
    document.getElementById("facultyEmail").value.trim();

  const phone =
    document.getElementById("facultyPhone").value.trim();

  const department =
    document.getElementById("department").value;

  const subject =
    document.getElementById("subject").value.trim();

  const joiningDate =
    document.getElementById("joiningDate").value;

  let faculty = getFaculty();

  // Duplicate faculty ID check
  const duplicate = faculty.find(item =>
    item.facultyId.toLowerCase() === facultyId.toLowerCase() &&
    item.id !== id
  );

  if (duplicate) {
    alert("This Faculty ID already exists!");
    return;
  }

  const emailDuplicate = faculty.find(item =>
    item.email.toLowerCase() === email.toLowerCase() &&
    item.id !== id
  );

  if (emailDuplicate) {
    alert("This email is already registered!");
    return;
  }

  const facultyData = {
    id: id || createId(),
    facultyId,
    name,
    email,
    phone,
    department,
    subject,
    joiningDate
  };

  if (id) {
    faculty = faculty.map(item =>
      item.id === id ? facultyData : item
    );

    alert("Faculty updated successfully!");
  } else {
    faculty.push(facultyData);

    alert("Faculty registered successfully!");
  }

  saveFaculty(faculty);

  resetFacultyForm();
  displayFaculty(facultySearch.value);
});

// Edit faculty
function editFaculty(id) {
  const faculty = getFaculty();

  const item = faculty.find(f => f.id === id);

  if (!item) return;

  document.getElementById("editId").value = item.id;
  document.getElementById("facultyId").value = item.facultyId;
  document.getElementById("facultyName").value = item.name;
  document.getElementById("facultyEmail").value = item.email;
  document.getElementById("facultyPhone").value = item.phone;
  document.getElementById("department").value = item.department;
  document.getElementById("subject").value = item.subject;
  document.getElementById("joiningDate").value = item.joiningDate;

  document.getElementById("formTitle").textContent =
    "Update Faculty Details";

  document.getElementById("submitBtn").textContent =
    "Update Faculty";

  document.getElementById("cancelBtn").style.display =
    "inline-block";

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// Delete faculty
function deleteFaculty(id) {
  if (!confirm("Are you sure you want to delete this faculty?")) {
    return;
  }

  const faculty = getFaculty().filter(item => item.id !== id);

  saveFaculty(faculty);

  displayFaculty(facultySearch.value);

  alert("Faculty deleted successfully!");
}

// Reset form
function resetFacultyForm() {
  facultyForm.reset();

  document.getElementById("editId").value = "";

  document.getElementById("formTitle").textContent =
    "Register New Faculty";

  document.getElementById("submitBtn").textContent =
    "Add Faculty";

  document.getElementById("cancelBtn").style.display =
    "none";
}

// Cancel edit
document.getElementById("cancelBtn").addEventListener("click", function() {
  resetFacultyForm();
});

// Search faculty
facultySearch.addEventListener("input", function() {
  displayFaculty(this.value);
});

// Initial loading
displayFaculty();