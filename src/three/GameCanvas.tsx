import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ENEMIES, TOWERS } from '../game/data';
import { soundEngine } from '../game/audio';
import { getTowerStats, stepSimulation } from '../game/engine';
import type {
  GamePhase,
  LevelDefinition,
  SimulationState,
  TowerTypeId,
} from '../game/types';
import {
  buildCitadelGate,
  buildEnemyModel,
  buildSpawnPortal,
  buildTowerModel,
  buildTreeModel,
  createSharedModelAssets,
} from './models';
import { createGameTexturePack } from './textures';

// Pre-allocated scratch math helpers (Zero-GC in render loop)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);
const _color = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

interface BeamSlot {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export interface HudSnapshot {
  gold: number;
  lives: number;
  maxLives: number;
  score: number;
  waveIndex: number;
  totalWaves: number;
  waveActive: boolean;
  waveName: string;
  isBossWave: boolean;
  activeBoss: {
    name: string;
    hp: number;
    maxHp: number;
    shielded: boolean;
  } | null;
  enemiesRemaining: number;
  selectedTowerUid: string | null;
  selectedPadId: string | null;
}

interface GameCanvasProps {
  simRef: React.MutableRefObject<SimulationState>;
  level: LevelDefinition;
  phase: GamePhase;
  simSpeed: 1 | 2;
  selectedShopTower: TowerTypeId | null;
  selectedTowerUid: string | null;
  selectedPadId: string | null;
  persistedTotals: {
    totalKills: number;
    totalBossesKilled: number;
    unlockedIds: string[];
  };
  onPadClick: (padId: string) => void;
  onTowerClick: (towerUid: string) => void;
  onBackgroundClick: () => void;
  onHudSync: (snapshot: HudSnapshot) => void;
  onOutcome: (outcome: 'victory' | 'defeat') => void;
  onAchievementsUnlocked: (ids: string[]) => void;
  syncVersion: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  simRef,
  level,
  phase,
  simSpeed,
  selectedShopTower,
  selectedTowerUid,
  selectedPadId,
  persistedTotals,
  onPadClick,
  onTowerClick,
  onBackgroundClick,
  onHudSync,
  onOutcome,
  onAchievementsUnlocked,
  syncVersion,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // Store latest props in refs so WebGL lifecycle never tears down on UI updates
  const propsRef = useRef({
    phase,
    simSpeed,
    selectedShopTower,
    selectedTowerUid,
    selectedPadId,
    persistedTotals,
    onPadClick,
    onTowerClick,
    onBackgroundClick,
    onHudSync,
    onOutcome,
    onAchievementsUnlocked,
  });
  propsRef.current = {
    phase,
    simSpeed,
    selectedShopTower,
    selectedTowerUid,
    selectedPadId,
    persistedTotals,
    onPadClick,
    onTowerClick,
    onBackgroundClick,
    onHudSync,
    onOutcome,
    onAchievementsUnlocked,
  };

  const levelRebuildRef = useRef<((lvl: LevelDefinition) => void) | null>(null);
  const syncTowersRef = useRef<(() => void) | null>(null);
  const cameraResetRef = useRef<(() => void) | null>(null);

  // Rebuild 3D level geometry when level changes
  useEffect(() => {
    levelRebuildRef.current?.(level);
  }, [level]);

  // Trigger tower mesh sync when React actions mutate towers (build/upgrade/sell)
  useEffect(() => {
    syncTowersRef.current?.();
  }, [syncVersion]);

  // Snap or reset camera target when entering playing from title
  useEffect(() => {
    if (phase === 'playing') {
      cameraResetRef.current?.();
    }
  }, [phase]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP)
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.5,
      180,
    );
    camera.position.set(0, 21, 21.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0.36;
    controls.maxPolarAngle = 1.14;
    controls.minDistance = 12;
    controls.maxDistance = 38;
    controls.target.set(0, 0, 1.2);

    // 3-point balanced studio lighting rig (1 shadow caster max)
    const hemiLight = new THREE.HemisphereLight(0xa8cde8, 0x3b3329, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d4, 2.0);
    keyLight.position.set(16, 26, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 70;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9bc4eb, 0.55);
    rimLight.position.set(-18, 12, -16);
    scene.add(rimLight);

    const clonedRoadTextures: THREE.Texture[] = [];
    const textures = createGameTexturePack(renderer, () => {
      for (const rt of clonedRoadTextures) {
        if (textures.roadMap.image) {
          rt.image = textures.roadMap.image;
          rt.needsUpdate = true;
        }
      }
    });
    const assets = createSharedModelAssets(textures, isSoftwareGl);

    // Dynamic containers
    const levelGroup = new THREE.Group();
    const towersGroup = new THREE.Group();
    const enemiesGroup = new THREE.Group();
    const projectilesGroup = new THREE.Group();
    const effectsGroup = new THREE.Group();
    scene.add(levelGroup, towersGroup, enemiesGroup, projectilesGroup, effectsGroup);

    // Interactive raycast targets
    let padHitboxes: THREE.Mesh[] = [];
    let towerHitboxes: THREE.Mesh[] = [];
    const padMeshes = new Map<string, THREE.Mesh>();
    let portalMeshRef: THREE.Group | null = null;

    // Selection / Range ring mesh
    const rangeRingGeo = new THREE.RingGeometry(0.95, 1.0, 48);
    const rangeRingMat = new THREE.MeshBasicMaterial({
      color: 0xe6b85c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const rangeRing = new THREE.Mesh(rangeRingGeo, rangeRingMat);
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.09;
    rangeRing.visible = false;
    scene.add(rangeRing);

    const padHighlightGeo = new THREE.RingGeometry(0.75, 0.96, 32);
    const padHighlightMat = new THREE.MeshBasicMaterial({
      color: 0xf4d27a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const padHighlight = new THREE.Mesh(padHighlightGeo, padHighlightMat);
    padHighlight.rotation.x = -Math.PI / 2;
    padHighlight.position.y = 0.08;
    padHighlight.visible = false;
    scene.add(padHighlight);

    // Pooled particles (160 instances, zero-GC)
    const MAX_PARTICLES = 160;
    const particleGeo = new THREE.DodecahedronGeometry(0.16, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particleInstanced = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
    particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    particleInstanced.frustumCulled = false;
    scene.add(particleInstanced);

    const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      color: new THREE.Color(0xffffff),
    }));
    let particleCursor = 0;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      _mat4.makeScale(0, 0, 0);
      particleInstanced.setMatrixAt(i, _mat4);
      particleInstanced.setColorAt(i, _color.setHex(0xffffff));
    }
    particleInstanced.instanceMatrix.needsUpdate = true;

    function spawnBurst(
      x: number,
      y: number,
      z: number,
      hexColor: string,
      count: number,
      speedScale: number,
      size = 1,
    ) {
      for (let i = 0; i < count; i++) {
        const slot = particles[particleCursor];
        particleCursor = (particleCursor + 1) % MAX_PARTICLES;
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.2 + Math.random() * 2.8) * speedScale;
        slot.active = true;
        slot.x = x;
        slot.y = y;
        slot.z = z;
        slot.vx = Math.cos(angle) * speed;
        slot.vy = (1.6 + Math.random() * 3.0) * speedScale;
        slot.vz = Math.sin(angle) * speed;
        slot.maxLife = 0.35 + Math.random() * 0.35;
        slot.life = slot.maxLife;
        slot.size = size * (0.7 + Math.random() * 0.6);
        slot.color.set(hexColor);
      }
    }

    // Pooled beam/lightning visual segments
    const beams: BeamSlot[] = [];
    const beamGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 6);
    beamGeo.rotateX(Math.PI / 2);

    function spawnBeam(
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      hexColor: string,
      thickness: number,
      duration: number,
    ) {
      const mat = new THREE.MeshBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(beamGeo, mat);
      _v3A.set(x1, y1, z1);
      _v3B.set(x2, y2, z2);
      const dist = _v3A.distanceTo(_v3B);
      mesh.position.copy(_v3A).lerp(_v3B, 0.5);
      mesh.lookAt(_v3B);
      mesh.scale.set(thickness, thickness, Math.max(0.1, dist));
      effectsGroup.add(mesh);
      beams.push({ mesh, life: duration, maxLife: duration });
    }

    // Visual caches for towers, enemies, projectiles
    const towerVisuals = new Map<
      string,
      { group: THREE.Group; tier: number; hitbox: THREE.Mesh }
    >();
    const enemyVisuals = new Map<
      string,
      {
        group: THREE.Group;
        hpFill: THREE.Mesh;
        hpGroup: THREE.Group;
        shieldBubble?: THREE.Mesh;
      }
    >();
    const projectileVisuals = new Map<string, THREE.Mesh>();

    const sharedProjGeos = {
      bolt: new THREE.ConeGeometry(0.09, 0.45, 6),
      shell: new THREE.SphereGeometry(0.22, 10, 8),
      frost: new THREE.OctahedronGeometry(0.18, 0),
    };
    sharedProjGeos.bolt.rotateX(Math.PI / 2);

    const hpBgGeo = new THREE.PlaneGeometry(1.1, 0.14);
    const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x111417, side: THREE.DoubleSide });
    const hpFillGeo = new THREE.PlaneGeometry(1.04, 0.09);

    function clearGroup(grp: THREE.Group) {
      while (grp.children.length > 0) {
        grp.remove(grp.children[0]);
      }
    }

    function rebuildLevel(lvl: LevelDefinition) {
      clearGroup(levelGroup);
      clearGroup(towersGroup);
      clearGroup(enemiesGroup);
      clearGroup(projectilesGroup);
      towerVisuals.clear();
      enemyVisuals.clear();
      projectileVisuals.clear();
      padHitboxes = [];
      towerHitboxes = [];
      padMeshes.clear();

      const isObsidian = lvl.biome === 'obsidian';
      const fogColor = isObsidian ? 0x261f22 : 0x7b96a6;
      scene.background = new THREE.Color(fogColor);
      scene.fog = new THREE.FogExp2(fogColor, 0.0125);

      hemiLight.color.setHex(isObsidian ? 0xd99b82 : 0xa8cde8);
      hemiLight.groundColor.setHex(isObsidian ? 0x241d20 : 0x3b3329);
      keyLight.color.setHex(isObsidian ? 0xffd2b3 : 0xfff1d4);

      // Extended outer terrain plane so world never ends in a void
      const groundGeo = new THREE.PlaneGeometry(150, 150, 1, 1);
      const groundMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: isObsidian ? textures.obsidianGroundMap : textures.grassMap,
        roughness: 0.92,
        metalness: 0.02,
      });
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      levelGroup.add(ground);

      // Subtle elevated playfield plateau border
      const arenaTrimGeo = new THREE.RingGeometry(18.5, 19.2, 4);
      const arenaTrim = new THREE.Mesh(arenaTrimGeo, assets.darkStoneMat);
      arenaTrim.rotation.x = -Math.PI / 2;
      arenaTrim.rotation.z = Math.PI / 4;
      arenaTrim.position.y = 0.01;
      // Cobblestone road segments at y = 0.03
      const roadWidth = 1.75;
      for (let i = 0; i < lvl.waypoints.length - 1; i++) {
        const a = lvl.waypoints[i];
        const b = lvl.waypoints[i + 1];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const angle = Math.atan2(b.x - a.x, b.z - a.z);

        const segTex = textures.roadMap.clone();
        if (segTex.image) {
          segTex.needsUpdate = true;
        }
        segTex.repeat.set(1, Math.max(1, Math.round(len / 1.8)));
        clonedRoadTextures.push(segTex);

        const roadMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: segTex,
          bumpMap: textures.stoneBump,
          bumpScale: 0.03,
          roughness: 0.88,
          metalness: 0.04,
        });

        const seg = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.06, len + roadWidth * 0.7), roadMat);
        seg.position.set((a.x + b.x) / 2, 0.03, (a.z + b.z) / 2);
        seg.rotation.y = angle;
        seg.receiveShadow = true;
        levelGroup.add(seg);
      }

      // Build pads at y = 0.05
      const padGeo = new THREE.CylinderGeometry(0.95, 1.04, 0.08, 8);
      const padDecalGeo = new THREE.PlaneGeometry(1.75, 1.75);
      const padDecalMat = new THREE.MeshBasicMaterial({
        map: textures.padDecal,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const hitboxGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.6, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });

      for (const pad of lvl.buildPads) {
        const baseMesh = new THREE.Mesh(padGeo, assets.darkStoneMat);
        baseMesh.position.set(pad.x, 0.04, pad.z);
        baseMesh.receiveShadow = true;
        levelGroup.add(baseMesh);

        const decal = new THREE.Mesh(padDecalGeo, padDecalMat);
        decal.rotation.x = -Math.PI / 2;
        decal.position.set(pad.x, 0.085, pad.z);
        levelGroup.add(decal);

        const hit = new THREE.Mesh(hitboxGeo, hitboxMat);
        hit.position.set(pad.x, 0.3, pad.z);
        hit.userData.padId = pad.id;
        levelGroup.add(hit);
        padHitboxes.push(hit);
        padMeshes.set(pad.id, baseMesh);
      }

      // Spawn Portal at first waypoint & Citadel Gate at last waypoint
      const firstWp = lvl.waypoints[0];
      const secondWp = lvl.waypoints[1] ?? firstWp;
      const portal = buildSpawnPortal(assets, isObsidian, !isSoftwareGl);
      portal.position.set(firstWp.x, 0, firstWp.z);
      portal.rotation.y = Math.atan2(secondWp.x - firstWp.x, secondWp.z - firstWp.z);
      levelGroup.add(portal);
      portalMeshRef = portal;

      const lastWp = lvl.waypoints[lvl.waypoints.length - 1];
      const prevWp = lvl.waypoints[lvl.waypoints.length - 2] ?? lastWp;
      const citadel = buildCitadelGate(assets, !isSoftwareGl);
      citadel.position.set(lastWp.x, 0, lastWp.z);
      citadel.rotation.y = Math.atan2(lastWp.x - prevWp.x, lastWp.z - prevWp.z);
      levelGroup.add(citadel);

      // Perimeter trees & natural granite rocks for outdoor framing
      const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
      const rockMat = isObsidian ? assets.darkStoneMat : assets.rockMat;
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2;
        const radius = 19.5 + (i % 4) * 3.2;
        const px = Math.cos(angle) * radius * 1.15;
        const pz = Math.sin(angle) * radius * 0.85;
        if (i % 3 === 0) {
          const rock = new THREE.Mesh(rockGeo, rockMat);
          const s = 0.8 + (i % 5) * 0.35;
          rock.scale.set(s * 1.2, s * 0.75, s);
          rock.position.set(px, s * 0.3, pz);
          rock.rotation.y = i * 1.1;
          rock.castShadow = !isSoftwareGl;
          rock.receiveShadow = true;
          levelGroup.add(rock);
        } else {
          const tree = buildTreeModel(assets, isObsidian, !isSoftwareGl);
          const s = 0.85 + (i % 4) * 0.22;
          tree.scale.setScalar(s);
          tree.position.set(px, 0, pz);
          tree.rotation.y = i * 0.7;
          levelGroup.add(tree);
        }
      }
      void arenaTrim;
    }

    function syncTowers() {
      const sim = simRef.current;
      const activeUids = new Set(sim.towers.map((t) => t.uid));

      // Remove sold/reset towers
      for (const [uid, entry] of towerVisuals.entries()) {
        if (!activeUids.has(uid)) {
          towersGroup.remove(entry.group);
          const hbIdx = towerHitboxes.indexOf(entry.hitbox);
          if (hbIdx !== -1) towerHitboxes.splice(hbIdx, 1);
          towerVisuals.delete(uid);
        }
      }

      // Add or upgrade towers
      for (const tower of sim.towers) {
        const existing = towerVisuals.get(tower.uid);
        if (!existing || existing.tier !== tower.tier) {
          if (existing) {
            towersGroup.remove(existing.group);
            const hbIdx = towerHitboxes.indexOf(existing.hitbox);
            if (hbIdx !== -1) towerHitboxes.splice(hbIdx, 1);
          }
          const model = buildTowerModel(tower.typeId, tower.tier, assets, !isSoftwareGl);
          model.position.set(tower.x, 0.08, tower.z);

          const hitbox = new THREE.Mesh(
            new THREE.CylinderGeometry(1.0, 1.0, 2.2, 8),
            new THREE.MeshBasicMaterial({ visible: false }),
          );
          hitbox.position.y = 1.1;
          hitbox.userData.towerUid = tower.uid;
          model.add(hitbox);

          towersGroup.add(model);
          towerHitboxes.push(hitbox);
          towerVisuals.set(tower.uid, { group: model, tier: tower.tier, hitbox });
        }
      }
    }

    levelRebuildRef.current = rebuildLevel;
    syncTowersRef.current = syncTowers;
    cameraResetRef.current = () => {
      camera.position.set(0, 21, 21.5);
      controls.target.set(0, 0, 1.2);
      controls.update();
    };

    rebuildLevel(level);
    syncTowers();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting & input handling
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredPadId: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.phase !== 'playing') {
        hoveredPadId = null;
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheck < 40) return;
      lastHoverCheck = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(padHitboxes, false);
      if (hits.length > 0) {
        hoveredPadId = hits[0].object.userData.padId as string;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        const towerHits = raycaster.intersectObjects(towerHitboxes, false);
        renderer.domElement.style.cursor = towerHits.length > 0 ? 'pointer' : 'grab';
        hoveredPadId = null;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (propsRef.current.phase !== 'playing') return;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 7 || e.button !== 0) return;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      const towerHits = raycaster.intersectObjects(towerHitboxes, false);
      if (towerHits.length > 0) {
        const uid = towerHits[0].object.userData.towerUid as string;
        propsRef.current.onTowerClick(uid);
        return;
      }

      const padHits = raycaster.intersectObjects(padHitboxes, false);
      if (padHits.length > 0) {
        const padId = padHits[0].object.userData.padId as string;
        propsRef.current.onPadClick(padId);
        return;
      }

      propsRef.current.onBackgroundClick();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WASD / Arrow camera pan keys
    const keysHeld = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      keysHeld.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
    };
    const onWindowBlur = () => keysHeld.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // ResizeObserver for crisp layout adaptation
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Game loop + software WebGL pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let titleOrbitAngle = 0.45;
    let lastReportedOutcome: 'ongoing' | 'victory' | 'defeat' = 'ongoing';

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function syncVisualEntities(dt: number, sim: SimulationState) {
      // 1. Towers animation (aiming, recoil, crystal rotation, build pop)
      for (const tower of sim.towers) {
        const entry = towerVisuals.get(tower.uid);
        if (!entry) continue;

        const scaleBounce = tower.buildAnim > 0 ? 1 + Math.sin(tower.buildAnim * Math.PI) * 0.16 : 1;
        entry.group.scale.set(scaleBounce, scaleBounce, scaleBounce);

        const turret = entry.group.userData.turret as THREE.Group | undefined;
        if (turret) {
          turret.rotation.y = tower.aimAngle;
          const recoilOffset = tower.recoilTimer > 0 ? -tower.recoilTimer * 0.7 : 0;
          turret.position.z = Math.sin(tower.aimAngle) * recoilOffset;
          turret.position.x = Math.cos(tower.aimAngle) * recoilOffset;
        }
        const crystal = entry.group.userData.crystal as THREE.Group | undefined;
        if (crystal) {
          crystal.rotation.y += dt * 1.6;
        }
      }

      // 2. Enemies sync
      const liveEnemyUids = new Set(sim.enemies.map((e) => e.uid));
      for (const [uid, vis] of enemyVisuals.entries()) {
        if (!liveEnemyUids.has(uid)) {
          enemiesGroup.remove(vis.group);
          enemyVisuals.delete(uid);
        }
      }

      for (const enemy of sim.enemies) {
        let vis = enemyVisuals.get(enemy.uid);
        if (!vis) {
          const model = buildEnemyModel(enemy.typeId, assets, !isSoftwareGl);
          const def = ENEMIES[enemy.typeId];
          model.scale.setScalar(def.scale);

          const hpGroup = new THREE.Group();
          hpGroup.position.y = enemy.isBoss ? 2.85 : 1.55;
          const bg = new THREE.Mesh(hpBgGeo, hpBgMat);
          const fillMat = new THREE.MeshBasicMaterial({
            color: enemy.isBoss ? 0xf59e0b : 0x4ade80,
            side: THREE.DoubleSide,
          });
          const fill = new THREE.Mesh(hpFillGeo, fillMat);
          fill.position.z = 0.01;
          hpGroup.add(bg, fill);
          model.add(hpGroup);

          enemiesGroup.add(model);
          vis = {
            group: model,
            hpFill: fill,
            hpGroup,
            shieldBubble: model.userData.shieldBubble as THREE.Mesh | undefined,
          };
          enemyVisuals.set(enemy.uid, vis);
        }

        vis.group.position.set(enemy.x, enemy.y, enemy.z);

        const body = vis.group.userData.body as THREE.Group | undefined;
        if (body) {
          body.rotation.y = enemy.facingAngle;
          if (enemy.dead) {
            const p = Math.min(1, 1 - enemy.deathTimer / (enemy.isBoss ? 0.65 : 0.35));
            body.rotation.x = p * 1.45;
            vis.group.scale.setScalar(ENEMIES[enemy.typeId].scale * Math.max(0.15, 1 - p * 0.7));
          } else {
            body.position.y = Math.abs(Math.sin(enemy.walkPhase)) * 0.09;
            body.rotation.z = Math.sin(enemy.walkPhase) * 0.06;
          }

          // Wing flap for drake, halo spin for Overlord
          const wingL = vis.group.userData.wingL as THREE.Mesh | undefined;
          const wingR = vis.group.userData.wingR as THREE.Mesh | undefined;
          if (wingL && wingR) {
            const flap = Math.sin(sim.elapsedSeconds * 12 + enemy.walkPhase) * 0.45;
            wingL.rotation.z = 0.25 + flap;
            wingR.rotation.z = -0.25 - flap;
          }
          const halo = vis.group.userData.halo as THREE.Mesh | undefined;
          if (halo) {
            halo.rotation.z += dt * 1.4;
          }
        }

        if (vis.shieldBubble) {
          vis.shieldBubble.visible = enemy.shieldActiveTimer > 0;
          if (vis.shieldBubble.visible) {
            vis.shieldBubble.rotation.y += dt * 1.5;
          }
        }

        // Hit flash & Slow tint
        vis.hpGroup.visible = !enemy.dead;
        vis.hpGroup.quaternion.copy(camera.quaternion);
        const hpRatio = Math.max(0.01, enemy.hp / enemy.maxHp);
        vis.hpFill.scale.x = hpRatio;
        vis.hpFill.position.x = -(1 - hpRatio) * 0.52;
        const fillMat = vis.hpFill.material as THREE.MeshBasicMaterial;
        if (enemy.slowTimer > 0) {
          fillMat.color.setHex(0x60a5fa);
        } else if (enemy.isBoss) {
          fillMat.color.setHex(0xf59e0b);
        } else {
          fillMat.color.setHex(hpRatio > 0.5 ? 0x4ade80 : hpRatio > 0.25 ? 0xfacc15 : 0xef4444);
        }
      }

      // 3. Projectiles sync
      const liveProjUids = new Set(sim.projectiles.map((p) => p.uid));
      for (const [uid, mesh] of projectileVisuals.entries()) {
        if (!liveProjUids.has(uid)) {
          projectilesGroup.remove(mesh);
          projectileVisuals.delete(uid);
        }
      }

      for (const proj of sim.projectiles) {
        let mesh = projectileVisuals.get(proj.uid);
        if (!mesh) {
          const geo =
            proj.type === 'shell'
              ? sharedProjGeos.shell
              : proj.type === 'frost'
                ? sharedProjGeos.frost
                : sharedProjGeos.bolt;
          const mat = new THREE.MeshStandardMaterial({
            color: proj.color,
            emissive: proj.color,
            emissiveIntensity: 0.65,
            roughness: 0.25,
          });
          mesh = new THREE.Mesh(geo, mat);
          projectilesGroup.add(mesh);
          projectileVisuals.set(proj.uid, mesh);
        }
        mesh.position.set(proj.x, proj.y, proj.z);
        _v3A.set(proj.targetX, proj.targetY, proj.targetZ);
        mesh.lookAt(_v3A);
      }

      // 4. Consume visual effect events (bursts, beams, sounds)
      while (sim.effects.length > 0) {
        const ev = sim.effects.shift()!;
        switch (ev.type) {
          case 'tower_build':
            soundEngine.playBuild();
            spawnBurst(ev.x, ev.y + 0.5, ev.z, ev.color, 12, 0.9, 1.0);
            break;
          case 'tower_upgrade':
            soundEngine.playUpgrade();
            spawnBurst(ev.x, ev.y + 0.5, ev.z, '#f4d27a', 18, 1.15, 1.1);
            break;
          case 'muzzle': {
            const pType =
              ev.color === TOWERS.mortar.accentColor
                ? 'shell'
                : ev.color === TOWERS.frost.accentColor
                  ? 'frost'
                  : ev.color === TOWERS.tesla.accentColor
                    ? 'lightning'
                    : ev.color === TOWERS.rail.accentColor
                      ? 'beam'
                      : 'bolt';
            soundEngine.playShot(pType);
            spawnBurst(ev.x, ev.y, ev.z, ev.color, 3, 0.6, 0.6);
            break;
          }
          case 'hit':
            spawnBurst(ev.x, ev.y, ev.z, ev.color, 5, 0.75, 0.7);
            break;
          case 'explosion':
            soundEngine.playExplosion();
            spawnBurst(ev.x, ev.y, ev.z, '#ff7833', 20, 1.6, 1.3);
            break;
          case 'lightning':
            if (ev.toX !== undefined && ev.toY !== undefined && ev.toZ !== undefined) {
              spawnBeam(ev.x, ev.y, ev.z, ev.toX, ev.toY, ev.toZ, '#6ef2d6', 1.1, 0.14);
            }
            break;
          case 'beam':
            if (ev.toX !== undefined && ev.toY !== undefined && ev.toZ !== undefined) {
              spawnBeam(ev.x, ev.y, ev.z, ev.toX, ev.toY, ev.toZ, '#ffe066', 1.8, 0.18);
            }
            break;
          case 'kill':
            spawnBurst(ev.x, ev.y, ev.z, ev.color, ev.heavy ? 26 : 12, ev.heavy ? 1.7 : 1.0, ev.heavy ? 1.4 : 0.9);
            break;
          case 'boss_spawn':
            soundEngine.playBossHorn();
            spawnBurst(ev.x, ev.y, ev.z, ev.color, 28, 1.8, 1.5);
            break;
          case 'boss_shield':
            spawnBurst(ev.x, ev.y, ev.z, '#5ec8ff', 14, 1.1, 1.0);
            break;
          case 'leak':
            spawnBurst(ev.x, ev.y, ev.z, '#ef4444', 14, 1.2, 1.0);
            break;
        }
      }

      // 5. Update pooled particles
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          _mat4.makeScale(0, 0, 0);
          particleInstanced.setMatrixAt(i, _mat4);
          continue;
        }
        p.vy -= 9.5 * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.05, p.y + p.vy * dt);
        p.z += p.vz * dt;
        const s = p.size * (p.life / p.maxLife);
        _v3A.set(p.x, p.y, p.z);
        _scale.set(s, s, s);
        _quat.identity();
        _mat4.compose(_v3A, _quat, _scale);
        particleInstanced.setMatrixAt(i, _mat4);
        particleInstanced.setColorAt(i, p.color);
      }
      particleInstanced.instanceMatrix.needsUpdate = true;
      if (particleInstanced.instanceColor) particleInstanced.instanceColor.needsUpdate = true;

      // 6. Update beams
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        b.life -= dt;
        if (b.life <= 0) {
          effectsGroup.remove(b.mesh);
          (b.mesh.material as THREE.Material).dispose();
          beams.splice(i, 1);
        } else {
          (b.mesh.material as THREE.MeshBasicMaterial).opacity = b.life / b.maxLife;
        }
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const {
        phase: curPhase,
        simSpeed: curSpeed,
        selectedShopTower: shopId,
        selectedTowerUid: selTowerUid,
        selectedPadId: selPadId,
        persistedTotals: totals,
      } = propsRef.current;

      const sim = simRef.current;

      // Spin portal ring gently in all phases
      if (portalMeshRef?.userData.portalRing) {
        (portalMeshRef.userData.portalRing as THREE.Mesh).rotation.z += rawDt * 1.1;
      }

      if (curPhase === 'title') {
        // Live world camera flyover on Title screen
        titleOrbitAngle += rawDt * 0.14;
        const desiredX = Math.sin(titleOrbitAngle) * 23;
        const desiredZ = Math.cos(titleOrbitAngle) * 22;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredX, 3, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 17.5, 3, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredZ, 3, rawDt);
        camera.lookAt(0, 0.5, 0);
        rangeRing.visible = false;
        padHighlight.visible = false;
      } else {
        // Gameplay WASD/Arrow camera panning
        if (curPhase === 'playing') {
          const panSpeed = 14 * rawDt;
          let panX = 0;
          let panZ = 0;
          if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) panX -= panSpeed;
          if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) panX += panSpeed;
          if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) panZ -= panSpeed;
          if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) panZ += panSpeed;
          if (panX !== 0 || panZ !== 0) {
            camera.position.x = THREE.MathUtils.clamp(camera.position.x + panX, -14, 14);
            camera.position.z = THREE.MathUtils.clamp(camera.position.z + panZ, -8, 28);
            controls.target.x = THREE.MathUtils.clamp(controls.target.x + panX, -11, 11);
            controls.target.z = THREE.MathUtils.clamp(controls.target.z + panZ, -8, 10);
          }

          // Advance gameplay simulation
          const steps = curSpeed === 2 ? 2 : 1;
          for (let s = 0; s < steps; s++) {
            const newly = stepSimulation(sim, rawDt, totals);
            if (newly.length > 0) {
              propsRef.current.onAchievementsUnlocked(newly);
            }
          }
          syncTowers();
          syncVisualEntities(rawDt * curSpeed, sim);

          if (sim.outcome !== 'ongoing' && lastReportedOutcome === 'ongoing') {
            lastReportedOutcome = sim.outcome;
            propsRef.current.onOutcome(sim.outcome);
          } else if (sim.outcome === 'ongoing') {
            lastReportedOutcome = 'ongoing';
          }
        } else {
          // Paused or Gameover: reset outcome tracker if restarted
          if (sim.outcome === 'ongoing') {
            lastReportedOutcome = 'ongoing';
          }
        }

        // Range ring & pad highlight feedback
        const selTower = selTowerUid ? sim.towers.find((t) => t.uid === selTowerUid) : null;
        if (selTower) {
          const stats = getTowerStats(selTower);
          rangeRing.visible = true;
          rangeRing.position.set(selTower.x, 0.09, selTower.z);
          rangeRing.scale.setScalar(stats.range);
          padHighlight.visible = true;
          padHighlight.position.set(selTower.x, 0.08, selTower.z);
        } else {
          const previewPadId = hoveredPadId ?? selPadId;
          const pad = previewPadId ? sim.level.buildPads.find((p) => p.id === previewPadId) : null;
          if (pad && !sim.towers.some((t) => t.padId === pad.id)) {
            padHighlight.visible = true;
            padHighlight.position.set(pad.x, 0.08, pad.z);
            if (shopId) {
              rangeRing.visible = true;
              rangeRing.position.set(pad.x, 0.09, pad.z);
              rangeRing.scale.setScalar(TOWERS[shopId].tiers[0].range);
            } else {
              rangeRing.visible = false;
            }
          } else {
            padHighlight.visible = false;
            rangeRing.visible = false;
          }
        }

        controls.update();

        // Subtle trauma camera shake
        if (sim.cameraTrauma > 0.01 && curPhase === 'playing') {
          const shake = sim.cameraTrauma * sim.cameraTrauma * 0.35;
          camera.position.x += (Math.random() - 0.5) * shake;
          camera.position.y += (Math.random() - 0.5) * shake;
        }
      }

      renderer.render(scene, camera);

      // Throttled HUD state sync (<= 10Hz)
      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        const boss = sim.enemies.find((e) => e.isBoss && !e.dead);
        const curWave = sim.level.waves[Math.min(sim.waveIndex, sim.level.waves.length - 1)];
        propsRef.current.onHudSync({
          gold: Math.round(sim.gold),
          lives: Math.round(sim.lives),
          maxLives: sim.maxLives,
          score: Math.round(sim.score),
          waveIndex: sim.waveIndex,
          totalWaves: sim.level.waves.length,
          waveActive: sim.waveActive,
          waveName: curWave?.name ?? '',
          isBossWave: Boolean(curWave?.isBossWave),
          activeBoss: boss
            ? {
                name: boss.name,
                hp: Math.round(boss.hp),
                maxHp: boss.maxHp,
                shielded: boss.shieldActiveTimer > 0,
              }
            : null,
          enemiesRemaining: sim.enemies.length + sim.spawnQueue.length,
          selectedTowerUid: propsRef.current.selectedTowerUid,
          selectedPadId: propsRef.current.selectedPadId,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      controls.dispose();
      rangeRingGeo.dispose();
      rangeRingMat.dispose();
      padHighlightGeo.dispose();
      padHighlightMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      beamGeo.dispose();
      sharedProjGeos.bolt.dispose();
      sharedProjGeos.shell.dispose();
      sharedProjGeos.frost.dispose();
      hpBgGeo.dispose();
      hpBgMat.dispose();
      hpFillGeo.dispose();
      assets.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Mount WebGLRenderer once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="game-canvas-container"
      className="fixed inset-0 w-full h-full overflow-hidden"
    />
  );
};
