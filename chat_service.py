
from database import get_db_connection


def create_conversation(title="New Chat"):
    connection = get_db_connection()

    if not connection:
        raise RuntimeError("Could not connect to MySQL")

    try:
        cursor = connection.cursor()
        cursor.execute(
            "INSERT INTO conversations (title) VALUES (%s)",
            (title,)
        )
        connection.commit()

        conversation_id = cursor.lastrowid
        return conversation_id

    finally:
        cursor.close()
        connection.close()


def get_conversations():
    connection = get_db_connection()

    if not connection:
        raise RuntimeError("Could not connect to MySQL")

    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT id, title, created_at, updated_at
            FROM conversations
            ORDER BY updated_at DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()


def get_messages(conversation_id):
    connection = get_db_connection()

    if not connection:
        raise RuntimeError("Could not connect to MySQL")

    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT id, role, content, sources, created_at
            FROM messages
            WHERE conversation_id = %s
            ORDER BY created_at ASC, id ASC
        """, (conversation_id,))

        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()


def delete_conversation(conversation_id):
    connection = get_db_connection()

    if not connection:
        raise RuntimeError("Could not connect to MySQL")

    try:
        cursor = connection.cursor()
        cursor.execute(
            "DELETE FROM conversations WHERE id = %s",
            (conversation_id,)
        )
        connection.commit()

        return cursor.rowcount > 0

    finally:
        cursor.close()
        connection.close()


import json


def save_message(conversation_id, role, content, sources=None):
    connection = get_db_connection()

    if not connection:
        raise RuntimeError("Could not connect to MySQL")

    try:
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO messages
            (conversation_id, role, content, sources)
            VALUES (%s, %s, %s, %s)
        """, (
            conversation_id,
            role,
            content,
            json.dumps(sources) if sources is not None else None
        ))

        connection.commit()

        return cursor.lastrowid

    finally:
        cursor.close()
        connection.close()


def update_conversation_title(conversation_id, title):
    connection = get_db_connection()

    if not connection:
        raise RuntimeError("Could not connect to MySQL")

    try:
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE conversations
            SET title = %s
            WHERE id = %s
        """, (title[:255], conversation_id))

        connection.commit()

    finally:
        cursor.close()
        connection.close()
