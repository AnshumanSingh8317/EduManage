
const studentLoginForm = document.getElementById("studentLoginForm");

if (studentLoginForm) {

  studentLoginForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const roll = document.getElementById("studentRoll").value.trim();
    const password = document.getElementById("studentPassword").value;
    const error = document.getElementById("studentLoginError");

    const students = JSON.parse(
      localStorage.getItem("students") || "[]"
    );

    const student = students.find(s =>
      String(s.roll).toLowerCase() === roll.toLowerCase()
    );

    if (!student) {
      error.textContent = "Student Roll Number not found!";
      return;
    }

    const savedPassword = student.password || "student123";

    if (password !== savedPassword) {
      error.textContent = "Incorrect password!";
      return;
    }

    localStorage.setItem("studentLogin", "true");
    localStorage.setItem("currentStudentId", student.id);

    window.location.href = "student-dashboard.html";
  });
}
