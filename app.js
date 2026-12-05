
const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

const container = document.getElementById("publications");

// Convert HTML citation text into readable plain text
function cleanText(value) {
    if (value === null || value === undefined) {
        return "";
    }

    if (typeof value === "object") {
        value = value.rendered || value.value || value.name || "";
    }

    const parser = new DOMParser();

    return parser
        .parseFromString(String(value), "text/html")
        .body.textContent
        .trim();
}

// Find the first available field
function getField(record, fields) {
    for (const field of fields) {
        const value = record[field];

        if (value !== null && value !== undefined && value !== "") {
            return cleanText(value);
        }
    }

    return "";
}

// Identify the publication array
function extractPublications(data) {

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data.results)) {
        return data.results;
    }

    if (Array.isArray(data.publications)) {
        return data.publications;
    }

    if (Array.isArray(data.data)) {
        return data.data;
    }

    if (data.data && Array.isArray(data.data.results)) {
        return data.data.results;
    }

    return null;
}

// Display publications
function displayPublications(publications) {

    container.replaceChildren();

    if (publications.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No publications found.";

        container.appendChild(message);
        return;
    }

    publications.forEach(publication => {

        const row = document.createElement("div");
        row.className = "publication-row";

        const title = document.createElement("div");
        title.className = "publication-title";

        const date = document.createElement("div");
        date.className = "publication-date";

        const publicationTitle = getField(publication, [
            "title",
            "citation",
            "reference",
            "name",
            "publication"
        ]);

        const publicationDate = getField(publication, [
            "publication_date",
            "publication_date_display",
            "published_date",
            "date",
            "publication_year",
            "year",
            "published"
        ]);

        title.textContent =
            publicationTitle || "Untitled publication";

        date.textContent = publicationDate || "";

        row.appendChild(title);
        row.appendChild(date);

        container.appendChild(row);

    });
}

// Retrieve publications
async function loadPublications() {

    try {

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                `Cloudflare returned HTTP ${response.status}`
            );
        }

        const data = await response.json();

        console.log("VESPERS API response:", data);

        const publications = extractPublications(data);

        if (!publications) {
            console.error(
                "Unexpected API structure. Available keys:",
                Object.keys(data)
            );

            throw new Error(
                "Could not identify the publications array."
            );
        }

        if (
            publications.length > 0 &&
            typeof publications[0] !== "object"
        ) {
            throw new Error("Unexpected publication record format.");
        }

        displayPublications(publications);

        console.log(
            `Successfully loaded ${publications.length} publications.`
        );

    } catch (error) {

        console.error("VESPERS publication error:", error);

        container.replaceChildren();

        const message = document.createElement("p");
        message.className = "error-message";

        message.textContent =
            `Unable to load publications: ${error.message}`;

        container.appendChild(message);

    }
}

loadPublications();
