```javascript
/* =========================================
   BMIT PUBLICATIONS
   CANADIAN LIGHT SOURCE

   Features:
   - Live publication search
   - Year filter
   - Category filter
   - Clear filters
   - Dynamic publication count
   - Automatic year detection
   - Divider after every publication
========================================= */


/* =========================================
   API CONFIGURATION
========================================= */

const API_URL =
    "https://bmit.hillarysoitta.workers.dev/";


/* =========================================
   HTML ELEMENTS
========================================= */

const searchInput = document.getElementById("search");
const yearFilter = document.getElementById("yearFilter");
const categoryFilter = document.getElementById("categoryFilter");
const clearButton = document.getElementById("clearFilters");
const status = document.getElementById("status");

const publicationsContainer =
    document.getElementById("publications");

const noResults =
    document.getElementById("noResults");


/* =========================================
   PUBLICATION DATA
========================================= */

let allPublications = [];
let filteredPublications = [];


/* =========================================
   LOAD PUBLICATIONS
========================================= */

async function loadPublications() {

    try {

        status.textContent = "Loading publications...";
        status.className = "status";

        publicationsContainer.innerHTML = "";
        noResults.hidden = true;

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                `API request failed: ${response.status}`
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error(
                "Unexpected API response. Expected a JSON array."
            );
        }

        allPublications = data.map((publication, index) => {

            const citationHTML = publication.cite || "";

            const citationText = getPlainText(citationHTML);

            const date = String(publication.date || "");

            const year = extractYear(date);

            const category = determineCategory(
                citationText,
                citationHTML
            );

            return {
                id: index,
                citationHTML,
                citationText,
                date,
                year,
                category,

                searchText: [
                    citationText,
                    date,
                    year,
                    category
                ].join(" ").toLowerCase()
            };

        });

        populateYearFilter();

        applyFilters();

    } catch (error) {

        console.error("BMIT Publications Error:", error);

        status.textContent =
            "Unable to load publications. Please try again later.";

        status.className = "status error";

    }

}


/* =========================================
   EXTRACT PLAIN TEXT
========================================= */

function getPlainText(html) {

    const parser = new DOMParser();

    const documentData = parser.parseFromString(
        html,
        "text/html"
    );

    return documentData.body.textContent
        .replace(/\s+/g, " ")
        .trim();

}


/* =========================================
   EXTRACT PUBLICATION YEAR
========================================= */

function extractYear(date) {

    if (!date) return "";

    const match = String(date).match(/\b(19|20)\d{2}\b/);

    return match ? match[0] : "";

}


/* =========================================
   DETERMINE PUBLICATION CATEGORY
========================================= */

function determineCategory(text, html) {

    const citation = String(text || "").toLowerCase();

    const citationHTML = String(html || "").toLowerCase();

    if (
        /\b(thesis|dissertation|doctoral thesis|master'?s thesis|ph\.?d\.?\s+thesis)\b/i.test(citation)
    ) {
        return "Theses";
    }

    if (
        /\b(patent|patent application|international patent)\b/i.test(citation) ||
        /\b(wo|us|ca|ep)\s?\d{4,}/i.test(citation)
    ) {
        return "Patents";
    }

    if (
        /\bdoi\b/i.test(citation) ||
        /doi\.org/i.test(citationHTML) ||
        /\b(vol\.?|volume)\s*\d+/i.test(citation) ||
        /\b(journal|journal of|phys\.|physical review|appl\.|applied physics|scientific reports|nature|science)\b/i.test(citation)
    ) {
        return "Journal articles";
    }

    return "Other publications";

}


/* =========================================
   POPULATE YEAR FILTER
========================================= */

function populateYearFilter() {

    const years = [
        ...new Set(
            allPublications
                .map(publication => publication.year)
                .filter(Boolean)
        )
    ];

    years.sort((a, b) => Number(b) - Number(a));

    yearFilter.innerHTML =
        '<option value="all">All years</option>';

    years.forEach(year => {

        const option = document.createElement("option");

        option.value = year;
        option.textContent = year;

        year
