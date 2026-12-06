
from database import get_db_connection

connection = get_db_connection()

if connection:
    print("Successfully connected to MySQL!")
    connection.close()
else:
    print("MySQL connection failed.")
