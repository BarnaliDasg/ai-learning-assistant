
import re


def split_text(text, chunk_size=500, overlap=50):
    """
    Clean PDF text and create overlapping chunks.
    Prefer sentence and word boundaries while respecting
    the maximum chunk size.
    """

    if chunk_size <= 0:
        raise ValueError("Chunk size must be positive")

    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("Overlap must be smaller than chunk size")

    text = re.sub(r"\s+", " ", text).strip()

    if not text:
        return []

    sentences = re.split(r"(?<=[.!?])\s+", text)

    segments = []

    for sentence in sentences:
        if len(sentence) <= chunk_size:
            segments.append(sentence)
            continue

        words = sentence.split()
        current_segment = ""

        for word in words:

            # Handle a word longer than the chunk size
            if len(word) > chunk_size:

                if current_segment:
                    segments.append(current_segment)
                    current_segment = ""

                for start in range(0, len(word), chunk_size):
                    segments.append(
                        word[start:start + chunk_size]
                    )

                continue

            candidate = f"{current_segment} {word}".strip()

            if len(candidate) > chunk_size:
                segments.append(current_segment)
                current_segment = word
            else:
                current_segment = candidate

        if current_segment:
            segments.append(current_segment)

    chunks = []
    current_chunk = ""

    for segment in segments:

        candidate = f"{current_chunk} {segment}".strip()

        if len(candidate) <= chunk_size:
            current_chunk = candidate
            continue

        if current_chunk:
            chunks.append(current_chunk)

        # Calculate how much overlap can safely fit
        available_overlap = min(
            overlap,
            chunk_size - len(segment) - 1
        )

        overlap_words = []
        overlap_length = 0

        for word in reversed(current_chunk.split()):
            word_length = len(word)

            if overlap_length + word_length + 1 > available_overlap:
                break

            overlap_words.insert(0, word)
            overlap_length += word_length + 1

        current_chunk = " ".join(overlap_words)

        if current_chunk:
            current_chunk = f"{current_chunk} {segment}"
        else:
            current_chunk = segment

    if current_chunk:
        chunks.append(current_chunk)

    return chunks
