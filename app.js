// Application State
let appConfig = {
    date: "",
    stories: [],
    presenters: []
};

let surveyResponses = [];
let activeSurveyStep = 1;
const TOTAL_SURVEY_STEPS = 5;

// Authentication State
let currentUser = null;
let currentRole = null; // 'admin' or 'panelist'
let approvedEmails = ['viewer@test.com', 'panelist@test.com', 'user@test.com'];
const ADMIN_PASSCODE = "admin123";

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
            "mock-s1": { quality: 4, engagement: 5, accuracy: 4, length: "Just Right", comments: "Superb drone footage and hard questioning of the spokesperson." },
            "mock-s2": { quality: 5, engagement: 5, accuracy: 5, length: "Too Short", comments: "Need a follow up episode! Outstanding journalism." },
            "mock-s3": { quality: 3, engagement: 3, accuracy: 4, length: "Just Right", comments: "Lighter story was a nice change of pace after two heavy exposes." }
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
            "mock-s1": { quality: 4, engagement: 4, accuracy: 4, length: "Too Long", comments: "A bit repetitive in the middle." },
            "mock-s2": { quality: 4, engagement: 4, accuracy: 4, length: "Just Right", comments: "Eye opening." },
            "mock-s3": { quality: 4, engagement: 4, accuracy: 4, length: "Just Right", comments: "Cute penguins." }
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
    renderSurveyForms();
    renderAnalytics();
    checkSession();
});

// Authentication & Panelist Management Logic
function switchLoginTab(tabType) {
    const tabPanelist = document.getElementById("login-tab-panelist");
    const tabAdmin = document.getElementById("login-tab-admin");
    const formPanelist = document.getElementById("panelist-login-form");
    const formAdmin = document.getElementById("admin-login-form");

    if (tabType === 'panelist') {
        tabPanelist.classList.add("active");
        tabAdmin.classList.remove("active");
        formPanelist.style.display = "block";
        formAdmin.style.display = "none";
    } else {
        tabPanelist.classList.remove("active");
        tabAdmin.classList.add("active");
        formPanelist.style.display = "none";
        formAdmin.style.display = "block";
    }
}

function handlePanelistLogin(event) {
    event.preventDefault();
    const emailInput = document.getElementById("login-email").value.trim().toLowerCase();
    
    if (approvedEmails.includes(emailInput)) {
        currentUser = emailInput;
        currentRole = 'panelist';
        
        sessionStorage.setItem("cb_user", currentUser);
        sessionStorage.setItem("cb_role", currentRole);
        
        renderNavigation();
        switchView('survey');
        alert(`Welcome back, ${emailInput}!`);
    } else {
        alert("Access Denied. Your email is not on the approved audience panelist list. Please contact the administrator.");
    }
}

function handleAdminLogin(event) {
    event.preventDefault();
    const passcode = document.getElementById("login-passcode").value;

    if (passcode === ADMIN_PASSCODE) {
        currentUser = "Admin";
        currentRole = 'admin';

        sessionStorage.setItem("cb_user", currentUser);
        sessionStorage.setItem("cb_role", currentRole);

        renderNavigation();
        renderApprovedPanelists();
        switchView('admin');
    } else {
        alert("Incorrect admin passcode. Please try again.");
    }
}

function handleLogout() {
    currentUser = null;
    currentRole = null;
    sessionStorage.removeItem("cb_user");
    sessionStorage.removeItem("cb_role");

    document.getElementById("main-nav-tabs").style.display = "none";
    document.getElementById("logout-btn").style.display = "none";
    
    // Clear forms
    document.getElementById("panelist-login-form").reset();
    document.getElementById("admin-login-form").reset();

    // Show login view
    document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
    document.getElementById("login-view").classList.add("active");
}

function checkSession() {
    const savedUser = sessionStorage.getItem("cb_user");
    const savedRole = sessionStorage.getItem("cb_role");

    if (savedUser && savedRole) {
        currentUser = savedUser;
        currentRole = savedRole;
        renderNavigation();
        renderApprovedPanelists();
        switchView(currentRole === 'admin' ? 'admin' : 'survey');
    } else {
        handleLogout();
    }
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
            <button class="nav-btn active" onclick="switchView('survey')">
                <i class="fa-solid fa-square-check"></i> Take Survey
            </button>
        `;
    }
}

// Approved Panelists Management
function addApprovedEmail() {
    const input = document.getElementById("new-approved-email");
    const email = input.value.trim().toLowerCase();

    if (!email) return;
    if (!email.includes("@")) {
        alert("Please enter a valid email address.");
        return;
    }

    if (approvedEmails.includes(email)) {
        alert("This email is already approved.");
        return;
    }

    approvedEmails.push(email);
    input.value = "";
    saveToLocalStorage();
    renderApprovedPanelists();
}

function removeApprovedEmail(email) {
    if (confirm(`Remove ${email} from approved list?`)) {
        approvedEmails = approvedEmails.filter(e => e !== email);
        saveToLocalStorage();
        renderApprovedPanelists();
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

// Load / Save Local Storage
function loadFromLocalStorage() {
    const savedConfig = localStorage.getItem("cb_survey_config");
    const savedResponses = localStorage.getItem("cb_survey_responses");
    const savedApproved = localStorage.getItem("cb_approved_panelists");

    if (savedConfig) {
        appConfig = JSON.parse(savedConfig);
        document.getElementById("episode-date").value = appConfig.date;
    } else {
        // Default empty structure
        appConfig = {
            date: document.getElementById("episode-date").value,
            stories: [],
            presenters: []
        };
    }

    if (savedResponses) {
        surveyResponses = JSON.parse(savedResponses);
    } else {
        surveyResponses = [];
    }

    if (savedApproved) {
        approvedEmails = JSON.parse(savedApproved);
    } else {
        approvedEmails = ['viewer@test.com', 'panelist@test.com', 'user@test.com'];
    }
}

function saveToLocalStorage() {
    localStorage.setItem("cb_survey_config", JSON.stringify(appConfig));
    localStorage.setItem("cb_survey_responses", JSON.stringify(surveyResponses));
    localStorage.setItem("cb_approved_panelists", JSON.stringify(approvedEmails));
}

// Switching View Tabs
function switchView(viewName) {
    if (!currentUser && viewName !== 'login') {
        switchView('login');
        return;
    }
    if (currentUser && viewName === 'login') {
        switchView(currentRole === 'admin' ? 'admin' : 'survey');
        return;
    }
    if (currentRole !== 'admin' && (viewName === 'admin' || viewName === 'analytics')) {
        alert("Access Denied. Only administrators can access this view.");
        switchView('survey');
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

    if (viewName === "survey") {
        renderSurveyForms();
    } else if (viewName === "analytics") {
        renderAnalytics();
    }
}

// Admin Creators Interface
function addStoryInput(storyData = null) {
    const container = document.getElementById("stories-container");
    const storyId = storyData ? storyData.id : "story_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    
    const card = document.createElement("div");
    card.className = "creator-card animate-fade-in";
    card.id = storyId;
    
    card.innerHTML = `
        <div class="creator-card-header">
            <h4 style="font-weight: 700;">Story Details</h4>
            <button type="button" class="remove-btn" onclick="removeCreatorItem('${storyId}', 'story')">
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>
        <div class="form-group">
            <label>Story Title</label>
            <input type="text" class="form-control story-title" placeholder="e.g. Coal Crisis Expose" value="${storyData ? storyData.title : ''}" required>
        </div>
        <div class="form-group">
            <label>Short Description</label>
            <textarea class="form-control story-desc" placeholder="Brief outline..." required>${storyData ? storyData.description : ''}</textarea>
        </div>
        <div class="form-group">
            <label>Story Image</label>
            <input type="file" class="form-control story-image-file" accept="image/*" onchange="handleImageUpload(event, '${storyId}')">
            <input type="hidden" class="story-image-data" value="${storyData ? storyData.image : ''}">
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
    container.appendChild(card);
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
    document.getElementById(id).remove();
}

function handleImageUpload(event, storyId) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        const container = document.getElementById(`preview-${storyId}`);
        container.innerHTML = `<img src="${dataUrl}">`;
        document.querySelector(`#${storyId} .story-image-data`).value = dataUrl;
    };
    reader.readAsDataURL(file);
}

function handleAvatarUpload(event, presId) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        const container = document.getElementById(`preview-${presId}`);
        container.innerHTML = `<img src="${dataUrl}">`;
        document.querySelector(`#${presId} .pres-avatar-data`).value = dataUrl;
    };
    reader.readAsDataURL(file);
}

// Save Admin Configuration
function saveAndPublish() {
    try {
        const dateInput = document.getElementById("episode-date");
        if (!dateInput) {
            throw new Error("Cannot find episode-date input element.");
        }
        appConfig.date = dateInput.value;
        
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

        saveToLocalStorage();
        alert("Survey successfully updated and published! Go to 'Take Survey' tab to fill it out.");
        switchView('survey');
    } catch (error) {
        console.error("Save failed:", error);
        alert("Error saving survey: " + error.message);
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

function resetConfig() {
    if (confirm("Are you sure you want to clear the editor?")) {
        document.getElementById("stories-container").innerHTML = "";
        document.getElementById("presenters-container").innerHTML = "";
        appConfig.stories = [];
        appConfig.presenters = [];
        saveToLocalStorage();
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
    // Set survey date at the top
    const dateElem = document.getElementById("survey-episode-date");
    if (dateElem && appConfig.date) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' };
        const dateObj = new Date(appConfig.date);
        dateElem.textContent = isNaN(dateObj.getTime()) ? appConfig.date : dateObj.toLocaleDateString('en-US', options);
    }

    // Stories Step
    const storiesList = document.getElementById("survey-stories-list");
    if (!appConfig.stories || appConfig.stories.length === 0) {
        storiesList.innerHTML = `<p style="text-align: center; color: var(--text-muted); padding: 2rem 0;">No stories added for this episode yet. Go to Admin Panel to add them.</p>`;
    } else {
        storiesList.innerHTML = appConfig.stories.map((story, i) => `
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
                            <label>Overall quality</label>
                            <div class="stars-container" data-story-rating="quality">
                                <i class="fa-solid fa-star star-rating" data-val="1"></i>
                                <i class="fa-solid fa-star star-rating" data-val="2"></i>
                                <i class="fa-solid fa-star star-rating" data-val="3"></i>
                                <i class="fa-solid fa-star star-rating" data-val="4"></i>
                                <i class="fa-solid fa-star star-rating" data-val="5"></i>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>How engaging was it?</label>
                            <div class="stars-container" data-story-rating="engagement">
                                <i class="fa-solid fa-star star-rating" data-val="1"></i>
                                <i class="fa-solid fa-star star-rating" data-val="2"></i>
                                <i class="fa-solid fa-star star-rating" data-val="3"></i>
                                <i class="fa-solid fa-star star-rating" data-val="4"></i>
                                <i class="fa-solid fa-star star-rating" data-val="5"></i>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Reporting & accuracy</label>
                            <div class="stars-container" data-story-rating="accuracy">
                                <i class="fa-solid fa-star star-rating" data-val="1"></i>
                                <i class="fa-solid fa-star star-rating" data-val="2"></i>
                                <i class="fa-solid fa-star star-rating" data-val="3"></i>
                                <i class="fa-solid fa-star star-rating" data-val="4"></i>
                                <i class="fa-solid fa-star star-rating" data-val="5"></i>
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Length of the story</label>
                            <div class="length-selector" data-story-length>
                                <div class="length-btn" data-val="Too Short" onclick="selectLengthBtn(this)">Too Short</div>
                                <div class="length-btn active" data-val="Just Right" onclick="selectLengthBtn(this)">Just Right</div>
                                <div class="length-btn" data-val="Too Long" onclick="selectLengthBtn(this)">Too Long</div>
                            </div>
                        </div>
                    </div>

                    <div class="form-group" style="margin-top: 1rem;">
                        <label>Explain your ratings in detail below.</label>
                        <textarea class="form-control story-comment" placeholder="Please write your explanation here (required)..." rows="2" required></textarea>
                    </div>
                </div>
            </div>
        `).join("");
    }

    // Presenters Step
    const presentersList = document.getElementById("survey-presenters-list");
    if (!appConfig.presenters || appConfig.presenters.length === 0) {
        presentersList.innerHTML = `<p style="text-align: center; color: var(--text-muted); padding: 2rem 0;">No presenters added for this episode yet. Go to Admin Panel to add them.</p>`;
    } else {
        presentersList.innerHTML = appConfig.presenters.map(pres => `
            <div class="survey-presenter-row" data-pres-id="${pres.id}">
                <div class="survey-presenter-avatar">
                    <img src="${pres.avatar}" alt="${pres.name}">
                </div>
                <div class="survey-presenter-details">
                    <h4>${pres.name}</h4>
                </div>
                <div style="flex-grow: 1; display: flex; flex-direction: column; gap: 0.5rem; width: 100%;">
                    <div class="form-group" style="margin-bottom: 0.25rem;">
                        <label style="font-size:0.95rem; font-weight: 600;">Rate presenter (1-5)</label>
                        <div class="stars-container" data-pres-rating>
                            <i class="fa-solid fa-star star-rating" data-val="1"></i>
                            <i class="fa-solid fa-star star-rating" data-val="2"></i>
                            <i class="fa-solid fa-star star-rating" data-val="3"></i>
                            <i class="fa-solid fa-star star-rating" data-val="4"></i>
                            <i class="fa-solid fa-star star-rating" data-val="5"></i>
                        </div>
                    </div>
                    <div class="form-group">
                        <label style="font-size:0.95rem; font-weight: 600;">Explain your rating (required)</label>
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
}

function validateCurrentStep() {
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
            const qualityStars = row.querySelector('[data-story-rating="quality"] .star-rating.active');
            const engagementStars = row.querySelector('[data-story-rating="engagement"] .star-rating.active');
            const accuracyStars = row.querySelector('[data-story-rating="accuracy"] .star-rating.active');
            const comment = row.querySelector('.story-comment').value.trim();
            
            let missingStoryRatings = [];
            if (!qualityStars) missingStoryRatings.push("Quality Rating");
            if (!engagementStars) missingStoryRatings.push("Engagement Rating");
            if (!accuracyStars) missingStoryRatings.push("Accuracy Rating");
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
    if (!validateCurrentStep()) {
        return;
    }

    // Gather Stories Data
    const storyRatings = {};
    document.querySelectorAll(".survey-story-row").forEach(row => {
        const id = row.getAttribute("data-story-id");
        const quality = row.querySelectorAll('[data-story-rating="quality"] .star-rating.active').length;
        const engagement = row.querySelectorAll('[data-story-rating="engagement"] .star-rating.active').length;
        const accuracy = row.querySelectorAll('[data-story-rating="accuracy"] .star-rating.active').length;
        const length = row.querySelector('[data-story-length] .length-btn.active').getAttribute("data-val");
        const comments = row.querySelector(".story-comment").value;

        storyRatings[id] = { quality, engagement, accuracy, length, comments };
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
        prodPacing: parseInt(document.getElementById("prod-pacing").value),
        viewHabit: document.getElementById("view-habit").value,
        enjoyMost: document.getElementById("enjoy-most").value,
        changeImprove: document.getElementById("change-improve").value,
        elseFeedback: document.getElementById("else-feedback").value,
        storySuggestions: document.getElementById("story-suggestions").value
    };

    surveyResponses.push(response);
    saveToLocalStorage();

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
    
    // Hide success and show form
    document.getElementById("survey-success-card").style.display = "none";
    document.getElementById("survey-form-card").style.display = "block";
    surveyNavigate(0);
}


// Analytics Calculations & Rendering
function renderAnalytics() {
    const total = surveyResponses.length;
    document.getElementById("stat-responses").textContent = total;

    if (total === 0) {
        document.getElementById("stat-overall").textContent = "0.0";
        document.getElementById("stat-likelihood").textContent = "0.0";
        document.getElementById("stat-story-avg").textContent = "0.0";
        renderEmptyCharts();
        return;
    }

    // Averages
    let sumOverall = 0;
    let sumLikelihood = 0;
    let sumStoryQuality = 0;
    let storyCount = 0;

    let sumClarity = 0, sumAnchor = 0, sumTransition = 0, sumFeel = 0;
    let sumCamera = 0, sumGraphics = 0, sumAudio = 0, sumPacing = 0;

    surveyResponses.forEach(r => {
        sumOverall += r.overallRating || 0;
        sumLikelihood += r.nextWeekLikelihood || 0;

        sumClarity += r.studioClarity || 0;
        sumAnchor += r.studioAnchor || 0;
        sumTransition += r.studioTransition || 0;
        sumFeel += r.studioFeel || 0;

        sumCamera += r.prodCamera || 0;
        sumGraphics += r.prodGraphics || 0;
        sumAudio += r.prodAudio || 0;
        sumPacing += r.prodPacing || 0;

        // Stories
        if (r.stories) {
            Object.values(r.stories).forEach(s => {
                sumStoryQuality += s.quality || 0;
                storyCount++;
            });
        }
    });

    document.getElementById("stat-overall").textContent = (sumOverall / total).toFixed(1);
    document.getElementById("stat-likelihood").textContent = (sumLikelihood / total).toFixed(1);
    document.getElementById("stat-story-avg").textContent = storyCount > 0 ? (sumStoryQuality / storyCount).toFixed(1) : "0.0";

    // Studio charts rendering
    renderMeter("studio-metrics-chart", [
        { label: "Clarity of information", score: sumClarity / total },
        { label: "Anchor's delivery", score: sumAnchor / total },
        { label: "Transitions", score: sumTransition / total },
        { label: "Overall studio feel", score: sumFeel / total }
    ]);

    // Production charts rendering
    renderMeter("production-metrics-chart", [
        { label: "Camera work & editing", score: sumCamera / total },
        { label: "Graphics & text", score: sumGraphics / total },
        { label: "Audio quality", score: sumAudio / total },
        { label: "Pacing (overall feel)", score: sumPacing / total }
    ]);

    // Story-by-story Analytics
    renderStoriesAnalytics();

    // Presenter Analytics
    renderPresentersAnalytics();

    // Qualitative comments
    renderComments();
}

function renderMeter(containerId, data) {
    const container = document.getElementById(containerId);
    container.innerHTML = data.map(item => {
        const percent = (item.score / 5) * 100;
        let colorClass = "success";
        if (item.score < 3.0) colorClass = "danger";
        else if (item.score < 4.0) colorClass = "warning";

        return `
            <div class="meter-row">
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

function renderStoriesAnalytics() {
    const container = document.getElementById("stories-analytics-container");
    if (!appConfig.stories || appConfig.stories.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); text-align: center;">No stories available.</p>`;
        return;
    }

    container.innerHTML = appConfig.stories.map(story => {
        // Calculate scores for this story
        let sumQ = 0, sumE = 0, sumA = 0, count = 0;
        let short = 0, right = 0, long = 0;
        const comments = [];

        surveyResponses.forEach(r => {
            if (r.stories && r.stories[story.id]) {
                const s = r.stories[story.id];
                sumQ += s.quality || 0;
                sumE += s.engagement || 0;
                sumA += s.accuracy || 0;
                count++;

                if (s.length === "Too Short") short++;
                else if (s.length === "Just Right") right++;
                else if (s.length === "Too Long") long++;

                if (s.comments && s.comments.trim()) comments.push(s.comments.trim());
            }
        });

        const avgQ = count > 0 ? (sumQ / count).toFixed(1) : "0.0";
        const avgE = count > 0 ? (sumE / count).toFixed(1) : "0.0";
        const avgA = count > 0 ? (sumA / count).toFixed(1) : "0.0";

        return `
            <div style="border-bottom: 1px solid var(--border); padding: 1.5rem 0; display: grid; grid-template-columns: 1fr; gap: 1.5rem;">
                <div style="display: flex; gap: 1rem; align-items: center;">
                    <img src="${story.image}" style="width: 80px; height: 50px; object-fit: cover; border-radius: 4px;">
                    <div>
                        <h4 style="font-weight:700;">${story.title}</h4>
                        <small style="color: var(--text-muted);">Based on ${count} reviews</small>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem;">
                    <div class="stat-card" style="padding: 0.75rem;">
                        <div class="stat-value" style="font-size: 1.5rem;">${avgQ}</div>
                        <div class="stat-label" style="font-size: 0.8rem;">Quality</div>
                    </div>
                    <div class="stat-card" style="padding: 0.75rem;">
                        <div class="stat-value" style="font-size: 1.5rem;">${avgE}</div>
                        <div class="stat-label" style="font-size: 0.8rem;">Engagement</div>
                    </div>
                    <div class="stat-card" style="padding: 0.75rem;">
                        <div class="stat-value" style="font-size: 1.5rem;">${avgA}</div>
                        <div class="stat-label" style="font-size: 0.8rem;">Accuracy</div>
                    </div>
                    <div class="stat-card" style="padding: 0.75rem; text-align: left;">
                        <div style="font-size: 0.8rem; font-weight:700; margin-bottom: 0.25rem;">Length Breakdown:</div>
                        <div style="font-size:0.75rem; display: flex; justify-content: space-between;"><span>Short:</span><span>${short}</span></div>
                        <div style="font-size:0.75rem; display: flex; justify-content: space-between;"><span>Right:</span><span>${right}</span></div>
                        <div style="font-size:0.75rem; display: flex; justify-content: space-between;"><span>Long:</span><span>${long}</span></div>
                    </div>
                </div>

                ${comments.length > 0 ? `
                    <div>
                        <h5 style="font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; color: var(--primary);">Story Comments:</h5>
                        <div class="comments-list">
                            ${comments.map(c => `<div class="comment-item">${c}</div>`).join("")}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join("");
}

function renderPresentersAnalytics() {
    const container = document.getElementById("presenters-analytics-container");
    if (!appConfig.presenters || appConfig.presenters.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); text-align: center;">No presenters.</p>`;
        return;
    }

    container.innerHTML = appConfig.presenters.map(pres => {
        let sumR = 0, count = 0;
        const explanations = [];

        surveyResponses.forEach(r => {
            if (r.presenters && r.presenters[pres.id]) {
                const p = r.presenters[pres.id];
                sumR += p.rating || 0;
                count++;
                if (p.comment && p.comment.trim()) {
                    explanations.push(p.comment.trim());
                }
            }
        });

        const avgR = count > 0 ? (sumR / count).toFixed(1) : "0.0";

        return `
            <div style="border-bottom: 1px solid var(--border); padding: 1.5rem 0; display: grid; grid-template-columns: 1fr; gap: 1rem;">
                <div style="display: flex; gap: 1rem; align-items: center;">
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
                            ${explanations.map(e => `<div class="comment-item">${e}</div>`).join("")}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join("");
}

function renderComments() {
    const enjoyedList = document.getElementById("comments-enjoyed");
    const improveList = document.getElementById("comments-improve");
    const introList = document.getElementById("comments-intro");
    const suggestionsList = document.getElementById("comments-suggestions");

    const enjoyedHtml = [];
    const improveHtml = [];
    const introHtml = [];
    const suggestionsHtml = [];

    surveyResponses.forEach((r, idx) => {
        const author = r.name && r.surname ? `${r.name} ${r.surname}` : `Panelist #${idx + 1}`;
        if (r.enjoyMost && r.enjoyMost.trim()) {
            enjoyedHtml.push(`<div class="comment-item">${r.enjoyMost.trim()}<div class="comment-author">${author}</div></div>`);
        }
        if (r.changeImprove && r.changeImprove.trim()) {
            improveHtml.push(`<div class="comment-item">${r.changeImprove.trim()}<div class="comment-author">${author}</div></div>`);
        }
        if (r.introComments && r.introComments.trim()) {
            introHtml.push(`<div class="comment-item">${r.introComments.trim()}<div class="comment-author">${author}</div></div>`);
        }
        if (r.storySuggestions && r.storySuggestions.trim()) {
            suggestionsHtml.push(`<div class="comment-item">${r.storySuggestions.trim()}<div class="comment-author">${author}</div></div>`);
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

function clearAnalytics() {
    if (confirm("Are you sure you want to clear all responses? This will reset the statistics.")) {
        surveyResponses = [];
        saveToLocalStorage();
        renderAnalytics();
    }
}
