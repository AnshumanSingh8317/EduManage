
// ===============================
// STUDENT LOGIN CHECK & DASHBOARD
// ===============================

const isLoggedIn = localStorage.getItem("studentLogin") === "true";
const studentId = localStorage.getItem("currentStudentId");

if (!isLoggedIn || !studentId) {
  window.location.replace("student-login.html");
} else {
  const students = JSON.parse(localStorage.getItem("students") || "[]");

  const student = students.find(
    s => String(s.id) === String(studentId)
  );

  if (!student) {
    localStorage.removeItem("studentLogin");
    localStorage.removeItem("currentStudentId");
    window.location.replace("student-login.html");
  } else {
    document.getElementById("welcomeStudent").textContent =
      "Welcome, " + student.name + "!";

    document.getElementById("studentName").textContent =
      student.name || "--";

    document.getElementById("studentRoll").textContent =
      student.roll || "--";

    document.getElementById("studentEmail").textContent =
      student.email || "--";

    document.getElementById("studentCourse").textContent =
      student.course || "--";

    showStudentNotices();
    showStudentAttendance();
    showStudentResults();
    showStudentFees();
  }
}


// ===============================
// STUDENT ATTENDANCE
// ===============================

function showStudentAttendance() {
  const studentId = localStorage.getItem("currentStudentId");

  const records = JSON.parse(
    localStorage.getItem("attendanceRecords") || "[]"
  );

  const myRecords = records
    .filter(record =>
      String(record.studentId) === String(studentId)
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const total = myRecords.length;

  const present = myRecords.filter(
    r => r.status === "Present"
  ).length;

  const absent = myRecords.filter(
    r => r.status === "Absent"
  ).length;

  const late = myRecords.filter(
    r => r.status === "Late"
  ).length;

  const percentage = total > 0
    ? Math.round(((present + late) / total) * 100)
    : 0;

  document.getElementById("myTotalDays").textContent = total;
  document.getElementById("myPresentDays").textContent = present;
  document.getElementById("myAbsentDays").textContent = absent;
  document.getElementById("myLateDays").textContent = late;

  document.getElementById("myAttendancePercentage").textContent =
    percentage + "%";

  const history = document.getElementById("myAttendanceHistory");

  history.innerHTML = "";

  if (total === 0) {
    history.innerHTML =
      '<tr><td colspan="2">No attendance records available.</td></tr>';
    return;
  }

  myRecords.forEach(record => {
    const row = document.createElement("tr");

    const dateCell = document.createElement("td");
    dateCell.textContent = record.date;

    const statusCell = document.createElement("td");
    statusCell.textContent = record.status;

    row.append(dateCell, statusCell);
    history.appendChild(row);
  });
}


// ===============================
// COURSE-WISE STUDENT NOTIFICATIONS
// ===============================

function getMyCourseNotices() {
  const studentId = localStorage.getItem("currentStudentId");

  const students = JSON.parse(
    localStorage.getItem("students") || "[]"
  );

  const student = students.find(
    s => String(s.id) === String(studentId)
  );

  if (!student) return [];

  const studentCourse = String(student.course || "")
    .trim()
    .toLowerCase();

  const allNotices = JSON.parse(
    localStorage.getItem("eduNotices") || "[]"
  );

  return allNotices.filter(notice => {

    // Old notices without targetCourse are for all courses
    const targetCourse = String(
      notice.targetCourse || "All Courses"
    ).trim().toLowerCase();

    return (
      targetCourse === "all courses" ||
      (
        studentCourse !== "" &&
        targetCourse === studentCourse
      )
    );
  });
}


// ===============================
// STUDENT NOTIFICATIONS
// ===============================

function showStudentNotices() {
  const noticeContainer = document.getElementById("studentNotices");

  const myNotices = getMyCourseNotices();

  noticeContainer.innerHTML = "";

  if (myNotices.length === 0) {
    noticeContainer.textContent =
      "No announcements available for your course.";
  } else {

    myNotices.slice().reverse().forEach(notice => {

      const card = document.createElement("div");
      card.className = "notice-card";

      const title = document.createElement("h3");
      title.textContent = notice.title || "Untitled Notice";

      const category = document.createElement("p");
      category.textContent =
        "Category: " + (notice.category || "General");

      const target = document.createElement("p");
      target.textContent =
        "For: " + (notice.targetCourse || "All Courses");

      const description = document.createElement("p");
      description.textContent = notice.description || "";

      const date = document.createElement("small");
      date.textContent = "Published: " + (notice.date || "");

      card.append(
        title,
        category,
        target,
        description,
        date
      );

      noticeContainer.appendChild(card);
    });
  }

  // Update scrolling ticker also
  loadStudentNoticeTicker(myNotices);
}


// ===============================
// RED SCROLLING NOTICE TICKER
// ===============================

function loadStudentNoticeTicker(notices) {
  const track = document.getElementById("noticeTickerTrack");

  if (!track) return;

  let message = "";

  if (notices.length > 0) {

    message = "📢 " + notices
      .slice()
      .reverse()
      .map(notice => {

        const title = notice.title || "Notice";
        const description = notice.description || "";

        return description
          ? title + " — " + description
          : title;

      })
      .join("     •     📢 ");

  } else {

    message =
      "📢 Welcome to EduManage Student Portal — No new notices for your course.";

  }

  track.innerHTML = "";

  // First message
  const first = document.createElement("span");
  first.className = "ticker-copy";
  first.textContent = message;

  // Duplicate message for continuous scrolling
  const second = document.createElement("span");
  second.className = "ticker-copy";
  second.textContent = message;
  second.setAttribute("aria-hidden", "true");

  track.appendChild(first);
  track.appendChild(second);
}


// ===============================
// STUDENT RESULTS
// ===============================

function showStudentResults() {
  const studentId = localStorage.getItem("currentStudentId");

  const results = JSON.parse(
    localStorage.getItem("studentResults") || "[]"
  );

  const result = results.find(r =>
    String(r.studentId) === String(studentId)
  );

  const subjectTable = document.getElementById("mySubjectResults");

  if (!result) {
    document.getElementById("myTotalMarks").textContent = "--";
    document.getElementById("myResultPercentage").textContent = "--";
    document.getElementById("myResultGrade").textContent = "--";
    document.getElementById("myResultStatus").textContent = "Not Available";

    subjectTable.innerHTML =
      '<tr><td colspan="3">Your result has not been published yet.</td></tr>';

    document.getElementById("resultUpdatedAt").textContent = "";
    return;
  }

  document.getElementById("myTotalMarks").textContent =
    result.total + "/500";

  document.getElementById("myResultPercentage").textContent =
    Number(result.percentage).toFixed(2) + "%";

  document.getElementById("myResultGrade").textContent =
    result.grade || "--";

  document.getElementById("myResultStatus").textContent =
    result.status || "--";

  subjectTable.innerHTML = "";

  (result.subjects || []).forEach(subject => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = subject.name;

    const marksCell = document.createElement("td");
    marksCell.textContent = subject.marks;

    const maxCell = document.createElement("td");
    maxCell.textContent = "100";

    row.append(nameCell, marksCell, maxCell);
    subjectTable.appendChild(row);
  });

  if (!result.subjects || result.subjects.length === 0) {
    subjectTable.innerHTML =
      '<tr><td colspan="3">No subject details available.</td></tr>';
  }

  document.getElementById("resultUpdatedAt").textContent =
    result.updatedAt
      ? "Last Updated: " + new Date(result.updatedAt).toLocaleString("en-IN")
      : "";
}


function printStudentResult() {
  window.print();
}


// ===============================
// STUDENT FEES
// ===============================

function studentMoney(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}


function showStudentFees() {
  const studentId = localStorage.getItem("currentStudentId");

  const allFees = JSON.parse(
    localStorage.getItem("feeRecords") || "[]"
  );

  const record = allFees.find(item =>
    String(item.studentId) === String(studentId)
  );

  const totalFeesElement = document.getElementById("myTotalFees");
  const paidFeesElement = document.getElementById("myPaidFees");
  const pendingFeesElement = document.getElementById("myPendingFees");
  const statusElement = document.getElementById("myFeeStatus");
  const historyElement = document.getElementById("myPaymentHistory");

  if (!record) {
    totalFeesElement.textContent = "₹0";
    paidFeesElement.textContent = "₹0";
    pendingFeesElement.textContent = "₹0";
    statusElement.textContent = "Not Available";

    historyElement.innerHTML =
      '<tr><td colspan="4">No fee record available yet.</td></tr>';

    return;
  }

  const totalFee = Number(record.totalFee || 0);
  const paidAmount = Number(record.paidAmount || 0);
  const pending = Math.max(0, totalFee - paidAmount);

  totalFeesElement.textContent = studentMoney(totalFee);
  paidFeesElement.textContent = studentMoney(paidAmount);
  pendingFeesElement.textContent = studentMoney(pending);

  if (pending === 0) {
    statusElement.textContent = "Fully Paid";
  } else if (paidAmount > 0) {
    statusElement.textContent = "Partially Paid";
  } else {
    statusElement.textContent = "Pending";
  }

  historyElement.innerHTML = "";

  const payments = Array.isArray(record.payments)
    ? record.payments
    : [];

  if (payments.length === 0) {
    historyElement.innerHTML =
      '<tr><td colspan="4">No payment history available.</td></tr>';
    return;
  }

  payments.forEach((payment, index) => {
    const row = document.createElement("tr");

    const dateCell = document.createElement("td");
    dateCell.textContent = payment.paymentDate || "--";

    const amountCell = document.createElement("td");
    amountCell.textContent = studentMoney(payment.amount);

    const modeCell = document.createElement("td");
    modeCell.textContent = payment.paymentMode || "--";

    const receiptCell = document.createElement("td");

    const receiptButton = document.createElement("button");
    receiptButton.type = "button";
    receiptButton.textContent = "Print Receipt";

    receiptButton.style.background = "#e58b22";
    receiptButton.style.color = "white";
    receiptButton.style.border = "none";
    receiptButton.style.padding = "8px 12px";
    receiptButton.style.borderRadius = "6px";
    receiptButton.style.cursor = "pointer";

    receiptButton.addEventListener("click", () => {
      printStudentFeeReceipt(index);
    });

    receiptCell.appendChild(receiptButton);

    row.append(
      dateCell,
      amountCell,
      modeCell,
      receiptCell
    );

    historyElement.appendChild(row);
  });
}


// ===============================
// STUDENT FEE RECEIPT
// ===============================

function printStudentFeeReceipt(paymentIndex) {
  const studentId = localStorage.getItem("currentStudentId");

  const allFees = JSON.parse(
    localStorage.getItem("feeRecords") || "[]"
  );

  const record = allFees.find(item =>
    String(item.studentId) === String(studentId)
  );

  if (!record || !Array.isArray(record.payments)) {
    alert("Fee record not found.");
    return;
  }

  const payment = record.payments[paymentIndex];

  if (!payment) {
    alert("Payment details not found.");
    return;
  }

  const paidTillNow = record.payments
    .slice(0, paymentIndex + 1)
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const pending = Math.max(
    0,
    Number(record.totalFee || 0) - paidTillNow
  );

  const receiptWindow = window.open("", "_blank");

  if (!receiptWindow) {
    alert("Please allow pop-ups to print the receipt.");
    return;
  }

  const receiptId = record.id + "-" + (paymentIndex + 1);

  receiptWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Fee Receipt - EduManage</title>

      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #222;
        }

        .receipt {
          max-width: 650px;
          margin: auto;
          border: 2px solid #142b50;
          padding: 25px;
        }

        h1 {
          color: #142b50;
          text-align: center;
        }

        h3 {
          text-align: center;
          color: #d97706;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 25px;
        }

        td {
          padding: 12px;
          border: 1px solid #ddd;
        }

        .footer {
          margin-top: 35px;
          text-align: center;
        }

        button {
          background: #142b50;
          color: white;
          border: none;
          padding: 10px 20px;
          cursor: pointer;
        }

        @media print {
          button {
            display: none;
          }
        }
      </style>
    </head>

    <body>
      <div class="receipt">

        <h1>EduManage</h1>
        <h3>STUDENT FEE RECEIPT</h3>

        <p><b>Receipt ID:</b> ${escapeReceiptHTML(receiptId)}</p>

        <p><b>Student Name:</b>
          ${escapeReceiptHTML(record.studentName)}
        </p>

        <p><b>Roll Number:</b>
          ${escapeReceiptHTML(record.roll)}
        </p>

        <table>
          <tr>
            <td>Total Course Fees</td>
            <td>${studentMoney(record.totalFee)}</td>
          </tr>

          <tr>
            <td>This Payment</td>
            <td>${studentMoney(payment.amount)}</td>
          </tr>

          <tr>
            <td>Payment Date</td>
            <td>${escapeReceiptHTML(payment.paymentDate)}</td>
          </tr>

          <tr>
            <td>Payment Mode</td>
            <td>${escapeReceiptHTML(payment.paymentMode)}</td>
          </tr>

          <tr>
            <td>Total Paid Till This Payment</td>
            <td>${studentMoney(paidTillNow)}</td>
          </tr>

          <tr>
            <td>Remaining Balance</td>
            <td>${studentMoney(pending)}</td>
          </tr>
        </table>

        <div class="footer">
          <p>Thank you!</p>
          <p>Authorized Signature</p>
        </div>

        <button onclick="window.print()">Print Receipt</button>

      </div>
    </body>
    </html>
  `);

  receiptWindow.document.close();
}


// ===============================
// HTML SECURITY HELPER
// ===============================

function escapeReceiptHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}


// ===============================
// STUDENT LOGOUT
// ===============================

function studentLogout() {
  localStorage.removeItem("studentLogin");
  localStorage.removeItem("currentStudentId");

  window.location.replace("student-login.html");
}


// ===============================
// STUDENT PROFILE UPDATE
// ===============================

function loadStudentProfileForm() {
  const currentId = localStorage.getItem("currentStudentId");

  const students = JSON.parse(
    localStorage.getItem("students") || "[]"
  );

  const student = students.find(
    s => String(s.id) === String(currentId)
  );

  if (!student) return;

  document.getElementById("editStudentName").value =
    student.name || "";

  document.getElementById("editStudentEmail").value =
    student.email || "";

  document.getElementById("editStudentCourse").value =
    student.course || "";

  document.getElementById("studentProfileForm")
    .addEventListener("submit", function(event) {

      event.preventDefault();

      const updatedName =
        document.getElementById("editStudentName").value.trim();

      const updatedEmail =
        document.getElementById("editStudentEmail").value.trim();

      const updatedCourse =
        document.getElementById("editStudentCourse").value.trim();

      if (!updatedName || !updatedCourse) {
        alert("Name and Course are required.");
        return;
      }

      const allStudents = JSON.parse(
        localStorage.getItem("students") || "[]"
      );

      const index = allStudents.findIndex(
        s => String(s.id) === String(currentId)
      );

      if (index === -1) {
        alert("Student record not found.");
        return;
      }

      allStudents[index].name = updatedName;
      allStudents[index].email = updatedEmail;
      allStudents[index].course = updatedCourse;

      localStorage.setItem(
        "students",
        JSON.stringify(allStudents)
      );

      document.getElementById("studentName").textContent =
        updatedName;

      document.getElementById("studentEmail").textContent =
        updatedEmail || "--";

      document.getElementById("studentCourse").textContent =
        updatedCourse;

      document.getElementById("welcomeStudent").textContent =
        "Welcome, " + updatedName + "!";

      document.getElementById("profileUpdateMessage").textContent =
        "Profile updated successfully!";

      document.getElementById("profileUpdateMessage").style.color =
        "green";
    });
}


// Load edit profile form
if (
  localStorage.getItem("studentLogin") === "true" &&
  localStorage.getItem("currentStudentId")
) {
  loadStudentProfileForm();
}


// ===============================
// STUDENT CHANGE PASSWORD
// ===============================

document.getElementById("changePasswordForm")
  .addEventListener("submit", function(event) {

    event.preventDefault();

    const currentPassword =
      document.getElementById("currentPassword").value;

    const newPassword =
      document.getElementById("newPassword").value;

    const confirmPassword =
      document.getElementById("confirmPassword").value;

    const studentId =
      localStorage.getItem("currentStudentId");

    const students = JSON.parse(
      localStorage.getItem("students") || "[]"
    );

    const student = students.find(
      s => String(s.id) === String(studentId)
    );

    const message = document.getElementById("passwordMessage");

    if (!student) {
      message.textContent = "Student account not found.";
      message.style.color = "red";
      return;
    }

    const savedPassword = student.password || "student123";

    if (currentPassword !== savedPassword) {
      message.textContent = "Current password is incorrect.";
      message.style.color = "red";
      return;
    }

    if (newPassword.length < 6) {
      message.textContent =
        "New password must be at least 6 characters.";
      message.style.color = "red";
      return;
    }

    if (newPassword !== confirmPassword) {
      message.textContent = "New passwords do not match.";
      message.style.color = "red";
      return;
    }

    if (currentPassword === newPassword) {
      message.textContent =
        "New password must be different from current password.";
      message.style.color = "red";
      return;
    }

    student.password = newPassword;

    localStorage.setItem(
      "students",
      JSON.stringify(students)
    );

    document.getElementById("changePasswordForm").reset();

    message.textContent =
      "Password updated successfully!";

    message.style.color = "green";
  });
