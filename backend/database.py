import sqlite3
from pathlib import Path

# Database location
BASE_DIR = Path(__file__).resolve().parent

DATABASE_PATH = BASE_DIR / "documate.db"


# Connect to database
def get_connection():

    connection = sqlite3.connect(DATABASE_PATH)

    connection.row_factory = sqlite3.Row

    return connection


# Create documents table
def create_table():

    connection = get_connection()

    connection.execute("""
                       CREATE TABLE IF NOT EXISTS documents (

                                                                id INTEGER PRIMARY KEY AUTOINCREMENT,

                                                                name TEXT NOT NULL,

                                                                stored_name TEXT NOT NULL,

                                                                category TEXT NOT NULL,

                                                                file_type TEXT NOT NULL,

                                                                file_size INTEGER NOT NULL,

                                                                upload_date TEXT NOT NULL

                       )
                       """)

    connection.commit()

    connection.close()