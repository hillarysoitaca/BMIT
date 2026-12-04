
const API_URL =
  "https://user.lightsource.ca/api/v1/publications/vespers/?format=json";

async function loadPublications() {
  const container = document.getElementById("publications");

  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const data = await response.json();

    // Support both a direct array and an object containing results.
    const publications = Array.isArray(data)
      ? data
      : data.results || [];

    if (!publications.length) {
      container.textContent = "No publications found.";
      return;
    }

    container.innerHTML = "";

    publications.forEach(publication => {
      const item = document.createElement("div");
      item.className = "publication";

      const citation = document.createElement("div");
      citation.className = "citation";
      citation.innerHTML = publication.cite || "Publication details unavailable";

      const date = document.createElement("div");
      date.className = "date";
      date.textContent = "Date: " + (publication.date || "Not available");

      item.appendChild(citation);
      item.appendChild(date);

      container.appendChild(item);
    });

  } catch (error) {
    console.error("Publication loading error:", error);

    container.innerHTML =
      '<p class="error">Unable to load publications. Please try again later.</p>';
  }
}

loadPublications();
