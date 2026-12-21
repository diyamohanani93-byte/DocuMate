from flask import Flask, request, jsonify, send_from_directory
from pathlib import Path
from werkzeug.utils import secure_filename
from datetime import datetime
import uuid

from database import get_connection, create_table


# Project folders
BASE_DIR = Path(__file__).resolve().parent.parent

UPLOAD_FOLDER = BASE_DIR / "backend" / "uploads"

UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)


# Flask application
app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024


# Allowed file extensions
ALLOWED_EXTENSIONS = {
    "pdf",
    "jpg",
    "jpeg",
    "png"
}


# Check file extension
def allowed_file(filename):

    return (
            "." in filename and
            filename.rsplit(".", 1)[1].lower()
            in ALLOWED_EXTENSIONS
    )


# Home page
@app.route("/")
def home():

    return send_from_directory(BASE_DIR, "index.html")


# CSS files
@app.route("/css/<path:filename>")
def css_files(filename):

    return send_from_directory(BASE_DIR / "css", filename)


# JavaScript files
@app.route("/js/<path:filename>")
def js_files(filename):

    return send_from_directory(BASE_DIR / "js", filename)


# 1. UPLOAD DOCUMENT
@app.route("/api/documents", methods=["POST"])
def upload_document():

    if "file" not in request.files:

        return jsonify({
            "error": "No file selected"
        }), 400

    file = request.files["file"]

    category = request.form.get("category", "Other")

    if file.filename == "":

        return jsonify({
            "error": "Please select a file"
        }), 400

    if not allowed_file(file.filename):

        return jsonify({
            "error": "Only PDF, JPG and PNG files allowed"
        }), 400

    original_name = secure_filename(file.filename)

    extension = original_name.rsplit(".", 1)[1].lower()

    stored_name = str(uuid.uuid4()) + "." + extension

    file_type = file.mimetype

    file_path = UPLOAD_FOLDER / stored_name

    file.save(file_path)

    file_size = file_path.stat().st_size

    upload_date = datetime.now().strftime("%d-%m-%Y")

    connection = get_connection()

    connection.execute(
        """
        INSERT INTO documents
        (name, stored_name, category, file_type,
         file_size, upload_date)

        VALUES (?, ?, ?, ?, ?, ?)
        """,

        (
            original_name,
            stored_name,
            category,
            file_type,
            file_size,
            upload_date
        )
    )

    connection.commit()

    connection.close()

    return jsonify({
        "message": "Document uploaded successfully"
    }), 201


# 2. GET ALL DOCUMENTS
@app.route("/api/documents", methods=["GET"])
def get_documents():

    connection = get_connection()

    documents = connection.execute(
        "SELECT * FROM documents ORDER BY id DESC"
    ).fetchall()

    connection.close()

    result = []

    for doc in documents:

        result.append({

            "id": doc["id"],
            "name": doc["name"],
            "category": doc["category"],
            "type": doc["file_type"],
            "size": doc["file_size"],
            "date": doc["upload_date"]

        })

    return jsonify(result)


# 3. VIEW DOCUMENT
@app.route("/api/documents/<int:document_id>/file")
def view_document(document_id):

    connection = get_connection()

    doc = connection.execute(
        "SELECT * FROM documents WHERE id = ?",
        (document_id,)
    ).fetchone()

    connection.close()

    if doc is None:

        return jsonify({
            "error": "Document not found"
        }), 404

    return send_from_directory(
        UPLOAD_FOLDER,
        doc["stored_name"],
        as_attachment=False,
        download_name=doc["name"]
    )


# 4. DOWNLOAD DOCUMENT
@app.route("/api/documents/<int:document_id>/download")
def download_document(document_id):

    connection = get_connection()

    doc = connection.execute(
        "SELECT * FROM documents WHERE id = ?",
        (document_id,)
    ).fetchone()

    connection.close()

    if doc is None:

        return jsonify({
            "error": "Document not found"
        }), 404

    return send_from_directory(
        UPLOAD_FOLDER,
        doc["stored_name"],
        as_attachment=True,
        download_name=doc["name"]
    )


# 5. DELETE DOCUMENT
@app.route("/api/documents/<int:document_id>", methods=["DELETE"])
def delete_document(document_id):

    connection = get_connection()

    doc = connection.execute(
        "SELECT * FROM documents WHERE id = ?",
        (document_id,)
    ).fetchone()

    if doc is None:

        connection.close()

        return jsonify({
            "error": "Document not found"
        }), 404

    file_path = UPLOAD_FOLDER / doc["stored_name"]

    connection.execute(
        "DELETE FROM documents WHERE id = ?",
        (document_id,)
    )

    connection.commit()

    connection.close()

    if file_path.exists():

        file_path.unlink()

    return jsonify({
        "message": "Document deleted successfully"
    })


# 6. START SERVER
if __name__ == "__main__":

    create_table()

    print("DocuMate backend is running...")

    app.run(debug=True, port=5000)