import * as THREE from 'three';
import type { EnemyTypeId, TowerTypeId } from '../game/types';
import type { GameTexturePack } from './textures';

export interface SharedModelAssets {
  stoneMat: THREE.MeshStandardMaterial;
  darkStoneMat: THREE.MeshStandardMaterial;
  rockMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshPhysicalMaterial;
  copperMat: THREE.MeshStandardMaterial;
  frostMat: THREE.MeshPhysicalMaterial;
  emberMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  contactShadowGeo: THREE.PlaneGeometry;
  dispose: () => void;
}

export function createSharedModelAssets(
  textures: GameTexturePack,
  isSoftwareGl: boolean,
): SharedModelAssets {
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.04,
    roughness: 0.85,
    metalness: 0.05,
  });

  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d45,
    bumpMap: textures.stoneBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.1,
  });

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c6369,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
    roughness: 0.92,
    metalness: 0.04,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodMap,
    roughness: 0.78,
    metalness: 0.04,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x6c7582,
    roughnessMap: textures.metalRoughness,
    roughness: 0.38,
    metalness: 0.84,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3b454,
    roughness: 0.24,
    metalness: 0.92,
    clearcoat: 0.35,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc97340,
    roughnessMap: textures.metalRoughness,
    roughness: 0.32,
    metalness: 0.88,
  });

  const frostMat = new THREE.MeshPhysicalMaterial({
    color: 0x72d6ff,
    emissive: 0x165b80,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.75,
    transparent: true,
    opacity: isSoftwareGl ? 0.78 : 0.96,
    clearcoat: 1.0,
    ior: 1.55,
  });

  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff5a2a,
    emissive: 0xff3b0a,
    emissiveIntensity: 0.9,
    roughness: 0.3,
    metalness: 0.15,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const contactShadowGeo = new THREE.PlaneGeometry(1.4, 1.4);

  return {
    stoneMat,
    darkStoneMat,
    rockMat,
    woodMat,
    ironMat,
    goldMat,
    copperMat,
    frostMat,
    emberMat,
    contactShadowMat,
    contactShadowGeo,
    dispose: () => {
      stoneMat.dispose();
      darkStoneMat.dispose();
      rockMat.dispose();
      woodMat.dispose();
      ironMat.dispose();
      goldMat.dispose();
      copperMat.dispose();
      frostMat.dispose();
      emberMat.dispose();
      contactShadowMat.dispose();
      contactShadowGeo.dispose();
    },
  };
}

function addShadows(root: THREE.Object3D, castShadow: boolean) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
    }
  });
}

/**
 * Composite 3–12 part Tower 3D model (bottom-center pivot at y = 0).
 * Stores `userData.turret` for aiming rotation and `userData.crystal` for animated spin.
 */
export function buildTowerModel(
  typeId: TowerTypeId,
  tier: 1 | 2 | 3,
  assets: SharedModelAssets,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  // Shared octagonal stone pedestal (primary silhouette base)
  const baseGeo = new THREE.CylinderGeometry(0.86, 0.98, 0.42, 8);
  const base = new THREE.Mesh(baseGeo, assets.stoneMat);
  base.position.y = 0.21;
  group.add(base);

  const trimGeo = new THREE.CylinderGeometry(0.76, 0.84, 0.14, 8);
  const trim = new THREE.Mesh(trimGeo, tier === 3 ? assets.goldMat : assets.darkStoneMat);
  trim.position.y = 0.49;
  group.add(trim);

  // Tier ring pillars around base for Tier 2 & 3
  if (tier >= 2) {
    const pillarGeo = new THREE.BoxGeometry(0.16, 0.55, 0.16);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const pillar = new THREE.Mesh(pillarGeo, tier === 3 ? assets.goldMat : assets.ironMat);
      pillar.position.set(Math.cos(a) * 0.72, 0.55, Math.sin(a) * 0.72);
      group.add(pillar);
    }
  }

  const turret = new THREE.Group();
  turret.position.y = 1.28 + (tier - 1) * 0.16;
  group.userData.turret = turret;

  if (typeId === 'crossbow') {
    // Timber & stone watchtower shaft
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.68, 0.78 + (tier - 1) * 0.16, 8),
      assets.stoneMat,
    );
    shaft.position.y = 0.94 + (tier - 1) * 0.08;
    group.add(shaft);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.62, 0.16, 8), assets.woodMat);
    deck.position.y = 1.32 + (tier - 1) * 0.16;
    group.add(deck);

    // Turret: crossbow carriage + limbs + bolt
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.88), assets.woodMat);
    carriage.position.set(0, 0.14, 0.08);
    turret.add(carriage);

    const bowArmL = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.09, 0.1),
      tier >= 2 ? assets.ironMat : assets.woodMat,
    );
    bowArmL.position.set(-0.28, 0.18, 0.34);
    bowArmL.rotation.y = 0.28;
    turret.add(bowArmL);

    const bowArmR = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.09, 0.1),
      tier >= 2 ? assets.ironMat : assets.woodMat,
    );
    bowArmR.position.set(0.28, 0.18, 0.34);
    bowArmR.rotation.y = -0.28;
    turret.add(bowArmR);

    const bolt = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.45, 6),
      tier === 3 ? assets.goldMat : assets.ironMat,
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0, 0.24, 0.42);
    turret.add(bolt);

    if (tier === 3) {
      const twinArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.1), assets.goldMat);
      twinArm.position.set(0, 0.28, 0.24);
      turret.add(twinArm);
    }

    turret.position.y = 1.42 + (tier - 1) * 0.16;
    group.add(turret);
  } else if (typeId === 'mortar') {
    const bunker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.76, 0.65 + (tier - 1) * 0.14, 8),
      assets.darkStoneMat,
    );
    bunker.position.y = 0.86;
    group.add(bunker);

    // Stacked cannonballs accent
    const ballGeo = new THREE.SphereGeometry(0.11, 10, 8);
    for (let b = 0; b < 3; b++) {
      const ball = new THREE.Mesh(ballGeo, assets.ironMat);
      ball.position.set(-0.55 + b * 0.18, 0.62, 0.58);
      group.add(ball);
    }

    // Lathe mortar barrel
    const points = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.26, 0.0),
      new THREE.Vector2(0.28, 0.25),
      new THREE.Vector2(0.22, 0.68),
      new THREE.Vector2(0.27, 0.74),
      new THREE.Vector2(0.16, 0.74),
    ];
    const barrelGeo = new THREE.LatheGeometry(points, 14);
    const barrel = new THREE.Mesh(barrelGeo, assets.ironMat);
    barrel.rotation.x = Math.PI / 4;
    barrel.position.set(0, 0.12, -0.05);
    turret.add(barrel);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.04, 8, 16),
      tier >= 2 ? assets.goldMat : assets.copperMat,
    );
    band.rotation.x = Math.PI / 4 + Math.PI / 2;
    band.position.set(0, 0.34, 0.17);
    turret.add(band);

    if (tier >= 2) {
      const cradleL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.45), assets.copperMat);
      cradleL.position.set(-0.28, 0.12, 0);
      turret.add(cradleL);
      const cradleR = cradleL.clone();
      cradleR.position.x = 0.28;
      turret.add(cradleR);
    }

    turret.position.y = 1.18 + (tier - 1) * 0.14;
    group.add(turret);
  } else if (typeId === 'frost') {
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.62, 0.85, 6),
      assets.darkStoneMat,
    );
    plinth.position.y = 0.96;
    group.add(plinth);

    // 3 obsidian claws
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.65, 5), assets.ironMat);
      claw.position.set(Math.cos(angle) * 0.44, 1.48, Math.sin(angle) * 0.44);
      claw.rotation.z = Math.cos(angle) * 0.32;
      claw.rotation.x = -Math.sin(angle) * 0.32;
      group.add(claw);
    }

    // Floating crystal spire
    const crystalGroup = new THREE.Group();
    crystalGroup.position.y = 1.92 + (tier - 1) * 0.16;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36 + (tier - 1) * 0.06, 0),
      assets.frostMat,
    );
    crystal.scale.set(0.85, 1.45, 0.85);
    crystalGroup.add(crystal);

    if (tier >= 2) {
      const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
      for (let s = 0; s < tier + 1; s++) {
        const a = (s * Math.PI * 2) / (tier + 1);
        const shard = new THREE.Mesh(shardGeo, assets.frostMat);
        shard.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
        crystalGroup.add(shard);
      }
    }

    if (tier === 3) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.035, 8, 24), assets.goldMat);
      halo.rotation.x = Math.PI / 2;
      crystalGroup.add(halo);
    }

    group.userData.crystal = crystalGroup;
    group.add(crystalGroup);
  } else if (typeId === 'tesla') {
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.46, 0.95 + (tier - 1) * 0.16, 12),
      assets.copperMat,
    );
    core.position.y = 1.02 + (tier - 1) * 0.08;
    group.add(core);

    // Ceramic insulator rings
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.38 - r * 0.03, 0.06, 8, 16),
        assets.stoneMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.85 + r * 0.25;
      group.add(ring);
    }

    const crownGroup = new THREE.Group();
    crownGroup.position.y = 1.68 + (tier - 1) * 0.18;
    const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 10, 20), assets.copperMat);
    toroid.rotation.x = Math.PI / 2;
    crownGroup.add(toroid);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x70ffe0,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.2,
      roughness: 0.15,
      metalness: 0.2,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2 + tier * 0.03, 12, 10), orbMat);
    orb.position.y = 0.2;
    crownGroup.add(orb);

    if (tier >= 2) {
      for (let p = 0; p < tier + 1; p++) {
        const a = (p * Math.PI * 2) / (tier + 1);
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.36, 6), assets.goldMat);
        prong.position.set(Math.cos(a) * 0.48, 0.18, Math.sin(a) * 0.48);
        crownGroup.add(prong);
      }
    }

    group.userData.crystal = crownGroup;
    group.add(crownGroup);
  } else {
    // Solar Rail / Beam turret
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.62, 0.92 + (tier - 1) * 0.14, 8),
      assets.stoneMat,
    );
    column.position.y = 1.0 + (tier - 1) * 0.07;
    group.add(column);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.56, 0.14, 12), assets.goldMat);
    ring.position.y = 1.48 + (tier - 1) * 0.14;
    group.add(ring);

    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.05), assets.ironMat);
    railL.position.set(-0.16, 0.18, 0.22);
    turret.add(railL);

    const railR = railL.clone();
    railR.position.x = 0.16;
    turret.add(railR);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xffe27a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
      roughness: 0.15,
      metalness: 0.3,
    });
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), lensMat);
    lens.position.set(0, 0.2, 0.05);
    turret.add(lens);

    if (tier >= 2) {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.26), assets.goldMat);
      crest.position.set(0, 0.32, -0.15);
      turret.add(crest);
    }
    if (tier === 3) {
      const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), assets.goldMat);
      focusRing.position.set(0, 0.18, 0.62);
      turret.add(focusRing);
    }

    turret.position.y = 1.56 + (tier - 1) * 0.14;
    group.add(turret);
  }

  addShadows(group, castShadow);
  return group;
}

/**
 * Composite 3–12 part Enemy & Boss 3D models (bottom-center pivot at y = 0).
 */
export function buildEnemyModel(
  typeId: EnemyTypeId,
  assets: SharedModelAssets,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();

  // Contact shadow disc grounded at y = 0.02
  const shadowDisc = new THREE.Mesh(assets.contactShadowGeo, assets.contactShadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  const shadowScale =
    typeId === 'boss_overlord'
      ? 2.1
      : typeId === 'boss_colossus'
        ? 1.9
        : typeId === 'ironclad'
          ? 1.1
          : 0.85;
  shadowDisc.scale.set(shadowScale, shadowScale, 1);
  group.add(shadowDisc);

  const bodyGroup = new THREE.Group();
  group.userData.body = bodyGroup;

  if (typeId === 'scout') {
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x9c5533,
      roughness: 0.78,
      metalness: 0.05,
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x4b593a,
      roughness: 0.86,
      metalness: 0.02,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.56, 8), leatherMat);
    torso.position.y = 0.42;
    bodyGroup.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), cloakMat);
    head.position.y = 0.82;
    bodyGroup.add(head);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 7), cloakMat);
    hood.position.set(0, 0.94, -0.04);
    hood.rotation.x = -0.25;
    bodyGroup.add(hood);

    const dagger = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.34, 4), assets.ironMat);
    dagger.rotation.x = Math.PI / 2;
    dagger.position.set(0.24, 0.48, 0.2);
    bodyGroup.add(dagger);
  } else if (typeId === 'footman') {
    const tunicMat = new THREE.MeshStandardMaterial({
      color: 0x733a3a,
      roughness: 0.75,
      metalness: 0.1,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.3), assets.ironMat);
    torso.position.y = 0.52;
    bodyGroup.add(torso);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.24, 8), tunicMat);
    skirt.position.y = 0.22;
    bodyGroup.add(skirt);

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.26, 8), assets.ironMat);
    helm.position.y = 0.96;
    bodyGroup.add(helm);

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.38), assets.woodMat);
    shield.position.set(-0.28, 0.54, 0.12);
    bodyGroup.add(shield);

    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.08), assets.ironMat);
    sword.position.set(0.29, 0.66, 0.18);
    sword.rotation.x = 0.5;
    bodyGroup.add(sword);
  } else if (typeId === 'ironclad') {
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x4e5766,
      roughness: 0.35,
      metalness: 0.85,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.48), armorMat);
    torso.position.y = 0.68;
    bodyGroup.add(torso);

    const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), assets.goldMat);
    pauldronL.position.set(-0.4, 0.98, 0);
    bodyGroup.add(pauldronL);
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.4;
    bodyGroup.add(pauldronR);

    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), armorMat);
    helm.position.y = 1.24;
    bodyGroup.add(helm);

    const towerShield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.52), assets.darkStoneMat);
    towerShield.position.set(-0.42, 0.62, 0.22);
    bodyGroup.add(towerShield);

    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.44), assets.ironMat);
    hammer.position.set(0.45, 0.86, 0.28);
    bodyGroup.add(hammer);
  } else if (typeId === 'shaman') {
    const robeMat = new THREE.MeshStandardMaterial({
      color: 0x2d6b4f,
      roughness: 0.82,
      metalness: 0.05,
    });
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x10b981,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.92, 8), robeMat);
    robe.position.y = 0.46;
    bodyGroup.add(robe);

    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.22), assets.woodMat);
    mask.position.y = 1.02;
    bodyGroup.add(mask);

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 6), assets.woodMat);
    staff.position.set(0.3, 0.65, 0.14);
    bodyGroup.add(staff);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), orbMat);
    orb.position.set(0.3, 1.28, 0.14);
    bodyGroup.add(orb);
  } else if (typeId === 'drake') {
    const scaleMat = new THREE.MeshStandardMaterial({
      color: 0xa83e4e,
      roughness: 0.52,
      metalness: 0.25,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x5c232d,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.92, 8), scaleMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.65;
    bodyGroup.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.34), scaleMat);
    head.position.set(0, 0.75, 0.52);
    bodyGroup.add(head);

    const wingGeo = new THREE.BoxGeometry(0.78, 0.04, 0.38);
    const wingL = new THREE.Mesh(wingGeo, wingMat);
    wingL.position.set(-0.48, 0.76, 0.05);
    wingL.rotation.z = 0.25;
    bodyGroup.add(wingL);

    const wingR = new THREE.Mesh(wingGeo, wingMat);
    wingR.position.set(0.48, 0.76, 0.05);
    wingR.rotation.z = -0.25;
    bodyGroup.add(wingR);

    group.userData.wingL = wingL;
    group.userData.wingR = wingR;
  } else if (typeId === 'boss_colossus') {
    // Towering Iron Colossus (Level 5 Boss)
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xb87635,
      roughnessMap: texturesDummyOrNull(assets),
      roughness: 0.34,
      metalness: 0.88,
    });
    const legGeo = new THREE.BoxGeometry(0.42, 0.85, 0.44);
    const legL = new THREE.Mesh(legGeo, assets.ironMat);
    legL.position.set(-0.42, 0.43, 0);
    bodyGroup.add(legL);
    const legR = legL.clone();
    legR.position.x = 0.42;
    bodyGroup.add(legR);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.25, 0.88), bronzeMat);
    chest.position.y = 1.45;
    bodyGroup.add(chest);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), assets.emberMat);
    core.position.set(0, 1.5, 0.46);
    bodyGroup.add(core);

    const pauldronGeo = new THREE.DodecahedronGeometry(0.44, 0);
    const pL = new THREE.Mesh(pauldronGeo, assets.goldMat);
    pL.position.set(-0.85, 1.98, 0);
    bodyGroup.add(pL);
    const pR = pL.clone();
    pR.position.x = 0.85;
    bodyGroup.add(pR);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.48, 8), assets.ironMat);
    head.position.y = 2.3;
    bodyGroup.add(head);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.56), assets.goldMat);
    crest.position.y = 2.62;
    bodyGroup.add(crest);

    const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), assets.ironMat);
    mace.position.set(0.96, 1.05, 0.45);
    bodyGroup.add(mace);

    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x5ec8ff,
        transparent: true,
        opacity: 0.25,
        wireframe: true,
      }),
    );
    shieldBubble.position.y = 1.35;
    shieldBubble.visible = false;
    group.userData.shieldBubble = shieldBubble;
    group.add(shieldBubble);
  } else if (typeId === 'boss_overlord') {
    // Towering Ash Overlord (Level 10 Final Boss)
    const obsidianArmor = new THREE.MeshStandardMaterial({
      color: 0x262129,
      roughness: 0.32,
      metalness: 0.82,
    });
    const capeMat = new THREE.MeshStandardMaterial({
      color: 0x7d1d1d,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });

    const legGeo = new THREE.BoxGeometry(0.44, 0.95, 0.44);
    const legL = new THREE.Mesh(legGeo, obsidianArmor);
    legL.position.set(-0.44, 0.48, 0);
    bodyGroup.add(legL);
    const legR = legL.clone();
    legR.position.x = 0.44;
    bodyGroup.add(legR);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.56, 1.35, 8), obsidianArmor);
    torso.position.y = 1.62;
    bodyGroup.add(torso);

    const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.75), capeMat);
    cape.position.set(0, 1.35, -0.58);
    cape.rotation.x = 0.16;
    bodyGroup.add(cape);

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.48, 8), obsidianArmor);
    helm.position.y = 2.52;
    bodyGroup.add(helm);

    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.62, 6), assets.emberMat);
    hornL.position.set(-0.34, 2.86, 0);
    hornL.rotation.z = 0.42;
    bodyGroup.add(hornL);
    const hornR = hornL.clone();
    hornR.position.x = 0.34;
    hornR.rotation.z = -0.42;
    bodyGroup.add(hornR);

    // Floating rune halo
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), assets.emberMat);
    halo.position.set(0, 2.35, -0.35);
    bodyGroup.add(halo);
    group.userData.halo = halo;

    // Greatsword
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 0.28), assets.emberMat);
    blade.position.set(0.92, 1.65, 0.45);
    blade.rotation.x = 0.5;
    bodyGroup.add(blade);

    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0xff6b4a,
        transparent: true,
        opacity: 0.25,
        wireframe: true,
      }),
    );
    shieldBubble.position.y = 1.45;
    shieldBubble.visible = false;
    group.userData.shieldBubble = shieldBubble;
    group.add(shieldBubble);
  }

  group.add(bodyGroup);
  addShadows(group, castShadow);
  // Contact shadow should never cast shadow
  shadowDisc.castShadow = false;
  return group;
}

function texturesDummyOrNull(assets: SharedModelAssets) {
  return assets.ironMat.roughnessMap;
}

/**
 * Citadel Gatehouse at the end of the path & Rift Portal at spawn.
 */
export function buildCitadelGate(assets: SharedModelAssets, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 2.6), assets.darkStoneMat);
  plinth.position.y = 0.2;
  group.add(plinth);

  const towerGeo = new THREE.CylinderGeometry(0.55, 0.65, 2.8, 8);
  const tL = new THREE.Mesh(towerGeo, assets.stoneMat);
  tL.position.set(-1.1, 1.6, 0);
  group.add(tL);
  const tR = tL.clone();
  tR.position.x = 1.1;
  group.add(tR);

  const roofGeo = new THREE.ConeGeometry(0.75, 1.1, 8);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8f2d2d, roughness: 0.72 });
  const rL = new THREE.Mesh(roofGeo, roofMat);
  rL.position.set(-1.1, 3.55, 0);
  group.add(rL);
  const rR = rL.clone();
  rR.position.x = 1.1;
  group.add(rR);

  const arch = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.9), assets.stoneMat);
  arch.position.set(0, 2.3, 0);
  group.add(arch);

  const gate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.75, 0.2), assets.woodMat);
  gate.position.set(0, 1.1, 0);
  group.add(gate);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), assets.goldMat);
  crest.position.set(0, 2.85, 0.35);
  group.add(crest);

  addShadows(group, castShadow);
  return group;
}

export function buildSpawnPortal(
  assets: SharedModelAssets,
  isObsidian: boolean,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.25, 8), assets.darkStoneMat);
  base.position.y = 0.125;
  group.add(base);

  const pillarGeo = new THREE.BoxGeometry(0.4, 2.1, 0.45);
  const pL = new THREE.Mesh(pillarGeo, assets.darkStoneMat);
  pL.position.set(-0.95, 1.1, 0);
  pL.rotation.z = -0.1;
  group.add(pL);
  const pR = pL.clone();
  pR.position.x = 0.95;
  pR.rotation.z = 0.1;
  group.add(pR);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.35, 0.5), assets.darkStoneMat);
  lintel.position.set(0, 2.18, 0);
  group.add(lintel);

  const ringMat = new THREE.MeshStandardMaterial({
    color: isObsidian ? 0xff5a2a : 0x8b5cf6,
    emissive: isObsidian ? 0xea380c : 0x6d28d9,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.08, 10, 20), ringMat);
  ring.position.set(0, 1.15, 0);
  group.userData.portalRing = ring;
  group.add(ring);

  addShadows(group, castShadow);
  return group;
}

/**
 * Composite stylized pine tree (trunk + 3 foliage tiers) for perimeter framing.
 */
export function buildTreeModel(
  assets: SharedModelAssets,
  isObsidian: boolean,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.9, 6), assets.woodMat);
  trunk.position.y = 0.45;
  group.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({
    color: isObsidian ? 0x3b3336 : 0x385732,
    roughness: 0.86,
    metalness: 0.02,
  });

  const tiers = [
    { r: 0.85, h: 1.0, y: 1.15 },
    { r: 0.65, h: 0.9, y: 1.75 },
    { r: 0.42, h: 0.75, y: 2.3 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), leafMat);
    cone.position.y = t.y;
    group.add(cone);
  }
  addShadows(group, castShadow);
  return group;
}
