```javascript
/* =========================================
   VESPERS PUBLICATIONS
   Canadian Light Source
========================================= */

const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

/* =========================================
   DOM ELEMENTS
========================================= */

const status = document.getElementById("status");
const container = document.getElementById("publications");

const searchInput = document.getElementById("search");
const yearFilter = document.getElementById("yearFilter");
const categoryFilter = document.getElementById("categoryFilter");

const clearButton = document.getElementById("clearFilters");
const noResults = document.getElementById("noResults");
const filterSummary = document.getElementById("filterSummary");

/* =========================================
   STATE
========================================= */

let allPublications = [];

let selectedYear = "All";
let selectedCategory = "All";
let searchTerm = "";

/* =========================================
   PUBLICATION TYPES
========================================= */

const CATEGORY_ORDER = [
    "All",
    "Journal articles",
    "Theses",
    "Conference papers",
    "Patents",
    "Other publications"
];

/* =========================================
   GET PUBLICATION YEAR
========================================= */

function getYear(item) {

    const date = String(item.date || "");

    const match = date.match(/\b(19|20)\d{2}\b/);

    return match ? match[0] : "Unknown";
}

/* =========================================
   GET PUBLICATION CATEGORY
========================================= */

function getCategory(item) {

    const citation = stripHTML(
        String(item.cite || "")
    ).toLowerCase();

    /* Thesis and dissertation */

    if (
        /\b(thesis|theses|dissertation|dissertations)\b/i.test(citation)
    ) {
        return "Theses";
    }

    /* Patents */

    if (
        /\b(patent|patents|patent application)\b/i.test(citation)
    ) {
        return "Patents";
    }

    /* Conference publications */

    if (
        /\b(conference paper|conference proceedings|proceedings of|proceedings paper|symposium proceedings)\b/i.test(citation)
    ) {
        return "Conference papers";
    }

    /* Journal articles */

    if (
        /\b(journal|vol\.|volume|doi:|doi\.org|issn)\b/i.test(citation)
    ) {
        return "Journal articles";
    }

    /* Remaining publications */

    return "Other publications";
}

/* =========================================
   STRIP HTML FOR SEARCH
========================================= */

function stripHTML(html) {

    const temporaryElement = document.createElement("div");

    temporaryElement.innerHTML = html;

    return temporaryElement.textContent || "";
}

/* =========================================
   POPULATE CATEGORY FILTERS
========================================= */

function populateCategoryFilters() {

    categoryFilter.innerHTML = "";

    CATEGORY_ORDER.forEach(category => {

        const count = category === "All"
            ? allPublications.length
            : allPublications.filter(
                item => getCategory(item) === category
            ).length;

        const button = document.createElement("button");

        button.type = "button";
        button.className = "filter-pill";

        if (selectedCategory === category) {
            button.classList.add("active");
        }

        button.innerHTML = `
            <span>${category}</span>
            <span class="pill-count">${count}</span>
        `;

        button.addEventListener("click", () => {

            selectedCategory = category;

            populateCategoryFilters();

            renderPublications();

        });

        categoryFilter.appendChild(button);

    });

}

/* =========================================
   POPULATE YEAR FILTERS
========================================= */

function populateYearFilters() {

    yearFilter.innerHTML = "";

    const years = [
        "All",
        ...new Set(
            allPublications
                .map(item => getYear(item))
                .filter(year => year !== "Unknown")
        )
    ];

    years.sort((a, b) => {

        if (a === "All") return -1;
        if (b === "All") return 1;

        return Number(b) - Number(a);

    });

    years.forEach(year => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "filter-pill";

        if (selectedYear === year) {
            button.classList.add("active");
        }

        button.textContent = year;

        button.addEventListener("click", () => {

            selectedYear = year;

            populateYearFilters();

            renderPublications();

        });

        yearFilter.appendChild(button);

    });

}

/* =========================================
   FILTER PUBLICATIONS
========================================= */

function getFilteredPublications() {

    return allPublications.filter(item => {

        const citation = stripHTML(
            String(item.cite || "")
        ).toLowerCase();

        const year = getYear(item);

        const category = getCategory(item);

        const matchesSearch =
            citation.includes(searchTerm);

        const matchesYear =
            selectedYear === "All" ||
            year === selectedYear;

        const matchesCategory =
            selectedCategory === "All" ||
            category === selectedCategory;

        return (
            matchesSearch &&
            matchesYear &&
            matchesCategory
        );

    });

}

/* =========================================
   FORMAT PUBLICATION DATE
========================================= */

function formatDate(dateValue) {

    if (!dateValue) {
        return "";
    }

    return String(dateValue);

}

/* =========================================
   RENDER PUBLICATIONS
========================================= */

function renderPublications() {

    const filteredPublications =
        getFilteredPublications();

    container.innerHTML = "";

    filterSummary.textContent =
        `Showing ${filteredPublications.length} of ${allPublications.length} publications`;

    status.textContent =
        `${filteredPublications.length} publications displayed.`;

    noResults.hidden =
        filteredPublications.length !== 0;

    if (filteredPublications.length === 0) {
        return;
    }

    filteredPublications.forEach((item, index) => {

        const publication = document.createElement("article");

        publication.className = "publication-row";

        const citation = item.cite || "Publication information unavailable";

        const date = formatDate(item.date);

        const category = getCategory(item);

        const year = getYear(item);

        publication.innerHTML = `

            <div class="publication-content">

                <div class="publication-title">
                    ${citation}
                </div>

            </div>

            <div class="publication-meta">

                <div class="publication-date">
                    ${date}
                </div>

                <span class="publication-category">
                    ${category}
                </span>

            </div>

        `;

        container.appendChild(publication);

    });

}

/* =========================================
   SEARCH
========================================= */

searchInput.addEventListener("input", () => {

    searchTerm = searchInput.value
        .trim()
        .toLowerCase();

    renderPublications();

});

/* =========================================
   CLEAR FILTERS
========================================= */

clearButton.addEventListener("click", () => {

    searchInput.value = "";

    searchTerm = "";

    selectedYear = "All";

    selectedCategory = "All";

    populateCategoryFilters();

    populateYearFilters();

    renderPublications();

});

/* =========================================
   LOAD PUBLICATIONS
========================================= */

async function loadPublications() {

    try {

        status.textContent =
            "Loading VESPERS publications...";

        filterSummary.textContent =
            "Loading publications...";

        const response = await fetch(API_URL);

        if (!response.ok) {

            throw new Error(
                `HTTP error: ${response.status}`
            );

        }

        const data = await response.json();

        /*
         * Supports a direct array or common
         * API response wrappers.
         */

        let publications = [];

        if (Array.isArray(data)) {

            publications = data;

        } else if (Array.isArray(data.results)) {

            publications = data.results;

        } else if (Array.isArray(data.publications)) {

            publications = data.publications;

        } else if (Array.isArray(data.data)) {

            publications = data.data;

        } else if (Array.isArray(data.data?.results)) {

            publications = data.data.results;

        }

        if (!publications.length) {

            throw new Error(
                "No publication records were found."
            );

        }

        /*
         * Keep records that have citation data.
         */

        allPublications = publications.filter(item => {

            return item && item.cite;

        });

        /*
         * Sort by date, newest first.
         */

        allPublications.sort((a, b) => {

            return String(b.date || "")
                .localeCompare(String(a.date || ""));

        });

        populateCategoryFilters();

        populateYearFilters();

        renderPublications();

        status.textContent =
            `${allPublications.length} publications loaded.`;

    } catch (error) {

        console.error(
            "Error loading VESPERS publications:",
            error
        );

        status.textContent =
            "Unable to load publications. Please try again later.";

        filterSummary.textContent =
            "Publications unavailable";

        container.innerHTML = "";

    }

}

/* =========================================
   INITIALIZE
========================================= */

loadPublications();
```
