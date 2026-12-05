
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

        const data = await response.json();

        console.log("FULL API DATA:", data);
        console.log("FIRST RECORD:", data[0]);
        console.log("FIRST RECORD KEYS:", Object.keys(data[0] || {}));
        console.log("FIRST CITATION:", data[0]?.cite);

        container.replaceChildren();

        data.forEach((publication, index) => {
            const row = document.createElement("div");
            row.className = "publication-row";

            const citation = document.createElement("div");
            citation.className = "publication-title";

            citation.textContent =
                publication.cite ||
                "CITE FIELD NOT FOUND - Record " + index;

            const date = document.createElement("div");
            date.className = "publication-date";
            date.textContent = publication.date || "";

            row.append(citation, date);
            container.appendChild(row);
        });

        status.textContent = `${data.length} publications loaded.`;

    } catch (error) {
        console.error("ERROR:", error);
        status.textContent = error.message;
    }
}

loadPublications();
