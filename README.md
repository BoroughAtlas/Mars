# The Borough Table — starter website

This is a plain HTML/CSS/JavaScript starter project. It does not require React, Node, a build step, or an API key.

## Run it

1. Unzip the project.
2. Open `index.html` in a browser. If your browser blocks local map requests, run a tiny local server from this folder:
   - macOS/Linux: `python3 -m http.server 8000`
   - Windows: `py -m http.server 8000`
3. Visit `http://localhost:8000`.

The map uses Leaflet, CARTO basemap tiles, and OpenStreetMap attribution. Those libraries and tiles are loaded from public CDNs, so an internet connection is required.

## Map data and important caveat

The street map is a real geographic basemap. The coloured food-enclave polygons in `app.js` are hand-drawn editorial approximations for the prototype. They are not official boundaries and should be refined using research and local knowledge.

NYC's Department of City Planning publishes official 2020 Neighborhood Tabulation Areas (NTAs), which can be added as a separate contextual layer:
https://data.cityofnewyork.us/City-Government/2020-Neighborhood-Tabulation-Areas-NTAs-/9nt8-h7nd

NYC explicitly cautions that NTAs roughly correspond to many commonly recognized neighbourhoods but are not definitive neighbourhood boundaries. Ethnic and culinary enclaves are even less likely to have a single official boundary. A good production approach is to show official neighbourhood geography as a faint reference layer, then show your own researched food-culture areas above it.

## Files

- `index.html` — page structure and navigation
- `styles.css` — typography, layout and responsive styling
- `app.js` — map setup, enclave polygons, filters and interactions

## Next development steps

1. Replace the prototype polygons with researched GeoJSON polygons.
2. Add a restaurant dataset (eventually from your own reviews).
3. Give each restaurant a detail page, dishes, price range, visit date and review.
4. Add sources and short histories for each enclave.
5. Consider a backend/database once the content grows.


## Map display toggle

The map now has two presentation modes:
- **Enclave boundaries:** discrete editorial polygons.
- **Cultural concentrations:** soft overlapping circles to communicate that food cultures and communities do not stop at a hard boundary.

The concentration circles are illustrative, not demographic measurements. To make them evidence-based later, replace their centres/radii or generate them from researched GeoJSON or appropriately licensed demographic/business data.
