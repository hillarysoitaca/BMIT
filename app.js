/* =========================================
   VESPERS PUBLICATIONS
   Canadian Light Source
========================================= */

// Cloudflare Worker URL
const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

// HTML elements
const status = document.getElementById("status");
const container = document.getElementById("publications");

// =========================================
// LOAD PUBLICATIONS
// =========================================

async function loadPublications() {

    status.textContent = "Loading publications...";
    status.className = "status";

    container.innerHTML = "";

    try {

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                `HTTP error: ${response.status}`
            );
        }

        const data = await response.json();

        // Handle common API response structures
        let publications = [];

        if (Array.isArray(data)) {

            publications = data;

        } else if (Array.isArray(data.results)) {

            publications = data.results;

        } else if (Array.isArray(data.publications)) {

            publications = data.publications;

        } else if (Array.isArray(data.data)) {

            publications = data.data;

        } else {

            throw new Error(
                "Unexpected publications API response format."
            );

        }

        // Clear loading message
        status.textContent = "";

        if (publications.length === 0) {

            status.textContent =
                "No publications are currently available.";

            return;

        }

        // Display number of publications
        status.textContent =
            `${publications.length} publications loaded.`;

        // Render publications
        publications.forEach(publication => {

            renderPublication(publication);

        });

    } catch (error) {

        console.error(
            "Error loading VESPERS publications:",
            error
        );

        status.textContent =
            "Unable to load publications. Please try again later.";

        status.className = "status error";

    }

}

// =========================================
// SANITIZE CITATION HTML
// =========================================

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

    function cleanNode(node) {

        const children = Array.from(node.childNodes);

        children.forEach(child => {

            if (child.nodeType === Node.TEXT_NODE) {
                return;
            }

            if (child.nodeType !== Node.ELEMENT_NODE) {

                child.remove();
                return;

            }

            if (!allowedTags.includes(child.tagName)) {

                // Preserve text inside unsupported elements
                const text = document.createTextNode(
                    child.textContent || ""
                );

                child.replaceWith(text);

                return;

            }

            // Remove all attributes except safe link attributes
            const attributes = Array.from(
                child.attributes
            );

            attributes.forEach(attribute => {

                child.removeAttribute(attribute.name);

            });

            // Handle links safely
            if (child.tagName === "A") {

                const originalHref =
                    node === doc.body
                        ? null
                        : null;

                // URLs will be handled below
                const href = child.getAttribute("href");

                if (href) {

                    try {

                        const url = new URL(
                            href,
                            "https://user.lightsource.ca"
                        );

                        if (
                            url.protocol === "https:" ||
                            url.protocol === "http:"
                        ) {

                            child.setAttribute(
                                "href",
                                url.href
                            );

                            child.setAttribute(
                                "target",
                                "_blank"
                            );

                            child.setAttribute(
                                "rel",
                                "noopener noreferrer"
                            );

                        } else {

                            child.replaceWith(
                                document.createTextNode(
                                    child.textContent
                                )
                            );

                            return;

                        }

                    } catch (error) {

                        child.replaceWith(
                            document.createTextNode(
                                child.textContent
                            )
                        );

                        return;

                    }

                }

            }

            cleanNode(child);

        });

    }

    cleanNode(doc.body);

    return doc.body.innerHTML;

}

// =========================================
// RENDER PUBLICATION
// =========================================

function renderPublication(publication) {

    const item = document.createElement("div");

    item.className = "publication-item";

    // Citation field
    const citation = document.createElement("div");

    citation.className = "publication-citation";

    const citationText =
        publication.cite ||
        publication.citation ||
        publication.title ||
        "";

    citation.innerHTML = sanitizeCitation(
        citationText
    );

    // Date field
    const date = document.createElement("div");

    date.className = "publication-date";

    const publicationDate =
        publication.date ||
        publication.year ||
        "";

    date.textContent = formatPublicationDate(
        publicationDate
    );

    // Append citation and date
    item.appendChild(citation);
    item.appendChild(date);

    // Append to publication list
    container.appendChild(item);

}

// =========================================
// FORMAT PUBLICATION DATE
// =========================================

function formatPublicationDate(value) {

    if (!value) {
        return "";
    }

    const dateString = String(value).trim();

    // Preserve year-only values
    if (/^\d{4}$/.test(dateString)) {
        return dateString;
    }

    // Handle dates like 2026-05-10
    const match = dateString.match(
        /^(\d{4})-(\d{2})-(\d{2})/
    );

    if (match) {

        return match[1];

    }

    // Handle dates like 10/05/2026
    const slashMatch = dateString.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
    );

    if (slashMatch) {

        return slashMatch[3];

    }

    // Fallback
    return dateString;

}

// =========================================
// INITIALIZE
// =========================================

document.addEventListener(
    "DOMContentLoaded",
    loadPublications
);
