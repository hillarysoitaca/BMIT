/* =========================================
   VESPERS PUBLICATIONS
   CANADIAN LIGHT SOURCE
========================================= */

// Cloudflare Worker API
const API_URL =
    "https://cls-publications-proxy.hillarysoitta.workers.dev/";

// HTML Elements
const status = document.getElementById("status");

const publicationsContainer =
    document.getElementById("publications");


/* =========================================
   LOAD PUBLICATIONS
========================================= */

async function loadPublications() {

    try {

        status.textContent = "Loading publications...";

        status.className = "status";

        publicationsContainer.innerHTML = "";


        // Fetch publications from API
        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });


        // Check API response
        if (!response.ok) {

            throw new Error(
                "HTTP error: " + response.status
            );

        }


        // Convert response to JSON
        const publications = await response.json();


        // Verify response format
        if (!Array.isArray(publications)) {

            throw new Error(
                "Unexpected API response format."
            );

        }


        // Check for empty results
        if (publications.length === 0) {

            status.textContent =
                "No publications are currently available.";

            return;

        }


        // Clear status and show count
        status.textContent =
            `${publications.length} publications loaded.`;


        // Display publications
        publications.forEach(publication => {

            renderPublication(publication);

        });


    } catch (error) {

        console.error(
            "VESPERS Publications Error:",
            error
        );


        status.textContent =
            "Unable to load publications. Please try again later.";

        status.className = "status error";

    }

}


/* =========================================
   RENDER PUBLICATION
========================================= */

function renderPublication(publication) {

    // Publication container
    const item = document.createElement("div");

    item.className = "publication-item";


    // Citation
    const citation = document.createElement("div");

    citation.className = "publication-citation";


    // Get citation from API
    citation.innerHTML =
        sanitizeCitation(publication.cite || "");


    // Publication date
    const date = document.createElement("div");

    date.className = "publication-date";


    // Extract publication year
    const rawDate = String(
        publication.date || ""
    );

    const yearMatch = rawDate.match(/\d{4}/);

    date.textContent = yearMatch
        ? yearMatch[0]
        : "";


    // Append elements
    item.appendChild(citation);

    item.appendChild(date);


    // Add to page
    publicationsContainer.appendChild(item);

}


/* =========================================
   SANITIZE CITATION HTML
========================================= */

function sanitizeCitation(html) {

    const parser = new DOMParser();

    const doc = parser.parseFromString(
        html,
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

            // Keep normal text
            if (node.nodeType === Node.TEXT_NODE) {
                return;
            }


            // Remove unsupported node types
            if (node.nodeType !== Node.ELEMENT_NODE) {

                node.remove();

                return;

            }


            // Remove unsupported HTML elements
            if (!allowedTags.includes(node.tagName)) {

                node.replaceWith(
                    document.createTextNode(
                        node.textContent || ""
                    )
                );

                return;

            }


            // Save original link
            const href = node.tagName === "A"
                ? node.getAttribute("href")
                : null;


            // Remove original attributes
            Array.from(node.attributes).forEach(attribute => {

                node.removeAttribute(attribute.name);

            });


            // Restore safe links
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

                        node.setAttribute(
                            "href",
                            url.href
                        );

                        node.setAttribute(
                            "target",
                            "_blank"
                        );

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


            // Continue cleaning nested elements
            cleanNode(node);

        });

    }


    cleanNode(doc.body);

    return doc.body.innerHTML;

}


/* =========================================
   INITIALIZE WEBSITE
========================================= */

loadPublications();
