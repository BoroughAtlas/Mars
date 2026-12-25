```javascript
   works. This is important for the Reviews section.
   --------------------------------------------------------- */

function initialiseMap() {
  const mapFallback = document.getElementById("map-fallback");

  if (typeof L === "undefined") {
    mapFallback.hidden = false;
    console.warn("Leaflet did not load. Map disabled; reviews remain available.");
    return;
  }

  try {
    map = L.map("map", {
      zoomControl: true,
      scrollWheelZoom: true
    }).setView([40.735, -73.94], 11);

    // Maptoolkit Summer basemap.
    maplibreGL({
      style: "https://styles.maptoolkit.org/summer.json",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    enclaveLayer = L.layerGroup().addTo(map);
    flagLayer = L.layerGroup().addTo(map);
    restaurantLayer = L.layerGroup().addTo(map);
    subwayLayer = L.layerGroup();

    createAreaLayers();
    createRestaurantMarkers();
    applyMapFilters();
    loadSubwayLines();

    setTimeout(() => map.invalidateSize(), 250);
  } catch (error) {
    console.error("Map initialisation failed:", error);
    mapFallback.hidden = false;
    map = null;
  }
}


/* ---------------------------------------------------------
   11. CULTURAL AREAS
   --------------------------------------------------------- */

function createAreaLayers() {
  culturalAreas.forEach(area => {
    const cuisine = area.cuisines[0];
    const info = cuisineInfo[cuisine];
    const color = info ? info.color : "#82927c";

    const polygon = L.polygon(area.polygon, {
      color,
      weight: 1.2,
      opacity: 0.85,
      fillColor: color,
      fillOpacity: 0.22
    });

    polygon.bindTooltip(
      `<strong>${escapeHTML(area.name)}</strong><br>${escapeHTML(cuisine)}`,
      { sticky: true, direction: "top" }
    );

    areaLayers[area.id] = polygon;
  });
}


/* ---------------------------------------------------------
   12. RESTAURANT MARKERS
   --------------------------------------------------------- */

function createRestaurantMarkers() {
  restaurants.forEach(restaurant => {
    const marker = L.marker([restaurant.lat, restaurant.lng], {
      icon: createRestaurantIcon(),
      title: restaurant.name,
      riseOnHover: true
    });

    marker.bindPopup(`
      <div class="popup-name">${escapeHTML(restaurant.name)}</div>
      <div class="popup-meta">${escapeHTML(restaurant.cuisine)} · ${escapeHTML(restaurant.neighbourhood)}</div>
      <a class="popup-link" href="#" data-restaurant="${escapeHTML(restaurant.id)}">Read the review ↗</a>
    `);

    marker.on("popupopen", () => {
      const link = document.querySelector(`[data-restaurant="${restaurant.id}"]`);
      if (link) {
        link.addEventListener("click", event => {
          event.preventDefault();
          openReview(restaurant.id);
        });
      }
    });

    restaurantMarkers[restaurant.id] = marker;
  });
}


/* ---------------------------------------------------------
   13. APPLY MAP FILTERS
   - Matching cuisine areas remain highlighted but more transparent.
   - Other areas are gently faded, not hidden.
   - Only matching restaurants remain visible.
   - Matching cuisine flags remain visible when a cuisine is selected.
   - All flags appear when All cuisines is selected.
   --------------------------------------------------------- */

function applyMapFilters() {
  if (!map) return;

  enclaveLayer.clearLayers();
  flagLayer.clearLayers();
  restaurantLayer.clearLayers();

  const selectedCuisine = cuisineFilter.value;
  const selectedNeighbourhood = neighbourhoodFilter.value;

  // Community areas
  if (showEnclaves.checked) {
    culturalAreas.forEach(area => {
      const areaCuisine = area.cuisines[0];
      const cuisineMatches =
        selectedCuisine === "all" || area.cuisines.includes(selectedCuisine);
      const neighbourhoodMatches =
        selectedNeighbourhood === "all" || area.name === selectedNeighbourhood;

      if (!neighbourhoodMatches) return;

      const polygon = areaLayers[area.id];
      if (!polygon) return;

      const info = cuisineInfo[areaCuisine];
      const color = info ? info.color : "#82927c";

      polygon.setStyle({
        color,
        fillColor: color,
        weight: cuisineMatches ? 1.8 : 0.8,
        opacity: cuisineMatches ? 1 : 0.62,
        fillOpacity: selectedCuisine === "all"
          ? 0.18
          : (cuisineMatches ? 0.23 : 0.12)
      });

      polygon.addTo(enclaveLayer);
    });
  }

  // Show all flags for All cuisines, or only the selected cuisine's flags.
  if (showFlags.checked) {
    culturalAreas.forEach(area => {
      const cuisineMatches =
        selectedCuisine === "all" || area.cuisines.includes(selectedCuisine);
      const neighbourhoodMatches =
        selectedNeighbourhood === "all" || area.name === selectedNeighbourhood;

      if (!cuisineMatches || !neighbourhoodMatches) return;

      const icon = createFlagIcon(area.cuisines[0]);
      if (!icon) return;

      L.marker(getFlagPosition(area), {
        icon,
        interactive: false,
        keyboard: false,
        zIndexOffset: 700
      }).addTo(flagLayer);
    });
  }

  // Restaurant markers
  if (showRestaurants.checked) {
    restaurants.forEach(restaurant => {
      const cuisineMatches =
        selectedCuisine === "all" || restaurant.cuisine === selectedCuisine;
      const neighbourhoodMatches =
        selectedNeighbourhood === "all" ||
        restaurant.neighbourhood === selectedNeighbourhood;

      if (cuisineMatches && neighbourhoodMatches) {
        restaurantMarkers[restaurant.id].addTo(restaurantLayer);
      }
    });
  }
}


/* ---------------------------------------------------------
   14. CENTRAL FILTER FUNCTION
   Every filter change updates the map, reviews and directory
   together. This keeps the page consistent.
   --------------------------------------------------------- */

function applyFilters() {
  applyMapFilters();
  renderReviews();
  updateActiveCuisineCard();
}

cuisineFilter.addEventListener("change", applyFilters);
neighbourhoodFilter.addEventListener("change", applyFilters);
reviewSearch.addEventListener("input", renderReviews);

showEnclaves.addEventListener("change", applyMapFilters);
showFlags.addEventListener("change", applyMapFilters);
showRestaurants.addEventListener("change", applyMapFilters);

showSubway.addEventListener("change", () => {
  if (!map || !subwayLayer) return;

  if (showSubway.checked) {
    if (!map.hasLayer(subwayLayer)) subwayLayer.addTo(map);
  } else if (map.hasLayer(subwayLayer)) {
    map.removeLayer(subwayLayer);
  }
});


/* ---------------------------------------------------------
   15. SUBWAY OVERLAY
   This is optional. A data-service failure does not affect
   the map, cuisine filters or restaurant reviews.
   --------------------------------------------------------- */

const subwayColors = {
  "1": "#ee352e", "2": "#ee352e", "3": "#ee352e",
  "4": "#00933c", "5": "#00933c", "6": "#00933c",
  "7": "#b933ad",
  "A": "#0039a6", "C": "#0039a6", "E": "#0039a6",
  "B": "#ff6319", "D": "#ff6319", "F": "#ff6319", "M": "#ff6319",
  "G": "#6cbe45",
  "J": "#996633", "Z": "#996633",
  "L": "#a7a9ac",
  "N": "#fccc0a", "Q": "#fccc0a", "R": "#fccc0a", "W": "#fccc0a",
  "S": "#808183", "SI": "#0039a6"
};

function getSubwayColor(feature) {
  const properties = feature.properties || {};
  const text = [
    properties.service,
    properties.service_name,
    properties.route,
    properties.route_id,
    properties.name
  ].filter(Boolean).join(" ").toUpperCase();

  const match = text.match(/\b(1|2|3|4|5|6|7|A|B|C|D|E|F|G|J|L|M|N|Q|R|S|W|Z|SI)\b/);
  return match ? subwayColors[match[1]] : "#e2a23a";
}

async function loadSubwayLines() {
  if (!map || !subwayLayer) return;

  const url = "https://data.ny.gov/resource/s692-irgq.geojson?$limit=5000";

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Subway data request failed: ${response.status}`);

    const data = await response.json();
    if (!Array.isArray(data.features)) throw new Error("No GeoJSON features returned.");

    L.geoJSON(data, {
      style: feature => ({
        color: getSubwayColor(feature),
        weight: 2.5,
        opacity: 0.82
      }),
      interactive: false
    }).addTo(subwayLayer);

    if (showSubway.checked) subwayLayer.addTo(map);
  } catch (error) {
    console.warn("Subway overlay unavailable:", error);
  }
}


/* ---------------------------------------------------------
   16. PRINT MAP
   --------------------------------------------------------- */

document.getElementById("print-map-button").addEventListener("click", () => {
  window.print();
});


/* ---------------------------------------------------------
   17. MOBILE NAVIGATION
   --------------------------------------------------------- */

const mobileMenuButton = document.getElementById("mobile-menu-button");
const mainNav = document.getElementById("main-nav");

mobileMenuButton.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("is-open");
  mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
});

mainNav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("is-open");
    mobileMenuButton.setAttribute("aria-expanded", "false");
  });
});


/* ---------------------------------------------------------
   18. STARTUP
   The review and cuisine sections render FIRST.
   Map loading happens only after those sections are ready.
   --------------------------------------------------------- */

populateCuisineDropdown();
renderCuisineCards();
renderReviews();
initialiseMap();
updateActiveCuisineCard();
