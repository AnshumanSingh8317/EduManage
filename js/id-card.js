
let idCardStudents = [];
let currentCardStudent = null;
let currentPhotoURL = null;

function escapeCardText(value) {
  return String(value ?? "N/A").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[char]));
}

function loadIDCardStudents() {
  idCardStudents = JSON.parse(localStorage.getItem("students") || "[]");

  const select = document.getElementById("studentSelect");
  select.innerHTML = '<option value="">-- Select Student --</option>';

  idCardStudents.forEach(student => {
    const option = document.createElement("option");
    option.value = student.id;
    option.textContent = `${student.name} — ${student.roll}`;
    select.appendChild(option);
  });
}

function getStudentAttachments(studentId) {
  return new Promise(resolve => {
    if (!window.indexedDB) return resolve(null);

    const request = indexedDB.open("EduManageStudentFiles", 1);

    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("studentAttachments")) {
        db.close();
        return resolve(null);
      }

      try {
        const transaction = db.transaction("studentAttachments", "readonly");
        const store = transaction.objectStore("studentAttachments");
        const getRequest = store.get(studentId);

        getRequest.onsuccess = () => {
          resolve(getRequest.result || null);
          db.close();
        };

        getRequest.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch (error) {
        db.close();
        resolve(null);
      }
    };
  });
}

async function generateIDCard() {
  const studentId = document.getElementById("studentSelect").value;

  if (!studentId) {
    alert("Please select a student first.");
    return;
  }

  const student = idCardStudents.find(s => String(s.id) === String(studentId));

  if (!student) {
    alert("Student record not found.");
    return;
  }

  currentCardStudent = student;

  const college = document.getElementById("collegeName").value.trim() || "EDUMANAGE INSTITUTE";
  const issueDate = document.getElementById("issueDate").value;
  const validDate = document.getElementById("validDate").value;

  document.getElementById("frontCollege").textContent = college;
  document.getElementById("backCollege").textContent = college;

  document.getElementById("cardName").textContent = student.name || "N/A";
  document.getElementById("cardID").textContent = student.id || "N/A";
  document.getElementById("cardRoll").textContent = student.roll || "N/A";
  document.getElementById("cardCourse").textContent = student.course || "N/A";
  document.getElementById("cardSession").textContent = student.session || "N/A";
  document.getElementById("cardDepartment").textContent = student.department || "N/A";

  document.getElementById("cardIssue").textContent =
    "Issued: " + (issueDate || "Not Set");

  document.getElementById("cardValid").textContent =
    validDate || "Not Set";

  document.getElementById("cardEmergency").textContent =
    student.emergencyContact || student.fatherPhone || student.phone || "Not Provided";

  document.getElementById("cardBlood").textContent =
    student.bloodGroup || "N/A";

  const status = student.studentStatus || "Active";
  document.getElementById("cardStatus").textContent = status.toUpperCase();

  const photo = document.getElementById("studentPhoto");
  photo.src = "";

  if (currentPhotoURL) {
    URL.revokeObjectURL(currentPhotoURL);
    currentPhotoURL = null;
  }

  const attachments = await getStudentAttachments(student.id);

  if (attachments && attachments.photo) {
    currentPhotoURL = URL.createObjectURL(attachments.photo);
    photo.src = currentPhotoURL;
  } else {
    photo.src = "data:image/svg+xml," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="120"><rect width="100%" height="100%" fill="#e2e8f0"/><text x="50%" y="50%" text-anchor="middle" fill="#64748b" font-size="12">NO PHOTO</text></svg>'
    );
  }

  const qrBox = document.getElementById("qrcode");
  qrBox.innerHTML = "";

  const qrDetails = [
    "STUDENT IDENTITY",
    "Institute: " + college,
    "Student ID: " + (student.id || ""),
    "Name: " + (student.name || ""),
    "Roll: " + (student.roll || ""),
    "Course: " + (student.course || ""),
    "Session: " + (student.session || "")
  ].join("\n");

  if (typeof QRCode !== "undefined") {
    new QRCode(qrBox, {
      text: qrDetails,
      width: 88,
      height: 88,
      colorDark: "#102b50",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrBox.textContent = "QR unavailable";
  }

  document.getElementById("emptyMessage").style.display = "none";
  document.getElementById("cardArea").style.display = "block";
}

function printIDCard() {
  if (!currentCardStudent) {
    alert("Please generate an ID card first.");
    return;
  }

  window.print();
}

document.addEventListener("DOMContentLoaded", () => {
  loadIDCardStudents();

  const today = new Date();
  const nextYear = new Date();
  nextYear.setFullYear(today.getFullYear() + 1);

  document.getElementById("issueDate").value = today.toISOString().slice(0, 10);
  document.getElementById("validDate").value = nextYear.toISOString().slice(0, 10);
});
