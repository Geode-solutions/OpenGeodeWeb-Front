// Only imported with the map, when the globe opens: the land outline is not in the start-up bundle
import type { Feature, Position } from "geojson";
import { GLOBE_TILES } from "./globe_tiles.js";
import type { StyleSpecification } from "maplibre-gl";
import { feature } from "topojson-client";
import landTopology from "world-atlas/land-110m.json";

const IMAGERY_ID = "imagery";
const TILE_SIZE = 256;
// Both in the text color, over the panel: they stand out in any theme
const WATER_OPACITY = 0.15;
const LAND_OPACITY = 0.4;
const FULL_TURN = 360;
const HALF_TURN = 180;
const SOUTH_POLE = -90;

// World-atlas gives rings on a sphere, that jump from 180 to -180 degrees. On the plane where MapLibre
// Fills them, a jump would cross the whole world: the longitudes go on past 180 degrees instead. The
// Ring starts at less than half a turn from a given longitude
function unrollRing(ring: Position[], near: number): Position[] {
  let previous = near;
  const unrolled = ring.map(([longitude = 0, latitude = 0]) => {
    previous = longitude - FULL_TURN * Math.round((longitude - previous) / FULL_TURN);
    return [previous, latitude];
  });
  const start = unrolled[0]?.[0] ?? 0;
  if (Math.abs(previous - start) < HALF_TURN) {
    return unrolled;
  }
  // A ring that ends a turn away goes around the pole: only Antarctica does
  return [...unrolled, [previous, SOUTH_POLE], [start, SOUTH_POLE], ...unrolled.slice(0, 1)];
}

function unrollPolygon([outline = [], ...holes]: Position[][]): Position[][] {
  const unrolled = unrollRing(outline, 0);
  const longitudes = unrolled.map(([longitude = 0]) => longitude);
  const center = (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
  // The holes stay in their polygon
  return [unrolled, ...holes.map((hole) => unrollRing(hole, center))];
}

function landOutline(): Feature[] {
  const { features } = feature(landTopology, landTopology.objects.land);
  return features.map(({ geometry }) => {
    if (geometry.type !== "MultiPolygon") {
      return { type: "Feature", geometry, properties: {} };
    }
    const coordinates = geometry.coordinates.map((polygon) => unrollPolygon(polygon));
    return { type: "Feature", geometry: { type: "MultiPolygon", coordinates }, properties: {} };
  });
}

// The land lies under the imagery, to show where its tiles are missing. Without the deepest zoom of the
// Imagery, the globe has none. Nothing comes from a remote host: no sprite, glyph nor font
function globeStyle(color: string, maxZoom?: number): StyleSpecification {
  const style: StyleSpecification = {
    version: 8,
    projection: { type: "globe" },
    sources: {
      land: { type: "geojson", data: { type: "FeatureCollection", features: landOutline() } },
    },
    layers: [
      {
        id: "water",
        type: "background",
        paint: { "background-color": color, "background-opacity": WATER_OPACITY },
      },
      {
        id: "land",
        type: "fill",
        source: "land",
        paint: { "fill-color": color, "fill-opacity": LAND_OPACITY },
      },
    ],
  };
  if (maxZoom !== undefined) {
    style.sources[IMAGERY_ID] = {
      type: "raster",
      tiles: [GLOBE_TILES],
      tileSize: TILE_SIZE,
      maxzoom: maxZoom,
    };
    style.layers.push({ id: IMAGERY_ID, type: "raster", source: IMAGERY_ID });
  }
  return style;
}

export { IMAGERY_ID, globeStyle, unrollPolygon };
