
(function() {
  const container = document.getElementById("profileContent");

  const params = new URLSearchParams(window.location.search);
  const studentId = params.get("id");

  const students = JSON.parse(localStorage.getItem("students") || "[]");

  const student = students.find(s =>
    String(s.id) === String(studentId)
  );

  function escapeHTML(value) {
    return String(value ?? "N/A").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function value(field) {
    return escapeHTML(student[field] || "N/A");
  }

  function detail(label, field, customValue) {
    return `
      <div class="detail-item">
        <span class="detail-label">${escapeHTML(label)}</span>
        <span class="detail-value">${customValue !== undefined
          ? customValue
          : value(field)}</span>
      </div>
    `;
  }

  function section(title, content) {
    return `
      <div class="profile-section">
        <h3>${escapeHTML(title)}</h3>
        <div class="detail-grid">${content}</div>
      </div>
    `;
  }

  if (!student) {
    container.innerHTML = `
      <div class="not-found">
        <h2>Student Profile Not Found!</h2>
        <p>Student record could not be found.</p>
        <button onclick="location.href='students.html'">
          Back to Students
        </button>
      </div>
    `;
    return;
  }

  const initials = String(student.name || "S")
    .trim()
    .charAt(0)
    .toUpperCase();

  const aadhaar = String(student.aadhaar || "");
  const maskedAadhaar = aadhaar.length === 12
    ? "XXXX-XXXX-" + aadhaar.slice(-4)
    : (aadhaar ? "Provided (format not verified)" : "N/A");

  // =================================
  // PROFILE MAIN CONTENT
  // =================================

  container.innerHTML = `
    <div class="profile-hero">
      <div id="photoContainer">
        <div class="photo-placeholder">${escapeHTML(initials)}</div>
      </div>

      <div>
        <h2 id="profileName">${value("name")}</h2>
        <p>Roll Number: ${value("roll")}</p>
        <p>Course: ${value("course")}</p>
        <p>Student ID: ${value("id")}</p>
        <p>Status: ${value("studentStatus")}</p>
      </div>
    </div>

    <div class="profile-actions">
      <button id="editButton">✏️ Edit Student</button>
      <button onclick="window.print()">🖨️ Print Profile</button>
      <button class="back-btn" onclick="location.href='students.html'">
        ← Back to Students
      </button>
    </div>

    <div id="profileSections"></div>

    <div class="profile-section">
      <h3>7. Uploaded Photograph & Documents</h3>
      <div id="documentArea">Loading uploaded files...</div>
    </div>

    <div class="profile-section">
      <h3>8. Attendance Summary</h3>
      <div id="attendanceArea">Loading attendance...</div>
    </div>

    <div class="profile-section">
      <h3>9. Academic Results & Marksheet</h3>
      <div id="resultArea">Loading results...</div>
    </div>

    <div class="profile-section">
      <h3>10. Fees Summary</h3>
      <div id="feesArea">Loading fees...</div>
    </div>
  `;

  document.getElementById("editButton").onclick = function() {
    window.location.href =
      "students.html?edit=" + encodeURIComponent(student.id);
  };


  // =================================
  // PERSONAL / CONTACT / ACADEMIC DATA
  // =================================

  const sections = document.getElementById("profileSections");

  sections.innerHTML =
    section("1. Personal Information",
      detail("Full Name", "name") +
      detail("Date of Birth", "dob") +
      detail("Gender", "gender") +
      detail("Blood Group", "bloodGroup") +
      detail("Category", "category") +
      detail("Nationality", "nationality")
    ) +

    section("2. Contact Information",
      detail("Mobile / WhatsApp Number", "phone") +
      detail("Email Address", "email") +
      detail("Alternate Contact", "altPhone") +
      detail("Full Address", "address") +
      detail("City", "city") +
      detail("State", "state") +
      detail("PIN Code", "pinCode")
    ) +

    section("3. Academic Information",
      detail("Roll Number", "roll") +
      detail("Course", "course") +
      detail("Department", "department") +
      detail("Academic Session", "session") +
      detail("Semester / Year", "semester") +
      detail("Admission Date", "admissionDate") +
      detail("Previous School / College", "previousCollege") +
      detail("10th Percentage", "tenthPercentage") +
      detail("12th Percentage", "twelfthPercentage")
    ) +

    section("4. Parent / Guardian Details",
      detail("Father's Name", "fatherName") +
      detail("Father's Mobile", "fatherPhone") +
      detail("Mother's Name", "motherName") +
      detail("Mother's Mobile", "motherPhone") +
      detail("Guardian Name", "guardianName") +
      detail("Guardian Occupation", "guardianOccupation")
    ) +

    section("5. Identity Information",
      detail("Aadhaar Number", "aadhaar", escapeHTML(maskedAadhaar))
    ) +

    section("6. Additional Information",
      detail("Hostel Required", "hostel") +
      detail("Transport Required", "transport") +
      detail("Emergency Contact", "emergencyContact") +
      detail("Student Status", "studentStatus") +
      detail("Remarks", "remarks")
    );


  // =================================
  // PHOTO AND DOCUMENTS - INDEXED DB
  // =================================

  async function loadAttachments() {
    const area = document.getElementById("documentArea");

    try {
      if (!window.indexedDB) {
        area.textContent = "File storage is not supported in this browser.";
        return;
      }

      const request = indexedDB.open("EduManageStudentFiles", 1);

      request.onupgradeneeded = function() {
        if (!request.result.objectStoreNames.contains("studentAttachments")) {
          request.result.createObjectStore("studentAttachments", {
            keyPath: "studentId"
          });
        }
      };

      request.onerror = function() {
        area.textContent = "Could not load uploaded files.";
      };

      request.onsuccess = function() {
        const db = request.result;

        if (!db.objectStoreNames.contains("studentAttachments")) {
          area.textContent = "No uploaded files found.";
          db.close();
          return;
        }

        const transaction = db.transaction("studentAttachments", "readonly");
        const getRequest = transaction
          .objectStore("studentAttachments")
          .get(String(student.id));

        getRequest.onsuccess = function() {
          const attachments = getRequest.result;

          if (!attachments) {
            area.textContent = "No photo or documents uploaded for this student.";
            db.close();
            return;
          }

          let html = "";

          if (attachments.photo) {
            const photoURL = URL.createObjectURL(attachments.photo);

            document.getElementById("photoContainer").innerHTML = `
              <img
                class="profile-photo"
                src="${photoURL}"
                alt="Student Photo"
              >
            `;

            html += `<p><b>Student Photo:</b> Uploaded successfully</p>`;
          } else {
            html += `<p><b>Student Photo:</b> Not uploaded</p>`;
          }

          if (attachments.documents && attachments.documents.length) {
            html += "<h4>Student Documents</h4>";

            attachments.documents.forEach((document, index) => {
              if (!document.file) return;

              const fileURL = URL.createObjectURL(document.file);

              html += `
                <div class="document-link">
                  📄 ${escapeHTML(document.name)}
                  <br>
                  <a href="${fileURL}" target="_blank" rel="noopener">
                    View / Open Document
                  </a>
                  &nbsp; | &nbsp;
                  <a href="${fileURL}" download="${escapeHTML(document.name)}">
                    Download
                  </a>
                </div>
              `;
            });
          } else {
            html += "<p>No documents uploaded.</p>";
          }

          area.innerHTML = html;
          db.close();
        };

        getRequest.onerror = function() {
          area.textContent = "Unable to read uploaded documents.";
          db.close();
        };
      };

    } catch (error) {
      console.error(error);
      area.textContent = "Error loading uploaded files.";
    }
  }

  loadAttachments();


  // =================================
  // ATTENDANCE SUMMARY
  // =================================

  function loadAttendance() {
    const records = JSON.parse(
      localStorage.getItem("attendanceRecords") || "[]"
    );

    const attendance = records.filter(record =>
      String(record.studentId) === String(student.id)
    );

    const total = attendance.length;
    const present = attendance.filter(r => r.status === "Present").length;
    const absent = attendance.filter(r => r.status === "Absent").length;
    const late = attendance.filter(r => r.status === "Late").length;

    const percentage = total
      ? Math.round(((present + late) / total) * 100)
      : 0;

    document.getElementById("attendanceArea").innerHTML = `
      <div class="summary-grid">
        <div class="summary-card">Total Classes<strong>${total}</strong></div>
        <div class="summary-card">Present<strong>${present}</strong></div>
        <div class="summary-card">Absent<strong>${absent}</strong></div>
        <div class="summary-card">Late<strong>${late}</strong></div>
        <div class="summary-card">Attendance Percentage<strong>${percentage}%</strong></div>
      </div>
    `;
  }

  loadAttendance();


  // =================================
  // RESULTS SUMMARY
  // =================================

  function loadResults() {
    const results = JSON.parse(
      localStorage.getItem("studentResults") || "[]"
    );

    const result = results.find(r =>
      String(r.studentId) === String(student.id)
    );

    const area = document.getElementById("resultArea");

    if (!result) {
      area.textContent = "No result has been published for this student.";
      return;
    }

    const subjects = Array.isArray(result.subjects)
      ? result.subjects
      : [];

    let html = `
      <div class="summary-grid">
        <div class="summary-card">Total Marks<strong>${escapeHTML(result.total)}/500</strong></div>
        <div class="summary-card">Percentage<strong>${escapeHTML(result.percentage)}%</strong></div>
        <div class="summary-card">Grade<strong>${escapeHTML(result.grade)}</strong></div>
        <div class="summary-card">Result Status<strong>${escapeHTML(result.status)}</strong></div>
      </div>

      <h4>Subject-wise Marks</h4>
      <div class="profile-table-wrap">
        <table class="profile-table">
          <thead><tr><th>Subject</th><th>Marks</th></tr></thead>
          <tbody>
            ${subjects.map(subject => `
              <tr>
                <td>${escapeHTML(subject.name)}</td>
                <td>${escapeHTML(subject.marks)}/100</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <p><b>Last Updated:</b> ${escapeHTML(result.updatedAt || "N/A")}</p>
    `;

    area.innerHTML = html;
  }

  loadResults();


  // =================================
  // FEES SUMMARY
  // =================================

  function loadFees() {
    const feeRecords = JSON.parse(
      localStorage.getItem("feeRecords") || "[]"
    );

    const fee = feeRecords.find(record =>
      String(record.studentId) === String(student.id)
    );

    const area = document.getElementById("feesArea");

    if (!fee) {
      area.textContent = "No fee record available for this student.";
      return;
    }

    const totalFee = Number(fee.totalFee || 0);
    const paid = Number(fee.paidAmount || 0);
    const pending = Math.max(0, totalFee - paid);

    const payments = Array.isArray(fee.payments)
      ? fee.payments
      : [];

    const html = `
      <div class="summary-grid">
        <div class="summary-card">Total Fees<strong>₹${totalFee.toLocaleString("en-IN")}</strong></div>
        <div class="summary-card">Paid Amount<strong>₹${paid.toLocaleString("en-IN")}</strong></div>
        <div class="summary-card">Pending Amount<strong>₹${pending.toLocaleString("en-IN")}</strong></div>
      </div>

      <h4>Payment History</h4>
      <div class="profile-table-wrap">
        <table class="profile-table">
          <thead>
            <tr><th>Date</th><th>Amount</th><th>Payment Mode</th></tr>
          </thead>
          <tbody>
            ${payments.length
              ? payments.map(payment => `
                <tr>
                  <td>${escapeHTML(payment.paymentDate || "N/A")}</td>
                  <td>₹${Number(payment.amount || 0).toLocaleString("en-IN")}</td>
                  <td>${escapeHTML(payment.paymentMode || "N/A")}</td>
                </tr>
              `).join("")
              : '<tr><td colspan="3">No payment history found.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    `;

    area.innerHTML = html;
  }

  loadFees();

})();
