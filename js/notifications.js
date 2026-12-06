
let notices = JSON.parse(localStorage.getItem("eduNotices") || "[]");
let editingNoticeId = null;

const noticeForm = document.getElementById("noticeForm");
const noticeList = document.getElementById("noticeList");
const courseSelect = document.getElementById("noticeCourse");


// ===============================
// SAVE NOTICES
// ===============================

function saveNotices() {
  localStorage.setItem("eduNotices", JSON.stringify(notices));
}


// ===============================
// LOAD COURSES IN DROPDOWN
// ===============================

function loadNoticeCourses() {
  const students = JSON.parse(
    localStorage.getItem("students") || "[]"
  );

  const courses = [
    ...new Set(
      students
        .map(student => String(student.course || "").trim())
        .filter(course => course !== "")
    )
  ].sort();

  courseSelect.innerHTML =
    '<option value="All Courses">All Courses</option>';

  courses.forEach(course => {
    const option = document.createElement("option");
    option.value = course;
    option.textContent = course;
    courseSelect.appendChild(option);
  });
}


// ===============================
// RENDER PUBLISHED NOTICES
// ===============================

function renderNotices() {
  noticeList.innerHTML = "";

  if (notices.length === 0) {
    noticeList.innerHTML = "<p>No notices published yet.</p>";
    return;
  }

  notices.slice().reverse().forEach(notice => {
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("h3");
    title.textContent = notice.title || "Untitled Notice";

    const category = document.createElement("p");
    category.textContent =
      "Category: " + (notice.category || "General");

    const target = document.createElement("p");
    target.textContent =
      "Target Course: " + (notice.targetCourse || "All Courses");

    const description = document.createElement("p");
    description.textContent = notice.description || "";

    const date = document.createElement("small");
    date.textContent = "Published: " + (notice.date || "");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.type = "button";
    editBtn.addEventListener("click", () => editNotice(notice.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.type = "button";
    deleteBtn.addEventListener("click", () => deleteNotice(notice.id));

    card.append(title, category, target, description, date);
    card.append(document.createElement("br"));
    card.append(editBtn, deleteBtn);

    noticeList.appendChild(card);
  });
}


// ===============================
// PUBLISH / UPDATE NOTICE
// ===============================

noticeForm.addEventListener("submit", function(e) {
  e.preventDefault();

  const title = document.getElementById("noticeTitle").value.trim();
  const category = document.getElementById("noticeCategory").value;
  const targetCourse = courseSelect.value;
  const description =
    document.getElementById("noticeDescription").value.trim();

  if (!title || !description || !targetCourse) {
    document.getElementById("noticeMessage").textContent =
      "Please fill all required fields.";

    return;
  }

  if (editingNoticeId !== null) {
    const index = notices.findIndex(
      n => String(n.id) === String(editingNoticeId)
    );

    if (index !== -1) {
      notices[index].title = title;
      notices[index].category = category;
      notices[index].targetCourse = targetCourse;
      notices[index].description = description;
    }

    document.getElementById("noticeMessage").textContent =
      "Notice updated successfully!";

  } else {
    const notice = {
      id: Date.now(),
      title,
      category,
      targetCourse,
      description,
      date: new Date().toLocaleDateString("en-IN")
    };

    notices.push(notice);

    document.getElementById("noticeMessage").textContent =
      "Notice published successfully!";
  }

  saveNotices();

  noticeForm.reset();
  courseSelect.value = "All Courses";

  editingNoticeId = null;

  document.getElementById("formHeading").textContent =
    "Create New Notice";

  document.getElementById("saveNoticeBtn").textContent =
    "Publish Notice";

  document.getElementById("cancelEditBtn").style.display =
    "none";

  renderNotices();
});


// ===============================
// EDIT NOTICE
// ===============================

function editNotice(id) {
  const notice = notices.find(
    n => String(n.id) === String(id)
  );

  if (!notice) return;

  editingNoticeId = id;

  document.getElementById("noticeTitle").value =
    notice.title || "";

  document.getElementById("noticeCategory").value =
    notice.category || "General";

  document.getElementById("noticeDescription").value =
    notice.description || "";

  // Purane notices ke liye All Courses default
  const targetCourse = notice.targetCourse || "All Courses";

  // Agar notice ka course dropdown mein nahi hai,
  // toh edit ke waqt uska option add kar do.
  const courseExists = Array.from(courseSelect.options).some(
    option => option.value === targetCourse
  );

  if (!courseExists && targetCourse !== "All Courses") {
    const option = document.createElement("option");
    option.value = targetCourse;
    option.textContent = targetCourse;
    courseSelect.appendChild(option);
  }

  courseSelect.value = targetCourse;

  document.getElementById("formHeading").textContent =
    "Edit Notice";

  document.getElementById("saveNoticeBtn").textContent =
    "Update Notice";

  document.getElementById("cancelEditBtn").style.display =
    "inline-block";

  document.getElementById("noticeMessage").textContent = "";

  window.scrollTo({ top: 0, behavior: "smooth" });
}


// ===============================
// DELETE NOTICE
// ===============================

function deleteNotice(id) {
  if (!confirm("Are you sure you want to delete this notice?")) {
    return;
  }

  notices = notices.filter(
    n => String(n.id) !== String(id)
  );

  saveNotices();
  renderNotices();
}


// ===============================
// CANCEL EDIT
// ===============================

document.getElementById("cancelEditBtn")
  .addEventListener("click", function() {

    noticeForm.reset();
    courseSelect.value = "All Courses";

    editingNoticeId = null;

    document.getElementById("formHeading").textContent =
      "Create New Notice";

    document.getElementById("saveNoticeBtn").textContent =
      "Publish Notice";

    document.getElementById("cancelEditBtn").style.display =
      "none";

    document.getElementById("noticeMessage").textContent = "";
  });


// ===============================
// INITIALIZE
// ===============================

loadNoticeCourses();
renderNotices();
