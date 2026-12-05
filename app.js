
const API_URL = "https://cls-publications-proxy.hillarysoitta.workers.dev/";

const statusElement = document.getElementById("status");
const publicationsElement = document.getElementById("publications");

function cleanText(value) {
    if (value === null || value === undefined) return "";

    const parser = new DOMParser();

    return parser
        .parseFromString(String(value), "text/html")
        .body.textContent
        .replace(/\s+/g, " ")
        .trim();
}

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return cleanText(value);
    }

    return new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC"
    }).format(date);
}

async function loadPublications() {
    try {
        statusElement.textContent = "Loading publications...";
        statusElement.className = "status";
        publicationsElement.replaceChildren();

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        const data = await response.json();

        console.log("VESPERS API response:", data);

        // The actual API response is an array of objects
        // containing "cite" and "date".
        if (!Array.isArray(data)) {
            throw new Error("The API did not return a publication array.");
        }

        if (data.length === 0) {
            statusElement.textContent = "No publications found.";
            return;
        }

        const fragment = document.createDocumentFragment();

        data.forEach(publication => {
            const row = document.createElement("div");
            row.className = "publication-row";

            const title = document.createElement("div");
            title.className = "publication-title";

            const date = document.createElement("div");
            date.className = "publication-date";

            title.textContent =
                cleanText(publication.cite) ||
                cleanText(publication.title) ||
                "Untitled publication";

            date.textContent = formatDate(publication.date);

            row.appendChild(title);
            row.appendChild(date);

            fragment.appendChild(row);
        });

        publicationsElement.appendChild(fragment);

        statusElement.textContent =
            `${data.length} publications loaded.`;

        statusElement.className = "status success";

    } catch (error) {
        console.error("VESPERS publications error:", error);

        statusElement.textContent =
            `Unable to load publications: ${error.message}`;

        statusElement.className = "status error";
    }
}

loadPublications();
