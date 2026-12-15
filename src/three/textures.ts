import * as THREE from 'three';

const TEX_URLS = {
  grass: '/src/assets/images/tex_grass_meadow_1797278023361.jpg',
  road: '/src/assets/images/tex_cobblestone_road_1797278021894.jpg',
  stone: '/src/assets/images/tex_bastion_stone_1797278021572.jpg',
};

export interface GameTexturePack {
  grassMap: THREE.Texture;
  obsidianGroundMap: THREE.CanvasTexture;
  roadMap: THREE.Texture;
  stoneMap: THREE.Texture;
  stoneBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  padDecal: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createGrassSeedCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#4e6338';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2800; i++) {
    const px = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * 512;
    const py = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * 512;
    ctx.fillStyle = i % 3 === 0 ? '#5d7443' : i % 3 === 1 ? '#3e4f2d' : '#6b7e4c';
    ctx.fillRect(px, py, 4, 6);
  }
  return canvas;
}

function createRoadSeedCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#423e38';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 6;
  const cellW = 512 / cols;
  const cellH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 115 + ((r * 13 + c * 29) % 35);
      ctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 14})`;
      ctx.fillRect(c * cellW + offset + 3, r * cellH + 3, cellW - 6, cellH - 6);
    }
  }
  return canvas;
}

function createStoneSeedCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#5c6066';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 6;
  const cols = 4;
  const cellW = 512 / cols;
  const cellH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 128 + ((r * 17 + c * 31) % 30);
      ctx.fillStyle = `rgb(${shade},${shade},${shade - 4})`;
      ctx.fillRect(c * cellW + offset + 3, r * cellH + 3, cellW - 6, cellH - 6);
    }
  }
  return canvas;
}

function createObsidianGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#2d2b30';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const rx = Math.abs((Math.sin(i * 19.13) * 19384.2) % 1) * 512;
    const ry = Math.abs((Math.sin(i * 47.71) * 29384.7) % 1) * 512;
    const size = 2 + (i % 6);
    ctx.fillStyle = i % 4 === 0 ? '#3a353c' : i % 4 === 1 ? '#222024' : '#4a3a35';
    ctx.fillRect(rx, ry, size, size);
  }

  ctx.strokeStyle = 'rgba(185, 72, 34, 0.25)';
  ctx.lineWidth = 1.5;
  for (let c = 0; c < 14; c++) {
    ctx.beginPath();
    let x = (c * 97) % 512;
    let y = (c * 151) % 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += Math.sin(c + s * 2.1) * 28;
      y += Math.cos(c * 1.4 + s) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 6);
  tex.anisotropy = maxAniso;
  return tex;
}

function createStoneBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2000; i++) {
    const x = Math.abs((Math.sin(i * 11.7) * 9817.3) % 1) * 256;
    const y = Math.abs((Math.sin(i * 53.9) * 7193.1) % 1) * 256;
    const shade = 95 + (i % 70);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, y, 2 + (i % 3), 2 + (i % 3));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function createWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#6f4b2f';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const delta = Math.sin(y * 0.22) * 14 + (y % 5) * 2;
    const r = Math.min(255, Math.max(0, 108 + delta));
    const g = Math.min(255, Math.max(0, 72 + delta * 0.7));
    const b = Math.min(255, Math.max(0, 44 + delta * 0.5));
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(0, y, 256, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBrushedMetalRoughness(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#686868';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 70 + (Math.sin(y * 0.9) * 0.5 + 0.5) * 70;
    ctx.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 10, 12, 0.78)');
  grad.addColorStop(0.55, 'rgba(8, 10, 12, 0.36)');
  grad.addColorStop(1, 'rgba(8, 10, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function createPadDecalTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = 'rgba(30, 34, 40, 0.55)';
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(230, 184, 92, 0.92)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(230, 184, 92, 0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.arc(128, 128, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center hammer/crosshair mark
  ctx.strokeStyle = 'rgba(243, 214, 150, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(110, 128);
  ctx.lineTo(146, 128);
  ctx.moveTo(128, 110);
  ctx.lineTo(128, 146);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createGameTexturePack(
  renderer: THREE.WebGLRenderer,
  onAsyncTextureLoaded?: () => void,
): GameTexturePack {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();

  const loadTile = (url: string, repeatX: number, repeatY: number): THREE.Texture => {
    const tex = loader.load(url, () => {
      onAsyncTextureLoaded?.();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    return tex;
  };

  const grassMap = loadTile(TEX_URLS.grass, 10, 8);
  const roadMap = loadTile(TEX_URLS.road, 1, 1);
  const stoneMap = loadTile(TEX_URLS.stone, 2, 2);

  const obsidianGroundMap = createObsidianGroundTexture(maxAniso);
  const stoneBump = createStoneBumpTexture(maxAniso);
  const woodMap = createWoodTexture(maxAniso);
  const metalRoughness = createBrushedMetalRoughness(maxAniso);
  const contactShadow = createContactShadowTexture();
  const padDecal = createPadDecalTexture(maxAniso);

  return {
    grassMap,
    obsidianGroundMap,
    roadMap,
    stoneMap,
    stoneBump,
    woodMap,
    metalRoughness,
    contactShadow,
    padDecal,
    dispose: () => {
      grassMap.dispose();
      obsidianGroundMap.dispose();
      roadMap.dispose();
      stoneMap.dispose();
      stoneBump.dispose();
      woodMap.dispose();
      metalRoughness.dispose();
      contactShadow.dispose();
      padDecal.dispose();
    },
  };
}
