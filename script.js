// Chennai College of Arts & Science - 9 UG Courses
const courses = [
    "B.Sc - Visual Communication",
    "B.Sc - Computer Science",
    "B.Sc - Computer Science with Data Science",
    "B.Sc - Computer Science with AI",
    "BCA - Computer Application",
    "B.Com - General",
    "B.Com - Computer Application",
    "B.Com - Accounting & Finance",
    "BBA - Business Administration"
];

// Admin Username & Password source
const ADMIN_USERNAME = "CCAS";
const ADMIN_SECRET = "CCAS@123";
let ADMIN_PASS_HASH = "";

document.addEventListener("DOMContentLoaded", async function () {
    populateCourses();
    setupFormListeners();
    if (window.crypto && window.crypto.subtle) {
        ADMIN_PASS_HASH = await sha256Hex(ADMIN_SECRET);
    }
});

function populateCourses() {
    const courseList = document.getElementById("courseList");
    const selectedCourse = document.getElementById("selectedCourse");
    const courseFilter = document.getElementById("courseFilter");

    courses.forEach(courseName => {
        if (courseList) {
            const card = document.createElement("div");
            card.className = "course-item";
            card.innerHTML = `
                <h3>${courseName}</h3>
                <button type="button" class="btn-select" onclick="chooseCourse('${courseName.replace(/'/g, "\\'")}')">Book Seat</button>
            `;
            courseList.appendChild(card);
        }

        if (selectedCourse) {
            const opt1 = document.createElement("option");
            opt1.value = courseName;
            opt1.textContent = courseName;
            selectedCourse.appendChild(opt1);
        }

        if (courseFilter) {
            const opt2 = document.createElement("option");
            opt2.value = courseName;
            opt2.textContent = courseName;
            courseFilter.appendChild(opt2);
        }
    });
}

function chooseCourse(courseName) {
    switchView("student");
    const courseSelect = document.getElementById("selectedCourse");
    const formSection = document.getElementById("bookingFormSection");
    if (courseSelect) courseSelect.value = courseName;
    if (formSection) formSection.scrollIntoView({ behavior: "smooth" });
}

function switchView(view) {
    const studentSec = document.getElementById("studentSection");
    const adminSec = document.getElementById("adminSection");
    const navStudent = document.getElementById("navStudent");
    const navAdmin = document.getElementById("navAdmin");

    if (!studentSec || !adminSec) return;

    if (view === "student") {
        studentSec.style.display = "block";
        adminSec.style.display = "none";
        if (navStudent) navStudent.classList.add("active");
        if (navAdmin) navAdmin.classList.remove("active");
    } else {
        studentSec.style.display = "none";
        adminSec.style.display = "block";
        if (navAdmin) navAdmin.classList.add("active");
        if (navStudent) navStudent.classList.remove("active");
    }
}

async function sha256Hex(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
}

function setupFormListeners() {
    const admissionForm = document.getElementById("admissionForm");
    if (admissionForm) {
        admissionForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const phoneInput = document.getElementById("phone").value.trim();
            const applications = JSON.parse(localStorage.getItem("ccas_admissions")) || [];
            const msgBox = document.getElementById("bookingSuccessMsg");

            // Check if this mobile number is already registered
            const existingApp = applications.find(app => app.phone === phoneInput);
            if (existingApp) {
                if (msgBox) {
                    msgBox.className = "alert-warning";
                    msgBox.style.display = "block";
                    msgBox.innerHTML = `⚠️ Already Registered! Mobile number <strong>${phoneInput}</strong> is already registered under Application ID <strong>${existingApp.id}</strong> (<strong>${existingApp.course}</strong> — Status: <strong>${existingApp.status}</strong>).`;
                }
                return;
            }

            const appId = "CCAS2026-" + (1001 + applications.length);

            const newApp = {
                id: appId,
                name: document.getElementById("studentName").value.trim(),
                phone: phoneInput,
                email: document.getElementById("email").value.trim(),
                hscGroup: document.getElementById("hscGroup").value,
                hscMarks: document.getElementById("hscMarks").value,
                course: document.getElementById("selectedCourse").value,
                status: "Pending",
                date: new Date().toLocaleDateString()
            };

            applications.push(newApp);
            localStorage.setItem("ccas_admissions", JSON.stringify(applications));

            if (msgBox) {
                msgBox.className = "alert-success";
                msgBox.style.display = "block";
                msgBox.innerHTML = `✅ Pre-Admission Booked Successfully! Your Application ID is <strong>${appId}</strong> for <strong>${newApp.course}</strong>. Our admission cell will contact you shortly.`;
            }

            this.reset();
        });
    }

    const adminLoginForm = document.getElementById("adminLoginForm");
    if (adminLoginForm) {
        adminLoginForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            const user = document.getElementById("adminUser").value.trim();
            const pass = document.getElementById("adminPass").value;

            if (!window.crypto || !window.crypto.subtle) {
                alert("Please run via Live Server (http://127.0.0.1:5500) to verify login.");
                return;
            }

            if (!ADMIN_PASS_HASH) {
                ADMIN_PASS_HASH = await sha256Hex(ADMIN_SECRET);
            }

            const enteredHash = await sha256Hex(pass);

            if (user === ADMIN_USERNAME && enteredHash === ADMIN_PASS_HASH) {
                document.getElementById("adminLoginBox").style.display = "none";
                document.getElementById("adminDashboard").style.display = "block";
                renderAdminTable();
            } else {
                alert("Invalid Admin Credentials!");
            }
        });
    }
}

function logoutAdmin() {
    document.getElementById("adminLoginBox").style.display = "block";
    document.getElementById("adminDashboard").style.display = "none";
    document.getElementById("adminLoginForm").reset();
}

function renderAdminTable() {
    const applications = JSON.parse(localStorage.getItem("ccas_admissions")) || [];
    const searchQuery = document.getElementById("searchInput").value.toLowerCase();
    const filterCourse = document.getElementById("courseFilter").value;
    const tbody = document.getElementById("applicationsTableBody");

    document.getElementById("totalCount").textContent = applications.length;
    document.getElementById("pendingCount").textContent = applications.filter(a => a.status === "Pending").length;
    document.getElementById("approvedCount").textContent = applications.filter(a => a.status === "Approved").length;

    tbody.innerHTML = "";

    const filtered = applications.filter(app => {
        const matchesSearch = app.name.toLowerCase().includes(searchQuery) || app.id.toLowerCase().includes(searchQuery);
        const matchesCourse = filterCourse === "ALL" || app.course === filterCourse;
        return matchesSearch && matchesCourse;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No pre-admission records found.</td></tr>`;
        return;
    }

    filtered.forEach(app => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td><strong>${app.id}</strong></td>
            <td>${app.name}<br><small style="color:#666">${app.email}</small></td>
            <td>${app.hscGroup}<br><strong>${app.hscMarks} / 600</strong></td>
            <td>${app.course}</td>
            <td>${app.phone}</td>
            <td><span class="badge ${app.status}">${app.status}</span></td>
            <td>
                <button type="button" class="action-btn btn-approve" onclick="updateStatus('${app.id}', 'Approved')">Approve</button>
                <button type="button" class="action-btn btn-reject" onclick="updateStatus('${app.id}', 'Rejected')">Reject</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function updateStatus(appId, newStatus) {
    let applications = JSON.parse(localStorage.getItem("ccas_admissions")) || [];
    applications = applications.map(app => {
        if (app.id === appId) {
            app.status = newStatus;
        }
        return app;
    });
    localStorage.setItem("ccas_admissions", JSON.stringify(applications));
    renderAdminTable();
}