
"use strict";

const SETTINGS_API_URL = "http://localhost:8081/api";

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("change-password-form");
    const feedback = document.getElementById("password-feedback");
    const button = document.getElementById("change-password-button");
    const usernameField = document.getElementById("settings-username");
    const adminUsername = document.getElementById("admin-username");
    const logoutButton = document.getElementById("logout-button");

    function showFeedback(message, success = false) {
        if (!feedback) return;

        feedback.textContent = message;
        feedback.style.color = success ? "#218838" : "#dc3545";
    }

    async function getCsrfToken() {

        const response = await fetch(
            `${SETTINGS_API_URL}/auth/csrf`,
            {
                method: "GET",
                credentials: "include",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error("Unable to obtain security token.");
        }

        const data = await response.json();

        if (!data.token || !data.headerName) {
            throw new Error("Invalid security token.");
        }

        return data;
    }

    // Check administrator session
    async function checkSession() {

        try {

            const response = await fetch(
                `${SETTINGS_API_URL}/auth/me`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            if (response.status === 401 || response.status === 403) {
                window.location.href = "login.html";
                return false;
            }

            if (!response.ok) {
                throw new Error("Session verification failed.");
            }

            const data = await response.json();

            if (data.username) {

                if (usernameField) {
                    usernameField.value = data.username;
                }

                if (adminUsername) {
                    adminUsername.textContent = data.username;
                }
            }

            return true;

        } catch (error) {

            console.error("Session check:", error);
            showFeedback("Unable to connect to the backend.");
            return false;
        }
    }

    // Change administrator password
    if (form) {

        form.addEventListener("submit", async (event) => {

            event.preventDefault();

            const currentPassword =
                document.getElementById("current-password").value;

            const newPassword =
                document.getElementById("new-password").value;

            const confirmPassword =
                document.getElementById("confirm-password").value;

            if (newPassword.length < 12) {
                showFeedback(
                    "New password must contain at least 12 characters."
                );
                return;
            }

            if (newPassword !== confirmPassword) {
                showFeedback("New passwords do not match.");
                return;
            }

            if (currentPassword === newPassword) {
                showFeedback(
                    "New password must be different from your current password."
                );
                return;
            }

            button.disabled = true;
            button.textContent = "Updating...";

            try {

                const csrf = await getCsrfToken();

                const response = await fetch(
                    `${SETTINGS_API_URL}/auth/change-password`,
                    {
                        method: "POST",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json",
                            [csrf.headerName]: csrf.token
                        },
                        body: JSON.stringify({
                            currentPassword,
                            newPassword,
                            confirmPassword
                        })
                    }
                );

                const result = await response.json().catch(() => ({}));

                if (!response.ok) {
                    showFeedback(
                        result.message || "Unable to change password."
                    );
                    return;
                }

                form.reset();

                showFeedback(
                    "Your password has been changed successfully!",
                    true
                );

            } catch (error) {

                console.error("Password update:", error);

                showFeedback(
                    "Unable to connect to the backend."
                );

            } finally {

                button.disabled = false;
                button.textContent = "Update Password";
            }
        });
    }

    // Sign out administrator
    if (logoutButton) {

        logoutButton.addEventListener("click", async () => {

            logoutButton.disabled = true;
            logoutButton.textContent = "Signing Out...";

            try {

                const csrf = await getCsrfToken();

                const response = await fetch(
                    `${SETTINGS_API_URL}/auth/logout`,
                    {
                        method: "POST",
                        credentials: "include",
                        headers: {
                            [csrf.headerName]: csrf.token
                        }
                    }
                );

                if (response.status === 204 || response.ok) {
                    window.location.replace("login.html");
                    return;
                }

                throw new Error(
                    `Logout failed with status ${response.status}`
                );

            } catch (error) {

                console.error("Logout error:", error);

                logoutButton.disabled = false;
                logoutButton.textContent = "Sign Out";

                alert(
                    "Unable to sign out. Please refresh the page and try again."
                );
            }
        });
    }

    checkSession();

});
