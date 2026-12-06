
const STORAGE_KEY = "students";
const ATTACHMENT_DB = "EduManageStudentFiles";
const ATTACHMENT_STORE = "studentAttachments";

const form = document.getElementById("studentForm");

const detailFields = [
  "dob", "gender", "bloodGroup", "category", "nationality",
  "altPhone", "city", "state", "pinCode", "address",
  "department", "session", "semester", "admissionDate",
  "previousCollege", "tenthPercentage", "twelfthPercentage",
  "fatherName", "fatherPhone", "motherName", "motherPhone",
  "guardianName", "guardianOccupation", "aadhaar",
  "hostel", "transport", "emergencyContact", "studentStatus",
  "remarks"
];

// ======================================
// ACCOUNT-WISE STUDENT STORAGE
// ======================================

function getStudents() {
  let students = getScopedRecords(STORAGE_KEY);
  let changed = false;

  students = students.map(student => {
    if (!student.id) {
      changed = true;

      return {
        ...student,
        id: String(Date.now()) +
          Math.random().toString(16).slice(2)
      };
    }

    return student;
  });

  if (changed) {
    saveStudents(students);
  }

  return students;
}

function saveStudents(students) {
  saveScopedRecords(STORAGE_KEY, students);
}

// ======================================
// COMMON HELPERS
// ======================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

// ======================================
// INDEXED DB - PHOTO AND DOCUMENT STORAGE
// ======================================

function openAttachmentDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("This browser does not support file storage."));
      return;
    }

    const request = indexedDB.open(ATTACHMENT_DB, 1);

    request.onupgradeneeded = function() {
      const db = request.result;

      if (!db.objectStoreNames.contains(ATTACHMENT_STORE)) {
        db.createObjectStore(ATTACHMENT_STORE, {
          keyPath: "studentId"
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getStudentAttachments(studentId) {
  const db = await openAttachmentDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      ATTACHMENT_STORE,
      "readonly"
    );

    const request = transaction
      .objectStore(ATTACHMENT_STORE)
      .get(String(studentId));

    request.onsuccess = () => {
      resolve(
        request.result || {
          studentId: String(studentId),
          photo: null,
          documents: []
        }
      );

      db.close();
    };

    request.onerror = () => {
      reject(request.error);
      db.close();
    };
  });
}

async function saveStudentAttachments(
  studentId,
  photoFile,
  documentFiles
) {
  if (!photoFile && !documentFiles.length) return;

  const db = await openAttachmentDB();
  const existing = await getStudentAttachments(studentId);

  const updated = {
    studentId: String(studentId),
    photo: photoFile || existing.photo || null,
    documents: [...(existing.documents || [])]
  };

  for (const file of documentFiles) {
    updated.documents.push({
      name: file.name,
      type: file.type,
      size: file.size,
      file: file
    });
  }

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(
      ATTACHMENT_STORE,
      "readwrite"
    );

    transaction.objectStore(ATTACHMENT_STORE).put(updated);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

async function deleteStudentAttachments(studentId) {
  try {
    const db = await openAttachmentDB();

    await new Promise((resolve, reject) => {
      const transaction = db.transaction(
        ATTACHMENT_STORE,
        "readwrite"
      );

      transaction.objectStore(ATTACHMENT_STORE)
        .delete(String(studentId));

      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });

    db.close();

  } catch (error) {
    console.warn(
      "Could not delete student attachments:",
      error
    );
  }
}

// ======================================
// DISPLAY STUDENTS
// ======================================

function displayStudents(search = "") {
  const students = getStudents();
  const table = document.getElementById("studentTable");

  if (!table) return;

  const filtered = students.filter(student =>
    String(student.name || "")
      .toLowerCase()
      .includes(search.toLowerCase()) ||

    String(student.roll || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (!filtered.length) {
    table.innerHTML =
      '<tr><td colspan="5">No students found</td></tr>';
    return;
  }

  table.innerHTML = filtered.map(student => `
    <tr>
      <td>${escapeHTML(student.name)}</td>
      <td>${escapeHTML(student.roll)}</td>
      <td>${escapeHTML(student.email)}</td>
      <td>${escapeHTML(student.course)}</td>
      <td>
        <button onclick="editStudent('${escapeHTML(student.id)}')">
          Edit
        </button>

        <button onclick="viewProfile('${escapeHTML(student.id)}')">
          Profile
        </button>

        <button
          onclick="shareStudentWhatsApp('${escapeHTML(student.id)}')"
          style="background:#25D366;color:white;border:0;padding:8px;border-radius:5px;">
          WhatsApp
        </button>

        <button onclick="deleteStudent('${escapeHTML(student.id)}')">
          Delete
        </button>
      </td>
    </tr>
  `).join("");
}

// ======================================
// FILE VALIDATION
// ======================================

function validateUploads() {
  const photo = document.getElementById("studentPhoto")
    .files[0];

  const documents = Array.from(
    document.getElementById("documents").files
  );

  if (photo && !photo.type.startsWith("image/")) {
    alert("Please select a valid image for the student photo.");
    return false;
  }

  if (photo && photo.size > 5 * 1024 * 1024) {
    alert("Student photo must be smaller than 5 MB.");
    return false;
  }

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png"
  ];

  for (const file of documents) {
    if (!allowedTypes.includes(file.type)) {
      alert("Only PDF, JPG and PNG documents are allowed.");
      return false;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert(
        "Each document must be smaller than 2 MB: " +
        file.name
      );

      return false;
    }
  }

  return true;
}

function updateUploadLabels() {
  const photo = document.getElementById("studentPhoto")
    .files[0];

  const documents = Array.from(
    document.getElementById("documents").files
  );

  document.getElementById("photoStatus").textContent =
    photo ? "Selected: " + photo.name : "";

  document.getElementById("documentStatus").textContent =
    documents.length
      ? documents.map(file => file.name).join(", ")
      : "";
}

function resetUploadLabels() {
  document.getElementById("photoStatus").textContent = "";
  document.getElementById("documentStatus").textContent = "";
}

document.getElementById("studentPhoto")
  .addEventListener("change", updateUploadLabels);

document.getElementById("documents")
  .addEventListener("change", updateUploadLabels);

// ======================================
// ADD / UPDATE STUDENT
// ======================================

form.addEventListener("submit", async function(event) {
  event.preventDefault();

  if (!validateUploads()) return;

  const id = document.getElementById("editId").value;

  const name = document.getElementById("name").value.trim();
  const roll = document.getElementById("roll").value.trim();
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const course = document.getElementById("course").value;

  if (!name || !roll || !email || !course) {
    alert("Please fill all required fields.");
    return;
  }

  let students = getStudents();

  const existingStudent = students.find(
    student => String(student.id) === String(id)
  );

  const duplicate = students.find(student =>
    String(student.roll).toLowerCase() === roll.toLowerCase() &&
    String(student.id) !== String(id)
  );

  if (duplicate) {
    alert("Roll Number already exists!");
    return;
  }

  const studentId = id || (
    String(Date.now()) +
    Math.random().toString(16).slice(2)
  );

  const studentData = {
    ...(existingStudent || {}),

    id: studentId,

    // Keep ownership when editing.
    // Assign new students to the logged-in account.
    ownerId: existingStudent?.ownerId || getCurrentAdminId(),

    name,
    roll,
    email,
    phone,
    course
  };

  detailFields.forEach(field => {
    const element = document.getElementById(field);

    if (element) {
      studentData[field] = element.value.trim();
    }
  });

  const photoFile = document.getElementById("studentPhoto")
    .files[0] || null;

  const documentFiles = Array.from(
    document.getElementById("documents").files
  );

  const submitButton = document.getElementById("submitBtn");

  submitButton.disabled = true;
  submitButton.textContent = "Saving...";

  try {
    await saveStudentAttachments(
      studentId,
      photoFile,
      documentFiles
    );

    if (id) {
      students = students.map(student =>
        String(student.id) === String(id)
          ? studentData
          : student
      );
    } else {
      students.push(studentData);
    }

    saveStudents(students);

    alert(
      id
        ? "Student details updated successfully!"
        : "New student admission saved successfully!"
    );

    resetForm();
    displayStudents();

  } catch (error) {
    console.error(error);

    alert(
      "Could not save uploaded files. Please try again or choose smaller files."
    );

  } finally {
    submitButton.disabled = false;

    submitButton.textContent = document.getElementById("editId").value
      ? "Update Student Admission"
      : "Save Student Admission";
  }
});

// ======================================
// EDIT STUDENT
// ======================================

async function editStudent(id) {
  const student = getStudents().find(
    s => String(s.id) === String(id)
  );

  if (!student) return;

  document.getElementById("editId").value = student.id;

  document.getElementById("name").value = student.name || "";
  document.getElementById("roll").value = student.roll || "";
  document.getElementById("email").value = student.email || "";
  document.getElementById("phone").value = student.phone || "";
  document.getElementById("course").value = student.course || "";

  detailFields.forEach(field => {
    const element = document.getElementById(field);

    if (element) {
      element.value = student[field] || "";
    }
  });

  document.getElementById("formTitle").textContent =
    "Edit Student Admission";

  document.getElementById("submitBtn").textContent =
    "Update Student Admission";

  document.getElementById("cancelBtn").style.display =
    "inline-block";

  document.getElementById("studentPhoto").value = "";
  document.getElementById("documents").value = "";

  try {
    const attachments = await getStudentAttachments(id);

    document.getElementById("photoStatus").textContent =
      attachments.photo
        ? "Previously uploaded photo is saved. Select a new one to replace it."
        : "No photo uploaded yet.";

    document.getElementById("documentStatus").textContent =
      attachments.documents.length
        ? "Saved documents: " +
          attachments.documents.map(file => file.name).join(", ")
        : "No documents uploaded yet.";

  } catch (error) {
    console.warn(error);
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ======================================
// RESET FORM
// ======================================

function resetForm() {
  form.reset();

  document.getElementById("editId").value = "";

  document.getElementById("formTitle").textContent =
    "New Student Admission";

  document.getElementById("submitBtn").textContent =
    "Save Student Admission";

  document.getElementById("cancelBtn").style.display =
    "none";

  resetUploadLabels();
}

// ======================================
// DELETE STUDENT
// ======================================

async function deleteStudent(id) {
  const students = getStudents();

  const student = students.find(
    s => String(s.id) === String(id)
  );

  if (!student) {
    alert("Student not found.");
    return;
  }

  if (!confirm(
    "Delete this student? This will also delete their uploaded photo and documents."
  )) {
    return;
  }

  saveStudents(
    students.filter(
      s => String(s.id) !== String(id)
    )
  );

  await deleteStudentAttachments(id);

  displayStudents();
}

// ======================================
// VIEW PROFILE
// ======================================

function viewProfile(id) {
  const student = getStudents().find(
    s => String(s.id) === String(id)
  );

  if (!student) {
    alert("Student not found.");
    return;
  }

  window.location.href =
    "profile.html?id=" + encodeURIComponent(id);
}

// ======================================
// WHATSAPP REPORT SHARING
// ======================================

function shareStudentWhatsApp(id) {
  const students = getStudents();

  const student = students.find(
    s => String(s.id) === String(id)
  );

  if (!student) {
    alert("Student not found.");
    return;
  }

  let phone = String(student.phone || "").trim();

  if (!phone) {
    phone = prompt(
      "Enter student's WhatsApp number (10 digit):"
    );

    if (!phone) return;

    phone = phone.trim();
    student.phone = phone;
    saveStudents(students);
  }

  let whatsappNumber = phone.replace(/\D/g, "");

  if (
    whatsappNumber.length === 11 &&
    whatsappNumber.startsWith("0")
  ) {
    whatsappNumber = whatsappNumber.substring(1);
  }

  if (whatsappNumber.length === 10) {
    whatsappNumber = "91" + whatsappNumber;
  }

  if (
    whatsappNumber.length < 10 ||
    whatsappNumber.length > 15
  ) {
    alert("Please enter a valid WhatsApp mobile number.");
    return;
  }

  // Read related records only for this logged-in account.
  // Other modules must also be migrated to account-wise storage.

  const attendanceRecords =
    getScopedRecords("attendanceRecords");

  const myAttendance = attendanceRecords.filter(record =>
    String(record.studentId) === String(student.id)
  );

  const totalDays = myAttendance.length;

  const present = myAttendance.filter(
    r => r.status === "Present"
  ).length;

  const absent = myAttendance.filter(
    r => r.status === "Absent"
  ).length;

  const late = myAttendance.filter(
    r => r.status === "Late"
  ).length;

  const attendancePercentage = totalDays
    ? Math.round(((present + late) / totalDays) * 100)
    : 0;

  const allResults = getScopedRecords("studentResults");

  const result = allResults.find(
    r => String(r.studentId) === String(student.id)
  );

  let marksheetText = "Result: Not Published Yet\n";

  if (result) {
    marksheetText = `
Total Marks: ${result.total || 0}/500
Percentage: ${result.percentage || 0}%
Grade: ${result.grade || "--"}
Result Status: ${result.status || "--"}

Subject-wise Marks:
${(result.subjects || []).map(subject =>
  `${subject.name}: ${subject.marks}/100`
).join("\n") || "No subject details"}
`;
  }

  const allFees = getScopedRecords("feeRecords");

  const feeRecord = allFees.find(
    record => String(record.studentId) === String(student.id)
  );

  let feesText = "Fee Record: Not Available\n";

  if (feeRecord) {
    const totalFee = Number(feeRecord.totalFee || 0);
    const paidAmount = Number(feeRecord.paidAmount || 0);
    const pending = Math.max(0, totalFee - paidAmount);

    const payments = Array.isArray(feeRecord.payments)
      ? feeRecord.payments
      : [];

    feesText = `
Total Course Fees: ${money(totalFee)}
Total Paid: ${money(paidAmount)}
Pending Fees: ${money(pending)}
Payment Status: ${
      pending === 0
        ? "Fully Paid"
        : paidAmount > 0
          ? "Partially Paid"
          : "Pending"
    }

Payment History:
${payments.map((payment, index) =>
  `${index + 1}. ${payment.paymentDate || "--"} | ${money(payment.amount)} | ${payment.paymentMode || "--"}`
).join("\n") || "No payments recorded"}
`;
  }

  const message = `
*EDUMANAGE - STUDENT REPORT*

*1. STUDENT PROFILE*
Name: ${student.name || "--"}
Roll Number: ${student.roll || "--"}
Student ID: ${student.id || "--"}
Email: ${student.email || "--"}
Mobile: ${student.phone || "--"}
Course: ${student.course || "--"}
Department: ${student.department || "--"}
Session: ${student.session || "--"}
Semester: ${student.semester || "--"}

*2. ATTENDANCE REPORT*
Total Days: ${totalDays}
Present: ${present}
Absent: ${absent}
Late: ${late}
Attendance: ${attendancePercentage}%

*3. MARKSHEET / RESULT*
${marksheetText}

*4. FEES REPORT*
${feesText}

*EduManage Student Management System*
For further information, please contact the administration.
`;

  const whatsappURL =
    "https://wa.me/" +
    whatsappNumber +
    "?text=" +
    encodeURIComponent(message);

  window.open(whatsappURL, "_blank");
}

// ======================================
// SEARCH STUDENTS
// ======================================

document.getElementById("searchInput")
  .addEventListener("input", function() {
    displayStudents(this.value);
  });

// ======================================
// INITIAL LOAD
// ======================================

displayStudents();

const editIdFromURL =
  new URLSearchParams(window.location.search).get("edit");

if (editIdFromURL) {
  editStudent(editIdFromURL);
}
