
from chunking import split_text

# Test 1: Normal text
text = (
    "Artificial intelligence is changing the world. "
    "Machine learning helps computers learn from data."
)
chunks = split_text(text, 50, 10)
assert len(chunks) > 0

# Test 2: Empty input
assert split_text("") == []

# Test 3: Whitespace
assert split_text("   \n   ") == []

# Test 4: Invalid chunk size
try:
    split_text("Hello", 0, 0)
    assert False
except ValueError:
    pass

# Test 5: Invalid overlap
try:
    split_text("Hello", 100, 100)
    assert False
except ValueError:
    pass

# Test 6: Long individual word
long_word = "A" * 150
chunks = split_text(long_word, 100, 20)
assert all(len(chunk) <= 100 for chunk in chunks)
assert "".join(chunks) == long_word

print("All 6 regression tests passed!")
