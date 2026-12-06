import {
  geom3ToIndexedMesh,
  geometries,
  getCadModelMatrix,
  measurements
} from "./chunk-CE5AIPIV.js";

// lib/assembly-explosion/check-circuit-json-assembly-explosion-collisions.ts
import {
  cad_explosion_collision_error,
  cad_explosion_collision_check_warning
} from "circuit-json";

// node_modules/@tscircuit/cad-collision-checking/lib/CadCollisionCheckingSolver.ts
import { BaseSolver } from "@tscircuit/solver-utils";

// node_modules/@tscircuit/cad-collision-checking/lib/collision-mesh.ts
function serializeCollisionMesh(solid) {
  const mesh = solid.getMesh();
  return {
    numProp: mesh.numProp,
    vertProperties: Array.from(mesh.vertProperties),
    triVerts: Array.from(mesh.triVerts),
    mergeFromVert: Array.from(mesh.mergeFromVert),
    mergeToVert: Array.from(mesh.mergeToVert)
  };
}
function createCollisionSolid(mesh, manifold) {
  let solid;
  try {
    solid = new manifold.Manifold(
      new manifold.Mesh({
        numProp: mesh.numProp,
        vertProperties: new Float32Array(mesh.vertProperties),
        triVerts: new Uint32Array(mesh.triVerts),
        mergeFromVert: mesh.mergeFromVert ? new Uint32Array(mesh.mergeFromVert) : void 0,
        mergeToVert: mesh.mergeToVert ? new Uint32Array(mesh.mergeToVert) : void 0
      })
    );
  } catch {
    throw new Error("Collision geometry must be a nonempty closed solid");
  }
  if (solid.status() !== "NoError" || solid.isEmpty() || solid.volume() <= 0) {
    solid.delete();
    throw new Error("Collision geometry must be a nonempty closed solid");
  }
  return solid;
}

// node_modules/@tscircuit/cad-collision-checking/lib/TranslationSweep.ts
var boundsOverlap = (a, b) => [0, 1, 2].every(
  (axis) => a.min[axis] < b.max[axis] && b.min[axis] < a.max[axis]
);
var TranslationSweep = class {
  constructor(solid, displacement, manifold) {
    this.solid = solid;
    this.displacement = displacement;
    this.manifold = manifold;
    const mesh = solid.getMesh();
    const points = [];
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < mesh.vertProperties.length; i += mesh.numProp) {
      const point = [
        mesh.vertProperties[i],
        mesh.vertProperties[i + 1],
        mesh.vertProperties[i + 2]
      ];
      points.push(point);
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], point[axis]);
        max[axis] = Math.max(max[axis], point[axis]);
      }
    }
    this.sweptBounds = this.getSweptBounds(min, max);
    for (let i = 0; i < mesh.triVerts.length; i += 3) {
      const indices = Array.from(mesh.triVerts.subarray(i, i + 3));
      const vertices = indices.map((index) => points[index]);
      const [a, b, c] = vertices;
      const ab = b.map((v, axis) => v - a[axis]);
      const ac = c.map((v, axis) => v - a[axis]);
      const facing = (ab[1] * ac[2] - ab[2] * ac[1]) * displacement[0] + (ab[2] * ac[0] - ab[0] * ac[2]) * displacement[1] + (ab[0] * ac[1] - ab[1] * ac[0]) * displacement[2];
      if (facing <= 0) continue;
      this.triangles.push({
        indices,
        vertices,
        sweptBounds: this.getSweptBounds(
          [0, 1, 2].map((axis) => Math.min(a[axis], b[axis], c[axis])),
          [0, 1, 2].map((axis) => Math.max(a[axis], b[axis], c[axis]))
        )
      });
    }
  }
  solid;
  displacement;
  manifold;
  triangles = [];
  sweptBounds;
  getSweptBounds(min, max) {
    return {
      min: min.map(
        (v, axis) => v + Math.min(0, this.displacement[axis])
      ),
      max: max.map(
        (v, axis) => v + Math.max(0, this.displacement[axis])
      )
    };
  }
  translated(point) {
    return point.map((v, axis) => v + this.displacement[axis]);
  }
  /** Return the caller-owned intersection with NEW occupied space, plus work
   * counters. Bounds and the convex envelope only reject work; a reported hit
   * always comes from the original triangle prisms and the obstacle mesh.
   *
   * If P is the union of all leading triangle prisms, S the starting solid and
   * O the obstacle, the answer is (P \ S) ∩ O. A hull H containing every prism
   * that can reach O gives R = (H ∩ O) \ S, so P ∩ R is the same answer. Prisms
   * disjoint from R can be omitted without changing that set. This also covers
   * containment, disconnected solids, concavities, and existing overlaps.
   */
  intersect(obstacle) {
    const { manifold, sweptBounds } = this;
    const handles = [];
    const own = (solid) => {
      handles.push(solid);
      return solid;
    };
    const check = (solid) => {
      if (solid.status() !== "NoError")
        throw new Error("Could not evaluate continuous collision geometry");
      return solid;
    };
    let intersection;
    let constructedPrisms = 0;
    const result = (solid) => {
      intersection = check(solid);
      return {
        intersection,
        sweptTriangles: this.triangles.length,
        constructedPrisms
      };
    };
    const empty = () => result(own(manifold.Manifold.union([])));
    try {
      const cube = own(
        manifold.Manifold.cube(
          sweptBounds.max.map((v, axis) => v - sweptBounds.min[axis])
        )
      );
      const clip = own(cube.translate(sweptBounds.min));
      const local = check(own(obstacle.intersect(clip)));
      if (local.isEmpty()) return result(local);
      const localBounds = local.boundingBox();
      const candidates = this.triangles.filter(
        (triangle) => boundsOverlap(triangle.sweptBounds, localBounds)
      );
      if (!candidates.length) return empty();
      const vertices = /* @__PURE__ */ new Map();
      for (const triangle of candidates)
        triangle.indices.forEach(
          (index, i) => vertices.set(index, triangle.vertices[i])
        );
      const points = [...vertices.values()];
      const envelope = own(
        manifold.Manifold.hull([
          ...points,
          ...points.map((point) => this.translated(point))
        ])
      );
      const possible = check(own(envelope.intersect(local)));
      if (possible.isEmpty()) return result(possible);
      const region = check(own(possible.subtract(this.solid)));
      if (region.isEmpty()) return result(region);
      const regions = region.decompose();
      handles.push(...regions);
      const regionBounds = regions.map((part) => part.boundingBox());
      const prisms = [];
      for (const triangle of candidates) {
        if (!regionBounds.some(
          (bounds) => boundsOverlap(triangle.sweptBounds, bounds)
        ))
          continue;
        prisms.push(
          own(
            manifold.Manifold.hull([
              ...triangle.vertices,
              ...triangle.vertices.map((point) => this.translated(point))
            ])
          )
        );
      }
      constructedPrisms = prisms.length;
      const sweep = own(manifold.Manifold.union(prisms));
      return result(own(sweep.intersect(region)));
    } finally {
      for (const handle of handles) if (handle !== intersection) handle.delete();
    }
  }
};

// node_modules/@tscircuit/cad-collision-checking/lib/load-collision-manifold.ts
import {
  getManifoldModule,
  getManifoldModuleSync
} from "@tscircuit/manifold-2d";
function loadCollisionManifold() {
  return getManifoldModule();
}
function getInitializedCollisionManifold() {
  const initialized = getManifoldModuleSync();
  if (!initialized)
    throw new Error(
      "Await loadCollisionManifold() before constructing a collision solver"
    );
  return initialized;
}

// node_modules/@tscircuit/cad-collision-checking/lib/validate-collision-problem.ts
function validateCollisionProblem(problem) {
  const solidIds = new Set(problem.solids.map((solid) => solid.solidId));
  if (solidIds.size !== problem.solids.length)
    throw new Error("Collision solid identities must be unique");
  if (new Set(problem.moves.map((move) => move.moveId)).size !== problem.moves.length)
    throw new Error("Collision move identities must be unique");
  for (const solid of problem.solids) {
    const mesh = solid.mesh;
    if (!Number.isInteger(mesh.numProp) || mesh.numProp < 3 || !mesh.vertProperties.length || mesh.vertProperties.length % mesh.numProp || !mesh.triVerts.length || mesh.triVerts.length % 3 || !mesh.vertProperties.every(Number.isFinite))
      throw new Error("Collision meshes require finite triangle geometry");
    const vertexCount = mesh.vertProperties.length / mesh.numProp;
    if (!mesh.triVerts.every(
      (vertex) => Number.isInteger(vertex) && vertex >= 0 && vertex < vertexCount
    ))
      throw new Error(
        "Collision mesh triangle indices must reference existing vertices"
      );
    if ((mesh.mergeFromVert?.length ?? 0) !== (mesh.mergeToVert?.length ?? 0) || ![...mesh.mergeFromVert ?? [], ...mesh.mergeToVert ?? []].every(
      (vertex) => Number.isInteger(vertex) && vertex >= 0 && vertex < vertexCount
    ))
      throw new Error(
        "Collision mesh merge indices must reference existing vertices"
      );
  }
  for (const move of problem.moves) {
    if (move.translation.length !== 3 || !move.translation.every(Number.isFinite))
      throw new Error(
        "Collision translations require three finite millimetre coordinates"
      );
    if (move.solidIds.some((solidId) => !solidIds.has(solidId)))
      throw new Error("Collision movement targets a missing solid");
  }
}

// node_modules/@tscircuit/cad-collision-checking/lib/get-problem-bounds.ts
function getProblemBounds(problem) {
  const bounds = { min: [0, 0, 0], max: [0, 0, 0] };
  const offsets = /* @__PURE__ */ new Map();
  for (const solid of problem.solids) offsets.set(solid.solidId, [0, 0, 0]);
  for (let moveIndex = -1; moveIndex < problem.moves.length; moveIndex++) {
    if (moveIndex >= 0) {
      const move = problem.moves[moveIndex];
      for (const solidId of new Set(move.solidIds)) {
        const offset = offsets.get(solidId);
        offsets.set(
          solidId,
          offset.map(
            (coordinate, axis) => coordinate + move.translation[axis]
          )
        );
      }
    }
    for (const solid of problem.solids) {
      const offset = offsets.get(solid.solidId);
      for (let vertex = 0; vertex < solid.mesh.vertProperties.length; vertex += solid.mesh.numProp)
        for (let axis = 0; axis < 3; axis++) {
          const coordinate = solid.mesh.vertProperties[vertex + axis] + offset[axis];
          bounds.min[axis] = Math.min(bounds.min[axis], coordinate);
          bounds.max[axis] = Math.max(bounds.max[axis], coordinate);
        }
    }
  }
  return bounds;
}

// node_modules/@tscircuit/cad-collision-checking/lib/visualize-collision-problem.ts
function meshPositions(mesh) {
  const positions = [];
  for (let i = 0; i < mesh.vertProperties.length; i += mesh.numProp)
    positions.push(...mesh.vertProperties.slice(i, i + 3));
  return positions;
}
function meshCenter(mesh) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.vertProperties.length; i += mesh.numProp)
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis], mesh.vertProperties[i + axis]);
      max[axis] = Math.max(max[axis], mesh.vertProperties[i + axis]);
    }
  return min.map((n, axis) => (n + max[axis]) / 2);
}
function visualizeCollisionProblem({
  inputProblem,
  offsets,
  collisionMeshes,
  collisions,
  moveIndex,
  solved,
  failed
}) {
  const movingIds = new Set(inputProblem.moves.flatMap((move) => move.solidIds));
  const meshes = inputProblem.solids.map((solid) => ({
    id: solid.solidId,
    positions: meshPositions(solid.mesh),
    indices: [...solid.mesh.triVerts],
    position: [...offsets.get(solid.solidId) ?? [0, 0, 0]],
    color: movingIds.has(solid.solidId) ? "#3283b5" : "#94a3b8",
    opacity: movingIds.has(solid.solidId) ? 1 : 0.45
  }));
  for (const [index, mesh] of collisionMeshes.entries())
    meshes.push({
      id: `intersection-${index}`,
      positions: meshPositions(mesh),
      indices: [...mesh.triVerts],
      color: "#f97316"
    });
  const progress = `${Math.min(moveIndex, inputProblem.moves.length)}/${inputProblem.moves.length} moves checked`;
  const status = failed ? "CHECK INCOMPLETE" : collisionMeshes.length ? `COLLISION DETECTED: ${collisionMeshes.length} pair(s)` : solved ? "NO COLLISION DETECTED" : "CHECK NOT COMPLETE";
  const graphics = {
    title: `${status} \u2014 ${progress}${collisions.map((collision) => {
      const moving = inputProblem.solids.find(
        (solid) => solid.solidId === collision.movingSolidId
      );
      const obstacle = inputProblem.solids.find(
        (solid) => solid.solidId === collision.obstacleSolidId
      );
      return ` \u2014 ${moving.name} / ${obstacle.name}: ${Number(collision.sweptIntersectionVolumeMm3.toPrecision(5))} mm\xB3 new swept intersection`;
    }).join("")}`,
    bounds: getProblemBounds(inputProblem),
    meshes,
    lines: [],
    labels: inputProblem.solids.map((solid) => ({
      text: solid.name,
      position: meshCenter(solid.mesh).map(
        (n, axis) => n + (offsets.get(solid.solidId)?.[axis] ?? 0)
      )
    }))
  };
  const pathOffsets = /* @__PURE__ */ new Map();
  for (const move of inputProblem.moves)
    for (const solidId of new Set(move.solidIds)) {
      const solid = inputProblem.solids.find(
        (candidate) => candidate.solidId === solidId
      );
      const offset = pathOffsets.get(solidId) ?? [0, 0, 0];
      const start = meshCenter(solid.mesh).map(
        (n, axis) => n + offset[axis]
      );
      const end = start.map((n, axis) => n + move.translation[axis]);
      if (Math.hypot(...move.translation))
        graphics.lines.push({
          points: [start, end],
          dashed: true,
          arrow: true,
          color: "#64748b"
        });
      pathOffsets.set(
        solidId,
        offset.map((n, axis) => n + move.translation[axis])
      );
    }
  return graphics;
}

// node_modules/@tscircuit/cad-collision-checking/lib/CadCollisionCheckingSolver.ts
var boundsOverlap2 = (a, b) => [0, 1, 2].every(
  (axis) => a.min[axis] < b.max[axis] && b.min[axis] < a.max[axis]
);
var CadCollisionCheckingSolver = class extends BaseSolver {
  inputProblem;
  manifold;
  solids = /* @__PURE__ */ new Map();
  offsets = /* @__PURE__ */ new Map();
  collisions = [];
  collisionMeshes = [];
  preparedCount = 0;
  moveIndex = 0;
  movingIndex = 0;
  translatedCount = 0;
  checkedPairCount = 0;
  candidates = [];
  candidateIndex = 0;
  sweep;
  sweptTriangleCount = 0;
  constructedPrismCount = 0;
  disposed = false;
  constructor(inputProblem, options = {}) {
    super();
    validateCollisionProblem(inputProblem);
    this.inputProblem = structuredClone(inputProblem);
    this.manifold = options.manifold ?? getInitializedCollisionManifold();
    this.MAX_ITERATIONS = inputProblem.solids.length + inputProblem.moves.reduce(
      (total, move) => total + new Set(move.solidIds).size * (inputProblem.solids.length + 3) + 1,
      1
    );
    this.refreshStats();
  }
  _step() {
    try {
      this.advance();
      this.refreshStats();
    } catch (error) {
      this.dispose();
      throw error;
    }
  }
  advance() {
    if (this.preparedCount < this.inputProblem.solids.length) {
      const solid = this.inputProblem.solids[this.preparedCount];
      this.solids.set(
        solid.solidId,
        createCollisionSolid(solid.mesh, this.manifold)
      );
      this.offsets.set(solid.solidId, [0, 0, 0]);
      this.preparedCount++;
      return;
    }
    const move = this.inputProblem.moves[this.moveIndex];
    if (!move) {
      this.solved = true;
      this.dispose();
      return;
    }
    const movingSolidIds = [...new Set(move.solidIds)];
    if (!Math.hypot(...move.translation)) {
      this.moveIndex++;
      return;
    }
    if (this.movingIndex < movingSolidIds.length) {
      const movingSolidId = movingSolidIds[this.movingIndex];
      const movingSolid = this.solids.get(movingSolidId);
      if (!this.sweep) {
        const bounds = movingSolid.boundingBox();
        const sweptBounds = {
          min: bounds.min.map(
            (coordinate, axis) => coordinate + Math.min(0, move.translation[axis])
          ),
          max: bounds.max.map(
            (coordinate, axis) => coordinate + Math.max(0, move.translation[axis])
          )
        };
        this.candidates = [...this.solids].filter(
          ([solidId, solid]) => !movingSolidIds.includes(solidId) && boundsOverlap2(sweptBounds, solid.boundingBox())
        ).map(([solidId]) => solidId);
        if (!this.candidates.length) {
          this.movingIndex++;
          return;
        }
        this.sweep = new TranslationSweep(
          movingSolid,
          move.translation,
          this.manifold
        );
        this.candidateIndex = 0;
        return;
      }
      const obstacleSolidId = this.candidates[this.candidateIndex];
      if (obstacleSolidId === void 0) {
        this.sweep = void 0;
        this.movingIndex++;
        return;
      }
      const { intersection, sweptTriangles, constructedPrisms } = this.sweep.intersect(this.solids.get(obstacleSolidId));
      this.sweptTriangleCount += sweptTriangles;
      this.constructedPrismCount += constructedPrisms;
      try {
        if (intersection.status() !== "NoError")
          throw new Error("Could not intersect collision solids");
        const sweptIntersectionVolumeMm3 = intersection.volume();
        const threshold = Math.max(
          1e-9,
          intersection.tolerance() * intersection.surfaceArea()
        );
        if (sweptIntersectionVolumeMm3 > threshold) {
          this.collisions.push({
            moveId: move.moveId,
            movingSolidId,
            obstacleSolidId,
            sweptIntersectionVolumeMm3
          });
          this.collisionMeshes.push(serializeCollisionMesh(intersection));
        }
      } finally {
        intersection.delete();
      }
      this.checkedPairCount++;
      this.candidateIndex++;
      return;
    }
    if (this.translatedCount < movingSolidIds.length) {
      const solidId = movingSolidIds[this.translatedCount];
      const solid = this.solids.get(solidId);
      const translated = solid.translate(move.translation);
      if (translated.status() !== "NoError") {
        translated.delete();
        throw new Error("Could not translate collision solid");
      }
      this.solids.set(solidId, translated);
      solid.delete();
      const offset = this.offsets.get(solidId);
      this.offsets.set(
        solidId,
        offset.map(
          (coordinate, axis) => coordinate + move.translation[axis]
        )
      );
      this.translatedCount++;
      return;
    }
    this.moveIndex++;
    this.movingIndex = 0;
    this.translatedCount = 0;
  }
  refreshStats() {
    this.stats = {
      phase: this.solved ? "complete" : this.preparedCount < this.inputProblem.solids.length ? "prepare_solids" : "check_movements",
      move: this.inputProblem.moves[this.moveIndex]?.name ?? "none",
      preparedSolids: this.preparedCount,
      completedMoves: this.moveIndex,
      checkedPairs: this.checkedPairCount,
      sweptTriangles: this.sweptTriangleCount,
      constructedPrisms: this.constructedPrismCount,
      collisions: this.collisions.length
    };
  }
  computeProgress() {
    if (this.solved) return 1;
    const preparation = this.preparedCount / Math.max(1, this.inputProblem.solids.length);
    const moves = this.moveIndex / Math.max(1, this.inputProblem.moves.length);
    return 0.1 * preparation + 0.9 * moves;
  }
  getConstructorParams() {
    return [structuredClone(this.inputProblem)];
  }
  getOutput() {
    if (!this.solved) throw new Error("Collision checking has not completed");
    return { collisions: structuredClone(this.collisions) };
  }
  visualize3d(camera = {}) {
    return {
      ...visualizeCollisionProblem({
        inputProblem: this.inputProblem,
        offsets: this.offsets,
        collisionMeshes: this.collisionMeshes,
        collisions: this.collisions,
        moveIndex: this.moveIndex,
        solved: this.solved,
        failed: this.failed
      }),
      ...camera
    };
  }
  tryFinalAcceptance() {
    this.dispose();
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.sweep = void 0;
    for (const solid of this.solids.values()) solid.delete();
    this.solids.clear();
    if (!this.solved && !this.failed) {
      this.failed = true;
      this.error = "Collision check disposed before completion";
    }
  }
};

// node_modules/@tscircuit/cad-collision-checking/lib/prepare-collision-mesh.ts
function prepareCollisionMesh(mesh, manifold) {
  const vertexCount = mesh.vertProperties.length / mesh.numProp;
  if (!Number.isInteger(mesh.numProp) || mesh.numProp < 3 || !Number.isInteger(vertexCount) || vertexCount === 0 || mesh.triVerts.length === 0 || mesh.triVerts.length % 3 !== 0 || mesh.vertProperties.some((value) => !Number.isFinite(value)) || mesh.triVerts.some(
    (index) => !Number.isInteger(index) || index < 0 || index >= vertexCount
  ))
    throw new Error("Collision geometry requires finite indexed triangles");
  const validated = (candidate) => {
    const solid = createCollisionSolid(candidate, manifold);
    try {
      return serializeCollisionMesh(solid);
    } finally {
      solid.delete();
    }
  };
  try {
    return validated(mesh);
  } catch {
  }
  const polygons = [];
  for (let i = 0; i < mesh.triVerts.length; i += 3) {
    polygons.push(
      mesh.triVerts.slice(i, i + 3).map((index) => {
        const offset = index * mesh.numProp;
        return [
          mesh.vertProperties[offset],
          mesh.vertProperties[offset + 1],
          mesh.vertProperties[offset + 2]
        ];
      })
    );
  }
  const geometry = geometries.geom3.fromPoints(polygons);
  if (2 * measurements.measureEpsilon(geometry) > 1e-3)
    throw new Error("Collision mesh boundary adjustment would exceed 0.001 mm");
  const prepared = geom3ToIndexedMesh(geometry);
  return validated({
    numProp: 3,
    vertProperties: prepared.positions,
    triVerts: prepared.indices
  });
}

// lib/assembly-explosion/get-circuit-json-assembly-explosion.ts
import {
  cad_explosion_move,
  cad_explosion_stage
} from "circuit-json";
var plus = (a, b) => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z
});
var zero = () => ({ x: 0, y: 0, z: 0 });
function getCircuitJsonAssemblyExplosion(assembled, options = {}) {
  const stages = assembled.filter((record) => record.type === "cad_explosion_stage").map((record) => {
    const parsed = cad_explosion_stage.safeParse(record);
    if (!parsed.success) throw new Error("Invalid explosion stage record");
    return parsed.data;
  }).sort((a, b) => a.order - b.order);
  const moves = assembled.filter((record) => record.type === "cad_explosion_move").map((record) => {
    const parsed = cad_explosion_move.safeParse(record);
    if (!parsed.success) throw new Error("Invalid explosion movement record");
    return parsed.data;
  });
  const cad = assembled.filter(
    (record) => record.type === "cad_component"
  );
  const surfaces = assembled.filter(
    (record) => record.type === "cad_reference_surface"
  );
  const cadById = new Map(
    cad.map((record) => [record.cad_component_id, record])
  );
  const surfaceById = new Map(
    surfaces.map((record) => [record.cad_reference_surface_id, record])
  );
  const stageById = new Map(
    stages.map((stage) => [stage.cad_explosion_stage_id, stage])
  );
  if (cadById.size !== cad.length || surfaceById.size !== surfaces.length || stageById.size !== stages.length || new Set(stages.map((stage) => stage.name)).size !== stages.length || new Set(moves.map((move) => move.cad_explosion_move_id)).size !== moves.length)
    throw new Error(
      "Explosion document contains duplicate identities or stage names"
    );
  const expand = (targets) => {
    const cadIds = /* @__PURE__ */ new Set();
    const surfaceIds = /* @__PURE__ */ new Set();
    for (const target of targets) {
      if (target.type === "cad_component") cadIds.add(target.cad_component_id);
      else if (target.type === "cad_reference_surface")
        surfaceIds.add(target.cad_reference_surface_id);
      else {
        const stage = stageById.get(target.cad_explosion_stage_id);
        if (!stage)
          throw new Error("Explosion movement references a missing stage");
        for (const id of stage.cad_component_ids) cadIds.add(id);
        for (const id of stage.cad_reference_surface_ids ?? [])
          surfaceIds.add(id);
      }
    }
    return { cadIds, surfaceIds };
  };
  for (const [order, stage] of stages.entries()) {
    if (stage.order !== order)
      throw new Error(
        `Invalid playback order for explosion stage "${stage.name}"`
      );
    if (new Set(stage.cad_component_ids).size !== stage.cad_component_ids.length || new Set(stage.cad_reference_surface_ids).size !== (stage.cad_reference_surface_ids?.length ?? 0))
      throw new Error(`Duplicate membership in explosion stage "${stage.name}"`);
    for (const id of stage.cad_component_ids) {
      const component = cadById.get(id);
      if (!component)
        throw new Error(`Missing component in explosion stage "${stage.name}"`);
      if (component.pcb_component_id)
        throw new Error(
          `Explosion stage "${stage.name}" includes unsupported PCB geometry`
        );
      if (![
        component.position.x,
        component.position.y,
        component.position.z
      ].every(Number.isFinite))
        throw new Error(`Invalid geometry in explosion stage "${stage.name}"`);
    }
    for (const id of stage.cad_reference_surface_ids ?? []) {
      const surface = surfaceById.get(id);
      if (!surface || ![surface.center.x, surface.center.y, surface.center.z].every(
        Number.isFinite
      ))
        throw new Error(
          `Missing or invalid reference surface in explosion stage "${stage.name}"`
        );
    }
  }
  const movesByStage = /* @__PURE__ */ new Map();
  for (const move of moves) {
    const owner = stageById.get(move.cad_explosion_stage_id);
    if (!owner) throw new Error("Explosion movement has no executing stage");
    const members = expand(move.targets);
    if ([...members.cadIds].some((id) => !owner.cad_component_ids.includes(id)) || [...members.surfaceIds].some(
      (id) => !owner.cad_reference_surface_ids?.includes(id)
    ))
      throw new Error(
        `Movement targets are outside explosion stage "${owner.name}"`
      );
    movesByStage.set(move.cad_explosion_stage_id, [
      ...movesByStage.get(move.cad_explosion_stage_id) ?? [],
      move
    ]);
  }
  for (const [stageId, stageMoves] of movesByStage) {
    stageMoves.sort((a, b) => a.order - b.order);
    if (stageMoves.some((move, order) => move.order !== order))
      throw new Error(
        `Invalid movement order in explosion stage "${stageById.get(stageId).name}"`
      );
  }
  const progress = options.stageProgress ?? 1;
  if (!Number.isFinite(progress) || progress < 0 || progress > 1)
    throw new Error("Explosion progress must be between zero and one");
  const stop = options.throughStageRef === void 0 ? stages.length - 1 : stages.findIndex((stage) => stage.name === options.throughStageRef);
  if (options.throughStageRef !== void 0 && stop < 0)
    throw new Error("Unknown explosion playback stage");
  const cadOffsets = /* @__PURE__ */ new Map();
  const surfaceOffsets = /* @__PURE__ */ new Map();
  const lines = [];
  for (const [stageIndex, stage] of stages.entries()) {
    if (stageIndex > stop) break;
    const stageMoves = movesByStage.get(stage.cad_explosion_stage_id) ?? [];
    for (const [moveIndex, move] of stageMoves.entries()) {
      const fraction = stageIndex === stop ? Math.max(0, Math.min(1, progress * stageMoves.length - moveIndex)) : 1;
      if (!fraction) continue;
      const offset = {
        x: move.translation.x * fraction,
        y: move.translation.y * fraction,
        z: move.translation.z * fraction
      };
      const { cadIds, surfaceIds } = expand(move.targets);
      for (const id of cadIds) {
        const prior = cadOffsets.get(id) ?? zero();
        const from = plus(cadById.get(id).position, prior);
        if (Math.hypot(offset.x, offset.y, offset.z))
          lines.push({
            stageRef: stage.name,
            targetRef: id,
            points: [from, plus(from, offset)]
          });
        cadOffsets.set(id, plus(prior, offset));
      }
      for (const id of surfaceIds)
        surfaceOffsets.set(id, plus(surfaceOffsets.get(id) ?? zero(), offset));
    }
  }
  return {
    circuitJson: structuredClone(assembled).filter(
      (record) => record.type !== "cad_explosion_stage" && record.type !== "cad_explosion_move"
    ).map((record) => {
      if (record.type === "cad_component")
        return {
          ...record,
          position: plus(
            record.position,
            cadOffsets.get(record.cad_component_id) ?? zero()
          )
        };
      if (record.type === "cad_reference_surface")
        return {
          ...record,
          center: plus(
            record.center,
            surfaceOffsets.get(record.cad_reference_surface_id) ?? zero()
          )
        };
      return record;
    }),
    stages: stages.map((stage) => stage.name),
    lines,
    // Pure pose evaluation does not perform asynchronous solid checks.
    collisionCheckStatus: "not_checked"
  };
}

// lib/assembly-explosion/collision/load-cad-collision-solid.ts
import {
  loadCadComponentMesh
} from "circuit-json-to-gltf";

// lib/assembly-explosion/collision/create-cad-collision-solid.ts
import { mat4 } from "gl-matrix";

// node_modules/@tscircuit/jscad-to-manifold/dist/index.js
import { assertTransformMatrix, resolveReferencePlanes } from "jscad-planner";
var steiners = /* @__PURE__ */ new Set();
var filteredOut = false;
function earcut(data, holeIndices, dim = 2) {
  const hasHoles = holeIndices && holeIndices.length;
  const outerLen = hasHoles ? holeIndices[0] * dim : data.length;
  if (steiners.size) steiners.clear();
  let outerNode = linkedList(data, 0, outerLen, dim, true);
  const triangles = [];
  if (!outerNode || outerNode.next === outerNode.prev) return triangles;
  let minX = 0, minY = 0, invSize = 0;
  if (hasHoles) outerNode = eliminateHoles(data, holeIndices, outerNode, dim);
  if (data.length > 80 * dim) {
    minX = data[0];
    minY = data[1];
    let maxX = minX;
    let maxY = minY;
    for (let i = dim; i < outerLen; i += dim) {
      const x = data[i];
      const y = data[i + 1];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    invSize = Math.max(maxX - minX, maxY - minY);
    invSize = invSize !== 0 ? 32767 / invSize : 0;
  }
  earcutLinked(outerNode, triangles, minX, minY, invSize);
  return triangles;
}
function linkedList(data, start, end, dim, clockwise) {
  let last = null;
  if (clockwise === signedArea(data, start, end, dim) > 0) {
    for (let i = start; i < end; i += dim) last = insertNode(i / dim | 0, data[i], data[i + 1], last);
  } else {
    for (let i = end - dim; i >= start; i -= dim) last = insertNode(i / dim | 0, data[i], data[i + 1], last);
  }
  if (last && equals(last, last.next)) {
    removeNode(last);
    last = last.next;
  }
  return last;
}
function filterPoints(start, end = start) {
  const full = end === start;
  let p = start, again;
  do {
    again = false;
    if (p !== p.next && (steiners.size === 0 || !steiners.has(p)) && (equals(p, p.next) || area(p.prev, p, p.next) === 0)) {
      if (full || p === end) end = p.prev;
      filteredOut = true;
      removeNode(p);
      p = p.prev;
      again = true;
    } else if (full || p !== end) {
      p = p.next;
      again = !full;
    }
  } while (again || p !== end);
  return end;
}
function earcutLinked(ear, triangles, minX, minY, invSize) {
  if (invSize) indexCurve(ear, minX, minY, invSize);
  let stop = ear, cured = false;
  while (ear.prev !== ear.next) {
    const prev = ear.prev;
    const next = ear.next;
    if (area(prev, ear, next) < 0 && (invSize ? isEarHashed(ear, minX, minY, invSize) : isEar(ear))) {
      triangles.push(prev.i, ear.i, next.i);
      removeNode(ear);
      ear = next;
      stop = next;
      continue;
    }
    ear = next;
    if (ear === stop) {
      filteredOut = false;
      ear = filterPoints(ear);
      if (filteredOut) {
        stop = ear;
        continue;
      }
      if (!cured) {
        ear = cureLocalIntersections(ear, triangles);
        stop = ear;
        cured = true;
        continue;
      }
      splitEarcut(ear, triangles, minX, minY, invSize);
      break;
    }
  }
}
function isEar(ear) {
  const a = ear.prev, b = ear, c = ear.next, ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y, x0 = Math.min(ax, bx, cx), y0 = Math.min(ay, by, cy), x1 = Math.max(ax, bx, cx), y1 = Math.max(ay, by, cy);
  let p = c.next;
  while (p !== a) {
    if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && !(ax === p.x && ay === p.y) && pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) && area(p.prev, p, p.next) >= 0) return false;
    p = p.next;
  }
  return true;
}
function isEarHashed(ear, minX, minY, invSize) {
  const a = ear.prev, b = ear, c = ear.next, ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y, x0 = Math.min(ax, bx, cx), y0 = Math.min(ay, by, cy), x1 = Math.max(ax, bx, cx), y1 = Math.max(ay, by, cy), minZ = zOrder(x0, y0, minX, minY, invSize), maxZ = zOrder(x1, y1, minX, minY, invSize);
  let p = ear.prevZ;
  while (p && p.z >= minZ) {
    if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== c && !(ax === p.x && ay === p.y) && pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) && area(p.prev, p, p.next) >= 0) return false;
    p = p.prevZ;
  }
  let n = ear.nextZ;
  while (n && n.z <= maxZ) {
    if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== c && !(ax === n.x && ay === n.y) && pointInTriangle(ax, ay, bx, by, cx, cy, n.x, n.y) && area(n.prev, n, n.next) >= 0) return false;
    n = n.nextZ;
  }
  return true;
}
function cureLocalIntersections(start, triangles) {
  let p = start;
  let cured = false;
  do {
    const a = p.prev, b = p.next.next;
    if (intersects(a, p, p.next, b, false) && locallyInside(a, b) && locallyInside(b, a)) {
      triangles.push(a.i, p.i, b.i);
      removeNode(p);
      removeNode(p.next);
      p = start = b;
      cured = true;
    }
    p = p.next;
  } while (p !== start);
  return cured ? filterPoints(p) : p;
}
function splitEarcut(start, triangles, minX, minY, invSize) {
  let a = start;
  do {
    let b = a.next.next;
    while (b !== a.prev) {
      if (a.i !== b.i && isValidDiagonal(a, b)) {
        let c = splitPolygon(a, b);
        a = filterPoints(a, a.next);
        c = filterPoints(c, c.next);
        earcutLinked(a, triangles, minX, minY, invSize);
        earcutLinked(c, triangles, minX, minY, invSize);
        return;
      }
      b = b.next;
    }
    a = a.next;
  } while (a !== start);
}
var indexActive = false;
function eliminateHoles(data, holeIndices, outerNode, dim) {
  const queue = [];
  for (let i = 0, len = holeIndices.length; i < len; i++) {
    const start = holeIndices[i] * dim;
    const end = i < len - 1 ? holeIndices[i + 1] * dim : data.length;
    const list = (
      /** @type {Node} */
      linkedList(data, start, end, dim, false)
    );
    if (list === list.next) steiners.add(list);
    queue.push(getLeftmost(list));
  }
  queue.sort(compareXYSlope);
  buildBlockIndex(data.length / dim, holeIndices.length);
  indexSegment(outerNode, outerNode);
  indexActive = true;
  for (let i = 0; i < queue.length; i++) {
    outerNode = eliminateHole(queue[i], outerNode);
  }
  indexActive = false;
  return filterPoints(outerNode);
}
function compareXYSlope(a, b) {
  return a.x - b.x || a.y - b.y || (a.next.y - a.y) / (a.next.x - a.x) - (b.next.y - b.y) / (b.next.x - b.x);
}
function eliminateHole(hole, outerNode) {
  const bridge = findHoleBridge(hole, outerNode);
  if (!bridge) {
    return outerNode;
  }
  const bridgeReverse = splitPolygon(bridge, hole);
  const bridge2 = bridgeReverse.next;
  indexSegment(bridge, bridge2.next);
  filterPoints(bridgeReverse, bridgeReverse.next);
  return filterPoints(bridge, bridge.next);
}
var K = 16;
var blockBBox = new Float64Array(0);
var numBlocks = 0;
var blockHead = [];
var blockStop = [];
function buildBlockIndex(maxNodes, numHoles) {
  const maxBlocks = Math.ceil((maxNodes + 2 * numHoles) / K) + numHoles + 2;
  if (blockBBox.length < maxBlocks * 4) blockBBox = new Float64Array(maxBlocks * 4);
  numBlocks = 0;
}
function indexSegment(head, stop) {
  let p = head;
  do {
    const b = numBlocks++;
    blockHead[b] = p;
    let minX = p.x, minY = p.y, maxX = p.x, maxY = p.y;
    let k = 0;
    do {
      const c = p.next;
      p.z = b;
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
      p = c;
    } while (++k < K && p !== stop);
    blockStop[b] = p;
    const g = b * 4;
    blockBBox[g] = minX;
    blockBBox[g + 1] = minY;
    blockBBox[g + 2] = maxX;
    blockBBox[g + 3] = maxY;
  } while (p !== stop);
}
function growBlock(head, tail) {
  const g = head.z * 4;
  if (tail.x < blockBBox[g]) blockBBox[g] = tail.x;
  if (tail.y < blockBBox[g + 1]) blockBBox[g + 1] = tail.y;
  if (tail.x > blockBBox[g + 2]) blockBBox[g + 2] = tail.x;
  if (tail.y > blockBBox[g + 3]) blockBBox[g + 3] = tail.y;
}
function liveBlockStop(b) {
  let stop = blockStop[b];
  while (stop.prev.next !== stop) stop = stop.next;
  blockStop[b] = stop;
  return stop;
}
function liveBlockHead(b) {
  let head = blockHead[b];
  while (head.prev.next !== head) head = head.next;
  blockHead[b] = head;
  return head;
}
function findHoleBridge(hole, outerNode) {
  let p = outerNode;
  const hx = hole.x;
  const hy = hole.y;
  let qx = -Infinity;
  let m;
  if (equals(hole, p)) return p;
  for (let b = 0, g = 0; b < numBlocks; b++, g += 4) {
    if (hy < blockBBox[g + 1] || hy > blockBBox[g + 3] || blockBBox[g] > hx || blockBBox[g + 2] <= qx) continue;
    const stop = liveBlockStop(b);
    p = liveBlockHead(b);
    do {
      if (p.prev.next === p) {
        if (equals(hole, p.next)) return p.next;
        else if (hy <= p.y && hy >= p.next.y && p.next.y !== p.y) {
          const x = p.x + (hy - p.y) * (p.next.x - p.x) / (p.next.y - p.y);
          if (x <= hx && x > qx) {
            qx = x;
            m = p.x < p.next.x ? p : p.next;
            if (x === hx) return m;
          }
        }
      }
      p = p.next;
    } while (p !== stop);
  }
  if (!m) return null;
  const mx = m.x;
  const my = m.y;
  const tminY = Math.min(hy, my);
  const tmaxY = Math.max(hy, my);
  let tanMin = Infinity;
  for (let b = 0, g = 0; b < numBlocks; b++, g += 4) {
    if (blockBBox[g + 2] < mx || blockBBox[g] > hx || blockBBox[g + 3] < tminY || blockBBox[g + 1] > tmaxY) continue;
    const stop = liveBlockStop(b);
    p = liveBlockHead(b);
    do {
      if (p.prev.next === p && hx >= p.x && p.x >= mx && hx !== p.x && // skip dead nodes
      pointInTriangle(hy < my ? hx : qx, hy, mx, my, hy < my ? qx : hx, hy, p.x, p.y)) {
        const tan = Math.abs(hy - p.y) / (hx - p.x);
        if ((locallyInside(p, hole) || p.y === hy && p.next.y === hy && p.next.x > hx) && (tan < tanMin || tan === tanMin && (p.x > m.x || p.x === m.x && sectorContainsSector(m, p)))) {
          m = p;
          tanMin = tan;
        }
      }
      p = p.next;
    } while (p !== stop);
  }
  return m;
}
function sectorContainsSector(m, p) {
  return area(m.prev, m, p.prev) < 0 && area(p.next, m, m.next) < 0;
}
var sortArr = [];
var sortBuf = [];
var zArr = new Uint32Array(0);
var zBuf = new Uint32Array(0);
var counts = new Uint32Array(256);
function indexCurve(start, minX, minY, invSize) {
  let p = start;
  let n = 0;
  do {
    p.z = zOrder(p.x, p.y, minX, minY, invSize);
    sortArr[n++] = p;
    p = p.next;
  } while (p !== start);
  sortNodes(n);
  let prev = null;
  for (let i = 0; i < n; i++) {
    const node = sortArr[i];
    node.prevZ = prev;
    if (prev) prev.nextZ = node;
    prev = node;
  }
  prev.nextZ = null;
  sortArr.fill(
    /** @type {Node} */
    /** @type {unknown} */
    null,
    0,
    n
  );
  sortBuf.fill(
    /** @type {Node} */
    /** @type {unknown} */
    null,
    0,
    n
  );
}
function sortNodes(n) {
  if (n <= 32) {
    for (let i = 1; i < n; i++) {
      const node = sortArr[i], z = node.z;
      let j = i - 1;
      while (j >= 0 && sortArr[j].z > z) {
        sortArr[j + 1] = sortArr[j];
        j--;
      }
      sortArr[j + 1] = node;
    }
    return;
  }
  if (zArr.length < n) {
    zArr = new Uint32Array(n);
    zBuf = new Uint32Array(n);
    sortBuf = new Array(n);
  }
  for (let i = 0; i < n; i++) zArr[i] = sortArr[i].z;
  radixPass(n, sortArr, zArr, sortBuf, zBuf, 0);
  radixPass(n, sortBuf, zBuf, sortArr, zArr, 8);
  radixPass(n, sortArr, zArr, sortBuf, zBuf, 16);
  radixPass(n, sortBuf, zBuf, sortArr, zArr, 24);
}
function radixPass(n, src, srcZ, dst, dstZ, shift) {
  counts.fill(0);
  for (let i = 0; i < n; i++) counts[srcZ[i] >>> shift & 255]++;
  let sum = 0;
  for (let b = 0; b < 256; b++) {
    const c = counts[b];
    counts[b] = sum;
    sum += c;
  }
  for (let i = 0; i < n; i++) {
    const z = srcZ[i];
    const pos = counts[z >>> shift & 255]++;
    dst[pos] = src[i];
    dstZ[pos] = z;
  }
}
function zOrder(x, y, minX, minY, invSize) {
  x = (x - minX) * invSize | 0;
  y = (y - minY) * invSize | 0;
  x = (x | x << 8) & 16711935;
  x = (x | x << 4) & 252645135;
  x = (x | x << 2) & 858993459;
  x = (x | x << 1) & 1431655765;
  y = (y | y << 8) & 16711935;
  y = (y | y << 4) & 252645135;
  y = (y | y << 2) & 858993459;
  y = (y | y << 1) & 1431655765;
  return x | y << 1;
}
function getLeftmost(start) {
  let p = start, leftmost = start;
  do {
    if (p.x < leftmost.x || p.x === leftmost.x && p.y < leftmost.y) leftmost = p;
    p = p.next;
  } while (p !== start);
  return leftmost;
}
function pointInTriangle(ax, ay, bx, by, cx, cy, px, py) {
  return (cx - px) * (ay - py) >= (ax - px) * (cy - py) && (ax - px) * (by - py) >= (bx - px) * (ay - py) && (bx - px) * (cy - py) >= (cx - px) * (by - py);
}
function isValidDiagonal(a, b) {
  const zeroLength = equals(a, b) && area(a.prev, a, a.next) > 0 && area(b.prev, b, b.next) > 0;
  return a.next.i !== b.i && (zeroLength || locallyInside(a, b) && locallyInside(b, a) && // // locally visible
  (area(a.prev, a, b.prev) !== 0 || area(a, b.prev, b) !== 0)) && // no opposite-facing sectors
  !intersectsPolygon(a, b) && (zeroLength || middleInside(a, b));
}
function area(p, q, r) {
  return (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
}
function equals(p1, p2) {
  return p1.x === p2.x && p1.y === p2.y;
}
function intersects(p1, q1, p2, q2, includeBoundary = true) {
  const o1 = area(p1, q1, p2);
  const o2 = area(p1, q1, q2);
  const o3 = area(p2, q2, p1);
  const o4 = area(p2, q2, q1);
  if ((o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0)) return true;
  if (!includeBoundary) return false;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}
function onSegment(p, q, r) {
  return q.x <= Math.max(p.x, r.x) && q.x >= Math.min(p.x, r.x) && q.y <= Math.max(p.y, r.y) && q.y >= Math.min(p.y, r.y);
}
function intersectsPolygon(a, b) {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  let p = a;
  do {
    const n = p.next;
    if (p.x > maxX && n.x > maxX || p.x < minX && n.x < minX || p.y > maxY && n.y > maxY || p.y < minY && n.y < minY) {
      p = n;
      continue;
    }
    if (p.i !== a.i && n.i !== a.i && p.i !== b.i && n.i !== b.i && intersects(p, n, a, b)) return true;
    p = n;
  } while (p !== a);
  return false;
}
function locallyInside(a, b) {
  return area(a.prev, a, a.next) < 0 ? area(a, b, a.next) >= 0 && area(a, a.prev, b) >= 0 : area(a, b, a.prev) < 0 || area(a, a.next, b) < 0;
}
function middleInside(a, b) {
  let p = a;
  let inside = false;
  const px = (a.x + b.x) / 2;
  const py = (a.y + b.y) / 2;
  do {
    const n = p.next;
    if (p.y > py !== n.y > py && px < (n.x - p.x) * (py - p.y) / (n.y - p.y) + p.x)
      inside = !inside;
    p = n;
  } while (p !== a);
  return inside;
}
function splitPolygon(a, b) {
  const a2 = createNode(a.i, a.x, a.y), b2 = createNode(b.i, b.x, b.y), an = a.next, bp = b.prev;
  a.next = b;
  b.prev = a;
  a2.next = an;
  an.prev = a2;
  b2.next = a2;
  a2.prev = b2;
  bp.next = b2;
  b2.prev = bp;
  return b2;
}
function insertNode(i, x, y, last) {
  const p = createNode(i, x, y);
  if (!last) {
    p.prev = p;
    p.next = p;
  } else {
    p.next = last.next;
    p.prev = last;
    last.next.prev = p;
    last.next = p;
  }
  return p;
}
function removeNode(p) {
  p.next.prev = p.prev;
  p.prev.next = p.next;
  if (p.prevZ) p.prevZ.nextZ = p.nextZ;
  if (p.nextZ) p.nextZ.prevZ = p.prevZ;
  if (indexActive) growBlock(p.prev, p.next);
}
function createNode(i, x, y) {
  return (
    /** @type {Node} */
    /** @type {unknown} */
    {
      i,
      // vertex index in coordinates array
      x,
      y,
      // vertex coordinates
      prev: null,
      // previous and next vertex nodes in a polygon ring
      next: null,
      z: 0,
      // z-order curve value; doubles as owning block in the hole-bridge index during eliminateHoles
      prevZ: null,
      // previous and next nodes in z-order
      nextZ: null
    }
  );
}
function signedArea(data, start, end, dim) {
  let sum = 0;
  for (let i = start, j = end - dim; i < end; i += dim) {
    sum += (data[j] - data[i]) * (data[i + 1] + data[j + 1]);
    j = i;
  }
  return sum;
}
var degrees = (radians) => radians * 180 / Math.PI;
var finite = (value, name) => {
  if (!Number.isFinite(value)) throw new Error(`${name} must be finite`);
  return value;
};
var positive = (value, name) => {
  if (finite(value, name) <= 0) throw new Error(`${name} must be positive`);
  return value;
};
var vector = (value, length, name) => {
  if (!Array.isArray(value) || value.length !== length) throw new Error(`${name} must have ${length} components`);
  value.forEach((v) => finite(v, name));
};
var segments = (value) => {
  const result = value ?? 32;
  if (!Number.isInteger(result) || result < 4) throw new Error("segments/resolution must be an integer >= 4");
  return result;
};
function jscadToManifold(tree, options) {
  const module = options?.manifold;
  if (!module?.Manifold || !module.CrossSection || !module.Mesh) {
    throw new Error("Provide an initialized manifold-3d module in options.manifold");
  }
  const { geometry } = resolveReferencePlanes(tree);
  if (!geometry || Array.isArray(geometry) && geometry.length === 0) throw new Error("JSCAD plan contains no solid geometry");
  const { Manifold, CrossSection, Mesh } = module;
  const allocated = /* @__PURE__ */ new Set();
  const solid = (value) => {
    allocated.add(value);
    return { kind: "solid", value };
  };
  const section = (value) => {
    allocated.add(value);
    return { kind: "section", value };
  };
  const requireSolid = (value) => {
    if (value.kind !== "solid") throw new Error("Expected a 3D solid; extrude 2D geometry first");
    return value.value;
  };
  const requireSection = (value) => {
    if (value.kind !== "section") throw new Error("Extrusion requires a 2D cross section");
    return value.value;
  };
  const combine = (type, values) => {
    if (!values.length) throw new Error(`${type} requires at least one shape`);
    if (values.some((v) => v.kind !== values[0].kind)) throw new Error(`${type} cannot mix 2D and 3D geometry`);
    if (values.length === 1) return values[0];
    const method = type === "subtract" ? "difference" : type === "intersect" ? "intersection" : type;
    return values[0].kind === "solid" ? solid(Manifold[method](values.map(requireSolid))) : section(CrossSection[method](values.map(requireSection)));
  };
  const centered = (shape, center) => {
    if (!center) return shape;
    vector(center, 3, "center");
    return solid(requireSolid(shape).translate(center));
  };
  const meshSolid = (polygons) => {
    const vertices = [], triangles = [];
    const vertexIndices = /* @__PURE__ */ new Map();
    for (const { vertices: face } of polygons) {
      if (face.length < 3) throw new Error("createGeom3 polygons require at least three vertices");
      face.forEach((v2) => vector(v2, 3, "polygon vertex"));
      const normal = [0, 0, 0];
      face.forEach((a, i) => {
        const b = face[(i + 1) % face.length];
        normal[0] += (a[1] - b[1]) * (a[2] + b[2]);
        normal[1] += (a[2] - b[2]) * (a[0] + b[0]);
        normal[2] += (a[0] - b[0]) * (a[1] + b[1]);
      });
      const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
      if (!normal[axis]) throw new Error("createGeom3 contains a degenerate polygon");
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const projected = face.flatMap((point) => [point[u], point[v]]);
      const indices = face.map((point) => {
        const key = point.join(",");
        let index = vertexIndices.get(key);
        if (index === void 0) {
          index = vertices.length / 3;
          vertexIndices.set(key, index);
          vertices.push(...point);
        }
        return index;
      });
      const local = earcut(projected);
      for (let i = 0; i < local.length; i += 3) {
        const a = local[i], b = local[i + 1], c = local[i + 2];
        const cross = (projected[2 * b] - projected[2 * a]) * (projected[2 * c + 1] - projected[2 * a + 1]) - (projected[2 * b + 1] - projected[2 * a + 1]) * (projected[2 * c] - projected[2 * a]);
        triangles.push(indices[a], indices[cross * normal[axis] > 0 ? b : c], indices[cross * normal[axis] > 0 ? c : b]);
      }
    }
    const mesh = new Mesh({ numProp: 3, vertProperties: new Float32Array(vertices), triVerts: new Uint32Array(triangles) });
    mesh.merge();
    return solid(Manifold.ofMesh(mesh));
  };
  const evaluate = (op) => {
    if (!op || typeof op !== "object") throw new Error("Expected a jscad-planner operation");
    switch (op.type) {
      case "cube":
      case "cuboid": {
        const size = op.size ?? 2;
        const dimensions = typeof size === "number" ? [size, size, size] : [...size];
        vector(dimensions, 3, "size");
        dimensions.forEach((v) => positive(v, "size"));
        return centered(solid(Manifold.cube(dimensions, true)), "center" in op ? op.center : void 0);
      }
      case "sphere":
        return centered(solid(Manifold.sphere(positive(op.radius ?? 1, "radius"), segments(op.resolution))), op.center);
      case "cylinder":
        return centered(solid(Manifold.cylinder(positive(op.height ?? 2, "height"), positive(op.radius ?? 1, "radius"), op.radius ?? 1, segments(op.resolution), true)), op.center);
      case "roundedCuboid": {
        vector(op.size, 3, "size");
        const radius = positive(op.roundRadius, "roundRadius");
        if (op.size.some((v) => positive(v, "size") <= radius * 2)) throw new Error("roundRadius must be less than half every size component");
        const ball = requireSolid(solid(Manifold.sphere(radius, segments(op.segments))));
        const corners = [];
        for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
          corners.push(solid(ball.translate([x * (op.size[0] / 2 - radius), y * (op.size[1] / 2 - radius), z * (op.size[2] / 2 - radius)])));
        }
        return combine("hull", corners);
      }
      case "rectangle": {
        vector(op.size, 2, "size");
        op.size.forEach((v) => positive(v, "size"));
        const result = section(CrossSection.square(op.size, true));
        if (!op.center) return result;
        vector(op.center, 2, "center");
        return section(requireSection(result).translate(op.center));
      }
      case "polygon": {
        const points = op.points;
        const nested = Array.isArray(points[0]?.[0]);
        const flat = nested ? points.flat() : points;
        let contours;
        if (op.paths) {
          const paths = typeof op.paths[0] === "number" ? [op.paths] : op.paths;
          contours = paths.map((path) => path.map((i) => {
            if (!Number.isInteger(i) || !flat[i]) throw new Error("polygon path index is out of range");
            return flat[i];
          }));
        } else contours = nested ? points : [flat];
        contours.forEach((contour) => {
          if (contour.length < 3) throw new Error("polygon requires at least three points per contour");
          contour.forEach((v) => vector(v, 2, "polygon point"));
        });
        return section(new CrossSection(contours, "EvenOdd"));
      }
      case "fromPointsGeom2":
        return evaluate({ type: "polygon", points: op.points });
      case "createGeom2":
        throw new Error("createGeom2 uses JSCAD directed sides; use fromPointsGeom2 or polygon");
      case "createGeom3":
        return meshSolid(op.polygons);
      case "union":
      case "subtract":
      case "intersect":
      case "hull":
        return combine(op.type, op.shapes.map(evaluate));
      case "hullChain": {
        const shapes = op.shapes.map(evaluate);
        if (shapes.length < 2) throw new Error("hullChain requires at least two shapes");
        return combine("union", shapes.slice(1).map((shape, i) => combine("hull", [shapes[i], shape])));
      }
      case "colorize":
      case "applyMaterial":
        return evaluate(op.shape);
      case "translate":
      case "scale": {
        const shape = evaluate(op.shape);
        const values = op.type === "translate" ? op.vector : op.factors;
        if (values.length !== 2 && values.length !== 3) throw new Error(`${op.type} requires 2 or 3 components`);
        values.forEach((v) => finite(v, op.type));
        if (op.type === "scale" && values.some((v) => v === 0)) throw new Error("scale factors must be nonzero");
        if (shape.kind === "section") {
          if (op.type === "translate" && values[2]) throw new Error("2D translation must remain in the XY plane; translate after extrusion");
          return section(shape.value[op.type]([values[0], values[1]]));
        }
        return solid(shape.value[op.type]([values[0], values[1], values[2] ?? (op.type === "scale" ? 1 : 0)]));
      }
      case "rotate":
      case "rotateX":
      case "rotateY":
      case "rotateZ": {
        const shape = evaluate(op.shape);
        const angles = [0, 0, 0];
        if (op.type === "rotate") {
          vector(op.angles, 3, "angles");
          angles.splice(0, 3, ...op.angles);
        } else angles[op.type === "rotateX" ? 0 : op.type === "rotateY" ? 1 : 2] = finite(op.angle, "angle");
        if (shape.kind === "section") {
          if (angles[0] || angles[1]) throw new Error("2D rotation must remain in the XY plane; rotate after extrusion");
          return section(shape.value.rotate(degrees(angles[2])));
        }
        let result = shape;
        for (let axis = 0; axis < 3; axis++) if (angles[axis]) {
          const rotation = [0, 0, 0];
          rotation[axis] = degrees(angles[axis]);
          result = solid(requireSolid(result).rotate(rotation));
        }
        return result;
      }
      case "transform": {
        assertTransformMatrix(op.matrix);
        const m = op.matrix;
        if (m[3] !== 0 || m[7] !== 0 || m[11] !== 0 || m[15] !== 1) throw new Error("Manifold requires an affine transform matrix");
        const shape = evaluate(op.shape);
        if (shape.kind === "solid") return solid(shape.value.transform(m));
        if (m[2] || m[6] || m[14]) throw new Error("2D transform must remain in the XY plane");
        const matrix = [m[0], m[1], 0, m[4], m[5], 0, m[12], m[13], 1];
        return section(shape.value.transform(matrix));
      }
      case "extrudeLinear": {
        const height = finite(op.options.height, "height");
        if (!height) throw new Error("Extrusion height must be nonzero");
        const twist = finite(op.options.twistAngle ?? 0, "twistAngle");
        const steps = op.options.twistSteps ?? 1;
        if (!Number.isInteger(steps) || steps < 1) throw new Error("twistSteps must be a positive integer");
        const result = solid(requireSection(evaluate(op.shape)).extrude(Math.abs(height), twist ? steps - 1 : 0, degrees(twist)));
        return height < 0 ? solid(requireSolid(result).scale([1, 1, -1])) : result;
      }
      case "extrudeRotate": {
        const angle = finite(op.options.angle ?? 2 * Math.PI, "angle");
        if (angle <= 0 || angle > 2 * Math.PI) throw new Error("Revolve angle must be in (0, 2\u03C0]");
        const start = finite(op.options.startAngle ?? 0, "startAngle");
        const profile = requireSection(evaluate(op.shape));
        if (profile.bounds().min[0] < 0) throw new Error("Revolve profile must lie in x >= 0");
        const result = solid(profile.revolve(Math.max(4, Math.ceil(segments(op.options.segments ?? 12) * angle / (2 * Math.PI))), degrees(angle)));
        return start ? solid(requireSolid(result).rotate([0, 0, degrees(start)])) : result;
      }
      default:
        throw new Error(`Unsupported geometry operation: ${op.type}`);
    }
  };
  let output;
  try {
    const roots = Array.isArray(geometry) ? geometry : [geometry];
    output = requireSolid(combine("union", roots.map(evaluate)));
    const status = output.status();
    if (status !== "NoError") throw new Error(`Manifold conversion failed: ${status}`);
    return output;
  } catch (error) {
    output = void 0;
    throw error;
  } finally {
    for (const value of allocated) if (value !== output) value.delete();
  }
}

// lib/assembly-explosion/collision/create-cad-collision-solid.ts
function createCadCollisionSolid(cad, circuitJson, manifold) {
  const local = jscadToManifold(cad.model_jscad, { manifold });
  try {
    const positions = local.getMesh().vertProperties;
    const gltfToCircuit = mat4.fromValues(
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
    const world = mat4.multiply(
      mat4.create(),
      gltfToCircuit,
      getCadModelMatrix(cad, positions, circuitJson)
    );
    const placed = local.transform(Array.from(world));
    if (placed.status() !== "NoError" || placed.isEmpty()) {
      placed.delete();
      throw new Error("CAD model does not define a valid closed solid");
    }
    return placed;
  } finally {
    local.delete();
  }
}

// lib/assembly-explosion/collision/load-cad-collision-solid.ts
async function loadCadCollisionSolid(cad, circuitJson, manifold, options = {}) {
  if (cad.model_jscad && !cad.model_stl_url && !cad.model_obj_url && !cad.model_glb_url && !cad.model_gltf_url && !cad.model_step_url)
    return createCadCollisionSolid(cad, circuitJson, manifold);
  const mesh = await loadCadComponentMesh(cad, {
    ...options,
    pcbComponent: circuitJson.find(
      (record) => record.type === "pcb_component" && record.pcb_component_id === cad.pcb_component_id
    )
  });
  return createCollisionSolid(
    prepareCollisionMesh(
      {
        numProp: 3,
        vertProperties: mesh.positions,
        triVerts: mesh.indices
      },
      manifold
    ),
    manifold
  );
}

// lib/assembly-explosion/collision/create-board-collision-solid.ts
import {
  applyToPoint,
  compose,
  rotateDEG,
  translate
} from "transformation-matrix";
var ellipse = (width, height) => Array.from({ length: 64 }, (_, i) => [
  width / 2 * Math.cos(i * Math.PI / 32),
  height / 2 * Math.sin(i * Math.PI / 32)
]);
var rectangle = (width, height) => [
  [-width / 2, -height / 2],
  [width / 2, -height / 2],
  [width / 2, height / 2],
  [-width / 2, height / 2]
];
var roundedRectangle = (width, height, radius) => {
  const r = Math.min(radius, width / 2, height / 2);
  if (!r) return rectangle(width, height);
  return Array.from({ length: 4 }, (_, corner) => {
    const angle = corner * Math.PI / 2;
    const cx = (corner === 0 || corner === 3 ? 1 : -1) * (width / 2 - r);
    const cy = (corner < 2 ? 1 : -1) * (height / 2 - r);
    return Array.from(
      { length: 17 },
      (_2, step) => [
        cx + r * Math.cos(angle + step * Math.PI / 32),
        cy + r * Math.sin(angle + step * Math.PI / 32)
      ]
    );
  }).flat();
};
var place = (loop, x, y, rotation = 0) => {
  const transform = compose(translate(x, y), rotateDEG(rotation));
  return loop.map((point) => applyToPoint(transform, point));
};
function drillLoop(hole) {
  const shape = "hole_shape" in hole ? hole.hole_shape : hole.shape;
  const diameter = "hole_diameter" in hole ? hole.hole_diameter : void 0;
  const width = "hole_width" in hole ? hole.hole_width : diameter;
  const height = "hole_height" in hole ? hole.hole_height : diameter;
  if (!width || !height) return void 0;
  let loop;
  if (shape === "circle" || shape === "oval") loop = ellipse(width, height);
  else if (shape === "rect" || shape === "square")
    loop = rectangle(width, height);
  else if (shape === "pill" || shape === "rotated_pill")
    loop = roundedRectangle(width, height, Math.min(width, height) / 2);
  else return void 0;
  return place(
    loop,
    hole.x + ("hole_offset_x" in hole ? hole.hole_offset_x ?? 0 : 0),
    hole.y + ("hole_offset_y" in hole ? hole.hole_offset_y ?? 0 : 0),
    "ccw_rotation" in hole ? hole.ccw_rotation ?? 0 : 0
  );
}
function createBoardCollisionSolid(board, circuitJson, manifold) {
  if (circuitJson.some((r) => r.type === "pcb_bend")) return void 0;
  const boards = circuitJson.filter((r) => r.type === "pcb_board");
  const drills = [];
  for (const record of circuitJson) {
    if (record.type !== "pcb_hole" && record.type !== "pcb_plated_hole" && record.type !== "pcb_cutout" && record.type !== "pcb_via")
      continue;
    if ("pcb_board_id" in record && record.pcb_board_id) {
      if (record.pcb_board_id !== board.pcb_board_id) continue;
    } else if (boards.length > 1) {
      if (!record.subcircuit_id || !boards.some((b) => b.subcircuit_id === record.subcircuit_id))
        return void 0;
      if (record.subcircuit_id !== board.subcircuit_id) continue;
    }
    if (record.type === "pcb_hole" || record.type === "pcb_plated_hole") {
      const loop = drillLoop(record);
      if (!loop) return void 0;
      drills.push(loop);
    } else if (record.type === "pcb_via") {
      if (!record.layers.includes("top") || !record.layers.includes("bottom"))
        return void 0;
      drills.push(
        place(
          ellipse(record.hole_diameter, record.hole_diameter),
          record.x,
          record.y
        )
      );
    } else if (record.shape === "circle") {
      drills.push(
        place(
          ellipse(record.radius * 2, record.radius * 2),
          record.center.x,
          record.center.y
        )
      );
    } else if (record.shape === "rect") {
      drills.push(
        place(
          roundedRectangle(
            record.width,
            record.height,
            record.corner_radius ?? 0
          ),
          record.center.x,
          record.center.y,
          record.rotation ?? 0
        )
      );
    } else if (record.shape === "polygon") {
      drills.push(record.points.map(({ x, y }) => [x, y]));
    } else return void 0;
  }
  const outline = board.outline?.length ? board.outline.map(({ x, y }) => [x, y]) : board.width && board.height ? place(
    rectangle(board.width, board.height),
    board.center.x,
    board.center.y
  ) : void 0;
  if (!outline) return void 0;
  const allocated = [];
  const section = (loop) => {
    const profile = new manifold.CrossSection([loop], "EvenOdd");
    allocated.push(profile);
    return profile;
  };
  let extruded;
  try {
    let profile = section(outline);
    if (drills.length) {
      const holes = manifold.CrossSection.union(drills.map(section));
      allocated.push(holes);
      profile = profile.subtract(holes);
      allocated.push(profile);
    }
    const thickness = board.thickness ?? 1.6;
    extruded = profile.extrude(thickness);
    const solid = extruded.translate([0, 0, -thickness / 2]);
    if (solid.status() !== "NoError" || solid.isEmpty()) {
      solid.delete();
      throw new Error("PCB does not define a valid closed substrate");
    }
    return solid;
  } finally {
    extruded?.delete();
    for (const profile of allocated) profile.delete();
  }
}

// lib/assembly-explosion/check-circuit-json-assembly-explosion-collisions.ts
var getCollisionSolidId = (obstacle) => obstacle.type === "cad_component" ? `cad_component:${obstacle.cad_component_id}` : `pcb_board:${obstacle.pcb_board_id}`;
async function checkCircuitJsonAssemblyExplosionCollisions(circuitJson, options = {}) {
  getCircuitJsonAssemblyExplosion(circuitJson);
  const stages = circuitJson.filter((r) => r.type === "cad_explosion_stage").sort((a, b) => a.order - b.order);
  const moves = circuitJson.filter((r) => r.type === "cad_explosion_move");
  const result = {
    status: "checked",
    errors: [],
    warnings: []
  };
  if (!moves.some(
    (move) => Math.hypot(move.translation.x, move.translation.y, move.translation.z)
  ))
    return result;
  const stageIds = stages.map((stage) => stage.cad_explosion_stage_id);
  const sources = new Map(
    circuitJson.filter((r) => r.type === "source_component").map((source) => [source.source_component_id, source.name])
  );
  const solids = [];
  const unavailable = /* @__PURE__ */ new Map();
  const skip = (reason, reference, name) => {
    const group = unavailable.get(reason) ?? {
      cad_component_ids: [],
      pcb_board_ids: [],
      names: []
    };
    if (reference.type === "cad_component")
      group.cad_component_ids.push(reference.cad_component_id);
    else group.pcb_board_ids.push(reference.pcb_board_id);
    group.names.push(name);
    unavailable.set(reason, group);
  };
  const manifold = options.manifold ?? await loadCollisionManifold();
  try {
    for (const record of circuitJson) {
      if (record.type === "cad_component") {
        const reference = {
          type: "cad_component",
          cad_component_id: record.cad_component_id
        };
        const name = sources.get(record.source_component_id) || "unnamed part";
        const hasSupportedModel = Boolean(
          record.model_jscad || record.model_stl_url || record.model_obj_url || record.model_gltf_url || record.model_glb_url || record.model_step_url
        );
        if (!hasSupportedModel && (record.model_wrl_url || record.model_3mf_url || record.model_asset || !record.footprinter_string)) {
          skip("unsupported_geometry", reference, name);
          continue;
        }
        try {
          solids.push({
            reference,
            name,
            sourceComponentId: record.source_component_id,
            solid: await loadCadCollisionSolid(
              record,
              circuitJson,
              manifold,
              options
            )
          });
        } catch {
          skip("invalid_geometry", reference, name);
        }
      } else if (record.type === "pcb_board") {
        const reference = {
          type: "pcb_board",
          pcb_board_id: record.pcb_board_id
        };
        try {
          const solid = createBoardCollisionSolid(record, circuitJson, manifold);
          if (solid) solids.push({ reference, name: "PCB", solid });
          else skip("unsupported_geometry", reference, "PCB");
        } catch {
          skip("invalid_geometry", reference, "PCB");
        }
      }
    }
    const solidsById = new Map(
      solids.map((solid) => [getCollisionSolidId(solid.reference), solid])
    );
    const stagesById = new Map(
      stages.map((stage) => [stage.cad_explosion_stage_id, stage])
    );
    const movesById = new Map(
      moves.map((move) => [move.cad_explosion_move_id, move])
    );
    const solver = new CadCollisionCheckingSolver(
      {
        solids: solids.map((solid) => ({
          solidId: getCollisionSolidId(solid.reference),
          name: solid.name,
          mesh: serializeCollisionMesh(solid.solid)
        })),
        moves: stages.flatMap(
          (stage) => moves.filter(
            (move) => move.cad_explosion_stage_id === stage.cad_explosion_stage_id
          ).sort((a, b) => a.order - b.order).map((move) => ({
            moveId: move.cad_explosion_move_id,
            name: stage.name,
            translation: [
              move.translation.x,
              move.translation.y,
              move.translation.z
            ],
            solidIds: [
              ...new Set(
                move.targets.flatMap(
                  (target) => target.type === "cad_component" ? [target.cad_component_id] : target.type === "cad_explosion_stage" ? stagesById.get(target.cad_explosion_stage_id).cad_component_ids : []
                )
              )
            ].map(
              (cad_component_id) => getCollisionSolidId({
                type: "cad_component",
                cad_component_id
              })
            ).filter((solidId) => solidsById.has(solidId))
          }))
        )
      },
      { manifold }
    );
    try {
      solver.solve();
      for (const collision of solver.getOutput().collisions) {
        const move = movesById.get(collision.moveId);
        const stage = stagesById.get(move.cad_explosion_stage_id);
        const moving = solidsById.get(collision.movingSolidId);
        const obstacle = solidsById.get(collision.obstacleSolidId);
        if (moving.reference.type !== "cad_component") continue;
        result.errors.push(
          cad_explosion_collision_error.parse({
            type: "cad_explosion_collision_error",
            cad_explosion_stage_id: stage.cad_explosion_stage_id,
            cad_explosion_move_id: move.cad_explosion_move_id,
            moving_cad_component_id: moving.reference.cad_component_id,
            obstacle: obstacle.reference,
            source_component_ids: [
              .../* @__PURE__ */ new Set([
                moving.sourceComponentId,
                ...obstacle.sourceComponentId ? [obstacle.sourceComponentId] : []
              ])
            ],
            swept_intersection_volume_mm3: collision.sweptIntersectionVolumeMm3,
            message: `Explosion stage "${stage.name}" moves "${moving.name}" through "${obstacle.name}" (new swept intersection: ${Number(collision.sweptIntersectionVolumeMm3.toPrecision(5))} mm\xB3)`,
            is_fatal: false
          })
        );
      }
    } finally {
      solver.dispose();
    }
    for (const [reason, group] of unavailable) {
      const names = [...new Set(group.names)];
      const description = names.slice(0, 6).map((name) => `"${name}"`).join(", ");
      const remaining = names.length > 6 ? ` and ${names.length - 6} other parts` : "";
      result.warnings.push(
        cad_explosion_collision_check_warning.parse({
          type: "cad_explosion_collision_check_warning",
          cad_explosion_stage_ids: stageIds,
          cad_component_ids: group.cad_component_ids,
          pcb_board_ids: group.pcb_board_ids,
          reason,
          message: `Explosion collision checking is incomplete: ${reason === "invalid_geometry" ? "could not load or validate closed geometry for" : "unsupported geometry for"} ${description}${remaining}`,
          is_fatal: false
        })
      );
    }
    if (result.warnings.length) result.status = "incomplete";
    return result;
  } finally {
    for (const { solid } of solids) solid.delete();
  }
}

export {
  getCircuitJsonAssemblyExplosion,
  checkCircuitJsonAssemblyExplosionCollisions
};
