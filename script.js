import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  deleteDoc,
  doc,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAPsulLUU8eIr_-IUFWfMcMBxPZ31zznBw",
  authDomain: "ccas-admission.firebaseapp.com",
  projectId: "ccas-admission",
  storageBucket: "ccas-admission.firebasestorage.app",
  messagingSenderId: "192164671983",
  appId: "1:192164671983:web:b6f411ede3fa51ff17861a",
  measurementId: "G-XD4VH226EE"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const admissionsRef = collection(db, "admissions");

// DOM Elements
const admissionForm = document.getElementById("admissionForm");
const submitBtn = document.getElementById("submitBtn");
const statusMsg = document.getElementById("statusMsg");

const studentSection = document.getElementById("studentSection");
const adminLoginSection = document.getElementById("adminLoginSection");
const adminDashboard = document.getElementById("adminDashboard");

const adminToggleBtn = document.getElementById("adminToggleBtn");
const cancelLoginBtn = document.getElementById("cancelLoginBtn");
const adminLoginForm = document.getElementById("adminLoginForm");
const loginError = document.getElementById("loginError");
const logoutBtn = document.getElementById("logoutBtn");

const applicationsTable = document.getElementById("applicationsTable");
const totalCount = document.getElementById("totalCount");
const searchInput = document.getElementById("searchInput");
const exportCsvBtn = document.getElementById("exportCsvBtn");

let allApplications = [];
let unsubscribeLive = null;

// Show Status Message
function showStatus(text, isSuccess) {
  statusMsg.textContent = text;
  statusMsg.className = `status-msg ${isSuccess ? "status-success" : "status-error"}`;
  statusMsg.classList.remove("hidden");
}

// Submit Student Pre-Admission Form
admissionForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusMsg.classList.add("hidden");

  const name = document.getElementById("studentName").value.trim();
  const mobile = document.getElementById("mobile").value.trim();
  const email = document.getElementById("email").value.trim();
  const course = document.getElementById("course").value;
  const marks = document.getElementById("marks").value.trim();
  const school = document.getElementById("school").value.trim();

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    showStatus("Please enter a valid 10-digit Indian mobile number.", false);
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Checking & Submitting...";

  try {
    // 1. Duplicate Mobile Check in Firestore
    const dupQuery = query(admissionsRef, where("mobile", "==", mobile));
    const dupSnap = await getDocs(dupQuery);

    if (!dupSnap.empty) {
      showStatus(`Mobile number ${mobile} is already registered! Only one application per mobile number is allowed.`, false);
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Pre-Admission Application";
      return;
    }

    // 2. Generate Unique Application ID
    const appId = "CCAS26-" + Math.floor(1000 + Math.random() * 9000);
    const submittedDate = new Date().toLocaleDateString("en-IN");

    // 3. Save to Firestore Cloud
    await addDoc(admissionsRef, {
      appId,
      name,
      mobile,
      email: email || "-",
      course,
      marks,
      school,
      submittedDate,
      createdAt: serverTimestamp()
    });

    showStatus(`Application Submitted Successfully! Your Reference ID is ${appId}. Our admission team will contact you soon.`, true);
    admissionForm.reset();
  } catch (error) {
    console.error("Firestore Error:", error);
    showStatus("Error saving application. Please check your internet connection and try again.", false);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit Pre-Admission Application";
  }
});

// Navigation: Open Admin Login
adminToggleBtn.addEventListener("click", () => {
  studentSection.classList.add("hidden");
  adminDashboard.classList.add("hidden");
  adminLoginSection.classList.remove("hidden");
  loginError.classList.add("hidden");
});

cancelLoginBtn.addEventListener("click", () => {
  adminLoginSection.classList.add("hidden");
  studentSection.classList.remove("hidden");
});

// Admin Login Verification
adminLoginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const user = document.getElementById("adminUser").value.trim();
  const pass = document.getElementById("adminPass").value.trim();

  if (user === "CCAS" && pass === "CCAS@123") {
    adminLoginSection.classList.add("hidden");
    adminDashboard.classList.remove("hidden");
    adminLoginForm.reset();
    startLiveSync();
  } else {
    loginError.classList.remove("hidden");
  }
});

// Logout
logoutBtn.addEventListener("click", () => {
  if (unsubscribeLive) unsubscribeLive();
  adminDashboard.classList.add("hidden");
  studentSection.classList.remove("hidden");
});

// Real-Time Cloud Sync Listener
function startLiveSync() {
  const q = query(admissionsRef, orderBy("createdAt", "desc"));
  unsubscribeLive = onSnapshot(q, (snapshot) => {
    allApplications = snapshot.docs.map((docSnap) => ({
      docId: docSnap.id,
      ...docSnap.data()
    }));
    totalCount.textContent = allApplications.length;
    renderTable(allApplications);
  });
}

// Render Admin Table
function renderTable(list) {
  if (list.length === 0) {
    applicationsTable.innerHTML = `<tr><td colspan="8" style="text-align:center;">No applications found.</td></tr>`;
    return;
  }

  applicationsTable.innerHTML = list
    .map(
      (item) => `
      <tr>
        <td><strong>${item.appId || "-"}</strong></td>
        <td>${item.name}</td>
        <td>${item.mobile}</td>
        <td>${item.course}</td>
        <td>${item.marks}</td>
        <td>${item.school}</td>
        <td>${item.submittedDate || "-"}</td>
        <td><button class="delete-btn" data-id="${item.docId}">Delete</button></td>
      </tr>
    `
    )
    .join("");

  // Attach Delete Events
  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      if (confirm("Are you sure you want to delete this record?")) {
        await deleteDoc(doc(db, "admissions", id));
      }
    });
  });
}

// Live Search Filter
searchInput.addEventListener("input", (e) => {
  const term = e.target.value.toLowerCase();
  const filtered = allApplications.filter(
    (item) =>
      item.name.toLowerCase().includes(term) ||
      item.mobile.includes(term) ||
      item.course.toLowerCase().includes(term) ||
      (item.appId && item.appId.toLowerCase().includes(term))
  );
  renderTable(filtered);
});

// Export CSV
exportCsvBtn.addEventListener("click", () => {
  if (allApplications.length === 0) {
    alert("No records to export!");
    return;
  }

  const headers = ["App ID", "Name", "Mobile", "Email", "Course", "12th Marks", "School", "Date"];
  const rows = allApplications.map((a) => [
    a.appId,
    `"${a.name}"`,
    a.mobile,
    a.email,
    `"${a.course}"`,
    `"${a.marks}"`,
    `"${a.school}"`,
    a.submittedDate
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "CCAS_Pre_Admissions_2026.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});
