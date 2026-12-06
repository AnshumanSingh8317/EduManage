
const RESULT_KEY = "studentResults";
const STUDENT_KEY = "students";

// Get registered students
function getStudents() {
  try {
    let students = JSON.parse(
      localStorage.getItem(STUDENT_KEY) || "[]"
    );

    if (!Array.isArray(students)) return [];

    let changed = false;

    students = students.map((student, index) => {
      if (!student.id) {
        student.id = "student_" + Date.now() + "_" + index;
        changed = true;
      }

      return student;
    });

    if (changed) {
      localStorage.setItem(STUDENT_KEY, JSON.stringify(students));
    }

    return students;
  } catch (error) {
    console.error("Student loading error:", error);
    return [];
  }
}

function getResults() {
  return JSON.parse(localStorage.getItem(RESULT_KEY) || "[]");
}

// Load student names in dropdown
function loadStudents() {
  const select = document.getElementById("studentSelect");
  const students = getStudents();

  select.innerHTML = "";

  const firstOption = document.createElement("option");
  firstOption.value = "";
  firstOption.textContent = "Select Student";
  select.appendChild(firstOption);

  if (students.length === 0) {
    const option = document.createElement("option");
    option.textContent = "No students found - Add students first";
    option.disabled = true;
    select.appendChild(option);
    return;
  }

  students.forEach(student => {
    const option = document.createElement("option");

    option.value = student.id;

    const studentName =
      student.name || student.fullName || student.studentName || "Unnamed";

    const roll =
      student.roll || student.rollNumber || "No Roll Number";

    option.textContent = studentName + " (" + roll + ")";

    select.appendChild(option);
  });

  console.log("Students loaded:", students.length);
}

// Calculate grade
function calculateGrade(percentage) {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 40) return "D";
  return "F";
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Save marks
document.getElementById("resultForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const studentId = document.getElementById("studentSelect").value;

  const student = getStudents().find(
    s => String(s.id) === String(studentId)
  );

  if (!student) {
    alert("Please select a student first!");
    return;
  }

  const subjects = [];

  for (let i = 1; i <= 5; i++) {
    const name = document.getElementById("subject" + i).value.trim();
    const marks = Number(document.getElementById("marks" + i).value);

    if (!name || !Number.isFinite(marks) || marks < 0 || marks > 100) {
      alert("Enter valid subject names and marks between 0 and 100.");
      return;
    }

    subjects.push({ name, marks });
  }

  if (new Set(subjects.map(s => s.name.toLowerCase())).size !== 5) {
    alert("Subject names must be different!");
    return;
  }

  const total = subjects.reduce((sum, s) => sum + s.marks, 0);
  const percentage = total / 5;
  const passed = subjects.every(s => s.marks >= 40);

  const result = {
    studentId: student.id,
    subjects,
    total,
    percentage,
    grade: passed ? calculateGrade(percentage) : "F",
    status: passed ? "Pass" : "Fail",
    updatedAt: new Date().toISOString()
  };

  let results = getResults();

  const index = results.findIndex(
    r => String(r.studentId) === String(student.id)
  );

  if (index >= 0) {
    results[index] = result;
  } else {
    results.push(result);
  }

  localStorage.setItem(RESULT_KEY, JSON.stringify(results));

  alert("Student marks saved successfully!");

  this.reset();
  loadStudents();
  loadResults();
});

// Display saved results
function loadResults(search = "") {
  const results = getResults();
  const students = getStudents();
  const table = document.getElementById("resultTable");

  const filtered = results.filter(result => {
    const student = students.find(
      s => String(s.id) === String(result.studentId)
    );

    const name = student
      ? (student.name || student.fullName || student.studentName || "")
      : "";

    return name.toLowerCase().includes(search.toLowerCase());
  });

  if (!filtered.length) {
    table.innerHTML = '<tr><td colspan="6">No results found</td></tr>';
    return;
  }

  table.innerHTML = filtered.map(result => {
    const student = students.find(
      s => String(s.id) === String(result.studentId)
    );

    const name = student
      ? (student.name || student.fullName || student.studentName)
      : "Unknown";

    return `
      <tr>
        <td>${escapeHTML(name)}</td>
        <td>${result.total}/500</td>
        <td>${Number(result.percentage).toFixed(2)}%</td>
        <td>${escapeHTML(result.grade)}</td>
        <td>${escapeHTML(result.status)}</td>
        <td>
          <button onclick="viewResult('${encodeURIComponent(result.studentId)}')">View</button>
          <button onclick="deleteResult('${encodeURIComponent(result.studentId)}')">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

// Open printable marksheet
function viewResult(encodedId) {
  const id = decodeURIComponent(encodedId);
  window.location.href = "print.html?id=" + encodeURIComponent(id);
}

// Delete result
function deleteResult(encodedId) {
  if (!confirm("Delete this result?")) return;

  const id = decodeURIComponent(encodedId);

  const results = getResults().filter(
    r => String(r.studentId) !== id
  );

  localStorage.setItem(RESULT_KEY, JSON.stringify(results));
  loadResults();
}

// Search results
document.getElementById("resultSearch").addEventListener("input", function() {
  loadResults(this.value);
});

// Initial loading
loadStudents();
loadResults();
