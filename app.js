
const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

const statusElement = document.getElementById("status");
const publicationsElement = document.getElementById("publications");

function cleanText(value) {
    if (value === null || value === undefined) return "";

    if (typeof value === "object") {
        value = value.rendered || value.value || value.name || "";
    }

    const parser = new DOMParser();

    return parser
        .parseFromString(String(value), "text/html")
        .body.textContent.trim();
}

function getField(record, fields) {
    for (const field of fields) {
        if (
            record[field] !== undefined &&
            record[field] !== null &&
            record[field] !== ""
        ) {
            return cleanText(record[field]);
        }
    }

    return "";
}

function extractPublications(data) {
    if (Array.isArray(data)) return data;

    if (Array.isArray(data.results)) return data.results;

    if (Array.isArray(data.publications)) return data.publications;

    if (Array.isArray(data.data)) return data.data;

    if (data.data && Array.isArray(data.data.results)) {
        return data.data.results;
    }

    return null;
}

function displayPublications(publications) {
    publicationsElement.replaceChildren();

    if (publications.length === 0) {
        statusElement.textContent = "No publications found.";
        return;
    }

    const fragment = document.createDocumentFragment();

    publications.forEach(publication => {
        const row = document.createElement("div");
        row.className = "publication-row";

        const title = document.createElement("div");
        title.className = "publication-title";

        const date = document.createElement("div");
        date.className = "publication-date";

        title.textContent = getField(publication, [
            "title",
            "citation",
            "reference",
            "name",
            "publication"
        ]) || "Untitled publication";

        date.textContent = getField(publication, [
            "publication_date",
            "publication_date_display",
            "published_date",
            "date",
            "publication_year",
            "year",
            "published"
        ]);

        row.appendChild(title);
        row.appendChild(date);

        fragment.appendChild(row);
    });

    publicationsElement.appendChild(fragment);

    statusElement.textContent =
        `${publications.length} publications loaded.`;

    statusElement.className = "status success";
}

async function loadPublications() {
    try {
        statusElement.textContent = "Loading publications...";
        statusElement.className = "status";

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            cache: "no-store"
        });

        if (!response.ok) {
            const errorBody = await response.text();

            throw new Error(
                `HTTP ${response.status}: ${errorBody.slice(0, 250)}`
            );
        }

        const data = await response.json();

        console.log("API response:", data);

        const publications = extractPublications(data);

        if (!publications) {
            throw new Error(
                "Unexpected JSON structure. Check the API response in Console."
            );
        }

        displayPublications(publications);

    } catch (error) {
        console.error("VESPERS publication error:", error);

        statusElement.textContent =
            `Unable to load publications: ${error.message}`;

        statusElement.className = "status error";
    }
}

loadPublications();
