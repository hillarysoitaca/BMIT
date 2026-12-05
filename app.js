
const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

const status = document.getElementById("status");
const container = document.getElementById("publications");
const searchInput = document.getElementById("search");
const yearFilter = document.getElementById("yearFilter");
const categoryFilter = document.getElementById("categoryFilter");
const clearButton = document.getElementById("clearFilters");
const noResults = document.getElementById("noResults");

let publications = [];

function getYear(date) {
    const match = String(date || "").match(/\b(19|20)\d{2}\b/);
    return match ? match[0] : "";
}

// Categories are inferred from citation text because
// the current API response does not provide a category field.
function getCategory(citation) {
    const text = String(citation || "")
        .replace(/<[^>]*>/g, " ")
        .toLowerCase();

    if (/\b(patent|patent number)\b/.test(text)) {
        return "Patents";
    }

    if (/\b(thesis|dissertation)\b/.test(text)) {
        return "Theses";
    }

    if (
        /\b(journal|vol\.|volume|proceedings|desalination|applied catalysis|advanced materials|scientific reports)\b/.test(text)
    ) {
        return "Journal articles";
    }

    return "Other publications";
}

function safeCitation(html) {
    const template = document.createElement("template");
    template.innerHTML = html || "";

    const allowed = [
        "EM", "I", "STRONG", "B", "SPAN",
        "A", "SUB", "SUP", "BR"
    ];

    function clean(parent) {
        [...parent.children].forEach(element => {
            if (!allowed.includes(element.tagName)) {
                clean(element);
                element.replaceWith(...element.childNodes);
                return;
            }

            if (element.tagName === "A") {
                const href = element.getAttribute("href") || "";

                if (/^https:\/\/(dx\.)?doi\.org\//i.test(href)) {
                    element.setAttribute("target", "_blank");
                    element.setAttribute("rel", "noopener noreferrer");
                } else {
                    element.removeAttribute("href");
                }
            }

            [...element.attributes].forEach(attribute => {
                if (
                    element.tagName !== "A" ||
                    !["href", "target", "rel"].includes(attribute.name)
                ) {
                    element.removeAttribute(attribute.name);
                }
            });

            clean(element);
        });
    }

    clean(template.content);
    return template.content;
}

function populateFilters() {
    const years = [...new Set(
        publications
            .map(item => item.year)
            .filter(Boolean)
    )].sort((a, b) => Number(b) - Number(a));

    yearFilter.replaceChildren();
    yearFilter.add(new Option("All years", ""));

    years.forEach(year => {
        yearFilter.add(new Option(year, year));
    });

    const categories = [
        "Journal articles",
        "Theses",
        "Patents",
        "Other publications"
    ];

    categoryFilter.replaceChildren();
    categoryFilter.add(new Option("All categories", ""));

    categories.forEach(category => {
        categoryFilter.add(new Option(category, category));
    });
}

function renderPublications() {
    const query = searchInput.value.trim().toLowerCase();
    const year = yearFilter.value;
    const category = categoryFilter.value;

    const filtered = publications.filter(item => {
        const matchesSearch =
            !query || item.searchText.includes(query);

        const matchesYear =
            !year || item.year === year;

        const matchesCategory =
            !category || item.category === category;

        return matchesSearch && matchesYear && matchesCategory;
    });

    container.replaceChildren();

    const fragment = document.createDocumentFragment();

    filtered.forEach(item => {
        const row = document.createElement("article");
        row.className = "publication-row";

        const citation = document.createElement("div");
        citation.className = "publication-title";
        citation.appendChild(safeCitation(item.cite));

        const date = document.createElement("div");
        date.className = "publication-date";
        date.textContent = item.date || "";

        row.append(citation, date);
        fragment.appendChild(row);
    });

    container.appendChild(fragment);

    status.textContent =
        `Showing ${filtered.length} of ${publications.length} publications`;

    noResults.hidden = filtered.length > 0;
}

async function loadPublications() {
    try {
        status.textContent = "Loading publications...";

        const response = await fetch(API_URL, {
            headers: {
                Accept: "application/json"
            },
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("The API did not return a publication list.");
        }

        publications = data.map(item => {
            const cite = item.cite || "";

            return {
                cite,
                date: item.date || "",
                year: getYear(item.date),
                category: getCategory(cite),
                searchText: (
                    cite.replace(/<[^>]*>/g, " ") +
                    " " + (item.date || "")
                ).toLowerCase()
            };
        });

        populateFilters();
        renderPublications();

    } catch (error) {
        console.error("VESPERS error:", error);
        status.textContent = "Unable to load publications: " + error.message;
    }
}

searchInput.addEventListener("input", renderPublications);
yearFilter.addEventListener("change", renderPublications);
categoryFilter.addEventListener("change", renderPublications);

clearButton.addEventListener("click", () => {
    searchInput.value = "";
    yearFilter.value = "";
    categoryFilter.value = "";
    renderPublications();
});

loadPublications();
