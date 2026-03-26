/* 🌐 CONFIGURATION */
// Apna Web App URL yahan paste karein
const API_URL = "https://script.google.com/macros/s/AKfycbyf0GJRGr5D5g8KK41dGmy6dEdvqXO2CYU8jHsH8HEA2SepFykjQKAicv-6yTf48wAgww/exec";

/* ---------------------------------------------------------
   1. NAVIGATION & UI LOGIC (No Change Needed)
--------------------------------------------------------- */
let expanded = false;

function toggleChapters() {
  const items = document.querySelectorAll('.chapter-item');
  const btn = document.querySelector('.view-all');
  expanded = !expanded;

  items.forEach((item, index) => {
    if (index >= 5) {
      if (expanded) {
        item.classList.remove('hidden');
        setTimeout(() => { item.classList.add('show'); }, 10);
      } else {
        item.classList.remove('show');
        setTimeout(() => { item.classList.add('hidden'); }, 300);
      }
    }
  });
  btn.innerText = expanded ? "છુપાવો" : "બધા 35 ચેપ્ટર્સ જુઓ";
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.add("hidden");
    p.classList.remove("active", "fade-up");
  });

  const target = document.getElementById(pageId);
  if (target) {
    target.classList.remove("hidden");
    target.classList.add("active");
    void target.offsetWidth; 
    target.classList.add("fade-up");
    updateStickyCTA();
    window.scrollTo(0, 0);
  }
}

function openCheckout() { showPage("checkout-page"); }
function closeCheckout() { showPage("landing-page"); }
function openLogin() { showPage("login-page"); }
function closeLogin() { showPage("landing-page"); }

function showMessage(text, type) {
  const box = document.getElementById("formMessage");
  if(!box) return;
  box.innerText = text;
  box.className = "form-message " + type;
  box.style.display = "block";
}

function clearMessage() {
  const box = document.getElementById("formMessage");
  if(box) box.style.display = "none";
}

/* ---------------------------------------------------------
   2. BACKEND API CONNECTORS (The "GitHub" Update)
--------------------------------------------------------- */

// Common function to talk to Google Apps Script
async function apiPost(data) {
  // GitHub se Google Script ko data bhejte waqt Redirect follow karna padta hai
  const response = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify(data)
  });
  return response.json();
}

async function apiGet(action, params = "") {
  const response = await fetch(`${API_URL}?action=${action}${params}`);
  return response.json();
}

/* ---------------------------------------------------------
   3. PAYMENT LOGIC (Razorpay)
--------------------------------------------------------- */

async function startPayment() {
  const name = document.querySelector('input[type="text"]').value.trim();
  const email = document.querySelector('input[type="email"]').value.trim();

  clearMessage();
  if (!name || !email) return showMessage("Please enter name and email", "error");

  // Email validation... (Purana logic)
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) return showMessage("Invalid email format", "error");

  showMessage("Checking account status...", "success");

  try {
    // Check if already paid
    const hasAccess = await apiGet("checkAccess", `&email=${encodeURIComponent(email)}`);
    
    if (hasAccess === true) {
      showMessage("Welcome back! Opening dashboard...", "success");
      loginSuccessUI();
    } else {
      // Start Payment
      showMessage("Initializing secure payment...", "success");
      const rzpKey = await apiGet("getRzpKey");
      const order = await apiGet("createOrder");

      var options = {
        key: rzpKey,
        amount: order.amount,
        currency: "INR",
        order_id: order.id,
        name: "Mission 1 Crore",
        description: "365 Days Blueprint Ebook",
        prefill: { name: name, email: email },
        theme: { color: "#d59e15" },
        handler: async function (response) {
          showMessage("Verifying payment...", "success");
          const verify = await apiPost({
            action: "verifyPayment",
            data: {
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              name: name,
              email: email
            }
          });
          if(verify.success) loginSuccessUI();
          else showMessage("Verification failed", "error");
        }
      };
      var rzp = new Razorpay(options);
      rzp.open();
    }
  } catch (e) {
    showMessage("Server connection error. Try again.", "error");
  }
}

/* ---------------------------------------------------------
   4. LOGIN & DOWNLOAD LOGIC
--------------------------------------------------------- */

async function loginUser() {
  const email = document.getElementById("loginEmail").value.trim();
  const btn = document.querySelector(".login-btn");

  if (!email) return showLoginMessage("Enter your email", "error");

  btn.disabled = true;
  btn.innerText = "Verifying...";

  try {
    const hasAccess = await apiGet("checkAccess", `&email=${encodeURIComponent(email)}`);
    if (hasAccess === true) {
      showLoginMessage("Success!", "success");
      loginSuccessUI();
    } else {
      showLoginMessage("No purchase found ❌", "error");
    }
  } catch (e) {
    showLoginMessage("Error connecting to server", "error");
  } finally {
    btn.disabled = false;
    btn.innerText = "Access My Ebook";
  }
}

function loginSuccessUI() {
  document.getElementById("loginNavBtn").classList.add("hidden");
  document.getElementById("logoutNavBtn").classList.remove("hidden");
  showPage("dashboard-page");
}

function startDropboxDownload() {
  const btn = document.getElementById("downloadBtn");
  btn.innerText = "⏳ Preparing Download...";
  btn.disabled = true;

  const dropboxLink = "https://www.dropbox.com/scl/fi/3iwl6025pf78mc1bm3jew/365-1.pdf?rlkey=s5s6ml8hyuq9vou5lfwujycbo&st=u6huqamd&dl=1";
  
  const a = document.createElement("a");
  a.href = dropboxLink;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => {
    btn.innerText = "📥 Download E-Book (PDF)";
    btn.disabled = false;
  }, 4000);
}

/* ---------------------------------------------------------
   5. LOGOUT & UTILS
--------------------------------------------------------- */

function logout() { document.getElementById("logoutModal").classList.remove("hidden"); }
function closeLogoutModal() { document.getElementById("logoutModal").classList.add("hidden"); }
function confirmLogout() {
  closeLogoutModal();
  document.getElementById("loginNavBtn").classList.remove("hidden");
  document.getElementById("logoutNavBtn").classList.add("hidden");
  showPage("landing-page");
}

function updateStickyCTA() {
  const cta = document.getElementById("stickyCTA");
  const landing = document.getElementById("landing-page");
  if (!cta || !landing) return;
  cta.style.display = !landing.classList.contains("hidden") ? "block" : "none";
}

function showLoginMessage(text, type) {
  const box = document.getElementById("loginMessage");
  box.innerText = text;
  box.className = "form-message " + type;
  box.style.display = "block";
}

// Initial Setup
document.addEventListener("DOMContentLoaded", () => {
  updateStickyCTA();
  const items = document.querySelectorAll('.chapter-item');
  items.forEach((item, index) => { if (index >= 5) item.classList.add('hidden'); });
});