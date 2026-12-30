import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export class ProceduralTextureLibrary {
  private readonly textures: THREE.Texture[] = [];
  private readonly maxAnisotropy: number;

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  }

  private register<T extends THREE.Texture>(tex: T, isColor: boolean, repeatX = 1, repeatY = 1): T {
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  private seededRandom(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  private createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    return [canvas, ctx];
  }

  createStoneSet(options: {
    baseColor: string;
    altColor: string;
    mortarColor: string;
    rows: number;
    cols: number;
    repeatX?: number;
    repeatY?: number;
    seed: number;
    roughBase?: number;
    grain?: number;
  }): PbrTextureSet {
    const size = 256;
    const [colorCanvas, cCtx] = this.createCanvas(size);
    const [bumpCanvas, bCtx] = this.createCanvas(size);
    const [roughCanvas, rCtx] = this.createCanvas(size);
    const rand = this.seededRandom(options.seed);
    const roughBase = options.roughBase ?? 185;
    const grain = options.grain ?? 22;

    cCtx.fillStyle = options.mortarColor;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(235,235,235)';
    rCtx.fillRect(0, 0, size, size);

    const rowH = size / options.rows;
    const colW = size / options.cols;
    const mortar = 3;

    const baseCol = new THREE.Color(options.baseColor);
    const altCol = new THREE.Color(options.altColor);

    for (let r = 0; r < options.rows; r++) {
      const offset = r % 2 === 1 ? colW * 0.5 : 0;
      for (let c = -1; c <= options.cols; c++) {
        const x = c * colW + offset + mortar * 0.5;
        const y = r * rowH + mortar * 0.5;
        const w = colW - mortar;
        const h = rowH - mortar;

        const mix = rand();
        const blockColor = baseCol.clone().lerp(altCol, mix);
        const lumJitter = (rand() - 0.5) * 0.08;
        blockColor.offsetHSL(0, 0, lumJitter);
        cCtx.fillStyle = `#${blockColor.getHexString()}`;
        cCtx.fillRect(x, y, w, h);

        // Soft bevel shading
        cCtx.fillStyle = 'rgba(255,255,255,0.06)';
        cCtx.fillRect(x, y, w, 2);
        cCtx.fillStyle = 'rgba(0,0,0,0.12)';
        cCtx.fillRect(x, y + h - 2, w, 2);

        const bumpVal = Math.floor(155 + rand() * 55);
        bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
        bCtx.fillRect(x, y, w, h);

        const roughVal = Math.min(250, Math.max(120, Math.floor(roughBase + (rand() - 0.5) * 40)));
        rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rCtx.fillRect(x, y, w, h);
      }
    }

    // Surface mineral speckles & weathered pitting
    for (let i = 0; i < 650; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sr = 1 + rand() * 2.5;
      const dark = rand() > 0.45;
      cCtx.fillStyle = dark ? `rgba(25,18,12,${0.03 + rand() * 0.06})` : `rgba(255,248,230,${0.03 + rand() * 0.05})`;
      cCtx.fillRect(sx, sy, sr, sr);
      const bv = dark ? 110 : 210;
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.16)`;
      bCtx.fillRect(sx, sy, sr, sr);
      const rv = dark ? 225 : 155;
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},${grain / 255})`;
      rCtx.fillRect(sx, sy, sr, sr);
    }

    const rx = options.repeatX ?? 1;
    const ry = options.repeatY ?? 1;
    return {
      map: this.register(new THREE.CanvasTexture(colorCanvas), true, rx, ry),
      bumpMap: this.register(new THREE.CanvasTexture(bumpCanvas), false, rx, ry),
      roughnessMap: this.register(new THREE.CanvasTexture(roughCanvas), false, rx, ry),
    };
  }

  createWoodSet(options: {
    baseColor: string;
    grainColor: string;
    planks: number;
    repeatX?: number;
    repeatY?: number;
    seed: number;
  }): PbrTextureSet {
    const size = 256;
    const [colorCanvas, cCtx] = this.createCanvas(size);
    const [bumpCanvas, bCtx] = this.createCanvas(size);
    const [roughCanvas, rCtx] = this.createCanvas(size);
    const rand = this.seededRandom(options.seed);

    const plankH = size / options.planks;
    const baseCol = new THREE.Color(options.baseColor);
    const grainCol = new THREE.Color(options.grainColor);

    for (let p = 0; p < options.planks; p++) {
      const y = p * plankH;
      const col = baseCol.clone().offsetHSL(0, 0, (rand() - 0.5) * 0.07);
      cCtx.fillStyle = `#${col.getHexString()}`;
      cCtx.fillRect(0, y, size, plankH);

      bCtx.fillStyle = `rgb(${165 + Math.floor((rand() - 0.5) * 25)},${165 + Math.floor((rand() - 0.5) * 25)},${165 + Math.floor((rand() - 0.5) * 25)})`;
      bCtx.fillRect(0, y, size, plankH);

      const rBase = Math.floor(155 + (rand() - 0.5) * 35);
      rCtx.fillStyle = `rgb(${rBase},${rBase},${rBase})`;
      rCtx.fillRect(0, y, size, plankH);

      // Wood grain lines
      for (let g = 0; g < 18; g++) {
        const gy = y + (g / 18) * plankH;
        const gc = grainCol.clone().offsetHSL(0, 0, (rand() - 0.5) * 0.05);
        cCtx.strokeStyle = `rgba(${Math.floor(gc.r * 255)},${Math.floor(gc.g * 255)},${Math.floor(gc.b * 255)},${0.18 + rand() * 0.25})`;
        cCtx.lineWidth = 1 + rand() * 1.4;
        cCtx.beginPath();
        cCtx.moveTo(0, gy);
        const wave = (rand() - 0.5) * 5;
        cCtx.bezierCurveTo(size * 0.33, gy + wave, size * 0.66, gy - wave, size, gy);
        cCtx.stroke();

        bCtx.strokeStyle = 'rgba(120,120,120,0.22)';
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(0, gy);
        bCtx.bezierCurveTo(size * 0.33, gy + wave, size * 0.66, gy - wave, size, gy);
        bCtx.stroke();
      }

      // Plank seam
      cCtx.fillStyle = 'rgba(20,12,8,0.65)';
      cCtx.fillRect(0, y, size, 2);
      bCtx.fillStyle = '#252525';
      bCtx.fillRect(0, y, size, 2);
      rCtx.fillStyle = 'rgb(240,240,240)';
      rCtx.fillRect(0, y, size, 2);
    }

    const rx = options.repeatX ?? 1;
    const ry = options.repeatY ?? 1;
    return {
      map: this.register(new THREE.CanvasTexture(colorCanvas), true, rx, ry),
      bumpMap: this.register(new THREE.CanvasTexture(bumpCanvas), false, rx, ry),
      roughnessMap: this.register(new THREE.CanvasTexture(roughCanvas), false, rx, ry),
    };
  }

  createMetalSet(baseHex: string, streakHex: string, seed: number, roughBase = 92): PbrTextureSet {
    const size = 256;
    const [colorCanvas, cCtx] = this.createCanvas(size);
    const [bumpCanvas, bCtx] = this.createCanvas(size);
    const [roughCanvas, rCtx] = this.createCanvas(size);
    const rand = this.seededRandom(seed);

    cCtx.fillStyle = baseHex;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(140,140,140)';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = `rgb(${roughBase},${roughBase},${roughBase})`;
    rCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 240; i++) {
      const y = rand() * size;
      cCtx.strokeStyle = streakHex;
      cCtx.globalAlpha = 0.08 + rand() * 0.14;
      cCtx.lineWidth = 1;
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(size, y + (rand() - 0.5) * 4);
      cCtx.stroke();

      const rv = Math.max(40, Math.min(200, roughBase + Math.floor((rand() - 0.5) * 45)));
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.25)`;
      rCtx.fillRect(0, y, size, 1.5);

      const bv = Math.floor(125 + rand() * 35);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.25)`;
      bCtx.fillRect(0, y, size, 1);
    }
    cCtx.globalAlpha = 1;

    return {
      map: this.register(new THREE.CanvasTexture(colorCanvas), true, 1, 1),
      bumpMap: this.register(new THREE.CanvasTexture(bumpCanvas), false, 1, 1),
      roughnessMap: this.register(new THREE.CanvasTexture(roughCanvas), false, 1, 1),
    };
  }

  createHieroglyphBandTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = this.createCanvas(256);
    ctx.fillStyle = '#cfab72';
    ctx.fillRect(0, 0, 256, 256);

    // Painted border bands
    const stripeColors = ['#1f4f63', '#9d3427', '#d8a641', '#1f4f63'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = stripeColors[i];
      ctx.fillRect(0, i * 10, 256, 8);
      ctx.fillRect(0, 256 - (i + 1) * 10, 256, 8);
    }

    // Carved hieroglyph motif icons
    ctx.strokeStyle = '#5e3d1a';
    ctx.fillStyle = '#6f4820';
    ctx.lineWidth = 4;
    for (let col = 0; col < 4; col++) {
      const cx = col * 64 + 32;
      // Ankh
      ctx.beginPath();
      ctx.ellipse(cx, 78, 9, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, 91);
      ctx.lineTo(cx, 122);
      ctx.moveTo(cx - 14, 102);
      ctx.lineTo(cx + 14, 102);
      ctx.stroke();

      // Sun disc / Eye motif
      ctx.fillStyle = col % 2 === 0 ? '#9d3427' : '#1f4f63';
      ctx.beginPath();
      ctx.arc(cx, 165, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5e3d1a';
      ctx.beginPath();
      ctx.moveTo(cx - 20, 165);
      ctx.quadraticCurveTo(cx, 146, cx + 20, 165);
      ctx.quadraticCurveTo(cx, 184, cx - 20, 165);
      ctx.stroke();
    }

    return this.register(new THREE.CanvasTexture(canvas), true, 2, 1);
  }

  createStainedGlassTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = this.createCanvas(256);
    ctx.fillStyle = '#14121b';
    ctx.fillRect(0, 0, 256, 256);

    const cx = 128;
    const cy = 128;
    const colors = ['#d94141', '#2c6fe8', '#f2b841', '#6f42c1', '#28a99e'];

    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 1) / 12) * Math.PI * 2;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 112, a0, a1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#14121b';
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Concentric lead rings
    ctx.strokeStyle = '#14121b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    return this.register(new THREE.CanvasTexture(canvas), true, 1, 1);
  }

  createRenaissancePaintingTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = this.createCanvas(256);
    // Warm sunlit sky arch
    const sky = ctx.createLinearGradient(0, 0, 0, 140);
    sky.addColorStop(0, '#4f82b5');
    sky.addColorStop(1, '#efd3a8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 256);

    // Floor with perspective grid converging at (128, 108)
    ctx.fillStyle = '#c89b6e';
    ctx.fillRect(0, 130, 256, 126);
    ctx.strokeStyle = '#5e3c24';
    ctx.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(128, 108);
      ctx.lineTo(128 + i * 48, 256);
      ctx.stroke();
    }
    for (let y = 140; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }

    // Architectural arch
    ctx.strokeStyle = '#7d573a';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(128, 132, 92, Math.PI, 0);
    ctx.stroke();

    // Two humanist scholars silhouetted in warm drapery
    ctx.fillStyle = '#993326';
    ctx.beginPath();
    ctx.ellipse(92, 180, 16, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6c29f';
    ctx.beginPath();
    ctx.arc(92, 134, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d5c88';
    ctx.beginPath();
    ctx.ellipse(164, 182, 16, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6c29f';
    ctx.beginPath();
    ctx.arc(164, 136, 9, 0, Math.PI * 2);
    ctx.fill();

    // Golden vanishing point glow
    ctx.fillStyle = '#fff0b3';
    ctx.beginPath();
    ctx.arc(128, 108, 7, 0, Math.PI * 2);
    ctx.fill();

    return this.register(new THREE.CanvasTexture(canvas), true, 1, 1);
  }

  createContactShadowTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = this.createCanvas(128);
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  createSkyDomeTexture(topHex: string, horizonHex: string, bottomHex: string): THREE.CanvasTexture {
    const [canvas, ctx] = this.createCanvas(256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.52, horizonHex);
    grad.addColorStop(1, bottomHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  createCeremonialRunnerTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = this.createCanvas(256);
    // Warm sandstone tile base
    ctx.fillStyle = '#c89e64';
    ctx.fillRect(0, 0, 256, 256);

    // Side lapis & crimson woven borders
    ctx.fillStyle = '#1f4f63';
    ctx.fillRect(10, 0, 18, 256);
    ctx.fillRect(228, 0, 18, 256);
    ctx.fillStyle = '#993226';
    ctx.fillRect(32, 0, 10, 256);
    ctx.fillRect(214, 0, 10, 256);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(46, 0, 4, 256);
    ctx.fillRect(206, 0, 4, 256);

    // Tile joint lines
    ctx.strokeStyle = 'rgba(90, 60, 28, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();

    // Subtle geometric lotus diamond inlay
    for (const cy of [64, 192]) {
      ctx.fillStyle = '#265c72';
      ctx.beginPath();
      ctx.moveTo(128, cy - 26);
      ctx.lineTo(156, cy);
      ctx.lineTo(128, cy + 26);
      ctx.lineTo(100, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(128, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    return this.register(new THREE.CanvasTexture(canvas), true, 1, 7);
  }

  createSoftParticleTexture(): THREE.CanvasTexture {
    const [canvas, ctx] = this.createCanvas(64);
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,250,225,1)');
    grad.addColorStop(0.35, 'rgba(255,220,145,0.65)');
    grad.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  dispose(): void {
    for (const tex of this.textures) {
      tex.dispose();
    }
    this.textures.length = 0;
  }
}
