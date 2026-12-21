// DocuMate - Frontend and Backend Connection

// 1. UPLOAD DOCUMENT

const uploadForm = document.getElementById("uploadForm");

uploadForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const file = document.getElementById("fileInput").files[0];

    const category = document.getElementById("category").value;

    if (!file) {
        alert("Please select a document.");
        return;
    }

    const formData = new FormData();

    formData.append("file", file);

    formData.append("category", category);

    try {

        const response = await fetch("/api/documents", {

            method: "POST",

            body: formData

        });

        const result = await response.json();

        if (!response.ok) {

            throw new Error(result.error || "Upload failed");

        }

        document.getElementById("message").textContent =
            result.message;

        uploadForm.reset();

        displayDocuments();

    } catch (error) {

        alert(error.message);

    }

});


// 2. GET DOCUMENTS FROM BACKEND

async function displayDocuments() {

    try {

        const response = await fetch("/api/documents");

        if (!response.ok) {
            throw new Error("Unable to fetch documents");
        }

        const documents = await response.json();

        const list = document.getElementById("documentList");

        const searchValue = document
            .getElementById("searchInput")
            .value.toLowerCase();

        const categoryValue = document
            .getElementById("filterCategory")
            .value;

        list.innerHTML = "";

        const filteredDocuments = documents.filter(function(doc) {

            const nameMatch = doc.name
                .toLowerCase()
                .includes(searchValue);

            const categoryMatch =
                categoryValue === "All" ||
                doc.category === categoryValue;

            return nameMatch && categoryMatch;

        });

        document.getElementById("documentCount").textContent =
            filteredDocuments.length + " documents";

        if (filteredDocuments.length === 0) {

            list.innerHTML =
                '<p class="empty-message">No documents found.</p>';

        }

        filteredDocuments.forEach(function(doc) {

            const card = document.createElement("div");

            card.className = "document-card";

            let icon = "📄";

            if (doc.type === "application/pdf") {

                icon = "📕";

            } else if (doc.type.startsWith("image/")) {

                icon = "🖼️";

            }

            const fileIcon = document.createElement("div");

            fileIcon.className = "file-icon";

            fileIcon.textContent = icon;

            const name = document.createElement("h3");

            name.textContent = doc.name;

            const date = document.createElement("p");

            date.textContent = "Date: " + doc.date;

            const size = document.createElement("p");

            size.textContent =
                "Size: " + (doc.size / 1024).toFixed(1) + " KB";

            const category = document.createElement("span");

            category.className = "category-tag";

            category.textContent = doc.category;

            const actions = document.createElement("div");

            actions.className = "card-actions";

            const viewButton = document.createElement("button");

            viewButton.className = "view-btn";

            viewButton.textContent = "View";

            viewButton.addEventListener("click", function() {

                previewDocument(doc);

            });

            const downloadButton = document.createElement("button");

            downloadButton.className = "download-btn";

            downloadButton.textContent = "Download";

            downloadButton.addEventListener("click", function() {

                downloadDocument(doc);

            });

            const deleteButton = document.createElement("button");

            deleteButton.className = "delete-btn";

            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function() {

                deleteDocument(doc.id);

            });

            actions.append(
                viewButton,
                downloadButton,
                deleteButton
            );

            card.append(
                fileIcon,
                name,
                date,
                size,
                category,
                actions
            );

            list.appendChild(card);

        });

        updateStatistics(documents);

    } catch (error) {

        console.error(error);

        document.getElementById("documentList").textContent =
            "Unable to load documents. Please start the backend.";

    }

}


// 3. UPDATE DASHBOARD

function updateStatistics(documents) {

    document.getElementById("totalCount").textContent =
        documents.length;

    document.getElementById("academicCount").textContent =
        documents.filter(function(doc) {

            return doc.category === "Academic";

        }).length;

    document.getElementById("certificateCount").textContent =
        documents.filter(function(doc) {

            return doc.category === "Certificates";

        }).length;

    document.getElementById("personalCount").textContent =
        documents.filter(function(doc) {

            return doc.category === "Personal";

        }).length;

}


// 4. SEARCH DOCUMENTS

document.getElementById("searchInput")
    .addEventListener("input", function() {

        displayDocuments();

    });


// 5. FILTER DOCUMENTS

document.getElementById("filterCategory")
    .addEventListener("change", function() {

        displayDocuments();

    });


// 6. VIEW DOCUMENT

function previewDocument(doc) {

    const modal = document.getElementById("previewModal");

    const body = document.getElementById("previewBody");

    document.getElementById("previewTitle").textContent =
        doc.name;

    body.innerHTML = "";

    const fileURL =
        "/api/documents/" + doc.id + "/file";

    if (doc.type === "application/pdf") {

        const iframe = document.createElement("iframe");

        iframe.src = fileURL;

        body.appendChild(iframe);

    } else if (doc.type.startsWith("image/")) {

        const image = document.createElement("img");

        image.src = fileURL;

        body.appendChild(image);

    }

    modal.style.display = "flex";

}


// 7. CLOSE PREVIEW

function closePreview() {

    document.getElementById("previewModal").style.display =
        "none";

    document.getElementById("previewBody").innerHTML = "";

}

document.getElementById("closePreview")
    .addEventListener("click", closePreview);


// 8. DOWNLOAD DOCUMENT

function downloadDocument(doc) {

    const link = document.createElement("a");

    link.href =
        "/api/documents/" + doc.id + "/download";

    link.download = doc.name;

    document.body.appendChild(link);

    link.click();

    link.remove();

}


// 9. DELETE DOCUMENT

async function deleteDocument(id) {

    const answer = confirm(
        "Are you sure you want to delete this document?"
    );

    if (!answer) return;

    try {

        const response = await fetch(
            "/api/documents/" + id,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {

            throw new Error(result.error || "Delete failed");

        }

        alert(result.message);

        displayDocuments();

    } catch (error) {

        alert(error.message);

    }

}


// 10. LOAD DOCUMENTS WHEN PAGE OPENS

displayDocuments();