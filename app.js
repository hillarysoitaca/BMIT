
const API_URL = "https://user.lightsource.ca/api/v1/publications/vespers/?format=json";

async function loadPublications() {
    const container = document.getElementById("publications");

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        // Support both paginated and direct-list API responses
        const publications = Array.isArray(data)
            ? data
            : data.results;

        if (!Array.isArray(publications)) {
            throw new Error("Unexpected API response format.");
        }

        if (publications.length === 0) {
            container.textContent = "No publications found.";
            return;
        }

        container.innerHTML = "";

        publications.forEach(publication => {
            const row = document.createElement("div");
            row.className = "publication-row";

            const title = document.createElement("div");
            title.className = "publication-title";

            const date = document.createElement("div");
            date.className = "publication-date";

            // Adjust these field names if your API uses different names
            title.textContent =
                publication.title ||
                publication.citation ||
                publication.reference ||
                "Untitled publication";

            date.textContent =
                publication.date ||
                publication.publication_date ||
                publication.year ||
                "";

            row.appendChild(title);
            row.appendChild(date);

            container.appendChild(row);
        });

    } catch (error) {
        console.error("Error loading publications:", error);

        container.innerHTML =
            '<div class="error-message">Unable to load publications. Please try again later.</div>';
    }
}

loadPublications();
