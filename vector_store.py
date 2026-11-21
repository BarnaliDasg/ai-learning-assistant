
import chromadb

from embeddings import generate_embeddings


# Create a persistent ChromaDB client
client = chromadb.PersistentClient(path="./chroma_db")


# Create or retrieve a collection
collection = client.get_or_create_collection(
    name="learning_documents_cosine",
    metadata={"hnsw:space": "cosine"}
)


def store_chunks(chunks, filename, page_numbers):

    if not chunks:
        return 0

    if len(chunks) != len(page_numbers):
        raise ValueError("Each chunk must have a page number")

    # Remove previously stored chunks from this PDF
    collection.delete(
        where={"source": filename}
    )

    # Generate embeddings for all chunks
    embeddings = generate_embeddings(chunks)

    # Create unique IDs
    ids = [
        f"{filename}_{i}"
        for i in range(len(chunks))
    ]

    # Store filename and page number as metadata
    metadatas = [
        {
            "source": filename,
            "page": page_numbers[i]
        }
        for i in range(len(chunks))
    ]

    collection.upsert(
        ids=ids,
        documents=chunks,
        embeddings=embeddings.tolist(),
        metadatas=metadatas
    )

    return len(chunks)

def get_retrieval_count(query):
    """
    Choose the number of chunks based on the question type.
    """

    query_lower = query.lower()

    broad_keywords = [
        "compare",
        "comparison",
        "all ",
        "every ",
        "list ",
        "summarize",
        "summary",
        "overview",
        "both "
    ]

    if any(keyword in query_lower for keyword in broad_keywords):
        return 8

    return 3


def search_chunks(query, n_results=None):

    # Check whether the database contains records
    total_records = collection.count()

    if total_records == 0:
        return None

    # Generate the question embedding once
    query_embedding = generate_embeddings([query])

    # Decide whether this is a comparison question
    query_lower = query.lower()

    comparison_keywords = [
        "compare",
        "comparison",
        "difference",
        "differences",
        "versus",
        "vs",
        "both"
    ]

    is_comparison = any(
        keyword in query_lower
        for keyword in comparison_keywords
    )

    
    if not is_comparison:

        if n_results is None:
            n_results = get_retrieval_count(query)

        results = collection.query(
            query_embeddings=query_embedding.tolist(),
            n_results=min(n_results, total_records)
        )

        # Apply experimental relevance filtering
        relevance_threshold = 0.56

        relevant_indices = [
            i
            for i, distance in enumerate(results["distances"][0])
            if distance <= relevance_threshold
        ]

        for key in results:
            if key in ["ids", "documents", "metadatas", "distances"]:
                results[key][0] = [
                    results[key][0][i]
                    for i in relevant_indices
                ]

        return results

    # Balanced retrieval for comparison questions
    documents = list_documents()

    results_by_document = []

    for filename in documents:

        # Count chunks belonging to this document
        document_records = collection.get(
            where={"source": filename},
            include=["metadatas"]
        )

        document_count = len(document_records["ids"])

        if document_count == 0:
            continue

        # Retrieve up to 4 relevant chunks from each document
        result = collection.query(
            query_embeddings=query_embedding.tolist(),
            n_results=min(4, document_count),
            where={"source": filename}
        )

        results_by_document.append(result)

    # Combine results from all documents
    combined = {
        "ids": [[]],
        "documents": [[]],
        "metadatas": [[]],
        "distances": [[]]
    }

    for result in results_by_document:

        for key in combined:
            combined[key][0].extend(result[key][0])

    # Sort all retrieved chunks by similarity
    sorted_indices = sorted(
        range(len(combined["distances"][0])),
        key=lambda i: combined["distances"][0][i]
    )

    
    for key in combined:
        combined[key][0] = [
            combined[key][0][i]
            for i in sorted_indices
        ]

    # Remove chunks that are too far from the query
    relevance_threshold = 0.56

    relevant_indices = [
        i
        for i, distance in enumerate(combined["distances"][0])
        if distance <= relevance_threshold
    ]

    for key in combined:
        combined[key][0] = [
            combined[key][0][i]
            for i in relevant_indices
        ]

    return combined



def list_documents():
    """
    Return a list of unique uploaded PDF filenames.
    """
    results = collection.get(include=["metadatas"])

    filenames = {
        metadata["source"]
        for metadata in results["metadatas"]
        if metadata and metadata.get("source")
    }

    return sorted(filenames)


def delete_document(filename):
    """
    Delete all chunks belonging to a PDF.
    """
    results = collection.get(
        where={"source": filename}
    )

    if not results["ids"]:
        return 0

    deleted_count = len(results["ids"])

    collection.delete(
        where={"source": filename}
    )

    return deleted_count

if __name__ == "__main__":

    # Sample document chunks
    sample_chunks = [
        "RAG retrieves relevant information from documents.",
        "FastAPI is used to build Python APIs.",
        "Embeddings represent text as numerical vectors."
    ]

    sample_pages = [1, 1, 2]

    # Store sample chunks
    count = store_chunks(
        sample_chunks,
        "test_document.pdf",
        sample_pages
    )

    print("Stored chunks:", count)
    print("Total records in database:", collection.count())

    # Test semantic search
    query = "How does AI find information in documents?"

    results = search_chunks(query)

    print("\nUser question:", query)
    print("\nRelevant results:\n")

    if results:

        for i, document in enumerate(results["documents"][0]):

            print(f"Result {i + 1}:")
            print("Document:", document)
            print("Source:", results["metadatas"][0][i])
            print("Distance:", results["distances"][0][i])
            print("-" * 50)

    else:
        print("No documents found in the database.")
