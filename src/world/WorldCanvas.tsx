"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { worldAudio } from "./audio";
import { BIOMES } from "./biomes";
import { clampLookAngles, cubicEaseOut, isBlockUnlocked, resolveSplineU } from "./logic";
import {
  buildProceduralAvatar,
  syncAvatarAppearance,
  syncAvatarGear,
  updateAvatarLocomotion,
  type ProceduralAvatarRig,
} from "./scene/avatar";
import { BIOME_BUILDERS, type BuiltBiomeEnvironment } from "./scene/biomeBuilders";
import { ResourceTracker } from "./scene/materials";
import {
  buildWaypointsSystem,
  syncWaypointsState,
  triggerWaypointBurst,
  updateWaypointsAnimation,
  type WaypointsSystem,
} from "./scene/waypoints";
import {
  FACE,
  type BiomeId,
  type EquippedLoadout,
  type SportsBallMode,
  type WorldAvatarAppearance,
  type WorldBlock,
} from "./types";

export interface WorldCanvasProps {
  biome: BiomeId;
  sportsBallMode: SportsBallMode;
  avatar: WorldAvatarAppearance;
  loadout: EquippedLoadout;
  blocks: readonly WorldBlock[];
  completedIds: readonly string[];
  currentStopIndex: number;
  targetStopIndex: number;
  isModalOpen: boolean;
  isInventoryOpen: boolean;
  previewSpinYaw?: number;
  isTitleScreen: boolean;
  isHidden?: boolean;
  burstTrigger?: { stopIndex: number; nonce: number } | null;
  shakeTrigger?: { stopIndex: number; nonce: number } | null;
  onArriveAtStop: (stopIndex: number, openAfterArrive: boolean) => void;
  onStopClick: (stopIndex: number) => void;
  onLockedTap: (blockId: string, stopIndex: number) => void;
  onWebGLUnavailable: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Module-scope scratch math objects (zero GC inside animation loop)
const _avatarPos = new THREE.Vector3();
const _avatarNextPos = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _pointerNdc = new THREE.Vector2();

export function WorldCanvas(props: WorldCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Store reactive props in refs so React HUD updates never tear down WebGL
  const propsRef = useRef(props);
  propsRef.current = props;

  // Imperative engine state shared across hooks without re-creating renderer
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    isSoftwareGl: boolean;
    maxAnisotropy: number;
    biomeTracker: ResourceTracker | null;
    biomeEnv: BuiltBiomeEnvironment | null;
    waypoints: WaypointsSystem | null;
    avatarRig: ProceduralAvatarRig | null;
    curve: THREE.CatmullRomCurve3 | null;
    lights: THREE.Light[];
    interactables: THREE.Object3D[];
    currentU: number;
    transitActive: boolean;
    transitStartU: number;
    transitTargetU: number;
    transitElapsed: number;
    transitDuration: number;
    transitTargetIndex: number;
    openOnArrival: boolean;
    lookYaw: number;
    lookPitch: number;
    targetLookYaw: number;
    targetLookPitch: number;
    previewBlend: number;
    previewExtraYaw: number;
    activeBiomeId: BiomeId | null;
    activeBlockCount: number;
    activeBlocksSignature: string;
    reducedMotion: boolean;
    rebuildBiome: () => void;
    syncWaypoints: () => void;
    syncGear: () => void;
    syncAppearance: () => void;
    startTransitTo: (stopIndex: number, openAfterArrive: boolean) => void;
  } | null>(null);

  // 1. Mount renderer + persistent scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      propsRef.current.onWebGLUnavailable();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    canvas.setAttribute("data-testid", "world-webgl-canvas");
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      260,
    );

    // Mandatory studio PBR environment map (RoomEnvironment) on all devices
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const raycaster = new THREE.Raycaster();
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const state = {
      scene,
      camera,
      renderer,
      isSoftwareGl,
      maxAnisotropy,
      biomeTracker: null as ResourceTracker | null,
      biomeEnv: null as BuiltBiomeEnvironment | null,
      waypoints: null as WaypointsSystem | null,
      avatarRig: null as ProceduralAvatarRig | null,
      curve: null as THREE.CatmullRomCurve3 | null,
      lights: [] as THREE.Light[],
      interactables: [] as THREE.Object3D[],
      currentU: resolveSplineU(
        propsRef.current.currentStopIndex,
        propsRef.current.blocks.length,
      ),
      transitActive: false,
      transitStartU: 0,
      transitTargetU: 0,
      transitElapsed: 0,
      transitDuration: 1.45,
      transitTargetIndex: propsRef.current.currentStopIndex,
      openOnArrival: false,
      lookYaw: 0,
      lookPitch: 0,
      targetLookYaw: 0,
      targetLookPitch: 0,
      previewBlend: 0,
      previewExtraYaw: 0,
      activeBiomeId: null as BiomeId | null,
      activeBlockCount: 0,
      activeBlocksSignature: "",
      reducedMotion: reducedMotionQuery.matches,
      rebuildBiome: () => {},
      syncWaypoints: () => {},
      syncGear: () => {},
      syncAppearance: () => {},
      startTransitTo: (_stopIndex: number, _openAfterArrive: boolean) => {},
    };

    const clearBiomeObjects = () => {
      if (state.biomeEnv) {
        scene.remove(state.biomeEnv.group);
        state.biomeEnv = null;
      }
      if (state.waypoints) {
        scene.remove(state.waypoints.group);
        state.waypoints = null;
      }
      if (state.avatarRig) {
        state.avatarRig.gearTracker.disposeAll();
        scene.remove(state.avatarRig.root);
        state.avatarRig = null;
      }
      state.lights.forEach((l) => scene.remove(l));
      state.lights = [];
      state.interactables = [];
      if (state.biomeTracker) {
        state.biomeTracker.disposeAll();
        state.biomeTracker = null;
      }
    };

    state.rebuildBiome = () => {
      clearBiomeObjects();
      const curProps = propsRef.current;
      const biomeCfg = BIOMES[curProps.biome];
      const tracker = new ResourceTracker();
      state.biomeTracker = tracker;

      scene.background = new THREE.Color(biomeCfg.fogHex);
      scene.fog = new THREE.Fog(biomeCfg.fogHex, biomeCfg.fogNear, biomeCfg.fogFar);

      // 3-point warm/cool lighting rig
      const hemi = new THREE.HemisphereLight(
        biomeCfg.hemiSkyHex,
        biomeCfg.hemiGroundHex,
        biomeCfg.ambientLightIntensity,
      );
      hemi.position.set(0, 40, 0);

      const sun = new THREE.DirectionalLight(biomeCfg.sunHex, biomeCfg.sunIntensity);
      sun.position.set(...biomeCfg.sunPosition);
      if (!isSoftwareGl) {
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.near = 2;
        sun.shadow.camera.far = 90;
        const d = 28;
        sun.shadow.camera.left = -d;
        sun.shadow.camera.right = d;
        sun.shadow.camera.top = d;
        sun.shadow.camera.bottom = -d;
        sun.shadow.bias = -0.0005;
        sun.shadow.normalBias = 0.02;
      }

      const rimLight = new THREE.DirectionalLight(biomeCfg.accentHex, 0.45);
      rimLight.position.set(-14, 12, -28);

      scene.add(hemi, sun, rimLight);
      state.lights = [hemi, sun, rimLight];

      // Guided spline curve — dynamically scale Z depth for longer N-stop decks (e.g. 11 stops)
      const zScale = Math.max(1, (curProps.blocks.length - 1) / 4);
      const curvePoints = biomeCfg.pathControlPoints.map(
        ([x, y, z]) => new THREE.Vector3(x, y, z * zScale),
      );
      const curve = new THREE.CatmullRomCurve3(curvePoints);
      state.curve = curve;

      // Build biome world via pluggable builder registry
      const env = BIOME_BUILDERS[curProps.biome](
        biomeCfg,
        curve,
        tracker,
        maxAnisotropy,
        !isSoftwareGl,
      );
      scene.add(env.group);
      state.biomeEnv = env;

      // Build sequential waypoints along spline
      const waypoints = buildWaypointsSystem({
        blocks: curProps.blocks,
        completedIds: curProps.completedIds,
        biomeId: curProps.biome,
        accentHex: biomeCfg.accentHex,
        curve,
        tracker,
        maxAnisotropy,
        castShadow: !isSoftwareGl,
      });
      scene.add(waypoints.group);
      state.waypoints = waypoints;

      // Build composite procedural Student Avatar + mount current 5-slot gear
      const avatarRig = buildProceduralAvatar(
        {
          ...curProps.avatar,
          ringColor: biomeCfg.accentHex,
        },
        tracker,
        maxAnisotropy,
        !isSoftwareGl,
      );
      syncAvatarGear(avatarRig, curProps.loadout, maxAnisotropy);
      scene.add(avatarRig.root);
      state.avatarRig = avatarRig;

      state.interactables = [...waypoints.interactables, ...env.interactables];
      state.activeBiomeId = curProps.biome;
      state.activeBlockCount = curProps.blocks.length;
      state.activeBlocksSignature = curProps.blocks.map((b) => `${b.id}:${b.title}`).join("|");

      // Place avatar & camera cleanly at current stop facing down the open trail
      const startU = resolveSplineU(curProps.currentStopIndex, curProps.blocks.length);
      state.currentU = startU;
      state.transitActive = false;
      state.lookYaw = 0;
      state.lookPitch = 0;
      state.targetLookYaw = 0;
      state.targetLookPitch = 0;

      curve.getPointAt(startU, _avatarPos);
      curve.getTangentAt(startU, _tangent).normalize();
      avatarRig.root.position.copy(_avatarPos);
      avatarRig.root.rotation.y = Math.atan2(_tangent.x, _tangent.z);

      _camGoal
        .copy(_avatarPos)
        .addScaledVector(_tangent, -biomeCfg.cameraFollowDist)
        .add(new THREE.Vector3(0, biomeCfg.cameraHeight, 0));
      camera.position.copy(_camGoal);
      _lookCurrent
        .copy(_avatarPos)
        .addScaledVector(_tangent, biomeCfg.cameraLookAhead)
        .add(new THREE.Vector3(0, biomeCfg.cameraHeight * 0.52, 0));
      camera.lookAt(_lookCurrent);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      if (!propsRef.current.isHidden) {
        renderer.render(scene, camera);
      }
    };

    state.syncWaypoints = () => {
      if (!state.waypoints || !state.biomeTracker) return;
      syncWaypointsState(
        state.waypoints,
        propsRef.current.blocks,
        propsRef.current.completedIds,
        state.biomeTracker,
        maxAnisotropy,
      );
      if (!propsRef.current.isHidden && state.activeBiomeId) {
        renderer.render(scene, camera);
      }
    };

    state.syncGear = () => {
      if (!state.avatarRig) return;
      syncAvatarGear(state.avatarRig, propsRef.current.loadout, maxAnisotropy);
      if (!propsRef.current.isHidden && state.activeBiomeId) {
        renderer.render(scene, camera);
      }
    };

    state.syncAppearance = () => {
      if (!state.avatarRig) return;
      const curProps = propsRef.current;
      const biomeCfg = BIOMES[curProps.biome];
      syncAvatarAppearance(state.avatarRig, {
        ...curProps.avatar,
        ringColor: curProps.avatar.ringColor || biomeCfg.accentHex,
      });
      if (!curProps.isHidden && state.activeBiomeId) {
        renderer.render(scene, camera);
      }
    };

    state.startTransitTo = (stopIndex: number, openAfterArrive: boolean) => {
      const blocks = propsRef.current.blocks;
      const destU = resolveSplineU(stopIndex, blocks.length);
      state.transitTargetIndex = stopIndex;
      state.openOnArrival = openAfterArrive;

      // Spring look-around gently back to forward center on advance
      state.targetLookYaw = 0;
      state.targetLookPitch = 0;

      if (state.reducedMotion || Math.abs(destU - state.currentU) < 0.002) {
        state.currentU = destU;
        state.transitActive = false;
        propsRef.current.onArriveAtStop(stopIndex, openAfterArrive);
        return;
      }

      state.transitStartU = state.currentU;
      state.transitTargetU = destU;
      state.transitElapsed = 0;
      const span = Math.abs(destU - state.currentU);
      state.transitDuration = Math.max(1.2, Math.min(1.8, 1.25 + span * 0.9));
      state.transitActive = true;
      worldAudio.playStepAdvance();
    };

    engineRef.current = state;
    state.rebuildBiome();

    // Pointer interaction: bounded look-around drag + raycast click on waypoints & props
    let pointerDown = false;
    let pointerMoved = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (propsRef.current.isModalOpen || propsRef.current.isTitleScreen) return;
      pointerDown = true;
      pointerMoved = false;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.isModalOpen || propsRef.current.isTitleScreen) {
        canvas.style.cursor = "default";
        return;
      }

      if (pointerDown) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
          pointerMoved = true;
        }
        const clamped = clampLookAngles(
          state.targetLookYaw - dx * 0.0045,
          state.targetLookPitch - dy * 0.003,
        );
        state.targetLookYaw = clamped.yaw;
        state.targetLookPitch = clamped.pitch;
        canvas.style.cursor = "grabbing";
        return;
      }

      // Throttled hover cursor feedback
      const now = performance.now();
      if (now - lastHoverCheck < 75) return;
      lastHoverCheck = now;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(state.interactables, false);
      canvas.style.cursor = hits.length > 0 ? "pointer" : "grab";
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDown) return;
      pointerDown = false;
      canvas.style.cursor = "grab";
      if (pointerMoved || propsRef.current.isModalOpen || propsRef.current.isTitleScreen) {
        return;
      }

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(state.interactables, false);
      if (hits.length === 0) return;

      const userData = hits[0].object.userData as {
        interactKind?: string;
        stopIndex?: number;
        propId?: string;
      };

      if (userData.interactKind === "ambient_prop" && userData.propId && state.biomeEnv) {
        const prop = state.biomeEnv.ambientProps.find((p) => p.id === userData.propId);
        if (prop) {
          prop.activeTimer = 0.9;
          worldAudio.playPropChime(0.95 + Math.random() * 0.14);
        }
      } else if (
        userData.interactKind === "waypoint" &&
        typeof userData.stopIndex === "number"
      ) {
        const idx = userData.stopIndex;
        const cur = propsRef.current;
        const unlocked = isBlockUnlocked(idx, cur.completedIds, cur.blocks);
        if (!unlocked) {
          const node = state.waypoints?.nodes[idx];
          if (node) node.shakeTimer = 0.5;
          // Nudge camera gently toward the active stop
          state.targetLookYaw = 0;
          state.targetLookPitch = 0;
          worldAudio.playLockedThud();
          cur.onLockedTap(cur.blocks[idx].id, idx);
        } else {
          cur.onStopClick(idx);
        }
      }
    };

    // Keyboard bounded micro-orbit (Left / Right arrows)
    const keysHeld = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (propsRef.current.isModalOpen || propsRef.current.isTitleScreen) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        keysHeld.add(e.key);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.key);
    };
    const onBlur = () => {
      keysHeld.clear();
      pointerDown = false;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      propsRef.current.onWebGLUnavailable();
    };

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      state.reducedMotion = e.matches;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("webglcontextlost", onContextLost);
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);

    // ResizeObserver for crisp container-fitted canvas
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (!propsRef.current.isHidden && state.activeBiomeId) {
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    // Main loop with software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastTimeMs = performance.now();
    let elapsedSec = 0;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTimeMs) / 1000;
      lastTimeMs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const cur = propsRef.current;
      const biomeCfg = BIOMES[cur.biome];

      // When hidden in 2D Blocks view, pause rendering cleanly without tearing down WebGL
      if (cur.isHidden) {
        frameId = window.setTimeout(tick, 140);
        return;
      }

      // Focus Lock: pause heavy world ticks while lesson modal is open
      if (!cur.isModalOpen && state.curve && state.avatarRig) {
        elapsedSec += dt;

        // Keyboard gentle look pan
        if (keysHeld.has("ArrowLeft")) {
          const c = clampLookAngles(state.targetLookYaw + dt * 0.9, state.targetLookPitch);
          state.targetLookYaw = c.yaw;
        }
        if (keysHeld.has("ArrowRight")) {
          const c = clampLookAngles(state.targetLookYaw - dt * 0.9, state.targetLookPitch);
          state.targetLookYaw = c.yaw;
        }

        // Smooth spline transit
        let speedFactor = 0;
        if (state.transitActive) {
          state.transitElapsed += dt;
          const progress = Math.min(1, state.transitElapsed / state.transitDuration);
          const eased = cubicEaseOut(progress);
          state.currentU =
            state.transitStartU + (state.transitTargetU - state.transitStartU) * eased;
          speedFactor = Math.max(0.15, 1 - progress * 0.65);

          if (progress >= 1) {
            state.currentU = state.transitTargetU;
            state.transitActive = false;
            cur.onArriveAtStop(state.transitTargetIndex, state.openOnArrival);
          }
        }

        // Position & orient avatar on spline (smoothly 180-deg turn-to-face when Trophy Bag is open)
        const uClamped = Math.max(0.001, Math.min(0.999, state.currentU));
        state.curve.getPointAt(uClamped, _avatarPos);
        state.curve.getPointAt(Math.min(0.999, uClamped + 0.015), _avatarNextPos);
        _tangent.subVectors(_avatarNextPos, _avatarPos).normalize();
        if (_tangent.lengthSq() < 0.001) _tangent.set(0, 0, -1);

        const previewTarget = cur.isInventoryOpen ? 1 : 0;
        if (state.reducedMotion) {
          state.previewBlend = previewTarget;
        } else {
          state.previewBlend = THREE.MathUtils.damp(state.previewBlend, previewTarget, 7.5, dt);
        }
        const desiredExtraYaw = cur.isInventoryOpen ? (cur.previewSpinYaw ?? 0) : 0;
        state.previewExtraYaw = state.reducedMotion
          ? desiredExtraYaw
          : THREE.MathUtils.damp(state.previewExtraYaw, desiredExtraYaw, 8, dt);

        state.avatarRig.root.position.copy(_avatarPos);
        const trailYaw = Math.atan2(_tangent.x, _tangent.z);
        state.avatarRig.root.rotation.y =
          trailYaw + Math.PI * state.previewBlend + state.previewExtraYaw;

        updateAvatarLocomotion({
          rig: state.avatarRig,
          locomotion: biomeCfg.locomotion,
          sportsBallMode: cur.sportsBallMode,
          elapsed: elapsedSec,
          dt,
          isMoving: state.transitActive,
          speedFactor,
          reducedMotion: state.reducedMotion,
          isPreviewPose: state.previewBlend > 0.45 && !state.transitActive,
        });

        // Smooth camera follow + bounded look-around (frames avatar on left half when Trophy Bag is open)
        const titleSwayYaw =
          cur.isTitleScreen && !state.reducedMotion ? Math.sin(elapsedSec * 0.32) * 0.24 : 0;
        const desiredYaw =
          cur.isInventoryOpen ? 0 : cur.isTitleScreen ? titleSwayYaw : state.targetLookYaw;
        const desiredPitch =
          cur.isInventoryOpen ? 0 : cur.isTitleScreen ? 0.04 : state.targetLookPitch;

        state.lookYaw = THREE.MathUtils.damp(state.lookYaw, desiredYaw, 7.5, dt);
        state.lookPitch = THREE.MathUtils.damp(state.lookPitch, desiredPitch, 7.5, dt);

        _rightVec.crossVectors(_tangent, _upVec).normalize();

        const effectiveFollowDist = THREE.MathUtils.lerp(
          biomeCfg.cameraFollowDist,
          3.15,
          state.previewBlend,
        );
        const effectiveCamHeight = THREE.MathUtils.lerp(
          biomeCfg.cameraHeight,
          1.45,
          state.previewBlend,
        );
        const effectiveLookAhead = THREE.MathUtils.lerp(
          biomeCfg.cameraLookAhead,
          0.15,
          state.previewBlend,
        );
        const effectiveLookY = THREE.MathUtils.lerp(
          biomeCfg.cameraHeight * 0.56,
          1.05,
          state.previewBlend,
        );

        _camOffset
          .copy(_tangent)
          .multiplyScalar(-effectiveFollowDist)
          .applyAxisAngle(_upVec, state.lookYaw);

        _camGoal
          .copy(_avatarPos)
          .add(_camOffset)
          .addScaledVector(_rightVec, state.previewBlend * 0.55)
          .addScaledVector(_upVec, effectiveCamHeight + Math.sin(state.lookPitch) * 1.15);

        camera.position.lerp(_camGoal, 1 - Math.exp(-6.5 * dt));

        _lookGoal
          .copy(_avatarPos)
          .addScaledVector(_tangent, effectiveLookAhead)
          .addScaledVector(
            _rightVec,
            -Math.sin(state.lookYaw) * 3.8 + state.previewBlend * 0.92,
          )
          .addScaledVector(_upVec, effectiveLookY + Math.sin(state.lookPitch) * 2.4);

        _lookCurrent.lerp(_lookGoal, 1 - Math.exp(-7.5 * dt));
        camera.lookAt(_lookCurrent);

        // Update biome ambient props & waypoints
        state.biomeEnv?.update(elapsedSec, dt, state.reducedMotion);
        if (state.waypoints) {
          updateWaypointsAnimation(state.waypoints, elapsedSec, dt, state.reducedMotion);
          // Hide nearby stop floating billboard while zoomed in for Trophy Bag preview
          state.waypoints.nodes.forEach((node) => {
            const hideInPreview =
              state.previewBlend > 0.3 &&
              (node.index === cur.currentStopIndex || node.index === cur.targetStopIndex);
            node.labelSprite.visible = !hideInPreview;
          });
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
      clearBiomeObjects();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      engineRef.current = null;
    };
  }, []);

  // 2. Rebuild biome cleanly when biome or block count changes (for dynamic N-stop spline scaling)
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.activeBiomeId !== props.biome || eng.activeBlockCount !== props.blocks.length) {
      eng.rebuildBiome();
    }
  }, [props.biome, props.blocks.length]);

  // 3. Sync waypoints whenever completedIds or grade/blocks change
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.syncWaypoints();
  }, [props.completedIds, props.blocks]);

  // 3b. Sync 3D procedural avatar gear in-place (< 1ms, zero biome reload)
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.syncGear();
  }, [props.loadout]);

  // 3c. Sync avatar base colors in-place when switching students on a shared tablet
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.syncAppearance();
  }, [props.avatar.face, props.avatar.hair, props.avatar.shirt, props.avatar.ringColor]);

  // 4. Trigger spline transit when targetStopIndex advances
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (props.targetStopIndex !== props.currentStopIndex) {
      eng.startTransitTo(props.targetStopIndex, false);
    } else {
      // Snap cleanly when resetting progress or switching grades
      const destU = resolveSplineU(props.currentStopIndex, props.blocks.length);
      if (!eng.transitActive && Math.abs(eng.currentU - destU) > 0.02) {
        eng.currentU = destU;
      }
    }
  }, [props.targetStopIndex, props.currentStopIndex, props.blocks.length]);

  // 5. Trigger 3D unlock sparkle burst on completion
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !eng.waypoints || !props.burstTrigger) return;
    const block = props.blocks[props.burstTrigger.stopIndex];
    if (!block) return;
    triggerWaypointBurst(
      eng.waypoints,
      props.burstTrigger.stopIndex,
      FACE[block.role].bg,
    );
  }, [props.burstTrigger, props.blocks]);

  // 6. Trigger 500ms locked barrier shake when locked stop is tapped from HUD
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !eng.waypoints || !props.shakeTrigger) return;
    const node = eng.waypoints.nodes[props.shakeTrigger.stopIndex];
    if (node) {
      node.shakeTimer = 0.5;
    }
  }, [props.shakeTrigger]);

  return (
    <div
      ref={mountRef}
      className={`absolute inset-0 h-full w-full overflow-hidden bg-black ${
        props.isHidden ? "invisible pointer-events-none" : ""
      }`}
      aria-hidden={props.isHidden}
      aria-label={`Interactive 3D ${BIOMES[props.biome].label} lesson world`}
    />
  );
}
