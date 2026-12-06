
/* ==========================================
   EDUMANAGE - SUPABASE AUTHENTICATION
   Admin Registration + Login
========================================== */

const sbClient = window.supabaseClient;

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const loginSection = document.getElementById("loginSection");
const registerSection = document.getElementById("registerSection");

function showSection(section) {
  if (loginSection) {
    loginSection.style.display = section === "login" ? "block" : "none";
  }

  if (registerSection) {
    registerSection.style.display = section === "register" ? "block" : "none";
  }
}

function showLoginMessage(message, type = "success") {
  const success = document.getElementById("loginSuccess");
  const error = document.getElementById("loginError");

  if (success) success.textContent = "";
  if (error) error.textContent = "";

  const target = type === "error" ? error : success;

  if (target) target.textContent = message;
}

function showRegisterMessage(message, type = "error") {
  const element = document.getElementById("registerMessage");

  if (!element) return;

  element.textContent = message;
  element.className = "form-message " +
    (type === "success" ? "success-message" : "error-message");
}

function setLoading(form, buttonId, loading, originalText) {
  const button = document.getElementById(buttonId);

  if (button) {
    button.disabled = loading;
    button.textContent = loading ? "Please wait..." : originalText;
  }

  if (form) {
    form.classList.toggle("auth-loading", loading);
  }
}

// ==========================================
// LOAD PROFILE FROM SUPABASE
// ==========================================

async function getSupabaseProfile(userId) {
  const { data, error } = await sbClient
    .from("profiles")
    .select("id, name, mobile, username, role")
    .eq("id", userId)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// ==========================================
// SAVE LOCAL SESSION FOR EXISTING APP PAGES
// ==========================================

async function activateAdminSession(authUser) {
  const profile = await getSupabaseProfile(authUser.id);

  const currentUser = {
    id: authUser.id,
    role: profile.role,
    name: profile.name || "",
    username: profile.username || "",
    email: authUser.email || "",
    mobile: profile.mobile || ""
  };

  localStorage.setItem("adminLogin", "true");
  localStorage.setItem("adminCurrentUser", JSON.stringify(currentUser));

  return currentUser;
}

// ==========================================
// SWITCH LOGIN / REGISTRATION
// ==========================================

document.getElementById("showRegister")?.addEventListener("click", function() {
  showSection("register");
});

document.getElementById("showLogin")?.addEventListener("click", function() {
  showSection("login");
});

// ==========================================
// SHOW / HIDE PASSWORD
// ==========================================

const togglePassword = document.getElementById("togglePassword");

if (togglePassword) {
  togglePassword.addEventListener("click", function() {
    const field = document.getElementById("password");

    if (!field) return;

    field.type = field.type === "password" ? "text" : "password";
    this.textContent = field.type === "password" ? "Show" : "Hide";
  });
}

// ==========================================
// CHECK EXISTING SUPABASE SESSION
// ==========================================

async function checkExistingSession() {
  try {
    const { data, error } = await sbClient.auth.getSession();

    if (error) throw error;

    if (!data.session) {
      localStorage.removeItem("adminLogin");
      localStorage.removeItem("adminCurrentUser");
      return;
    }

    await activateAdminSession(data.session.user);
    window.location.replace("pages/dashboard.html");

  } catch (error) {
    console.error("Session check:", error.message);

    localStorage.removeItem("adminLogin");
    localStorage.removeItem("adminCurrentUser");
  }
}

// ==========================================
// ADMIN REGISTRATION
// ==========================================

if (registerForm) {
  registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!sbClient) {
      showRegisterMessage("Supabase connection not found.");
      return;
    }

    const name = document.getElementById("regName").value.trim();
    const username = document.getElementById("regUsername").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const mobile = document.getElementById("regMobile").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirmPassword =
      document.getElementById("regConfirmPassword").value;

    showRegisterMessage("");

    if (!name || !username || !email || !mobile || !password || !confirmPassword) {
      showRegisterMessage("Please fill all fields.");
      return;
    }

    if (username.length < 3) {
      showRegisterMessage("Username must be at least 3 characters.");
      return;
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
      showRegisterMessage("Username can contain letters, numbers, dot, underscore and hyphen only.");
      return;
    }

    if (!/^[0-9]{10}$/.test(mobile)) {
      showRegisterMessage("Enter a valid 10 digit mobile number.");
      return;
    }

    if (password.length < 6) {
      showRegisterMessage("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      showRegisterMessage("Passwords do not match.");
      return;
    }

    setLoading(registerForm, "registerButton", true, "Create Account →");

    try {
      const { data, error } = await sbClient.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            name: name,
            username: username,
            mobile: mobile
          }
        }
      });

      if (error) throw error;

      registerForm.reset();

      if (data.session && data.user) {
        await activateAdminSession(data.user);

        showRegisterMessage("Account created successfully! Opening dashboard...", "success");

        setTimeout(function() {
          window.location.replace("pages/dashboard.html");
        }, 800);

      } else {
        showSection("login");

        const emailField = document.getElementById("loginEmail");
        if (emailField) emailField.value = email;

        showLoginMessage(
          "Registration successful! Please verify your email using the link sent to your inbox, then login.",
          "success"
        );
      }

    } catch (error) {
      console.error("Registration error:", error);

      let message = error.message || "Registration failed.";

      if (
        message.toLowerCase().includes("duplicate") ||
        message.toLowerCase().includes("unique")
      ) {
        message = "This username is already registered. Please choose another.";
      }

      showRegisterMessage(message);

    } finally {
      setLoading(registerForm, "registerButton", false, "Create Account →");
    }
  });
}

// ==========================================
// ADMIN LOGIN
// ==========================================

if (loginForm) {
  loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!sbClient) {
      showLoginMessage("Supabase connection not found.", "error");
      return;
    }

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    showLoginMessage("");

    if (!email || !password) {
      showLoginMessage("Please enter email and password.", "error");
      return;
    }

    setLoading(loginForm, "loginButton", true, "Sign In →");

    try {
      const { data, error } = await sbClient.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("Login failed. User not found.");
      }

      await activateAdminSession(data.user);

      window.location.replace("pages/dashboard.html");

    } catch (error) {
      console.error("Login error:", error);

      let message = error.message || "Incorrect email or password.";

      if (message.toLowerCase().includes("email not confirmed")) {
        message = "Please verify your email before logging in.";
      } else if (
        message.toLowerCase().includes("invalid login credentials")
      ) {
        message = "Incorrect email or password. Please check your details.";
      } else if (
        message.toLowerCase().includes("no rows") ||
        message.toLowerCase().includes("single")
      ) {
        message = "Your account profile was not found. Please contact Super Admin.";
      }

      showLoginMessage(message, "error");

    } finally {
      setLoading(loginForm, "loginButton", false, "Sign In →");
    }
  });
}

// ==========================================
// START AUTHENTICATION
// ==========================================

if (sbClient) {
  checkExistingSession();
} else {
  showLoginMessage(
    "Supabase could not load. Check your internet connection and configuration.",
    "error"
  );
}

// ==========================================
// ADMIN LOGOUT
// ==========================================

window.logoutUser = async function () {
  try {
    const { error } = await sbClient.auth.signOut();

    if (error) {
      throw error;
    }

    localStorage.removeItem("adminLogin");
    localStorage.removeItem("adminCurrentUser");

    window.location.replace("/index.html");

  } catch (error) {
    console.error("Logout error:", error);
    alert("Logout failed: " + error.message);
  }
};
