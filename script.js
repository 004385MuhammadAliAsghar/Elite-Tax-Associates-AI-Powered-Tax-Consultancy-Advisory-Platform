
// ==========================================
// MOBILE NAVIGATION
// ==========================================

const menuToggle = document.getElementById("menu-toggle");
const navigation = document.getElementById("navigation");

if (menuToggle && navigation) {

    menuToggle.addEventListener("click", function () {

        navigation.classList.toggle("active");

        const isOpen = navigation.classList.contains("active");

        menuToggle.textContent = isOpen ? "✕" : "☰";
        menuToggle.setAttribute("aria-expanded", isOpen);

        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation menu" : "Open navigation menu"
        );

    });

    const navigationLinks = navigation.querySelectorAll("a");

    navigationLinks.forEach(function (link) {

        link.addEventListener("click", function () {

            navigation.classList.remove("active");

            menuToggle.textContent = "☰";
            menuToggle.setAttribute("aria-expanded", "false");

            menuToggle.setAttribute(
                "aria-label",
                "Open navigation menu"
            );

        });

    });

}


// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = "http://localhost:8081/api";


// ==========================================
// CSRF TOKEN MANAGEMENT
// ==========================================

async function getPublicCsrfToken() {

    const response = await fetch(
        `${API_BASE_URL}/auth/csrf`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    if (!response.ok) {
        throw new Error("Unable to initialize secure inquiry submission.");
    }

    const data = await response.json();

    if (!data.token || !data.headerName) {
        throw new Error("Security token was not received from the server.");
    }

    return data;

}


// ==========================================
// CONSULTATION FORM HANDLING
// ==========================================

const contactForm = document.getElementById("contact-form");
const formFeedback = document.getElementById("form-feedback");

if (contactForm && formFeedback) {

    contactForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        // Validate form
        if (!contactForm.checkValidity()) {
            contactForm.reportValidity();
            return;
        }

        // Get submit button
        const submitButton = contactForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        // Prevent duplicate submissions
        if (submitButton) {
            submitButton.disabled = true;

            if (submitButton.tagName === "INPUT") {
                submitButton.value = "Submitting...";
            } else {
                submitButton.textContent = "Submitting...";
            }
        }

        formFeedback.textContent = "Submitting your inquiry...";
        formFeedback.className = "form-feedback";

        // Collect form information
        const formData = new FormData(contactForm);

        const inquiryData = {
            fullName: formData.get("name")?.trim(),
            email: formData.get("email")?.trim(),
            phone: formData.get("phone")?.trim() || "",
            serviceName: formData.get("service")?.trim() || "",
            message: formData.get("message")?.trim()
        };

        try {

            // Obtain CSRF token
            const csrf = await getPublicCsrfToken();

            // Submit inquiry securely
            const response = await fetch(
                `${API_BASE_URL}/inquiries`,
                {
                    method: "POST",

                    credentials: "include",

                    headers: {
                        "Content-Type": "application/json",
                        [csrf.headerName]: csrf.token
                    },

                    body: JSON.stringify(inquiryData)
                }
            );

            const responseText = await response.text();

            let result = {};

            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch (error) {
                    console.error("Backend response:", responseText);
                }
            }

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    `Inquiry submission failed. HTTP ${response.status}`
                );
            }

            // Success message
            formFeedback.textContent =
                "Thank you! Your inquiry has been submitted successfully. Our team will contact you soon.";

            formFeedback.className = "form-feedback success";

            // Clear form
            contactForm.reset();

        } catch (error) {

            console.error("Inquiry submission error:", error);

            formFeedback.textContent =
                error.message || "Sorry, we could not submit your inquiry. Please try again.";

            formFeedback.className = "form-feedback error";

        } finally {

            // Re-enable submit button
            if (submitButton) {

                submitButton.disabled = false;

                if (submitButton.tagName === "INPUT") {
                    submitButton.value = "Submit Inquiry";
                } else {
                    submitButton.textContent = "Submit Inquiry";
                }

            }

        }

    });

}
