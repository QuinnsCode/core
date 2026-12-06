var __defProp = Object.defineProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// lib/utils/assembly-drawing/geometry/get-drawing-draw-calls.ts
import jscadModeling from "@jscad/modeling";
import { mat4, vec3 } from "gl-matrix";
import { executeJscadOperations } from "jscad-planner";
var { geom2, geom3 } = jscadModeling.geometries;
var { extrudeLinear } = jscadModeling.extrusions;
var DEFAULT_BOARD_THICKNESS = 1.6;
var DEFAULT_COMPONENT_HEIGHT = 2;
var DEFAULT_HOLE_SEGMENTS = 24;
var REDUCED_HOLE_SEGMENTS = 8;
var HOLE_COUNT_THRESHOLD = 50;
var CAD_TO_GLTF = mat4.fromValues(
  -1,
  0,
  0,
  0,
  0,
  0,
  1,
  0,
  0,
  1,
  0,
  0,
  0,
  0,
  0,
  1
);
var PLAN_TO_SCENE = mat4.fromValues(
  1,
  0,
  0,
  0,
  0,
  0,
  1,
  0,
  0,
  1,
  0,
  0,
  0,
  0,
  0,
  1
);
var material = { baseColorFactor: [1, 1, 1, 1], baseColorTexture: null };
var createDrawCall = (positions, model, mode) => ({
  positions: Float32Array.from(positions),
  normals: null,
  uvs: null,
  indices: null,
  model,
  material,
  ...mode === void 0 ? {} : { mode }
});
var geom3ToPositions = (geometry) => geom3.toPolygons(geometry).flatMap(
  ({ vertices }) => vertices.slice(1, -1).flatMap((vertex, i) => [
    ...vertices[0],
    ...vertex,
    ...vertices[i + 2]
  ])
);
var getJscadPlanPositions = (plan) => (Array.isArray(plan) ? plan.flat(Infinity) : [plan]).flatMap(
  (operation) => [executeJscadOperations(jscadModeling, operation)].flat(
    Infinity
  )
).flatMap((geometry) => geom3ToPositions(geometry));
var getBounds = (positions, matrix) => {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const point = vec3.create();
  for (let i = 0; i < positions.length; i += 3) {
    vec3.transformMat4(
      point,
      [positions[i], positions[i + 1], positions[i + 2]],
      matrix
    );
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis], point[axis]);
      max[axis] = Math.max(max[axis], point[axis]);
    }
  }
  return { min, max };
};
var rotationXYZDegrees = ({ x, y, z }) => {
  const rad = Math.PI / 180;
  const matrix = mat4.create();
  mat4.rotateZ(matrix, matrix, z * rad);
  mat4.rotateY(matrix, matrix, y * rad);
  mat4.rotateX(matrix, matrix, x * rad);
  return matrix;
};
var boardNormalRotations = {
  "x+": { x: 0, y: 0, z: 90 },
  "x-": { x: 0, y: 0, z: -90 },
  "y+": { x: 0, y: 0, z: 0 },
  "y-": { x: 0, y: 0, z: 180 },
  "z+": { x: 0, y: 0, z: 0 },
  "z-": { x: 180, y: 0, z: 0 }
};
var getModelSourceName = (cad) => cad.model_stl_url || cad.model_obj_url || cad.model_glb_url || cad.model_gltf_url || cad.model_step_url || (cad.footprinter_string && !cad.model_jscad ? `footprinter model "${cad.footprinter_string}"` : void 0);
function getCadModelMatrix(cad, planPositions, selected) {
  const pcbComponent = selected.find(
    (element) => element.type === "pcb_component" && element.pcb_component_id === cad.pcb_component_id
  );
  const pcbBoard = selected.find(
    (element) => element.type === "pcb_board"
  );
  const boardThickness = pcbBoard?.thickness ?? DEFAULT_BOARD_THICKNESS;
  const isBottomLayer = (cad.layer ?? pcbComponent?.layer) === "bottom";
  const unitScale = cad.model_unit_to_mm_scale_factor ?? 1;
  const normalRotation = boardNormalRotations[cad.model_board_normal_direction ?? "z+"];
  const mesh = mat4.create();
  mat4.multiply(
    mesh,
    mat4.fromScaling(mat4.create(), [unitScale, unitScale, unitScale]),
    PLAN_TO_SCENE
  );
  mat4.multiply(mesh, rotationXYZDegrees(normalRotation), mesh);
  const origin = getModelOrigin(cad, planPositions, mesh, normalRotation);
  mat4.multiply(
    mesh,
    mat4.fromTranslation(mat4.create(), [-origin.x, -origin.y, -origin.z]),
    mesh
  );
  const size = cad.size ? {
    x: cad.size.x * unitScale,
    y: cad.size.z * unitScale,
    z: cad.size.y * unitScale
  } : {
    x: pcbComponent?.width ?? 2,
    y: DEFAULT_COMPONENT_HEIGHT,
    z: pcbComponent?.height ?? 2
  };
  if (cad.size) {
    const { min, max } = getBounds(planPositions, mesh);
    const fit = [size.x, size.y, size.z].map((target, axis) => {
      const span = max[axis] - min[axis];
      return span > 0 ? target / span : 1;
    });
    const scale = cad.model_object_fit === "fill_bounds" ? fit : Array(3).fill(Math.min(...fit));
    mat4.multiply(
      mesh,
      mat4.fromScaling(mat4.create(), scale),
      mesh
    );
  }
  const center = cad.position ? { x: cad.position.x, y: cad.position.z, z: cad.position.y } : {
    x: pcbComponent?.center.x ?? 0,
    y: (isBottomLayer ? -1 : 1) * (boardThickness / 2 + size.y / 2),
    z: pcbComponent?.center.y ?? 0
  };
  const rotation = cad.rotation ? { x: cad.rotation.x, y: cad.rotation.z, z: cad.rotation.y } : isBottomLayer ? { x: 180, y: 0, z: 0 } : { x: 0, y: 0, z: 0 };
  const rad = Math.PI / 180;
  const boxRotation = mat4.create();
  mat4.rotateX(boxRotation, boxRotation, -rotation.x * rad);
  mat4.rotateZ(boxRotation, boxRotation, -rotation.z * rad);
  mat4.rotateY(boxRotation, boxRotation, -rotation.y * rad);
  const model = mat4.fromTranslation(mat4.create(), [
    -center.x,
    center.y,
    center.z
  ]);
  mat4.multiply(model, model, mat4.fromScaling(mat4.create(), [-1, 1, 1]));
  mat4.multiply(model, model, boxRotation);
  return mat4.multiply(model, model, mesh);
}
function getModelOrigin(cad, planPositions, mesh, normalRotation) {
  if (cad.model_origin_position) {
    const { x, y, z } = cad.model_origin_position;
    const loaded = [x, z, y];
    const origin = cad.model_board_normal_direction ? vec3.transformMat4(
      vec3.create(),
      loaded,
      rotationXYZDegrees(normalRotation)
    ) : loaded;
    return { x: origin[0], y: origin[1], z: origin[2] };
  }
  const alignment = cad.model_origin_alignment ?? cad.anchor_alignment;
  if (alignment !== "center_of_component_on_board_surface" && alignment !== "center")
    return { x: 0, y: 0, z: 0 };
  const bounds = getBounds(planPositions, mesh);
  if (alignment === "center")
    return {
      x: (bounds.min[0] + bounds.max[0]) / 2,
      y: (bounds.min[1] + bounds.max[1]) / 2,
      z: (bounds.min[2] + bounds.max[2]) / 2
    };
  const tolerance = Math.max(1e-6, (bounds.max[1] - bounds.min[1]) * 1e-5);
  const contact = {
    minX: Infinity,
    maxX: -Infinity,
    minZ: Infinity,
    maxZ: -Infinity
  };
  const point = vec3.create();
  for (let i = 0; i < planPositions.length; i += 3) {
    vec3.transformMat4(
      point,
      [planPositions[i], planPositions[i + 1], planPositions[i + 2]],
      mesh
    );
    if (Math.abs(point[1] - bounds.min[1]) > tolerance) continue;
    contact.minX = Math.min(contact.minX, point[0]);
    contact.maxX = Math.max(contact.maxX, point[0]);
    contact.minZ = Math.min(contact.minZ, point[2]);
    contact.maxZ = Math.max(contact.maxZ, point[2]);
  }
  return {
    x: (contact.minX + contact.maxX) / 2,
    y: 0,
    z: (contact.minZ + contact.maxZ) / 2
  };
}
var circleLoop = (cx, cy, radius, segments) => {
  const count = Math.max(8, segments);
  return Array.from({ length: count }, (_, i) => {
    const angle = i / count * Math.PI * 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });
};
var rectLoop = (cx, cy, width, height) => [
  [cx - width / 2, cy - height / 2],
  [cx + width / 2, cy - height / 2],
  [cx + width / 2, cy + height / 2],
  [cx - width / 2, cy + height / 2]
];
var signedArea = (loop) => loop.reduce((area, [x1, y1], i) => {
  const [x2, y2] = loop[(i + 1) % loop.length];
  return area + (x1 * y2 - x2 * y1) / 2;
}, 0);
var getHoleLoop = (hole, segments) => {
  const h = hole;
  const shape = h.hole_shape ?? h.shape;
  if (typeof h.hole_diameter === "number")
    return circleLoop(h.x, h.y, h.hole_diameter / 2, segments);
  if (shape === "rect" && h.hole_width && h.hole_height)
    return rectLoop(h.x, h.y, h.hole_width, h.hole_height);
  throw new Error(
    `hole shape "${shape}" is not yet supported for drawing dimensions`
  );
};
function getBoardDrawCalls(board, selected) {
  const thickness = board.thickness ?? DEFAULT_BOARD_THICKNESS;
  const outline = board.outline && board.outline.length >= 3 ? board.outline.map(({ x, y }) => [x, y]) : rectLoop(board.center.x, board.center.y, board.width, board.height);
  const holes = selected.filter(
    (element) => (element.type === "pcb_hole" || element.type === "pcb_plated_hole") && (!("pcb_board_id" in element) || !element.pcb_board_id || element.pcb_board_id === board.pcb_board_id)
  );
  const segments = holes.length > HOLE_COUNT_THRESHOLD ? REDUCED_HOLE_SEGMENTS : DEFAULT_HOLE_SEGMENTS;
  const orient = (loop, counterClockwise) => signedArea(loop) > 0 === counterClockwise ? loop : [...loop].reverse();
  const loops = [
    orient(outline, true),
    ...holes.map((hole) => orient(getHoleLoop(hole, segments), false))
  ];
  const profile = geom2.create(
    loops.flatMap(
      (loop) => loop.map((point, i) => [
        point,
        loop[(i + 1) % loop.length]
      ])
    )
  );
  const { x: cx, y: cy } = board.center;
  const solid = jscadModeling.transforms.translate(
    [-cx, -cy, -thickness / 2],
    extrudeLinear({ height: thickness }, profile)
  );
  return [
    createDrawCall(
      geom3ToPositions(solid),
      mat4.multiply(
        mat4.create(),
        CAD_TO_GLTF,
        mat4.fromTranslation(mat4.create(), [cx, cy, 0])
      )
    )
  ];
}
function getDrawingDrawCalls(selected) {
  if (selected.some((element) => element.type === "pcb_bend"))
    throw new Error(
      "folded boards are not yet supported for drawing dimensions"
    );
  const drawCalls = selected.filter((element) => element.type === "pcb_board").flatMap((board) => getBoardDrawCalls(board, selected));
  for (const cad of selected) {
    if (cad.type !== "cad_component") continue;
    const external = getModelSourceName(cad);
    if (external)
      throw new Error(
        `model ${external.length > 80 ? `${external.slice(0, 80)}\u2026` : external} cannot be loaded for drawing dimensions`
      );
    if (!cad.model_jscad) continue;
    const positions = getJscadPlanPositions(cad.model_jscad);
    drawCalls.push(
      createDrawCall(positions, getCadModelMatrix(cad, positions, selected))
    );
  }
  return drawCalls;
}

// node_modules/@tscircuit/jscad/lib/cleanup-subtraction.ts
import insertTjunctions from "@jscad/modeling/src/operations/modifiers/insertTjunctions.js";
function cleanupSubtraction(kernel, geometry) {
  const { geom3: geom32 } = kernel.geometries;
  if (!geometry.polygons.length) return geometry;
  const source = structuredClone(geometry);
  const polygons = geom32.toPolygons(source);
  const extent = Math.max(...kernel.measurements.measureDimensions(source));
  if (!Number.isFinite(extent) || extent <= 0)
    throw new Error("Subtraction requires finite nonempty geometry");
  const epsilon = Math.max(extent * 1e-10, 1e-12);
  source.polygons = polygons.map((polygon) => ({
    ...polygon,
    vertices: polygon.vertices.map((point) => {
      if (!point.every(Number.isFinite))
        throw new Error("Subtraction requires finite coordinates");
      return point.map((value) => Math.round(value / epsilon) * epsilon);
    })
  }));
  const triangles = insertTjunctions(source.polygons).flatMap((polygon) => {
    if (polygon.vertices.length === 3) return [polygon];
    const center = [0, 0, 0];
    for (const point of polygon.vertices)
      for (let axis = 0; axis < 3; axis++)
        center[axis] += point[axis] / polygon.vertices.length;
    return polygon.vertices.map((point, index) => {
      const triangle = kernel.geometries.poly3.create([
        center,
        point,
        polygon.vertices[(index + 1) % polygon.vertices.length]
      ]);
      if (polygon.color) triangle.color = polygon.color;
      return triangle;
    });
  });
  const cleaned = geom32.create(triangles);
  return {
    ...geometry,
    polygons: cleaned.polygons,
    transforms: cleaned.transforms
  };
}

// node_modules/@tscircuit/jscad/lib/with-references.ts
import modeling from "@jscad/modeling";
var metadata = /* @__PURE__ */ Symbol.for("@tscircuit/jscad/references/v1");
var cache = /* @__PURE__ */ new WeakMap();
var snapshot = (value) => structuredClone(value);
var assertName = (name) => {
  if (typeof name !== "string" || !name.trim())
    throw new Error("Reference name must be nonempty");
};
function withReferences(kernel = modeling) {
  if (cache.has(kernel)) return cache.get(kernel);
  const k = kernel;
  const { mat4: mat42 } = k.maths;
  const identity = () => Array.from(mat42.create());
  const multiply = (a, b) => Array.from(mat42.multiply(mat42.create(), a, b));
  const isGeometry = (g) => g && (k.geometries.geom2.isA(g) || k.geometries.path2.isA(g) || k.geometries.geom3.isA(g));
  const inputs = (args) => args.flat(Infinity).filter(isGeometry);
  const read = (g) => g?.[metadata] ?? /* @__PURE__ */ Object.create(null);
  const merge = (geometries2) => {
    const refs = /* @__PURE__ */ Object.create(null);
    for (const g of geometries2)
      for (const [name, ref] of Object.entries(read(g))) {
        if (Object.hasOwn(refs, name) && refs[name] !== ref)
          throw new Error(`Duplicate reference: ${name}`);
        refs[name] = ref;
      }
    return refs;
  };
  const attach = (g, refs) => {
    if (!Object.keys(refs).length) return g;
    if (Array.isArray(g)) return g.map((item) => attach(item, refs));
    return isGeometry(g) ? Object.assign({}, g, { [metadata]: refs }) : g;
  };
  const moved = (refs, matrix) => Object.fromEntries(
    Object.entries(refs).map(([name, ref]) => [
      name,
      { geometry: ref.geometry, matrix: multiply(matrix, ref.matrix) }
    ])
  );
  const add = (refs, name, ref) => {
    assertName(name);
    if (Object.hasOwn(refs, name))
      throw new Error(`Duplicate reference: ${name}`);
    refs[name] = ref;
  };
  const planar = (g) => {
    if (!k.geometries.geom2.isA(g) && !k.geometries.path2.isA(g))
      throw new Error("References require native planar geometry");
  };
  const references2 = {
    name(name, geometry) {
      planar(geometry);
      const refs = merge([geometry]);
      add(refs, name, { geometry: snapshot(geometry), matrix: identity() });
      return attach(geometry, refs);
    },
    nameOutlines(geometry, names) {
      if (!k.geometries.geom2.isA(geometry))
        throw new Error("nameOutlines requires a native Geom2");
      const refs = merge([geometry]);
      const outlines = k.geometries.geom2.toOutlines(
        snapshot(geometry)
      );
      const area = (points) => points.reduce((sum, p, i) => {
        const q = points[(i + 1) % points.length];
        return sum + p[0] * q[1] - p[1] * q[0];
      }, 0);
      for (const [role, name] of Object.entries(names)) {
        if (name === void 0) continue;
        if (role !== "outer" && role !== "hole")
          throw new Error(`Unknown outline role: ${role}`);
        const matches = outlines.filter(
          (points) => role === "outer" ? area(points) > 0 : area(points) < 0
        );
        if (matches.length !== 1)
          throw new Error(
            `Expected exactly one ${role} outline, found ${matches.length}`
          );
        add(refs, name, {
          geometry: k.geometries.path2.fromPoints({ closed: true }, matches[0]),
          matrix: identity()
        });
      }
      return attach(geometry, refs);
    },
    reference(name, geometry) {
      return attach(
        k.geometries.geom3.create(),
        read(references2.name(name, geometry))
      );
    },
    get(geometry, name) {
      const ref = read(geometry)[name];
      if (!Object.hasOwn(read(geometry), name))
        throw new Error(`Unknown reference: ${name}`);
      return snapshot(ref);
    },
    list(geometry) {
      return Object.keys(read(geometry));
    },
    collect(geometries2) {
      return snapshot(merge(inputs([geometries2])));
    }
  };
  const wrapped = { ...k, references: references2 };
  for (const namespace of [
    "booleans",
    "hulls",
    "expansions",
    "modifiers",
    "extrusions",
    "colors"
  ]) {
    wrapped[namespace] = { ...k[namespace] };
    for (const [name, fn] of Object.entries(k[namespace]))
      if (typeof fn === "function") {
        wrapped[namespace][name] = (...args) => {
          const refs = merge(inputs(args));
          let result = fn(...args);
          if (namespace === "booleans" && name === "subtract" && k.geometries.geom3.isA(result)) {
            result = cleanupSubtraction(kernel, result);
          }
          return attach(result, refs);
        };
      }
  }
  const transformResult = (fn, args, offset, boundsBased = false) => {
    const gs = inputs(args.slice(offset));
    if (!gs.some((g) => Object.keys(read(g)).length)) return fn(...args);
    const maps = gs.map((g) => read(g));
    const before = boundsBased ? gs.map((g) => k.measurements.measureBoundingBox(snapshot(g))[0]) : [];
    const matrix = boundsBased ? null : fn(...args.slice(0, offset), k.geometries.geom3.create()).transforms;
    const result = fn(...args);
    const results = Array.isArray(result) ? result : [result];
    const output = results.map((g, i) => {
      let m = matrix;
      if (boundsBased) {
        const after = k.measurements.measureBoundingBox(snapshot(g))[0];
        m = mat42.fromTranslation(
          mat42.create(),
          after.map((n, axis) => n - before[i][axis])
        );
      }
      return attach(g, moved(maps[i], Array.from(m)));
    });
    return Array.isArray(result) ? output : output[0];
  };
  wrapped.transforms = { ...k.transforms };
  for (const [name, fn] of Object.entries(k.transforms)) {
    const boundsBased = /^(center|align)/.test(name);
    const offset = /^center[XYZ]$|^mirror[XYZ]$/.test(name) ? 0 : 1;
    wrapped.transforms[name] = (...args) => transformResult(fn, args, offset, boundsBased);
  }
  wrapped.geometries = { ...k.geometries };
  for (const ns of ["geom2", "geom3", "path2"]) {
    wrapped.geometries[ns] = {
      ...k.geometries[ns],
      transform: (matrix, g) => attach(k.geometries[ns].transform(matrix, g), moved(read(g), matrix))
    };
  }
  wrapped.extrusions.extrudeLinear = (options, ...objects) => {
    const gs = inputs(objects);
    const { topOutlineName, bottomOutlineName } = options ?? {};
    if (topOutlineName === void 0 && bottomOutlineName === void 0) {
      const refs2 = gs.map(read);
      const result = k.extrusions.extrudeLinear(options, ...objects);
      return Array.isArray(result) ? result.map((g, i) => attach(g, refs2[i])) : attach(result, refs2[0] ?? {});
    }
    if (gs.length !== 1)
      throw new Error("Named extrusion outlines require exactly one profile");
    const profile = gs[0];
    planar(profile);
    if (k.geometries.path2.isA(profile) && !profile.isClosed)
      throw new Error("Named extrusion outlines require a closed path");
    const { height = 1, twistAngle = 0, twistSteps = 1 } = options;
    if (!Number.isFinite(height) || !Number.isFinite(twistAngle) || !Number.isInteger(twistSteps) || twistSteps < 1)
      throw new Error(
        "Invalid named extrusion height, twistAngle or twistSteps"
      );
    const refs = merge(gs);
    const source = snapshot(profile);
    const top = multiply(
      Array.from(mat42.fromTranslation(mat42.create(), [0, 0, height])),
      Array.from(mat42.fromZRotation(mat42.create(), twistAngle))
    );
    for (const [prefix, matrix] of [
      [bottomOutlineName, identity()],
      [topOutlineName, top]
    ]) {
      if (prefix === void 0) continue;
      add(refs, prefix, { geometry: source, matrix });
      for (const [name, ref] of Object.entries(read(profile)))
        add(refs, `${prefix}.${name}`, {
          geometry: ref.geometry,
          matrix: multiply(matrix, ref.matrix)
        });
    }
    return attach(k.extrusions.extrudeLinear(options, ...objects), refs);
  };
  cache.set(kernel, wrapped);
  cache.set(wrapped, wrapped);
  return wrapped;
}

// node_modules/@tscircuit/jscad/lib/geom3-to-indexed-mesh.ts
import jscad from "@jscad/modeling";
var edgeKey = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
function geom3ToIndexedMesh(input) {
  const generalize = jscad.modifiers.generalize;
  input = structuredClone(input);
  const inputExtent = Math.max(...jscad.measurements.measureDimensions(input));
  if (!Number.isFinite(inputExtent) || inputExtent <= 0)
    throw new Error("Expected finite nonempty geometry");
  const weldTolerance = Math.max(inputExtent * 1e-10, 1e-12);
  const cells = /* @__PURE__ */ new Map();
  const weld = (v) => {
    if (v.length !== 3 || v.some((value) => !Number.isFinite(value)))
      throw new Error("Expected finite mesh coordinates");
    const cell = v.map((value) => Math.floor(value / weldTolerance));
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const entries2 = cells.get(
            `${cell[0] + x},${cell[1] + y},${cell[2] + z}`
          );
          const existing = entries2?.find(
            (point3) => Math.hypot(...v.map((value, axis) => value - point3[axis])) <= weldTolerance
          );
          if (existing) return existing;
        }
    const point2 = [v[0], v[1], v[2]], key = cell.join(","), entries = cells.get(key);
    if (entries) entries.push(point2);
    else cells.set(key, [point2]);
    return point2;
  };
  const welded = jscad.geometries.geom3.fromPoints(
    jscad.geometries.geom3.toPolygons(input).map((poly) => poly.vertices.map(weld))
  );
  const geom = generalize({ snap: true, triangulate: true }, welded);
  const extent = Math.max(...jscad.measurements.measureDimensions(geom));
  if (!Number.isFinite(extent) || extent <= 0)
    throw new Error("Expected finite nonempty geometry");
  const epsilon = Math.max(extent * 1e-10, 1e-12);
  const snapTolerance = Math.max(
    2 * jscad.measurements.measureEpsilon(geom),
    epsilon
  );
  const positions = [], indices = [];
  const lookup = /* @__PURE__ */ new Map();
  const point = (index) => [
    positions[index * 3],
    positions[index * 3 + 1],
    positions[index * 3 + 2]
  ];
  const vertex = (v) => {
    if (v.length !== 3 || v.some((value) => !Number.isFinite(value)))
      throw new Error("Expected finite mesh coordinates");
    const key = v.map((x) => Math.round(x / epsilon)).join(",");
    let index = lookup.get(key);
    if (index === void 0) {
      index = positions.length / 3;
      positions.push(...v);
      lookup.set(key, index);
    }
    return index;
  };
  const area = ([a, b, c]) => {
    const pa = point(a), pb = point(b), pc = point(c);
    const u = pb.map((x, i) => x - pa[i]), v = pc.map((x, i) => x - pa[i]);
    return Math.hypot(
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0]
    );
  };
  const triangles = [];
  const edges = /* @__PURE__ */ new Map();
  for (const poly of jscad.geometries.geom3.toPolygons(geom)) {
    for (let i = 1; i < poly.vertices.length - 1; i++) {
      const triangle = [
        vertex(poly.vertices[0]),
        vertex(poly.vertices[i]),
        vertex(poly.vertices[i + 1])
      ];
      if (area(triangle) <= epsilon * epsilon) continue;
      triangles.push(triangle);
      triangle.forEach((a, i2) => {
        const b = triangle[(i2 + 1) % 3], key = edgeKey(a, b), entry = edges.get(key);
        if (entry) entry.count++;
        else edges.set(key, { a, b, count: 1 });
      });
    }
  }
  const unmatched = [...edges.values()].filter(({ count }) => count === 1);
  const candidates = [...new Set(unmatched.flatMap(({ a, b }) => [a, b]))];
  const sorted = [0, 1, 2].map(
    (axis) => [...candidates].sort(
      (a, b) => positions[a * 3 + axis] - positions[b * 3 + axis]
    )
  );
  const subdivisions = /* @__PURE__ */ new Map();
  for (const { a, b } of unmatched) {
    const pa = point(a), pb = point(b), direction = pb.map((x, i) => x - pa[i]), length = Math.hypot(...direction);
    if (length <= epsilon) continue;
    const axis = direction.reduce(
      (best, x, i) => Math.abs(x) > Math.abs(direction[best]) ? i : best,
      0
    );
    const unit = direction.map((x) => x / length), low = Math.min(pa[axis], pb[axis]), high = Math.max(pa[axis], pb[axis]);
    const byAxis = sorted[axis];
    let left = 0, right = byAxis.length;
    while (left < right) {
      const mid = left + right >>> 1;
      if (positions[byAxis[mid] * 3 + axis] < low) left = mid + 1;
      else right = mid;
    }
    const splits = [];
    for (let i = left; i < byAxis.length; i++) {
      const index = byAxis[i], p = point(index);
      if (p[axis] > high) break;
      if (index === a || index === b) continue;
      const delta = p.map((x, j) => x - pa[j]), along = delta.reduce((sum, x, j) => sum + x * unit[j], 0);
      if (along <= epsilon || along >= length - epsilon) continue;
      const distance = Math.hypot(...delta.map((x, j) => x - along * unit[j]));
      if (distance <= snapTolerance) splits.push({ index, t: along / length });
    }
    if (splits.length)
      subdivisions.set(
        edgeKey(a, b),
        splits.sort((x, y) => x.t - y.t).map(({ index }) => index)
      );
  }
  for (const triangle of triangles) {
    const boundary = triangle.flatMap((a, i) => {
      const b = triangle[(i + 1) % 3], splits = subdivisions.get(edgeKey(a, b));
      if (!splits) return [a];
      const edge = edges.get(edgeKey(a, b));
      return [a, ...edge.a === a ? splits : [...splits].reverse()];
    });
    if (boundary.length === 3) {
      indices.push(...triangle);
      continue;
    }
    const origin = point(boundary[0]);
    const center = origin.map(
      (value, axis) => value + boundary.reduce(
        (sum, index) => sum + (point(index)[axis] - value) / boundary.length,
        0
      )
    );
    const middle = vertex(center);
    for (let i = 0; i < boundary.length; i++) {
      const part = [
        middle,
        boundary[i],
        boundary[(i + 1) % boundary.length]
      ];
      if (area(part) <= epsilon * epsilon)
        throw new Error("Unable to preserve a degenerate mesh boundary");
      indices.push(...part);
    }
  }
  const compactPositions = [], compactIndices = [], remap = /* @__PURE__ */ new Map();
  for (const original of indices) {
    let index = remap.get(original);
    if (index === void 0) {
      index = compactPositions.length / 3;
      compactPositions.push(...point(original));
      remap.set(original, index);
    }
    compactIndices.push(index);
  }
  if (!compactIndices.length)
    throw new Error("Expected finite nonempty geometry");
  return { positions: compactPositions, indices: compactIndices };
}

// node_modules/@tscircuit/jscad/lib/index.ts
var jscad2 = withReferences();
var lib_default = jscad2;
var {
  booleans,
  colors,
  curves,
  expansions,
  extrusions,
  geometries,
  hulls,
  maths,
  measurements,
  modifiers,
  primitives,
  text,
  transforms,
  utils,
  references
} = jscad2;

export {
  __require,
  __export,
  geom3ToIndexedMesh,
  lib_default,
  geometries,
  measurements,
  createDrawCall,
  getJscadPlanPositions,
  getCadModelMatrix,
  getBoardDrawCalls,
  getDrawingDrawCalls
};
