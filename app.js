// The Borough Table — interactive NYC food atlas
// Map: Leaflet + OpenStreetMap tiles. Enclave polygons are editorial approximations.
// Base-map tiles and neighbourhood outlines are separate from our own food-culture layer.

const enclaves = [
  {
    id: "flushing", name: "Flushing", borough: "Queens", cuisine: "Chinese",
    color: "#d98a5b", tag: "Chinese food destination",
    description: "A major Chinese food destination with restaurants and markets representing a wide range of regional traditions. The food scene extends well beyond a single, generic idea of Chinese cuisine.",
    dishes: "Regional Chinese cooking · Dumplings · Hand-pulled noodles · Hot pot · Taiwanese specialties",
    // Approximate editorial polygon: longitude, latitude
    coordinates: [[-73.833,40.766],[-73.815,40.765],[-73.802,40.757],[-73.807,40.741],[-73.828,40.739],[-73.843,40.748]]
  },
  {
    id: "elmhurst", name: "Elmhurst", borough: "Queens", cuisine: "Southeast Asian",
    color: "#a994c1", tag: "Southeast Asian crossroads",
    description: "A dense, exceptionally diverse food neighbourhood where Thai, Indonesian, Vietnamese and other Southeast Asian traditions are part of the everyday streetscape.",
    dishes: "Thai boat noodles · Curries · Indonesian specialties · Vietnamese soups",
    coordinates: [[-73.888,40.749],[-73.867,40.749],[-73.856,40.739],[-73.864,40.724],[-73.888,40.726],[-73.899,40.737]]
  },
  {
    id: "jackson-heights", name: "Jackson Heights", borough: "Queens", cuisine: "South Asian & Latin American",
    color: "#d2aa58", tag: "Global food crossroads",
    description: "A remarkable food landscape with South Asian, Himalayan and Latin American communities, including restaurants specializing in regional dishes that can be hard to find elsewhere in the city.",
    dishes: "Momos · Arepas · Chaat · Colombian specialties · Indian sweets",
    coordinates: [[-73.900,40.760],[-73.878,40.760],[-73.872,40.747],[-73.887,40.738],[-73.907,40.743]]
  },
  {
    id: "astoria", name: "Astoria", borough: "Queens", cuisine: "Greek & Middle Eastern",
    color: "#6f9d91", tag: "Mediterranean traditions",
    description: "Historically associated with Greek New York, Astoria's food culture also reflects Egyptian, Middle Eastern and other communities.",
    dishes: "Greek bakeries · Souvlaki · Seafood · Egyptian specialties",
    coordinates: [[-73.936,40.779],[-73.916,40.780],[-73.906,40.768],[-73.917,40.757],[-73.938,40.763]]
  },
  {
    id: "sunset-park", name: "Sunset Park", borough: "Brooklyn", cuisine: "Chinese & Latin American",
    color: "#d98a5b", tag: "Two food worlds",
    description: "A dynamic neighbourhood with a major Chinese commercial corridor along and around Eighth Avenue, alongside longstanding Latin American communities.",
    dishes: "Dim sum · Cantonese barbecue · Mexican tacos · Central American food",
    coordinates: [[-74.022,40.663],[-74.006,40.663],[-73.998,40.647],[-74.009,40.632],[-74.027,40.638]]
  },
  {
    id: "brighton-beach", name: "Brighton Beach", borough: "Brooklyn", cuisine: "Eastern European & Eurasian",
    color: "#7698bd", tag: "Eastern European table",
    description: "A major centre of Russian-speaking immigrant life, with food traditions spanning Eastern Europe, the Caucasus and Central Asia.",
    dishes: "Pelmeni · Borscht · Smoked fish · Georgian specialties · Bakeries",
    coordinates: [[-73.974,40.579],[-73.952,40.580],[-73.948,40.570],[-73.965,40.564],[-73.981,40.570]]
  },
  {
    id: "bensonhurst", name: "Bensonhurst", borough: "Brooklyn", cuisine: "Italian & Chinese",
    color: "#c68e8d", tag: "Old and new Brooklyn",
    description: "A neighbourhood whose historic Italian-American food identity now sits alongside a substantial Chinese presence and a changing mix of immigrant businesses.",
    dishes: "Italian bakeries · Pasta · Cantonese noodles · Roast meats",
    coordinates: [[-73.997,40.624],[-73.978,40.625],[-73.972,40.612],[-73.986,40.601],[-74.003,40.609]]
  },
  {
    id: "chinatown", name: "Chinatown", borough: "Manhattan", cuisine: "Chinese",
    color: "#d98a5b", tag: "Historic Chinese NYC",
    description: "One of the city's best-known historic Chinese neighbourhoods, with restaurants, bakeries and markets shaped by generations of migration and continued change.",
    dishes: "Cantonese roast meats · Dim sum · Noodles · Chinese bakeries",
    coordinates: [[-73.999,40.718],[-73.988,40.719],[-73.982,40.711],[-73.989,40.706],[-74.001,40.709]]
  },
  {
    id: "little-italy", name: "Little Italy", borough: "Manhattan", cuisine: "Italian",
    color: "#c68e8d", tag: "Historic Italian enclave",
    description: "A historic Italian-American district whose footprint and everyday community life have changed over time. Its story is best understood alongside neighbouring Chinatown and the Lower East Side.",
    dishes: "Pasta · Italian-American classics · Pastries",
    coordinates: [[-73.999,40.723],[-73.991,40.723],[-73.989,40.718],[-73.997,40.716],[-74.001,40.719]]
  }
];

const map = L.map("map", { scrollWheelZoom: false, zoomControl: true })
  .setView([40.705, -73.91], 10.7);

L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  subdomains: "abcd",
  maxZoom: 19
}).addTo(map);

let selectedId = null;
let activeCuisine = "All";
let mapMode = "boundaries";
const layers = new Map();
const concentrationLayers = new Map();

function selectEnclave(id) {
  selectedId = id;
  const selected = enclaves.find(item => item.id === id);
  if (!selected) return;
  layers.forEach((layer, key) => {
    layer.setStyle({
      weight: key === id ? 3 : 1.5,
      fillOpacity: key === id ? 0.65 : 0.38,
      color: key === id ? "#282a26" : "#fff"
    });
  });
  concentrationLayers.forEach((layer, key) => {
    layer.setStyle({
      fillOpacity: key === id ? 0.38 : 0.19,
      weight: key === id ? 2.5 : 1
    });
  });
  renderNeighbourhoodButtons();
  renderSelectedDetail(selected);
  map.fitBounds(layers.get(id).getBounds(), { padding: [65, 65], maxZoom: 13 });
}

enclaves.forEach(item => {
  const latLngs = item.coordinates.map(([lng, lat]) => [lat, lng]);

  // Layer 1: editorial enclave boundary polygons.
  const boundary = L.polygon(latLngs, {
    color: "#fff", weight: 1.5, fillColor: item.color, fillOpacity: 0.43
  }).addTo(map);
  boundary.bindTooltip(item.name, { sticky: true });
  boundary.on("click", () => selectEnclave(item.id));
  layers.set(item.id, boundary);

  // Layer 2: soft, overlapping concentration zones.
  // These are illustrative editorial signals, not measured population data.
  const center = boundary.getBounds().getCenter();
  const concentration = L.circle(center, {
    radius: 1050,
    color: item.color,
    weight: 1.2,
    fillColor: item.color,
    fillOpacity: 0.23,
    className: "concentration-halo"
  });
  concentration.bindTooltip(`${item.name} · cultural concentration`, { sticky: true });
  concentration.on("click", () => selectEnclave(item.id));
  concentrationLayers.set(item.id, concentration);
});

function renderLegend() {
  const unique = [...new Map(enclaves.map(e => [e.cuisine, e])).values()];
  document.getElementById("map-legend").innerHTML = unique.map(item =>
    `<span class="legend-item"><i class="legend-swatch" style="background:${item.color}"></i>${item.cuisine}</span>`
  ).join("");
}

function setMapMode(mode) {
  mapMode = mode;
  document.querySelectorAll(".layer-button").forEach(button => {
    button.classList.toggle("active", button.dataset.layer === mode);
  });

  if (mode === "boundaries") {
    concentrationLayers.forEach(layer => map.removeLayer(layer));
    layers.forEach(layer => { if (!map.hasLayer(layer)) layer.addTo(map); });
  } else {
    layers.forEach(layer => map.removeLayer(layer));
    concentrationLayers.forEach(layer => { if (!map.hasLayer(layer)) layer.addTo(map); });
  }
  selectEnclave(selectedId || "flushing");
}

function renderNeighbourhoodButtons() {
  document.getElementById("neighbourhood-list").innerHTML = enclaves.map(item =>
    `<button class="neighbourhood-button ${item.id === selectedId ? "selected" : ""}" data-id="${item.id}">${item.name}</button>`
  ).join("");
  document.querySelectorAll(".neighbourhood-button").forEach(button => {
    button.addEventListener("click", () => selectEnclave(button.dataset.id));
  });
}

function renderSelectedDetail(item) {
  document.getElementById("selected-detail").innerHTML = `
    <div class="selected-card">
      <span class="tag">${item.borough} · ${item.tag}</span>
      <h2>${item.name}</h2>
      <p>${item.description}</p>
      <div class="food-line"><b>Food to explore</b><br>${item.dishes}</div>
      <p class="small-note">Restaurant reviews and recommendations will be added as the editorial database develops.</p>
    </div>`;
}

function renderCuisinePage() {
  const cuisines = ["All", ...new Set(enclaves.map(item => item.cuisine))];
  document.getElementById("cuisine-filters").innerHTML = cuisines.map(cuisine =>
    `<button class="filter-button ${activeCuisine === cuisine ? "active" : ""}" data-cuisine="${cuisine}">${cuisine}</button>`
  ).join("");
  const matches = activeCuisine === "All" ? enclaves : enclaves.filter(item => item.cuisine === activeCuisine);
  document.getElementById("cuisine-results").innerHTML = matches.map(item => `
    <button class="neighbourhood-card" data-open-map="${item.id}">
      <span class="eyebrow">${item.borough}</span>
      <h3>${item.name}</h3>
      <p>${item.tag}<br>${item.dishes}</p>
    </button>`).join("");
  document.querySelectorAll("[data-cuisine]").forEach(button => {
    button.addEventListener("click", () => {
      activeCuisine = button.dataset.cuisine;
      renderCuisinePage();
    });
  });
  document.querySelectorAll("[data-open-map]").forEach(button => {
    button.addEventListener("click", () => {
      showPage("explore");
      selectEnclave(button.dataset.openMap);
    });
  });
}

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  document.getElementById(`page-${name}`).classList.add("active");
  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });
  if (name === "cuisines") renderCuisinePage();
  if (name === "explore") setTimeout(() => map.invalidateSize(), 50);
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});
document.querySelectorAll(".layer-button").forEach(button => {
  button.addEventListener("click", () => setMapMode(button.dataset.layer));
});

renderLegend();
renderNeighbourhoodButtons();
selectEnclave("flushing");
map.setView([40.705, -73.91], 10.7);
