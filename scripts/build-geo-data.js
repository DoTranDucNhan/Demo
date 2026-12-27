/* Build script: extracts real Natural Earth 50m East Asia coastline from world-atlas
   using topojson-client, clips cleanly to East Asia bounds [84..136, 11..50], and copies d3-geo.min.js */
const fs = require("fs");
const path = require("path");
const topojson = require("topojson-client");

const BBOX = { minX: 84, maxX: 136, minY: 11, maxY: 50 };

function clipEdge(ring, inside, intersect) {
  if (!ring || ring.length === 0) return [];
  const out = [];
  let prev = ring[ring.length - 1];
  let prevIn = inside(prev);
  for (let i = 0; i < ring.length; i++) {
    const curr = ring[i];
    const currIn = inside(curr);
    if (currIn) {
      if (!prevIn) out.push(intersect(prev, curr));
      out.push(curr);
    } else if (prevIn) {
      out.push(intersect(prev, curr));
    }
    prev = curr;
    prevIn = currIn;
  }
  return out;
}

function clipRingToBBox(ring, b) {
  let pts = ring;
  // Remove closing duplicate if present
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
    pts = pts.slice(0, -1);
  }
  pts = clipEdge(
    pts,
    (p) => p[0] >= b.minX,
    (a, c) => [b.minX, a[1] + ((c[1] - a[1]) * (b.minX - a[0])) / (c[0] - a[0])]
  );
  pts = clipEdge(
    pts,
    (p) => p[0] <= b.maxX,
    (a, c) => [b.maxX, a[1] + ((c[1] - a[1]) * (b.maxX - a[0])) / (c[0] - a[0])]
  );
  pts = clipEdge(
    pts,
    (p) => p[1] >= b.minY,
    (a, c) => [a[0] + ((c[0] - a[0]) * (b.minY - a[1])) / (c[1] - a[1]), b.minY]
  );
  pts = clipEdge(
    pts,
    (p) => p[1] <= b.maxY,
    (a, c) => [a[0] + ((c[0] - a[0]) * (b.maxY - a[1])) / (c[1] - a[1]), b.maxY]
  );
  if (pts.length < 3) return null;
  const rounded = pts.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
  // Deduplicate consecutive identical points
  const dedup = [];
  for (const pt of rounded) {
    const last = dedup[dedup.length - 1];
    if (!last || last[0] !== pt[0] || last[1] !== pt[1]) dedup.push(pt);
  }
  if (dedup.length < 3) return null;
  dedup.push(dedup[0]);
  return dedup;
}

const root = path.resolve(__dirname, "..");
const landTopo = JSON.parse(fs.readFileSync(path.join(root, "node_modules/world-atlas/land-50m.json"), "utf8"));
const landFeat = topojson.feature(landTopo, landTopo.objects.land);
const geom = landFeat.type === "FeatureCollection" ? landFeat.features[0].geometry : landFeat.geometry;

const clippedPolys = [];
for (const poly of geom.coordinates) {
  const outer = clipRingToBBox(poly[0], BBOX);
  if (!outer) continue;
  const holes = [];
  for (let h = 1; h < poly.length; h++) {
    const hole = clipRingToBBox(poly[h], BBOX);
    if (hole) holes.push(hole);
  }
  clippedPolys.push([outer, ...holes]);
}

const geojson = {
  type: "Feature",
  properties: { source: "Natural Earth 50m (world-atlas/land-50m.json)", region: "East Asia / Three Kingdoms" },
  geometry: {
    type: "MultiPolygon",
    coordinates: clippedPolys
  }
};

const jsOut = `/* Auto-generated from Natural Earth 50m (world-atlas/land-50m.json) via scripts/build-geo-data.js */\nconst EAST_ASIA_LAND_GEOJSON = ${JSON.stringify(geojson)};\n`;
fs.writeFileSync(path.join(root, "data_geo_east_asia.js"), jsOut, "utf8");

fs.mkdirSync(path.join(root, "vendor"), { recursive: true });
fs.copyFileSync(path.join(root, "node_modules/d3-array/dist/d3-array.min.js"), path.join(root, "vendor/d3-array.min.js"));
fs.copyFileSync(path.join(root, "node_modules/d3-geo/dist/d3-geo.min.js"), path.join(root, "vendor/d3-geo.min.js"));

console.log(
  `Generated data_geo_east_asia.js: ${clippedPolys.length} polygons, ${(jsOut.length / 1024).toFixed(1)} KB; copied vendor/d3-geo.min.js`
);
