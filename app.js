
const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

const status = document.getElementById("status");
const container = document.getElementById("publications");
const searchInput = document.getElementById("search");
const yearFilter = document.getElementById("yearFilter");
const categoryFilter = document.getElementById("categoryFilter");
const clearButton = document.getElementById("clearFilters");
const noResults = document.getElementById("noResults");

let allPublications = [];

function getCategory(citation) {
    const text = citation.replace(/<[^>]*>/g, " ").toLowerCase();

    if (/patent number:/.test(text)) {
        return "Patents";
    }

    if (
        /supervisor:|dissertation|thesis|university of/.test(text)
    ) {
        return "Theses";
    }

    if (
        /desalination|journal|materials|science|proceedings|letters|research|chemistry|physics|engineering|catalysis|advanced|acs|nature communications|scientific reports|small|water research|nano/i.test(text)
    ) {
        return "Journal articles";
    }

    return "Other publications";
}

// Safely preserve citation formatting and DOI links.
function createSafeCitation(html) {
    const template = document.createElement("template");
    template.innerHTML = html || "";

    const allowedTags = new Set([
        "EM", "I", "B", "STRONG", "SPAN",
        "A", "SUB", "SUP", "BR"
    ]);

    function clean(node) {
        [...node.childNodes].forEach(child => {
            if (child.nodeType !== Node.ELEMENT_NODE) {
                return;
            }

            if (!allowedTags.has(child.tagName)) {
                clean(child);
                child.replaceWith(...child.childNodes);
                return;
            }

            if (child.tagName === "A") {
                const href = child.getAttribute("href") || "";

                if (!/^https:\/\//i.test(href)) {
                    child.removeAttribute("href");
                } else {
                    child.setAttribute("target", "_blank");
                    child.setAttribute("rel", "noopener noreferrer");
                }
            }

            [...child.attributes].forEach(attribute => {
                if (
                    child.tagName !== "A" ||
                    !["href", "target", "rel"].includes(attribute.name)
                ) {
                    child.removeAttribute(attribute.name);
                }
            });

            clean(child);
        });
    }

    clean(template.content);

    return template.content.cloneNode(true);
}

function populateFilters() {
    const years = [...new Set(
        allPublications
            .map(item => item.date?.substring(0, 4))
            .filter(year => /^\d{4}$/.test(year))
    )].sort((a, b) => b - a);

    const categories = [...new Set(
        allPublications.map(item => item.category)
    )].sort();

    yearFilter.replaceChildren(
        new Option("All years", ""),
        ...years.map(year => new Option(year, year))
    );

    categoryFilter.replaceChildren(
        new Option("All categories", ""),
        ...categories.map(category =>
            new Option(category, category)
        )
    );
}

function renderPublications() {
    const search = searchInput.value.trim().toLowerCase();
    const selectedYear = yearFilter.value;
    const selectedCategory = categoryFilter.value;

    const filtered = allPublications.filter(publication => {
        const matchesSearch =
            !search || publication.searchText.includes(search);

        const matchesYear =
            !selectedYear ||
            publication.date?.startsWith(selectedYear);

        const matchesCategory =
            !selectedCategory ||
            publication.category === selectedCategory;

        return matchesSearch && matchesYear && matchesCategory;
    });

    container.replaceChildren();

    const fragment = document.createDocumentFragment();

    filtered.forEach(publication => {
        const row = document.createElement("article");
        row.className = "publication-row";

        const citation = document.createElement("div");
        citation.className = "publication-title";
        citation.appendChild(
            createSafeCitation(publication.cite)
        );

        const date = document.createElement("div");
        date.className = "publication-date";
        date.textContent = publication.date || "";

        row.append(citation, date);
        fragment.appendChild(row);
    });

    container.appendChild(fragment);

    status.textContent =
        `Showing ${filtered.length} of ${allPublications.length} publications`;

    noResults.hidden = filtered.length !== 0;
}

async function loadPublications() {
    try {
        status.textContent = "Loading publications...";

        const response = await fetch(API_URL, {
            headers: {
                "Accept": "application/json"
            },
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Unexpected API response.");
        }

        allPublications = data.map(publication => ({
            ...publication,
            category: getCategory(publication.cite || ""),
            searchText: (
                (publication.cite || "")
                    .replace(/<[^>]*>/g, " ") +
                " " +
                (publication.date || "")
            ).toLowerCase()
        }));

        populateFilters();
        renderPublications();

    } catch (error) {
        console.error("VESPERS publications error:", error);

        status.textContent =
            "Unable to load publications: " + error.message;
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
