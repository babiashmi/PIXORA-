
const $ = (id) => document.getElementById(id);

const loginForm = $("loginForm");
const registerForm = $("registerForm");
const resetForm = $("resetForm");

const loginCard = $("loginCard");
const registerCard = $("registerCard");
const forgotCard = $("forgotCard");
const dashboard = $("dashboard");

const STORAGE_KEY = "nexoraAccounts";
const SESSION_KEY = "nexoraSession";

// -----------------------------
// STORAGE
// -----------------------------

function getAccounts() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

function saveAccounts(accounts) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}

// Password hashing for this frontend demonstration
async function hashPassword(password, salt) {
    const encoder = new TextEncoder();

    const data = encoder.encode(salt + password);

    const hash = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(hash))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

function createSalt() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));

    return Array.from(bytes)
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// -----------------------------
// NAVIGATION
// -----------------------------

function showCard(card) {
    [loginCard, registerCard, forgotCard, dashboard]
        .forEach(item => item.classList.add("hidden"));

    card.classList.remove("hidden");
}

$("showRegister").addEventListener("click", () => {
    registerForm.reset();
    clearErrors();
    showCard(registerCard);
});

$("showLogin").addEventListener("click", () => {
    loginForm.reset();
    clearErrors();
    showCard(loginCard);
});

$("forgotBtn").addEventListener("click", () => {
    resetForm.reset();
    clearErrors();
    showCard(forgotCard);
});

$("backLogin").addEventListener("click", () => {
    loginForm.reset();
    clearErrors();
    showCard(loginCard);
});

// -----------------------------
// VALIDATION
// -----------------------------

function validEmail(email) {
    const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return pattern.test(email);
}

function passwordScore(password) {
    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    return score;
}

function clearErrors() {
    document.querySelectorAll(".error").forEach(item => {
        item.textContent = "";
    });

    document.querySelectorAll(".message").forEach(item => {
        item.textContent = "";
    });
}

function setMessage(element, message, success = false) {
    element.textContent = message;
    element.style.color = success ? "#50d99b" : "#ff777f";
}

// -----------------------------
// PASSWORD STRENGTH
// -----------------------------

$("regPassword").addEventListener("input", function () {

    const password = this.value;
    const score = passwordScore(password);

    const bars = document.querySelectorAll(".strength-bars span");

    const levels = [
        { name: "Weak", color: "#ff626d" },
        { name: "Medium", color: "#ffb347" },
        { name: "Good", color: "#55b9ff" },
        { name: "Strong", color: "#50d99b" }
    ];

    const level = password.length === 0 ? 0 :
        score <= 2 ? 1 :
        score === 3 ? 2 :
        score === 4 ? 3 : 4;

    bars.forEach((bar, index) => {
        bar.style.background =
            index < level ? levels[level - 1].color : "#293750";
    });

    $("strengthText").textContent =
        level === 0 ? "Not entered" : levels[level - 1].name;

    $("strengthText").style.color =
        level === 0 ? "#8ba9ff" : levels[level - 1].color;
});

// -----------------------------
// SHOW / HIDE PASSWORD
// -----------------------------

document.querySelectorAll(".toggle").forEach(button => {

    button.addEventListener("click", function () {

        const input = $(this.dataset.target);

        if (input.type === "password") {
            input.type = "text";
            this.textContent = "Hide";
        } else {
            input.type = "password";
            this.textContent = "Show";
        }
    });
});

// -----------------------------
// CREATE ACCOUNT
// -----------------------------

registerForm.addEventListener("submit", async function (event) {

    event.preventDefault();
    clearErrors();

    const name = $("regName").value.trim();
    const email = $("regEmail").value.trim().toLowerCase();
    const password = $("regPassword").value;
    const confirm = $("confirmPassword").value;

    let valid = true;

    if (name.length < 2) {
        $("regNameError").textContent =
            "Enter your full name.";
        valid = false;
    }

    if (!validEmail(email)) {
        $("regEmailError").textContent =
            "Enter a valid email address.";
        valid = false;
    }

    if (passwordScore(password) < 4) {
        $("regPasswordError").textContent =
            "Use at least 8 characters with uppercase, lowercase, number and symbol.";
        valid = false;
    }

    if (password !== confirm) {
        $("confirmError").textContent =
            "Passwords do not match.";
        valid = false;
    }

    if (!valid) return;

    const accounts = getAccounts();

    if (accounts.some(account => account.email === email)) {
        $("regEmailError").textContent =
            "This email is already registered.";
        return;
    }

    const button = registerForm.querySelector(".primary-btn");
    button.disabled = true;
    button.firstChild.textContent = "Creating...";

    try {
        const salt = createSalt();
        const passwordHash = await hashPassword(password, salt);

        accounts.push({
            name: name,
            email: email,
            salt: salt,
            passwordHash: passwordHash
        });

        saveAccounts(accounts);

        registerForm.reset();
        $("strengthText").textContent = "Not entered";

        document.querySelectorAll(".strength-bars span")
            .forEach(bar => bar.style.background = "#293750");

        setMessage(
            $("registerMessage"),
            "Account created successfully! Please sign in.",
            true
        );

        setTimeout(() => {
            showCard(loginCard);
            $("loginEmail").value = email;
        }, 1000);

    } catch (error) {
        setMessage(
            $("registerMessage"),
            "Unable to create account. Try again."
        );
    } finally {
        button.disabled = false;
        button.firstChild.textContent = "Create Account ";
    }
});

// -----------------------------
// LOGIN
// -----------------------------

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();
    clearErrors();

    const email = $("loginEmail").value.trim().toLowerCase();
    const password = $("loginPassword").value;

    let valid = true;

    if (!validEmail(email)) {
        $("loginEmailError").textContent =
            "Enter a valid email address.";
        valid = false;
    }

    if (password.length === 0) {
        $("loginPasswordError").textContent =
            "Password is required.";
        valid = false;
    }

    if (!valid) return;

    const accounts = getAccounts();

    const account = accounts.find(user => user.email === email);

    if (!account) {
        setMessage(
            $("loginMessage"),
            "Invalid email or password."
        );
        return;
    }

    const button = loginForm.querySelector(".primary-btn");
    button.disabled = true;
    button.firstChild.textContent = "Verifying...";

    try {
        const enteredHash = await hashPassword(
            password,
            account.salt
        );

        if (enteredHash !== account.passwordHash) {
            setMessage(
                $("loginMessage"),
                "Invalid email or password."
            );
            return;
        }

        const session = {
            email: account.email,
            createdAt: Date.now()
        };

        // Remember Me
        if ($("rememberMe").checked) {
            localStorage.setItem(
                SESSION_KEY,
                JSON.stringify(session)
            );
            sessionStorage.removeItem(SESSION_KEY);
        } else {
            sessionStorage.setItem(
                SESSION_KEY,
                JSON.stringify(session)
            );
            localStorage.removeItem(SESSION_KEY);
        }

        loginForm.reset();

        openDashboard(account);

    } catch (error) {
        setMessage(
            $("loginMessage"),
            "Login could not be completed. Try again."
        );
    } finally {
        button.disabled = false;
        button.firstChild.textContent = "Sign In ";
    }
});

// -----------------------------
// DASHBOARD
// -----------------------------

function openDashboard(account) {

    $("dashboardName").textContent = account.name;
    $("displayName").textContent = account.name;
    $("displayEmail").textContent = account.email;

    showCard(dashboard);
}

// -----------------------------
// FORGOT PASSWORD
// -----------------------------

resetForm.addEventListener("submit", async function (event) {

    event.preventDefault();
    clearErrors();

    const email = $("resetEmail").value.trim().toLowerCase();
    const password = $("newPassword").value;
    const confirm = $("resetConfirm").value;

    let valid = true;

    if (!validEmail(email)) {
        $("resetEmailError").textContent =
            "Enter a valid email address.";
        valid = false;
    }

    if (passwordScore(password) < 4) {
        $("newPasswordError").textContent =
            "Enter a strong password.";
        valid = false;
    }

    if (password !== confirm) {
        $("resetConfirmError").textContent =
            "Passwords do not match.";
        valid = false;
    }

    if (!valid) return;

    const accounts = getAccounts();

    const index = accounts.findIndex(
        account => account.email === email
    );

    if (index === -1) {
        setMessage(
            $("resetMessage"),
            "No account found with this email."
        );
        return;
    }

    const button = resetForm.querySelector(".primary-btn");
    button.disabled = true;
    button.firstChild.textContent = "Updating...";

    try {
        const salt = createSalt();
        const passwordHash = await hashPassword(password, salt);

        accounts[index].salt = salt;
        accounts[index].passwordHash = passwordHash;

        saveAccounts(accounts);

        resetForm.reset();

        setMessage(
            $("resetMessage"),
            "Password updated successfully. Please sign in.",
            true
        );

        setTimeout(() => {
            showCard(loginCard);
            $("loginEmail").value = email;
        }, 1200);

    } catch (error) {
        setMessage(
            $("resetMessage"),
            "Unable to update password. Try again."
        );
    } finally {
        button.disabled = false;
        button.firstChild.textContent = "Reset Password ";
    }
});

// -----------------------------
// LOGOUT
// -----------------------------

$("logoutBtn").addEventListener("click", function () {

    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);

    loginForm.reset();
    clearErrors();

    showCard(loginCard);
});

// -----------------------------
// RESTORE SESSION
// -----------------------------

function restoreSession() {

    const saved =
        sessionStorage.getItem(SESSION_KEY) ||
        localStorage.getItem(SESSION_KEY);

    if (!saved) return;

    try {
        const session = JSON.parse(saved);

        // Session expires after 7 days
        const age = Date.now() - session.createdAt;

        if (
            !session.email ||
            !Number.isFinite(session.createdAt) ||
            age < 0 ||
            age > 7 * 24 * 60 * 60 * 1000
        ) {
            localStorage.removeItem(SESSION_KEY);
            sessionStorage.removeItem(SESSION_KEY);
            return;
        }

        const account = getAccounts().find(
            user => user.email === session.email
        );

        if (account) {
            openDashboard(account);
        } else {
            localStorage.removeItem(SESSION_KEY);
            sessionStorage.removeItem(SESSION_KEY);
        }

    } catch (error) {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
    }
}

// -----------------------------
// START APPLICATION
// -----------------------------

restoreSession();
