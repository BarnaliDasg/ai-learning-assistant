# ✨ AI Learning Assistant

<p align="center">
  <strong>Ask questions. Understand documents. Learn smarter.</strong>
  <br>
  An AI-powered PDF question-answering application built with Retrieval-Augmented Generation (RAG).
  <br><br>
  <img src="https://img.shields.io/badge/Python-3.12-blue?logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white" />
  <img src="https://img.shields.io/badge/ChromaDB-Vector%20Database-orange" />
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?logo=mysql&logoColor=white" />
</p>

---

## 💡 About the Project

**AI Learning Assistant** is a document-based AI application that allows users to upload PDF files and ask questions about their contents using natural language.

Instead of manually searching through lengthy documents, users can interact with their uploaded materials and receive AI-generated answers supported by relevant document references.

Built using **Retrieval-Augmented Generation (RAG)**, the application combines semantic search with Google's Gemini API to provide context-aware responses.

## 🚀 Features

| Feature | Description |
|---|---|
| 📄 PDF Upload | Upload and process PDF documents |
| 🧠 Semantic Search | Retrieve relevant information using vector embeddings |
| 🤖 AI Question Answering | Generate context-aware answers using Gemini |
| 📚 Source References | Display source document names and page numbers |
| 💬 Multiple Chats | Create and manage separate conversations |
| 🔄 Chat Persistence | Resume previous conversations even after refreshing |
| 🗃️ Document Management | View and delete uploaded documents |
| 🔗 Conversation Context | Ask follow-up questions using previous chat history |

## ⚙️ How It Works

<p align="center">
  <strong>PDF Document</strong>
  <br>⬇
  <strong>Text Extraction (pypdf)</strong>
  <br>⬇
  <strong>Text Chunking</strong>
  <br>⬇
  <strong>Embedding Generation</strong>
  <br>⬇
  <strong>ChromaDB Vector Storage</strong>
  <br><br>
  <strong>User Question</strong>
  <br>⬇
  <strong>Semantic Retrieval</strong>
  <br>⬇
  <strong>Relevant Context + Chat History</strong>
  <br>⬇
  <strong>Google Gemini API</strong>
  <br>⬇
  <strong>AI-Generated Answer + Sources</strong>
</p>

Conversation history and messages are stored separately in MySQL to support persistent multi-chat functionality.

## 🛠️ Tech Stack

**Backend**
- Python 3.12
- FastAPI
- Google Gemini API

**AI & Retrieval**
- Retrieval-Augmented Generation (RAG)
- Sentence Transformers
- ChromaDB
- Semantic Search

**Database**
- MySQL
- mysql-connector-python

**Document Processing**
- pypdf

**Frontend**
- HTML5
- CSS3
- JavaScript
- Bootstrap 5

## 🏗️ Project Structure

```text
ai-learning-assistant/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── main.py
├── database.py
├── chat_service.py
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

## 💻 Getting Started

### Prerequisites

- Python 3.12
- XAMPP with MySQL
- Google Gemini API key
- Git

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/ai-learning-assistant.git
cd ai-learning-assistant
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

Activate it:

```powershell
.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root.

```env
GEMINI_API_KEY=your_gemini_api_key

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=ai_learning_assistant
```

Use your own Gemini API key and MySQL credentials.

### 5. Set up MySQL

Start MySQL from XAMPP and open phpMyAdmin.

Create the database and tables:

```sql
CREATE DATABASE ai_learning_assistant
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE ai_learning_assistant;

CREATE TABLE conversations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL DEFAULT 'New Chat',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    conversation_id INT NOT NULL,
    role ENUM('user', 'assistant') NOT NULL,
    content LONGTEXT NOT NULL,
    sources JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_messages_conversation
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id)
        ON DELETE CASCADE
);
```

### 6. Run the backend

```bash
uvicorn main:app --reload
```

Backend:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 7. Run the frontend

Open the `frontend` directory in VS Code and launch `index.html` using the Live Server extension.

Frontend:

`http://127.0.0.1:5500/index.html`

Make sure the backend and MySQL server are running.

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/upload-pdf` | Upload and process PDF |
| POST | `/ask` | Ask questions |
| POST | `/search` | Search document chunks |
| GET | `/documents` | List uploaded documents |
| DELETE | `/documents/{filename}` | Delete document chunks |
| POST | `/chats` | Create conversation |
| GET | `/chats` | Get conversation history |
| GET | `/chats/{conversation_id}` | Get conversation messages |
| DELETE | `/chats/{conversation_id}` | Delete conversation |
| GET | `/health` | Health check |

## 🧩 What I Learned

Through this project, I explored and implemented:

- Building REST APIs with FastAPI.
- Understanding RAG architecture and LLM integration.
- Working with vector databases and semantic search.
- Generating and retrieving text embeddings.
- Processing PDF documents and preserving metadata.
- Integrating MySQL with a Python backend.
- Managing persistent multi-turn conversations.
- Connecting a JavaScript frontend with backend APIs.

## 🔮 Future Enhancements

- [ ] User authentication and individual user accounts
- [ ] Streaming AI responses
- [ ] Support for additional document formats
- [ ] Improved retrieval evaluation
- [ ] Automated testing
- [ ] Cloud deployment

---

<p align="center">
  <strong>Built with curiosity, code, and a little help from AI. 💜</strong>
  <br>
  <sub>A personal learning project exploring Generative AI and backend engineering.</sub>
</p>
