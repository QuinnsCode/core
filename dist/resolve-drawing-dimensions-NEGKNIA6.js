import {
  cssSelectPrimitiveComponentAdapter,
  getAssemblyScope,
  getDrawingViewGeometry,
  preprocessSelector,
  usesResolvedDrawingScene
} from "./chunk-UD7TXDX5.js";
import {
  createDrawCall,
  getBoardDrawCalls,
  getCadModelMatrix,
  getDrawingDrawCalls,
  getJscadPlanPositions,
  lib_default
} from "./chunk-CE5AIPIV.js";

// lib/utils/assembly-drawing/dimensions/resolve-drawing-dimensions.ts
import { vec3 as vec34 } from "gl-matrix";
import {
  buildCamera,
  computeWorldAABB,
  createOutlineSection
} from "poppygl";

// lib/utils/assembly-drawing/geometry/get-drawing-scene-points.ts
import { vec3 } from "gl-matrix";
function getDrawingScenePoints(drawCalls) {
  return drawCalls.flatMap((drawCall) => {
    const indices = drawCall.indices ?? Array.from({ length: drawCall.positions.length / 3 }, (_, i) => i);
    return Array.from(
      indices,
      (index) => vec3.transformMat4(
        new Float64Array(3),
        drawCall.positions.subarray(index * 3, index * 3 + 3),
        drawCall.model
      )
    );
  });
}

// lib/utils/assembly-drawing/geometry/get-drawing-model-features.ts
import { vec3 as vec32 } from "gl-matrix";
import {
  executeJscadOperations
} from "jscad-planner";
function getDrawingModelFeatures(selected) {
  const features = [];
  for (const cad of selected) {
    if (cad.type !== "cad_component" || !cad.model_jscad) continue;
    const source = selected.find(
      (part) => part.type === "source_component" && part.source_component_id === cad.source_component_id
    );
    const partName = source?.type === "source_component" ? source.name : "unnamed part";
    const plans = Array.isArray(cad.model_jscad) ? cad.model_jscad : [cad.model_jscad];
    const nativeFeatures = (() => {
      try {
        return lib_default.references.collect(
          plans.flatMap(
            (plan) => executeJscadOperations(
              lib_default,
              plan
            )
          )
        );
      } catch {
        throw new Error(
          `Part "${partName}" has invalid or duplicate named model geometry`
        );
      }
    })();
    if (!Object.keys(nativeFeatures).length) continue;
    const planPositions = getJscadPlanPositions(cad.model_jscad);
    if (!planPositions.length)
      throw new Error(`Part "${partName}" has no native model geometry`);
    const model = getCadModelMatrix(cad, planPositions, selected);
    for (const [name, feature] of Object.entries(nativeFeatures)) {
      const geometry = feature.geometry;
      const segments = lib_default.geometries.geom2.isA(geometry) ? lib_default.geometries.geom2.toSides(geometry) : (() => {
        const points = lib_default.geometries.path2.toPoints(geometry);
        return points.slice(0, geometry.isClosed ? points.length : -1).map((point, i) => [point, points[(i + 1) % points.length]]);
      })();
      const positions = segments.flatMap(
        (segment) => segment.flatMap(([x, y]) => [
          ...vec32.transformMat4(vec32.create(), [x, y, 0], feature.matrix)
        ])
      );
      const drawCall = createDrawCall(positions, model, 1);
      drawCall.indices = Uint32Array.from(
        { length: positions.length / 3 },
        (_, i) => i
      );
      features.push({
        name,
        sourceComponentId: cad.source_component_id,
        drawCalls: [drawCall]
      });
    }
  }
  return features;
}

// lib/utils/assembly-drawing/dimensions/create-drawing-reference-selector.ts
import { selectAll } from "css-select";
function createDrawingReferenceSelector(view, features) {
  const build = (part, parent) => {
    const node = { part, parent, children: [] };
    node.children = [
      ...part.children.map((child) => build(child, node)),
      ...features.filter(
        (feature) => feature.sourceComponentId === part.source_component_id
      ).map((feature) => ({ feature, parent: node, children: [] }))
    ];
    return node;
  };
  const root = build(getAssemblyScope(view), null);
  const descendants = (nodes) => nodes.flatMap((node) => [node, ...descendants(node.children)]);
  const attribute = (node, name) => node.part ? cssSelectPrimitiveComponentAdapter.getAttributeValue(node.part, name) : name === "class" || name === "name" ? node.feature.name : void 0;
  const adapter = {
    isTag: (node) => true,
    getParent: (node) => node.parent,
    getChildren: (node) => node.children,
    getName: (node) => node.part?.lowercaseComponentName ?? "edge",
    getAttributeValue: attribute,
    hasAttrib: (node, name) => attribute(node, name) != null,
    getSiblings: (node) => node.parent?.children ?? [node],
    getText: () => "",
    removeSubsets: (nodes) => nodes.filter(
      (node) => !nodes.some(
        (other) => other !== node && descendants(other.children).includes(node)
      )
    ),
    existsOne: (test, nodes) => descendants(nodes).some(test),
    findAll: (test, nodes) => descendants(nodes).filter(test),
    findOne: (test, nodes) => descendants(nodes).find(test) ?? null,
    equals: (a, b) => a === b
  };
  return (selector) => selectAll(preprocessSelector(selector, view), [root], { adapter });
}

// lib/utils/assembly-drawing/dimensions/resolve-drawing-reference-points.ts
async function resolveDrawingReferencePoints(view, dimensions, selected, select) {
  const resolved = /* @__PURE__ */ new Map();
  const cache = /* @__PURE__ */ new Map();
  const pcbGeometry = (node) => {
    const part = node.part;
    if (part?.componentName === "Hole")
      return selected.find(
        (element) => element.type === "pcb_hole" && element.pcb_hole_id === part.pcb_hole_id
      );
    if (part?.componentName === "PlatedHole")
      return selected.find(
        (element) => element.type === "pcb_plated_hole" && element.pcb_plated_hole_id === part.pcb_plated_hole_id
      );
    if (part?.componentName === "Board")
      return selected.find(
        (element) => element.type === "pcb_board" && element.pcb_board_id === part.pcb_board_id
      );
  };
  const resolve = async (selector) => {
    const matches = select(selector).filter(
      (node2) => node2.feature || pcbGeometry(node2)
    );
    const fail = (reason) => {
      throw new Error(
        `Dimension reference "${selector}" in part view "${view.name || "unnamed part view"}" ${reason}`
      );
    };
    if (matches.length !== 1)
      fail(
        `matched ${matches.length} holes, boards or named model features in the selected geometry; expected exactly one`
      );
    const node = matches[0];
    const cached = cache.get(node);
    if (cached) return cached;
    let points;
    if (node.feature) {
      points = getDrawingScenePoints(node.feature.drawCalls);
    } else {
      const geometry = pcbGeometry(node);
      if (selected.some((element) => element.type === "pcb_bend"))
        fail("cannot yet anchor PCB references on a folded board");
      if (geometry.type === "pcb_hole" || geometry.type === "pcb_plated_hole") {
        points = [[-geometry.x, 0, geometry.y]];
      } else {
        points = getDrawingScenePoints(
          getBoardDrawCalls(geometry, [geometry])
        );
      }
    }
    if (!points.length) fail("has no geometry");
    cache.set(node, points);
    return points;
  };
  for (const dimension of dimensions) {
    const { fromRef, toRef } = dimension._parsedProps;
    if (fromRef && toRef)
      resolved.set(dimension, [await resolve(fromRef), await resolve(toRef)]);
  }
  return resolved;
}

// lib/utils/assembly-drawing/dimensions/get-drawing-reference-anchor.ts
import { mat4, vec3 as vec33 } from "gl-matrix";
function getDrawingReferenceAnchor(points, anchor, viewMatrix, section, selector, oppositePoints, axis) {
  const projected = points.map(
    (point) => vec33.transformMat4(new Float64Array(3), point, viewMatrix)
  );
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const point of projected)
    for (let axis2 = 0; axis2 < 3; axis2++) {
      min[axis2] = Math.min(min[axis2], point[axis2]);
      max[axis2] = Math.max(max[axis2], point[axis2]);
    }
  const center = min.map((value, axis2) => (value + max[axis2]) / 2);
  if (anchor === void 0 && points.length > 1) {
    const opposite = oppositePoints.map(
      (point) => vec33.transformMat4(new Float64Array(3), point, viewMatrix)
    );
    const oppositeMin = [Infinity, Infinity], oppositeMax = [-Infinity, -Infinity];
    for (const point of opposite)
      for (let coordinate = 0; coordinate < 2; coordinate++) {
        oppositeMin[coordinate] = Math.min(
          oppositeMin[coordinate],
          point[coordinate]
        );
        oppositeMax[coordinate] = Math.max(
          oppositeMax[coordinate],
          point[coordinate]
        );
      }
    const enclosesOpposite = [0, 1].every(
      (coordinate) => min[coordinate] <= oppositeMin[coordinate] + 1e-7 && max[coordinate] >= oppositeMax[coordinate] - 1e-7
    ) && [0, 1].some(
      (coordinate) => max[coordinate] - min[coordinate] > oppositeMax[coordinate] - oppositeMin[coordinate] + 1e-7
    );
    if (enclosesOpposite) {
      const oppositeCenter = oppositeMin.map(
        (value, coordinate) => (value + oppositeMax[coordinate]) / 2
      );
      const candidates = [
        { anchor: "left", axis: "x", distance: oppositeCenter[0] - min[0] },
        { anchor: "right", axis: "x", distance: max[0] - oppositeCenter[0] },
        { anchor: "bottom", axis: "y", distance: oppositeCenter[1] - min[1] },
        { anchor: "top", axis: "y", distance: max[1] - oppositeCenter[1] }
      ];
      anchor = candidates.filter((candidate) => !axis || candidate.axis === axis).reduce(
        (nearest, candidate) => candidate.distance < nearest.distance - 1e-7 ? candidate : nearest
      ).anchor;
      center[0] = oppositeCenter[0];
      center[1] = oppositeCenter[1];
    }
  }
  anchor ??= "center";
  if (anchor === "left") center[0] = min[0];
  if (anchor === "right") center[0] = max[0];
  if (anchor === "bottom") center[1] = min[1];
  if (anchor === "top") center[1] = max[1];
  if (points.length === 1 && anchor !== "center")
    throw new Error(
      `Dimension reference "${selector}" is a hole center; use a center anchor`
    );
  if (section) {
    const inverseView = mat4.invert(new Float64Array(16), viewMatrix);
    const world = vec33.transformMat4(new Float64Array(3), center, inverseView);
    const sectionAxis = section.axis === "x" ? 0 : section.axis === "y" ? 1 : 2;
    const distance = world[sectionAxis] - section.offset;
    if (section.keepSide === "less" ? distance > 1e-7 : distance < -1e-7)
      throw new Error(
        `Dimension reference "${selector}" has its ${anchor} anchor outside the retained section`
      );
  }
  return center;
}

// lib/utils/assembly-drawing/dimensions/resolve-drawing-edge-references.ts
function resolveDrawingEdgeReferences(view, dimensions, select) {
  const resolved = /* @__PURE__ */ new Map();
  for (const dimension of dimensions) {
    const selector = dimension._parsedProps.edgeRef;
    if (!selector) continue;
    const matches = select(selector).flatMap(
      (node) => node.feature ? [node.feature] : []
    );
    if (matches.length !== 1)
      throw new Error(
        `Dimension edgeRef "${selector}" in part view "${view.name || "unnamed part view"}" matched ${matches.length} named model features in the selected geometry; expected exactly one`
      );
    resolved.set(dimension, matches[0]);
  }
  return resolved;
}

// lib/utils/assembly-drawing/dimensions/resolve-drawing-dimensions.ts
var cameraDirections = {
  x_positive: [1, 0, 0],
  x_negative: [-1, 0, 0],
  y_positive: [0, 0, -1],
  y_negative: [0, 0, 1],
  z_positive: [0, 1, 0],
  z_negative: [0, -1, 0],
  isometric: [1, 1, -1]
};
async function resolveDrawingDimensions(view, drawingView, circuitJson) {
  const dimensions = view.children.filter(
    (child) => child.componentName === "AssemblyDrawingDimension"
  );
  if (!dimensions.length) return [];
  const selected = getDrawingViewGeometry(circuitJson, drawingView);
  const features = dimensions.some(
    ({ _parsedProps: props }) => props.edgeRef || props.fromRef
  ) ? getDrawingModelFeatures(selected) : [];
  const select = createDrawingReferenceSelector(view, features);
  const edges = resolveDrawingEdgeReferences(view, dimensions, select);
  const referencePoints = await resolveDrawingReferencePoints(
    view,
    dimensions,
    selected,
    select
  );
  const fail = (reason) => {
    throw new Error(`Part view "${view.name || "unnamed part view"}" ${reason}`);
  };
  const drawCalls = (() => {
    try {
      return getDrawingDrawCalls(selected);
    } catch (error) {
      return fail(
        `could not resolve model geometry for dimensions: ${error.message}`
      );
    }
  })();
  if (!getDrawingScenePoints(drawCalls).length)
    fail("has no geometry to dimension");
  const bounds = computeWorldAABB(drawCalls);
  const center = bounds.min.map((min, i) => (min + bounds.max[i]) / 2);
  const distance = Math.max(
    1,
    Math.hypot(...bounds.min.map((min, i) => bounds.max[i] - min)) * 3
  );
  const canonical = usesResolvedDrawingScene(view);
  const direction = cameraDirections[drawingView.direction].map(
    (n, i) => canonical && i !== 1 ? -n : n
  );
  const eye = center.map(
    (n, i) => n + direction[i] / Math.hypot(...direction) * distance
  );
  const up = drawingView.direction.startsWith("z_") ? canonical ? "z+" : "z-" : "y+";
  const section = drawingView.section;
  const sectionPlane = section ? {
    axis: section.axis === "x" ? "x" : section.axis === "y" ? "z" : "y",
    offset: section.axis === "y" ? -section.offset : section.offset,
    keepSide: section.axis === "y" ? section.keep_side === "less" ? "greater" : "less" : section.keep_side,
    hatchSpacing: section.hatch_spacing ?? 1
  } : void 0;
  if (canonical && sectionPlane && sectionPlane.axis !== "y") {
    sectionPlane.offset = -sectionPlane.offset;
    sectionPlane.keepSide = sectionPlane.keepSide === "less" ? "greater" : "less";
  }
  const retained = sectionPlane ? createOutlineSection(drawCalls, sectionPlane).drawCalls : drawCalls;
  const points = getDrawingScenePoints(retained);
  if (!points.length) fail("has no retained geometry to dimension");
  let camera = buildCamera(
    retained,
    drawingView.width,
    drawingView.height,
    45,
    eye,
    center,
    up,
    null,
    "orthographic"
  );
  drawingView.scale = Number(
    (camera.proj[5] * drawingView.height / 2).toPrecision(6)
  );
  camera = buildCamera(
    retained,
    drawingView.width,
    drawingView.height,
    45,
    eye,
    center,
    up,
    null,
    "orthographic",
    drawingView.height / drawingView.scale
  );
  const toView = (point) => vec34.transformMat4(new Float64Array(3), point, camera.view);
  const toPaper = (point) => {
    const projected = vec34.transformMat4(
      new Float64Array(3),
      point,
      camera.proj
    );
    return {
      x: drawingView.center.x + projected[0] * drawingView.width / 2,
      y: drawingView.center.y + projected[1] * drawingView.height / 2
    };
  };
  const projectedPoints = points.map(toView);
  const lanes = { x: 0, y: 0 };
  return dimensions.map((dimension) => {
    const props = dimension._parsedProps;
    const edge = edges.get(dimension);
    const edgeDrawCalls = edge && (sectionPlane ? createOutlineSection(edge.drawCalls, sectionPlane).drawCalls : edge.drawCalls);
    const targetPoints = edgeDrawCalls ? getDrawingScenePoints(edgeDrawCalls).map(toView) : projectedPoints;
    if (!targetPoints.length)
      fail(
        `dimension "${props.name || props.edgeRef || "unnamed dimension"}" has no geometry`
      );
    const extent = (axis2) => targetPoints.reduce((max, p) => Math.max(max, p[axis2]), -Infinity) - targetPoints.reduce((min, p) => Math.min(min, p[axis2]), Infinity);
    const pair = referencePoints.get(dimension);
    const anchors = pair?.map(
      (points2, index) => getDrawingReferenceAnchor(
        points2,
        index === 0 ? props.fromAnchor : props.toAnchor,
        camera.view,
        sectionPlane,
        index === 0 ? props.fromRef : props.toRef,
        pair[1 - index],
        props.axis
      )
    );
    let axis = props.heightOfView || edge && extent(1) > extent(0) ? 1 : 0;
    if (anchors) {
      const horizontal = Math.abs(anchors[1][0] - anchors[0][0]);
      const vertical = Math.abs(anchors[1][1] - anchors[0][1]);
      axis = props.axis === "y" || props.axis !== "x" && vertical > horizontal ? 1 : 0;
    }
    const other = axis === 0 ? 1 : 0;
    const extreme = (sign) => targetPoints.reduce((a, b) => {
      const difference = sign * (b[axis] - a[axis]);
      return difference > 1e-7 || Math.abs(difference) <= 1e-7 && b[other] > a[other] ? b : a;
    });
    const orderedAnchors = anchors?.sort((a, b) => a[axis] - b[axis]);
    const startPoint = orderedAnchors?.[0] ?? extreme(-1), endPoint = orderedAnchors?.[1] ?? extreme(1);
    const measurement = endPoint[axis] - startPoint[axis];
    if (!Number.isFinite(measurement) || measurement <= 1e-7)
      fail(
        `dimension "${props.name || props.edgeRef || "unnamed dimension"}" has zero projected extent`
      );
    const edgeStart = toPaper(startPoint), edgeEnd = toPaper(endPoint);
    const lane = axis === 0 ? "x" : "y";
    const offset = 5 + 5 * lanes[lane]++;
    const outerPoint = projectedPoints.reduce(
      (a, b) => b[other] > a[other] ? b : a
    );
    const outer = toPaper(outerPoint);
    return {
      name: props.name?.trim() || void 0,
      text: `${Number(measurement.toFixed(3)) || Number(measurement.toPrecision(3))} mm`,
      start: axis === 0 ? { x: edgeStart.x, y: outer.y + offset } : { x: outer.x + offset, y: edgeStart.y },
      end: axis === 0 ? { x: edgeEnd.x, y: outer.y + offset } : { x: outer.x + offset, y: edgeEnd.y },
      edge_ref_start: edgeStart,
      edge_ref_end: edgeEnd,
      edge_ref_name: edge?.name
    };
  });
}
export {
  resolveDrawingDimensions
};
