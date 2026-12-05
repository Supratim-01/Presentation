(function () {
  'use strict';

  const state = {
    r: 213,
    g: 138,
    b: 98,
    h: 21,
    s: 54,
    v: 84,
    labMode: 'rgb',     // 'rgb' | 'hsv'
    viewTab: 'both3d',  // 'both3d' | 'cmyk' | 'yiq'
    rgbSlice: 1.0,
    hsvSlice: 1.0,
    hsvCylinder: false,
    showGrayAxis: true,
    vennOverlap: 68,
    cmykK: 0
  };

  // Three.js scenes for RGB Cube & HSV Cone
  let rgbCtx = null;
  let hsvCtx = null;
  let initialized = false;

  // Color Conversions
  function rgbToHsv(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === rn) h = 60 * (((gn - bn) / d) % 6);
      else if (max === gn) h = 60 * ((bn - rn) / d + 2);
      else h = 60 * ((rn - gn) / d + 4);
    }
    if (h < 0) h += 360;
    const s = max === 0 ? 0 : (d / max) * 100;
    const v = max * 100;
    return { h: Math.round(h), s: Math.round(s), v: Math.round(v) };
  }

  function hsvToRgb(h, s, v) {
    const sn = s / 100, vn = v / 100;
    const c = vn * sn;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = vn - c;
    let rp = 0, gp = 0, bp = 0;
    if (h < 60) { rp = c; gp = x; }
    else if (h < 120) { rp = x; gp = c; }
    else if (h < 180) { gp = c; bp = x; }
    else if (h < 240) { gp = x; bp = c; }
    else if (h < 300) { rp = x; bp = c; }
    else { rp = c; bp = x; }
    return {
      r: Math.round((rp + m) * 255),
      g: Math.round((gp + m) * 255),
      b: Math.round((bp + m) * 255)
    };
  }

  function rgbToCmyk(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const k = 1 - Math.max(rn, gn, bn);
    if (k >= 0.999) return { c: 0, m: 0, y: 0, k: 100 };
    const c = ((1 - rn - k) / (1 - k)) * 100;
    const m = ((1 - gn - k) / (1 - k)) * 100;
    const y = ((1 - bn - k) / (1 - k)) * 100;
    return { c: Math.round(c), m: Math.round(m), y: Math.round(y), k: Math.round(k * 100) };
  }

  function rgbToYiq(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    return {
      y: 0.299 * rn + 0.587 * gn + 0.114 * bn,
      i: 0.5959 * rn - 0.2746 * gn - 0.3213 * bn,
      q: 0.2115 * rn - 0.5227 * gn + 0.3112 * bn
    };
  }

  function yiqToRgb(y, i, q) {
    const clamp255 = (val) => Math.max(0, Math.min(255, Math.round(val * 255)));
    return {
      r: clamp255(y + 0.956 * i + 0.619 * q),
      g: clamp255(y - 0.272 * i - 0.647 * q),
      b: clamp255(y - 1.106 * i + 1.703 * q)
    };
  }

  function toHex(r, g, b) {
    const h = (n) => n.toString(16).padStart(2, '0').toUpperCase();
    return `#${h(r)}${h(g)}${h(b)}`;
  }

  function getHueSectorLabel(h) {
    if (h <= 60) return 'Red Sector (0°–60°)';
    if (h <= 120) return 'Yellow Sector (61°–120°)';
    if (h <= 180) return 'Green Sector (121°–180°)';
    if (h <= 240) return 'Cyan Sector (181°–240°)';
    if (h <= 300) return 'Blue Sector (241°–300°)';
    return 'Magenta Sector (301°–360°)';
  }

  function makeTextSprite(text, color = '#171916', scale = 0.42) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.font = '700 30px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fillRect(18, 18, 220, 60);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 220, 60);
    ctx.fillStyle = '#171916';
    ctx.fillText(text, 128, 48);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(scale * 2.2, scale * 0.85, 1);
    return sp;
  }

  // ==================== 3D RGB CUBE ====================
  function buildRgbCube() {
    const wrap = document.getElementById('rgb-cube-wrap');
    if (!wrap) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight), 0.1, 100);
    camera.position.set(2.9, 2.3, 3.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(Math.max(1, wrap.clientWidth), Math.max(1, wrap.clientHeight));
    wrap.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    // Outer reference wireframe box for full [0,1]^3 cube
    const refGeo = new THREE.BoxGeometry(2, 2, 2);
    const refEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(refGeo),
      new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.6 })
    );
    scene.add(refEdges);

    // Custom shader box that maps local position [-1, 1] -> RGB [0, 1] and slices along Z
    const rgbBoxMat = new THREE.ShaderMaterial({
      uniforms: { uSlice: { value: 1.0 } },
      vertexShader: `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uSlice;
        varying vec3 vLocalPos;
        void main() {
          vec3 rgb = clamp((vLocalPos + 1.0) * 0.5, 0.0, 1.0);
          rgb.b *= uSlice;
          gl_FragColor = vec4(rgb, 0.92);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide
    });

    const cubeMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), rgbBoxMat);
    scene.add(cubeMesh);

    // Grayscale diagonal axis from (-1,-1,-1) to (1,1,1)
    const grayGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.12, -1.12, -1.12),
      new THREE.Vector3( 1.12,  1.12,  1.12)
    ]);
    const grayLine = new THREE.Line(
      grayGeo,
      new THREE.LineDashedMaterial({ color: 0x59625a, dashSize: 0.14, gapSize: 0.09 })
    );
    grayLine.computeLineDistances();
    scene.add(grayLine);

    // 8 Labeled Corner Vertices
    const corners = [
      [-1, -1, -1, 'K(0,0,0)', '#94a3b8'],
      [ 1, -1, -1, 'R(1,0,0)', '#f87171'],
      [-1,  1, -1, 'G(0,1,0)', '#4ade80'],
      [-1, -1,  1, 'B(0,0,1)', '#60a5fa'],
      [ 1,  1, -1, 'Y(1,1,0)', '#facc15'],
      [-1,  1,  1, 'C(0,1,1)', '#22d3ee'],
      [ 1, -1,  1, 'M(1,0,1)', '#e879f9'],
      [ 1,  1,  1, 'W(1,1,1)', '#ffffff']
    ];
    corners.forEach(([x, y, z, lbl, col]) => {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 12, 12),
        new THREE.MeshBasicMaterial({ color: col })
      );
      dot.position.set(x, y, z);
      scene.add(dot);
      const sp = makeTextSprite(lbl, col, 0.28);
      sp.position.set(x * 1.24, y * 1.18, z * 1.24);
      scene.add(sp);
    });

    // Live 3D Locator Dot
    const locator = new THREE.Group();
    const locCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const locRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.19, 24),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    locator.add(locCore, locRing);
    scene.add(locator);

    rgbCtx = { wrap, scene, camera, renderer, controls, cubeMesh, grayLine, locator, locCore };
  }

  // ==================== 3D HSV CONE / CYLINDER ====================
  function buildHsvSolid() {
    const wrap = document.getElementById('hsv-cone-wrap');
    if (!wrap) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight), 0.1, 100);
    camera.position.set(2.9, 2.2, 3.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(Math.max(1, wrap.clientWidth), Math.max(1, wrap.clientHeight));
    wrap.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    const hsvMat = new THREE.ShaderMaterial({
      uniforms: {
        uIsCylinder: { value: 0.0 },
        uSliceV: { value: 1.0 }
      },
      vertexShader: `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uIsCylinder;
        uniform float uSliceV;
        varying vec3 vLocalPos;

        vec3 hsv2rgb(vec3 c) {
          vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
          vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
          return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
        }

        void main() {
          // Y goes from -1 (V=0) to +1 (V=1)
          float localFrac = clamp((vLocalPos.y + 1.0) * 0.5, 0.0, 1.0);
          float V = clamp(localFrac * uSliceV, 0.0, 1.0);
          float rMax = 1.15;
          float radAtLocal = mix(max(localFrac, 0.001) * rMax, rMax, uIsCylinder);
          float r = length(vLocalPos.xz);
          float S = clamp(r / max(radAtLocal, 0.001), 0.0, 1.0);
          float angle = atan(-vLocalPos.z, vLocalPos.x);
          if (angle < 0.0) angle += 6.2831853;
          float H = angle / 6.2831853;
          vec3 col = hsv2rgb(vec3(H, S, V));
          gl_FragColor = vec4(col, 0.94);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide
    });

    // Inverted Cone: radiusBottom=0, radiusTop=1.15, height=2
    const coneGeo = new THREE.ConeGeometry(1.15, 2.0, 64, 1, false);
    coneGeo.rotateX(Math.PI); // Flip so apex is at y=-1, circular disc at y=+1

    const cylGeo = new THREE.CylinderGeometry(1.15, 1.15, 2.0, 64, 1, false);

    const solidMesh = new THREE.Mesh(coneGeo, hsvMat);
    scene.add(solidMesh);

    // Center V-axis (Value 0 to 1)
    const vAxisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -1.15, 0),
      new THREE.Vector3(0,  1.22, 0)
    ]);
    scene.add(new THREE.Line(vAxisGeo, new THREE.LineBasicMaterial({ color: 0x59625a, transparent: true, opacity: 0.72 })));

    // Hue sector markers around top rim
    const hueLabels = [
      [0, '0° R', '#f87171'],
      [60, '60° Y', '#facc15'],
      [120, '120° G', '#4ade80'],
      [180, '180° C', '#22d3ee'],
      [240, '240° B', '#60a5fa'],
      [300, '300° M', '#e879f9']
    ];
    hueLabels.forEach(([deg, txt, col]) => {
      const a = THREE.MathUtils.degToRad(deg);
      const sp = makeTextSprite(txt, col, 0.27);
      sp.position.set(Math.cos(a) * 1.42, 1.12, -Math.sin(a) * 1.42);
      scene.add(sp);
    });

    // Locator dot
    const locator = new THREE.Group();
    const locCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const locRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.19, 24),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    locator.add(locCore, locRing);
    scene.add(locator);

    hsvCtx = { wrap, scene, camera, renderer, controls, solidMesh, coneGeo, cylGeo, hsvMat, locator, locCore };
  }

  // ==================== 2D VENN MIXER (RGB vs CMYK) ====================
  function drawVennMixers() {
    const cRgb = document.getElementById('canvas-rgb-venn');
    const cCmyk = document.getElementById('canvas-cmyk-venn');
    if (!cRgb || !cCmyk) return;

    const overlapFactor = (100 - state.vennOverlap) / 100; // 0 = concentric, 0.8 = wide apart
    const r = 74;
    const offset = 15 + overlapFactor * 78;

    // 1. Additive RGB Venn
    const ctx1 = cRgb.getContext('2d');
    const w = cRgb.width, h = cRgb.height;
    ctx1.clearRect(0, 0, w, h);
    ctx1.fillStyle = '#ffffff';
    ctx1.fillRect(0, 0, w, h);

    const cx = w * 0.5, cy = h * 0.52;
    const pts = [
      { x: cx, y: cy - offset * 0.85, col: 'rgb(255, 0, 0)', lbl: 'R(255)' },
      { x: cx - offset * 0.85, y: cy + offset * 0.55, col: 'rgb(0, 255, 0)', lbl: 'G(255)' },
      { x: cx + offset * 0.85, y: cy + offset * 0.55, col: 'rgb(0, 0, 255)', lbl: 'B(255)' }
    ];

    ctx1.save();
    ctx1.globalCompositeOperation = 'lighter';
    pts.forEach((p) => {
      ctx1.fillStyle = p.col;
      ctx1.beginPath();
      ctx1.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx1.fill();
    });
    ctx1.restore();

    ctx1.fillStyle = '#171916';
    ctx1.font = '800 16px JetBrains Mono, monospace';
    ctx1.textAlign = 'center';
    ctx1.fillText('Red', pts[0].x, pts[0].y - r - 10);
    ctx1.fillText('Green', pts[1].x - r * 0.55, pts[1].y + r + 17);
    ctx1.fillText('Blue', pts[2].x + r * 0.55, pts[2].y + r + 17);
    if (state.vennOverlap > 45) {
      ctx1.fillStyle = '#171916';
      ctx1.fillText('White', cx, cy + 5);
    }

    // 2. Subtractive CMYK Venn (on white paper)
    const ctx2 = cCmyk.getContext('2d');
    ctx2.clearRect(0, 0, w, h);
    const kShade = Math.round(255 * (1 - state.cmykK / 100 * 0.7));
    ctx2.fillStyle = `rgb(${kShade}, ${kShade}, ${kShade})`;
    ctx2.fillRect(0, 0, w, h);

    const cmyPts = [
      { x: cx, y: cy - offset * 0.85, col: 'rgb(0, 255, 255)', lbl: 'Cyan' },
      { x: cx - offset * 0.85, y: cy + offset * 0.55, col: 'rgb(255, 0, 255)', lbl: 'Magenta' },
      { x: cx + offset * 0.85, y: cy + offset * 0.55, col: 'rgb(255, 255, 0)', lbl: 'Yellow' }
    ];

    ctx2.save();
    ctx2.globalCompositeOperation = 'multiply';
    cmyPts.forEach((p) => {
      ctx2.fillStyle = p.col;
      ctx2.beginPath();
      ctx2.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx2.fill();
    });
    ctx2.restore();

    ctx2.fillStyle = '#171916';
    ctx2.font = '800 16px JetBrains Mono, monospace';
    ctx2.textAlign = 'center';
    ctx2.fillText('Cyan (1-R)', cmyPts[0].x, cmyPts[0].y - r - 10);
    ctx2.fillText('Magenta (1-G)', cmyPts[1].x - r * 0.45, cmyPts[1].y + r + 17);
    ctx2.fillText('Yellow (1-B)', cmyPts[2].x + r * 0.45, cmyPts[2].y + r + 17);
    if (state.vennOverlap > 45) {
      ctx2.fillStyle = kShade < 150 ? '#ffffff' : '#171916';
      ctx2.fillText('Black', cx, cy + 5);
    }
  }

  // ==================== YIQ & GAMUT VISUALIZER ====================
  function drawGamutCanvas() {
    const canvas = document.getElementById('canvas-gamut');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const toPx = (cx, cy) => ({ x: 45 + cx * 350, y: h - 35 - cy * 280 });

    // Spectral Locus approximation (CIE 1931 xy)
    const locus = [
      [0.17, 0.01], [0.11, 0.14], [0.02, 0.50], [0.08, 0.82],
      [0.28, 0.70], [0.55, 0.44], [0.73, 0.27], [0.17, 0.01]
    ];
    ctx.save();
    ctx.beginPath();
    locus.forEach(([x, y], i) => {
      const p = toPx(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    const grad = ctx.createLinearGradient(60, 260, 300, 40);
    grad.addColorStop(0, 'rgba(59,130,246,0.28)');
    grad.addColorStop(0.5, 'rgba(16,185,129,0.28)');
    grad.addColorStop(1, 'rgba(239,68,68,0.28)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // sRGB Triangle
    const srgbTri = [[0.64, 0.33], [0.30, 0.60], [0.15, 0.06]];
    ctx.beginPath();
    srgbTri.forEach(([x, y], i) => {
      const p = toPx(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.strokeStyle = '#5f7247';
    ctx.lineWidth = 2;
    ctx.stroke();

    // CMYK Print Gamut Polygon (narrower inside sRGB)
    const cmykPoly = [[0.53, 0.33], [0.44, 0.47], [0.23, 0.46], [0.19, 0.23], [0.33, 0.17]];
    ctx.beginPath();
    cmykPoly.forEach(([x, y], i) => {
      const p = toPx(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#8a6417';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Plot approximate chromaticity of active RGB color
    const rn = state.r / 255, gn = state.g / 255, bn = state.b / 255;
    const sum = rn + gn + bn + 0.0001;
    const wr = rn / sum, wg = gn / sum, wb = bn / sum;
    const approxX = wr * 0.64 + wg * 0.30 + wb * 0.15;
    const approxY = wr * 0.33 + wg * 0.60 + wb * 0.06;
    const dot = toPx(approxX, approxY);

    ctx.fillStyle = toHex(state.r, state.g, state.b);
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#5f7247';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText('sRGB Display Gamut', 205, 36);
    ctx.fillStyle = '#8a6417';
    ctx.fillText('CMYK Print Gamut (dashed)', 205, 57);
    ctx.fillStyle = '#343832';
    ctx.fillText('CIE Chromaticity (x, y)', 48, h - 10);
  }

  function updateAllUI() {
    const hex = toHex(state.r, state.g, state.b);
    const cmyk = rgbToCmyk(state.r, state.g, state.b);
    const yiq = rgbToYiq(state.r, state.g, state.b);

    // Preview Swatch & Badges
    document.getElementById('out-hex').textContent = hex;
    document.getElementById('out-hue-sector').textContent = getHueSectorLabel(state.h);
    document.getElementById('out-swatch-box').style.background = hex;

    document.getElementById('c-r').value = state.r;
    document.getElementById('c-g').value = state.g;
    document.getElementById('c-b').value = state.b;
    document.getElementById('c-r-val').textContent = state.r;
    document.getElementById('c-g-val').textContent = state.g;
    document.getElementById('c-b-val').textContent = state.b;

    document.getElementById('c-h').value = state.h;
    document.getElementById('c-s').value = state.s;
    document.getElementById('c-v').value = state.v;
    document.getElementById('c-h-val').textContent = `${state.h}°`;
    document.getElementById('c-s-val').textContent = `${state.s}%`;
    document.getElementById('c-v-val').textContent = `${state.v}%`;

    document.getElementById('out-rgb').textContent = `(${state.r}, ${state.g}, ${state.b})`;
    document.getElementById('out-cmyk').textContent = `(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
    document.getElementById('out-hsv').textContent = `(${state.h}°, ${state.s}%, ${state.v}%)`;
    document.getElementById('out-yiq').textContent = `(${yiq.y.toFixed(2)}, ${yiq.i.toFixed(2)}, ${yiq.q.toFixed(2)})`;

    document.getElementById('rgb-slice-val').textContent = state.rgbSlice.toFixed(2);
    document.getElementById('hsv-slice-val').textContent = state.hsvSlice.toFixed(2);

    // Update 3D RGB Cube Locator & Slice
    if (rgbCtx) {
      const rx = (state.r / 255) * 2 - 1;
      const gy = (state.g / 255) * 2 - 1;
      const bz = (state.b / 255) * 2 - 1;
      rgbCtx.locator.position.set(rx, gy, bz);
      rgbCtx.locCore.material.color.set(hex);

      rgbCtx.cubeMesh.material.uniforms.uSlice.value = state.rgbSlice;
      rgbCtx.cubeMesh.scale.z = state.rgbSlice;
      rgbCtx.cubeMesh.position.z = -1 + state.rgbSlice;
      rgbCtx.grayLine.visible = state.showGrayAxis;
    }

    // Update 3D HSV Cone/Cylinder Locator & Slice
    if (hsvCtx) {
      const hRad = THREE.MathUtils.degToRad(state.h);
      const sn = state.s / 100;
      const vn = state.v / 100;
      const rMax = 1.15;
      const rad = state.hsvCylinder ? sn * rMax : sn * vn * rMax;
      const yPos = -1 + 2 * vn;
      hsvCtx.locator.position.set(Math.cos(hRad) * rad, yPos, -Math.sin(hRad) * rad);
      hsvCtx.locCore.material.color.set(hex);

      hsvCtx.hsvMat.uniforms.uIsCylinder.value = state.hsvCylinder ? 1.0 : 0.0;
      hsvCtx.hsvMat.uniforms.uSliceV.value = state.hsvSlice;
      hsvCtx.solidMesh.geometry = state.hsvCylinder ? hsvCtx.cylGeo : hsvCtx.coneGeo;
      hsvCtx.solidMesh.scale.set(
        state.hsvCylinder ? 1 : state.hsvSlice,
        state.hsvSlice,
        state.hsvCylinder ? 1 : state.hsvSlice
      );
      hsvCtx.solidMesh.position.y = -1 + state.hsvSlice;

      const badge = document.getElementById('hsv-3d-badge');
      if (badge) badge.textContent = state.hsvCylinder ? 'HSV Color Cylinder' : 'HSV Color Cone (Perceptual)';
    }

    // Update YIQ Tiles
    const yGray = Math.round(yiq.y * 255);
    const iqOnly = yiqToRgb(0.5, yiq.i, yiq.q);
    document.getElementById('yiq-box-full').style.background = hex;
    document.getElementById('yiq-box-y').style.background = `rgb(${yGray}, ${yGray}, ${yGray})`;
    document.getElementById('yiq-box-iq').style.background = `rgb(${iqOnly.r}, ${iqOnly.g}, ${iqOnly.b})`;

    drawVennMixers();
    drawGamutCanvas();
    updateColorStepWalkthrough(cmyk, yiq);
  }

  function updateColorStepWalkthrough(cmyk, yiq) {
    const el = document.getElementById('color-step-walkthrough');
    if (!el) return;
    const rn = state.r / 255;
    const gn = state.g / 255;
    const bn = state.b / 255;
    const cPrime = 1 - rn;
    const mPrime = 1 - gn;
    const yPrime = 1 - bn;
    const kMin = Math.min(cPrime, mPrime, yPrime);
    const cMax = Math.max(rn, gn, bn);
    const cMin = Math.min(rn, gn, bn);
    const delta = cMax - cMin;

    el.innerHTML = `
      <div class="color-step-card">
        <h3>1. RGB Additive Model (Displays &amp; OpenCV)</h3>
        <div class="calc-step">
          <div class="calc-step-title">Step 1 · Raw 8-bit Channels (0 to 255)</div>
          <div class="calc-step-body">R = ${state.r},  G = ${state.g},  B = ${state.b}  (HEX: ${toHex(state.r, state.g, state.b)})</div>
        </div>
        <div class="calc-step">
          <div class="calc-step-title">Step 2 · Normalize to [0, 1] for Cube &amp; Formulas</div>
          <div class="calc-step-body">r = ${state.r}/255 = ${rn.toFixed(3)},  g = ${gn.toFixed(3)},  b = ${bn.toFixed(3)}</div>
          <div class="calc-step-note">Starts at Black (0,0,0) and adds light up to White (1,1,1). Key mixes: R+G=Yellow, G+B=Cyan, R+B=Magenta.</div>
        </div>
      </div>

      <div class="color-step-card">
        <h3>2. CMYK Subtractive Model (Printers: 1 − RGB = CMY)</h3>
        <div class="calc-step amber">
          <div class="calc-step-title">Step 1 · Subtract from White (CMY = 1 − RGB)</div>
          <div class="calc-step-body">C' = 1 - ${rn.toFixed(3)} = ${cPrime.toFixed(3)}<br/>M' = 1 - ${gn.toFixed(3)} = ${mPrime.toFixed(3)}<br/>Y' = 1 - ${bn.toFixed(3)} = ${yPrime.toFixed(3)}</div>
        </div>
        <div class="calc-step emerald">
          <div class="calc-step-title">Step 2 · Extract Black Key Ink (K = min(C', M', Y'))</div>
          <div class="calc-step-body">K = ${kMin.toFixed(3)} (${cmyk.k}%) → Final CMYK = (${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)</div>
          <div class="calc-step-note">Cyan absorbs Red, Magenta absorbs Green, Yellow absorbs Blue!</div>
        </div>
      </div>

      <div class="color-step-card">
        <h3>3. HSV Perceptual Cone (Hue · Saturation · Value)</h3>
        <div class="calc-step">
          <div class="calc-step-title">Step 1 · Find Brightness C_max &amp; Range Δ</div>
          <div class="calc-step-body">C_max = ${cMax.toFixed(3)},  C_min = ${cMin.toFixed(3)},  Δ = ${(delta).toFixed(3)}</div>
        </div>
        <div class="calc-step emerald">
          <div class="calc-step-title">Step 2 · Compute V, S, and Hue Sector</div>
          <div class="calc-step-body">V = C_max = ${state.v}% (height on cone)<br/>S = Δ / C_max = ${state.s}% (distance from center)<br/>H = ${state.h}° → ${getHueSectorLabel(state.h)}</div>
          <div class="calc-step-note">Sectors: Red(0–60°), Yellow(61–120°), Green(121–180°), Cyan(181–240°), Blue(241–300°), Magenta(301–360°).</div>
        </div>
      </div>

      <div class="color-step-card">
        <h3>4. YIQ TV Broadcast Matrix (Luminance &amp; Chrominance)</h3>
        <div class="calc-step">
          <div class="calc-step-title">Step 1 · Luminance Y (B&amp;W TV Grayscale Signal)</div>
          <div class="calc-step-body">Y = 0.299(${rn.toFixed(2)}) + 0.587(${gn.toFixed(2)}) + 0.114(${bn.toFixed(2)}) = ${yiq.y.toFixed(3)}</div>
        </div>
        <div class="calc-step amber">
          <div class="calc-step-title">Step 2 · Chrominance I &amp; Q (Color Signal)</div>
          <div class="calc-step-body">I = 0.5959r - 0.2746g - 0.3213b = ${yiq.i.toFixed(3)}<br/>Q = 0.2115r - 0.5227g + 0.3112b = ${yiq.q.toFixed(3)}</div>
          <div class="calc-step-note">Used in TV broadcast &amp; converting grayscale images to RGB!</div>
        </div>
      </div>
    `;
  }

  function renderStaticFormulas() {
    window.CGApp.renderTex(
      document.getElementById('color-formulas-math'),
      String.raw`\begin{aligned} \text{CMY} &= 1 - \text{RGB} \\ V &= \max(R,G,B) \\ S &= \frac{V - \min(R,G,B)}{V} \end{aligned}`
    );
    window.CGApp.renderTex(
      document.getElementById('yiq-matrices-math'),
      String.raw`\begin{bmatrix} Y \\ I \\ Q \end{bmatrix} \approx \begin{bmatrix} 0.299 & 0.587 & 0.114 \\ 0.5959 & -0.2746 & -0.3213 \\ 0.2115 & -0.5227 & 0.3112 \end{bmatrix} \begin{bmatrix} R \\ G \\ B \end{bmatrix}`
    );
  }

  function setLabMode(mode) {
    state.labMode = mode;
    document.querySelectorAll('#lab-mode-group .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.lab === mode);
    });
    document.getElementById('sliders-rgb')?.classList.toggle('hidden', mode !== 'rgb');
    document.getElementById('sliders-hsv')?.classList.toggle('hidden', mode !== 'hsv');
  }

  function setColorViewTab(view) {
    state.viewTab = view;
    document.querySelectorAll('#color-view-tabs .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.cview === view);
    });
    ['both3d', 'cmyk', 'yiq', 'steps'].forEach((v) => {
      const el = document.getElementById(`cview-${v}`);
      el?.classList.toggle('hidden', v !== view);
      el?.classList.toggle('active', v === view);
    });
    resize();
    updateAllUI();
  }

  function bindEvents() {
    document.querySelectorAll('#lab-mode-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setLabMode(btn.dataset.lab));
    });

    document.querySelectorAll('#color-view-tabs .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setColorViewTab(btn.dataset.cview));
    });

    ['r', 'g', 'b'].forEach((ch) => {
      document.getElementById(`c-${ch}`)?.addEventListener('input', (e) => {
        state[ch] = parseInt(e.target.value, 10);
        const hsv = rgbToHsv(state.r, state.g, state.b);
        state.h = hsv.h; state.s = hsv.s; state.v = hsv.v;
        updateAllUI();
      });
    });

    ['h', 's', 'v'].forEach((ch) => {
      document.getElementById(`c-${ch}`)?.addEventListener('input', (e) => {
        state[ch] = parseInt(e.target.value, 10);
        const rgb = hsvToRgb(state.h, state.s, state.v);
        state.r = rgb.r; state.g = rgb.g; state.b = rgb.b;
        updateAllUI();
      });
    });

    document.getElementById('rgb-slice')?.addEventListener('input', (e) => {
      state.rgbSlice = parseFloat(e.target.value); updateAllUI();
    });
    document.getElementById('hsv-slice')?.addEventListener('input', (e) => {
      state.hsvSlice = parseFloat(e.target.value); updateAllUI();
    });
    document.getElementById('toggle-hsv-cylinder')?.addEventListener('change', (e) => {
      state.hsvCylinder = e.target.checked; updateAllUI();
    });
    document.getElementById('toggle-grayscale-axis')?.addEventListener('change', (e) => {
      state.showGrayAxis = e.target.checked; updateAllUI();
    });

    document.getElementById('venn-overlap')?.addEventListener('input', (e) => {
      state.vennOverlap = parseInt(e.target.value, 10);
      document.getElementById('venn-overlap-val').textContent = `${state.vennOverlap}%`;
      drawVennMixers();
    });
    document.getElementById('cmyk-k-key')?.addEventListener('input', (e) => {
      state.cmykK = parseInt(e.target.value, 10);
      document.getElementById('cmyk-k-val').textContent = `${state.cmykK}%`;
      drawVennMixers();
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    if (window.CGApp.getActiveModule() !== 'colors' || state.viewTab !== 'both3d') return;
    [rgbCtx, hsvCtx].forEach((ctx) => {
      if (!ctx) return;
      ctx.controls.update();
      ctx.locator.children[1].lookAt(ctx.camera.position);
      ctx.renderer.render(ctx.scene, ctx.camera);
    });
  }

  function resize() {
    [rgbCtx, hsvCtx].forEach((ctx) => {
      if (!ctx || !ctx.wrap) return;
      const w = ctx.wrap.clientWidth;
      const h = ctx.wrap.clientHeight;
      if (w === 0 || h === 0) return;
      ctx.camera.aspect = w / h;
      ctx.camera.updateProjectionMatrix();
      ctx.renderer.setSize(w, h);
    });
  }

  window.CGApp.registerModule('colors', {
    init() {
      buildRgbCube();
      buildHsvSolid();
      bindEvents();
      renderStaticFormulas();
      initialized = true;
      updateAllUI();
      animate();
    },
    setPreset(opts = {}) {
      if (opts.view) setColorViewTab(opts.view);
      if (opts.lab) setLabMode(opts.lab);
      if (typeof opts.cylinder === 'boolean') {
        state.hsvCylinder = opts.cylinder;
        document.getElementById('toggle-hsv-cylinder').checked = opts.cylinder;
      }
      if (typeof opts.r === 'number' && typeof opts.g === 'number' && typeof opts.b === 'number') {
        state.r = opts.r; state.g = opts.g; state.b = opts.b;
        const hsv = rgbToHsv(state.r, state.g, state.b);
        state.h = hsv.h; state.s = hsv.s; state.v = hsv.v;
      }
      if (initialized) updateAllUI();
    },
    resize,
    onActivate() {
      resize();
      updateAllUI();
    }
  });
})();
