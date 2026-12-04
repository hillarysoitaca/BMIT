
"use strict";

/* ==========================================
   VESPERS PUBLICATIONS APPLICATION
   Canadian Light Source
========================================== */

const API_URL =
    "https://user.lightsource.ca/api/v1/publications/vespers/";

/* CONFIGURATION */

const PAGE_SIZE = 10;

const ALLOWED_TAGS = new Set([
    "EM", "STRONG", "B", "I", "SPAN", "A", "SUB", "SUP"
]);

/* DOM ELEMENTS */

const elements = {
    search: document.getElementById("searchInput"),
    clearSearch: document.getElementById("clearSearch"),
    year: document.getElementById("yearFilter"),
    category: document.getElementById("categoryFilter"),
    sort: document.getElementById("sortOrder"),
    clearFilters: document.getElementById("clearFilters"),
    summary: document.getElementById("filterSummary"),
    status: document.getElementById("statusMessage"),
    publications: document.getElementById("publications"),
    pagination: document.getElementById("pagination")
};

/* APPLICATION STATE */

let allPublications = [];
let filteredPublications = [];
let currentPage = 1;

/* ==========================================
   CATEGORY CLASSIFICATION

   Categories are inferred from citation text.
   The API does not supply a dedicated category
   field in the response structure.
========================================== */

function getCategory(citation) {

    const text = citation
        .replace(/<[^>]*>/g, " ")
        .toLowerCase();

    if (
        /\bpatent\b/.test(text) ||
        /\bpatent number\b/.test(text)
    ) {
        return "Patent";
    }

    if (
        /\bthesis\b/.test(text) ||
        /\bdissertation\b/.test(text)
    ) {
        return "Thesis / Dissertation";
    }

    if (
        /\bconference proceedings\b/.test(text) ||
        /\bproceedings of\b/.test(text) ||
        /\bin proceedings\b/.test(text)
    ) {
        return "Conference Paper";
    }

    if (
        /\bbook chapter\b/.test(text) ||
        /\bin edited volume\b/.test(text)
    ) {
        return "Book Chapter";
    }

    if (
        /\bbook\b/.test(text) &&
        !/\bjournal\b/.test(text)
    ) {
        return "Book";
    }

    return "Journal Article";
}

/* ==========================================
   PROCESS API DATA
========================================== */

function normalizePublications(response) {

    // Support either a direct array or a results array.
    const records = Array.isArray(response)
        ? response
        : Array.isArray(response?.results)
            ? response.results
            : [];

    return records
        .filter(item => item && typeof item.cite === "string")
        .map((item, index) => {

            const citation = item.cite;
            const date = item.date || "";

            const parsedDate = date
                ? new Date(date)
                : null;

            const validDate = parsedDate &&
                !Number.isNaN(parsedDate.getTime());

            const year = validDate
                ? parsedDate.getFullYear()
                : null;

            const category = getCategory(citation);

            const citationText = getCitationText(citation);

            const doiMatch = citationText.match(
                /\b10\.\d{4,9}\/[^\s,;]+/i
            );

            const doi = doiMatch
                ? doiMatch[0].replace(/[.)]+$/, "")
                : "";

            const links = getCitationLinks(citation);

            return {
                id: index,
                citation,
                citationText,
                date,
                timestamp: validDate
                    ? parsedDate.getTime()
                    : 0,
                year,
                category,
                doi,
                links
            };
        });
}

/* ==========================================
   EXTRACT CITATION TEXT
========================================== */

function getCitationText(html) {

    const documentFragment = new DOMParser()
        .parseFromString(html, "text/html");

    return documentFragment.body.textContent
        .replace(/\s+/g, " ")
        .trim();
}

/* ==========================================
   EXTRACT PUBLICATION LINKS
========================================== */

function getCitationLinks(html) {

    const doc = new DOMParser()
        .parseFromString(html, "text/html");

    return Array.from(doc.querySelectorAll("a[href]"))
        .map(anchor => anchor.getAttribute("href"))
        .filter(href => {
            try {
                const url = new URL(href, API_URL);
                return ["http:", "https:"].includes(url.protocol);
            } catch {
                return false;
            }
        });
}

/* ==========================================
   SAFE CITATION RENDERING

   Retains basic citation formatting while
   removing unsafe elements and attributes.
========================================== */

function appendSafeNodes(sourceNode, destination) {

    sourceNode.childNodes.forEach(node => {

        if (node.nodeType === Node.TEXT_NODE) {
            destination.appendChild(
                document.createTextNode(node.textContent)
            );
            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) {
            return;
        }

        const tag = node.tagName;

        if (!ALLOWED_TAGS.has(tag)) {
            appendSafeNodes(node, destination);
            return;
        }

        const safeElement = document.createElement(
            tag.toLowerCase()
        );

        if (tag === "A") {

            const href = node.getAttribute("href");

            try {
                const url = new URL(href, API_URL);

                if (
                    ["http:", "https:"].includes(url.protocol)
                ) {
                    safeElement.href = url.href;
                    safeElement.target = "_blank";
                    safeElement.rel = "noopener noreferrer";
                }
            } catch {
                // Invalid link: retain text only.
            }
        }

        appendSafeNodes(node, safeElement);

        destination.appendChild(safeElement);
    });
}

function createCitationElement(html) {

    const source = new DOMParser()
        .parseFromString(html, "text/html");

    const container = document.createElement("div");

    appendSafeNodes(source.body, container);

    return container;
}

/* ==========================================
   POPULATE FILTER DROPDOWNS
========================================== */

function populateFilters() {

    const years = [...new Set(
        allPublications
            .map(item => item.year)
            .filter(Boolean)
    )].sort((a, b) => b - a);

    const categories = [...new Set(
        allPublications.map(item => item.category)
    )].sort();

    elements.year.innerHTML =
        '<option value="">All years</option>';

    years.forEach(year => {

        const option = document.createElement("option");

        option.value = year;
        option.textContent = year;

        elements.year.appendChild(option);
    });

    elements.category.innerHTML =
        '<option value="">All categories</option>';

    categories.forEach(category => {

        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        elements.category.appendChild(option);
    });
}

/* ==========================================
   FILTER AND SEARCH
========================================== */

function applyFilters() {

    const searchTerm = elements.search.value
        .trim()
        .toLowerCase();

    const selectedYear = elements.year.value;
    const selectedCategory = elements.category.value;

    filteredPublications = allPublications.filter(item => {

        const matchesSearch = !searchTerm ||
            item.citationText.toLowerCase().includes(searchTerm) ||
            item.doi.toLowerCase().includes(searchTerm);

        const matchesYear = !selectedYear ||
            String(item.year) === selectedYear;

        const matchesCategory = !selectedCategory ||
            item.category === selectedCategory;

        return matchesSearch &&
            matchesYear &&
            matchesCategory;
    });

    sortPublications();

    currentPage = 1;

    renderPublications();
}

/* ==========================================
   SORTING
========================================== */

function sortPublications() {

    const sortValue = elements.sort.value;

    filteredPublications.sort((a, b) => {

        if (sortValue === "oldest") {
            return a.timestamp - b.timestamp;
        }

        if (sortValue === "title") {
            return a.citationText.localeCompare(
                b.citationText
            );
        }

        return b.timestamp - a.timestamp;
    });
}

/* ==========================================
   RENDER PUBLICATIONS
========================================== */

function renderPublications() {

    const total = filteredPublications.length;

    const totalPages = Math.ceil(total / PAGE_SIZE);

    const start = (currentPage - 1) * PAGE_SIZE;

    const pageItems = filteredPublications.slice(
        start,
        start + PAGE_SIZE
    );

    elements.summary.textContent =
        `Showing ${total ? start + 1 : 0}–${Math.min(start + PAGE_SIZE, total)} of ${allPublications.length === total ? total : total} matching publications`;

    elements.publications.replaceChildren();

    elements.status.hidden = true;
    elements.publications.hidden = false;

    if (!total) {

        elements.publications.innerHTML = `
            <div class="empty-state">
                <h3>No publications found</h3>
                <p>Try changing your search or filters.</p>
            </div>
        `;

        elements.pagination.hidden = true;

        elements.summary.textContent =
            "No matching publications";

        return;
    }

    pageItems.forEach(item => {

        const card = document.createElement("article");

        card.className = "publication-card";

        const meta = document.createElement("div");

        meta.className = "publication-meta";

        if (item.year) {

            const year = document.createElement("span");

            year.className = "year-label";
            year.textContent = item.year;

            meta.appendChild(year);
        }

        const category = document.createElement("span");

        category.className = "category-label";
        category.textContent = item.category;

        meta.appendChild(category);

        const citation = document.createElement("div");

        citation.className = "publication-citation";

        citation.appendChild(
            createCitationElement(item.citation)
        );

        card.appendChild(meta);
        card.appendChild(citation);

        const publicationUrl =
            item.links[0] ||
            (item.doi
                ? `https://doi.org/${encodeURIComponent(item.doi)}`
                : null);

        if (publicationUrl) {

            const actions = document.createElement("div");

            actions.className = "publication-actions";

            const link = document.createElement("a");

            link.className = "publication-link";
            link.href = publicationUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "View publication ↗";

            actions.appendChild(link);
            card.appendChild(actions);
        }

        elements.publications.appendChild(card);
    });

    renderPagination(totalPages);
}

/* ==========================================
   PAGINATION
========================================== */

function renderPagination(totalPages) {

    elements.pagination.replaceChildren();

    elements.pagination.hidden = totalPages <= 1;

    if (totalPages <= 1) {
        return;
    }

    const previous = createPageButton(
        "Previous",
        currentPage - 1,
        currentPage === 1
    );

    elements.pagination.appendChild(previous);

    for (let page = 1; page <= totalPages; page++) {

        const button = createPageButton(
            page,
            page,
            false
        );

        if (page === currentPage) {
            button.classList.add("active");
            button.setAttribute("aria-current", "page");
        }

        elements.pagination.appendChild(button);
    }

    const next = createPageButton(
        "Next",
        currentPage + 1,
        currentPage === totalPages
    );

    elements.pagination.appendChild(next);
}

function createPageButton(label, page, disabled) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = "page-button";
    button.textContent = label;
    button.disabled = disabled;

    button.addEventListener("click", () => {

        currentPage = page;

        renderPublications();

        elements.publications.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    return button;
}

/* ==========================================
   CLEAR FILTERS
========================================== */

function clearFilters() {

    elements.search.value = "";
    elements.year.value = "";
    elements.category.value = "";
    elements.sort.value = "newest";

    updateSearchButton();

    applyFilters();
}

function updateSearchButton() {

    elements.clearSearch.classList.toggle(
        "visible",
        elements.search.value.length > 0
    );
}

/* ==========================================
   LOAD PUBLICATIONS FROM API
========================================== */

async function loadPublications() {

    elements.status.hidden = false;
    elements.status.classList.remove("error-message");
    elements.status.innerHTML = `
        <div class="loader"></div>
        <p>Retrieving VESPERS publications...</p>
    `;

    elements.publications.hidden = true;
    elements.pagination.hidden = true;

    try {

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            cache: "no-cache"
        });

        if (!response.ok) {
            throw new Error(
                `API returned HTTP ${response.status}`
            );
        }

        const data = await response.json();

        allPublications = normalizePublications(data);

        if (!allPublications.length) {
            throw new Error(
                "The API returned no usable publication records."
            );
        }

        populateFilters();

        applyFilters();

    } catch (error) {

        console.error(
            "VESPERS publications loading error:",
            error
        );

        elements.status.hidden = false;
        elements.status.classList.add("error-message");

        elements.status.innerHTML = `
            <h3>Unable to load publications</h3>
            <p>${escapeHTML(error.message)}</p>
            <button id="retryButton" type="button">
                Try again
            </button>
        `;

        document.getElementById("retryButton")
            .addEventListener("click", loadPublications);
    }
}

/* ==========================================
   HTML ESCAPING
========================================== */

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

/* ==========================================
   EVENT LISTENERS
========================================== */

elements.search.addEventListener("input", () => {

    updateSearchButton();
    applyFilters();
});

elements.clearSearch.addEventListener("click", () => {

    elements.search.value = "";

    updateSearchButton();
    applyFilters();

    elements.search.focus();
});

elements.year.addEventListener("change", applyFilters);

elements.category.addEventListener("change", applyFilters);

elements.sort.addEventListener("change", () => {

    sortPublications();

    currentPage = 1;

    renderPublications();
});

elements.clearFilters.addEventListener(
    "click",
    clearFilters
);

/* ==========================================
   INITIALIZE
========================================== */

loadPublications();
