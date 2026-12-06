
// ==========================================
// 1. CONFIGURATION AND GLOBAL STATE
// ==========================================

const API_URL = "http://127.0.0.1:8000";

let activeConversationId = null;
let isSending = false;


// ==========================================
// 2. HTML ELEMENTS
// ==========================================

const pdfInput = document.getElementById("pdfInput");
const uploadBtn = document.getElementById("uploadBtn");
const documentList = document.getElementById("documentList");

const newChatBtn = document.getElementById("newChatBtn");
const chatList = document.getElementById("chatList");
const chatTitle = document.getElementById("chatTitle");

const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");
const chatMessages = document.getElementById("chatMessages");


// ==========================================
// 3. CREATE A NEW CHAT
// ==========================================

async function createNewChat() {

    if (isSending) return;

    try {

        const response = await fetch(`${API_URL}/chats`, {
            method: "POST"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Could not create chat.");
        }

        activeConversationId = data.conversation_id;

        chatTitle.textContent = "New Chat";

        chatMessages.innerHTML = "";

        showWelcomeMessage();

        await loadChats(activeConversationId);

        questionInput.focus();

    } catch (error) {

        console.error("New chat error:", error);
        alert(error.message);

    }

}


// ==========================================
// 4. LOAD ALL SAVED CHATS
// ==========================================

async function loadChats(selectedId = activeConversationId) {

    try {

        const response = await fetch(`${API_URL}/chats`);

        if (!response.ok) {
            throw new Error("Could not load chat history.");
        }

        const data = await response.json();

        chatList.innerHTML = "";

        if (data.chats.length === 0) {

            chatList.innerHTML =
                '<li class="text-muted">No conversations yet.</li>';

            activeConversationId = null;

            return;

        }

        data.chats.forEach(function (chat) {

            const li = document.createElement("li");
            li.className = "document-item";

            if (chat.id === selectedId) {
                li.classList.add("active-chat");
            }

            // Chat title
            const name = document.createElement("span");
            name.className = "document-name";
            name.textContent = chat.title;

            name.style.cursor = "pointer";

            name.addEventListener("click", function () {
                openChat(chat.id);
            });

            // Delete chat button
            const deleteBtn = document.createElement("button");
            deleteBtn.className = "delete-btn";
            deleteBtn.textContent = "×";
            deleteBtn.title = "Delete conversation";

            deleteBtn.addEventListener("click", function (event) {

                event.stopPropagation();

                deleteChat(chat.id);

            });

            li.appendChild(name);
            li.appendChild(deleteBtn);

            li.addEventListener("click", function () {
                openChat(chat.id);
            });

            chatList.appendChild(li);

        });

    } catch (error) {

        console.error("Chat loading error:", error);

    }

}


// ==========================================
// 5. OPEN AN EXISTING CHAT
// ==========================================

async function openChat(conversationId) {

    if (isSending) return;

    try {

        const response = await fetch(
            `${API_URL}/chats/${conversationId}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Could not open conversation.");
        }

        activeConversationId = conversationId;

        chatTitle.textContent = data.conversation.title;

        chatMessages.innerHTML = "";

        if (data.messages.length === 0) {

            showWelcomeMessage();

        } else {

            data.messages.forEach(function (message) {

                if (message.role === "user") {

                    addMessage(
                        message.content,
                        "user-message"
                    );

                } else if (message.role === "assistant") {

                    displayAnswer({
                        answer: message.content,
                        sources: parseSources(message.sources)
                    });

                }

            });

        }

        await loadChats(conversationId);

    } catch (error) {

        console.error("Open chat error:", error);
        alert(error.message);

    }

}


// ==========================================
// 6. DELETE A CHAT
// ==========================================

async function deleteChat(conversationId) {

    const confirmed = confirm(
        "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {

        const response = await fetch(
            `${API_URL}/chats/${conversationId}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Could not delete chat.");
        }

        if (activeConversationId === conversationId) {

            activeConversationId = null;

            chatMessages.innerHTML = "";
            chatTitle.textContent = "New Chat";

        }

        const chatsResponse = await fetch(`${API_URL}/chats`);
        const chatsData = await chatsResponse.json();

        if (chatsData.chats.length > 0) {

            await openChat(chatsData.chats[0].id);

        } else {

            await createNewChat();

        }

    } catch (error) {

        console.error("Delete chat error:", error);
        alert(error.message);

    }

}


// ==========================================
// 7. WELCOME MESSAGE
// ==========================================

function showWelcomeMessage() {

    const welcome = document.createElement("div");

    welcome.className = "welcome-message";

    const heading = document.createElement("h2");
    heading.textContent = "Hello! 👋";

    const paragraph = document.createElement("p");

    paragraph.textContent =
        "Upload a PDF document and ask me anything about its contents.";

    welcome.appendChild(heading);
    welcome.appendChild(paragraph);

    chatMessages.appendChild(welcome);

}


// ==========================================
// 8. DISPLAY A MESSAGE
// ==========================================

function addMessage(content, className) {

    const message = document.createElement("div");

    message.className = className;
    message.textContent = content;

    chatMessages.appendChild(message);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;

}


// ==========================================
// 9. PARSE SAVED SOURCES
// ==========================================

function parseSources(sources) {

    if (!sources) return [];

    if (Array.isArray(sources)) return sources;

    try {

        return JSON.parse(sources);

    } catch (error) {

        console.error("Source parsing error:", error);

        return [];

    }

}


// ==========================================
// 10. DISPLAY AI ANSWER AND SOURCES
// ==========================================


function displayAnswer(data) {

    const answerBox = document.createElement("div");
    answerBox.className = "ai-message";

    const answerContent = document.createElement("div");
    answerContent.className = "answer-content";

    // Convert Markdown into HTML and sanitize it
    const markdownHTML = marked.parse(data.answer || "");

    answerContent.innerHTML = DOMPurify.sanitize(markdownHTML);

    answerBox.appendChild(answerContent);

    // Source references
    const sources = parseSources(data.sources);

    if (sources.length > 0) {

        const sourceBox = document.createElement("div");
        sourceBox.className = "source-reference";

        const sourceTitle = document.createElement("strong");
        sourceTitle.textContent = "Sources:";

        sourceBox.appendChild(sourceTitle);

        sources.forEach(function (source) {

            const sourceItem = document.createElement("p");

            const filename =
                source.file ||
                source.filename ||
                source.source ||
                "Unknown document";

            const pages = Array.isArray(source.pages)
                ? source.pages.join(", ")
                : source.page ?? "Not specified";

            sourceItem.textContent =
                `${filename} — Page(s): ${pages}`;

            sourceBox.appendChild(sourceItem);

        });

        answerBox.appendChild(sourceBox);

    }

    chatMessages.appendChild(answerBox);

    chatMessages.scrollTop = chatMessages.scrollHeight;

}



// ==========================================
// 11. SEND A QUESTION
// ==========================================

async function sendQuestion() {

    const question = questionInput.value.trim();

    if (!question || isSending) return;

    try {

        // Create a chat if one is not selected
        if (activeConversationId === null) {

            const chatResponse = await fetch(`${API_URL}/chats`, {
                method: "POST"
            });

            const chatData = await chatResponse.json();

            if (!chatResponse.ok) {
                throw new Error(
                    chatData.detail || "Could not create conversation."
                );
            }

            activeConversationId = chatData.conversation_id;

        }

        isSending = true;

        sendBtn.disabled = true;
        sendBtn.textContent = "Thinking...";

        newChatBtn.disabled = true;

        addMessage(question, "user-message");

        questionInput.value = "";

        const loadingMessage = addMessage(
            "Searching your documents and generating an answer...",
            "ai-message"
        );

        const response = await fetch(`${API_URL}/ask`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                question: question,

                conversation_id: activeConversationId

            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Something went wrong.");
        }

        loadingMessage.remove();

        displayAnswer(data);

        await loadChats(activeConversationId);

        chatTitle.textContent =
            data.answer ? (await getActiveChatTitle()) : "New Chat";

    } catch (error) {

        console.error("Question error:", error);

        addMessage(
            "Sorry, I couldn't process your question: " + error.message,
            "ai-message"
        );

    } finally {

        isSending = false;

        sendBtn.disabled = false;
        sendBtn.textContent = "Send";

        newChatBtn.disabled = false;

    }

}


// ==========================================
// 12. GET ACTIVE CHAT TITLE
// ==========================================

async function getActiveChatTitle() {

    try {

        const response = await fetch(`${API_URL}/chats`);

        const data = await response.json();

        const activeChat = data.chats.find(
            chat => chat.id === activeConversationId
        );

        return activeChat ? activeChat.title : "New Chat";

    } catch (error) {

        return "New Chat";

    }

}


// ==========================================
// 13. UPLOAD PDF
// ==========================================

uploadBtn.addEventListener("click", async function () {

    const file = pdfInput.files[0];

    if (!file) {

        alert("Please select a PDF file first.");

        return;

    }

    const formData = new FormData();

    formData.append("file", file);

    try {

        uploadBtn.disabled = true;
        uploadBtn.textContent = "Uploading...";

        const response = await fetch(`${API_URL}/upload-pdf`, {

            method: "POST",

            body: formData

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.detail || "Upload failed.");

        }

        alert("PDF uploaded successfully!");

        pdfInput.value = "";

        await loadDocuments();

    } catch (error) {

        console.error("Upload error:", error);

        alert(error.message);

    } finally {

        uploadBtn.disabled = false;
        uploadBtn.textContent = "Upload PDF";

    }

});


// ==========================================
// 14. LOAD UPLOADED DOCUMENTS
// ==========================================

async function loadDocuments() {

    try {

        const response = await fetch(`${API_URL}/documents`);

        if (!response.ok) {

            throw new Error("Could not load documents.");

        }

        const data = await response.json();

        documentList.innerHTML = "";

        if (data.documents.length === 0) {

            documentList.innerHTML =
                '<li class="text-muted">No documents uploaded yet.</li>';

            return;

        }

        data.documents.forEach(function (filename) {

            const li = document.createElement("li");

            li.className = "document-item";

            const name = document.createElement("span");

            name.className = "document-name";

            name.textContent = filename;

            const deleteBtn = document.createElement("button");

            deleteBtn.className = "delete-btn";

            deleteBtn.textContent = "×";

            deleteBtn.title = "Delete document";

            deleteBtn.addEventListener("click", function () {

                deleteDocument(filename);

            });

            li.appendChild(name);
            li.appendChild(deleteBtn);

            documentList.appendChild(li);

        });

    } catch (error) {

        console.error("Document loading error:", error);

    }

}


// ==========================================
// 15. DELETE UPLOADED DOCUMENT
// ==========================================

async function deleteDocument(filename) {

    const confirmed = confirm(
        `Are you sure you want to delete "${filename}"?`
    );

    if (!confirmed) return;

    try {

        const response = await fetch(
            `${API_URL}/documents/${encodeURIComponent(filename)}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.detail || "Could not delete document.");

        }

        alert("Document deleted successfully!");

        await loadDocuments();

    } catch (error) {

        console.error("Delete error:", error);

        alert(error.message);

    }

}


// ==========================================
// 16. EVENT LISTENERS
// ==========================================

newChatBtn.addEventListener("click", createNewChat);

sendBtn.addEventListener("click", sendQuestion);

questionInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {

        sendQuestion();

    }

});


// ==========================================
// 17. INITIALIZE APPLICATION
// ==========================================

async function initializeApp() {

    await loadDocuments();

    try {

        const response = await fetch(`${API_URL}/chats`);

        if (!response.ok) {
            throw new Error("Could not load conversations.");
        }

        const data = await response.json();

        if (data.chats.length > 0) {

            // Restore the most recently updated conversation
            await openChat(data.chats[0].id);

        } else {

            // Create the first conversation
            await createNewChat();

        }

    } catch (error) {

        console.error("Application initialization error:", error);

    }

}


// Start application
initializeApp();
