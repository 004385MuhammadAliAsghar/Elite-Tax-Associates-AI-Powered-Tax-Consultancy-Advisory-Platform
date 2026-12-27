
const API_BASE_URL = "http://localhost:8081/api";

let csrfToken = null;
let csrfHeaderName = "X-XSRF-TOKEN";
let allInquiries = [];

const INQUIRIES_PER_PAGE = 10;
let currentPage = 1;

// ==========================================
// CSRF TOKEN MANAGEMENT
// ==========================================
function setActiveSidebarLink() {
    const currentPage = window.location.pathname.split("/").pop();
    const currentHash = window.location.hash;

    document.querySelectorAll(".sidebar-nav a").forEach(link => {
        link.classList.remove("active");
    });

    if (currentPage === "dashboard.html") {
        const activeLink = currentHash === "#inquiries"
            ? document.getElementById("nav-inquiries")
            : document.getElementById("nav-dashboard");

        if (activeLink) activeLink.classList.add("active");
    }

    if (currentPage === "archived.html") {
        document.getElementById("nav-archived")?.classList.add("active");
    }

    if (currentPage === "settings.html") {
        document.getElementById("nav-settings")?.classList.add("active");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    setActiveSidebarLink();

    window.addEventListener("hashchange", setActiveSidebarLink);
});

async function loadCsrfToken() {
    const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
        method: "GET",
        credentials: "include"
    });

    if (!response.ok) {
        throw new Error("Could not initialize secure login.");
    }

    const data = await response.json();
    csrfToken = data.token;
    csrfHeaderName = data.headerName;

    return { token: csrfToken, headerName: csrfHeaderName };
}

async function getCsrfToken() {
    const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
        method: "GET",
        credentials: "include"
    });

    if (!response.ok) {
        throw new Error("Unable to initialize secure request.");
    }

    const data = await response.json();
    csrfToken = data.token;
    csrfHeaderName = data.headerName;

    return { token: data.token, headerName: data.headerName };
}

// ==========================================
// ADMIN LOGIN
// ==========================================

const loginForm = document.getElementById("admin-login-form");

if (loginForm) {
    const loginButton = document.getElementById("login-button");
    const feedback = document.getElementById("login-feedback");

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        feedback.textContent = "";
        feedback.className = "";

        if (!username || !password) {
            feedback.textContent = "Please enter your username and password.";
            feedback.className = "error";
            return;
        }

        loginButton.disabled = true;
        loginButton.textContent = "Signing in...";

        try {
            const csrf = await loadCsrfToken();

            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    [csrf.headerName]: csrf.token
                },
                body: JSON.stringify({ username, password })
            });

            const responseText = await response.text();
            let result = {};

            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch (error) {
                    console.error("Backend returned non-JSON response:", responseText);
                }
            }

            if (!response.ok) {
                throw new Error(result.message || `Login failed. HTTP status: ${response.status}`);
            }

            if (!result.success) {
                throw new Error(result.message || "Login was not successful.");
            }

            feedback.textContent = "Login successful. Opening dashboard...";
            feedback.className = "success";
            window.location.href = "dashboard.html";

        } catch (error) {
            feedback.textContent = error.message || "Unable to log in. Please try again.";
            feedback.className = "error";

        } finally {
            loginButton.disabled = false;
            loginButton.textContent = "Sign In";
        }
    });
}

// ==========================================
// ADMIN DASHBOARD AUTHENTICATION
// ==========================================

async function checkAdminSession() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            window.location.replace("login.html");
            return false;
        }

        const admin = await response.json();
        const usernameElement = document.getElementById("admin-username");

        if (usernameElement) {
            usernameElement.textContent = admin.username || "Admin";
        }

        return true;

    } catch (error) {
        console.error("Session verification failed:", error);
        window.location.replace("login.html");
        return false;
    }
}

// ==========================================
// LOAD DASHBOARD STATISTICS
// ==========================================

async function loadDashboardStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/inquiries/stats`, {
            method: "GET",
            credentials: "include"
        });

        if (response.status === 401 || response.status === 403) {
            window.location.replace("login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load dashboard statistics.");
        }

        const stats = await response.json();
        renderInquiryAnalytics(stats);

        const elements = {
            "total-inquiries": stats.totalInquiries ?? 0,
            "new-inquiries": stats.newInquiries ?? 0,
            "in-progress-inquiries": stats.inProgressInquiries ?? 0,
            "completed-inquiries": stats.completedInquiries ?? 0
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });

    } catch (error) {
        console.error("Dashboard statistics error:", error);
        const totalElement = document.getElementById("total-inquiries");
        if (totalElement) totalElement.textContent = "Error";
    }
}

// ==========================================
// LOAD CLIENT INQUIRIES
// ==========================================

async function loadInquiries() {
    const tableBody = document.getElementById("inquiries-table-body");
    if (!tableBody) return;

    tableBody.replaceChildren();

    const loadingRow = document.createElement("tr");
    const loadingCell = document.createElement("td");
    loadingCell.colSpan = 8;
    loadingCell.textContent = "Loading inquiries...";
    loadingRow.appendChild(loadingCell);
    tableBody.appendChild(loadingRow);

    try {
        const response = await fetch(`${API_BASE_URL}/inquiries`, {
            method: "GET",
            credentials: "include"
        });

        if (response.status === 401 || response.status === 403) {
            window.location.replace("login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to retrieve client inquiries.");
        }

        const inquiries = await response.json();

        if (!Array.isArray(inquiries)) {
            throw new Error("Invalid inquiry data received.");
        }

        allInquiries = inquiries;
        currentPage = Math.min(currentPage, getTotalPages());
        renderInquiries();

    } catch (error) {
        console.error("Inquiry loading error:", error);
        tableBody.replaceChildren();

        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 8;
        cell.textContent = "Unable to load inquiries. Please try again.";
        row.appendChild(cell);
        tableBody.appendChild(row);

        updatePaginationControls(0);
        throw error;
    }
}

// ==========================================
// FILTERING, PAGINATION AND TABLE RENDERING
// ==========================================

function getFilteredInquiries() {
    const searchInput = document.getElementById("inquiry-search");
    const statusFilter = document.getElementById("inquiry-status-filter");

    const searchTerm = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const selectedStatus = statusFilter ? statusFilter.value : "ALL";

    return allInquiries.filter(inquiry => {
        const searchableText = [
            inquiry.id,
            inquiry.fullName,
            inquiry.email,
            inquiry.phone,
            inquiry.serviceName,
            inquiry.message
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchTerm);
        const matchesStatus =
            selectedStatus === "ALL" || inquiry.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });
}

function getTotalPages(totalItems = getFilteredInquiries().length) {
    return Math.max(1, Math.ceil(totalItems / INQUIRIES_PER_PAGE));
}

function renderInquiries() {
    const tableBody = document.getElementById("inquiries-table-body");
    if (!tableBody) return;

    const filteredInquiries = getFilteredInquiries();
    const totalPages = getTotalPages(filteredInquiries.length);

    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    tableBody.replaceChildren();

    if (filteredInquiries.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 8;
        cell.textContent = "No matching inquiries found.";
        row.appendChild(cell);
        tableBody.appendChild(row);
        updatePaginationControls(0);
        return;
    }

    const startIndex = (currentPage - 1) * INQUIRIES_PER_PAGE;
    const pageInquiries = filteredInquiries.slice(
        startIndex,
        startIndex + INQUIRIES_PER_PAGE
    );

    pageInquiries.forEach(inquiry => {
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = inquiry.id ?? "-";

        const nameCell = document.createElement("td");
        nameCell.textContent = inquiry.fullName ?? "-";

        const emailCell = document.createElement("td");
        emailCell.textContent = inquiry.email ?? "-";

        const serviceCell = document.createElement("td");
        serviceCell.textContent = inquiry.serviceName ?? "-";

        const statusCell = document.createElement("td");
        const statusSelect = document.createElement("select");

        const statusOptions = [
            { value: "NEW", label: "New" },
            { value: "IN_PROGRESS", label: "In Progress" },
            { value: "COMPLETED", label: "Completed" }
        ];

        statusOptions.forEach(statusData => {
            const option = document.createElement("option");
            option.value = statusData.value;
            option.textContent = statusData.label;
            option.selected = inquiry.status === statusData.value;
            statusSelect.appendChild(option);
        });

        statusSelect.addEventListener("change", async function () {
            const newStatus = statusSelect.value;
            statusSelect.disabled = true;

            try {
                await updateInquiryStatus(inquiry.id, newStatus);
                await Promise.all([loadDashboardStats(), loadInquiries()]);
            } catch (error) {
                alert(error.message);
                await loadInquiries();
            } finally {
                statusSelect.disabled = false;
            }
        });

        statusCell.appendChild(statusSelect);

        const dateCell = document.createElement("td");
        if (inquiry.createdAt) {
            const date = new Date(inquiry.createdAt);
            dateCell.textContent = isNaN(date.getTime())
                ? "-"
                : date.toLocaleString();
        } else {
            dateCell.textContent = "-";
        }

        const phoneCell = document.createElement("td");
        phoneCell.textContent = inquiry.phone || "-";

        const actionCell = document.createElement("td");
        const viewButton = document.createElement("button");
        viewButton.type = "button";
        viewButton.className = "view-inquiry-btn";
        viewButton.textContent = "View Details";
        viewButton.addEventListener("click", () => showInquiryDetails(inquiry));
        actionCell.appendChild(viewButton);

        row.append(
            idCell,
            nameCell,
            emailCell,
            serviceCell,
            statusCell,
            dateCell,
            phoneCell,
            actionCell
        );

        tableBody.appendChild(row);
    });

    updatePaginationControls(filteredInquiries.length);
}

// ==========================================
// PAGINATION CONTROLS
// ==========================================

function updatePaginationControls(totalItems) {
    const container = document.getElementById("inquiry-pagination");
    if (!container) return;

    container.replaceChildren();

    const totalPages = getTotalPages(totalItems);
    const startItem = totalItems === 0
        ? 0
        : ((currentPage - 1) * INQUIRIES_PER_PAGE) + 1;
    const endItem = Math.min(currentPage * INQUIRIES_PER_PAGE, totalItems);

    const summary = document.createElement("span");
    summary.className = "pagination-summary";
    summary.textContent = totalItems === 0
        ? "Showing 0 inquiries"
        : `Showing ${startItem}–${endItem} of ${totalItems} inquiries`;

    const buttons = document.createElement("div");
    buttons.className = "pagination-buttons";

    const previousButton = createPageButton("Previous", currentPage - 1);
    previousButton.disabled = currentPage === 1 || totalItems === 0;
    buttons.appendChild(previousButton);

    // Show a compact range of page numbers around the current page.
    let firstPage = Math.max(1, currentPage - 2);
    let lastPage = Math.min(totalPages, currentPage + 2);

    if (currentPage <= 3) {
        lastPage = Math.min(totalPages, 5);
    }

    if (currentPage >= totalPages - 2) {
        firstPage = Math.max(1, totalPages - 4);
    }

    if (firstPage > 1) {
        buttons.appendChild(createPageButton("1", 1));
        if (firstPage > 2) {
            const dots = document.createElement("span");
            dots.className = "pagination-ellipsis";
            dots.textContent = "…";
            buttons.appendChild(dots);
        }
    }

    for (let page = firstPage; page <= lastPage; page++) {
        const pageButton = createPageButton(String(page), page);
        if (page === currentPage) {
            pageButton.classList.add("active");
            pageButton.setAttribute("aria-current", "page");
        }
        buttons.appendChild(pageButton);
    }

    if (lastPage < totalPages) {
        if (lastPage < totalPages - 1) {
            const dots = document.createElement("span");
            dots.className = "pagination-ellipsis";
            dots.textContent = "…";
            buttons.appendChild(dots);
        }
        buttons.appendChild(
            createPageButton(String(totalPages), totalPages)
        );
    }

    const nextButton = createPageButton("Next", currentPage + 1);
    nextButton.disabled = currentPage === totalPages || totalItems === 0;
    buttons.appendChild(nextButton);

    container.append(summary, buttons);
}

function createPageButton(label, page) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pagination-button";
    button.textContent = label;

    button.addEventListener("click", function () {
        const totalPages = getTotalPages();

        if (page < 1 || page > totalPages || page === currentPage) {
            return;
        }

        currentPage = page;
        renderInquiries();

        const inquirySection = document.getElementById("inquiries");
        if (inquirySection) {
            inquirySection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });

    return button;
}

// ==========================================
// VIEW INQUIRY DETAILS MODAL
// ==========================================


async function showInquiryDetails(inquiry) {
    const modal = document.getElementById("inquiry-modal");
    const details = document.getElementById("inquiry-details-content");

    if (!modal || !details) {
        console.error("Inquiry details modal not found.");
        return;
    }

    details.replaceChildren();

    // Inquiry information
    const fields = [
        ["Inquiry ID", inquiry.id],
        ["Client Name", inquiry.fullName],
        ["Email Address", inquiry.email],
        ["Phone Number", inquiry.phone],
        ["Requested Service", inquiry.serviceName],
        ["Current Status", getStatusLabel(inquiry.status)],
        [
            "Date Received",
            inquiry.createdAt
                ? new Date(inquiry.createdAt).toLocaleString()
                : "N/A"
        ],
        ["Message", inquiry.message]
    ];

    fields.forEach(([label, value]) => {
        const container = document.createElement("div");
        container.className = "inquiry-detail-row";

        const heading = document.createElement("strong");
        heading.textContent = label;

        const content = document.createElement("div");
        content.textContent = value ?? "N/A";

        if (label === "Message") {
            content.className = "inquiry-detail-message";
        }

        container.append(heading, content);
        details.appendChild(container);
    });

    // Private notes section
    const notesSection = document.createElement("section");
    notesSection.className = "inquiry-extra-section";

    const notesHeading = document.createElement("h3");
    notesHeading.textContent = "Private Admin Notes";

    const notesDescription = document.createElement("p");
    notesDescription.textContent =
        "These notes are internal and are not visible to the client.";

    const notesList = document.createElement("div");
    notesList.id = "inquiry-notes-list";
    notesList.textContent = "Loading notes...";

    const noteForm = document.createElement("form");
    noteForm.id = "inquiry-note-form";

    const noteInput = document.createElement("textarea");
    noteInput.id = "inquiry-note-input";
    noteInput.placeholder = "Write an internal note about this inquiry...";
    noteInput.maxLength = 2000;
    noteInput.required = true;
    noteInput.rows = 3;

    const noteButton = document.createElement("button");
    noteButton.type = "submit";
    noteButton.textContent = "Add Private Note";
    noteButton.className = "view-inquiry-btn";

    const noteFeedback = document.createElement("p");
    noteFeedback.id = "inquiry-note-feedback";

    noteForm.append(noteInput, noteButton, noteFeedback);
    notesSection.append(notesHeading, notesDescription, notesList, noteForm);

    // Activity history section
    const activitySection = document.createElement("section");
    activitySection.className = "inquiry-extra-section";

    const activityHeading = document.createElement("h3");
    activityHeading.textContent = "Activity History";

    const activityList = document.createElement("div");
    activityList.id = "inquiry-activity-list";
    activityList.textContent = "Loading activity history...";

    activitySection.append(activityHeading, activityList);

    details.append(notesSection, activitySection);


    // Archive inquiry section
    const archiveSection = document.createElement("section");
    archiveSection.className = "inquiry-extra-section";

    const archiveHeading = document.createElement("h3");
    archiveHeading.textContent = "Inquiry Management";

    const archiveDescription = document.createElement("p");
    archiveDescription.textContent =
        "Archive this inquiry when it no longer requires active attention. You can restore it later.";

    const archiveButton = document.createElement("button");
    archiveButton.type = "button";
    archiveButton.id = "archive-inquiry-button";
    archiveButton.className = "archive-inquiry-btn";
    archiveButton.textContent = "Archive Inquiry";

    const archiveFeedback = document.createElement("p");
    archiveFeedback.id = "archive-inquiry-feedback";

    archiveButton.addEventListener("click", async function () {
        const confirmed = window.confirm(
            "Are you sure you want to archive this inquiry? You can restore it later."
        );

        if (!confirmed) return;

        archiveButton.disabled = true;
        archiveButton.textContent = "Archiving...";

        try {
            await archiveInquiry(inquiry.id);

            closeInquiryModal();

            await Promise.all([
                loadDashboardStats(),
                loadInquiries()
            ]);

            alert("Inquiry archived successfully.");

        } catch (error) {
            archiveFeedback.textContent = error.message;
            archiveButton.disabled = false;
            archiveButton.textContent = "Archive Inquiry";
        }
    });

    archiveSection.append(
        archiveHeading,
        archiveDescription,
        archiveButton,
        archiveFeedback
    );

    details.appendChild(archiveSection);


    modal.hidden = false;

    // Load notes and activity history
    await Promise.all([
        loadInquiryNotes(inquiry.id),
        loadInquiryActivities(inquiry.id)
    ]);

    // Add a new private note
    noteForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const note = noteInput.value.trim();

        if (!note) {
            noteFeedback.textContent = "Please enter a note.";
            return;
        }

        noteButton.disabled = true;
        noteButton.textContent = "Saving...";

        try {
            const csrf = await getCsrfToken();

            const response = await fetch(
                `${API_BASE_URL}/inquiries/${inquiry.id}/notes`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        [csrf.headerName]: csrf.token
                    },
                    body: JSON.stringify({ note })
                }
            );

            if (!response.ok) {
                throw new Error(
                    response.status === 403
                        ? "Your session or security token has expired."
                        : "Unable to save this note."
                );
            }

            noteInput.value = "";
            noteFeedback.textContent = "Note saved successfully.";

            await Promise.all([
                loadInquiryNotes(inquiry.id),
                loadInquiryActivities(inquiry.id)
            ]);

        } catch (error) {
            noteFeedback.textContent = error.message;
        } finally {
            noteButton.disabled = false;
            noteButton.textContent = "Add Private Note";
        }
    });
}

// Load private notes
async function loadInquiryNotes(inquiryId) {
    const container = document.getElementById("inquiry-notes-list");
    if (!container) return;

    container.textContent = "Loading notes...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/inquiries/${inquiryId}/notes`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {
            throw new Error("Unable to load private notes.");
        }

        const notes = await response.json();
        container.replaceChildren();

        if (!notes.length) {
            container.textContent = "No private notes have been added.";
            return;
        }

        notes.forEach(note => {
            const card = document.createElement("div");
            card.className = "inquiry-note-card";

            const text = document.createElement("p");
            text.textContent = note.note;

            const metadata = document.createElement("small");
            metadata.textContent =
                `${note.createdBy || "Admin"} • ${
                    note.createdAt
                        ? new Date(note.createdAt).toLocaleString()
                        : "Date unavailable"
                }`;

            card.append(text, metadata);
            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}

// Load inquiry activity history
async function loadInquiryActivities(inquiryId) {
    const container = document.getElementById("inquiry-activity-list");
    if (!container) return;

    container.textContent = "Loading activity history...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/inquiries/${inquiryId}/activities`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {
            throw new Error("Unable to load activity history.");
        }

        const activities = await response.json();
        container.replaceChildren();

        if (!activities.length) {
            container.textContent = "No activity has been recorded.";
            return;
        }

        activities.forEach(activity => {
            const item = document.createElement("div");
            item.className = "inquiry-activity-item";

            const action = document.createElement("strong");
            action.textContent = activity.action.replaceAll("_", " ");

            const description = document.createElement("p");
            description.textContent = activity.description || "";

            const metadata = document.createElement("small");
            metadata.textContent =
                `${activity.performedBy || "System"} • ${
                    activity.createdAt
                        ? new Date(activity.createdAt).toLocaleString()
                        : "Date unavailable"
                }`;

            item.append(action, description, metadata);
            container.appendChild(item);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}


function getStatusLabel(status) {
    const labels = {
        NEW: "New",
        IN_PROGRESS: "In Progress",
        COMPLETED: "Completed"
    };

    return labels[status] || status || "N/A";
}

function closeInquiryModal() {
    const modal = document.getElementById("inquiry-modal");
    if (modal) modal.hidden = true;
}

// ==========================================
// UPDATE INQUIRY STATUS
// ==========================================

async function updateInquiryStatus(inquiryId, newStatus) {
    const csrf = await getCsrfToken();

    const response = await fetch(
        `${API_BASE_URL}/inquiries/${inquiryId}/status?status=${encodeURIComponent(newStatus)}`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                [csrf.headerName]: csrf.token
            }
        }
    );

    if (response.status === 401 || response.status === 403) {
        throw new Error("Your session has expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error("Unable to update inquiry status.");
    }

    return true;
}


// ==========================================
// ARCHIVE INQUIRY
// ==========================================

async function archiveInquiry(inquiryId) {
    const csrf = await getCsrfToken();

    const response = await fetch(
        `${API_BASE_URL}/inquiries/${inquiryId}/archive`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                [csrf.headerName]: csrf.token
            }
        }
    );

    if (response.status === 401 || response.status === 403) {
        throw new Error("Your session has expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error("Unable to archive this inquiry.");
    }

    return true;
}


// ==========================================
// ADMIN LOGOUT
// ==========================================

async function logoutAdmin() {
    const logoutButton = document.getElementById("logout-button");

    if (logoutButton) {
        logoutButton.disabled = true;
        logoutButton.textContent = "Signing out...";
    }

    try {
        const csrf = await getCsrfToken();

        const response = await fetch(`${API_BASE_URL}/auth/logout`, {
            method: "POST",
            credentials: "include",
            headers: {
                [csrf.headerName]: csrf.token
            }
        });

        if (!response.ok && response.status !== 204) {
            throw new Error("Logout failed. Please try again.");
        }

        window.location.replace("login.html");

    } catch (error) {
        console.error("Logout error:", error);

        if (logoutButton) {
            logoutButton.disabled = false;
            logoutButton.textContent = "Sign Out";
        }

        alert("Unable to sign out. Please try again.");
    }
}

// ==========================================
// DASHBOARD INITIALIZATION
// ==========================================

const isDashboardPage =
    window.location.pathname.endsWith("/dashboard.html");

if (isDashboardPage) {
    async function initializeDashboard() {
        const authenticated = await checkAdminSession();
        if (!authenticated) return;

        // Register controls before loading data so they remain usable
        // even if an initial data request fails.
        const refreshButton = document.getElementById("refresh-inquiries");
        const exportButton = document.getElementById("export-inquiries");

if (exportButton) {
    exportButton.addEventListener("click", exportInquiriesToCSV);
}
        if (refreshButton) {
            refreshButton.addEventListener("click", async function () {
                refreshButton.disabled = true;
                refreshButton.textContent = "Refreshing...";

                try {
                    await Promise.all([loadDashboardStats(), loadInquiries()]);
                } catch (error) {
                    console.error("Refresh error:", error);
                    alert("Unable to refresh dashboard data.");
                } finally {
                    refreshButton.disabled = false;
                    refreshButton.textContent = "Refresh";
                }
            });
        }

        const searchInput = document.getElementById("inquiry-search");
        if (searchInput) {
            searchInput.addEventListener("input", function () {
                currentPage = 1;
                renderInquiries();
            });
        }

        const statusFilter = document.getElementById("inquiry-status-filter");
        if (statusFilter) {
            statusFilter.addEventListener("change", function () {
                currentPage = 1;
                renderInquiries();
            });
        }

        const closeModalButton = document.getElementById("close-inquiry-modal");
        if (closeModalButton) {
            closeModalButton.addEventListener("click", closeInquiryModal);
        }

        const inquiryModal = document.getElementById("inquiry-modal");
        if (inquiryModal) {
            inquiryModal.addEventListener("click", function (event) {
                if (event.target === inquiryModal) closeInquiryModal();
            });
        }

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeInquiryModal();
        });

        const logoutButton = document.getElementById("logout-button");
        if (logoutButton) {
            logoutButton.addEventListener("click", logoutAdmin);
        }

        // Load initial dashboard data.
        try {
            await Promise.all([loadDashboardStats(), loadInquiries()]);
        } catch (error) {
            console.error("Dashboard initialization data load failed:", error);
        }
    }

    initializeDashboard();
}

/* =========================================
   ADMIN PASSWORD CHANGE
========================================= */

const changePasswordForm = document.getElementById("change-password-form");

if (changePasswordForm) {

    changePasswordForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const currentPassword =
            document.getElementById("current-password").value;

        const newPassword =
            document.getElementById("new-password").value;

        const confirmPassword =
            document.getElementById("confirm-password").value;

        const feedback =
            document.getElementById("password-feedback");

        const button =
            document.getElementById("change-password-button");

        feedback.textContent = "";
        feedback.style.color = "#c0392b";

        if (newPassword.length < 8) {
            feedback.textContent =
                "New password must contain at least 8 characters.";
            return;
        }

        if (newPassword.length > 72) {
            feedback.textContent =
                "New password cannot exceed 72 characters.";
            return;
        }

        if (newPassword !== confirmPassword) {
            feedback.textContent =
                "New password and confirmation do not match.";
            return;
        }

        if (currentPassword === newPassword) {
            feedback.textContent =
                "Choose a password different from your current password.";
            return;
        }

        button.disabled = true;
        button.textContent = "Updating...";

        try {

            const csrf = await getCsrfToken();

            const response = await fetch(
                `${API_BASE_URL}/auth/change-password`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        [csrf.headerName]: csrf.token
                    },
                    body: JSON.stringify({
                        currentPassword: currentPassword,
                        newPassword: newPassword
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to update password."
                );
            }

            feedback.style.color = "#218838";
            feedback.textContent = "Password updated successfully.";

            changePasswordForm.reset();

        } catch (error) {

            feedback.style.color = "#c0392b";
            feedback.textContent =
                error.message || "Something went wrong.";

        } finally {

            button.disabled = false;
            button.textContent = "Update Password";

        }

    });
}
// ==========================================
// DASHBOARD INQUIRY ANALYTICS
// ==========================================

function renderInquiryAnalytics(stats) {

    const chart = document.getElementById(
        "inquiry-analytics-chart"
    );

    const summary = document.getElementById(
        "inquiry-analytics-summary"
    );

    if (!chart || !summary) {
        return;
    }

    const total = Number(stats.totalInquiries) || 0;
    const newCount = Number(stats.newInquiries) || 0;
    const progressCount = Number(stats.inProgressInquiries) || 0;
    const completedCount = Number(stats.completedInquiries) || 0;

    const statuses = [
        {
            name: "New",
            count: newCount,
            color: "#b28a45"
        },
        {
            name: "In Progress",
            count: progressCount,
            color: "#426b91"
        },
        {
            name: "Completed",
            count: completedCount,
            color: "#39856b"
        }
    ];

    chart.replaceChildren();
    summary.replaceChildren();

    if (total === 0) {

        const message = document.createElement("p");
        message.className = "analytics-empty";
        message.textContent = "No inquiries have been received yet.";

        chart.appendChild(message);

        const summaryMessage = document.createElement("p");
        summaryMessage.className = "analytics-empty";
        summaryMessage.textContent = "Analytics will appear when inquiries arrive.";

        summary.appendChild(summaryMessage);

        return;
    }

    statuses.forEach(status => {

        const percentage = (status.count / total) * 100;

        // Chart row
        const row = document.createElement("div");
        row.className = "analytics-bar-row";

        const heading = document.createElement("div");
        heading.className = "analytics-bar-heading";

        const name = document.createElement("span");
        name.textContent = status.name;

        const value = document.createElement("strong");
        value.textContent = `${status.count} (${percentage.toFixed(1)}%)`;

        heading.append(name, value);

        const track = document.createElement("div");
        track.className = "analytics-bar-track";

        const fill = document.createElement("div");
        fill.className = "analytics-bar-fill";

        fill.style.width = `${percentage}%`;
        fill.style.backgroundColor = status.color;

        track.appendChild(fill);
        row.append(heading, track);

        chart.appendChild(row);

        // Summary card row
        const summaryRow = document.createElement("div");
        summaryRow.className = "analytics-summary-row";

        const summaryName = document.createElement("span");
        summaryName.textContent = status.name;

        const summaryValue = document.createElement("strong");
        summaryValue.textContent = `${percentage.toFixed(1)}%`;

        summaryRow.append(summaryName, summaryValue);

        summary.appendChild(summaryRow);

    });

    // Total inquiries summary
    const totalRow = document.createElement("div");
    totalRow.className = "analytics-total-row";

    const totalLabel = document.createElement("span");
    totalLabel.textContent = "Total Inquiries";

    const totalValue = document.createElement("strong");
    totalValue.textContent = total;

    totalRow.append(totalLabel, totalValue);
    summary.appendChild(totalRow);
}

// ==========================================
// EXPORT INQUIRIES TO CSV
// ==========================================

function exportInquiriesToCSV() {

    if (!Array.isArray(allInquiries) || allInquiries.length === 0) {
        alert("There are no inquiries available to export.");
        return;
    }

    const headers = [
        "Inquiry ID",
        "Client Name",
        "Email",
        "Phone",
        "Requested Service",
        "Message",
        "Status",
        "Date Received"
    ];

    // Escape CSV values and protect against spreadsheet formulas.
    function escapeCSV(value) {

        let text = String(value ?? "");

        if (/^[\s]*[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

    const rows = allInquiries.map(inquiry => {

        const date = inquiry.createdAt
            ? new Date(inquiry.createdAt).toLocaleString()
            : "";

        return [
    inquiry.id,
    inquiry.fullName,
    inquiry.email,
    inquiry.phone ? "'" + String(inquiry.phone) : "",
    inquiry.serviceName,
    inquiry.message,
    getStatusLabel(inquiry.status),
    date
];
    });

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\r\n");

    // BOM helps Excel display UTF-8 characters correctly.
    const blob = new Blob(
        ["\uFEFF", csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    const dateStamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `Elite_Tax_Associates_Inquiries_${dateStamp}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}
// ==========================================
// ARCHIVED INQUIRIES PAGE
// ==========================================

async function loadArchivedInquiries() {
    const tableBody = document.getElementById("archived-table-body");
    const feedback = document.getElementById("archived-feedback");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr><td colspan="7">Loading archived inquiries...</td></tr>
    `;

    try {
        const response = await fetch(`${API_BASE_URL}/inquiries/archived`, {
            method: "GET",
            credentials: "include"
        });

        if (response.status === 401 || response.status === 403) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load archived inquiries.");
        }

        const inquiries = await response.json();

        if (!Array.isArray(inquiries) || inquiries.length === 0) {
            tableBody.innerHTML = `
                <tr><td colspan="7">No archived inquiries found.</td></tr>
            `;
            return;
        }

        tableBody.innerHTML = "";

        inquiries.forEach(inquiry => {
            const row = document.createElement("tr");

            const values = [
                inquiry.id ?? "",
                inquiry.fullName ?? "",
                inquiry.email ?? "",
                inquiry.serviceName ?? "",
                inquiry.status ?? "",
                inquiry.archivedAt
                    ? new Date(inquiry.archivedAt).toLocaleString()
                    : "Not available"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");
            const restoreButton = document.createElement("button");

            restoreButton.type = "button";
            restoreButton.textContent = "Restore";
            restoreButton.className = "restore-inquiry-btn";

            restoreButton.addEventListener("click", async () => {
                const confirmed = confirm(
                    `Restore inquiry #${inquiry.id} to the active dashboard?`
                );

                if (confirmed) {
                    await restoreInquiry(inquiry.id);
                }
            });

            actionCell.appendChild(restoreButton);
            row.appendChild(actionCell);
            tableBody.appendChild(row);
        });

        if (feedback) {
            feedback.textContent = `${inquiries.length} archived inquiry/inquiries found.`;
        }

    } catch (error) {
        console.error("Archived inquiries error:", error);
        tableBody.innerHTML = `
            <tr><td colspan="7">Could not load archived inquiries.</td></tr>
        `;
        if (feedback) feedback.textContent = error.message;
    }
}


async function restoreInquiry(inquiryId) {
    const feedback = document.getElementById("archived-feedback");

    try {
        // Obtain a fresh CSRF token.
        const csrfResponse = await fetch(`${API_BASE_URL}/auth/csrf`, {
            method: "GET",
            credentials: "include"
        });

        if (!csrfResponse.ok) {
            throw new Error("Could not obtain security token. Please log in again.");
        }

        const csrfData = await csrfResponse.json();

        const response = await fetch(
            `${API_BASE_URL}/inquiries/${inquiryId}/restore`,
            {
                method: "PUT",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    [csrfData.headerName]: csrfData.token
                }
            }
        );

        if (response.status === 401 || response.status === 403) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("The inquiry could not be restored.");
        }

        if (feedback) {
            feedback.textContent = `Inquiry #${inquiryId} restored successfully.`;
        }

        await loadArchivedInquiries();

    } catch (error) {
        console.error("Restore inquiry error:", error);
        if (feedback) feedback.textContent = error.message;
        alert(error.message);
    }
}


// Initialize only when the Archived Inquiries page is open.
document.addEventListener("DOMContentLoaded", async () => {
    const archivedTable = document.getElementById("archived-table-body");

    if (!archivedTable) return;

    const authenticated = await checkAdminSession();

    if (!authenticated) return;

    const logoutButton = document.getElementById("logout-button");

    if (logoutButton) {
        logoutButton.addEventListener("click", logoutAdmin);
    }

    const refreshButton = document.getElementById("refresh-archived");

    if (refreshButton) {
        refreshButton.addEventListener("click", async () => {
            refreshButton.disabled = true;
            refreshButton.textContent = "Refreshing...";

            try {
                await loadArchivedInquiries();
            } finally {
                refreshButton.disabled = false;
                refreshButton.textContent = "Refresh";
            }
        });
    }

    await loadArchivedInquiries();
});

