
const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

const status = document.getElementById("status");
const container = document.getElementById("publications");

async function loadPublications() {
    try {
        status.textContent = "Loading publications...";

        const response = await fetch(API_URL, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const publications = await response.json();

        if (!Array.isArray(publications)) {
            throw new Error("Invalid publication data.");
        }

        container.replaceChildren();

        publications.forEach(publication => {
            const row = document.createElement("div");
            row.className = "publication-row";

            const citation = document.createElement("div");
            citation.className = "publication-title";

            // The API uses "cite", NOT "title".
            citation.innerHTML = publication.cite || "Citation unavailable";

            const date = document.createElement("div");
            date.className = "publication-date";

            date.textContent = publication.date || "";

            row.appendChild(citation);
            row.appendChild(date);

            container.appendChild(row);
        });

        status.textContent =
            `${publications.length} publications loaded.`;

        status.className = "status success";

    } catch (error) {
        console.error(error);

        status.textContent =
            "Unable to load publications: " + error.message;

        status.className = "status error";
    }
}

loadPublications();
