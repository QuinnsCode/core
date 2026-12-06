// lib/components/base-components/Renderable.ts
import Debug from "debug";
var debug = Debug("tscircuit:renderable");
var orderedRenderPhases = [
  "ReactSubtreesRender",
  "RenderIsolatedSubcircuits",
  "InflateSubcircuitCircuitJson",
  "SourceNameDuplicateComponentRemoval",
  "PcbFootprintStringRender",
  "FetchPartFootprint",
  "ResolveFootprintPinLabels",
  "InitializePortsFromChildren",
  "CreateNetsFromProps",
  "AssignFallbackProps",
  "CreateTracesFromProps",
  "CreateTracesFromNetLabels",
  "CreateTraceHintsFromProps",
  "CreateAutoplacedBreakoutPoints",
  "SourceGroupRender",
  "AssignNameToUnnamedComponents",
  "SourceRender",
  "CheckRefDesConvention",
  "SourceComponentPropertyValidation",
  "SourceParentAttachment",
  "PortMatching",
  "OptimizeSelectorCache",
  "SourceTraceRender",
  "SourceAddConnectivityMapKey",
  "SourceDesignRuleChecks",
  "SimulationRender",
  "SchematicComponentRender",
  "SchematicPortRender",
  "SymbolContainerRender",
  "SchematicPrimitiveRender",
  "SchematicSymbolResize",
  "SchematicComponentSizeCalculation",
  "SchematicLayout",
  "SchematicSectionRender",
  "SchematicGroupPortLayout",
  "SchematicTraceRender",
  "SchematicSheetRender",
  "SchematicReplaceNetLabelsWithSymbols",
  "SchematicLabelNetsWithConflictingNames",
  "PanelBoardLayout",
  "ValidatePcbCoordinates",
  "PcbComponentRender",
  "PcbPrimitiveRender",
  "PcbFootprintLayout",
  "PcbPortRender",
  "PcbPortAttachment",
  "PcbComponentSizeCalculation",
  "PcbComponentAnchorAlignment",
  "PcbCalcPlacementResolution",
  "PcbLayout",
  "PcbBoardAutoSize",
  "PanelLayout",
  "PcbFlexRender",
  "PcbAutoplaceBreakoutPoints",
  "PcbTraceHintRender",
  "PcbManualTraceRender",
  "PcbPlacementDesignRuleChecks",
  "PcbTraceRender",
  "PcbRouteNetIslands",
  "PcbTraceTeardropRender",
  "PcbDifferentialPairPhaseSkewRender",
  "PcbCopperPourRender",
  "PcbViaStitchRender",
  "PcbCopperPourCleanup",
  "PcbSimulationRender",
  "PcbDesignRuleChecks",
  "SilkscreenOverlapAdjustment",
  "CadModelRender",
  "CadAssemblyBomRender",
  "CadExplosionStageRender",
  "CadExplosionRender",
  "CadExplosionCollisionCheck",
  "DrawingRender",
  "SystemBlockRender",
  "PartsEngineRender",
  "MissingManufacturerPartNumberWarning",
  "ComponentAvailabilityWarning",
  "PartOrientationAnalysis",
  "SupplierFootprintMismatchWarning",
  "SimulationSpiceEngineRender"
];
var renderPhaseIndexMap = new Map(
  orderedRenderPhases.map((phase, index) => [phase, index])
);
var asyncPhaseDependencies = {
  SystemBlockRender: [
    "RenderIsolatedSubcircuits",
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  InflateSubcircuitCircuitJson: ["RenderIsolatedSubcircuits"],
  ResolveFootprintPinLabels: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SimulationRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SimulationSpiceEngineRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  SchematicComponentRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicPortRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SymbolContainerRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicPrimitiveRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicSymbolResize: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicComponentSizeCalculation: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  SchematicLayout: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicSectionRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicGroupPortLayout: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicTraceRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicSheetRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SchematicReplaceNetLabelsWithSymbols: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  SchematicLabelNetsWithConflictingNames: [
    "RenderIsolatedSubcircuits",
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "SchematicTraceRender"
  ],
  PcbFootprintLayout: ["PcbFootprintStringRender", "FetchPartFootprint"],
  PcbComponentSizeCalculation: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  PcbLayout: ["PcbFootprintStringRender", "FetchPartFootprint"],
  PcbBoardAutoSize: ["PcbFootprintStringRender", "FetchPartFootprint"],
  PcbTraceHintRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  PcbManualTraceRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  PcbTraceTeardropRender: [
    "PcbTraceRender",
    "PcbRouteNetIslands",
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks"
  ],
  PcbCopperPourRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks",
    "PcbTraceRender",
    "PcbRouteNetIslands",
    "PcbTraceTeardropRender"
  ],
  PcbViaStitchRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks",
    "PcbTraceRender",
    "PcbRouteNetIslands",
    "PcbCopperPourRender"
  ],
  PcbPlacementDesignRuleChecks: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  PcbCopperPourCleanup: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks",
    "PcbTraceRender",
    "PcbRouteNetIslands",
    "PcbCopperPourRender",
    "PcbViaStitchRender"
  ],
  PcbTraceRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  PcbRouteNetIslands: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks"
  ],
  PcbDifferentialPairPhaseSkewRender: [
    "RenderIsolatedSubcircuits",
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks",
    "PcbTraceRender"
  ],
  PcbDesignRuleChecks: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks",
    "PcbTraceRender",
    "PcbCopperPourRender",
    "PcbViaStitchRender",
    "PcbCopperPourCleanup"
  ],
  PcbSimulationRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PcbPlacementDesignRuleChecks",
    "PcbTraceRender",
    "PcbRouteNetIslands",
    "PcbCopperPourRender",
    "PcbViaStitchRender",
    "PcbCopperPourCleanup"
  ],
  SilkscreenOverlapAdjustment: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  CadModelRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  CadAssemblyBomRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "CadModelRender"
  ],
  CadExplosionStageRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "CadModelRender"
  ],
  CadExplosionRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "CadModelRender",
    "CadExplosionStageRender"
  ],
  CadExplosionCollisionCheck: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "CadModelRender",
    "CadExplosionStageRender",
    "CadExplosionRender"
  ],
  DrawingRender: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "CadModelRender",
    "CadAssemblyBomRender"
  ],
  PartsEngineRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  MissingManufacturerPartNumberWarning: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PartsEngineRender"
  ],
  ComponentAvailabilityWarning: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PartsEngineRender"
  ],
  PartOrientationAnalysis: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PartsEngineRender"
  ],
  SupplierFootprintMismatchWarning: [
    "PcbFootprintStringRender",
    "FetchPartFootprint",
    "PartsEngineRender"
  ],
  SourceAddConnectivityMapKey: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  PcbComponentAnchorAlignment: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  PcbCalcPlacementResolution: [
    "PcbFootprintStringRender",
    "FetchPartFootprint"
  ],
  ValidatePcbCoordinates: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SourceTraceRender: ["PcbFootprintStringRender", "FetchPartFootprint"],
  SourceDesignRuleChecks: ["PcbFootprintStringRender", "FetchPartFootprint"]
};
var globalRenderCounter = 0;
var globalAsyncEffectCounter = 0;
var Renderable = class _Renderable {
  _phaseStatesByName;
  _phaseStatesByIndex;
  // Build the named map once, sharing the state objects used by the render loop.
  // Once exposed, use the map so callers can also replace individual entries.
  get renderPhaseStates() {
    return this._phaseStatesByName ??= Object.fromEntries(
      orderedRenderPhases.map((phase, index) => [
        phase,
        this._phaseStatesByIndex[index]
      ])
    );
  }
  set renderPhaseStates(states2) {
    this._phaseStatesByName = states2;
  }
  shouldBeRemoved = false;
  children;
  /** PCB-only SMTPads, PlatedHoles, Holes, Silkscreen elements etc. */
  isPcbPrimitive = false;
  /** Schematic-only, lines, boxes, indicators etc. */
  isSchematicPrimitive = false;
  _renderId;
  _currentRenderPhase = null;
  _pcbTraceRenderWaitingForPlacementChecks = false;
  _asyncEffects = [];
  parent = null;
  constructor(props) {
    this._renderId = `${globalRenderCounter++}`;
    this.children = [];
    this._phaseStatesByIndex = Array.from(
      { length: orderedRenderPhases.length },
      () => ({
        initialized: false,
        dirty: false
      })
    );
  }
  _markDirty(phase) {
    const phaseIndex = renderPhaseIndexMap.get(phase);
    for (let i = phaseIndex; i < orderedRenderPhases.length; i++) {
      const state = this._phaseStatesByName?.[orderedRenderPhases[i]] ?? this._phaseStatesByIndex[i];
      state.dirty = true;
    }
    if (this.parent?._markDirty) {
      this.parent._markDirty(phase);
    }
  }
  _queueAsyncEffect(effectName, effect) {
    const asyncEffectId = `${this._renderId}:${globalAsyncEffectCounter++}`;
    const asyncEffect = {
      asyncEffectId,
      promise: effect(),
      // TODO don't start effects until end of render cycle
      phase: this._currentRenderPhase,
      effectName,
      complete: false
    };
    this._asyncEffects.push(asyncEffect);
    const root = this._getRootCircuit();
    if (root) {
      root.emit("asyncEffect:start", {
        asyncEffectId,
        effectName,
        componentDisplayName: this.getString(),
        phase: asyncEffect.phase
      });
    }
    asyncEffect.promise.then(() => {
      asyncEffect.complete = true;
      const root2 = this._getRootCircuit();
      if (root2) {
        root2.emit("asyncEffect:end", {
          asyncEffectId,
          effectName,
          componentDisplayName: this.getString(),
          phase: asyncEffect.phase
        });
      }
    }).catch((error) => {
      console.error(
        `Async effect error in ${asyncEffect.phase} "${effectName}":
${error.stack}`
      );
      asyncEffect.complete = true;
      const root2 = this._getRootCircuit();
      if (root2) {
        root2.emit("asyncEffect:end", {
          asyncEffectId,
          effectName,
          componentDisplayName: this.getString(),
          phase: asyncEffect.phase,
          error: error.toString()
        });
      }
    });
  }
  _emitRenderLifecycleEvent(phase, startOrEnd) {
    const root = this._getRootCircuit();
    if (root?._hasRenderLifecycleListeners === false && !debug.enabled) return;
    const granular_event_type = `renderable:renderLifecycle:${phase}:${startOrEnd}`;
    const hasListeners = root && (!root.hasEventListener || root.hasEventListener(granular_event_type) || root.hasEventListener("renderable:renderLifecycle:anyEvent"));
    if (!debug.enabled && !hasListeners) return;
    const componentDisplayName = this.getString();
    if (debug.enabled) debug(`${phase}:${startOrEnd} ${componentDisplayName}`);
    if (!hasListeners) return;
    const eventPayload = {
      renderId: this._renderId,
      componentDisplayName,
      type: granular_event_type
    };
    root.emit(granular_event_type, eventPayload);
    root.emit("renderable:renderLifecycle:anyEvent", {
      ...eventPayload,
      type: granular_event_type
    });
  }
  getString() {
    return this.constructor.name;
  }
  _hasIncompleteAsyncEffects() {
    if (this._asyncEffects.some((effect) => !effect.complete)) return true;
    return this.children.some(
      (child) => typeof child._hasIncompleteAsyncEffects === "function" ? child._hasIncompleteAsyncEffects() : false
    );
  }
  _hasIncompleteAsyncEffectsInSubtreeForPhase(phase) {
    for (const e of this._asyncEffects) {
      if (!e.complete && e.phase === phase) return true;
    }
    for (const child of this.children) {
      const renderableChild = child;
      if (renderableChild._hasIncompleteAsyncEffectsInSubtreeForPhase(phase))
        return true;
    }
    return false;
  }
  _hasIncompleteAsyncEffectsForPhase(phase) {
    const root = this._getRootCircuit();
    if (root?._hasIncompleteAsyncEffectsForPhase) {
      return root._hasIncompleteAsyncEffectsForPhase(phase);
    }
    return this._hasIncompleteAsyncEffectsInSubtreeForPhase(phase);
  }
  getCurrentRenderPhase() {
    return this._currentRenderPhase;
  }
  getRenderGraph() {
    return {
      id: this._renderId,
      currentPhase: this._currentRenderPhase,
      renderPhaseStates: this.renderPhaseStates,
      shouldBeRemoved: this.shouldBeRemoved,
      children: this.children.map(
        (child) => child.getRenderGraph()
      )
    };
  }
  getTopLevelRenderable() {
    let current = this;
    while (current.parent && current.parent instanceof _Renderable) {
      current = current.parent;
    }
    return current;
  }
  runRenderCycle() {
    for (const renderPhase of orderedRenderPhases) {
      this.runRenderPhaseForChildren(renderPhase);
      this.runRenderPhase(renderPhase);
    }
  }
  /**
   * This runs all the render methods for a given phase, calling one of:
   * - doInitial*
   * - update*
   *  -remove*
   *  ...depending on the current state of the component.
   */
  runRenderPhase(phase) {
    this._currentRenderPhase = phase;
    const phaseIndex = renderPhaseIndexMap.get(phase);
    const phaseState = this._phaseStatesByName?.[phase] ?? this._phaseStatesByIndex[phaseIndex];
    const { initialized: isInitialized, dirty: isDirty } = phaseState;
    if (!isInitialized && this.shouldBeRemoved) return;
    if (this.shouldBeRemoved && isInitialized) {
      this._emitRenderLifecycleEvent(phase, "start");
      this?.[`remove${phase}`]?.();
      phaseState.initialized = false;
      phaseState.dirty = false;
      this._emitRenderLifecycleEvent(phase, "end");
      return;
    }
    const prevPhaseIndex = phaseIndex - 1;
    if (this._asyncEffects.length > 0 && prevPhaseIndex >= 0) {
      const prevPhase = orderedRenderPhases[prevPhaseIndex];
      const hasIncompleteEffects = this._asyncEffects.some(
        (e) => e.phase === prevPhase && !e.complete
      );
      if (hasIncompleteEffects) return;
    }
    const deps = asyncPhaseDependencies[phase] || [];
    if (deps.length > 0) {
      for (const depPhase of deps) {
        if (this._hasIncompleteAsyncEffectsForPhase(depPhase)) {
          return;
        }
      }
    }
    this._emitRenderLifecycleEvent(phase, "start");
    if (isInitialized) {
      if (isDirty) {
        ;
        this?.[`update${phase}`]?.();
        phaseState.dirty = false;
      }
      this._emitRenderLifecycleEvent(phase, "end");
      return;
    }
    phaseState.dirty = false;
    this?.[`doInitial${phase}`]?.();
    phaseState.initialized = true;
    this._emitRenderLifecycleEvent(phase, "end");
  }
  runRenderPhaseForChildren(phase) {
    for (const child of this.children) {
      if (phase === "RenderIsolatedSubcircuits" && "_isIsolatedSubcircuit" in this && this._isIsolatedSubcircuit && "doInitialRenderIsolatedSubcircuits" in this) {
        continue;
      }
      child.runRenderPhaseForChildren(phase);
      child.runRenderPhase(phase);
    }
  }
  _getRootCircuit() {
    if ("root" in this) {
      return this.root ?? null;
    }
    return null;
  }
  renderError(message) {
    if (typeof message === "string") {
      throw new Error(message);
    }
    throw new Error(JSON.stringify(message, null, 2));
  }
};

// lib/components/base-components/PrimitiveComponent/PrimitiveComponent_doInitialCadExplosionCollisionCheck.ts
import {
  cad_explosion_collision_check_warning
} from "circuit-json";
var states = /* @__PURE__ */ new WeakMap();
var collisionInput = (records) => records.filter(
  (record) => [
    "cad_component",
    "cad_reference_surface",
    "cad_explosion_stage",
    "cad_explosion_move",
    "pcb_board",
    "pcb_hole",
    "pcb_plated_hole",
    "pcb_cutout",
    "pcb_via",
    "pcb_bend",
    "pcb_component",
    "source_component"
  ].includes(record.type)
);
var getRenderedExplosionCollisionCheckStatus = (component) => component ? states.get(component)?.status ?? "not_checked" : "not_checked";
function PrimitiveComponent_removeCadExplosionCollisionCheck(component) {
  const state = states.get(component);
  if (state && component.root) {
    for (const id of state.errorIds)
      component.root.db.cad_explosion_collision_error.delete(id);
    for (const id of state.warningIds)
      component.root.db.cad_explosion_collision_check_warning.delete(id);
  }
  states.delete(component);
}
function PrimitiveComponent_doInitialCadExplosionCollisionCheck(component) {
  const root = component.root;
  if (!root || root.firstChild !== component || root.pcbDisabled) return;
  const input = collisionInput(root.db.toArray());
  const key = JSON.stringify(input);
  const prior = states.get(component);
  if (prior?.key === key) return;
  PrimitiveComponent_removeCadExplosionCollisionCheck(component);
  const state = {
    key,
    status: "not_checked",
    errorIds: [],
    warningIds: []
  };
  states.set(component, state);
  if (!input.some((record) => record.type === "cad_explosion_move")) return;
  state.status = "pending";
  component._queueAsyncEffect(
    "check-assembly-explosion-collisions",
    async () => {
      let check;
      try {
        const { checkCircuitJsonAssemblyExplosionCollisions } = await import("./check-circuit-json-assembly-explosion-collisions-CDCU43YZ.js");
        check = await checkCircuitJsonAssemblyExplosionCollisions(input, {
          projectBaseUrl: root.platform?.projectBaseUrl
        });
      } catch {
        check = {
          status: "incomplete",
          errors: [],
          warnings: [
            cad_explosion_collision_check_warning.parse({
              type: "cad_explosion_collision_check_warning",
              cad_explosion_stage_ids: input.filter((r) => r.type === "cad_explosion_stage").map((stage) => stage.cad_explosion_stage_id),
              cad_component_ids: [],
              pcb_board_ids: [],
              reason: "collision_check_failed",
              message: "Explosion collision checking could not complete",
              is_fatal: false
            })
          ]
        };
      }
      if (states.get(component) !== state || component.shouldBeRemoved) return;
      if (JSON.stringify(collisionInput(root.db.toArray())) !== key) {
        states.delete(component);
        component._markDirty("CadExplosionCollisionCheck");
        return;
      }
      for (const error of check.errors)
        state.errorIds.push(
          root.db.cad_explosion_collision_error.insert(error).cad_explosion_collision_error_id
        );
      for (const warning of check.warnings)
        state.warningIds.push(
          root.db.cad_explosion_collision_check_warning.insert(warning).cad_explosion_collision_check_warning_id
        );
      state.status = check.status;
    }
  );
}

// lib/components/primitive-components/Port/assertUnambiguousPhysicalPortSelection.ts
function assertUnambiguousPhysicalPortSelection(ports, selector) {
  if (ports.length < 2 || !ports.some((port) => port.physicalPinName)) return;
  const names = ports.map((port) => {
    const componentName = port.getParentNormalComponent()?.name ?? "unnamed component";
    return `${componentName}.${port.physicalPinName ?? port.name}`;
  });
  throw new Error(
    `Ambiguous port "${selector}"; use a physical ball name: ${names.join(", ")}.`
  );
}

// lib/components/base-components/PrimitiveComponent/get-construction-props-schema.ts
import { z } from "zod";
var constructionSchemas = /* @__PURE__ */ new WeakMap();
var getConstructionPropsSchema = (schema) => {
  let constructionSchema = constructionSchemas.get(schema);
  if (!constructionSchema) {
    constructionSchema = schema instanceof z.ZodObject && "name" in schema.shape && !schema._zod.def.checks?.length ? schema.partial({ name: true }) : schema;
    constructionSchemas.set(schema, constructionSchema);
  }
  return constructionSchema;
};

// lib/components/base-components/PrimitiveComponent/select-net-by-literal-selector.ts
var netsBySelectorByNets = /* @__PURE__ */ new WeakMap();
var selectNetByLiteralSelector = (nets, selector) => {
  let netsBySelector = netsBySelectorByNets.get(nets);
  if (!netsBySelector) {
    netsBySelector = /* @__PURE__ */ new Map();
    for (const net of nets) {
      for (const alias of net.getNameAndAliases().join(" ").split(/\s+/)) {
        const netSelector = `net.${alias}`;
        if (!netsBySelector.has(netSelector))
          netsBySelector.set(netSelector, net);
      }
    }
    netsBySelectorByNets.set(nets, netsBySelector);
  }
  return netsBySelector.get(selector) ?? null;
};

// lib/components/base-components/PrimitiveComponent/PrimitiveComponent.ts
import { selectAll, selectOne } from "css-select";
import "debug";

// lib/errors/InvalidProps.ts
var InvalidProps = class extends Error {
  constructor(componentName, originalProps, formattedError) {
    let message;
    const propsWithError = Object.keys(formattedError).filter(
      (k) => k !== "_errors"
    );
    const invalidPinLabelMessages = [];
    const pinLabels = originalProps.pinLabels;
    if (pinLabels) {
      for (const [pin, labelOrLabels] of Object.entries(pinLabels)) {
        const labels = Array.isArray(labelOrLabels) ? labelOrLabels : [labelOrLabels];
        for (const label of labels) {
          if (typeof label === "string" && (label.startsWith(" ") || label.endsWith(" "))) {
            invalidPinLabelMessages.push(
              `pinLabels.${pin} ("${label}" has leading or trailing spaces)`
            );
          }
        }
      }
    }
    const propMessage = propsWithError.map((k) => {
      if (k === "pinLabels" && invalidPinLabelMessages.length > 0) {
        return invalidPinLabelMessages.join(", ");
      }
      if (formattedError[k]._errors[0]) {
        return `${k} (${formattedError[k]._errors[0]})`;
      }
      return `${k} (${JSON.stringify(formattedError[k])})`;
    }).join(", ");
    if ("name" in originalProps) {
      message = `Invalid props for ${componentName} "${originalProps.name}": ${propMessage}`;
    } else if ("footprint" in originalProps && typeof originalProps.footprint === "string") {
      message = `Invalid props for ${componentName} (unnamed ${originalProps.footprint} component): ${propMessage}`;
    } else {
      message = `Invalid props for ${componentName} (unnamed): ${propMessage}`;
    }
    super(message);
    this.componentName = componentName;
    this.originalProps = originalProps;
    this.formattedError = formattedError;
  }
  componentName;
  originalProps;
  formattedError;
};

// lib/utils/evaluateCalcString.ts
var defaultUnits = {
  mm: 1
  // You can add more if you need them:
  // cm: 10,
  // in: 25.4,
  // mil: 0.0254,
};
function evaluateCalcString(input, options) {
  const { knownVariables, units: userUnits } = options;
  const units = { ...defaultUnits, ...userUnits ?? {} };
  const expr = normalizeLegacyBoundsIdentifierCase(extractExpression(input));
  const tokens = tokenize(expr, units);
  const result = parseExpression(tokens, knownVariables);
  return result;
}
function extractCalcIdentifiers(input) {
  const expr = normalizeLegacyBoundsIdentifierCase(extractExpression(input));
  const tokens = tokenize(expr, defaultUnits);
  return tokens.filter((token) => token.type === "identifier").map((token) => token.value);
}
function normalizeLegacyBoundsIdentifierCase(expr) {
  const legacyBoundNameToCamelCase = {
    minx: "minX",
    maxx: "maxX",
    miny: "minY",
    maxy: "maxY"
  };
  return expr.replace(/\.(minx|maxx|miny|maxy)\b/gi, (match, boundName) => {
    const normalizedBoundName = legacyBoundNameToCamelCase[String(boundName).toLowerCase()];
    return `.${normalizedBoundName ?? match.slice(1)}`;
  });
}
function extractExpression(raw) {
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().startsWith("calc")) {
    return trimmed;
  }
  const match = trimmed.match(/^calc\s*\((.*)\)$/is);
  if (!match) {
    throw new Error(`Invalid calc() expression: "${raw}"`);
  }
  return match[1].trim();
}
function tokenize(expr, units) {
  const tokens = [];
  let i = 0;
  const isDigit = (ch) => ch >= "0" && ch <= "9";
  const isIdentStart = (ch) => ch >= "A" && ch <= "Z" || ch >= "a" && ch <= "z" || ch === "_";
  const isIdentChar = (ch) => isIdentStart(ch) || isDigit(ch) || ch === ".";
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }
    if (isDigit(ch) || ch === "." && i + 1 < expr.length && isDigit(expr[i + 1])) {
      const start = i;
      i++;
      while (i < expr.length) {
        const c = expr[i];
        if (isDigit(c) || c === ".") {
          i++;
        } else {
          break;
        }
      }
      const numberText = expr.slice(start, i);
      let num = Number(numberText);
      if (Number.isNaN(num)) {
        throw new Error(`Invalid number: "${numberText}"`);
      }
      const unitStart = i;
      while (i < expr.length && /[A-Za-z]/.test(expr[i])) {
        i++;
      }
      if (i > unitStart) {
        const unitText = expr.slice(unitStart, i);
        const factor = units[unitText];
        if (factor == null) {
          throw new Error(`Unknown unit: "${unitText}"`);
        }
        num *= factor;
      }
      tokens.push({ type: "number", value: num });
      continue;
    }
    if (isIdentStart(ch)) {
      const start = i;
      i++;
      while (i < expr.length && isIdentChar(expr[i])) {
        i++;
      }
      const ident = expr.slice(start, i);
      tokens.push({ type: "identifier", value: ident });
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i++;
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
      tokens.push({ type: "operator", value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression "${expr}"`);
  }
  return tokens;
}
function parseExpression(tokens, vars) {
  let index = 0;
  const peek = () => tokens[index];
  const consume = () => tokens[index++];
  const parsePrimary = () => {
    const token = peek();
    if (!token) {
      throw new Error("Unexpected end of expression");
    }
    if (token.type === "number") {
      consume();
      return token.value;
    }
    if (token.type === "identifier") {
      consume();
      const value = vars[token.value];
      if (value == null) {
        throw new Error(`Unknown variable: "${token.value}"`);
      }
      return value;
    }
    if (token.type === "paren" && token.value === "(") {
      consume();
      const value = parseExpr();
      const next = peek();
      if (!next || next.type !== "paren" || next.value !== ")") {
        throw new Error('Expected ")"');
      }
      consume();
      return value;
    }
    throw new Error(`Unexpected token "${token.value}"`);
  };
  const parseFactor = () => {
    const token = peek();
    if (token && token.type === "operator" && (token.value === "+" || token.value === "-")) {
      consume();
      const value = parseFactor();
      return token.value === "+" ? value : -value;
    }
    return parsePrimary();
  };
  const parseTerm = () => {
    let value = parseFactor();
    while (true) {
      const token = peek();
      if (!token || token.type !== "operator") break;
      if (token.value !== "*" && token.value !== "/") break;
      consume();
      const rhs = parseFactor();
      if (token.value === "*") {
        value *= rhs;
      } else {
        value /= rhs;
      }
    }
    return value;
  };
  const parseExpr = () => {
    let value = parseTerm();
    while (true) {
      const token = peek();
      if (!token || token.type !== "operator") break;
      if (token.value !== "+" && token.value !== "-") break;
      consume();
      const rhs = parseTerm();
      if (token.value === "+") {
        value += rhs;
      } else {
        value -= rhs;
      }
    }
    return value;
  };
  const result = parseExpr();
  if (index < tokens.length) {
    const leftover = tokens.slice(index).map((t) => "value" in t ? t.value : "?").join(" ");
    throw new Error(`Unexpected tokens at end of expression: ${leftover}`);
  }
  return result;
}

// lib/utils/getSubcircuitPcbCalcVariables.ts
function setSubcircuitPcbComponentCalcVariables(params) {
  const { vars, componentName, position, size } = params;
  vars[`${componentName}.x`] = position.x;
  vars[`${componentName}.y`] = position.y;
  vars[`${componentName}.width`] = size.width;
  vars[`${componentName}.height`] = size.height;
  vars[`${componentName}.minX`] = position.x - size.width / 2;
  vars[`${componentName}.maxX`] = position.x + size.width / 2;
  vars[`${componentName}.minY`] = position.y - size.height / 2;
  vars[`${componentName}.maxY`] = position.y + size.height / 2;
}
function getSubcircuitPcbCalcVariables(db) {
  const vars = {};
  for (const sourceComponent of db.source_component.list()) {
    if (!sourceComponent.name) continue;
    const pcbComponent = db.pcb_component.getWhere({
      source_component_id: sourceComponent.source_component_id
    });
    if (!pcbComponent) continue;
    setSubcircuitPcbComponentCalcVariables({
      vars,
      componentName: sourceComponent.name,
      position: {
        x: pcbComponent.center.x,
        y: pcbComponent.center.y
      },
      size: {
        width: pcbComponent.width ?? 0,
        height: pcbComponent.height ?? 0
      }
    });
  }
  return vars;
}

// lib/utils/pcb/transform-footprint-insertion-direction.ts
import { normalizeDegrees } from "@tscircuit/math-utils";
import {
  insertionDirectionToCanonical
} from "circuit-json";
import {
  applyToPoint,
  compose,
  flipY,
  identity,
  rotate
} from "transformation-matrix";
var insertionDirectionToVector = {
  from_left: { x: -1, y: 0, z: 0 },
  from_right: { x: 1, y: 0, z: 0 },
  from_top: { x: 0, y: 1, z: 0 },
  from_bottom: { x: 0, y: -1, z: 0 },
  from_above: { x: 0, y: 0, z: 1 },
  from_below: { x: 0, y: 0, z: -1 }
};
var isFootprintFlipped = (params) => {
  const { componentLayer, originalLayer } = params;
  return componentLayer === "bottom" !== (originalLayer === "bottom");
};
var transformFootprintInsertionDirectionVector = (params) => {
  const { insertionDirection, rotationDegrees = 0, isFlipped = false } = params;
  if (!insertionDirection) return void 0;
  const direction = insertionDirectionToCanonical[insertionDirection];
  const localVector = insertionDirectionToVector[direction];
  const transform = compose(
    rotate(normalizeDegrees(rotationDegrees) * Math.PI / 180),
    isFlipped ? flipY() : identity()
  );
  const transformedXy = applyToPoint(transform, localVector);
  return {
    x: transformedXy.x,
    y: transformedXy.y,
    z: isFlipped ? -localVector.z : localVector.z
  };
};
var transformFootprintInsertionDirection = (params) => {
  const finalVector = transformFootprintInsertionDirectionVector(params);
  if (!finalVector) return void 0;
  if (finalVector.z !== 0) {
    return finalVector.z > 0 ? "from_above" : "from_below";
  }
  if (Math.abs(finalVector.x) >= Math.abs(finalVector.y)) {
    return finalVector.x >= 0 ? "from_right" : "from_left";
  }
  return finalVector.y >= 0 ? "from_top" : "from_bottom";
};

// lib/utils/pcbSx/convert-pcb-style-to-pcb-sx.ts
function convertPcbStyleToPcbSx(pcbStyle) {
  if (!pcbStyle) return void 0;
  const sx = {};
  const silkscreenTextSx = {};
  if (pcbStyle.silkscreenFontSize !== void 0) {
    silkscreenTextSx.fontSize = pcbStyle.silkscreenFontSize;
  }
  if (pcbStyle.silkscreenTextVisibility !== void 0) {
    silkscreenTextSx.visibility = pcbStyle.silkscreenTextVisibility;
  }
  if (Object.keys(silkscreenTextSx).length > 0) {
    sx["& silkscreentext"] = silkscreenTextSx;
  }
  if (Object.keys(sx).length === 0) return void 0;
  return sx;
}

// lib/utils/pcbSx/get-resolved-pcb-sx.ts
function getResolvedPcbSx({
  parentResolvedPcbSx,
  pcbStyle,
  ownPcbSx
}) {
  const styleSx = convertPcbStyleToPcbSx(pcbStyle);
  const result = {};
  const allKeys = /* @__PURE__ */ new Set();
  if (parentResolvedPcbSx) {
    for (const k of Object.keys(parentResolvedPcbSx)) allKeys.add(k);
  }
  if (styleSx) {
    for (const k of Object.keys(styleSx)) allKeys.add(k);
  }
  if (ownPcbSx) {
    for (const k of Object.keys(ownPcbSx)) allKeys.add(k);
  }
  for (const key of allKeys) {
    result[key] = {
      ...parentResolvedPcbSx?.[key],
      ...styleSx?.[key],
      ...ownPcbSx?.[key]
    };
  }
  return result;
}

// lib/utils/schematic/getRotatedSymbolName.ts
function rotateDirection(direction, ccwRotationDegrees) {
  const directions = ["right", "up", "left", "down"];
  const currentIndex = directions.indexOf(direction);
  if (currentIndex === -1) return direction;
  const steps = Math.round(ccwRotationDegrees / 90);
  const newIndex = (currentIndex + steps) % 4;
  return directions[newIndex < 0 ? newIndex + 4 : newIndex];
}
function getRotatedSymbolName(symbolName, ccwRotationDegrees) {
  if (!symbolName) return symbolName;
  let rotatedSymbolName = symbolName;
  const schematicSymbolDirection = rotatedSymbolName.match(
    /_(right|left|up|down)$/
  );
  if (schematicSymbolDirection) {
    rotatedSymbolName = rotatedSymbolName.replace(
      schematicSymbolDirection[0],
      `_${rotateDirection(schematicSymbolDirection[1], ccwRotationDegrees)}`
    );
  }
  const schematicSymbolOrientation = rotatedSymbolName.match(/_(horz|vert)$/);
  if (schematicSymbolOrientation && shouldSwapOrientation(ccwRotationDegrees)) {
    rotatedSymbolName = rotatedSymbolName.replace(
      schematicSymbolOrientation[0],
      schematicSymbolOrientation[1] === "horz" ? "_vert" : "_horz"
    );
  }
  return rotatedSymbolName;
}
function shouldSwapOrientation(ccwRotationDegrees) {
  const normalizedRotation = (Math.round(ccwRotationDegrees) % 360 + 360) % 360;
  return normalizedRotation === 90 || normalizedRotation === 270;
}
function getRotatedSize(size, ccwRotationDegrees) {
  if (!shouldSwapOrientation(ccwRotationDegrees)) return size;
  return { width: size.height, height: size.width };
}

// lib/utils/selector-matching/is-matching-selector.ts
function isMatchingSelector(component, selector) {
  const idMatch = selector.match(/^#(\w+)/);
  if (idMatch) {
    return component.props.id === idMatch[1];
  }
  const classMatch = selector.match(/^\.(\w+)/);
  if (classMatch) {
    return component.isMatchingNameOrAlias(classMatch[1]);
  }
  let [type, ...conditions] = selector.split(/(?=[#.[])/);
  if (type === "pin") type = "port";
  if (type && type !== "*" && component.lowercaseComponentName !== type.toLowerCase()) {
    return false;
  }
  return conditions.every((condition) => {
    if (condition.startsWith("#")) {
      return component.props.id === condition.slice(1);
    }
    if (condition.startsWith(".")) {
      return component.isMatchingNameOrAlias(condition.slice(1));
    }
    const match = condition.match(/\[(\w+)=['"]?(.+?)['"]?\]/);
    if (!match) return true;
    const [, prop, value] = match;
    return component.props[prop].toString() === value;
  });
}

// lib/components/base-components/PrimitiveComponent/PrimitiveComponent.ts
import { symbols } from "schematic-symbols";
import {
  applyToPoint as applyToPoint2,
  compose as compose2,
  flipY as flipY2,
  identity as identity2,
  rotate as rotate2,
  translate
} from "transformation-matrix";
import { z as z2 } from "zod";

// lib/components/base-components/PrimitiveComponent/cssSelectPrimitiveComponentAdapter.ts
var cssSelectPrimitiveComponentAdapter = {
  // Is the node an element?
  isTag: (node) => true,
  // Get the parent of the node
  getParent: (node) => node.parent,
  // Get the children of the node
  getChildren: (node) => node.children,
  // Get the name of the tag
  getName: (node) => node.lowercaseComponentName,
  // Get the attribute value
  getAttributeValue: (node, name) => {
    if (name === "class" && "getNameAndAliases" in node) {
      return node.getNameAndAliases().join(" ");
    }
    if (name === "name" && node._parsedProps?.name) {
      return node._parsedProps.name;
    }
    if (node._parsedProps && name in node._parsedProps) {
      const value = node._parsedProps[name];
      return typeof value === "string" ? value : value !== null && value !== void 0 ? String(value) : null;
    }
    const matchingParsedPropName = Object.keys(node._parsedProps ?? {}).find(
      (propName) => propName.toLowerCase() === name
    );
    if (matchingParsedPropName) {
      const value = node._parsedProps[matchingParsedPropName];
      return typeof value === "string" ? value : value !== null && value !== void 0 ? String(value) : null;
    }
    if (name in node) {
      const value = node[name];
      return typeof value === "string" ? value : value !== null && value !== void 0 ? String(value) : null;
    }
    const reverseMap = node._attributeLowerToCamelNameMap;
    if (reverseMap) {
      const camelCaseName = reverseMap[name];
      if (camelCaseName && camelCaseName in node) {
        const value = node[camelCaseName];
        return typeof value === "string" ? value : value !== null && value !== void 0 ? String(value) : null;
      }
    }
    return null;
  },
  // Check if a node has an attribute
  hasAttrib: (node, name) => {
    if (name === "class") {
      return !!node._parsedProps?.name;
    }
    if (node._parsedProps && name in node._parsedProps) {
      return true;
    }
    if (Object.keys(node._parsedProps ?? {}).some(
      (propName) => propName.toLowerCase() === name
    )) {
      return true;
    }
    if (name in node) {
      return true;
    }
    const reverseMap = node._attributeLowerToCamelNameMap;
    if (reverseMap) {
      const camelCaseName = reverseMap[name];
      if (camelCaseName && camelCaseName in node) {
        return true;
      }
    }
    return false;
  },
  // Get the siblings of the node
  getSiblings: (node) => {
    if (!node.parent) return [];
    return node.parent.children;
  },
  // Get the previous sibling
  prevElementSibling: (node) => {
    if (!node.parent) return null;
    const siblings = node.parent.children;
    const idx = siblings.indexOf(node);
    return idx > 0 ? siblings[idx - 1] : null;
  },
  // Get the text content
  getText: () => "",
  // Remove the node
  removeSubsets: (nodes) => {
    return nodes.filter(
      (node, i) => !nodes.some(
        (other, j) => i !== j && other !== node && other.getDescendants().includes(node)
      )
    );
  },
  // Determine if element a is a subset of element b
  existsOne: (test, nodes) => {
    return nodes.some(test);
  },
  // Find all elements matching a selector
  findAll: (test, nodes) => {
    const result = [];
    const recurse = (node) => {
      if (test(node)) {
        result.push(node);
      }
      for (const child of node.children) {
        recurse(child);
      }
    };
    for (const node of nodes) {
      recurse(node);
    }
    return result;
  },
  // Find one element matching a selector
  findOne: (test, nodes) => {
    for (const node of nodes) {
      if (test(node)) return node;
      const children = node.children;
      if (children.length > 0) {
        const result = cssSelectPrimitiveComponentAdapter.findOne(
          test,
          children
        );
        if (result) return result;
      }
    }
    return null;
  },
  equals: (a, b) => {
    return a._renderId === b._renderId;
  },
  isHovered: (elem) => false,
  isVisited: (elem) => false,
  isActive: (elem) => false
};
var cssSelectPrimitiveComponentAdapterWithoutSubcircuits = {
  ...cssSelectPrimitiveComponentAdapter,
  getChildren: (node) => node.children.filter((c) => !c.isSubcircuit)
};
var cssSelectPrimitiveComponentAdapterOnlySubcircuits = {
  ...cssSelectPrimitiveComponentAdapter,
  getChildren: (node) => node.children.filter((c) => c.isSubcircuit)
};

// lib/components/base-components/PrimitiveComponent/preprocessSelector.ts
var buildPlusMinusNetErrorMessage = (selector, component) => {
  const netName = selector.split("net.")[1]?.split(/[ >]/)[0] ?? selector;
  const componentName = component?.componentName ?? "Unknown component";
  return `Net names cannot contain "+" or "-" (component "${componentName}" received "${netName}" via "${selector}"). Try using underscores instead, e.g. VCC_P`;
};
var preprocessSelector = (selector, component) => {
  if (/net\.[^\s>]*\./.test(selector)) {
    throw new Error(
      'Net names cannot contain a period, try using "sel.net..." to autocomplete with conventional net names, e.g. V3_3'
    );
  }
  if (/net\.[^\s>]*[+-]/.test(selector)) {
    throw new Error(buildPlusMinusNetErrorMessage(selector, component));
  }
  if (/net\.[0-9]/.test(selector)) {
    const match = selector.match(/net\.([^ >]+)/);
    const netName = match ? match[1] : "";
    throw new Error(
      `Net name "${netName}" cannot start with a number, try using a prefix like "VBUS1"`
    );
  }
  return selector.replace(/ pin(?=[\d.])/g, " port").replace(/ subcircuit\./g, " group[isSubcircuit=true]").replace(/([^ ])\>([^ ])/g, "$1 > $2").replace(
    /(^|[ >])(?!pin\.)(?!port\.)(?!net\.)([A-Z][A-Za-z0-9_-]*)\.([A-Za-z0-9_-]+)/g,
    (_, sep, name, pin) => {
      const pinPart = /^\d+$/.test(pin) ? `pin${pin}` : pin;
      return `${sep}.${name} > .${pinPart}`;
    }
  ).trim();
};

// lib/components/base-components/PrimitiveComponent/PrimitiveComponent.ts
var cssSelectOptionsInsideSubcircuit = {
  adapter: cssSelectPrimitiveComponentAdapterWithoutSubcircuits,
  cacheResults: true
};
var basePrimitiveComponentConfig = {
  componentName: "",
  zodProps: z2.object({}).passthrough()
};
var PrimitiveComponent = class extends Renderable {
  parent = null;
  _childrenVersion = 0;
  children;
  childrenPendingRemoval;
  get config() {
    return basePrimitiveComponentConfig;
  }
  props;
  _parsedProps;
  get componentName() {
    return this.config.componentName;
  }
  getInheritedProperty(propertyName) {
    let current = this;
    while (current) {
      if (current._parsedProps && propertyName in current._parsedProps) {
        return current._parsedProps[propertyName];
      }
      current = current.parent;
    }
    if (this.root?.platform && propertyName in this.root.platform) {
      return this.root.platform[propertyName];
    }
    return void 0;
  }
  getInheritedMergedProperty(propertyName) {
    const parentPropertyObject = this.parent?.getInheritedMergedProperty?.(propertyName);
    const myPropertyObject = this._parsedProps?.[propertyName];
    return { ...parentPropertyObject, ...myPropertyObject };
  }
  getResolvedPcbSx() {
    return getResolvedPcbSx({
      parentResolvedPcbSx: this.parent?.getResolvedPcbSx?.(),
      pcbStyle: this._parsedProps?.pcbStyle,
      ownPcbSx: this._parsedProps?.pcbSx
    });
  }
  getSchematicSectionName() {
    return this._parsedProps?.schSectionName ?? null;
  }
  get lowercaseComponentName() {
    return this.componentName.toLowerCase();
  }
  externallyAddedAliases;
  /**
   * An subcircuit is self-contained. All the selectors inside
   * a subcircuit are relative to the subcircuit group. You can have multiple
   * subcircuits and their selectors will not interact with each other (even if the
   * components share the same names) unless you explicitly break out some ports
   */
  get isSubcircuit() {
    return Boolean(this.props.subcircuit) || this.lowercaseComponentName === "group" && this?.parent?.isRootCircuit;
  }
  get isGroup() {
    return this.lowercaseComponentName === "group";
  }
  get isRoutingDirective() {
    return false;
  }
  get name() {
    return this._parsedProps.name ?? this.fallbackUnassignedName;
  }
  /**
   * A primitive container is a component that contains one or more ports and
   * primitive components that are designed to interact.
   *
   * For example a resistor contains ports and smtpads that interact, so the
   * resistor is a primitive container. Inside a primitive container, the ports
   * and pads are likely to reference each other and look for eachother during
   * the port matching phase.
   *
   */
  isPrimitiveContainer = false;
  canHaveTextChildren = false;
  source_group_id = null;
  source_component_id = null;
  schematic_component_id = null;
  schematic_sheet_id = null;
  pcb_component_id = null;
  cad_component_id = null;
  _reportedInvalidPcbCalcWarnings = /* @__PURE__ */ new Set();
  _reportInvalidComponentPropertyError(propertyName, message) {
    if (!this.root || this._reportedInvalidPcbCalcWarnings.has(propertyName)) {
      return;
    }
    this.root.db.source_invalid_component_property_error.insert({
      source_component_id: this.source_component_id || "",
      property_name: propertyName,
      message,
      error_type: "source_invalid_component_property_error"
    });
    this._reportedInvalidPcbCalcWarnings.add(propertyName);
  }
  fallbackUnassignedName;
  constructor(props) {
    super(props);
    this.children = [];
    this.childrenPendingRemoval = [];
    this.props = props ?? {};
    this.externallyAddedAliases = [];
    const zodProps = getConstructionPropsSchema(this.config.zodProps);
    const parsePropsResult = zodProps.safeParse(props ?? {}, {
      error: (issue) => issue.input === void 0 ? "Required" : void 0
    });
    if (parsePropsResult.success) {
      this._parsedProps = parsePropsResult.data;
    } else {
      throw new InvalidProps(
        this.lowercaseComponentName,
        this.props,
        parsePropsResult.error.format()
      );
    }
  }
  setProps(props) {
    const newProps = this.config.zodProps.parse({
      ...this.props,
      ...props
    });
    const oldProps = this.props;
    this.props = newProps;
    this._parsedProps = this.config.zodProps.parse(props);
    this.onPropsChange({
      oldProps,
      newProps,
      changedProps: Object.keys(props)
    });
    this.parent?.onChildChanged?.(this);
  }
  _getPcbRotationBeforeLayout() {
    const { pcbRotation } = this.props;
    if (typeof pcbRotation === "string") {
      return parseFloat(pcbRotation);
    }
    return pcbRotation ?? null;
  }
  getResolvedPcbPositionProp() {
    return {
      pcbX: this._resolvePcbCoordinate(this._parsedProps.pcbX, "pcbX"),
      pcbY: this._resolvePcbCoordinate(this._parsedProps.pcbY, "pcbY")
    };
  }
  doInitialValidatePcbCoordinates() {
    if (this.root?.pcbDisabled) return;
    const rawProps = this.props;
    const rawPcbX = rawProps.pcbX;
    const rawPcbY = rawProps.pcbY;
    this._validatePcbCoordinateReferences({
      rawValue: rawPcbX,
      axis: "pcbX",
      propertyName: "pcbX"
    });
    this._validatePcbCoordinateReferences({
      rawValue: rawPcbY,
      axis: "pcbY",
      propertyName: "pcbY"
    });
  }
  _validatePcbCoordinateReferences(params) {
    const { rawValue, axis, propertyName = axis } = params;
    if (typeof rawValue !== "string") return;
    const isNormalComponent = this._isNormalComponent === true;
    const allowComponentVariables = !isNormalComponent && !this._isInsideFootprint();
    let calcIdentifiers = [];
    try {
      calcIdentifiers = extractCalcIdentifiers(rawValue);
    } catch {
      this._reportInvalidComponentPropertyError(
        propertyName,
        `Invalid ${propertyName} value for ${this.componentName}: Invalid calc() expression. expression="${rawValue}"`
      );
      return;
    }
    const includesComponentVariable = calcIdentifiers.some(
      (identifier) => !identifier.startsWith("board.")
    );
    if (includesComponentVariable && !allowComponentVariables) {
      this._reportInvalidComponentPropertyError(
        propertyName,
        `Invalid ${propertyName} value for ${this.componentName}: component-relative calc references are not supported for footprint elements (${this.componentName}); ${propertyName} will be ignored. expression="${rawValue}"`
      );
    }
  }
  _resolvePcbCoordinate(rawValue, axis, options = {}) {
    if (rawValue == null) return 0;
    const propertyName = options.propertyName ?? axis;
    if (typeof rawValue === "number") {
      if (Number.isFinite(rawValue)) return rawValue;
      return 0;
    }
    if (typeof rawValue !== "string") {
      throw new Error(
        `Invalid ${axis} value for ${this.componentName}: ${String(rawValue)}`
      );
    }
    const allowBoardVariables = options.allowBoardVariables ?? this._shouldAllowBoardVariablesByDefault();
    const isNormalComponent = this._isNormalComponent === true;
    const allowComponentVariables = options.allowComponentVariables ?? (!isNormalComponent && !this._isInsideFootprint());
    const includesBoardVariable = rawValue.includes("board.");
    const knownVariables = {};
    if (allowBoardVariables) {
      const board = this._getBoard();
      const boardVariables = board?._getBoardCalcVariables() ?? {};
      if (includesBoardVariable && !board) {
        this._reportInvalidComponentPropertyError(
          propertyName,
          `Invalid ${propertyName} value for ${this.componentName}: no board found for board.* variables. expression="${rawValue}"`
        );
        return 0;
      }
      if (includesBoardVariable && board && Object.keys(boardVariables).length === 0) {
        this._reportInvalidComponentPropertyError(
          propertyName,
          `Invalid ${propertyName} value for ${this.componentName}: Cannot do calculations based on board size when the board is auto-sized. expression="${rawValue}"`
        );
        return 0;
      }
      Object.assign(knownVariables, boardVariables);
    }
    if (allowComponentVariables) {
      const db = this.root?.db;
      if (db) {
        Object.assign(knownVariables, getSubcircuitPcbCalcVariables(db));
      }
      Object.assign(knownVariables, options.componentVariables ?? {});
    }
    try {
      const calcIdentifiers = extractCalcIdentifiers(rawValue);
      const includesComponentVariable = calcIdentifiers.some(
        (identifier) => !identifier.startsWith("board.")
      );
      if (includesComponentVariable && !allowComponentVariables) {
        if (this._isInsideFootprint() && this.root && !this._reportedInvalidPcbCalcWarnings.has(axis)) {
          this.root.db.source_invalid_component_property_error.insert({
            source_component_id: this.source_component_id || "",
            property_name: axis,
            message: `component-relative calc references are not supported for footprint elements (${this.componentName}); ${axis} will be ignored. expression="${rawValue}"`,
            error_type: "source_invalid_component_property_error"
          });
          this._reportedInvalidPcbCalcWarnings.add(axis);
        }
        return 0;
      }
      return evaluateCalcString(rawValue, { knownVariables });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this._reportInvalidComponentPropertyError(
        propertyName,
        `Invalid ${propertyName} value for ${this.componentName}: ${message}. expression="${rawValue}"`
      );
      return 0;
    }
  }
  _shouldAllowBoardVariablesByDefault() {
    const isNormalComponent = this._isNormalComponent === true;
    if (isNormalComponent) return true;
    return !this._isInsideFootprint() && !this._isInsideNonBoardSubcircuit();
  }
  _isInsideFootprint() {
    let current = this.parent;
    while (current) {
      if (current.componentName === "Footprint") {
        return true;
      }
      current = current.parent;
    }
    return false;
  }
  _isInsideNonBoardSubcircuit() {
    let current = this.parent;
    while (current) {
      const componentName = current.componentName;
      if (componentName === "Board" || componentName === "MountedBoard") {
        return false;
      }
      if (current.isSubcircuit) {
        return true;
      }
      current = current.parent;
    }
    return false;
  }
  /**
   * Check if this component has a user-defined PCB position.
   * Position can be specified via pcbX/pcbY or edge-based props.
   */
  _hasUserDefinedPcbPosition() {
    const props = this._parsedProps;
    return props.pcbX !== void 0 || props.pcbY !== void 0 || props.pcbLeftEdgeX !== void 0 || props.pcbRightEdgeX !== void 0 || props.pcbTopEdgeY !== void 0 || props.pcbBottomEdgeY !== void 0;
  }
  resolvePcbCoordinate(params) {
    const {
      rawValue,
      axis,
      allowBoardVariables,
      allowComponentVariables,
      componentVariables,
      propertyName
    } = params;
    return this._resolvePcbCoordinate(rawValue, axis, {
      allowBoardVariables,
      allowComponentVariables,
      componentVariables,
      propertyName
    });
  }
  /**
   * Computes a transformation matrix from the props of this component for PCB
   * components
   */
  computePcbPropsTransform() {
    const rotation = this._getPcbRotationBeforeLayout() ?? 0;
    const { pcbX, pcbY } = this.getResolvedPcbPositionProp();
    const matrix = compose2(
      translate(pcbX, pcbY),
      rotate2(rotation * Math.PI / 180)
    );
    return matrix;
  }
  /**
   * Compute a transformation matrix combining all parent transforms for PCB
   * components, including this component's translation and rotation.
   *
   * This is used to compute this component's position as well as all children
   * components positions before layout is applied
   */
  _computePcbGlobalTransformBeforeLayout() {
    const manualPlacement = this.getSubcircuit()._getPcbManualPlacementForComponent(this);
    if (manualPlacement && this.props.pcbX === void 0 && this.props.pcbY === void 0) {
      const rotation = this._getPcbRotationBeforeLayout() ?? 0;
      return compose2(
        this.parent?._computePcbGlobalTransformBeforeLayout() ?? identity2(),
        compose2(
          translate(manualPlacement.x, manualPlacement.y),
          rotate2(rotation * Math.PI / 180)
        )
      );
    }
    if (this.isPcbPrimitive) {
      const { isFlipped } = this._getPcbPrimitiveFlippedHelpers();
      if (isFlipped) {
        return compose2(
          this.parent?._computePcbGlobalTransformBeforeLayout() ?? identity2(),
          flipY2(),
          this.computePcbPropsTransform()
        );
      }
    }
    return compose2(
      this.parent?._computePcbGlobalTransformBeforeLayout() ?? identity2(),
      this.computePcbPropsTransform()
    );
  }
  _getEnclosingFootprint() {
    let current = this.parent;
    while (current) {
      if (current.componentName === "Footprint") {
        return current;
      }
      current = current.parent;
    }
    return null;
  }
  getPrimitiveContainer() {
    if (this.isPrimitiveContainer) return this;
    return this.parent?.getPrimitiveContainer?.() ?? null;
  }
  /** Resolve mounting intent from the container owning this primitive. */
  _getIsSmt() {
    const container = this.getPrimitiveContainer();
    return container && container !== this ? container._getIsSmt() : true;
  }
  /**
   * Get the Symbol ancestor if this component is inside a Symbol primitive container.
   * Used by schematic primitives to access the symbol's resize transform.
   */
  _getSymbolAncestor() {
    const container = this.getPrimitiveContainer();
    if (container?.componentName === "Symbol") {
      return container;
    }
    return null;
  }
  /**
   * Walk up the component hierarchy to find the nearest NormalComponent ancestor.
   * This is useful for primitive components that need access to component IDs
   * (pcb_component_id, schematic_component_id, source_component_id) from their
   * parent NormalComponent, even when there are intermediate primitive containers
   * like Symbol in the hierarchy.
   */
  getParentNormalComponent() {
    let current = this.parent;
    while (current) {
      if (current.isPrimitiveContainer && current.doInitialPcbComponentRender) {
        return current;
      }
      current = current.parent;
    }
    return null;
  }
  /**
   * Returns the nearest ancestor group that should be collapsed into a single
   * schematic box. Schematic render phases use this to suppress internal
   * schematic elements while still allowing direct group ports to render.
   */
  getCollapsedSchematicBoxAncestor() {
    let current = this.parent;
    while (current) {
      if (current.componentName === "Group" && current._parsedProps?.showAsSchematicBox) {
        return current;
      }
      current = current.parent;
    }
    return null;
  }
  /**
   * Replaces text like {NAME}, {REF}, and {REFERENCE} with the
   * reference designator (name) of the parent NormalComponent.
   */
  _resolveText() {
    const text = this._parsedProps.text;
    if (!text) return "";
    if (!text.includes("{NAME}") && !text.includes("{REF}") && !text.includes("{REFERENCE}")) {
      return text;
    }
    const parentNormalComponent = this.getParentNormalComponent();
    const refdes = parentNormalComponent?.name;
    if (!refdes) return text;
    return text.replace(/\{NAME\}/g, refdes).replace(/\{REF\}/g, refdes).replace(/\{REFERENCE\}/g, refdes);
  }
  /**
   * Emit a warning when coveredWithSolderMask is true but solderMaskMargin is also set
   */
  emitSolderMaskMarginWarning(isCoveredWithSolderMask, solderMaskMargin) {
    if (isCoveredWithSolderMask && solderMaskMargin !== void 0) {
      const parentNormalComponent = this.getParentNormalComponent();
      if (parentNormalComponent?.source_component_id) {
        this.root.db.source_property_ignored_warning.insert({
          source_component_id: parentNormalComponent.source_component_id,
          property_name: "solderMaskMargin",
          message: `solderMaskMargin is set but coveredWithSolderMask is true. When a component is fully covered with solder mask, a margin doesn't apply.`,
          error_type: "source_property_ignored_warning"
        });
      }
    }
  }
  /**
   * Compute the PCB bounds of this component the circuit json elements
   * associated with it.
   */
  _getPcbCircuitJsonBounds() {
    return {
      center: { x: 0, y: 0 },
      bounds: { left: 0, top: 0, right: 0, bottom: 0 },
      width: 0,
      height: 0
    };
  }
  /**
   * Bounds in the primitive's footprint-local PCB frame before parent
   * transforms are applied. This is a right-handed frame with +X right, +Y
   * toward the top of the board, +Z above the board, and all values in mm.
   *
   * Most primitives are centered on their local origin. Path-like primitives
   * can override this when their authored coordinates are not centered.
   */
  _getPcbLocalBoundsBeforeLayout() {
    const { width, height } = this.getPcbSize();
    return {
      left: -width / 2,
      right: width / 2,
      top: height / 2,
      bottom: -height / 2
    };
  }
  /**
   * Axis-aligned bounds in the right-handed board-world PCB frame before
   * layout: +X right, +Y top, +Z above the board, with all distances in mm.
   * The position is a point and includes parent translation. Primitives
   * whose geometry is not centered on their origin override this method.
   */
  _getPcbBoundsBeforeLayout() {
    const { left, right, top, bottom } = this._getPcbLocalBoundsBeforeLayout();
    const footprintLocalToBoardTransform = this._computePcbGlobalTransformBeforeLayout();
    if (this._parsedProps.shape === "circle" || ["Via", "SilkscreenCircle", "CourtyardCircle"].includes(
      this.componentName
    ) || this.componentName === "Hole" && this._parsedProps.shape === void 0) {
      const center = applyToPoint2(footprintLocalToBoardTransform, {
        x: 0,
        y: 0
      });
      return {
        left: center.x + left,
        right: center.x + right,
        top: center.y + top,
        bottom: center.y + bottom
      };
    }
    const boardWorldCorners = [
      { x: left, y: bottom },
      { x: right, y: bottom },
      { x: right, y: top },
      { x: left, y: top }
    ].map((point) => applyToPoint2(footprintLocalToBoardTransform, point));
    const boardXs = boardWorldCorners.map((point) => point.x);
    const boardYs = boardWorldCorners.map((point) => point.y);
    return {
      left: Math.min(...boardXs),
      right: Math.max(...boardXs),
      top: Math.max(...boardYs),
      bottom: Math.min(...boardYs)
    };
  }
  _getPcbComponentLayer() {
    return this._parsedProps.layer;
  }
  /**
   * Determine if this pcb primitive should be flipped because the primitive
   * container is flipped
   *
   * TODO use footprint.originalLayer instead of assuming everything is defined
   * relative to the top layer
   */
  _getPcbPrimitiveFlippedHelpers() {
    const container = this.getPrimitiveContainer();
    const footprint = this.componentName === "Footprint" ? this : this._getEnclosingFootprint();
    const componentLayer = container?._getPcbComponentLayer();
    const isFlipped = !container ? false : isFootprintFlipped({
      componentLayer,
      originalLayer: footprint?._parsedProps.originalLayer
    });
    const maybeFlipLayer = (layer) => {
      if (isFlipped) {
        return layer === "top" ? "bottom" : "top";
      }
      return layer;
    };
    return { isFlipped, maybeFlipLayer };
  }
  /**
   * Set the position of this component from the layout solver. This method
   * should operate using CircuitJson associated with this component, like
   * _getPcbCircuitJsonBounds it can be called multiple times as different
   * parents apply layout to their children.
   */
  _setPositionFromLayout(newCenter) {
    throw new Error(
      `_setPositionFromLayout not implemented for ${this.componentName}`
    );
  }
  /**
   * Computes a transformation matrix from the props of this component for
   * schematic components
   */
  computeSchematicPropsTransform() {
    const { _parsedProps: props } = this;
    return compose2(translate(props.schX ?? 0, props.schY ?? 0));
  }
  /**
   * Compute a transformation matrix combining all parent transforms for this
   * component
   */
  computeSchematicGlobalTransform() {
    const manualPlacementTransform = this._getSchematicGlobalManualPlacementTransform(this);
    if (manualPlacementTransform) return manualPlacementTransform;
    return compose2(
      this.parent?.computeSchematicGlobalTransform?.() ?? identity2(),
      this.computeSchematicPropsTransform()
    );
  }
  _getSchematicSymbolName() {
    const { _parsedProps: props } = this;
    const base_symbol_name = this.config.schematicSymbolName;
    const orientationRotationMap = {
      horizontal: 0,
      pos_left: 0,
      neg_right: 0,
      pos_right: 180,
      neg_left: 180,
      pos_top: 270,
      neg_bottom: 90,
      vertical: 270,
      pos_bottom: 90,
      neg_top: 90
    };
    let normalizedRotation = props.schOrientation !== void 0 ? orientationRotationMap[props.schOrientation] : props.schRotation;
    if (normalizedRotation === void 0) {
      normalizedRotation = 0;
    }
    normalizedRotation = normalizedRotation % 360;
    if (normalizedRotation < 0) {
      normalizedRotation += 360;
    }
    if (props.schRotation !== void 0 && normalizedRotation % 90 !== 0) {
      throw new Error(
        `Schematic rotation ${props.schRotation} is not supported for ${this.componentName}`
      );
    }
    const hasOrientationOrDirectionSuffix = /_(horz|vert|up|down|left|right)$/.test(base_symbol_name);
    if (hasOrientationOrDirectionSuffix && base_symbol_name in symbols) {
      const rotatedSymbolName = getRotatedSymbolName(
        base_symbol_name,
        normalizedRotation
      );
      if (rotatedSymbolName && rotatedSymbolName in symbols) {
        return rotatedSymbolName;
      }
      return base_symbol_name;
    }
    const symbol_name_horz = `${base_symbol_name}_horz`;
    const symbol_name_vert = `${base_symbol_name}_vert`;
    const symbol_name_up = `${base_symbol_name}_up`;
    const symbol_name_down = `${base_symbol_name}_down`;
    const symbol_name_left = `${base_symbol_name}_left`;
    const symbol_name_right = `${base_symbol_name}_right`;
    if (symbol_name_right in symbols && normalizedRotation === 0) {
      return symbol_name_right;
    }
    if (symbol_name_up in symbols && normalizedRotation === 90) {
      return symbol_name_up;
    }
    if (symbol_name_left in symbols && normalizedRotation === 180) {
      return symbol_name_left;
    }
    if (symbol_name_down in symbols && normalizedRotation === 270) {
      return symbol_name_down;
    }
    if (symbol_name_horz in symbols) {
      if (normalizedRotation === 0) return symbol_name_horz;
      if (normalizedRotation === 180) return symbol_name_horz;
    }
    if (symbol_name_vert in symbols) {
      if (normalizedRotation === 90) return symbol_name_vert;
      if (normalizedRotation === 270) return symbol_name_vert;
    }
    if (base_symbol_name in symbols) return base_symbol_name;
    return void 0;
  }
  _getSchematicSymbolNameOrThrow() {
    const symbol_name = this._getSchematicSymbolName();
    if (!symbol_name) {
      throw new Error(
        `No schematic symbol found (given: "${this.config.schematicSymbolName}")`
      );
    }
    return symbol_name;
  }
  getSchematicSymbol() {
    const symbol_name = this._getSchematicSymbolName();
    if (!symbol_name) return null;
    return symbols[symbol_name] ?? null;
  }
  /**
   * Subcircuit groups have a prop called "layout" that can include manual
   * placements for pcb components. These are typically added from an IDE
   */
  _getPcbManualPlacementForComponent(component) {
    if (!this.isSubcircuit) return null;
    const manualEdits = this.props.manualEdits;
    if (!manualEdits) return null;
    const placementConfigPositions = manualEdits?.pcb_placements;
    if (!placementConfigPositions) return null;
    for (const position of placementConfigPositions) {
      if (isMatchingSelector(component, position.selector) || component.props.name === position.selector) {
        const center = applyToPoint2(
          this._computePcbGlobalTransformBeforeLayout(),
          position.center
        );
        return center;
      }
    }
    return null;
  }
  _getSchematicManualPlacementForComponent(component) {
    if (!this.isSubcircuit) return null;
    const manualEdits = this.props.manualEdits;
    if (!manualEdits) return null;
    const placementConfigPositions = manualEdits.schematic_placements;
    if (!placementConfigPositions) return null;
    for (const position of placementConfigPositions) {
      if (isMatchingSelector(component, position.selector) || component.props.name === position.selector) {
        const center = applyToPoint2(
          this.computeSchematicGlobalTransform(),
          position.center
        );
        return center;
      }
    }
    return null;
  }
  _getSchematicGlobalManualPlacementTransform(component) {
    const manualEdits = this.getSubcircuit()?._parsedProps.manualEdits;
    if (!manualEdits) return null;
    for (const position of manualEdits.schematic_placements ?? []) {
      if (isMatchingSelector(component, position.selector) || component.props.name === position.selector) {
        if (position.relative_to === "group_center") {
          return compose2(
            this.parent?._computePcbGlobalTransformBeforeLayout() ?? identity2(),
            translate(position.center.x, position.center.y)
          );
        }
      }
    }
    return null;
  }
  _getGlobalPcbPositionBeforeLayout() {
    return applyToPoint2(this._computePcbGlobalTransformBeforeLayout(), {
      x: 0,
      y: 0
    });
  }
  _getGlobalSchematicPositionBeforeLayout() {
    return applyToPoint2(this.computeSchematicGlobalTransform(), { x: 0, y: 0 });
  }
  _getBoard() {
    let current = this;
    while (current) {
      const maybePrimitive = current;
      const componentName = maybePrimitive.componentName;
      if (componentName === "Board" || componentName === "MountedBoard") {
        return maybePrimitive;
      }
      current = current.parent ?? null;
    }
    return this.root?._getBoard();
  }
  get root() {
    return this.parent?.root ?? null;
  }
  onAddToParent(parent) {
    this.parent = parent;
  }
  /**
   * Called whenever the props change
   */
  onPropsChange(params) {
  }
  doInitialCadExplosionCollisionCheck() {
    PrimitiveComponent_doInitialCadExplosionCollisionCheck(this);
  }
  updateCadExplosionCollisionCheck() {
    PrimitiveComponent_doInitialCadExplosionCollisionCheck(this);
  }
  removeCadExplosionCollisionCheck() {
    PrimitiveComponent_removeCadExplosionCollisionCheck(this);
  }
  onChildChanged(child) {
    this.parent?.onChildChanged?.(child);
  }
  add(component) {
    const textContent = component.__text;
    if (typeof textContent === "string") {
      if (this.canHaveTextChildren || textContent.trim() === "") {
        return;
      }
      const parentName = this._parsedProps?.name;
      const parentDescriptor = parentName ? `<${this.componentName} name="${parentName}">` : `<${this.componentName}>`;
      const isNaNValuedText = /^NaN/.test(textContent.trim());
      const nanHint = isNaNValuedText ? ` This looks like a numeric expression that evaluated to NaN (e.g. \`\${value}${textContent.trim().replace(
        /^NaN/,
        ""
      )}\` where \`value\` is NaN) \u2014 check the computation that produces this value.` : "";
      throw new Error(
        `Invalid JSX Element: ${parentDescriptor} received stray text "${textContent}" as a child, but it cannot hold text children. Remove the text or wrap it in an appropriate component.${nanHint}`
      );
    }
    if (Object.keys(component).length === 0) {
      return;
    }
    if (component.lowercaseComponentName === "panel") {
      throw new Error("<panel> must be a root-level element");
    }
    if (!component.onAddToParent) {
      throw new Error(
        `Invalid JSX Element: Expected a React component but received "${JSON.stringify(
          component
        )}"`
      );
    }
    component.onAddToParent(this);
    component.parent = this;
    this.children.push(component);
    this._childrenVersion++;
    this._clearSelectorCachesUpTree();
  }
  addAll(components) {
    for (const component of components) {
      this.add(component);
    }
  }
  removeCadAssemblyBomRender() {
    for (const child of this.children) child.removeCadAssemblyBomRender();
  }
  remove(component) {
    component.removeCadAssemblyBomRender();
    this.children = this.children.filter((c) => c !== component);
    this._childrenVersion++;
    this.childrenPendingRemoval.push(component);
    component.shouldBeRemoved = true;
    this._clearSelectorCachesUpTree();
  }
  _clearSelectorCachesUpTree() {
    let currentComponent = this;
    while (currentComponent) {
      currentComponent._cachedSelectAllQueries?.clear();
      currentComponent._cachedSelectOneQueries?.clear();
      currentComponent = currentComponent.parent;
    }
  }
  getSubcircuitSelector() {
    const name = this.name;
    const endPart = name ? `${this.lowercaseComponentName}.${name}` : this.lowercaseComponentName;
    if (!this.parent) return endPart;
    if (this.parent.isSubcircuit) return endPart;
    return `${this.parent.getSubcircuitSelector()} > ${endPart}`;
  }
  getFullPathSelector() {
    const name = this.name;
    const endPart = name ? `${this.lowercaseComponentName}.${name}` : this.lowercaseComponentName;
    const parentSelector = this.parent?.getFullPathSelector?.();
    if (!parentSelector) return endPart;
    return `${parentSelector} > ${endPart}`;
  }
  getNameAndAliases() {
    return [this.name, ...this._parsedProps.portHints ?? []].filter(Boolean);
  }
  isMatchingNameOrAlias(name) {
    return this.getNameAndAliases().includes(name);
  }
  isMatchingAnyOf(aliases) {
    return this.getNameAndAliases().some(
      (a) => aliases.map((a2) => a2.toString()).includes(a)
    );
  }
  getPcbSize() {
    throw new Error(`getPcbSize not implemented for ${this.componentName}`);
  }
  doesSelectorMatch(selector) {
    const myTypeNames = [this.componentName, this.lowercaseComponentName];
    const myClassNames = [this.name].filter(Boolean);
    const parts = selector.trim().split(/\> /)[0];
    const firstPart = parts[0];
    if (parts.length > 1) return false;
    if (selector === "*") return true;
    if (selector[0] === "#" && selector.slice(1) === this.props.id) return true;
    if (selector[0] === "." && myClassNames.includes(selector.slice(1)))
      return true;
    if (/^[a-zA-Z0-9_]/.test(firstPart) && myTypeNames.includes(firstPart))
      return true;
    return false;
  }
  getSubcircuit() {
    if (this.isSubcircuit) return this;
    const group = this.parent?.getSubcircuit?.();
    if (!group)
      throw new Error("Component is not inside an opaque group (no board?)");
    return group;
  }
  getGroup() {
    if (this.isGroup) return this;
    return this.parent?.getGroup?.() ?? null;
  }
  _resolveSchematicSheetId() {
    const schSheetName = this._parsedProps?.schSheetName ?? this.props.schSheetName;
    if (schSheetName) {
      const matchingSheet = this.root?.db.schematic_sheet.list().find((sheet) => sheet.name === schSheetName);
      if (matchingSheet) return matchingSheet.schematic_sheet_id;
    }
    if (this.schematic_sheet_id) return this.schematic_sheet_id;
    return this.parent?._resolveSchematicSheetId?.();
  }
  doInitialAssignNameToUnnamedComponents() {
    if (!this._parsedProps.name) {
      this.fallbackUnassignedName = this.getSubcircuit().getNextAvailableName(this);
    }
  }
  doInitialOptimizeSelectorCache() {
    if (!this.isSubcircuit) return;
    const ports = this.selectAll("port");
    const isValidShorthandName = (name) => /^[A-Za-z_][A-Za-z0-9_-]*$/.test(name);
    for (const port of ports) {
      const parentComponent = port.getParentNormalComponent?.() ?? port.parent;
      const parentAliases = parentComponent?.getNameAndAliases();
      const portAliases = port.getNameAndAliases();
      if (!parentAliases) continue;
      for (const parentAlias of parentAliases) {
        for (const portAlias of portAliases) {
          const selectors = [
            `.${parentAlias} > .${portAlias}`,
            `.${parentAlias} .${portAlias}`
          ];
          if (isValidShorthandName(parentAlias) && isValidShorthandName(portAlias)) {
            selectors.push(`${parentAlias}.${portAlias}`);
          }
          for (const selector of selectors) {
            const ar = this._cachedSelectAllQueries.get(selector);
            if (ar) {
              if (!ar.includes(port)) ar.push(port);
            } else {
              this._cachedSelectAllQueries.set(selector, [port]);
            }
          }
        }
      }
    }
    for (const [selector, ports2] of this._cachedSelectAllQueries.entries()) {
      if (ports2.length === 1) {
        this._cachedSelectOneQueries.set(selector, ports2[0]);
      }
    }
  }
  /**
   * The selector caches memoize results assuming the component tree is stable.
   * When the tree changes after the cache is first built (e.g. a connector adds
   * its ports asynchronously once a parts-engine fetch resolves), this phase is
   * re-marked dirty via _markDirty and re-runs as an update. Drop the stale
   * memoized results so later queries see the current tree, then re-warm the
   * subcircuit cache.
   */
  updateOptimizeSelectorCache() {
    this._cachedSelectAllQueries.clear();
    this._cachedSelectOneQueries.clear();
    this.doInitialOptimizeSelectorCache();
  }
  _cachedSelectAllQueries = /* @__PURE__ */ new Map();
  selectAll(selectorRaw) {
    if (this._cachedSelectAllQueries.has(selectorRaw)) {
      return this._cachedSelectAllQueries.get(selectorRaw);
    }
    const selector = preprocessSelector(selectorRaw, this);
    const result = selectAll(
      selector,
      this,
      cssSelectOptionsInsideSubcircuit
    );
    if (result.length > 0) {
      this._cachedSelectAllQueries.set(selectorRaw, result);
      return result;
    }
    const [firstpart, ...rest] = selector.split(" ");
    const subcircuit = selectOne(firstpart, this, {
      adapter: cssSelectPrimitiveComponentAdapterOnlySubcircuits
    });
    if (!subcircuit) {
      this._cachedSelectAllQueries.set(selectorRaw, result);
      return result;
    }
    const result2 = subcircuit.selectAll(rest.join(" "));
    this._cachedSelectAllQueries.set(selectorRaw, result2);
    return result2;
  }
  _cachedSelectOneQueries = /* @__PURE__ */ new Map();
  selectOne(selectorRaw, options) {
    if (/^net\.[A-Za-z_][A-Za-z0-9_]*$/.test(selectorRaw)) {
      if (options?.port || options?.type && options.type !== "net")
        return null;
      return selectNetByLiteralSelector(
        this.selectAll("net"),
        selectorRaw
      );
    }
    if (this._cachedSelectOneQueries.has(selectorRaw)) {
      return this._cachedSelectOneQueries.get(selectorRaw);
    }
    const selector = preprocessSelector(selectorRaw, this);
    if (options?.port) {
      options.type = "port";
    }
    let result = null;
    if (options?.type) {
      const allMatching = this.selectAll(selectorRaw);
      const matchingComponents = allMatching.filter(
        (n) => n.lowercaseComponentName === options.type
      );
      result = matchingComponents[0] ?? null;
    }
    if (!options?.type) {
      result ??= selectOne(selector, this, cssSelectOptionsInsideSubcircuit);
    }
    if (result) {
      if (result.componentName === "Port") {
        const matchingPorts = this.selectAll(selectorRaw).filter(
          (component) => component.componentName === "Port"
        );
        assertUnambiguousPhysicalPortSelection(matchingPorts, selectorRaw);
        const selectedPort = matchingPorts.find((port) => port === result);
        if (!selectedPort._isPrimaryPort) {
          const primaryPort = matchingPorts.find(
            (port) => port._isPrimaryPort && port._parsedProps.pinNumber === selectedPort._primaryPinNumber && port.getParentNormalComponent() === selectedPort.getParentNormalComponent()
          );
          if (primaryPort) result = primaryPort;
        }
      }
      this._cachedSelectOneQueries.set(selectorRaw, result);
      return result;
    }
    const [firstpart, ...rest] = selector.split(" ");
    const subcircuit = selectOne(firstpart, this, {
      adapter: cssSelectPrimitiveComponentAdapterOnlySubcircuits
    });
    if (!subcircuit) return null;
    result = subcircuit.selectOne(rest.join(" "), options);
    this._cachedSelectOneQueries.set(selectorRaw, result);
    return result;
  }
  getAvailablePcbLayers() {
    if (this.isPcbPrimitive) {
      const { maybeFlipLayer } = this._getPcbPrimitiveFlippedHelpers();
      if ("layer" in this._parsedProps || this.componentName === "SmtPad") {
        const layer = maybeFlipLayer(this._parsedProps.layer ?? "top");
        return [layer];
      }
      if ("layers" in this._parsedProps) {
        return this._parsedProps.layers;
      }
      if (this.componentName === "PlatedHole") {
        return [...this.root?._getBoard()?.allLayers ?? ["top", "bottom"]];
      }
      return [];
    }
    return [];
  }
  /**
   * Returns all descendants
   *
   * NOTE: This crosses subcircuit boundaries, you may want to use
   * getSelectableDescendants instead
   */
  getDescendants() {
    const descendants = [];
    for (const child of this.children) {
      descendants.push(child);
      descendants.push(...child.getDescendants());
    }
    return descendants;
  }
  /**
   * Returns all descendants that are accessible without crossing a subcircuit
   * boundary
   */
  getSelectableDescendants() {
    const descendants = [];
    for (const child of this.children) {
      if (child.isSubcircuit) {
        descendants.push(child);
      } else {
        descendants.push(child);
        descendants.push(...child.getSelectableDescendants());
      }
    }
    return descendants;
  }
  /**
   * Return the number of primary pins in this component, this is important for
   * NormalComponents
   */
  _getPrimaryPinCount() {
    return 0;
  }
  /**
   * If this component represents a SchematicBox (like a Chip), return the
   * dimensions of the box, which allows computing the position of ports etc.
   */
  _getSchematicBoxDimensions() {
    return null;
  }
  _getSchematicBoxComponentDimensions() {
    if (this.getSchematicSymbol()) return null;
    if (!this.config.shouldRenderAsSchematicBox) return null;
    const { _parsedProps: props } = this;
    const dimensions = {
      schWidth: props.schWidth,
      schHeight: props.schHeight
    };
    return dimensions;
  }
  // TODO we shouldn't need to override this, errors can be rendered and handled
  // by the Renderable class, however, the Renderable class currently doesn't
  // have access to the database or cleanup
  renderError(message) {
    if (typeof message === "string") {
      return super.renderError(message);
    }
    switch (message.type) {
      case "pcb_placement_error":
        this.root?.db.pcb_placement_error.insert(message);
        break;
      case "pcb_via_clearance_error":
        this.root?.db.pcb_via_clearance_error.insert(message);
        break;
      case "pcb_trace_error":
        this.root?.db.pcb_trace_error.insert(message);
        break;
      case "pcb_manual_edit_conflict_warning":
        this.root?.db.pcb_manual_edit_conflict_warning.insert(message);
        break;
      default:
        this.root?.db.pcb_placement_error.insert(message);
    }
  }
  getString() {
    const { lowercaseComponentName: cname, _parsedProps: props, parent } = this;
    if (props?.pinNumber !== void 0 && parent?.props?.name && props?.name) {
      return `<${cname}#${this._renderId}(pin:${props.pinNumber} .${parent?.props.name}>.${props.name}) />`;
    }
    if (parent?.props?.name && props?.name) {
      return `<${cname}#${this._renderId}(.${parent?.props.name}>.${props?.name}) />`;
    }
    if (props?.from && props?.to) {
      return `<${cname}#${this._renderId}(from:${props.from} to:${props?.to}) />`;
    }
    if (props?.name) {
      return `<${cname}#${this._renderId} name=".${props?.name}" />`;
    }
    if (props?.portHints) {
      return `<${cname}#${this._renderId}(${props.portHints.map((ph) => `.${ph}`).join(", ")}) />`;
    }
    return `<${cname}#${this._renderId} />`;
  }
  getDisplayName() {
    if (this.name) {
      return `${this.lowercaseComponentName} "${this.name}"`;
    }
    return `${this.lowercaseComponentName} (unnamed)`;
  }
  get [Symbol.toStringTag]() {
    return this.getString();
  }
  [/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")]() {
    return this.getString();
  }
};

// lib/components/primitive-components/AssemblyDrawingPartView.ts
import { assemblyDrawingPartViewProps } from "@tscircuit/props";
var AssemblyDrawingPartView = class extends PrimitiveComponent {
  get config() {
    return {
      componentName: "AssemblyDrawingPartView",
      zodProps: assemblyDrawingPartViewProps
    };
  }
  doInitialAssignNameToUnnamedComponents() {
  }
  doInitialSourceRender() {
    if (this.parent?.componentName !== "AssemblyDrawingPage")
      throw new Error("assembly.drawing.partview must belong to a drawing page");
    if (this.children.some(
      (child) => ![
        "AssemblyDrawingDimension",
        "AssemblyDrawingPartLabel",
        "AssemblyDrawingNote"
      ].includes(child.componentName)
    ))
      throw new Error(
        "assembly.drawing.partview can contain only dimensions, labels and notes"
      );
  }
};

// lib/components/primitive-components/AssemblyDrawingExplosionView.ts
import { assemblyDrawingExplosionViewProps } from "@tscircuit/props";
var AssemblyDrawingExplosionView = class extends PrimitiveComponent {
  get config() {
    return {
      componentName: "AssemblyDrawingExplosionView",
      zodProps: assemblyDrawingExplosionViewProps
    };
  }
  doInitialAssignNameToUnnamedComponents() {
  }
  doInitialSourceRender() {
    if (!["AssemblyDrawingPage"].includes(this.parent?.componentName ?? ""))
      throw new Error(
        "assembly.drawing.explosionview must belong to a drawing page"
      );
    if (this.children.some(
      (child) => ![
        "AssemblyDrawingDimension",
        "AssemblyDrawingPartLabel",
        "AssemblyDrawingNote"
      ].includes(child.componentName)
    ))
      throw new Error(
        "assembly.drawing.explosionview can contain only dimensions, labels and notes"
      );
  }
};

// lib/components/primitive-components/AssemblyDrawingHarnessView.ts
import { assemblyDrawingHarnessViewProps } from "@tscircuit/props";
var AssemblyDrawingHarnessView = class extends PrimitiveComponent {
  get config() {
    return {
      componentName: "AssemblyDrawingHarnessView",
      zodProps: assemblyDrawingHarnessViewProps
    };
  }
  doInitialAssignNameToUnnamedComponents() {
  }
  doInitialSourceRender() {
    if (this.parent?.componentName !== "AssemblyDrawingPage")
      throw new Error(
        "assembly.drawing.harnessview must belong to a drawing page"
      );
    if (this.children.some(
      (child) => child.componentName !== "AssemblyDrawingNote"
    ))
      throw new Error("assembly.drawing.harnessview can contain only notes");
  }
};

// lib/utils/assembly-drawing/drawing-view.ts
var isAssemblyDrawingView = (part) => part instanceof AssemblyDrawingPartView || part instanceof AssemblyDrawingExplosionView;
var usesResolvedDrawingScene = (view) => Boolean(
  view._parsedProps.stageRef || view.children.some(
    (child) => child.componentName === "AssemblyDrawingPartLabel"
  )
);
var isAssemblyDrawingPlacedView = (part) => isAssemblyDrawingView(part) || part instanceof AssemblyDrawingHarnessView;

// lib/utils/assembly-drawing/geometry/get-drawing-view-geometry.ts
import { buildSubtree } from "@tscircuit/circuit-json-util";
function getDrawingViewGeometry(circuitJson, view) {
  const geometry = circuitJson.filter(
    (element) => !element.type.startsWith("drawing_")
  );
  const ids = new Set(view.source_component_ids);
  const selected = view.source_group_id ? buildSubtree(geometry, { source_group_id: view.source_group_id }) : geometry.filter(
    (element) => (element.type === "cad_component" || element.type === "source_component") && ids.has(element.source_component_id)
  );
  if (view.source_group_id) {
    const subcircuitIds = new Set(
      selected.flatMap(
        (element) => element.type === "source_group" && element.subcircuit_id ? [element.subcircuit_id] : []
      )
    );
    const selectedElements2 = new Set(selected);
    selected.push(
      ...geometry.filter(
        (element) => element.type.startsWith("pcb_") && "subcircuit_id" in element && subcircuitIds.has(element.subcircuit_id) && !("pcb_component_id" in element && element.pcb_component_id) && !selectedElements2.has(element)
      )
    );
  }
  const boardIds = new Set(view.pcb_board_ids);
  const boards = geometry.flatMap(
    (element) => element.type === "pcb_board" && boardIds.has(element.pcb_board_id) ? [element] : []
  );
  const subcircuits = new Set(boards.map((board) => board.subcircuit_id));
  const selectedElements = new Set(selected);
  selected.push(
    ...geometry.filter(
      (element) => !selectedElements.has(element) && element.type.startsWith("pcb_") && "subcircuit_id" in element && subcircuits.has(element.subcircuit_id) && !("pcb_component_id" in element && element.pcb_component_id)
    )
  );
  return selected;
}

// lib/components/primitive-components/get-assembly-scope-components.ts
var getAssemblyScope = (component) => {
  let ancestor = component.parent;
  while (ancestor) {
    if (ancestor.componentName === "AssemblyDevice") return ancestor;
    ancestor = ancestor.parent;
  }
  return component.root.firstChild;
};
var getComponentsInAssemblyScope = (component) => {
  const scope = getAssemblyScope(component);
  return [scope, ...scope.getDescendants()].filter(
    (descendant) => getAssemblyScope(descendant) === scope
  );
};

export {
  getRenderedExplosionCollisionCheckStatus,
  assertUnambiguousPhysicalPortSelection,
  orderedRenderPhases,
  renderPhaseIndexMap,
  Renderable,
  InvalidProps,
  extractCalcIdentifiers,
  setSubcircuitPcbComponentCalcVariables,
  isFootprintFlipped,
  transformFootprintInsertionDirectionVector,
  transformFootprintInsertionDirection,
  rotateDirection,
  getRotatedSymbolName,
  shouldSwapOrientation,
  getRotatedSize,
  cssSelectPrimitiveComponentAdapter,
  preprocessSelector,
  PrimitiveComponent,
  getAssemblyScope,
  getComponentsInAssemblyScope,
  AssemblyDrawingPartView,
  AssemblyDrawingExplosionView,
  AssemblyDrawingHarnessView,
  isAssemblyDrawingView,
  usesResolvedDrawingScene,
  isAssemblyDrawingPlacedView,
  getDrawingViewGeometry
};
