
const defaultAdmin = {
  name: "Admin",
  email: "",
  phone: "",
  username: "admin"
};

function getAdminProfile() {
  return JSON.parse(localStorage.getItem("adminProfile")) || defaultAdmin;
}

function loadSettings() {
  const admin = getAdminProfile();

  document.getElementById("adminName").value = admin.name;
  document.getElementById("adminEmail").value = admin.email;
  document.getElementById("adminPhone").value = admin.phone;
  document.getElementById("adminUsername").value = admin.username;
}

document.getElementById("settingsForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const admin = {
    name: document.getElementById("adminName").value.trim(),
    email: document.getElementById("adminEmail").value.trim(),
    phone: document.getElementById("adminPhone").value.trim(),
    username: document.getElementById("adminUsername").value.trim()
  };

  if (!admin.name || !admin.username) {
    alert("Name and username are required.");
    return;
  }

  localStorage.setItem("adminProfile", JSON.stringify(admin));
  document.getElementById("profileMessage").textContent = "Profile updated successfully!";
});

document.getElementById("passwordForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const current = document.getElementById("currentPassword").value;
  const newPass = document.getElementById("newPassword").value;
  const confirm = document.getElementById("confirmPassword").value;

  const savedPassword = localStorage.getItem("adminPassword") || "12345";

  if (current !== savedPassword) {
    document.getElementById("passwordMessage").textContent = "Current password is incorrect.";
    return;
  }

  if (newPass.length < 5) {
    document.getElementById("passwordMessage").textContent = "Password must contain at least 5 characters.";
    return;
  }

  if (newPass !== confirm) {
    document.getElementById("passwordMessage").textContent = "New passwords do not match.";
    return;
  }

  localStorage.setItem("adminPassword", newPass);
  document.getElementById("passwordMessage").textContent = "Password updated successfully!";
  document.getElementById("passwordForm").reset();
});

loadSettings();
