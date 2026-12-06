
(function () {
  const params = new URLSearchParams(window.location.search);
  const studentId = params.get("id");

  const students = JSON.parse(
    localStorage.getItem("students") || "[]"
  );

  const results = JSON.parse(
    localStorage.getItem("studentResults") || "[]"
  );

  const student = students.find(
    s => String(s.id) === String(studentId)
  );

  const result = results.find(
    r => String(r.studentId) === String(studentId)
  );

  if (!student || !result) {
    document.getElementById("studentName").textContent =
      "Marksheet Not Found";
    return;
  }

  // Change school name here
  document.getElementById("schoolName").textContent =
    "YOUR SCHOOL NAME";

  document.getElementById("studentName").textContent =
    student.name;

  document.getElementById("studentRoll").textContent =
    student.roll;

  document.getElementById("studentClass").textContent =
    student.course;

  const currentYear = new Date().getFullYear();

  document.getElementById("academicSession").textContent =
    (currentYear - 1) + "-" + currentYear;

  document.getElementById("resultDate").textContent =
    result.updatedAt
      ? new Date(result.updatedAt).toLocaleDateString("en-IN")
      : new Date().toLocaleDateString("en-IN");

  const tbody = document.getElementById("marksTableBody");

  tbody.innerHTML = result.subjects.map((subject, index) => {
    const passed = Number(subject.marks) >= 40;

    return `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(subject.name)}</td>
        <td>100</td>
        <td>${Number(subject.marks)}</td>
        <td style="color:${passed ? 'green' : 'red'};font-weight:bold;">
          ${passed ? "Pass" : "Fail"}
        </td>
      </tr>
    `;
  }).join("");

  document.getElementById("totalMarks").textContent =
    result.total;

  document.getElementById("overallStatus").textContent =
    result.status;

  document.getElementById("percentage").textContent =
    Number(result.percentage).toFixed(2) + "%";

  document.getElementById("grade").textContent =
    result.grade;

  const finalResult = document.getElementById("finalResult");

  finalResult.textContent = result.status;
  finalResult.className =
    result.status === "Pass" ? "pass" : "fail";

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }
})();
