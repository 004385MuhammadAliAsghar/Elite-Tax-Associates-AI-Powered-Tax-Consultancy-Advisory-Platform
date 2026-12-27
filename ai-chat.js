
// ==========================================
// ELITE TAX ASSOCIATES - AI CHAT INTERFACE
// CONNECTED TO SPRING BOOT BACKEND
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    const API_BASE_URL = "http://localhost:8081/api";

    const toggleButton = document.getElementById("ai-chat-toggle");
    const closeButton = document.getElementById("ai-chat-close");
    const chatPanel = document.getElementById("ai-chat-panel");
    const chatForm = document.getElementById("ai-chat-form");
    const chatInput = document.getElementById("ai-chat-input");
    const messagesContainer = document.getElementById("ai-chat-messages");
    const suggestions = document.getElementById("ai-chat-suggestions");
    const sendButton = document.getElementById("ai-chat-send");

    if (
        !toggleButton ||
        !closeButton ||
        !chatPanel ||
        !chatForm ||
        !chatInput ||
        !messagesContainer
    ) {
        console.error("AI Chat: Required HTML elements were not found.");
        return;
    }

    let isSending = false;

    // ==========================================
    // OPEN CHAT
    // ==========================================

    function openChat() {
        chatPanel.classList.add("active");
        chatPanel.setAttribute("aria-hidden", "false");
        toggleButton.setAttribute("aria-expanded", "true");
        chatInput.focus();
    }

    // ==========================================
    // CLOSE CHAT
    // ==========================================

    function closeChat() {
        chatPanel.classList.remove("active");
        chatPanel.setAttribute("aria-hidden", "true");
        toggleButton.setAttribute("aria-expanded", "false");
        toggleButton.focus();
    }

    toggleButton.addEventListener("click", function () {
        if (chatPanel.classList.contains("active")) {
            closeChat();
        } else {
            openChat();
        }
    });

    closeButton.addEventListener("click", closeChat);

    // ==========================================
    // ADD MESSAGE SAFELY
    // ==========================================

    function addMessage(message, sender) {

        const messageElement = document.createElement("div");

        messageElement.className =
            sender === "user"
                ? "ai-message user-message"
                : "ai-message assistant-message";

        const messageText = document.createElement("p");

        messageText.textContent = message;

        messageElement.appendChild(messageText);
        messagesContainer.appendChild(messageElement);

        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        return messageElement;
    }

    // ==========================================
    // GET CSRF TOKEN
    // ==========================================

    async function getCsrfToken() {

        const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Could not obtain security token.");
        }

        const data = await response.json();

        if (!data.token) {
            throw new Error("Security token was not returned by the server.");
        }

        return {
            token: data.token,
            headerName: data.headerName || "X-XSRF-TOKEN"
        };
    }

    // ==========================================
    // SEND MESSAGE TO BACKEND
    // ==========================================

    async function sendMessage(message) {

        const loadingMessage = addMessage(
            "Thinking... Please wait.",
            "assistant"
        );

        if (sendButton) {
            sendButton.disabled = true;
        }

        chatInput.disabled = true;
        isSending = true;

        try {

            // Obtain CSRF token
            const csrf = await getCsrfToken();

            // Send message to Spring Boot
            const response = await fetch(`${API_BASE_URL}/ai/chat`, {

                method: "POST",

                credentials: "include",

                headers: {
                    "Content-Type": "application/json",
                    [csrf.headerName]: csrf.token
                },

                body: JSON.stringify({
                    message: message
                })

            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {

                throw new Error(
                    data.message ||
                    data.error ||
                    `Server returned HTTP ${response.status}.`
                );

            }

            if (data.success === false || !data.reply) {
                throw new Error(
                    data.reply || "The AI assistant could not generate a response."
                );
            }

            // Display actual AI response
            loadingMessage.querySelector("p").textContent = data.reply;

        } catch (error) {

            console.error("AI Chat Error:", error);

            loadingMessage.querySelector("p").textContent =
                "Sorry, I couldn't connect to the AI assistant. Please try again. " +
                "If the problem continues, contact Elite Tax Associates.";

        } finally {

            chatInput.disabled = false;

            if (sendButton) {
                sendButton.disabled = false;
            }

            isSending = false;
            chatInput.focus();

            messagesContainer.scrollTop = messagesContainer.scrollHeight;

        }
    }

    // ==========================================
    // SUGGESTED QUESTIONS
    // ==========================================

    if (suggestions) {

        suggestions.querySelectorAll(".ai-suggestion").forEach(function (button) {

            button.addEventListener("click", function () {

                if (isSending) return;

                chatInput.value = button.textContent.trim();
                chatInput.focus();

            });

        });

    }

    // ==========================================
    // CHAT FORM SUBMISSION
    // ==========================================

    chatForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (isSending) return;

        const message = chatInput.value.trim();

        if (!message) return;

        if (message.length > 1000) {
            addMessage(
                "Please keep your message under 1000 characters.",
                "assistant"
            );
            return;
        }

        addMessage(message, "user");

        chatInput.value = "";

        await sendMessage(message);

    });

    // ==========================================
    // CLOSE CHAT WITH ESCAPE
    // ==========================================

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            chatPanel.classList.contains("active")
        ) {
            closeChat();
        }

    });

});
