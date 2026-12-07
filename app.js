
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

        yearFilter.appendChild(option);

    });

}


/* =========================================
   APPLY SEARCH AND FILTERS
========================================= */

function applyFilters() {

    const searchTerm =
        searchInput.value.trim().toLowerCase();

    const selectedYear = yearFilter.value;

    const selectedCategory = categoryFilter.value;

    filteredPublications = allPublications.filter(publication => {

        const matchesSearch =
            !searchTerm ||
            publication.searchText.includes(searchTerm);

        const matchesYear =
            selectedYear === "all" ||
            publication.year === selectedYear;

        const matchesCategory =
            selectedCategory === "all" ||
            publication.category === selectedCategory;

        return (
            matchesSearch &&
            matchesYear &&
            matchesCategory
        );

    });

    renderPublications();

}


/* =========================================
   DISPLAY PUBLICATIONS
========================================= */

function renderPublications() {

    publicationsContainer.innerHTML = "";

    status.textContent =
        `Showing ${filteredPublications.length} of ${allPublications.length} publications.`;

    if (filteredPublications.length === 0) {

        noResults.hidden = false;

        return;

    }

    noResults.hidden = true;

    const fragment = document.createDocumentFragment();

    filteredPublications.forEach(publication => {

        // Publication wrapper

        const item = document.createElement("article");

        item.className = "publication-item";


        // Citation

        const citation = document.createElement("div");

        citation.className = "publication-citation";

        citation.innerHTML =
            sanitizeCitation(publication.citationHTML);


        // Publication year

        const date = document.createElement("div");

        date.className = "publication-date";

        date.textContent = publication.year;


        // Add citation and year

        item.appendChild(citation);

        item.appendChild(date);


        // Add publication to list

        fragment.appendChild(item);


        // Divider OUTSIDE the publication wrapper

        const divider = document.createElement("div");

        divider.className = "publication-divider";

        fragment.appendChild(divider);

    });

    publicationsContainer.appendChild(fragment);

}


/* =========================================
   SANITIZE CITATION HTML
========================================= */

function sanitizeCitation(html) {

    const parser = new DOMParser();

    const doc = parser.parseFromString(
        html || "",
        "text/html"
    );

    const allowedTags = [
        "A",
        "EM",
        "I",
        "STRONG",
        "B",
        "SUP",
        "SUB",
        "SPAN"
    ];

    function cleanNode(parent) {

        Array.from(parent.childNodes).forEach(node => {

            if (node.nodeType === Node.TEXT_NODE) {
                return;
            }

            if (node.nodeType !== Node.ELEMENT_NODE) {

                node.remove();

                return;

            }

            if (!allowedTags.includes(node.tagName)) {

                node.replaceWith(
                    document.createTextNode(
                        node.textContent || ""
                    )
                );

                return;

            }

            const href =
                node.tagName === "A"
                    ? node.getAttribute("href")
                    : null;

            Array.from(node.attributes).forEach(attribute => {
                node.removeAttribute(attribute.name);
            });

            if (node.tagName === "A" && href) {

                try {

                    const url = new URL(
                        href,
                        "https://user.lightsource.ca"
                    );

                    if (
                        url.protocol === "https:" ||
                        url.protocol === "http:"
                    ) {

                        node.setAttribute("href", url.href);
                        node.setAttribute("target", "_blank");

                        node.setAttribute(
                            "rel",
                            "noopener noreferrer"
                        );

                    } else {

                        node.replaceWith(
                            document.createTextNode(
                                node.textContent
                            )
                        );

                        return;

                    }

                } catch (error) {

                    node.replaceWith(
                        document.createTextNode(
                            node.textContent
                        )
                    );

                    return;

                }

            }

            cleanNode(node);

        });

    }

    cleanNode(doc.body);

    return doc.body.innerHTML;

}


/* =========================================
   CLEAR ALL FILTERS
========================================= */

function clearFilters() {

    searchInput.value = "";

    yearFilter.value = "all";

    categoryFilter.value = "all";

    applyFilters();

}


/* =========================================
   EVENT LISTENERS
========================================= */

searchInput.addEventListener("input", applyFilters);

yearFilter.addEventListener("change", applyFilters);

categoryFilter.addEventListener("change", applyFilters);

clearButton.addEventListener("click", clearFilters);


/* =========================================
   INITIALIZE WEBSITE
========================================= */

loadPublications();
