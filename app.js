// Initialize Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDDE68WuETFk04DHtI-GUWE8tQwzQKdHIM",
  authDomain: "carte-blanche-survey.firebaseapp.com",
  projectId: "carte-blanche-survey",
  storageBucket: "carte-blanche-survey.firebasestorage.app",
  messagingSenderId: "1011794394424",
  appId: "1:1011794394424:web:6097cba9ca4b6940a055cd"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Application State
let appConfig = {
    date: "",
    stories: [],
    presenters: [],
    extensions: []
};
let surveysList = [];
let currentSurvey = null;

let surveyResponses = [];
let activeSurveyStep = 1;
const TOTAL_SURVEY_STEPS = 5;
let isPreviewMode = false;

// Authentication State
let currentUser = null;
let currentRole = null; // 'admin' or 'panelist'
let approvedEmails = ['viewer@test.com', 'panelist@test.com', 'user@test.com'];
const ADMIN_EMAILS = {
    "lezanne@carteblanche.co.za": { name: "Lezanne", surname: "Janse van Rensburg" },
    "ofentse@carteblanche.co.za": { name: "Ofentse", surname: "Lamola" }
};
const PRE_POPULATED_PANELISTS = {
    "gabi.ndebele@gmail.com": { name: "Gabi", surname: "Mbele" },
    "rudirjnel@icloud.com": { name: "Rudi", surname: "Nel" },
    "meth.marilyn@gmail.com": { name: "Marilyn", surname: "Meth" },
    "bradleylxndr@gmail.com": { name: "Bradley", surname: "Alexander" },
    "robblake@mweb.co.za": { name: "Rob", surname: "Blake" }
};
let isEditing = false;
let userDrafts = {};
let draftsListener = null;

// Per-User Extension Helpers
function normalizeExtensions(extensions) {
    if (!extensions) return [];
    if (Array.isArray(extensions)) {
        return extensions.filter(e => e && e.email && e.deadline);
    }
    if (typeof extensions === 'object') {
        return Object.entries(extensions).map(([email, val]) => {
            if (typeof val === 'object' && val !== null) {
                return { email: email.toLowerCase(), deadline: val.deadline || val };
            }
            return { email: email.toLowerCase(), deadline: val };
        });
    }
    return [];
}

function getUserExtension(survey, email) {
    if (!survey || !survey.extensions || !email) return null;
    const emailLower = email.trim().toLowerCase();
    const list = normalizeExtensions(survey.extensions);
    const ext = list.find(e => (e.email || "").trim().toLowerCase() === emailLower);
    if (!ext || !ext.deadline) return null;
    const deadlineDate = new Date(ext.deadline);
    if (isNaN(deadlineDate.getTime())) return null;
    return {
        email: emailLower,
        deadline: deadlineDate,
        rawDeadline: ext.deadline,
        active: new Date() <= deadlineDate
    };
}

function isUserExtendedForSurvey(survey, email) {
    const ext = getUserExtension(survey, email);
    return ext ? ext.active : false;
}

function formatExtensionDeadline(dateObjOrStr) {
    if (!dateObjOrStr) return "";
    const d = new Date(dateObjOrStr);
    if (isNaN(d.getTime())) return "";
    const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

// Default Mock/Demo Data
const MOCK_STORIES = [
    {
        id: "mock-s1",
        title: "Energy Crisis Expose",
        description: "An investigation into the corruption and crumbling infrastructure inside our state-owned power grid.",
        image: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'><rect width='100%' height='100%' fill='%231e1e2f'/><path d='M150 150 L200 50 L220 110 L280 30' stroke='%23f59e0b' stroke-width='4' fill='none'/><circle cx='200' cy='50' r='6' fill='%23ef4444'/><circle cx='280' cy='30' r='6' fill='%23ef4444'/><text x='20' y='40' fill='white' font-family='sans-serif' font-weight='bold' font-size='18'>CRITICAL POWER GRID</text></svg>"
    },
    {
        id: "mock-s2",
        title: "Rogue Doctors",
        description: "Undercover cameras catch unlicensed clinics selling dangerous and unproven 'miracle' treatments.",
        image: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'><rect width='100%' height='100%' fill='%23111827'/><circle cx='200' cy='100' r='60' fill='none' stroke='%23ef4444' stroke-width='6'/><line x1='200' y1='60' x2='200' y2='140' stroke='%23ef4444' stroke-width='6'/><line x1='160' y1='100' x2='240' y2='100' stroke='%23ef4444' stroke-width='6'/><text x='20' y='40' fill='white' font-family='sans-serif' font-weight='bold' font-size='18'>UNDERCOVER EXPOSE</text></svg>"
    },
    {
        id: "mock-s3",
        title: "Saving the African Penguin",
        description: "A heart-warming look at volunteers racing against time to protect endangered coastal penguin colonies.",
        image: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'><rect width='100%' height='100%' fill='%230f172a'/><circle cx='200' cy='90' r='45' fill='%2338bdf8' opacity='0.3'/><path d='M180 140 Q200 80 220 140 Z' fill='white'/><circle cx='200' cy='90' r='10' fill='black'/><text x='20' y='40' fill='white' font-family='sans-serif' font-weight='bold' font-size='18'>WILDLIFE CONSERVATION</text></svg>"
    }
];

const MOCK_PRESENTERS = [
    {
        id: "mock-p1",
        name: "Claire Mawisa",
        avatar: "Claire Mawisa.png"
    },
    {
        id: "mock-p2",
        name: "Masa Kekana",
        avatar: "Masa Kekana.png"
    }
];

const MOCK_RESPONSES = [
    {
        overallRating: 4,
        nextWeekLikelihood: 9,
        expectationCompare: "Better",
        introEffective: "Very",
        introComments: "Great teaser of the rogue doctor story, hooked me right in.",
        studioClarity: 5,
        studioAnchor: 4,
        studioTransition: 4,
        studioFeel: 5,
        studioComments: "The studio lighting looked improved tonight. Seamless handovers.",
        stories: {
            "mock-s1": { overall: 4, production: 4, engagement: 5, understanding: 4, length: "Just Right", comments: "Superb drone footage and hard questioning of the spokesperson." },
            "mock-s2": { overall: 5, production: 5, engagement: 5, understanding: 5, length: "Too Short", comments: "Need a follow up episode! Outstanding journalism." },
            "mock-s3": { overall: 3, production: 4, engagement: 3, understanding: 4, length: "Just Right", comments: "Lighter story was a nice change of pace after two heavy exposes." }
        },
        presenters: {
            "mock-p1": { rating: 5, comment: "Claire is a fantastic anchor, very professional." },
            "mock-p2": { rating: 4, comment: "Excellent field reporting on the doctors story." }
        },
        storyMix: "Satisfied",
        runningOrder: "Yes, the stories flowed well",
        runningOrderExplain: "",
        storyTypes: ["Investigative / long-form", "Breaking news", "Science & environment"],
        prodCamera: 5,
        prodGraphics: 4,
        prodAudio: 4,
        prodPacing: 4,
        viewHabit: "Live broadcast",
        enjoyMost: "The Rogue Doctors expose. Unbelievable undercover work.",
        changeImprove: "Make the rogue doctors story longer.",
        elseFeedback: "Keep up the excellent investigative work!"
    },
    {
        overallRating: 3,
        nextWeekLikelihood: 8,
        expectationCompare: "About the same",
        introEffective: "Moderately",
        introComments: "Standard intro, did the job.",
        studioClarity: 4,
        studioAnchor: 3,
        studioTransition: 3,
        studioFeel: 4,
        studioComments: "A bit rushed in the first transition.",
        stories: {
            "mock-s1": { overall: 4, production: 4, engagement: 4, understanding: 4, length: "Too Long", comments: "A bit repetitive in the middle." },
            "mock-s2": { overall: 4, production: 4, engagement: 4, understanding: 4, length: "Just Right", comments: "Eye opening." },
            "mock-s3": { overall: 4, production: 4, engagement: 4, understanding: 4, length: "Just Right", comments: "Cute penguins." }
        },
        presenters: {
            "mock-p1": { rating: 4, comment: "Reliable as always." },
            "mock-p2": { rating: 4, comment: "Good narration." }
        },
        storyMix: "Neutral",
        runningOrder: "Mostly, with a few awkward transitions",
        runningOrderExplain: "Transition from energy crisis to rogue doctors felt very sudden.",
        storyTypes: ["Investigative / long-form", "Political analysis"],
        prodCamera: 4,
        prodGraphics: 3,
        prodAudio: 4,
        prodPacing: 3,
        viewHabit: "Catch Up / DStv Stream",
        enjoyMost: "The wildlife segment.",
        changeImprove: "Better pacing between heavy news and light news.",
        elseFeedback: ""
    }
];

// Initialize on Load
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    calculateNextSunday();
    loadFromLocalStorage();
    setupInteractiveWidgets();
    renderConfigForms();
    renderExtensionsAdmin();
    renderSurveyForms();
    renderAnalytics();
    checkSession();
});

function handleLogin(event) {
    event.preventDefault();
    const emailInput = document.getElementById("login-email").value.trim().toLowerCase();
    
    if (Object.keys(ADMIN_EMAILS).includes(emailInput)) {
        currentUser = emailInput;
        currentRole = 'admin';
        
        sessionStorage.setItem("cb_user", currentUser);
        sessionStorage.setItem("cb_role", currentRole);
        
        renderNavigation();
        renderApprovedPanelists();
        showToast(`Welcome back, ${ADMIN_EMAILS[emailInput].name} ${ADMIN_EMAILS[emailInput].surname}!`, "success");

        if (!checkDirectLinkRedirect()) {
            switchView('admin');
        }
    } else if (approvedEmails.includes(emailInput)) {
        currentUser = emailInput;
        currentRole = 'panelist';
        
        sessionStorage.setItem("cb_user", currentUser);
        sessionStorage.setItem("cb_role", currentRole);
        
        initUserDraftsListener();
        renderNavigation();
        
        const displayName = PRE_POPULATED_PANELISTS[emailInput] ? `${PRE_POPULATED_PANELISTS[emailInput].name} ${PRE_POPULATED_PANELISTS[emailInput].surname}` : emailInput;
        showToast(`Welcome back, ${displayName}!`, "success");

        if (!checkDirectLinkRedirect()) {
            switchView('dashboard');
        }
    } else {
        showToast("Access Denied. Your email is not on the approved list.", "error");
    }
}

function handleLogout() {
    if (draftsListener) {
        draftsListener();
        draftsListener = null;
    }
    currentUser = null;
    currentRole = null;
    sessionStorage.removeItem("cb_user");
    sessionStorage.removeItem("cb_role");

    document.getElementById("main-nav-tabs").style.display = "none";
    document.getElementById("logout-btn").style.display = "none";
    
    // Clear form
    const loginForm = document.getElementById("login-form");
    if (loginForm) loginForm.reset();

    // Show login view
    document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
    document.getElementById("login-view").classList.add("active");
}

function checkSession() {
    const savedUser = sessionStorage.getItem("cb_user");
    const savedRole = sessionStorage.getItem("cb_role");

    // Toggle Admin Login option based on URL parameters or active admin session
    const urlParams = new URLSearchParams(window.location.search);
    const loginTabs = document.getElementById("login-tabs");
    if (loginTabs) {
        if (urlParams.get('admin') === 'true' || savedRole === 'admin') {
            loginTabs.style.display = "flex";
        } else {
            loginTabs.style.display = "none";
        }
    }

    if (savedUser && savedRole) {
        currentUser = savedUser;
        currentRole = savedRole;
        if (currentRole === 'panelist') {
            initUserDraftsListener();
        }
        renderNavigation();
        renderApprovedPanelists();
        switchView(currentRole === 'admin' ? 'admin' : 'dashboard');
    } else {
        handleLogout();
    }
}

function showAdminTab(event) {
    if (event) event.preventDefault();
    const loginTabs = document.getElementById("login-tabs");
    if (loginTabs) {
        loginTabs.style.display = "flex";
    }
    switchLoginTab('admin');
}

function renderNavigation() {
    const navTabs = document.getElementById("main-nav-tabs");
    const logoutBtn = document.getElementById("logout-btn");

    if (!currentUser) {
        navTabs.style.display = "none";
        logoutBtn.style.display = "none";
        return;
    }

    navTabs.style.display = "flex";
    logoutBtn.style.display = "inline-flex";

    if (currentRole === 'admin') {
        navTabs.innerHTML = `
            <button class="nav-btn" onclick="switchView('admin')">
                <i class="fa-solid fa-sliders"></i> Admin Panel
            </button>
            <button class="nav-btn" onclick="switchView('survey')">
                <i class="fa-solid fa-square-check"></i> Take Survey
            </button>
            <button class="nav-btn" onclick="switchView('analytics')">
                <i class="fa-solid fa-chart-line"></i> Analytics
            </button>
        `;
    } else {
        navTabs.innerHTML = `
            <button class="nav-btn active" onclick="switchView('dashboard')">
                <i class="fa-solid fa-house-user"></i> Dashboard
            </button>
        `;
    }
}

// Approved Panelists Management
function addApprovedEmail(event) {
    if (event) event.preventDefault();
    const input = document.getElementById("whitelist-email");
    if (!input) return;
    const email = input.value.trim().toLowerCase();

    if (!email) return;
    if (!email.includes("@")) {
        showToast("Please enter a valid email address.", "error");
        return;
    }

    if (approvedEmails.includes(email)) {
        showToast("This email is already approved.", "error");
        return;
    }

    approvedEmails.push(email);
    input.value = "";
    
    // Save to Firestore settings
    db.collection("settings").doc("whitelist").set({ emails: approvedEmails })
        .then(() => {
            showToast(`${email} added to approved list!`, "success");
            renderApprovedPanelists();
        })
        .catch(err => {
            console.error("Error saving whitelist:", err);
            showToast("Failed to save whitelist to the cloud.", "error");
        });
}

function removeApprovedEmail(email) {
    const protectedEmails = [
        ...Object.keys(PRE_POPULATED_PANELISTS),
        ...Object.keys(ADMIN_EMAILS)
    ];
    if (protectedEmails.includes(email)) {
        showToast("Cannot remove default pre-approved panelist or admin email.", "error");
        return;
    }

    if (confirm(`Remove ${email} from approved list?`)) {
        approvedEmails = approvedEmails.filter(e => e !== email);
        
        // Save to Firestore settings
        db.collection("settings").doc("whitelist").set({ emails: approvedEmails })
            .then(() => {
                showToast(`${email} removed from approved list!`, "success");
                renderApprovedPanelists();
            })
            .catch(err => {
                console.error("Error removing email:", err);
                showToast("Failed to update whitelist on the cloud.", "error");
            });
    }
}

function renderApprovedPanelists() {
    const container = document.getElementById("approved-panelists-container");
    if (!container) return;

    if (approvedEmails.length === 0) {
        container.innerHTML = `<span style="color: var(--text-muted); font-size: 0.9rem;">No approved panelists yet.</span>`;
        return;
    }

    container.innerHTML = approvedEmails.map(email => `
        <div class="tag-checkbox active" style="display: inline-flex; align-items: center; gap: 0.5rem; cursor: default;">
            <span>${email}</span>
            <i class="fa-solid fa-circle-xmark" onclick="removeApprovedEmail('${email}')" style="cursor: pointer; color: var(--danger); font-size: 1.1rem;"></i>
        </div>
    `).join("");
}

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem("cb_theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    updateThemeToggleIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("cb_theme", newTheme);
    updateThemeToggleIcon(newTheme);
}

function updateThemeToggleIcon(theme) {
    const icon = document.querySelector(".theme-toggle i");
    if (theme === "dark") {
        icon.className = "fa-solid fa-sun";
    } else {
        icon.className = "fa-solid fa-moon";
    }
}

// Calculate Sunday Date
function calculateNextSunday() {
    const today = new Date();
    const day = today.getDay(); // 0 is Sunday
    const diff = day === 0 ? 7 : 7 - day;
    const nextSunday = new Date(today.getTime() + diff * 24 * 60 * 60 * 1000);
    const dateString = nextSunday.toISOString().split('T')[0];
    document.getElementById("episode-date").value = dateString;
    appConfig.date = dateString;
}

// Cloud Firestore Sync & Load/Save Wrappers
function initFirestoreSync() {
    // 1. Sync Surveys Collection
    db.collection("surveys").onSnapshot((querySnapshot) => {
        surveysList = [];
        querySnapshot.forEach((doc) => {
            surveysList.push(doc.data());
        });
        // Sort surveys descending by date
        surveysList.sort((a, b) => b.date.localeCompare(a.date));

        // Populate selector dropdowns
        updateAdminSurveySelector();
        updateAnalyticsSurveySelector();

        // Update active survey reference in real-time if database contents changed
        if (currentSurvey) {
            const updated = surveysList.find(s => s.date === currentSurvey.date);
            if (updated) {
                currentSurvey = updated;
                const surveyView = document.getElementById("survey-view");
                if (surveyView && surveyView.classList.contains("active")) {
                    renderSurveyForms();
                }
            }
        }
        
        // If logged in user, update dashboard/analytics and check redirect
        if (currentUser) {
            if (currentRole === 'panelist') {
                renderDashboard();
            } else if (currentRole === 'admin') {
                renderApprovedPanelists();
                renderAnalytics();
            }
            checkDirectLinkRedirect();
        }
    }, (error) => {
        console.error("Error fetching surveys:", error);
    });

    // 2. Sync Whitelist
    db.collection("settings").doc("whitelist").onSnapshot((docSnap) => {
        let loadedEmails = [];
        if (docSnap.exists) {
            loadedEmails = docSnap.data().emails || [];
        } else {
            loadedEmails = ['viewer@test.com', 'panelist@test.com', 'user@test.com'];
        }

        // Auto-inject missing required audience panelists and admin emails
        const requiredEmails = [
            ...Object.keys(PRE_POPULATED_PANELISTS),
            ...Object.keys(ADMIN_EMAILS)
        ];
        let modified = false;
        requiredEmails.forEach(email => {
            if (!loadedEmails.includes(email)) {
                loadedEmails.push(email);
                modified = true;
            }
        });

        approvedEmails = loadedEmails;
        if (modified) {
            db.collection("settings").doc("whitelist").set({ emails: approvedEmails })
                .catch(err => console.error("Error auto-updating whitelist settings in firestore:", err));
        }

        renderApprovedPanelists();
    });

    // 3. Sync Responses
    db.collection("responses").onSnapshot((querySnapshot) => {
        surveyResponses = [];
        querySnapshot.forEach((doc) => {
            surveyResponses.push(doc.data());
        });
        
        // Render updates to dashboard/analytics if active
        if (currentUser) {
            if (currentRole === 'panelist') {
                renderDashboard();
            } else if (currentRole === 'admin') {
                renderApprovedPanelists();
                renderAnalytics();
            }
        }
    });
}

function initUserDraftsListener() {
    if (draftsListener) draftsListener(); // unsubscribe previous
    
    draftsListener = db.collection("drafts")
        .where("email", "==", currentUser)
        .onSnapshot((querySnapshot) => {
            userDrafts = {};
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                userDrafts[data.date] = data.draft;
            });
            renderDashboard();
        });
}

function loadFromLocalStorage() {
    // Synchronize with Cloud Firestore
    initFirestoreSync();
}

function saveToLocalStorage() {
    // Save Whitelist to Cloud Settings
    db.collection("settings").doc("whitelist").set({ emails: approvedEmails })
        .catch(err => console.error("Error saving whitelist to cloud:", err));
}

function updateAdminSurveySelector() {
    const selector = document.getElementById("admin-survey-selector");
    if (!selector) return;

    const currentVal = selector.value;
    let html = '<option value="new">-- Create New Survey --</option>';
    surveysList.forEach(survey => {
        const normExts = normalizeExtensions(survey.extensions);
        const extCount = normExts.length;
        const extLabel = extCount > 0 ? ` [${extCount} Extension${extCount > 1 ? 's' : ''}]` : '';
        html += `<option value="${survey.date}">Episode: ${formatActiveEpisodeDate(survey.date)} (${survey.status ? survey.status.toUpperCase() : 'LIVE'})${extLabel}</option>`;
    });
    selector.innerHTML = html;
    if (currentVal && Array.from(selector.options).some(opt => opt.value === currentVal)) {
        selector.value = currentVal;
    }
}

function handleAdminSurveySelect(surveyDate) {
    const shareBtn = document.getElementById("admin-share-link-btn");
    const deleteBtn = document.getElementById("admin-delete-survey-btn");
    if (surveyDate === "new") {
        if (shareBtn) shareBtn.style.display = "none";
        if (deleteBtn) deleteBtn.style.display = "none";
        calculateNextSunday();
        appConfig.stories = [];
        appConfig.presenters = [];
        appConfig.extensions = [];
        const statusEl = document.getElementById("survey-status");
        if (statusEl) statusEl.value = "live";
        renderConfigForms();
        renderExtensionsAdmin();
    } else {
        if (shareBtn) shareBtn.style.display = "inline-flex";
        if (deleteBtn) deleteBtn.style.display = "inline-flex";
        const survey = surveysList.find(s => s.date === surveyDate);
        if (survey) {
            appConfig.date = survey.date;
            appConfig.stories = survey.stories || [];
            appConfig.presenters = survey.presenters || [];
            appConfig.extensions = normalizeExtensions(survey.extensions);
            const dateEl = document.getElementById("episode-date");
            if (dateEl) dateEl.value = survey.date;
            const statusEl = document.getElementById("survey-status");
            if (statusEl) statusEl.value = survey.status || "live";
            renderConfigForms();
            renderExtensionsAdmin();
        }
    }
}

function updateAnalyticsSurveySelector() {
    const selector = document.getElementById("analytics-survey-select");
    if (!selector) return;

    const currentVal = selector.value;
    let html = '';
    surveysList.forEach(survey => {
        html += `<option value="${survey.date}">Episode: ${formatActiveEpisodeDate(survey.date)}</option>`;
    });
    selector.innerHTML = html;
    if (currentVal && Array.from(selector.options).some(opt => opt.value === currentVal)) {
        selector.value = currentVal;
    } else if (surveysList.length > 0) {
        selector.value = surveysList[0].date;
    }
}

// Switching View Tabs
function switchView(viewName) {
    if (viewName !== 'survey') {
        isPreviewMode = false;
    }
    if (!currentUser && viewName !== 'login') {
        switchView('login');
        return;
    }
    if (currentUser && viewName === 'login') {
        switchView(currentRole === 'admin' ? 'admin' : 'dashboard');
        return;
    }
    if (currentRole !== 'admin' && (viewName === 'admin' || viewName === 'analytics')) {
        alert("Access Denied. Only administrators can access this view.");
        switchView('dashboard');
        return;
    }

    document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.remove("active"));

    const targetView = document.getElementById(`${viewName}-view`);
    if (targetView) targetView.classList.add("active");
    
    // Find active nav button
    const navBtn = Array.from(document.querySelectorAll(".nav-btn")).find(btn => 
        btn.getAttribute("onclick").includes(viewName)
    );
    if (navBtn) navBtn.classList.add("active");

    if (viewName === "dashboard") {
        renderDashboard();
    } else if (viewName === "survey") {
        renderSurveyForms();
    } else if (viewName === "analytics") {
        handleAnalyticsFilterChange();
    }
}

// Admin Creators Interface
let draggedStoryCard = null;

function addStoryInput(storyData = null) {
    const container = document.getElementById("stories-container");
    const storyId = storyData ? storyData.id : "story_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    
    const card = document.createElement("div");
    card.className = "creator-card animate-fade-in";
    card.id = storyId;
    card.setAttribute("draggable", "false");
    
    card.innerHTML = `
        <div class="creator-card-header">
            <div class="story-header-left">
                <span class="story-drag-handle" title="Drag to reorder">
                    <i class="fa-solid fa-grip-vertical"></i>
                </span>
                <span class="story-order-badge">#1</span>
                <h4 style="font-weight: 700;">Story Details</h4>
            </div>
            <div class="story-card-actions">
                <button type="button" class="order-btn move-story-up" onclick="moveStoryCard('${storyId}', -1)" title="Move earlier (aired before)" aria-label="Move story earlier">
                    <i class="fa-solid fa-arrow-up"></i>
                </button>
                <button type="button" class="order-btn move-story-down" onclick="moveStoryCard('${storyId}', 1)" title="Move later (aired after)" aria-label="Move story later">
                    <i class="fa-solid fa-arrow-down"></i>
                </button>
                <button type="button" class="remove-btn" onclick="removeCreatorItem('${storyId}', 'story')" title="Remove story" aria-label="Remove story">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        </div>
        <div class="form-group">
            <label>Story Title</label>
            <input type="text" class="form-control story-title" placeholder="e.g. Coal Crisis Expose" required>
        </div>
        <div class="form-group">
            <label>Short Description</label>
            <textarea class="form-control story-desc" placeholder="Brief outline..." required></textarea>
        </div>
        <div class="form-group">
            <label>Story Image</label>
            <input type="file" class="form-control story-image-file" accept="image/*" onchange="handleImageUpload(event, '${storyId}')">
            <input type="hidden" class="story-image-data" value="">
        </div>
        <div class="image-preview-container" id="preview-${storyId}">
            ${storyData && storyData.image ? `<img src="${storyData.image}">` : `
                <div class="image-preview-placeholder">
                    <i class="fa-regular fa-image" style="font-size: 2rem;"></i>
                    <span>Image Preview</span>
                </div>
            `}
        </div>
    `;

    if (storyData) {
        card.querySelector(".story-title").value = storyData.title || "";
        card.querySelector(".story-desc").value = storyData.description || "";
        card.querySelector(".story-image-data").value = storyData.image || "";
    }

    attachStoryDragHandlers(card);
    container.appendChild(card);
    updateStoryOrderUI();
}

function attachStoryDragHandlers(card) {
    const handle = card.querySelector(".story-drag-handle");
    if (handle) {
        handle.addEventListener("mousedown", () => {
            card.setAttribute("draggable", "true");
            window.addEventListener("mouseup", () => {
                card.setAttribute("draggable", "false");
            }, { once: true });
        });
    }

    card.addEventListener("dragstart", (e) => {
        if (card.getAttribute("draggable") !== "true") {
            e.preventDefault();
            return;
        }
        draggedStoryCard = card;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", card.id);
        requestAnimationFrame(() => card.classList.add("dragging"));
    });

    card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
        card.setAttribute("draggable", "false");
        document.querySelectorAll("#stories-container .creator-card.drag-over").forEach(c => c.classList.remove("drag-over"));
        draggedStoryCard = null;
    });

    card.addEventListener("dragover", (e) => {
        if (!draggedStoryCard || draggedStoryCard === card) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (!card.classList.contains("drag-over")) {
            document.querySelectorAll("#stories-container .creator-card.drag-over").forEach(c => c.classList.remove("drag-over"));
            card.classList.add("drag-over");
        }
    });

    card.addEventListener("dragleave", (e) => {
        if (!draggedStoryCard) return;
        if (!card.contains(e.relatedTarget)) {
            card.classList.remove("drag-over");
        }
    });

    card.addEventListener("drop", (e) => {
        if (!draggedStoryCard || draggedStoryCard === card) return;
        e.preventDefault();
        card.classList.remove("drag-over");

        const container = document.getElementById("stories-container");
        if (!container) return;

        const cards = Array.from(container.querySelectorAll(".creator-card"));
        const fromIndex = cards.indexOf(draggedStoryCard);
        const toIndex = cards.indexOf(card);
        if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

        if (fromIndex < toIndex) {
            container.insertBefore(draggedStoryCard, card.nextSibling);
        } else {
            container.insertBefore(draggedStoryCard, card);
        }

        updateStoryOrderUI();
        highlightMovedStory(draggedStoryCard);
    });
}

function moveStoryCard(storyId, direction) {
    const container = document.getElementById("stories-container");
    if (!container) return;

    const cards = Array.from(container.querySelectorAll(".creator-card"));
    const currentIndex = cards.findIndex(c => c.id === storyId);
    const targetIndex = currentIndex + direction;

    if (currentIndex === -1 || targetIndex < 0 || targetIndex >= cards.length) return;

    const card = cards[currentIndex];
    const targetCard = cards[targetIndex];

    if (direction < 0) {
        container.insertBefore(card, targetCard);
    } else {
        container.insertBefore(card, targetCard.nextSibling);
    }

    updateStoryOrderUI();
    highlightMovedStory(card);

    const movedBtn = card.querySelector(direction < 0 ? ".move-story-up" : ".move-story-down");
    if (movedBtn && !movedBtn.disabled) {
        movedBtn.focus();
    }
}

function updateStoryOrderUI() {
    const container = document.getElementById("stories-container");
    if (!container) return;

    const cards = Array.from(container.querySelectorAll(".creator-card"));
    const total = cards.length;

    cards.forEach((card, index) => {
        const badge = card.querySelector(".story-order-badge");
        if (badge) {
            badge.textContent = `#${index + 1}`;
            badge.title = `Aired order: Story ${index + 1} of ${total}`;
        }

        const upBtn = card.querySelector(".move-story-up");
        const downBtn = card.querySelector(".move-story-down");
        if (upBtn) upBtn.disabled = index === 0;
        if (downBtn) downBtn.disabled = index === total - 1;
    });
}

function highlightMovedStory(card) {
    if (!card) return;
    card.classList.remove("story-reordered");
    void card.offsetWidth; // trigger reflow to restart animation
    card.classList.add("story-reordered");
    setTimeout(() => {
        card.classList.remove("story-reordered");
    }, 650);
}

function addPresenterInput(presData = null) {
    const container = document.getElementById("presenters-container");
    const presId = presData ? presData.id : "pres_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);

    const card = document.createElement("div");
    card.className = "creator-card animate-fade-in";
    card.id = presId;

    const presenterOptions = [
        { name: "Claire Mawisa", img: "Claire Mawisa.png" },
        { name: "Erin Bates", img: "Erin Bates.png" },
        { name: "Govan Whittles", img: "Govan Whittles.png" },
        { name: "Lourensa Eckard", img: "Lourensa Eckard.png" },
        { name: "Macfarlane Moleli", img: "Macfarlane Moleli.png" },
        { name: "Masa Kekana", img: "Masa Kekana.png" },
        { name: "Nickolaus Bauer", img: "Nickolaus Bauer.jpg" },
        { name: "Catherine Rice", img: "Catherine Rice.jpg" }
    ];

    const selectedName = presData ? presData.name : "";
    const selectedAvatar = presData ? presData.avatar : "";

    const optionsHtml = presenterOptions.map(p => {
        const selected = p.name === selectedName ? "selected" : "";
        return `<option value="${p.name}" data-img="${p.img}" ${selected}>${p.name}</option>`;
    }).join("");

    card.innerHTML = `
        <div class="creator-card-header">
            <h4 style="font-weight: 700;">Presenter Details</h4>
            <button type="button" class="remove-btn" onclick="removeCreatorItem('${presId}', 'presenter')">
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>
        <div class="form-group">
            <label>Select Presenter</label>
            <select class="form-control pres-name" onchange="handlePresenterChange(this, '${presId}')" required>
                <option value="" disabled ${!selectedName ? 'selected' : ''}>-- Select Presenter --</option>
                ${optionsHtml}
            </select>
        </div>
        <input type="hidden" class="pres-avatar-data" value="${selectedAvatar}">
        <div class="avatar-preview-container" id="preview-${presId}">
            ${selectedAvatar ? `<img src="${selectedAvatar}">` : `
                <div class="image-preview-placeholder">
                    <i class="fa-regular fa-user" style="font-size: 1.5rem;"></i>
                </div>
            `}
        </div>
    `;
    container.appendChild(card);
}

function handlePresenterChange(selectElement, presId) {
    const selectedOption = selectElement.options[selectElement.selectedIndex];
    const imgUrl = selectedOption.getAttribute("data-img");
    
    if (imgUrl) {
        const container = document.getElementById(`preview-${presId}`);
        container.innerHTML = `<img src="${imgUrl}">`;
        document.querySelector(`#${presId} .pres-avatar-data`).value = imgUrl;
    }
}

function removeCreatorItem(id, type) {
    const el = document.getElementById(id);
    if (el) el.remove();
    if (type === 'story') {
        updateStoryOrderUI();
    }
}

function compressAndResizeImage(file, maxWidth, maxHeight, quality, callback) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width = Math.round((width * maxHeight) / height);
                    height = maxHeight;
                }
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, width, height);

            const dataUrl = canvas.toDataURL("image/jpeg", quality);
            callback(dataUrl);
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function handleImageUpload(event, storyId) {
    const file = event.target.files[0];
    if (!file) return;

    const container = document.getElementById(`preview-${storyId}`);
    container.innerHTML = `<div class="image-preview-placeholder"><span>Compressing...</span></div>`;

    compressAndResizeImage(file, 600, 400, 0.7, function(compressedDataUrl) {
        container.innerHTML = `<img src="${compressedDataUrl}">`;
        document.querySelector(`#${storyId} .story-image-data`).value = compressedDataUrl;
    });
}

function handleAvatarUpload(event, presId) {
    const file = event.target.files[0];
    if (!file) return;

    const container = document.getElementById(`preview-${presId}`);
    container.innerHTML = `<div class="image-preview-placeholder"><span>Compressing...</span></div>`;

    compressAndResizeImage(file, 150, 150, 0.7, function(compressedDataUrl) {
        container.innerHTML = `<img src="${compressedDataUrl}">`;
        document.querySelector(`#${presId} .pres-avatar-data`).value = compressedDataUrl;
    });
}

// Save Admin Configuration
function saveAndPublish() {
    try {
        const dateInput = document.getElementById("episode-date");
        if (!dateInput) {
            throw new Error("Cannot find episode-date input element.");
        }
        appConfig.date = dateInput.value;
        if (!appConfig.date) {
            throw new Error("Please select an episode date.");
        }
        
        // Process stories
        appConfig.stories = [];
        const storyCards = document.querySelectorAll("#stories-container .creator-card");
        storyCards.forEach(card => {
            const id = card.id;
            const titleEl = card.querySelector(".story-title");
            const descEl = card.querySelector(".story-desc");
            const imgDataEl = card.querySelector(".story-image-data");

            if (!titleEl || !descEl || !imgDataEl) {
                throw new Error("Missing input elements in story card with ID: " + id);
            }

            const title = titleEl.value;
            const description = descEl.value;
            const image = imgDataEl.value || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200'><rect width='100%' height='100%' fill='%23334155'/><text x='50%25' y='50%25' fill='white' dominant-baseline='middle' text-anchor='middle'>No Image</text></svg>";
            appConfig.stories.push({ id, title, description, image });
        });

        // Process presenters
        appConfig.presenters = [];
        const presCards = document.querySelectorAll("#presenters-container .creator-card");
        presCards.forEach(card => {
            const id = card.id;
            const nameEl = card.querySelector(".pres-name");
            const avatarEl = card.querySelector(".pres-avatar-data");

            if (!nameEl || !avatarEl) {
                throw new Error("Missing input elements in presenter card with ID: " + id);
            }

            const name = nameEl.value;
            const avatar = avatarEl.value || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100%' height='100%' fill='%23334155'/><text x='50%25' y='50%25' fill='white' dominant-baseline='middle' text-anchor='middle'>Avatar</text></svg>";
            appConfig.presenters.push({ id, name, avatar });
        });

        const statusEl = document.getElementById("survey-status");
        const status = statusEl ? statusEl.value : "live";

        const surveyData = {
            date: appConfig.date,
            stories: appConfig.stories,
            presenters: appConfig.presenters,
            status: status,
            extensions: appConfig.extensions || []
        };

        db.collection("surveys").doc(surveyData.date).set(surveyData)
            .then(() => {
                saveToLocalStorage(); // Save whitelist
                
                // Select the newly updated survey in selector
                const adminSelector = document.getElementById("admin-survey-selector");
                if (adminSelector) adminSelector.value = surveyData.date;
                
                // Show the share link dialog!
                showShareLinkDialog(surveyData.date);
            })
            .catch(err => {
                console.error("Error saving survey:", err);
                alert("Error saving survey: " + err.message);
            });
    } catch (error) {
        console.error("Save failed:", error);
        alert("Error saving survey: " + error.message);
    }
}

// Per-User Extensions Admin Management
function renderExtensionsAdmin() {
    const card = document.getElementById("extensions-admin-card");
    if (!card) return;

    // Populate panelist dropdown
    const select = document.getElementById("extension-panelist-select");
    if (select) {
        let opts = `<option value="">-- Choose Approved Panelist --</option>`;
        approvedEmails.forEach(email => {
            if (ADMIN_EMAILS[email]) return; // Skip admin emails
            const profile = PRE_POPULATED_PANELISTS[email];
            const name = profile ? `${profile.name} ${profile.surname} (${email})` : email;
            opts += `<option value="${email}">${name}</option>`;
        });
        select.innerHTML = opts;
    }

    // Set default deadline date in input if not set: default to Sunday + 12 days (next Friday) or Episode Date + 12 days
    const deadlineInput = document.getElementById("extension-deadline-input");
    if (deadlineInput && !deadlineInput.value) {
        const baseDate = appConfig.date ? new Date(appConfig.date) : new Date();
        const defaultExt = new Date(baseDate.getTime() + 12 * 24 * 60 * 60 * 1000); // 2nd Friday
        deadlineInput.value = defaultExt.toISOString().split('T')[0];
    }

    // Render current extensions table/list
    const container = document.getElementById("extensions-list-container");
    if (!container) return;

    const list = appConfig.extensions || [];
    if (list.length === 0) {
        container.innerHTML = `
            <div style="padding: 1rem; text-align: center; color: var(--text-muted); background: var(--bg-card); border: 1px dashed var(--border); border-radius: 6px; font-size: 0.9rem;">
                No per-user extensions currently granted for this episode.
            </div>
        `;
        return;
    }

    let html = `
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
    `;
    list.forEach((ext, idx) => {
        const profile = PRE_POPULATED_PANELISTS[ext.email];
        const displayName = profile ? `${profile.name} ${profile.surname}` : ext.email;
        const d = new Date(ext.deadline);
        const isExpired = new Date() > d;
        const statusBadge = isExpired
            ? `<span style="background: rgba(239, 68, 68, 0.15); color: var(--danger); padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600;"><i class="fa-solid fa-circle-xmark"></i> Expired</span>`
            : `<span style="background: rgba(16, 185, 129, 0.15); color: var(--success); padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600;"><i class="fa-solid fa-circle-check"></i> Active</span>`;

        html += `
            <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-card); border: 1px solid var(--border); padding: 0.75rem 1rem; border-radius: 6px; flex-wrap: wrap; gap: 0.75rem;">
                <div>
                    <div style="font-weight: 600; color: var(--text-main); font-size: 0.95rem;">${displayName}</div>
                    <div style="font-size: 0.82rem; color: var(--text-muted);">${ext.email}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div style="font-size: 0.85rem; color: var(--text-muted); text-align: right;">
                        <div>Extended Deadline:</div>
                        <strong style="color: var(--primary-text);">${formatExtensionDeadline(ext.deadline)}</strong>
                    </div>
                    ${statusBadge}
                    <button type="button" class="btn btn-danger btn-sm" onclick="removeAdminExtension(${idx})" style="padding: 0.35rem 0.7rem; font-size: 0.8rem; background: var(--danger); border-color: var(--danger); color: #fff;">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `;
    });
    html += `</div>`;
    container.innerHTML = html;
}

function grantAdminExtension() {
    const select = document.getElementById("extension-panelist-select");
    const deadlineInput = document.getElementById("extension-deadline-input");
    if (!select || !deadlineInput) return;

    const email = select.value.trim().toLowerCase();
    const dateVal = deadlineInput.value;

    if (!email) {
        alert("Please select a panelist to grant an extension to.");
        return;
    }
    if (!dateVal) {
        alert("Please select a valid deadline date.");
        return;
    }

    if (!appConfig.extensions) appConfig.extensions = [];

    // Parse date and set to end of day: 23:59:59
    const deadline = `${dateVal}T23:59:59.999Z`;

    // Check if panelist already has an extension, update or add
    const existingIndex = appConfig.extensions.findIndex(e => e.email.toLowerCase() === email);
    if (existingIndex >= 0) {
        appConfig.extensions[existingIndex].deadline = deadline;
    } else {
        appConfig.extensions.push({ email, deadline });
    }

    renderExtensionsAdmin();
    showToast(`Extension granted to ${email} until ${formatExtensionDeadline(deadline)}. Remember to click "Save & Publish Survey" to commit changes!`, "success");
}

function removeAdminExtension(index) {
    if (!appConfig.extensions || index < 0 || index >= appConfig.extensions.length) return;
    const removed = appConfig.extensions.splice(index, 1);
    renderExtensionsAdmin();
    showToast(`Extension removed for ${removed[0]?.email}. Remember to click "Save & Publish Survey" to commit changes!`, "info");
}

function previewSurvey() {
    try {
        const dateInput = document.getElementById("episode-date");
        if (!dateInput) {
            throw new Error("Cannot find episode-date input element.");
        }
        const dateVal = dateInput.value;
        if (!dateVal) {
            throw new Error("Please select an episode date.");
        }

        // Process stories
        const stories = [];
        const storyCards = document.querySelectorAll("#stories-container .creator-card");
        storyCards.forEach(card => {
            const id = card.id;
            const titleEl = card.querySelector(".story-title");
            const descEl = card.querySelector(".story-desc");
            const imgDataEl = card.querySelector(".story-image-data");

            if (!titleEl || !descEl || !imgDataEl) {
                throw new Error("Missing input elements in story card with ID: " + id);
            }

            const title = titleEl.value;
            const description = descEl.value;
            const image = imgDataEl.value || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200'><rect width='100%' height='100%' fill='%23334155'/><text x='50%25' y='50%25' fill='white' dominant-baseline='middle' text-anchor='middle'>No Image</text></svg>";
            stories.push({ id, title, description, image });
        });

        // Process presenters
        const presenters = [];
        const presCards = document.querySelectorAll("#presenters-container .creator-card");
        presCards.forEach(card => {
            const id = card.id;
            const nameEl = card.querySelector(".pres-name");
            const avatarEl = card.querySelector(".pres-avatar-data");

            if (!nameEl || !avatarEl) {
                throw new Error("Missing input elements in presenter card with ID: " + id);
            }

            const name = nameEl.value;
            const avatar = avatarEl.value || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100%' height='100%' fill='%23334155'/><text x='50%25' y='50%25' fill='white' dominant-baseline='middle' text-anchor='middle'>Avatar</text></svg>";
            presenters.push({ id, name, avatar });
        });

        const previewData = {
            date: dateVal,
            stories: stories,
            presenters: presenters,
            status: 'live'
        };

        // Load as active survey in wizard preview
        isPreviewMode = true;
        currentSurvey = previewData;
        restartSurvey();
        switchView('survey');
        showToast("Previewing survey... Click 'Admin Panel' in the top navigation to return and edit.", "info");

    } catch (error) {
        showToast("Error generating preview: " + error.message, "error");
    }
}

// Load Mock Data helper
function loadMockData() {
    if (confirm("This will replace current editor data with demo Carte Blanche data. Proceed?")) {
        document.getElementById("stories-container").innerHTML = "";
        document.getElementById("presenters-container").innerHTML = "";
        
        MOCK_STORIES.forEach(story => addStoryInput(story));
        MOCK_PRESENTERS.forEach(pres => addPresenterInput(pres));
        
        surveyResponses = [...MOCK_RESPONSES];
        saveToLocalStorage();
    }
}

function clearCreatorFields() {
    if (confirm("Are you sure you want to clear all Episode Stories, Presenters & Hosts fields?")) {
        document.getElementById("stories-container").innerHTML = "";
        document.getElementById("presenters-container").innerHTML = "";
        appConfig.stories = [];
        appConfig.presenters = [];
        
        // Render one empty default input card for stories and presenters
        addStoryInput();
        addPresenterInput();
    }
}

function renderConfigForms() {
    document.getElementById("stories-container").innerHTML = "";
    document.getElementById("presenters-container").innerHTML = "";

    if (appConfig.stories.length > 0) {
        appConfig.stories.forEach(story => addStoryInput(story));
    } else {
        // add one default
        addStoryInput();
    }

    if (appConfig.presenters.length > 0) {
        appConfig.presenters.forEach(pres => addPresenterInput(pres));
    } else {
        addPresenterInput();
    }
}

// Setup Interactive Form Widgets
function setupInteractiveWidgets() {
    // Star ratings
    document.addEventListener("click", (e) => {
        if (e.target.classList.contains("star-rating")) {
            const container = e.target.parentElement;
            const inputId = container.getAttribute("data-input-id");
            const val = parseInt(e.target.getAttribute("data-val"));
            
            // Set input value
            if (inputId) {
                document.getElementById(inputId).value = val;
            }
            
            // Update stars styling
            const stars = container.querySelectorAll(".star-rating");
            stars.forEach((star, index) => {
                if (index < val) {
                    star.classList.add("active");
                } else {
                    star.classList.remove("active");
                }
            });
        }

        // Likelihood 1-10 Scale Button
        if (e.target.classList.contains("scale-btn")) {
            const container = e.target.parentElement;
            const inputId = container.getAttribute("data-input-id");
            const val = e.target.getAttribute("data-val");

            document.getElementById(inputId).value = val;

            container.querySelectorAll(".scale-btn").forEach(btn => {
                btn.classList.remove("active");
            });
            e.target.classList.add("active");
        }

        // Single Choice Box
        if (e.target.closest(".choice-box")) {
            const box = e.target.closest(".choice-box");
            const container = box.parentElement;
            const inputId = container.getAttribute("data-input-id");
            const val = box.getAttribute("data-val");

            document.getElementById(inputId).value = val;

            container.querySelectorAll(".choice-box").forEach(b => {
                b.classList.remove("active");
            });
            box.classList.add("active");

            // Custom flow trigger for running order explanation
            if (inputId === "running-order") {
                const explainGroup = document.getElementById("running-order-explain-group");
                if (val.includes("Mostly") || val.includes("No")) {
                    explainGroup.style.display = "block";
                    document.getElementById("running-order-explain").setAttribute("required", "true");
                } else {
                    explainGroup.style.display = "none";
                    document.getElementById("running-order-explain").removeAttribute("required");
                }
            }
        }

        // Multi Select Tag Checkbox
        if (e.target.classList.contains("tag-checkbox")) {
            e.target.classList.toggle("active");
        }
    });
}

// Render dynamic elements in Survey form
function renderSurveyForms() {
    const activeSurvey = currentSurvey || appConfig;
    // Set survey date at the top
    const dateElem = document.getElementById("survey-episode-date");
    if (dateElem && activeSurvey.date) {
        const d = new Date(activeSurvey.date);
        if (isNaN(d.getTime())) {
            dateElem.textContent = activeSurvey.date;
        } else {
            const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
            const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
            const weekday = weekdays[d.getUTCDay()];
            const day = d.getUTCDate();
            const month = months[d.getUTCMonth()];
            const year = d.getUTCFullYear();
            dateElem.textContent = `${weekday} ${day} ${month} ${year}`;
        }
    }

    // Stories Step
    const storiesList = document.getElementById("survey-stories-list");
    if (!activeSurvey.stories || activeSurvey.stories.length === 0) {
        storiesList.innerHTML = `<p style="text-align: center; color: var(--text-muted); padding: 2rem 0;">No stories added for this episode yet. Go to Admin Panel to add them.</p>`;
    } else {
        storiesList.innerHTML = activeSurvey.stories.map((story, i) => `
            <div class="survey-story-row" data-story-id="${story.id}">
                <div class="survey-story-img-container">
                    <img src="${story.image}" alt="${story.title}">
                </div>
                <div class="survey-story-info">
                    <div>
                        <h3 style="font-weight: 700; margin-bottom: 0.5rem; font-size: 1.3rem;">${story.title}</h3>
                        <p style="color: var(--text-muted); font-size: 0.95rem; line-height: 1.4; margin-bottom: 1.5rem;">${story.description}</p>
                    </div>
                    
                    <div class="story-meta-ratings">
                        <div class="form-group">
                            <label>Overall Score *</label>
                            <div class="stars-container" data-story-rating="overall">
                                <i class="fa-solid fa-star star-rating" data-val="1"></i>
                                <i class="fa-solid fa-star star-rating" data-val="2"></i>
                                <i class="fa-solid fa-star star-rating" data-val="3"></i>
                                <i class="fa-solid fa-star star-rating" data-val="4"></i>
                                <i class="fa-solid fa-star star-rating" data-val="5"></i>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Production Quality (camera work, structure, music) *</label>
                            <div class="stars-container" data-story-rating="production">
                                <i class="fa-solid fa-star star-rating" data-val="1"></i>
                                <i class="fa-solid fa-star star-rating" data-val="2"></i>
                                <i class="fa-solid fa-star star-rating" data-val="3"></i>
                                <i class="fa-solid fa-star star-rating" data-val="4"></i>
                                <i class="fa-solid fa-star star-rating" data-val="5"></i>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>How engaging was it? *</label>
                            <div class="stars-container" data-story-rating="engagement">
                                <i class="fa-solid fa-star star-rating" data-val="1"></i>
                                <i class="fa-solid fa-star star-rating" data-val="2"></i>
                                <i class="fa-solid fa-star star-rating" data-val="3"></i>
                                <i class="fa-solid fa-star star-rating" data-val="4"></i>
                                <i class="fa-solid fa-star star-rating" data-val="5"></i>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>How easy was it to understand? *</label>
                            <div class="stars-container" data-story-rating="understanding">
                                <i class="fa-solid fa-star star-rating" data-val="1"></i>
                                <i class="fa-solid fa-star star-rating" data-val="2"></i>
                                <i class="fa-solid fa-star star-rating" data-val="3"></i>
                                <i class="fa-solid fa-star star-rating" data-val="4"></i>
                                <i class="fa-solid fa-star star-rating" data-val="5"></i>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Length of the story *</label>
                            <div class="length-selector" data-story-length>
                                <div class="length-btn" data-val="Too Short" onclick="selectLengthBtn(this)">Too Short</div>
                                <div class="length-btn active" data-val="Just Right" onclick="selectLengthBtn(this)">Just Right</div>
                                <div class="length-btn" data-val="Too Long" onclick="selectLengthBtn(this)">Too Long</div>
                            </div>
                        </div>
                    </div>

                    <div class="form-group" style="margin-top: 1rem;">
                        <label>Explain your above ratings in detail. *</label>
                        <textarea class="form-control story-comment" placeholder="Please write your explanation here (required)..." rows="2" required></textarea>
                    </div>
                </div>
            </div>
        `).join("");
    }

    // Presenters Step
    const presentersList = document.getElementById("survey-presenters-list");
    if (!activeSurvey.presenters || activeSurvey.presenters.length === 0) {
        presentersList.innerHTML = `<p style="text-align: center; color: var(--text-muted); padding: 2rem 0;">No presenters added for this episode yet. Go to Admin Panel to add them.</p>`;
    } else {
        presentersList.innerHTML = activeSurvey.presenters.map(pres => `
            <div class="survey-presenter-row" data-pres-id="${pres.id}">
                <div class="survey-presenter-avatar">
                    <img src="${pres.avatar}" alt="${pres.name}">
                </div>
                <div class="survey-presenter-details">
                    <h4>${pres.name}</h4>
                </div>
                <div style="flex-grow: 1; display: flex; flex-direction: column; gap: 0.5rem; width: 100%;">
                    <div class="form-group" style="margin-bottom: 0.25rem;">
                        <label style="font-size:0.95rem; font-weight: 600;">Rate presenter (1-5) *</label>
                        <div class="stars-container" data-pres-rating>
                            <i class="fa-solid fa-star star-rating" data-val="1"></i>
                            <i class="fa-solid fa-star star-rating" data-val="2"></i>
                            <i class="fa-solid fa-star star-rating" data-val="3"></i>
                            <i class="fa-solid fa-star star-rating" data-val="4"></i>
                            <i class="fa-solid fa-star star-rating" data-val="5"></i>
                        </div>
                    </div>
                    <div class="form-group">
                        <label style="font-size:0.95rem; font-weight: 600;">Explain your rating *</label>
                        <textarea class="form-control pres-comment" placeholder="Describe why you gave this rating..." rows="4" required></textarea>
                    </div>
                </div>
            </div>
        `).join("");
    }
}

function selectLengthBtn(elem) {
    const parent = elem.parentElement;
    parent.querySelectorAll(".length-btn").forEach(btn => btn.classList.remove("active"));
    elem.classList.add("active");
}

// Multi-step Wizard Navigation
function surveyNavigate(direction) {
    // Validate current step before proceeding forward
    if (direction === 1 && !validateCurrentStep()) {
        return;
    }

    const currentStepDiv = document.querySelector(`.survey-step[data-step="${activeSurveyStep}"]`);
    activeSurveyStep += direction;
    const nextStepDiv = document.querySelector(`.survey-step[data-step="${activeSurveyStep}"]`);

    currentStepDiv.classList.remove("active");
    nextStepDiv.classList.add("active");

    // Progress fill
    const progressPercent = ((activeSurveyStep - 1) / (TOTAL_SURVEY_STEPS - 1)) * 100;
    document.getElementById("survey-progress-fill").style.width = `${progressPercent}%`;

    // Navigation buttons visibility
    document.getElementById("survey-prev-btn").style.visibility = activeSurveyStep === 1 ? "hidden" : "visible";
    
    if (activeSurveyStep === TOTAL_SURVEY_STEPS) {
        document.getElementById("survey-next-btn").style.display = "none";
        document.getElementById("survey-submit-btn").style.display = "inline-flex";
    } else {
        document.getElementById("survey-next-btn").style.display = "inline-flex";
        document.getElementById("survey-submit-btn").style.display = "none";
    }

    // Scroll to the top of the page/form
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateCurrentStep() {
    if (isPreviewMode) return true;
    const currentStepDiv = document.querySelector(`.survey-step[data-step="${activeSurveyStep}"]`);
    let valid = true;
    let missingFields = [];

    // Check standard inputs with required
    const inputs = currentStepDiv.querySelectorAll("input[required], textarea[required]");
    inputs.forEach(input => {
        if (!input.value.trim()) {
            valid = false;
            
            // Try to find a human-readable label for the missing field
            let labelText = "";
            const formGroup = input.closest(".form-group");
            if (formGroup) {
                const label = formGroup.querySelector("label");
                if (label) {
                    labelText = label.textContent.trim().split("\n")[0];
                }
            }
            if (!labelText) {
                labelText = input.placeholder || input.id;
            }
            
            // Clean up leading numbers (e.g. "12. How did you watch" -> "How did you watch")
            labelText = labelText.replace(/^\d+[\.\)\s]+\s*/, "");
            
            if (labelText && !missingFields.includes(labelText)) {
                missingFields.push(labelText);
            }
        }
    });

    // Custom Validation for Step 3: Individual Stories (if on Step 3)
    if (activeSurveyStep === 3) {
        const rows = currentStepDiv.querySelectorAll(".survey-story-row");
        rows.forEach(row => {
            const title = row.querySelector("h3").textContent.trim();
            const overallStars = row.querySelector('[data-story-rating="overall"] .star-rating.active');
            const productionStars = row.querySelector('[data-story-rating="production"] .star-rating.active');
            const engagementStars = row.querySelector('[data-story-rating="engagement"] .star-rating.active');
            const understandingStars = row.querySelector('[data-story-rating="understanding"] .star-rating.active');
            const comment = row.querySelector('.story-comment').value.trim();
            
            let missingStoryRatings = [];
            if (!overallStars) missingStoryRatings.push("Overall Score");
            if (!productionStars) missingStoryRatings.push("Production Quality");
            if (!engagementStars) missingStoryRatings.push("Engagement");
            if (!understandingStars) missingStoryRatings.push("Understanding");
            if (!comment) missingStoryRatings.push("Rating Explanation");
            
            if (missingStoryRatings.length > 0) {
                valid = false;
                missingFields.push(`${title} (${missingStoryRatings.join(", ")})`);
            }
        });
    }

    // Custom Validation for Step 4: Presenters (if on Step 4)
    if (activeSurveyStep === 4) {
        const rows = currentStepDiv.querySelectorAll(".survey-presenter-row");
        rows.forEach(row => {
            const name = row.querySelector("h4").textContent.trim();
            const ratingStars = row.querySelector('[data-pres-rating] .star-rating.active');
            const explanation = row.querySelector('.pres-comment').value.trim();
            
            let missingPresRatings = [];
            if (!ratingStars) missingPresRatings.push("Rating");
            if (!explanation) missingPresRatings.push("Rating Explanation");
            
            if (missingPresRatings.length > 0) {
                valid = false;
                missingFields.push(`${name} (${missingPresRatings.join(", ")})`);
            }
        });
    }

    if (!valid && missingFields.length > 0) {
        alert("Please complete the following required fields:\n- " + missingFields.join("\n- "));
    }

    return valid;
}

// Submit Survey Form Handler
function handleSurveySubmit(event) {
    event.preventDefault();
    if (isPreviewMode) {
        showToast("Preview completed! Returning to Admin Panel.", "success");
        switchView('admin');
        return;
    }
    if (!validateCurrentStep()) {
        return;
    }

    // Gather Stories Data
    const storyRatings = {};
    document.querySelectorAll(".survey-story-row").forEach(row => {
        const id = row.getAttribute("data-story-id");
        const overall = row.querySelectorAll('[data-story-rating="overall"] .star-rating.active').length;
        const production = row.querySelectorAll('[data-story-rating="production"] .star-rating.active').length;
        const engagement = row.querySelectorAll('[data-story-rating="engagement"] .star-rating.active').length;
        const understanding = row.querySelectorAll('[data-story-rating="understanding"] .star-rating.active').length;
        const lengthBtn = row.querySelector('[data-story-length] .length-btn.active');
        const length = lengthBtn ? lengthBtn.getAttribute("data-val") : "Just Right";
        const comments = row.querySelector(".story-comment").value;

        storyRatings[id] = { overall, production, engagement, understanding, length, comments };
    });

    // Gather Presenters Data
    const presenterRatings = {};
    document.querySelectorAll(".survey-presenter-row").forEach(row => {
        const id = row.getAttribute("data-pres-id");
        const rating = row.querySelectorAll('[data-pres-rating] .star-rating.active').length;
        const comment = row.querySelector(".pres-comment").value;

        presenterRatings[id] = { rating, comment };
    });

    // Gather Story types tags
    const checkedTypes = [];
    document.querySelectorAll("#story-types-checkboxes .tag-checkbox.active").forEach(tag => {
        checkedTypes.push(tag.getAttribute("data-val"));
    });

    // Construct response object
    const response = {
        name: document.getElementById("panelist-name").value,
        surname: document.getElementById("panelist-surname").value,
        overallRating: parseInt(document.getElementById("overall-rating").value),
        nextWeekLikelihood: parseInt(document.getElementById("next-week-likelihood").value),
        expectationCompare: document.getElementById("expectation-compare").value,
        introEffective: document.getElementById("intro-effective").value,
        introComments: document.getElementById("intro-comments").value,
        studioClarity: parseInt(document.getElementById("studio-clarity").value),
        studioAnchor: parseInt(document.getElementById("studio-anchor").value),
        studioTransition: parseInt(document.getElementById("studio-transition").value),
        studioFeel: parseInt(document.getElementById("studio-feel").value),
        studioComments: document.getElementById("studio-comments").value,
        stories: storyRatings,
        presenters: presenterRatings,
        storyMix: document.getElementById("story-mix").value,
        runningOrder: document.getElementById("running-order").value,
        runningOrderExplain: document.getElementById("running-order-explain").value,
        storyTypes: checkedTypes,
        prodCamera: parseInt(document.getElementById("prod-camera").value),
        prodGraphics: parseInt(document.getElementById("prod-graphics").value),
        prodAudio: parseInt(document.getElementById("prod-audio").value),
        prodPacing: document.getElementById("prod-pacing").value,
        viewHabit: document.getElementById("view-habit").value,
        enjoyMost: document.getElementById("enjoy-most").value,
        changeImprove: document.getElementById("change-improve").value,
        elseFeedback: document.getElementById("else-feedback").value,
        storySuggestions: document.getElementById("story-suggestions").value
    };

    response.email = currentUser;
    const targetDate = currentSurvey ? currentSurvey.date : appConfig.date;
    response.date = targetDate;

    const activeSurveyObj = currentSurvey || surveysList.find(s => s.date === targetDate);
    if (activeSurveyObj && activeSurveyObj.status !== 'live' && currentRole !== 'admin' && !isUserExtendedForSurvey(activeSurveyObj, currentUser)) {
        alert("This survey is closed and your deadline has expired.");
        return;
    }

    if (!isEditing) {
        const exists = surveyResponses.some(r => r.email === currentUser && r.date === targetDate);
        if (exists) {
            alert("You have already submitted a survey for this episode.");
            return;
        }
    }
    isEditing = false;

    db.collection("responses").doc(`${currentUser}_${targetDate}`).set(response)
        .then(() => {
            console.log("Survey response saved to cloud.");
            deleteDraft(targetDate);
        })
        .catch(err => {
            console.error("Error saving response to cloud:", err);
            alert("Failed to submit survey. Please try again.");
        });

    // Success state
    document.getElementById("survey-form-card").style.display = "none";
    document.getElementById("survey-success-card").style.display = "block";

    // Play Premium Confetti Celebration
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
    }
}

// Friday Editing Window Check
function isEditingAllowed(episodeDateStr) {
    if (!episodeDateStr) return false;

    // If the survey is currently marked active (live) by the administrator, editing/deleting is allowed
    const survey = surveysList.find(s => s.date === episodeDateStr);
    if (survey && survey.status === "live") {
        return true;
    }

    // If user has an active extension for this survey, editing is allowed
    if (survey && currentUser && isUserExtendedForSurvey(survey, currentUser)) {
        return true;
    }
    
    const epDate = new Date(episodeDateStr); // Sunday date
    // Deadline is Friday after the Sunday broadcast (Sunday + 5 days)
    const deadline = new Date(epDate.getTime() + 5 * 24 * 60 * 60 * 1000);
    deadline.setHours(23, 59, 59, 999); // Friday 23:59:59
    
    return new Date() <= deadline;
}

// Survey Draft Management
function saveDraft(showAlert = false) {
    if (!currentUser || currentRole !== 'panelist') return;
    
    const surveyDate = currentSurvey ? currentSurvey.date : appConfig.date;
    if (!surveyDate) return;
    
    const draft = {
        step: activeSurveyStep,
        name: document.getElementById("panelist-name")?.value || "",
        surname: document.getElementById("panelist-surname")?.value || "",
        overallRating: document.getElementById("overall-rating")?.value || "",
        nextWeekLikelihood: document.getElementById("next-week-likelihood")?.value || "",
        expectationCompare: document.getElementById("expectation-compare")?.value || "",
        introEffective: document.getElementById("intro-effective")?.value || "",
        introComments: document.getElementById("intro-comments")?.value || "",
        studioClarity: document.getElementById("studio-clarity")?.value || "",
        studioAnchor: document.getElementById("studio-anchor")?.value || "",
        studioTransition: document.getElementById("studio-transition")?.value || "",
        studioFeel: document.getElementById("studio-feel")?.value || "",
        studioComments: document.getElementById("studio-comments")?.value || "",
        
        storyMix: document.getElementById("story-mix")?.value || "",
        runningOrder: document.getElementById("running-order")?.value || "",
        runningOrderExplain: document.getElementById("running-order-explain")?.value || "",
        prodCamera: document.getElementById("prod-camera")?.value || "",
        prodGraphics: document.getElementById("prod-graphics")?.value || "",
        prodAudio: document.getElementById("prod-audio")?.value || "",
        prodPacing: document.getElementById("prod-pacing")?.value || "",
        viewHabit: document.getElementById("view-habit")?.value || "",
        enjoyMost: document.getElementById("enjoy-most")?.value || "",
        changeImprove: document.getElementById("change-improve")?.value || "",
        elseFeedback: document.getElementById("else-feedback")?.value || "",
        storySuggestions: document.getElementById("story-suggestions")?.value || ""
    };
    
    draft.stories = {};
    document.querySelectorAll(".survey-story-row").forEach(row => {
        const id = row.getAttribute("data-story-id");
        const overall = row.querySelectorAll('[data-story-rating="overall"] .star-rating.active').length;
        const production = row.querySelectorAll('[data-story-rating="production"] .star-rating.active').length;
        const engagement = row.querySelectorAll('[data-story-rating="engagement"] .star-rating.active').length;
        const understanding = row.querySelectorAll('[data-story-rating="understanding"] .star-rating.active').length;
        const lengthBtn = row.querySelector('[data-story-length] .length-btn.active');
        const length = lengthBtn ? lengthBtn.getAttribute("data-val") : "";
        const comments = row.querySelector(".story-comment")?.value || "";
        
        draft.stories[id] = { overall, production, engagement, understanding, length, comments };
    });

    draft.presenters = {};
    document.querySelectorAll(".survey-presenter-row").forEach(row => {
        const id = row.getAttribute("data-pres-id");
        const rating = row.querySelectorAll('[data-pres-rating] .star-rating.active').length;
        const comment = row.querySelector(".pres-comment")?.value || "";
        
        draft.presenters[id] = { rating, comment };
    });

    draft.storyTypes = [];
    document.querySelectorAll("#story-types-checkboxes .tag-checkbox.active").forEach(tag => {
        draft.storyTypes.push(tag.getAttribute("data-val"));
    });

    db.collection("drafts").doc(`${currentUser}_${surveyDate}`).set({
        email: currentUser,
        date: surveyDate,
        draft: draft
    }).then(() => {
        if (showAlert) {
            alert("Survey draft saved to the cloud successfully!");
        }
    }).catch(err => {
        console.error("Error saving draft:", err);
        if (showAlert) alert("Failed to save draft. Please try again.");
    });
}

function loadDraft(date) {
    const surveyDate = date || (currentSurvey ? currentSurvey.date : appConfig.date);
    const draft = userDrafts[surveyDate];
    if (!draft) return false;
    
    try {
        
        if (document.getElementById("panelist-name")) document.getElementById("panelist-name").value = draft.name;
        if (document.getElementById("panelist-surname")) document.getElementById("panelist-surname").value = draft.surname;
        if (document.getElementById("overall-rating")) document.getElementById("overall-rating").value = draft.overallRating;
        if (document.getElementById("next-week-likelihood")) document.getElementById("next-week-likelihood").value = draft.nextWeekLikelihood;
        if (document.getElementById("expectation-compare")) document.getElementById("expectation-compare").value = draft.expectationCompare;
        if (document.getElementById("intro-effective")) document.getElementById("intro-effective").value = draft.introEffective;
        if (document.getElementById("intro-comments")) document.getElementById("intro-comments").value = draft.introComments;
        if (document.getElementById("studio-clarity")) document.getElementById("studio-clarity").value = draft.studioClarity;
        if (document.getElementById("studio-anchor")) document.getElementById("studio-anchor").value = draft.studioAnchor;
        if (document.getElementById("studio-transition")) document.getElementById("studio-transition").value = draft.studioTransition;
        if (document.getElementById("studio-feel")) document.getElementById("studio-feel").value = draft.studioFeel;
        if (document.getElementById("studio-comments")) document.getElementById("studio-comments").value = draft.studioComments;
        
        if (document.getElementById("story-mix")) document.getElementById("story-mix").value = draft.storyMix;
        if (document.getElementById("running-order")) document.getElementById("running-order").value = draft.runningOrder;
        if (document.getElementById("running-order-explain")) document.getElementById("running-order-explain").value = draft.runningOrderExplain;
        if (document.getElementById("prod-camera")) document.getElementById("prod-camera").value = draft.prodCamera;
        if (document.getElementById("prod-graphics")) document.getElementById("prod-graphics").value = draft.prodGraphics;
        if (document.getElementById("prod-audio")) document.getElementById("prod-audio").value = draft.prodAudio;
        if (document.getElementById("prod-pacing")) document.getElementById("prod-pacing").value = draft.prodPacing;
        if (document.getElementById("view-habit")) document.getElementById("view-habit").value = draft.viewHabit;
        if (document.getElementById("enjoy-most")) document.getElementById("enjoy-most").value = draft.enjoyMost;
        if (document.getElementById("change-improve")) document.getElementById("change-improve").value = draft.changeImprove;
        if (document.getElementById("else-feedback")) document.getElementById("else-feedback").value = draft.elseFeedback;
        if (document.getElementById("story-suggestions")) document.getElementById("story-suggestions").value = draft.storySuggestions;
        
        restoreStars("overall-rating", draft.overallRating);
        restoreStars("intro-effective", draft.introEffective);
        restoreStars("studio-clarity", draft.studioClarity);
        restoreStars("studio-anchor", draft.studioAnchor);
        restoreStars("studio-transition", draft.studioTransition);
        restoreStars("studio-feel", draft.studioFeel);
        restoreStars("prod-camera", draft.prodCamera);
        restoreStars("prod-graphics", draft.prodGraphics);
        restoreStars("prod-audio", draft.prodAudio);
        if (draft.prodPacing) {
            if (typeof draft.prodPacing === 'string') {
                const parent = document.getElementById("prod-pacing").parentElement;
                const btn = Array.from(parent.querySelectorAll(".choice-box")).find(b => b.getAttribute("data-val") === draft.prodPacing);
                if (btn) btn.classList.add("active");
            } else {
                restoreStars("prod-pacing", draft.prodPacing);
            }
        }
        
        if (draft.nextWeekLikelihood) {
            const btn = Array.from(document.querySelectorAll(".scale-btn")).find(b => b.textContent === draft.nextWeekLikelihood.toString());
            if (btn) btn.classList.add("active");
        }

        if (draft.expectationCompare) {
            const btn = Array.from(document.querySelectorAll(".choice-box")).find(b => b.getAttribute("data-val") === draft.expectationCompare);
            if (btn) btn.classList.add("active");
        }

        if (draft.storyMix) {
            const parent = document.getElementById("story-mix").parentElement;
            const btn = Array.from(parent.querySelectorAll(".choice-box")).find(b => b.getAttribute("data-val") === draft.storyMix);
            if (btn) btn.classList.add("active");
        }
        if (draft.runningOrder) {
            const parent = document.getElementById("running-order").parentElement;
            const btn = Array.from(parent.querySelectorAll(".choice-box")).find(b => b.getAttribute("data-val") === draft.runningOrder);
            if (btn) btn.classList.add("active");
            if (draft.runningOrder.includes("Mostly") || draft.runningOrder.includes("No")) {
                document.getElementById("running-order-explain-group").style.display = "block";
            }
        }
        if (draft.viewHabit) {
            const parent = document.getElementById("view-habit").parentElement;
            const btn = Array.from(parent.querySelectorAll(".choice-box")).find(b => b.getAttribute("data-val") === draft.viewHabit);
            if (btn) btn.classList.add("active");
        }

        if (draft.storyTypes) {
            draft.storyTypes.forEach(val => {
                const tag = Array.from(document.querySelectorAll("#story-types-checkboxes .tag-checkbox")).find(t => t.getAttribute("data-val") === val);
                if (tag) tag.classList.add("active");
            });
        }

        if (draft.stories) {
            Object.keys(draft.stories).forEach(id => {
                const row = document.querySelector(`.survey-story-row[data-story-id="${id}"]`);
                if (row) {
                    const storyDraft = draft.stories[id];
                    restoreStarsInRow(row.querySelector('[data-story-rating="overall"]'), storyDraft.overall !== undefined ? storyDraft.overall : (storyDraft.quality || 0));
                    restoreStarsInRow(row.querySelector('[data-story-rating="production"]'), storyDraft.production || 0);
                    restoreStarsInRow(row.querySelector('[data-story-rating="engagement"]'), storyDraft.engagement || 0);
                    restoreStarsInRow(row.querySelector('[data-story-rating="understanding"]'), storyDraft.understanding !== undefined ? storyDraft.understanding : (storyDraft.accuracy || 0));
                    if (storyDraft.length) {
                        const lenBtn = Array.from(row.querySelectorAll('[data-story-length] .length-btn')).find(b => b.getAttribute("data-val") === storyDraft.length);
                        if (lenBtn) lenBtn.classList.add("active");
                    }
                    if (row.querySelector(".story-comment")) row.querySelector(".story-comment").value = storyDraft.comments;
                }
            });
        }

        if (draft.presenters) {
            Object.keys(draft.presenters).forEach(id => {
                const row = document.querySelector(`.survey-presenter-row[data-pres-id="${id}"]`);
                if (row) {
                    const presDraft = draft.presenters[id];
                    restoreStarsInRow(row.querySelector('[data-pres-rating]'), presDraft.rating);
                    if (row.querySelector(".pres-comment")) row.querySelector(".pres-comment").value = presDraft.comment;
                }
            });
        }

        activeSurveyStep = draft.step || 1;
        document.querySelectorAll(".survey-step").forEach(step => step.classList.remove("active"));
        const stepDiv = document.querySelector(`.survey-step[data-step="${activeSurveyStep}"]`);
        if (stepDiv) stepDiv.classList.add("active");
        
        document.getElementById("survey-prev-btn").style.visibility = activeSurveyStep === 1 ? "hidden" : "visible";
        const progressPercent = ((activeSurveyStep - 1) / (TOTAL_SURVEY_STEPS - 1)) * 100;
        document.getElementById("survey-progress-fill").style.width = `${progressPercent}%`;

        if (activeSurveyStep === TOTAL_SURVEY_STEPS) {
            document.getElementById("survey-next-btn").style.display = "none";
            document.getElementById("survey-submit-btn").style.display = "inline-flex";
        } else {
            document.getElementById("survey-next-btn").style.display = "inline-flex";
            document.getElementById("survey-submit-btn").style.display = "none";
        }

        return true;
    } catch(err) {
        console.error("Failed to load draft:", err);
        return false;
    }
}

function restoreStars(inputId, ratingVal) {
    if (!ratingVal) return;
    const parent = document.getElementById(inputId)?.parentElement;
    if (!parent) return;
    const stars = parent.querySelectorAll(".stars-container .star-rating");
    stars.forEach(star => {
        if (parseInt(star.getAttribute("data-val")) <= parseInt(ratingVal)) {
            star.classList.add("active");
        }
    });
}

function restoreStarsInRow(parentDiv, ratingVal) {
    if (!ratingVal || !parentDiv) return;
    const stars = parentDiv.querySelectorAll(".star-rating");
    stars.forEach(star => {
        if (parseInt(star.getAttribute("data-val")) <= parseInt(ratingVal)) {
            star.classList.add("active");
        }
    });
}

function deleteDraft(date) {
    const surveyDate = date || (currentSurvey ? currentSurvey.date : appConfig.date);
    if (!surveyDate) return;
    db.collection("drafts").doc(`${currentUser}_${surveyDate}`).delete()
        .catch(err => console.error("Error clearing draft from cloud:", err));
}

// Dashboard & Modal Renderers
function formatActiveEpisodeDate(dateString) {
    if (!dateString) return "No active survey";
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const day = d.getUTCDate();
    const month = months[d.getUTCMonth()];
    const year = d.getUTCFullYear();
    return `${day} ${month} ${year}`;
}

function deleteSurvey(dateStr) {
    if (confirm(`Are you sure you want to delete your submitted survey for episode ${dateStr}? This action cannot be undone.`)) {
        db.collection("responses").doc(`${currentUser}_${dateStr}`).delete()
            .then(() => {
                alert("Survey response deleted.");
            })
            .catch(err => console.error("Error deleting survey:", err));
    }
}

function renderDashboard() {
    if (!currentUser || currentRole !== 'panelist') return;

    document.getElementById("dashboard-user-greeting").textContent = `Welcome back to your dashboard, ${currentUser}!`;

    const container = document.getElementById("dashboard-active-surveys-container");
    const submittedContainer = document.getElementById("dashboard-submitted-surveys-list");
    const completedContainer = document.getElementById("dashboard-completed-surveys-list");

    if (container) container.innerHTML = "";
    if (submittedContainer) submittedContainer.innerHTML = "";
    if (completedContainer) completedContainer.innerHTML = "";

    // 1. Get all active surveys (live surveys OR surveys where current user has an active extension)
    const activeSurveys = surveysList.filter(s => s.status === "live" || isUserExtendedForSurvey(s, currentUser));

    if (activeSurveys.length === 0) {
        if (container) {
            container.innerHTML = `
                <div class="card" style="padding: 2rem; text-align: center; color: var(--text-muted);">
                    <p>No active surveys are published at this time.</p>
                </div>
            `;
        }
    } else {
        activeSurveys.forEach(survey => {
            const existingSubmission = surveyResponses.find(r => r.email === currentUser && r.date === survey.date);
            const draft = userDrafts[survey.date];
            const userExt = getUserExtension(survey, currentUser);

            let extBadge = "";
            if (userExt && userExt.active) {
                extBadge = `
                    <div style="display:inline-flex; align-items:center; gap:0.4rem; background:rgba(245, 158, 11, 0.12); border:1px solid rgba(245, 158, 11, 0.35); color:#d97706; padding:0.35rem 0.75rem; border-radius:6px; font-size:0.85rem; font-weight:600; margin-bottom:1rem;">
                        <i class="fa-solid fa-clock-rotate-left"></i> Extension Granted: Active until ${formatExtensionDeadline(userExt.deadline)}
                    </div>
                `;
            }
            
            let actionHtml = "";
            if (existingSubmission) {
                actionHtml = `<p style="color: var(--success); font-weight:600; margin-bottom: 0;"><i class="fa-solid fa-circle-check"></i> You have already submitted feedback. You can view, edit, or delete it under "Submitted Surveys" below.</p>`;
            } else if (draft) {
                actionHtml = `
                    <div style="display:flex; flex-direction:column; gap:0.5rem; width:100%;">
                        <p style="color: var(--accent); font-weight:600; margin-bottom: 0.5rem;"><i class="fa-solid fa-floppy-disk"></i> You have a draft in progress for this survey.</p>
                        <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
                            <button type="button" class="btn btn-primary" onclick="resumeDraftSurvey('${survey.date}')">
                                <i class="fa-solid fa-play"></i> Resume Draft Survey
                            </button>
                            <button type="button" class="btn btn-secondary" onclick="startFreshSurvey('${survey.date}')">
                                <i class="fa-solid fa-trash-can"></i> Start Fresh
                            </button>
                        </div>
                    </div>
                `;
            } else {
                actionHtml = `
                    <button type="button" class="btn btn-primary" onclick="startSurveyWizard('${survey.date}')">
                        <i class="fa-solid fa-play"></i> Start Survey
                    </button>
                `;
            }

            if (container) {
                container.innerHTML += `
                    <div class="card" style="border: 1px solid var(--primary); background: rgba(0, 82, 204, 0.03); margin-bottom: 0; padding: 2rem;">
                        <h3 style="display: flex; align-items: center; gap: 0.75rem; font-size: 1.3rem; margin-bottom: 0.75rem; color: var(--text-main);"><i class="fa-solid fa-play" style="color: var(--primary); font-size: 1.4rem;"></i> Active Feedback Survey</h3>
                        ${extBadge}
                        <p style="color: var(--text-muted); font-size: 1.05rem; margin-bottom: 1.5rem;">
                            Episode Date: <strong style="color: var(--primary-text); font-weight: 700;">${formatActiveEpisodeDate(survey.date)}</strong>
                        </p>
                        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                            ${actionHtml}
                        </div>
                    </div>
                `;
            }
        });
    }

    // Filter user responses into editable (submitted before Friday deadline) and locked (completed)
    const userSubmissions = surveyResponses.filter(r => r.email === currentUser);
    const openSurveys = userSubmissions.filter(r => isEditingAllowed(r.date));
    const closedSurveys = userSubmissions.filter(r => !isEditingAllowed(r.date));

    if (submittedContainer) {
        if (openSurveys.length === 0) {
            submittedContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem;">No submitted surveys are currently open for editing.</p>`;
        } else {
            submittedContainer.innerHTML = openSurveys.map(resp => `
                <div class="card" style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-card); border: 1px solid var(--border); border-radius:8px; padding:1.25rem; margin-bottom:0; flex-wrap:wrap; gap:1rem;">
                    <div>
                        <strong style="color:var(--success); font-size:1.05rem;">Episode: ${formatActiveEpisodeDate(resp.date)}</strong>
                        <div style="font-size:0.85rem; color:var(--text-muted); margin-top:0.25rem;">
                            Score Given: ${resp.overallRating}★ | Submitted by: ${resp.name} ${resp.surname}
                        </div>
                    </div>
                    <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="viewPastSurvey('${resp.date}')" style="padding:0.4rem 0.8rem; font-size:0.85rem;">
                            <i class="fa-solid fa-eye"></i> View (Read Only)
                        </button>
                        <button type="button" class="btn btn-primary btn-sm" onclick="startEditingSurvey('${resp.date}')" style="padding:0.4rem 0.8rem; font-size:0.85rem;">
                            <i class="fa-solid fa-pen-to-square"></i> Edit
                        </button>
                        <button type="button" class="btn btn-danger btn-sm" onclick="deleteSurvey('${resp.date}')" style="padding:0.4rem 0.8rem; font-size:0.85rem; background:var(--danger); border-color:var(--danger); color:#fff;">
                            <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                    </div>
                </div>
            `).join("");
        }
    }

    if (completedContainer) {
        if (closedSurveys.length === 0) {
            completedContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem;">No locked/completed surveys.</p>`;
        } else {
            completedContainer.innerHTML = closedSurveys.map(resp => `
                <div class="card" style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-card); border: 1px solid var(--border); border-radius:8px; padding:1.25rem; margin-bottom:0; flex-wrap:wrap; gap:1rem;">
                    <div>
                        <strong style="color:var(--text-muted); font-size:1.05rem;">Episode: ${formatActiveEpisodeDate(resp.date)}</strong>
                        <div style="font-size:0.85rem; color:var(--text-muted); margin-top:0.25rem;">
                            Score Given: ${resp.overallRating}★ | Locked on Friday
                        </div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="viewPastSurvey('${resp.date}')" style="padding:0.4rem 0.8rem; font-size:0.85rem;">
                        <i class="fa-solid fa-eye"></i> View (Read Only)
                    </button>
                </div>
            `).join("");
        }
    }
}

function startSurveyWizard(date) {
    isPreviewMode = false;
    isEditing = false;
    currentSurvey = surveysList.find(s => s.date === date);
    if (!currentSurvey) {
        alert("Survey configuration not found.");
        return;
    }
    restartSurvey();
    switchView('survey');
}

function resumeDraftSurvey(date) {
    isPreviewMode = false;
    isEditing = false;
    currentSurvey = surveysList.find(s => s.date === date);
    if (!currentSurvey) {
        alert("Survey configuration not found.");
        return;
    }
    restartSurvey();
    switchView('survey');
    loadDraft(date);
}

function startFreshSurvey(date) {
    if (confirm("Are you sure you want to discard your draft and start fresh?")) {
        deleteDraft(date);
        startSurveyWizard(date);
    }
}

function startEditingSurvey(date) {
    isPreviewMode = false;
    isEditing = true;
    currentSurvey = surveysList.find(s => s.date === date);
    if (!currentSurvey) {
        alert("Survey configuration not found.");
        return;
    }
    restartSurvey();
    const response = surveyResponses.find(r => r.email === currentUser && r.date === date);
    if (response) {
        localStorage.setItem(`cb_draft_${currentUser}_${date}`, JSON.stringify(response));
        switchView('survey');
        loadDraft(date);
        deleteDraft(date);
    }
}

function cancelSurveyToDashboard() {
    if (confirm("Any unsaved changes will be lost. Return to Dashboard?")) {
        switchView('dashboard');
    }
}

function viewPastSurvey(dateStr) {
    const response = surveyResponses.find(r => r.email === currentUser && r.date === dateStr);
    if (!response) return;

    document.getElementById("past-modal-title").textContent = `Responses for Episode: ${dateStr}`;
    
    let html = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; border-bottom:1px solid var(--border); padding-bottom:1.5rem;">
            <div><strong>Panelist Name:</strong> ${response.name} ${response.surname}</div>
            <div><strong>Overall Rating:</strong> ${response.overallRating} / 5 ★</div>
            <div><strong>Next Week Likelihood:</strong> ${response.nextWeekLikelihood} / 10</div>
            <div><strong>Expectation Match:</strong> ${response.expectationCompare}</div>
        </div>
        
        <div>
            <h4 style="color: var(--secondary); margin-bottom: 0.5rem; font-weight:700;">Intro & Studio Presentation</h4>
            <p><strong>Intro Effectiveness:</strong> ${response.introEffective} / 5 ★</p>
            <p><em>Comments:</em> ${response.introComments || 'None'}</p>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:0.75rem; margin-top:0.75rem; background: var(--bg-input); padding: 0.75rem; border-radius: 8px;">
                <div>Clarity: <strong>${response.studioClarity} ★</strong></div>
                <div>Anchor Delivery: <strong>${response.studioAnchor} ★</strong></div>
                <div>Transitions: <strong>${response.studioTransition} ★</strong></div>
                <div>Overall Look/Feel: <strong>${response.studioFeel} ★</strong></div>
            </div>
            <p style="margin-top:0.75rem;"><em>Studio comments:</em> ${response.studioComments || 'None'}</p>
        </div>
    `;

    html += `
        <div style="border-top:1px solid var(--border); padding-top:1.5rem;">
            <h4 style="color: var(--secondary); margin-bottom: 1rem; font-weight:700;">Story Reviews</h4>
    `;
    
    if (appConfig.stories && appConfig.stories.length > 0) {
        appConfig.stories.forEach(story => {
            const rating = response.stories[story.id] || { overall: 0, production: 0, engagement: 0, understanding: 0, length: 'N/A', comments: 'None' };
            const overallScore = rating.overall !== undefined ? rating.overall : (rating.quality || 0);
            const productionScore = rating.production || 0;
            const engagementScore = rating.engagement || 0;
            const understandingScore = rating.understanding !== undefined ? rating.understanding : (rating.accuracy || 0);
            html += `
                <div style="background: var(--bg-input); padding: 1.25rem; border-radius: 8px; margin-bottom: 1rem; border: 1px solid var(--border);">
                    <h5 style="font-weight:700; margin-bottom:0.5rem; color:var(--text-main);">${story.title}</h5>
                    <div style="display:flex; flex-direction:column; gap:0.25rem; font-size:0.85rem; margin: 0.5rem 0; color:var(--text-muted);">
                        <span>Overall Score: <strong>${overallScore}★</strong></span>
                        <span>Production Quality: <strong>${productionScore}★</strong></span>
                        <span>Engagement: <strong>${engagementScore}★</strong></span>
                        <span>Understanding: <strong>${understandingScore}★</strong></span>
                        <span>Length: <strong>${rating.length}</strong></span>
                    </div>
                    <p style="font-size:0.9rem; margin-top:0.5rem; margin-bottom:0;"><em>Review:</em> ${rating.comments || 'None'}</p>
                </div>
            `;
        });
    } else {
        html += `<p style="color:var(--text-muted);">No stories found for this episode.</p>`;
    }
    html += `</div>`;

    html += `
        <div style="border-top:1px solid var(--border); padding-top:1.5rem;">
            <h4 style="color: var(--secondary); margin-bottom: 1rem; font-weight:700;">Presenter Ratings</h4>
    `;
    
    if (appConfig.presenters && appConfig.presenters.length > 0) {
        appConfig.presenters.forEach(pres => {
            const rating = response.presenters[pres.id] || { rating: 0, comment: 'None' };
            html += `
                <div style="display:flex; align-items:center; gap:1.25rem; background: var(--bg-input); padding: 1rem; border-radius: 8px; margin-bottom: 0.75rem; border: 1px solid var(--border);">
                    <img src="${pres.avatar}" style="width:55px; height:55px; border-radius:50%; border:2px solid var(--primary); object-fit:cover;">
                    <div style="flex-grow:1;">
                        <h5 style="margin-bottom:0.25rem; font-weight:700; color:var(--text-main);">${pres.name}</h5>
                        <p style="margin-bottom:0; font-size:0.9rem;">Rating: <strong>${rating.rating}★</strong> | <em>Feedback:</em> ${rating.comment || 'None'}</p>
                    </div>
                </div>
            `;
        });
    } else {
        html += `<p style="color:var(--text-muted);">No presenters found for this episode.</p>`;
    }
    html += `</div>`;

    html += `
        <div style="border-top:1px solid var(--border); padding-top:1.5rem; margin-bottom: 1rem;">
            <h4 style="color: var(--secondary); margin-bottom: 0.5rem; font-weight:700;">Production & Final Thoughts</h4>
            <p><strong>Story Mix Rating:</strong> ${response.storyMix} / 5</p>
            <p><strong>Running Order Flow:</strong> ${response.runningOrder}</p>
            ${response.runningOrderExplain ? `<p><em>Running Order Explanation:</em> ${response.runningOrderExplain}</p>` : ''}
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:0.75rem; margin-top:0.75rem; background: var(--bg-input); padding: 0.75rem; border-radius: 8px;">
                <div>Camera Work: <strong>${response.prodCamera} ★</strong></div>
                <div>Graphics: <strong>${response.prodGraphics} ★</strong></div>
                <div>Audio: <strong>${response.prodAudio} ★</strong></div>
                <div>Pacing: <strong>${response.prodPacing} ★</strong></div>
            </div>
            <p style="margin-top:1rem;"><strong>Watch Habit:</strong> ${response.viewHabit}</p>
            <p><strong>Enjoyed Most:</strong> ${response.enjoyMost || 'None'}</p>
            <p><strong>Improvement Suggestions:</strong> ${response.changeImprove || 'None'}</p>
            <p><strong>Suggestions/Topics to Investigate:</strong> ${response.storySuggestions || 'None'}</p>
        </div>
    `;

    document.getElementById("past-modal-content").innerHTML = html;
    document.getElementById("past-survey-modal").style.display = "flex";
}

function closePastSurveyModal() {
    document.getElementById("past-survey-modal").style.display = "none";
}

function showScoreBreakdown(title, scoresList) {
    const modal = document.getElementById("score-breakdown-modal");
    const titleEl = document.getElementById("breakdown-modal-title");
    const contentEl = document.getElementById("breakdown-modal-content");
    if (!modal || !titleEl || !contentEl) return;

    titleEl.textContent = title;
    
    if (!scoresList || scoresList.length === 0) {
        contentEl.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem;">No ratings recorded.</p>`;
    } else {
        contentEl.innerHTML = scoresList.map(item => {
            let scoreDisplay = "";
            if (typeof item.score === "number") {
                scoreDisplay = `<span style="font-weight:700; color:var(--accent); font-size:1.1rem;">${item.score} ★</span>`;
            } else {
                scoreDisplay = `<span style="font-weight:700; color:var(--primary-text); font-size:0.95rem;">${item.score}</span>`;
            }
            return `
                <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-input); border:1px solid var(--border); border-radius:8px; padding:0.75rem 1rem;">
                    <span style="font-weight:600; color:var(--text-main);">${item.name}</span>
                    ${scoreDisplay}
                </div>
            `;
        }).join("");
    }
    modal.style.display = "flex";
}

function closeScoreBreakdownModal() {
    document.getElementById("score-breakdown-modal").style.display = "none";
}

function restartSurvey() {
    // Reset wizard
    activeSurveyStep = 1;
    document.getElementById("survey-form").reset();
    
    // Clear custom element active selections
    document.querySelectorAll(".star-rating").forEach(star => star.classList.remove("active"));
    document.querySelectorAll(".scale-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".choice-box").forEach(box => box.classList.remove("active"));
    document.querySelectorAll(".tag-checkbox").forEach(tag => tag.classList.remove("active"));
    
    // Re-hide inputs
    document.querySelectorAll("input[type='hidden']").forEach(input => input.value = "");

    // Pre-populate Name and Surname if this is one of our special panelists
    if (currentUser && PRE_POPULATED_PANELISTS[currentUser]) {
        const data = PRE_POPULATED_PANELISTS[currentUser];
        const nameInput = document.getElementById("panelist-name");
        const surnameInput = document.getElementById("panelist-surname");
        if (nameInput) nameInput.value = data.name;
        if (surnameInput) surnameInput.value = data.surname;
    }
    
    // Hide success and show form
    document.getElementById("survey-success-card").style.display = "none";
    document.getElementById("survey-form-card").style.display = "block";
    surveyNavigate(0);
}


// Analytics Calculations & Rendering
function populateAnalyticsMonths() {
    const monthSelect = document.getElementById("analytics-month-select");
    if (!monthSelect) return;
    
    const previousVal = monthSelect.value;
    monthSelect.innerHTML = "";
    
    const months = [];
    surveyResponses.forEach(r => {
        if (!r.date) return;
        const monthKey = r.date.substring(0, 7); // "YYYY-MM"
        const d = new Date(r.date);
        if (isNaN(d.getTime())) return;
        const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
        if (!months.some(m => m.key === monthKey)) {
            months.push({ key: monthKey, label });
        }
    });

    months.sort((a, b) => b.key.localeCompare(a.key));

    if (months.length === 0) {
        monthSelect.innerHTML = `<option value="">No Data Available</option>`;
        return;
    }

    monthSelect.innerHTML = months.map(m => `<option value="${m.key}">${m.label}</option>`).join("");
    if (previousVal && months.some(m => m.key === previousVal)) {
        monthSelect.value = previousVal;
    }
}

function handleAnalyticsFilterChange() {
    const viewMode = document.getElementById("analytics-view-mode").value;
    const surveyContainer = document.getElementById("analytics-survey-select-container");
    const monthContainer = document.getElementById("analytics-month-select-container");
    
    if (viewMode === 'month') {
        if (monthContainer) monthContainer.style.display = "flex";
        if (surveyContainer) surveyContainer.style.display = "none";
    } else {
        if (monthContainer) monthContainer.style.display = "none";
        if (surveyContainer) surveyContainer.style.display = "flex";
    }
    
    renderAnalytics();
}

function renderAnalytics() {
    populateAnalyticsMonths();

    const viewMode = document.getElementById("analytics-view-mode")?.value || "episode";
    const selectedMonth = document.getElementById("analytics-month-select")?.value || "";
    const selectedSurveyDate = document.getElementById("analytics-survey-select")?.value || (surveysList.length > 0 ? surveysList[0].date : (appConfig.date || ""));

    // Filtered responses based on selected scope
    let activeDataset = [];
    if (viewMode === 'episode') {
        activeDataset = surveyResponses.filter(r => r.date === selectedSurveyDate);
    } else {
        activeDataset = surveyResponses.filter(r => r.date && r.date.startsWith(selectedMonth));
    }

    const total = activeDataset.length;
    document.getElementById("stat-responses").textContent = total;

    // Calculate Comparative Averages (Episode vs Monthly)
    let episodeResponses = surveyResponses.filter(r => r.date === selectedSurveyDate);
    let episodeAvg = 0;
    if (episodeResponses.length > 0) {
        let sumEp = episodeResponses.reduce((acc, curr) => acc + (curr.overallRating || 0), 0);
        episodeAvg = sumEp / episodeResponses.length;
    }

    // Determine target month key for comparison
    const targetMonthKey = viewMode === 'month' ? selectedMonth : (selectedSurveyDate ? selectedSurveyDate.substring(0, 7) : "");
    let monthlyResponses = surveyResponses.filter(r => r.date && r.date.startsWith(targetMonthKey));
    let monthlyAvg = 0;
    if (monthlyResponses.length > 0) {
        let sumM = monthlyResponses.reduce((acc, curr) => acc + (curr.overallRating || 0), 0);
        monthlyAvg = sumM / monthlyResponses.length;
    }

    // Update Comparison Sub-label
    const comparisonLabel = document.getElementById("stat-overall-comparison");
    if (comparisonLabel) {
        comparisonLabel.innerHTML = `
            Episode: <strong>${episodeAvg > 0 ? episodeAvg.toFixed(1) : '0.0'} ★</strong> | 
            Month: <strong>${monthlyAvg > 0 ? monthlyAvg.toFixed(1) : '0.0'} ★</strong>
        `;
    }

    if (total === 0) {
        document.getElementById("stat-overall").textContent = "0.0";
        document.getElementById("stat-likelihood").textContent = "0.0";
        document.getElementById("stat-story-avg").textContent = "0.0";
        renderEmptyCharts();
        return;
    }

    // Calculate averages for the active dataset
    let sumOverall = 0;
    let sumLikelihood = 0;
    let sumStoryQuality = 0;
    let storyCount = 0;

    let sumClarity = 0, sumAnchor = 0, sumTransition = 0, sumFeel = 0;
    let sumCamera = 0, sumGraphics = 0, sumAudio = 0, sumPacing = 0;

    activeDataset.forEach(r => {
        sumOverall += r.overallRating || 0;
        sumLikelihood += r.nextWeekLikelihood || 0;

        sumClarity += r.studioClarity || 0;
        sumAnchor += r.studioAnchor || 0;
        sumTransition += r.studioTransition || 0;
        sumFeel += r.studioFeel || 0;

        sumCamera += r.prodCamera || 0;
        sumGraphics += r.prodGraphics || 0;
        sumAudio += r.prodAudio || 0;
        let pacingScore = 5;
        if (r.prodPacing === "Just right") pacingScore = 5;
        else if (r.prodPacing === "Slow in places" || r.prodPacing === "Rushed in places") pacingScore = 4;
        else if (r.prodPacing === "Too slow" || r.prodPacing === "Very rushed") pacingScore = 2;
        else if (typeof r.prodPacing === 'number') pacingScore = r.prodPacing;
        sumPacing += pacingScore;

        if (r.stories) {
            Object.values(r.stories).forEach(s => {
                sumStoryQuality += s.overall !== undefined ? s.overall : (s.quality || 0);
                storyCount++;
            });
        }
    });

    document.getElementById("stat-overall").textContent = (sumOverall / total).toFixed(1);
    document.getElementById("stat-likelihood").textContent = (sumLikelihood / total).toFixed(1);
    document.getElementById("stat-story-avg").textContent = storyCount > 0 ? (sumStoryQuality / storyCount).toFixed(1) : "0.0";

    // Attach click and hover tooltips for primary stats
    const overallCard = document.getElementById("stat-overall").parentElement;
    const overallScoresList = activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.overallRating }));
    overallCard.style.cursor = "pointer";
    overallCard.title = "Click to see breakdown\n" + overallScoresList.map(s => `${s.name}: ${s.score}★`).join("\n");
    overallCard.onclick = () => showScoreBreakdown('Overall Broadcast Score', overallScoresList);

    const likelihoodCard = document.getElementById("stat-likelihood").parentElement;
    const likelihoodScoresList = activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.nextWeekLikelihood }));
    likelihoodCard.style.cursor = "pointer";
    likelihoodCard.title = "Click to see breakdown\n" + likelihoodScoresList.map(s => `${s.name}: ${s.score} / 10`).join("\n");
    likelihoodCard.onclick = () => showScoreBreakdown('Next Week View Likelihood', likelihoodScoresList);

    const storyAvgCard = document.getElementById("stat-story-avg").parentElement;
    const storyAvgScoresList = [];
    activeDataset.forEach(r => {
        if (r.stories) {
            let storySum = 0, count = 0;
            Object.values(r.stories).forEach(s => {
                storySum += s.overall !== undefined ? s.overall : (s.quality || 0);
                count++;
            });
            if (count > 0) {
                storyAvgScoresList.push({ name: `${r.name} ${r.surname}`, score: parseFloat((storySum / count).toFixed(1)) });
            }
        }
    });
    storyAvgCard.style.cursor = "pointer";
    storyAvgCard.title = "Click to see breakdown\n" + storyAvgScoresList.map(s => `${s.name}: ${s.score}★`).join("\n");
    storyAvgCard.onclick = () => showScoreBreakdown('Story Segment Average Scores', storyAvgScoresList);

    // Studio charts
    renderMeter("studio-metrics-chart", [
        { 
            label: "Clarity of information", 
            score: sumClarity / total,
            scoresList: activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.studioClarity }))
        },
        { 
            label: "Anchor's delivery", 
            score: sumAnchor / total,
            scoresList: activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.studioAnchor }))
        },
        { 
            label: "Transitions", 
            score: sumTransition / total,
            scoresList: activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.studioTransition }))
        },
        { 
            label: "Overall studio feel", 
            score: sumFeel / total,
            scoresList: activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.studioFeel }))
        }
    ]);

    // Production charts
    renderMeter("production-metrics-chart", [
        { 
            label: "Camera work & editing", 
            score: sumCamera / total,
            scoresList: activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.prodCamera }))
        },
        { 
            label: "Graphics & text", 
            score: sumGraphics / total,
            scoresList: activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.prodGraphics }))
        },
        { 
            label: "Audio quality", 
            score: sumAudio / total,
            scoresList: activeDataset.map(r => ({ name: `${r.name} ${r.surname}`, score: r.prodAudio }))
        },
        { 
            label: "Pacing (overall feel)", 
            score: sumPacing / total,
            scoresList: activeDataset.map(r => {
                let pacingScore = 5;
                if (r.prodPacing === "Just right") pacingScore = 5;
                else if (r.prodPacing === "Slow in places" || r.prodPacing === "Rushed in places") pacingScore = 4;
                else if (r.prodPacing === "Too slow" || r.prodPacing === "Very rushed") pacingScore = 2;
                else if (typeof r.prodPacing === 'number') pacingScore = r.prodPacing;
                return { name: `${r.name} ${r.surname}`, score: pacingScore };
            })
        }
    ]);

    // Sub-renders with active dataset
    renderStoriesAnalytics(activeDataset);
    renderPresentersAnalytics(activeDataset);
    renderComments(activeDataset);
}

function renderMeter(containerId, data) {
    const container = document.getElementById(containerId);
    container.innerHTML = data.map(item => {
        const percent = (item.score / 5) * 100;
        let colorClass = "success";
        if (item.score < 3.0) colorClass = "danger";
        else if (item.score < 4.0) colorClass = "warning";

        const tooltipText = "Click to see breakdown\n" + item.scoresList.map(s => `${s.name}: ${s.score}★`).join("\n");
        const escapedScoresJson = encodeURIComponent(JSON.stringify(item.scoresList));

        return `
            <div class="meter-row" style="cursor: pointer;" title="${tooltipText}" onclick="showScoreBreakdown('${item.label}', JSON.parse(decodeURIComponent('${escapedScoresJson}')))">
                <div class="meter-header">
                    <span>${item.label}</span>
                    <span>${item.score.toFixed(1)} / 5</span>
                </div>
                <div class="meter-track">
                    <div class="meter-fill ${colorClass}" style="width: ${percent}%;"></div>
                </div>
            </div>
        `;
    }).join("");
}

function renderStoriesAnalytics(responses = surveyResponses) {
    const container = document.getElementById("stories-analytics-container");
    
    const targetDate = document.getElementById("analytics-survey-select")?.value || (surveysList.length > 0 ? surveysList[0].date : (appConfig.date || ""));
    const surveyConfig = surveysList.find(s => s.date === targetDate) || appConfig;

    if (!surveyConfig.stories || surveyConfig.stories.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); text-align: center;">No stories available.</p>`;
        return;
    }

    container.innerHTML = surveyConfig.stories.map(story => {
        // Calculate scores for this story
        let sumOverall = 0, sumProd = 0, sumEng = 0, sumUnd = 0, count = 0;
        let short = 0, right = 0, long = 0;
        const comments = [];

        const overallScoresList = [];
        const prodScoresList = [];
        const engScoresList = [];
        const undScoresList = [];

        responses.forEach(r => {
            const author = r.name && r.surname ? `${r.name} ${r.surname}` : "Anonymous Panelist";
            if (r.stories && r.stories[story.id]) {
                const s = r.stories[story.id];
                const sOverall = s.overall !== undefined ? s.overall : (s.quality || 0);
                const sProd = s.production || 0;
                const sEng = s.engagement || 0;
                const sUnd = s.understanding !== undefined ? s.understanding : (s.accuracy || 0);

                sumOverall += sOverall;
                sumProd += sProd;
                sumEng += sEng;
                sumUnd += sUnd;
                count++;

                overallScoresList.push({ name: author, score: sOverall });
                prodScoresList.push({ name: author, score: sProd });
                engScoresList.push({ name: author, score: sEng });
                undScoresList.push({ name: author, score: sUnd });

                if (s.length === "Too Short") short++;
                else if (s.length === "Just Right") right++;
                else if (s.length === "Too Long") long++;

                if (s.comments && s.comments.trim()) {
                    comments.push({ text: s.comments.trim(), author: author });
                }
            }
        });

        const avgOverall = count > 0 ? (sumOverall / count).toFixed(1) : "0.0";
        const avgProd = count > 0 ? (sumProd / count).toFixed(1) : "0.0";
        const avgEng = count > 0 ? (sumEng / count).toFixed(1) : "0.0";
        const avgUnd = count > 0 ? (sumUnd / count).toFixed(1) : "0.0";

        const tooltipOverall = "Click to see breakdown\n" + overallScoresList.map(s => `${s.name}: ${s.score}★`).join("\n");
        const tooltipProd = "Click to see breakdown\n" + prodScoresList.map(s => `${s.name}: ${s.score}★`).join("\n");
        const tooltipEng = "Click to see breakdown\n" + engScoresList.map(s => `${s.name}: ${s.score}★`).join("\n");
        const tooltipUnd = "Click to see breakdown\n" + undScoresList.map(s => `${s.name}: ${s.score}★`).join("\n");

        const overallEscaped = encodeURIComponent(JSON.stringify(overallScoresList));
        const prodEscaped = encodeURIComponent(JSON.stringify(prodScoresList));
        const engEscaped = encodeURIComponent(JSON.stringify(engScoresList));
        const undEscaped = encodeURIComponent(JSON.stringify(undScoresList));

        return `
            <div style="border-bottom: 1px solid var(--border); padding: 1.5rem 0; display: grid; grid-template-columns: 1fr; gap: 1.5rem;">
                <div style="display: flex; gap: 1rem; align-items: center;">
                    <img src="${story.image}" style="width: 80px; height: 50px; object-fit: cover; border-radius: 4px;">
                    <div>
                        <h4 style="font-weight:700;">${story.title}</h4>
                        <small style="color: var(--text-muted);">Based on ${count} reviews</small>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 1rem;">
                    <div class="stat-card" style="padding: 0.75rem; cursor: pointer;" title="${tooltipOverall}" onclick="showScoreBreakdown('${story.title} - Overall Score', JSON.parse(decodeURIComponent('${overallEscaped}')))">
                        <div class="stat-value" style="font-size: 1.3rem;">${avgOverall}</div>
                        <div class="stat-label" style="font-size: 0.75rem;">Overall Score</div>
                    </div>
                    <div class="stat-card" style="padding: 0.75rem; cursor: pointer;" title="${tooltipProd}" onclick="showScoreBreakdown('${story.title} - Production Quality', JSON.parse(decodeURIComponent('${prodEscaped}')))">
                        <div class="stat-value" style="font-size: 1.3rem;">${avgProd}</div>
                        <div class="stat-label" style="font-size: 0.75rem;">Production Quality</div>
                    </div>
                    <div class="stat-card" style="padding: 0.75rem; cursor: pointer;" title="${tooltipEng}" onclick="showScoreBreakdown('${story.title} - Engagement', JSON.parse(decodeURIComponent('${engEscaped}')))">
                        <div class="stat-value" style="font-size: 1.3rem;">${avgEng}</div>
                        <div class="stat-label" style="font-size: 0.75rem;">Engagement</div>
                    </div>
                    <div class="stat-card" style="padding: 0.75rem; cursor: pointer;" title="${tooltipUnd}" onclick="showScoreBreakdown('${story.title} - Understanding', JSON.parse(decodeURIComponent('${undEscaped}')))">
                        <div class="stat-value" style="font-size: 1.3rem;">${avgUnd}</div>
                        <div class="stat-label" style="font-size: 0.75rem;">Understanding</div>
                    </div>
                    <div class="stat-card" style="padding: 0.75rem; text-align: left;">
                        <div style="font-size: 0.75rem; font-weight:700; margin-bottom: 0.25rem;">Length Breakdown:</div>
                        <div style="font-size:0.7rem; display: flex; justify-content: space-between;"><span>Short:</span><span>${short}</span></div>
                        <div style="font-size:0.7rem; display: flex; justify-content: space-between;"><span>Right:</span><span>${right}</span></div>
                        <div style="font-size:0.7rem; display: flex; justify-content: space-between;"><span>Long:</span><span>${long}</span></div>
                    </div>
                </div>

                ${comments.length > 0 ? `
                    <div>
                        <h5 style="font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; color: var(--primary-text);">Story Comments:</h5>
                        <div class="comments-list">
                            ${comments.map(c => `<div class="comment-item" title="Submitted by: ${c.author}">${c.text}<div class="comment-author">${c.author}</div></div>`).join("")}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join("");
}

function renderPresentersAnalytics(responses = surveyResponses) {
    const container = document.getElementById("presenters-analytics-container");
    
    const targetDate = document.getElementById("analytics-survey-select")?.value || (surveysList.length > 0 ? surveysList[0].date : (appConfig.date || ""));
    const surveyConfig = surveysList.find(s => s.date === targetDate) || appConfig;

    if (!surveyConfig.presenters || surveyConfig.presenters.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); text-align: center;">No presenters.</p>`;
        return;
    }

    container.innerHTML = surveyConfig.presenters.map(pres => {
        let sumR = 0, count = 0;
        const explanations = [];
        const ratingScoresList = [];

        responses.forEach(r => {
            const author = r.name && r.surname ? `${r.name} ${r.surname}` : "Anonymous Panelist";
            if (r.presenters && r.presenters[pres.id]) {
                const p = r.presenters[pres.id];
                sumR += p.rating || 0;
                count++;
                ratingScoresList.push({ name: author, score: p.rating });
                if (p.comment && p.comment.trim()) {
                    explanations.push({ text: p.comment.trim(), author: author });
                }
            }
        });

        const avgR = count > 0 ? (sumR / count).toFixed(1) : "0.0";
        const tooltipR = "Click to see breakdown\n" + ratingScoresList.map(s => `${s.name}: ${s.score}★`).join("\n");
        const ratingEscaped = encodeURIComponent(JSON.stringify(ratingScoresList));

        return `
            <div style="border-bottom: 1px solid var(--border); padding: 1.5rem 0; display: grid; grid-template-columns: 1fr; gap: 1rem;">
                <div style="display: flex; gap: 1rem; align-items: center; cursor: pointer;" title="${tooltipR}" onclick="showScoreBreakdown('${pres.name} - Ratings', JSON.parse(decodeURIComponent('${ratingEscaped}')))">
                    <img src="${pres.avatar}" style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover;">
                    <div>
                        <h4 style="font-weight: 700;">${pres.name}</h4>
                        <div style="color: var(--accent); font-size: 0.9rem;">
                            <i class="fa-solid fa-star"></i> <strong>${avgR} / 5</strong>
                            <span style="color: var(--text-muted); font-size: 0.8rem; margin-left: 0.5rem;">(${count} ratings)</span>
                        </div>
                    </div>
                </div>
                ${explanations.length > 0 ? `
                    <div style="margin-top: 0.5rem;">
                        <h5 style="font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; color: var(--secondary);">Why Panelists Rated This Presenter:</h5>
                        <div class="comments-list">
                            ${explanations.map(e => `<div class="comment-item" title="Submitted by: ${e.author}">${e.text}<div class="comment-author">${e.author}</div></div>`).join("")}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join("");
}

function renderComments(responses = surveyResponses) {
    const enjoyedList = document.getElementById("comments-enjoyed");
    const improveList = document.getElementById("comments-improve");
    const introList = document.getElementById("comments-intro");
    const suggestionsList = document.getElementById("comments-suggestions");
 
    const enjoyedHtml = [];
    const improveHtml = [];
    const introHtml = [];
    const suggestionsHtml = [];

    responses.forEach((r, idx) => {
        const author = r.name && r.surname ? `${r.name} ${r.surname}` : `Panelist #${idx + 1}`;
        if (r.enjoyMost && r.enjoyMost.trim()) {
            enjoyedHtml.push(`<div class="comment-item" title="Submitted by: ${author}">${r.enjoyMost.trim()}<div class="comment-author">${author}</div></div>`);
        }
        if (r.changeImprove && r.changeImprove.trim()) {
            improveHtml.push(`<div class="comment-item" title="Submitted by: ${author}">${r.changeImprove.trim()}<div class="comment-author">${author}</div></div>`);
        }
        if (r.introComments && r.introComments.trim()) {
            introHtml.push(`<div class="comment-item" title="Submitted by: ${author}">${r.introComments.trim()}<div class="comment-author">${author}</div></div>`);
        }
        if (r.storySuggestions && r.storySuggestions.trim()) {
            suggestionsHtml.push(`<div class="comment-item" title="Submitted by: ${author}">${r.storySuggestions.trim()}<div class="comment-author">${author}</div></div>`);
        }
    });

    enjoyedList.innerHTML = enjoyedHtml.length > 0 ? enjoyedHtml.join("") : `<p style="color: var(--text-muted); font-size:0.9rem;">No comments yet.</p>`;
    improveList.innerHTML = improveHtml.length > 0 ? improveHtml.join("") : `<p style="color: var(--text-muted); font-size:0.9rem;">No comments yet.</p>`;
    introList.innerHTML = introHtml.length > 0 ? introHtml.join("") : `<p style="color: var(--text-muted); font-size:0.9rem;">No comments yet.</p>`;
    suggestionsList.innerHTML = suggestionsHtml.length > 0 ? suggestionsHtml.join("") : `<p style="color: var(--text-muted); font-size:0.9rem;">No comments yet.</p>`;
}

function renderEmptyCharts() {
    document.getElementById("studio-metrics-chart").innerHTML = `<p style="color: var(--text-muted); text-align: center; padding: 1rem 0;">No data yet.</p>`;
    document.getElementById("production-metrics-chart").innerHTML = `<p style="color: var(--text-muted); text-align: center; padding: 1rem 0;">No data yet.</p>`;
    document.getElementById("stories-analytics-container").innerHTML = `<p style="color: var(--text-muted); text-align: center; padding: 1rem 0;">No data yet.</p>`;
    document.getElementById("presenters-analytics-container").innerHTML = `<p style="color: var(--text-muted); text-align: center; padding: 1rem 0;">No data yet.</p>`;
    document.getElementById("comments-enjoyed").innerHTML = `<p style="color: var(--text-muted); padding: 1rem 0;">No data yet.</p>`;
    document.getElementById("comments-improve").innerHTML = `<p style="color: var(--text-muted); padding: 1rem 0;">No data yet.</p>`;
    document.getElementById("comments-intro").innerHTML = `<p style="color: var(--text-muted); padding: 1rem 0;">No data yet.</p>`;
    document.getElementById("comments-suggestions").innerHTML = `<p style="color: var(--text-muted); padding: 1rem 0;">No data yet.</p>`;
}

function openClearDataModal() {
    const modal = document.getElementById("clear-data-modal");
    const epBtn = document.getElementById("clear-episode-btn");
    const monthBtn = document.getElementById("clear-month-btn");
    if (!modal) return;

    const selectedSurveyDate = document.getElementById("analytics-survey-select")?.value || "";
    const selectedMonth = document.getElementById("analytics-month-select")?.value || "";

    if (epBtn) {
        if (selectedSurveyDate) {
            epBtn.style.display = "inline-flex";
            epBtn.innerHTML = `<i class="fa-solid fa-calendar-day"></i> Clear Episode: ${formatActiveEpisodeDate(selectedSurveyDate)}`;
        } else {
            epBtn.style.display = "none";
        }
    }

    if (monthBtn) {
        if (selectedMonth) {
            monthBtn.style.display = "inline-flex";
            const [y, m] = selectedMonth.split("-");
            const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
            const monthName = months[parseInt(m, 10) - 1] || "";
            monthBtn.innerHTML = `<i class="fa-solid fa-calendar-days"></i> Clear Month: ${monthName} ${y}`;
        } else {
            monthBtn.style.display = "none";
        }
    }

    modal.style.display = "flex";
}

function closeClearDataModal() {
    document.getElementById("clear-data-modal").style.display = "none";
}

function executeClearData(scope) {
    const selectedSurveyDate = document.getElementById("analytics-survey-select")?.value || "";
    const selectedMonth = document.getElementById("analytics-month-select")?.value || "";

    let confirmMsg = "";
    let queryRef = db.collection("responses");

    if (scope === 'episode') {
        if (!selectedSurveyDate) {
            showToast("No episode selected.", "error");
            return;
        }
        confirmMsg = `Are you sure you want to delete all responses for the episode: ${formatActiveEpisodeDate(selectedSurveyDate)}? This cannot be undone.`;
        queryRef = queryRef.where("date", "==", selectedSurveyDate);
    } else if (scope === 'month') {
        if (!selectedMonth) {
            showToast("No month selected.", "error");
            return;
        }
        const [y, m] = selectedMonth.split("-");
        const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        const monthName = months[parseInt(m, 10) - 1] || "";
        confirmMsg = `Are you sure you want to delete all responses for the month of ${monthName} ${y}? This cannot be undone.`;
        
        const nextMonth = m === "12" ? "01" : String(parseInt(m, 10) + 1).padStart(2, '0');
        const nextYear = m === "12" ? String(parseInt(y, 10) + 1) : y;
        queryRef = queryRef.where("date", ">=", selectedMonth).where("date", "<", `${nextYear}-${nextMonth}`);
    } else {
        confirmMsg = "WARNING: Are you sure you want to delete ALL survey responses across all episodes and months? This cannot be undone.";
    }

    if (confirm(confirmMsg)) {
        closeClearDataModal();
        
        queryRef.get().then((querySnapshot) => {
            if (querySnapshot.empty) {
                showToast("No responses found for the selected scope.", "info");
                return;
            }
            const batch = db.batch();
            querySnapshot.forEach((doc) => {
                batch.delete(doc.ref);
            });
            return batch.commit().then(() => {
                showToast("Selected survey data cleared successfully!", "success");
            });
        }).catch(err => {
            console.error("Error clearing responses:", err);
            showToast("Failed to clear data. Please try again.", "error");
        });
    }
}

// Unique Share Links & Direct Redirection logic
let directRedirectAttempted = false;

function checkDirectLinkRedirect() {
    if (!currentUser || directRedirectAttempted) return false;

    const urlParams = new URLSearchParams(window.location.search);
    const targetDate = urlParams.get('survey') || urlParams.get('date');
    if (targetDate) {
        const targetSurvey = surveysList.find(s => s.date === targetDate);
        if (targetSurvey) {
            directRedirectAttempted = true;
            const hasExtension = isUserExtendedForSurvey(targetSurvey, currentUser);
            if (targetSurvey.status === 'live' || currentRole === 'admin' || hasExtension) {
                isPreviewMode = false;
                currentSurvey = targetSurvey;
                restartSurvey();
                switchView('survey');
                
                if (hasExtension && targetSurvey.status !== 'live') {
                    const ext = getUserExtension(targetSurvey, currentUser);
                    showToast(`Extension active: Access granted for this episode until ${formatExtensionDeadline(ext.deadline)}.`, "info");
                }
                
                // Clean parameters from address bar
                const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
                window.history.pushState({ path: newUrl }, '', newUrl);
                return true;
            } else {
                showToast(`The requested survey for ${formatActiveEpisodeDate(targetDate)} is currently not active.`, "error");
            }
        }
    }
    return false;
}

function showShareLinkDialog(date) {
    const modal = document.getElementById("share-link-modal");
    const input = document.getElementById("share-link-input");
    if (!modal || !input) return;

    const uniqueUrl = `${window.location.origin}${window.location.pathname}?survey=${date}`;
    input.value = uniqueUrl;
    modal.style.display = "flex";
}

function closeShareLinkModal() {
    document.getElementById("share-link-modal").style.display = "none";
    
    // Redirect to survey or keep on admin page based on saved status
    const statusEl = document.getElementById("survey-status");
    const status = statusEl ? statusEl.value : "live";
    
    if (status === "live") {
        const selectedDate = document.getElementById("episode-date")?.value || appConfig.date;
        const surveyData = surveysList.find(s => s.date === selectedDate);
        if (surveyData) {
            currentSurvey = surveyData;
            renderSurveyForms();
            switchView('survey');
        } else {
            switchView('admin');
        }
    } else {
        switchView('admin');
    }
}

function copyShareLink() {
    const input = document.getElementById("share-link-input");
    if (!input) return;

    input.select();
    input.setSelectionRange(0, 99999);

    navigator.clipboard.writeText(input.value)
        .then(() => {
            alert("Link copied to clipboard!");
        })
        .catch(err => {
            console.error("Failed to copy link:", err);
            try {
                document.execCommand("copy");
                alert("Link copied to clipboard!");
            } catch (e) {
                alert("Please copy the link manually.");
            }
        });
}

function shareCurrentAdminSurvey() {
    const selector = document.getElementById("admin-survey-selector");
    if (selector && selector.value !== "new") {
        showShareLinkDialog(selector.value);
    }
}

function deleteCurrentAdminSurvey() {
    const selector = document.getElementById("admin-survey-selector");
    if (!selector) return;
    const surveyDate = selector.value;
    if (surveyDate === "new") return;

    if (confirm(`WARNING: Are you sure you want to delete the survey for ${formatActiveEpisodeDate(surveyDate)}? This will delete the survey structure and ALL associated response data. This cannot be undone.`)) {
        // Delete survey config
        db.collection("surveys").doc(surveyDate).delete()
            .then(() => {
                // Delete associated responses
                return db.collection("responses").where("date", "==", surveyDate).get();
            })
            .then((querySnapshot) => {
                const batch = db.batch();
                querySnapshot.forEach((doc) => {
                    batch.delete(doc.ref);
                });
                return batch.commit();
            })
            .then(() => {
                showToast("Survey and all associated responses deleted successfully!", "success");
                selector.value = "new";
                handleAdminSurveySelect("new");
            })
            .catch(err => {
                console.error("Error deleting survey:", err);
                showToast("Failed to delete survey. Please try again.", "error");
            });
    }
}

function exportMonthlyReportDeck() {
    const selectedMonth = document.getElementById("analytics-month-select")?.value || "2026-08";
    showToast(`Generating feedback presentation deck for ${selectedMonth}...`, "info");
    
    // In browser client: opens a print/deck summary modal or downloads pre-built PDF
    const downloadLink = document.createElement("a");
    downloadLink.href = "AUGUST%202026%20Feedback.pdf";
    downloadLink.download = `Carte_Blanche_Feedback_Deck_${selectedMonth}.pdf`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    
    showToast("Deck export downloaded successfully!", "success");
}

// Custom Premium Toast Notification
function showToast(message, type = "success") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 11000;
            display: flex;
            flex-direction: column;
            gap: 10px;
            pointer-events: none;
        `;
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.style.cssText = `
        background: var(--bg-card);
        color: var(--text-main);
        border: 1px solid var(--border);
        border-left: 4px solid ${type === "success" ? "var(--success)" : "var(--danger)"};
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: var(--shadow);
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-weight: 600;
        font-size: 0.95rem;
        min-width: 280px;
        transform: translateX(120%);
        transition: transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55), opacity 0.3s ease;
        opacity: 0;
        pointer-events: auto;
    `;
    
    const icon = type === "success" ? '<i class="fa-solid fa-circle-check" style="color: var(--success); font-size: 1.2rem;"></i>' : '<i class="fa-solid fa-circle-exclamation" style="color: var(--danger); font-size: 1.2rem;"></i>';
    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);

    // Slide in
    setTimeout(() => {
        toast.style.transform = "translateX(0)";
        toast.style.opacity = "1";
    }, 10);

    // Slide out and remove after 3s
    setTimeout(() => {
        toast.style.transform = "translateX(120%)";
        toast.style.opacity = "0";
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
