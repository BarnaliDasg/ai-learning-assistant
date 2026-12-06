
// Backend API URL
const API_URL = "http://127.0.0.1:8000";


// Get HTML elements
const pdfInput = document.getElementById("pdfInput");
const uploadBtn = document.getElementById("uploadBtn");
const documentList = document.getElementById("documentList");


// Upload PDF
uploadBtn.addEventListener("click", async function () {

    const file = pdfInput.files[0];

    // Check whether a file is selected
    if (!file) {
        alert("Please select a PDF file first.");
        return;
    }

    // Prepare the file for upload
    const formData = new FormData();
    formData.append("file", file);

    try {

        uploadBtn.disabled = true;
        uploadBtn.textContent = "Uploading...";

        // Send PDF to FastAPI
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

        // Refresh uploaded document list
        loadDocuments();

    } catch (error) {

        console.error("Upload error:", error);
        alert(error.message);

    } finally {

        uploadBtn.disabled = false;
        uploadBtn.textContent = "Upload PDF";

    }

});


// Load uploaded documents

// Load uploaded documents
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

            // Create document list item
            const li = document.createElement("li");
            li.className = "document-item";

            // Create filename element
            const name = document.createElement("span");
            name.className = "document-name";
            name.textContent = filename;

            // Create delete button
            const deleteBtn = document.createElement("button");
            deleteBtn.className = "delete-btn";
            deleteBtn.textContent = "×";
            deleteBtn.title = "Delete document";

            // Delete document on click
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


// Delete uploaded document
async function deleteDocument(filename) {

    const confirmed = confirm(
        `Are you sure you want to delete "${filename}"?`
    );

    if (!confirmed) {
        return;
    }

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

        // Refresh document list
        await loadDocuments();

    } catch (error) {

        console.error("Delete error:", error);
        alert(error.message);

    }

}



// Load documents when the page opens
loadDocuments();


// Get chat HTML elements
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");
const chatMessages = document.getElementById("chatMessages");


// Display a message in the chat
function addMessage(content, className) {

    const message = document.createElement("div");

    message.className = className;
    message.textContent = content;

    chatMessages.appendChild(message);

    // Automatically scroll to the latest message
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;
}


// Display AI response and its sources

function displayAnswer(data) {

    const answerBox = document.createElement("div");
    answerBox.className = "ai-message";

    // Create a container for formatted answer
    const answerContent = document.createElement("div");

    // Split answer into individual lines
    const lines = data.answer.split("\n");

    let currentList = null;

    lines.forEach(function (line) {

        const trimmedLine = line.trim();

        // Ignore empty lines
        if (!trimmedLine) {
            currentList = null;
            return;
        }

        // Check whether the line is a bullet point
        if (/^[-*]\s+/.test(trimmedLine)) {

            // Create a new list if necessary
            if (!currentList) {
                currentList = document.createElement("ul");
                answerContent.appendChild(currentList);
            }

            const li = document.createElement("li");

            li.textContent = trimmedLine.replace(/^[-*]\s+/, "");

            currentList.appendChild(li);

        } else {

            currentList = null;

            // Check whether the line is a numbered heading
            const headingMatch = trimmedLine.match(/^\d+\.\s+(.+)$/);

            if (headingMatch) {

                const heading = document.createElement("h6");

                heading.textContent = headingMatch[1];

                heading.style.fontWeight = "bold";
                heading.style.marginTop = "15px";

                answerContent.appendChild(heading);

            } else {

                // Regular paragraph
                const paragraph = document.createElement("p");

                paragraph.textContent = trimmedLine;

                answerContent.appendChild(paragraph);

            }
        }

    });

    answerBox.appendChild(answerContent);


    // Display source references
    if (data.sources && data.sources.length > 0) {

        const sourceBox = document.createElement("div");
        sourceBox.className = "source-reference";

        const sourceTitle = document.createElement("strong");
        sourceTitle.textContent = "Sources:";

        sourceBox.appendChild(sourceTitle);

        data.sources.forEach(function (source) {

            const sourceItem = document.createElement("p");

            const filename =
                source.file || source.filename || source.source || "Unknown document";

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



// Send question to FastAPI
async function sendQuestion() {

    const question = questionInput.value.trim();

    if (!question) {
        return;
    }

    // Display user's question
    addMessage(question, "user-message");

    questionInput.value = "";

    sendBtn.disabled = true;
    sendBtn.textContent = "Thinking...";

    const loadingMessage = addMessage(
        "Searching your documents and generating an answer...",
        "ai-message"
    );

    try {

        const response = await fetch(`${API_URL}/ask`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                question: question
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Something went wrong.");
        }

        loadingMessage.remove();

        displayAnswer(data);

    } catch (error) {

        loadingMessage.textContent =
            "Sorry, I couldn't process your question: " + error.message;

        console.error("Question error:", error);

    } finally {

        sendBtn.disabled = false;
        sendBtn.textContent = "Send";

    }

}


// Send question when button is clicked
sendBtn.addEventListener("click", sendQuestion);


// Send question when Enter is pressed
questionInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        sendQuestion();
    }

});
