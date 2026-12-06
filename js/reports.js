
// EduManage Reports & Analytics

function readStorage(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Storage error:", key, error);
    return [];
  }
}

function reportMoney(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function reportEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function getTodayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Read existing project data
const students = readStorage("students");
const faculty = readStorage("facultyMembers");
const attendance = readStorage("attendanceRecords");
const results = readStorage("studentResults");
const fees = readStorage("feeRecords");

// Main statistics
function loadMainStatistics() {
  document.getElementById("reportStudents").textContent =
    students.length;

  document.getElementById("reportFaculty").textContent =
    faculty.length;

  document.getElementById("reportResults").textContent =
    results.length;

  const passCount = results.filter(result =>
    String(result.status || "").toLowerCase() === "pass"
  ).length;

  const failCount = results.filter(result =>
    String(result.status || "").toLowerCase() === "fail"
  ).length;

  document.getElementById("reportPass").textContent = passCount;
  document.getElementById("reportFail").textContent = failCount;
}

// Fees statistics
function loadFeesStatistics() {
  let totalFees = 0;
  let collected = 0;

  fees.forEach(record => {
    totalFees += Number(record.totalFee || 0);
    collected += Number(record.paidAmount || 0);
  });

  const pending = Math.max(0, totalFees - collected);

  document.getElementById("reportTotalFees").textContent =
    reportMoney(totalFees);

  document.getElementById("reportCollected").textContent =
    reportMoney(collected);

  document.getElementById("reportPending").textContent =
    reportMoney(pending);

  // Add date-wise collection filter automatically
  const feesSection =
    document.getElementById("reportTotalFees").closest(".report-section");

  if (!feesSection || document.getElementById("collectionDate")) return;

  const dailyReport = document.createElement("div");

  dailyReport.id = "dailyCollectionReport";

  dailyReport.innerHTML = `
    <div style="
      background:#f8fafc;
      border:1px solid #e2e8f0;
      border-radius:12px;
      padding:18px;
      margin-top:18px;
    ">

      <h3 style="color:#142b50;margin:0 0 15px;">
        📅 Date-wise Collection Report
      </h3>

      <div style="max-width:300px;margin-bottom:18px;">
        <label for="collectionDate"
          style="display:block;font-weight:600;margin-bottom:7px;">
          Select Payment Date
        </label>

        <input
          type="date"
          id="collectionDate"
          value="${getTodayDate()}"
          style="
            width:100%;
            padding:11px;
            border:1px solid #d5dbe5;
            border-radius:7px;
            box-sizing:border-box;
            background:white;
          "
        >
      </div>

      <div style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(170px,1fr));
        gap:12px;
      ">

        <div style="
          background:white;
          padding:16px;
          border-radius:10px;
          border-left:4px solid #16a34a;
        ">
          <p style="margin:0 0 8px;color:#666;">
            Total Collection
          </p>
          <h2 id="dailyTotalCollection"
            style="margin:0;color:#15803d;">₹0</h2>
        </div>

        <div style="background:white;padding:16px;border-radius:10px;">
          <p style="margin:0 0 8px;color:#666;">Cash</p>
          <h2 id="dailyCash" style="margin:0;color:#142b50;">₹0</h2>
        </div>

        <div style="background:white;padding:16px;border-radius:10px;">
          <p style="margin:0 0 8px;color:#666;">UPI</p>
          <h2 id="dailyUPI" style="margin:0;color:#142b50;">₹0</h2>
        </div>

        <div style="background:white;padding:16px;border-radius:10px;">
          <p style="margin:0 0 8px;color:#666;">Card</p>
          <h2 id="dailyCard" style="margin:0;color:#142b50;">₹0</h2>
        </div>

        <div style="background:white;padding:16px;border-radius:10px;">
          <p style="margin:0 0 8px;color:#666;">Bank Transfer</p>
          <h2 id="dailyBank" style="margin:0;color:#142b50;">₹0</h2>
        </div>

        <div style="background:white;padding:16px;border-radius:10px;">
          <p style="margin:0 0 8px;color:#666;">Other Modes</p>
          <h2 id="dailyOther" style="margin:0;color:#142b50;">₹0</h2>
        </div>

      </div>

      <p id="dailyPaymentCount"
        style="margin:15px 0 0;color:#64748b;font-size:13px;">
        Total payments: 0
      </p>

      <p style="margin:7px 0 0;color:#64748b;font-size:12px;">
        Collection is calculated using individual payment dates.
        Payments without a saved date are not included.
      </p>

    </div>
  `;

  const feeGrid = feesSection.querySelector(".report-grid");

  if (feeGrid) {
    feeGrid.insertAdjacentElement("afterend", dailyReport);
  } else {
    feesSection.appendChild(dailyReport);
  }

  document.getElementById("collectionDate").addEventListener(
    "change",
    loadDailyCollection
  );

  loadDailyCollection();
}

// Date-wise fee collection
function loadDailyCollection() {
  const dateInput = document.getElementById("collectionDate");

  if (!dateInput) return;

  const selectedDate = dateInput.value;

  let total = 0;
  let cash = 0;
  let upi = 0;
  let card = 0;
  let bank = 0;
  let other = 0;
  let paymentCount = 0;

  fees.forEach(record => {
    const payments = Array.isArray(record.payments)
      ? record.payments
      : [];

    payments.forEach(payment => {
      if (payment.paymentDate !== selectedDate) return;

      const amount = Number(payment.amount || 0);

      if (!Number.isFinite(amount)) return;

      total += amount;
      paymentCount++;

      const mode = String(
        payment.paymentMode || ""
      ).toLowerCase().trim();

      if (mode === "cash") {
        cash += amount;
      } else if (mode === "upi") {
        upi += amount;
      } else if (mode === "card") {
        card += amount;
      } else if (
        mode === "bank transfer" ||
        mode === "bank"
      ) {
        bank += amount;
      } else {
        other += amount;
      }
    });

    // Support older records that have a single dated payment
    if (
      payments.length === 0 &&
      record.paymentDate === selectedDate
    ) {
      const amount = Number(record.paidAmount || 0);

      if (Number.isFinite(amount)) {
        total += amount;
        paymentCount++;

        const mode = String(
          record.paymentMode || ""
        ).toLowerCase().trim();

        if (mode === "cash") cash += amount;
        else if (mode === "upi") upi += amount;
        else if (mode === "card") card += amount;
        else if (mode === "bank transfer" || mode === "bank") {
          bank += amount;
        } else {
          other += amount;
        }
      }
    }
  });

  document.getElementById("dailyTotalCollection").textContent =
    reportMoney(total);

  document.getElementById("dailyCash").textContent =
    reportMoney(cash);

  document.getElementById("dailyUPI").textContent =
    reportMoney(upi);

  document.getElementById("dailyCard").textContent =
    reportMoney(card);

  document.getElementById("dailyBank").textContent =
    reportMoney(bank);

  document.getElementById("dailyOther").textContent =
    reportMoney(other);

  document.getElementById("dailyPaymentCount").textContent =
    "Total payments: " + paymentCount;
}

// Overall attendance statistics
function loadMainAttendanceRate() {
  let present = 0;
  let absent = 0;
  let late = 0;

  attendance.forEach(record => {
    const status = String(record.status || "").toLowerCase();

    if (status === "present") present++;
    else if (status === "absent") absent++;
    else if (status === "late") late++;
  });

  const total = present + absent + late;

  const attendanceRate = total
    ? Math.round(((present + late) / total) * 100)
    : 0;

  document.getElementById("reportAttendance").textContent =
    attendanceRate + "%";
}

// Course-wise attendance report
function loadAttendanceReport() {
  const container =
    document.getElementById("attendanceSummary");

  const courseAttendance = {};

  attendance.forEach(record => {
    const student = students.find(item =>
      String(item.id) === String(record.studentId)
    );

    const course = student
      ? (student.course || "Not Assigned")
      : "Student Not Found";

    if (!courseAttendance[course]) {
      courseAttendance[course] = {
        present: 0,
        absent: 0,
        late: 0,
        total: 0
      };
    }

    const data = courseAttendance[course];
    const status = String(record.status || "").toLowerCase();

    if (status === "present") {
      data.present++;
      data.total++;
    } else if (status === "absent") {
      data.absent++;
      data.total++;
    } else if (status === "late") {
      data.late++;
      data.total++;
    }
  });

  const entries = Object.entries(courseAttendance)
    .filter(([course, data]) => data.total > 0);

  if (!entries.length) {
    container.textContent = "No attendance data available.";
    return;
  }

  container.innerHTML = entries.map(([course, data]) => {
    const attended = data.present + data.late;

    const percentage = data.total
      ? Math.round((attended / data.total) * 100)
      : 0;

    const presentWidth =
      data.present / data.total * 100;

    const lateWidth =
      data.late / data.total * 100;

    const absentWidth =
      data.absent / data.total * 100;

    return `
      <div style="
        padding:14px 0;
        border-bottom:1px solid #e8ebf0;
      ">

        <div style="
          display:flex;
          justify-content:space-between;
          align-items:center;
          flex-wrap:wrap;
          gap:8px;
          margin-bottom:12px;
        ">
          <b style="color:#142b50;font-size:16px;">
            ${reportEscape(course)}
          </b>

          <span style="
            background:#e0f2fe;
            color:#075985;
            padding:5px 10px;
            border-radius:20px;
            font-size:12px;
            font-weight:700;
          ">
            ${percentage}% Attendance
          </span>
        </div>

        <div style="
          display:grid;
          grid-template-columns:repeat(3,1fr);
          gap:8px;
          margin-bottom:12px;
        ">

          <div style="
            background:#dcfce7;
            padding:10px;
            border-radius:8px;
          ">
            <div style="font-size:12px;color:#166534;">
              Present
            </div>
            <b style="color:#166534;font-size:19px;">
              ${data.present}
            </b>
          </div>

          <div style="
            background:#fef3c7;
            padding:10px;
            border-radius:8px;
          ">
            <div style="font-size:12px;color:#92400e;">
              Late
            </div>
            <b style="color:#92400e;font-size:19px;">
              ${data.late}
            </b>
          </div>

          <div style="
            background:#fee2e2;
            padding:10px;
            border-radius:8px;
          ">
            <div style="font-size:12px;color:#991b1b;">
              Absent
            </div>
            <b style="color:#991b1b;font-size:19px;">
              ${data.absent}
            </b>
          </div>

        </div>

        <div style="
          height:12px;
          display:flex;
          overflow:hidden;
          border-radius:20px;
          background:#e9edf3;
        ">
          <div style="
            width:${presentWidth}%;
            background:#16a34a;
          "></div>

          <div style="
            width:${lateWidth}%;
            background:#eab308;
          "></div>

          <div style="
            width:${absentWidth}%;
            background:#dc2626;
          "></div>
        </div>

        <p style="
          color:#777;
          font-size:12px;
          margin:7px 0 0;
        ">
          Total attendance entries: ${data.total}
        </p>

      </div>
    `;
  }).join("");
}

// Course-wise student report
function loadCourseReport() {
  const container = document.getElementById("courseChart");

  if (!students.length) {
    container.textContent = "No student data available.";
    return;
  }

  const courses = {};

  students.forEach(student => {
    const course = student.course || "Not Assigned";
    courses[course] = (courses[course] || 0) + 1;
  });

  const maxCount = Math.max(...Object.values(courses));

  container.innerHTML = Object.entries(courses).map(([course, count]) => `
    <div class="report-bar-row">
      <div class="report-bar-label">
        <span>${reportEscape(course)}</span>
        <b>${count} Students</b>
      </div>

      <div class="report-bar-bg">
        <div class="report-bar-fill"
          style="width:${count / maxCount * 100}%"></div>
      </div>
    </div>
  `).join("");
}

// Subject-wise average marks
function loadSubjectReport() {
  const container = document.getElementById("subjectChart");

  if (!results.length) {
    container.textContent = "No result data available.";
    return;
  }

  const subjectData = {};

  results.forEach(result => {
    (result.subjects || []).forEach(subject => {
      const name = subject.name || "Other";
      const marks = Number(subject.marks);

      if (!Number.isFinite(marks)) return;

      if (!subjectData[name]) {
        subjectData[name] = { total: 0, count: 0 };
      }

      subjectData[name].total += marks;
      subjectData[name].count++;
    });
  });

  const entries = Object.entries(subjectData);

  if (!entries.length) {
    container.textContent = "No subject marks available.";
    return;
  }

  container.innerHTML = entries.map(([name, data]) => {
    const average = data.total / data.count;

    return `
      <div class="report-bar-row">
        <div class="report-bar-label">
          <span>${reportEscape(name)}</span>
          <b>${average.toFixed(1)} / 100</b>
        </div>

        <div class="report-bar-bg">
          <div class="report-bar-fill"
            style="width:${Math.max(0, Math.min(100, average))}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

// Student result table
function loadResultTable() {
  const table = document.getElementById("resultReportTable");

  if (!results.length) {
    table.innerHTML =
      '<tr><td colspan="5">No results available.</td></tr>';
    return;
  }

  table.innerHTML = results.map(result => {
    const student = students.find(item =>
      String(item.id) === String(result.studentId)
    );

    const name = student ? student.name : "Unknown Student";
    const roll = student ? student.roll : "-";
    const percentage = Number(result.percentage || 0);
    const grade = result.grade || "-";

    const isPass =
      String(result.status || "").toLowerCase() === "pass";

    return `
      <tr>
        <td>${reportEscape(name)}</td>
        <td>${reportEscape(roll)}</td>
        <td>${percentage.toFixed(2)}%</td>
        <td>${reportEscape(grade)}</td>
        <td>
          <span class="report-status ${isPass ? "report-pass" : "report-fail"}">
            ${isPass ? "Pass" : "Fail"}
          </span>
        </td>
      </tr>
    `;
  }).join("");
}

// Load all reports
function loadAllReports() {
  loadMainStatistics();
  loadFeesStatistics();
  loadMainAttendanceRate();
  loadAttendanceReport();
  loadCourseReport();
  loadSubjectReport();
  loadResultTable();

  document.getElementById("reportUpdated").textContent =
    "Last generated: " + new Date().toLocaleString("en-IN");
}

loadAllReports();
