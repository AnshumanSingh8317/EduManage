
const STUDENT_KEY = "students";
const ATTENDANCE_KEY = "attendanceRecords";

const dateInput = document.getElementById("attendanceDate");
const table = document.getElementById("attendanceTable");

function getStudents() {
  const students = JSON.parse(
    localStorage.getItem(STUDENT_KEY) || "[]"
  );

  let changed = false;

  students.forEach(student => {
    if (!student.id) {
      student.id = String(Date.now()) +
        Math.random().toString(16).slice(2);
      changed = true;
    }
  });

  if (changed) {
    localStorage.setItem(STUDENT_KEY, JSON.stringify(students));
  }

  return students;
}

function getRecords() {
  return JSON.parse(
    localStorage.getItem(ATTENDANCE_KEY) || "[]"
  );
}

function saveRecords(records) {
  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(records));
}

function todayDate() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

dateInput.value = todayDate();

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function renderAttendance(search = "") {
  const students = getStudents();
  const records = getRecords();
  const selectedDate = dateInput.value;

  const dailyRecords = records.filter(
    record => record.date === selectedDate
  );

  const filteredStudents = students.filter(student =>
    String(student.name || "").toLowerCase().includes(search.toLowerCase()) ||
    String(student.roll || "").toLowerCase().includes(search.toLowerCase())
  );

  if (filteredStudents.length === 0) {
    table.innerHTML =
      `<tr><td colspan="4">No students found. Add students first.</td></tr>`;
  } else {
    table.innerHTML = filteredStudents.map(student => {
      const record = dailyRecords.find(
        r => String(r.studentId) === String(student.id)
      );

      const status = record ? record.status : "Present";

      return `
        <tr>
          <td>${escapeHTML(student.name)}</td>
          <td>${escapeHTML(student.roll)}</td>
          <td>${escapeHTML(student.course)}</td>
          <td>
            <select class="attendance-status"
              data-id="${escapeHTML(student.id)}">
              <option value="Present" ${status === "Present" ? "selected" : ""}>Present</option>
              <option value="Absent" ${status === "Absent" ? "selected" : ""}>Absent</option>
              <option value="Late" ${status === "Late" ? "selected" : ""}>Late</option>
            </select>
          </td>
        </tr>
      `;
    }).join("");
  }

  updateSummary();
}

function updateSummary() {
  const students = getStudents();
  const records = getRecords();
  const selectedDate = dateInput.value;

  const daily = records.filter(
    record => record.date === selectedDate
  );

  document.getElementById("totalCount").textContent =
    students.length;

  document.getElementById("presentCount").textContent =
    daily.filter(r => r.status === "Present").length;

  document.getElementById("absentCount").textContent =
    daily.filter(r => r.status === "Absent").length;

  document.getElementById("lateCount").textContent =
    daily.filter(r => r.status === "Late").length;
}

document.getElementById("saveAttendance").addEventListener("click", function() {
  const selectedDate = dateInput.value;

  if (!selectedDate) {
    alert("Please select a date!");
    return;
  }

  const students = getStudents();
  let records = getRecords();

  const selects = document.querySelectorAll(".attendance-status");

  selects.forEach(select => {
    const studentId = select.dataset.id;

    const existingIndex = records.findIndex(record =>
      record.date === selectedDate &&
      String(record.studentId) === String(studentId)
    );

    const newRecord = {
      date: selectedDate,
      studentId: studentId,
      status: select.value
    };

    if (existingIndex >= 0) {
      records[existingIndex] = newRecord;
    } else {
      records.push(newRecord);
    }
  });

  saveRecords(records);

  document.getElementById("saveMessage").textContent =
    "Attendance saved successfully!";

  updateSummary();
  alert("Attendance saved successfully!");
});

dateInput.addEventListener("change", function() {
  renderAttendance(document.getElementById("attendanceSearch").value);
});

document.getElementById("attendanceSearch").addEventListener("input", function() {
  renderAttendance(this.value);
});

renderAttendance();
