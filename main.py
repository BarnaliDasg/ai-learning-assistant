from chat_service import (
    create_conversation,
    get_conversations,
    get_messages,
    delete_conversation,
    save_message,
    update_conversation_title
)
import os
from io import BytesIO
import json
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader
from dotenv import load_dotenv
from google import genai

from chunking import split_text
from vector_store import (
    store_chunks,
    search_chunks,
    list_documents,
    delete_document
)


# Load environment variables
load_dotenv()


# Initialize Gemini
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env file")

client = genai.Client(api_key=api_key)


# Initialize FastAPI
app = FastAPI(title="AI Learning Assistant")
# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request model
class Question(BaseModel):
    question: str
    conversation_id: int | None = None

@app.get("/")
def home():
    return {
        "message": "AI Learning Assistant is running!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# Create a new conversation
@app.post("/chats")
def create_new_chat():

    conversation_id = create_conversation()

    return {
        "message": "New conversation created",
        "conversation_id": conversation_id,
        "title": "New Chat"
    }


# Get all conversations
@app.get("/chats")
def list_chats():

    conversations = get_conversations()

    return {
        "total_chats": len(conversations),
        "chats": conversations
    }


# Get messages from a specific conversation
@app.get("/chats/{conversation_id}")
def get_chat_history(conversation_id: int):

    conversations = get_conversations()

    conversation = next(
        (chat for chat in conversations if chat["id"] == conversation_id),
        None
    )

    if conversation is None:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    messages = get_messages(conversation_id)

    return {
        "conversation": conversation,
        "messages": messages
    }


# Delete a conversation
@app.delete("/chats/{conversation_id}")
def remove_chat(conversation_id: int):

    deleted = delete_conversation(conversation_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    return {
        "message": "Conversation deleted successfully",
        "conversation_id": conversation_id
    }



# RAG question-answering endpoint with conversation memory
@app.post("/ask")
def ask_question(data: Question):

    # Step 1: Create a conversation if no ID was provided
    conversation_id = data.conversation_id

    if conversation_id is None:
        conversation_id = create_conversation()

    # Step 2: Verify that the conversation exists
    conversations = get_conversations()

    conversation = next(
        (chat for chat in conversations
         if chat["id"] == conversation_id),
        None
    )

    if conversation is None:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    # Step 3: Save the user's question
    save_message(
        conversation_id,
        "user",
        data.question
    )

    # Step 4: Retrieve relevant PDF chunks
    results = search_chunks(data.question)

    context_parts = []
    source_pages = {}

    if results and results["documents"][0]:

        for i, document in enumerate(results["documents"][0]):

            metadata = results["metadatas"][0][i]

            source = metadata["source"]
            page = metadata.get("page")

            page_label = page if page is not None else "Unknown"

            context_parts.append(
                f"Source: {source}, Page: {page_label}\n{document}"
            )

            if source not in source_pages:
                source_pages[source] = set()

            if page is not None:
                source_pages[source].add(page)

    context = "\n\n".join(context_parts)

    # Step 5: Retrieve previous conversation messages
    history = get_messages(conversation_id)

    # Exclude the current question and limit history
    previous_messages = history[:-1][-10:]

    history_text = ""

    for message in previous_messages:
        history_text += (
            f"{message['role'].upper()}: "
            f"{message['content']}\n"
        )

    # Step 6: Build the prompt
    prompt = f"""
    You are an AI Learning Assistant.

    Answer the user's question using the uploaded
    document context and conversation history.

    IMPORTANT RULES:
    - Use document context as the factual source.
    - Use conversation history to understand follow-up questions.
    - Never invent facts.
    - If the documents do not contain enough information,
      clearly say so.
    - Do not treat previous assistant answers as verified
      document evidence.

    CONVERSATION HISTORY:
    {history_text}

    DOCUMENT CONTEXT:
    {context if context else "No relevant document information found."}

    CURRENT USER QUESTION:
    {data.question}

    Provide a clear and helpful answer.
    """

    # Step 7: Generate the answer
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    answer = response.text or (
        "I couldn't generate an answer. Please try again."
    )

    # Step 8: Format source references
    sources = []

    for filename, pages in source_pages.items():
        sources.append({
            "file": filename,
            "pages": sorted(pages)
        })

    # Step 9: Save the assistant response
    save_message(
        conversation_id,
        "assistant",
        answer,
        sources
    )

    # Step 10: Set the conversation title from the first question
    if len(history) == 1:
        update_conversation_title(
            conversation_id,
            data.question[:60]
        )

    return {
        "conversation_id": conversation_id,
        "question": data.question,
        "answer": answer,
        "sources": sources
    }


# Upload and process PDF
@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    contents = await file.read()

    try:
        # Read PDF
        pdf = PdfReader(BytesIO(contents))

        all_chunks = []
        all_page_numbers = []
        total_characters = 0

        # Extract and chunk each page separately
        for page_number, page in enumerate(pdf.pages, start=1):

            page_text = page.extract_text() or ""

            total_characters += len(page_text)

            if not page_text.strip():
                continue

            page_chunks = split_text(
                page_text,
                chunk_size=500,
                overlap=50
            )

            all_chunks.extend(page_chunks)

            # Associate every chunk with its original page
            all_page_numbers.extend(
                [page_number] * len(page_chunks)
            )

        if not all_chunks:
            raise HTTPException(
                status_code=400,
                detail="No readable text found in this PDF"
            )

        # Store chunks with page metadata
        stored_count = store_chunks(
            all_chunks,
            file.filename,
            all_page_numbers
        )

        return {
            "message": "PDF uploaded and processed successfully",
            "filename": file.filename,
            "total_pages": len(pdf.pages),
            "total_characters": total_characters,
            "total_chunks": len(all_chunks),
            "stored_chunks": stored_count
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not process this PDF"
        )


# Search uploaded documents
@app.post("/search")

def search_documents(data: Question):

    results = search_chunks(data.question)

    # Check whether any PDFs have been uploaded
    if not results:
        raise HTTPException(
            status_code=404,
            detail="No documents found. Upload a PDF first."
        )

    # Check whether relevant chunks were retrieved
    if not results["documents"][0]:

        return {
            "question": data.question,
            "results": []
        }

    retrieved_documents = []

    for i, document in enumerate(results["documents"][0]):

        metadata = results["metadatas"][0][i]

        retrieved_documents.append({
            "content": document,
            "source": metadata["source"],
            "page": metadata.get("page"),
            "distance": results["distances"][0][i]
        })

    return {
        "question": data.question,
        "results": retrieved_documents
    }

# List uploaded documents
@app.get("/documents")
def get_documents():

    documents = list_documents()

    return {
        "total_documents": len(documents),
        "documents": documents
    }


# Delete an uploaded document
@app.delete("/documents/{filename}")
def remove_document(filename: str):

    deleted_count = delete_document(filename)

    if deleted_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    return {
        "message": "Document deleted successfully",
        "filename": filename,
        "deleted_chunks": deleted_count
    }

