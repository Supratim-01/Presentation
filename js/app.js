(function () {
  'use strict';

  const modules = {};
  let activeModule = 'projections';
  let currentSlideIdx = 0;

  function fitDeckStage() {
    const stage = document.getElementById('deckStage');
    if (!stage) return;
    const viewport = document.querySelector('.deck-viewport');
    const scale = Math.max(0.1, Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    viewport?.style.setProperty('--deck-scale', scale.toFixed(4));
    stage.style.transform = `translateX(-50%) scale(${scale})`;
    stage.style.setProperty('--deck-font-scale', '1.05');
  }

  function updateScrollControls() {
    const viewport = document.getElementById('deckViewport');
    const controls = document.getElementById('scroll-controls');
    const up = document.getElementById('btn-scroll-up');
    const down = document.getElementById('btn-scroll-down');
    if (!viewport || !controls || !up || !down) return;
    const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    controls.classList.toggle('hidden', maxScroll < 4);
    up.disabled = viewport.scrollTop < 4;
    down.disabled = viewport.scrollTop >= maxScroll - 4;
  }

  function scrollLecture(direction) {
    const viewport = document.getElementById('deckViewport');
    if (!viewport) return;
    viewport.scrollBy({ top: direction * viewport.clientHeight * 0.82, behavior: 'smooth' });
  }

  // 17-Slide Teacher-Guided Deck: each topic opens with a plain-language introduction.
  const SLIDES = [
    {
      title: 'Before We Begin: What Is Projection?',
      module: 'projections',
      analogy: 'Analogy: A camera maps a 3D room onto a flat photograph',
      summary: 'Projection is the rule that maps a point in a 3D scene onto a 2D view plane. We choose how imaginary rays travel from each point to the plane; where a ray meets the plane becomes a point in the image.',
      why: 'Screens, projectors, and pages are flat. The projection method decides whether the image keeps measurements accurate or makes depth look natural.',
      steps: [
        '<strong>Step 1:</strong> Start with a point P somewhere in the 3D world.',
        '<strong>Step 2:</strong> Send a projector ray from P toward the view plane—parallel rays or rays aimed at a camera eye.',
        '<strong>Step 3:</strong> Mark the intersection P′ on the plane. All the P′ points together form the 2D picture.'
      ],
      tryText: '<strong>Try this:</strong> Compare the house and its 2D result. Switch between <em>Orthographic</em> and <em>Perspective</em> to see how the same 3D points map differently.',
      apply: () => modules.projections?.setPreset('orthographic', { ortho: 'iso' })
    },
    {
      title: 'Projections: Orthographic (Top, Front, Side, Iso)',
      module: 'projections',
      analogy: 'Analogy: Architectural blueprints drawn with a ruler',
      summary: 'In Orthographic (Parallel) projection, projection rays travel parallel to each other and hit the View Plane at 90°. Because depth is simply dropped, parallel lines stay parallel and true lengths are preserved.',
      why: 'This is used for plans and engineering drawings because measurements stay reliable and objects do not shrink with distance.',
      steps: [
        '<strong>Step 1:</strong> Place the Center of Projection (COP) infinitely far away (d = ∞).',
        '<strong>Step 2:</strong> Shoot parallel amber rays perpendicular (90°) to the sage View Plane.',
        '<strong>Step 3:</strong> Drop the Z-coordinate: (x, y, z) simply becomes (x_p, y_p) = (x, y).'
      ],
      tryText: '<strong>Try this:</strong> Click <em>Front</em>, <em>Top</em>, <em>Side</em>, and <em>Isometric</em> buttons on the left and watch the 2D output!',
      apply: () => modules.projections?.setPreset('orthographic', { ortho: 'iso' })
    },
    {
      title: 'Oblique Projection: Cavalier (45°, f = 1.0)',
      module: 'projections',
      analogy: 'Analogy: Drawing a 3D cube on graph paper by slanting depth lines at 45°',
      summary: 'Oblique projection keeps the front face true to size, but tilts the parallel rays at an angle so we can see the sides too! In Cavalier projection, rays hit the plane at 45°, so receding depth edges keep 100% of their real length (f = 1).',
      why: 'It is a quick way to show depth while keeping the front face easy to measure, though full depth can look stretched.',
      steps: [
        '<strong>Step 1:</strong> Keep the front face parallel to the View Plane (no distortion).',
        '<strong>Step 2:</strong> Slant parallel rays at β = 45° to the plane → foreshortening f = cot(45°) = 1.0.',
        '<strong>Step 3:</strong> Shift deeper points up-right: x_p = x + 1.0·Δz·cos(α), y_p = y + 1.0·Δz·sin(α).'
      ],
      tryText: '<strong>Notice:</strong> Look at the 2D view—the depth looks slightly stretched because f = 1 draws depth at full length!',
      apply: () => modules.projections?.setPreset('oblique', { f: 1.0, alpha: 45 })
    },
    {
      title: 'Oblique Projection: Cabinet (63.4°, f = 0.5)',
      module: 'projections',
      analogy: 'Analogy: Furniture catalog drawings that look naturally proportioned',
      summary: 'To fix Cavalier\'s stretched-depth look, Cabinet projection steepens the ray angle to 63.4° against the plane. This cuts the receding depth length in half (f = 0.5), making cubes and cabinets look realistic while staying easy to measure.',
      why: 'Half-length depth makes technical sketches easier to read when full-size depth would distort the object.',
      steps: [
        '<strong>Step 1:</strong> Increase ray angle to β = 63.4° against the View Plane.',
        '<strong>Step 2:</strong> Compute foreshortening factor: f = cot(63.4°) = 0.5 (half depth!).',
        '<strong>Step 3:</strong> Every depth edge is drawn at 50% length along receding angle α = 45°.'
      ],
      tryText: '<strong>Try this:</strong> Toggle between <em>Cavalier (f=1)</em> and <em>Cabinet (f=0.5)</em> on the left to compare depth!',
      apply: () => modules.projections?.setPreset('oblique', { f: 0.5, alpha: 45 })
    },
    {
      title: 'Perspective: 1-Point & How Our Eyes See Depth',
      module: 'projections',
      analogy: 'Analogy: Standing between straight train tracks that meet on the horizon',
      summary: 'In Perspective projection, the Center of Projection (your eye!) is at a finite distance d. Rays converge toward the amber COP sphere. Objects farther away appear smaller (divided by z/d), and parallel depth lines meet at a Vanishing Point!',
      why: 'Perspective gives scenes the depth cues people expect from cameras and everyday vision.',
      steps: [
        '<strong>Step 1:</strong> Place the eye (COP) at finite distance d in front of the View Plane.',
        '<strong>Step 2:</strong> Connect every 3D vertex straight to the COP (amber converging rays).',
        '<strong>Step 3:</strong> Use similar triangles: x_p = x / (z/d) and y_p = y / (z/d).'
      ],
      tryText: '<strong>Try this:</strong> Drag the <em>Translate Z (tz)</em> slider back and forth—watch the house shrink as it moves farther away!',
      apply: () => modules.projections?.setPreset('perspective', { vp: 1, d: 4.5 })
    },
    {
      title: 'Perspective: 2-Point & 3-Point Vanishing Points',
      module: 'projections',
      analogy: 'Analogy: Looking at the corner of a skyscraper from the street',
      summary: 'The number of Vanishing Points equals how many principal axes (X, Y, Z) intersect the View Plane. Rotating the house sideways creates 2 Vanishing Points on the horizon; tilting it up/down creates 3 Vanishing Points!',
      why: 'Choosing one, two, or three vanishing points helps artists control how buildings and rooms feel from the viewer’s position.',
      steps: [
        '<strong>1-Point:</strong> Only Z-axis pierces the plane → 1 Vanishing Point (VPz).',
        '<strong>2-Point:</strong> X and Z axes pierce the plane → 2 VPs on the Horizon Line (verticals stay vertical).',
        '<strong>3-Point:</strong> X, Y, and Z all pierce the plane → 3 VPs (dramatic upward/downward tilt).'
      ],
      tryText: '<strong>Try this:</strong> Click <em>1-Point</em>, <em>2-Point</em>, and <em>3-Point</em> buttons and follow the dashed lines to VPx, VPy, VPz on the 2D panel.',
      apply: () => modules.projections?.setPreset('perspective', { vp: 2, d: 4.2 })
    },
    {
      title: 'Before We Begin: What Is Illumination?',
      module: 'illumination',
      analogy: 'Analogy: A flashlight reveals the shape of a ball and the finish of its surface',
      summary: 'Illumination is the light that reaches a surface and reflects toward the viewer. A graphics model estimates each point’s brightness from the light, the surface direction and material, and the viewer’s position.',
      why: 'Lighting makes a 3D object look rounded, flat, glossy, or matte. Without it, surfaces lose the shading cues that help us read shape and material.',
      steps: [
        '<strong>Step 1:</strong> A light source sends light toward the object.',
        '<strong>Step 2:</strong> The surface normal and material determine how much light is absorbed or reflected.',
        '<strong>Step 3:</strong> Ambient, diffuse, and specular light combine into the color we see.'
      ],
      tryText: '<strong>Try this:</strong> Drag the bulb around the sphere. Change Ambient, Diffuse, and Specular one at a time to see what each contributes.',
      apply: () => modules.illumination?.setPreset({ shade: 'phong', ka: 0.2, ia: 0.8, kd: 0.7, ks: 0.3, n: 24, vectors: true })
    },
    {
      title: 'Illumination: 3 Factors & Ambient Light',
      module: 'illumination',
      analogy: 'Analogy: Daylight bouncing off a glass building onto a shaded street',
      summary: 'Lighting depends on 3 factors: the Light Source, the Surface, and the Observer. First comes Ambient Illumination (Ia·ka)—indirect background light that has bounced everywhere in the room so shadows aren\'t pitch black.',
      why: 'Ambient light keeps shaded areas visible, so objects do not disappear into black when direct light misses them.',
      steps: [
        '<strong>Step 1:</strong> Light Source can be Point (bulb), Parallel (sun), or Distributed (tubelight).',
        '<strong>Step 2:</strong> Ambient light ignores angles and hits every surface point equally.',
        '<strong>Step 3:</strong> Formula: I_amb = ka × Ia (e.g., 0.4 × 80 = 32 from your notes!).'
      ],
      tryText: '<strong>Try this:</strong> Set Diffuse (kd) and Specular (ks) to 0, or open the <em>PDF Problems</em> tab on the right to load Problem 1.',
      apply: () => modules.illumination?.setPreset({ shade: 'phong', ka: 0.4, ia: 0.8, kd: 0.0, ks: 0.0, n: 16, vectors: true })
    },
    {
      title: 'Illumination: Diffuse Reflection (Lambert\'s Cosine Law)',
      module: 'illumination',
      analogy: 'Analogy: A rough matte chalk wall lit straight-on vs. at a shallow angle',
      summary: 'Rough surfaces scatter light evenly in all directions (Diffuse reflection). Brightness depends ONLY on the angle θ between the Surface Normal (N) and Light Vector (L). Facing the light (θ=0°) gives 100% brightness; grazing at 90° gives 0%.',
      why: 'This model gives matte surfaces their shape cues and is used in real-time lighting because it is simple to compute.',
      steps: [
        '<strong>Step 1:</strong> Find the sage Normal vector N (perpendicular to the sphere surface).',
        '<strong>Step 2:</strong> Find the amber Light vector L pointing toward the light bulb.',
        '<strong>Step 3:</strong> Multiply using dot product: I_diff = Ip · kd · cos(θ) = Ip · kd · (N · L).'
      ],
      tryText: '<strong>Try this:</strong> Click anywhere on the sphere or drag the yellow bulb—watch θ and I_diff update live in the Step-by-Step box!',
      apply: () => modules.illumination?.setPreset({ shade: 'phong', ka: 0.15, ia: 0.8, kd: 0.85, ks: 0.0, n: 16, vectors: true })
    },
    {
      title: 'Illumination: Phong Specular Highlights (N, L, R, V)',
      module: 'illumination',
      analogy: 'Analogy: Sunlight glinting off a polished metal car hood into your eyes',
      summary: 'Shiny surfaces reflect light like a mirror along Reflection vector R. You only see the bright white Specular highlight when your View vector V aligns closely with R! Higher shininess n creates a tighter, sharper highlight.',
      why: 'Specular highlights tell the viewer whether a material looks glossy, polished, or rough.',
      steps: [
        '<strong>Step 1:</strong> Mirror L across Normal N to get the emerald Reflection vector R.',
        '<strong>Step 2:</strong> Measure angle φ between R and the rose Observer vector V.',
        '<strong>Step 3:</strong> Raise to shininess power n: I_spec = Ip · ks · cosⁿ(φ) = Ip · ks · (R · V)ⁿ.'
      ],
      tryText: '<strong>Try this:</strong> Slide <em>Shininess n</em> from 4 up to 128 and move the <em>Observer Azimuth</em> to chase the specular highlight!',
      apply: () => modules.illumination?.setPreset({ shade: 'phong', ka: 0.2, ia: 0.8, kd: 0.7, ks: 0.9, n: 48, vectors: true })
    },
    {
      title: 'Shading Models: Flat vs. Gouraud (Mach Bands) vs. Phong',
      module: 'illumination',
      analogy: 'Analogy: Coloring a mosaic tile-by-tile vs. blending corners vs. painting every pixel',
      summary: 'How often should the GPU run the Phong equation? Flat runs it once per triangle; Gouraud runs it at corners (vertices) and blends colors—causing Mach Band stripes and missed highlights! Phong blends Normals per-pixel for perfection.',
      why: 'Comparing these methods shows the trade-off between speed and smooth, accurate highlights on a 3D surface.',
      steps: [
        '<strong>Flat Shading:</strong> 1 normal per polygon face → crisp faceted low-poly look.',
        '<strong>Gouraud Shading:</strong> Compute color at vertices, interpolate color → Mach Bands on coarse meshes!',
        '<strong>Phong Shading:</strong> Interpolate Normal N across every pixel → smooth, accurate highlights.'
      ],
      tryText: '<strong>Try this:</strong> Mesh Subdivision is set to <em>Low (10×8)</em>—switch between <em>Flat</em>, <em>Gouraud</em>, and <em>Phong</em> to spot Mach bands!',
      apply: () => modules.illumination?.setPreset({ shade: 'gouraud', detail: 1, ka: 0.2, kd: 0.7, ks: 0.9, n: 48 })
    },
    {
      title: 'Before We Begin: What Is a Color Model?',
      module: 'colors',
      analogy: 'Analogy: Different recipes describe the same color for a screen, printer, or artist',
      summary: 'A color model is a coordinate system that describes a color with numbers. RGB describes emitted red, green, and blue light; CMYK describes printing inks; HSV separates hue, vividness, and brightness.',
      why: 'Color numbers need to match the job. A model helps specify, adjust, convert, and reproduce colors across screens, printers, and graphics software.',
      steps: [
        '<strong>Step 1:</strong> Choose the task: display light, printed ink, or intuitive color picking.',
        '<strong>Step 2:</strong> Describe the color with that model’s components.',
        '<strong>Step 3:</strong> Convert the coordinates when the color moves to another device or workflow.'
      ],
      tryText: '<strong>Try this:</strong> Move an RGB slider. Watch the swatch change while the lab shows the same color as RGB, CMYK, HSV, and YIQ values.',
      apply: () => modules.colors?.setPreset({ view: 'both3d', cylinder: false, lab: 'rgb', r: 213, g: 138, b: 98 })
    },
    {
      title: 'Color Models: 3D RGB Additive Cube & Grayscale Axis',
      module: 'colors',
      analogy: 'Analogy: Three colored spotlights (Red, Green, Blue) shining onto a dark stage',
      summary: 'RGB is an Additive model used in monitors and cameras (OpenCV). You start with Black (0, 0, 0) and ADD Red, Green, and Blue light. Mixing all three at 255 gives pure White (1, 1, 1) along the central Grayscale diagonal!',
      why: 'Screens create color with light, so RGB values directly control the red, green, and blue emitters in each pixel.',
      steps: [
        '<strong>Step 1:</strong> Place Black at (0,0,0) and Red, Green, Blue on the 3 main axes.',
        '<strong>Step 2:</strong> Secondary colors sit at opposite corners: R+G=Yellow, G+B=Cyan, R+B=Magenta.',
        '<strong>Step 3:</strong> Equal amounts (R = G = B) trace the dashed Grayscale Axis from Black to White.'
      ],
      tryText: '<strong>Try this:</strong> Slide <em>RGB Cube Slice (Z/B)</em> to cut inside the cube, and watch the white dot track your color!',
      apply: () => modules.colors?.setPreset({ view: 'both3d', cylinder: false, lab: 'rgb', r: 56, g: 189, b: 248 })
    },
    {
      title: 'Color Models: HSV Perceptual Cone & Hue Sectors',
      module: 'colors',
      analogy: 'Analogy: How an artist picks paint—choose color (Hue), purity (Saturation), brightness (Value)',
      summary: 'Humans don\'t think "give me 22% red + 74% green"—we think in Hue, Saturation, and Value! The HSV Cone places Hue around a 360° wheel, Saturation from gray center (0) to pure rim (1), and Value from Black tip (0%) to bright top (100%).',
      why: 'HSV is useful in color pickers because hue, vividness, and brightness can be adjusted separately.',
      steps: [
        '<strong>Hue (H: 0°–360°):</strong> Color angle (0° Red, 60° Yellow, 120° Green, 180° Cyan, 240° Blue, 300° Magenta).',
        '<strong>Saturation (S: 0–100%):</strong> Distance from center axis (0% = gray, 100% = vivid color).',
        '<strong>Value (V: 0–100%):</strong> Height from black bottom apex up to full brightness.'
      ],
      tryText: '<strong>Try this:</strong> Adjust the H, S, V sliders on the left and watch the locator move inside BOTH the Cone and RGB Cube!',
      apply: () => modules.colors?.setPreset({ view: 'both3d', cylinder: false, lab: 'hsv', r: 16, g: 185, b: 129 })
    },
    {
      title: 'Color Models: CMYK Subtractive Print vs. RGB Display',
      module: 'colors',
      analogy: 'Analogy: Colored ink filters on white paper absorbing light instead of emitting it',
      summary: 'Printers cannot emit light—they start with white paper and use Cyan, Magenta, and Yellow inks to ABSORB (subtract) Red, Green, and Blue light! That\'s why CMY = 1 − RGB, and Black (Key, K) is added for crisp text and deep shadows.',
      why: 'Print uses ink on reflective paper, so it must remove light; the CMYK model matches that physical process.',
      steps: [
        '<strong>Negative Pairs:</strong> Cyan absorbs Red (1−R), Magenta absorbs Green (1−G), Yellow absorbs Blue (1−B).',
        '<strong>Pairwise Mixes:</strong> Magenta+Cyan = Blue, Cyan+Yellow = Green, Magenta+Yellow = Red.',
        '<strong>All Three (C+M+Y):</strong> Absorbs all light → Black (plus Key K ink for pure printing black).'
      ],
      tryText: '<strong>Try this:</strong> Drag <em>Circle Overlap</em> and <em>Black Key (K)</em> below the diagrams to compare light addition vs. ink subtraction!',
      apply: () => modules.colors?.setPreset({ view: 'cmyk' })
    },
    {
      title: 'Color Models: YIQ TV Broadcast & Color Gamut',
      module: 'colors',
      analogy: 'Analogy: Splitting a TV signal so old Black & White TVs still get a picture',
      summary: 'YIQ was invented for color Television broadcasting! It separates Luminance Y (grayscale brightness, which B&W TVs display alone) from Chrominance I and Q (color information), using a 3×3 matrix transform from RGB.',
      why: 'Separating brightness from color let older black-and-white televisions show the luminance while color sets used all three channels.',
      steps: [
        '<strong>Step 1 (Luminance Y):</strong> Y = 0.299R + 0.587G + 0.114B (Notice human eyes are most sensitive to Green!).',
        '<strong>Step 2 (Chrominance I, Q):</strong> Encode orange-blue (I) and purple-green (Q) color differences.',
        '<strong>Step 3 (Gamut):</strong> Compare what glowing RGB screens can show vs. the smaller CMYK print polygon.'
      ],
      tryText: '<strong>Try this:</strong> Change the color sliders on the left and watch the <em>Luminance Only (B&W TV)</em> tile update live!',
      apply: () => modules.colors?.setPreset({ view: 'yiq' })
    },
    {
      title: 'Step-by-Step Color Conversion Lab (All Spaces Live)',
      module: 'colors',
      analogy: 'Analogy: Translating the same word into four languages at the exact same time',
      summary: 'Every single color has equivalent coordinates in RGB, CMYK, HSV, and YIQ. Here you can inspect every algebraic step—from normalizing 0–255 to computing 1−RGB, Hue sector angles, and the 3×3 YIQ matrix product.',
      why: 'Conversion matters when the same color must move between displays, printers, editing tools, and broadcast systems.',
      steps: [
        '<strong>Step 1:</strong> Normalize R, G, B by dividing by 255 into [0, 1].',
        '<strong>Step 2:</strong> Compute CMY = 1 − RGB, then extract Key K = min(C, M, Y).',
        '<strong>Step 3:</strong> Compute HSV sector & YIQ broadcast matrix using your active color!'
      ],
      tryText: '<strong>Try this:</strong> Drag any RGB or HSV slider on the left and watch all four step-by-step cards recalculate in real time!',
      apply: () => modules.colors?.setPreset({ view: 'steps' })
    }
  ];

  function renderTex(el, tex, displayMode = true) {
    if (!el || typeof katex === 'undefined') return;
    try {
      katex.render(tex, el, { displayMode, throwOnError: false });
    } catch (e) {
      el.textContent = tex;
    }
  }

  function renderInlineMath(root) {
    if (!root || typeof katex === 'undefined') return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement && ['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE'].includes(node.parentElement.tagName)) continue;
      if (node.nodeValue && node.nodeValue.includes('$')) nodes.push(node);
    }
    nodes.forEach((textNode) => {
      const str = textNode.nodeValue;
      const regex = /\$\$([^$]+)\$\$|\$([^$\n]+)\$/g;
      if (!regex.test(str)) return;
      regex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let match;
      while ((match = regex.exec(str)) !== null) {
        if (match.index > lastIdx) {
          frag.appendChild(document.createTextNode(str.slice(lastIdx, match.index)));
        }
        const span = document.createElement('span');
        const isBlock = Boolean(match[1]);
        const tex = (match[1] || match[2]).trim();
        try {
          katex.render(tex, span, { displayMode: isBlock, throwOnError: false });
        } catch (e) {
          span.textContent = match[0];
        }
        frag.appendChild(span);
        lastIdx = regex.lastIndex;
      }
      if (lastIdx < str.length) {
        frag.appendChild(document.createTextNode(str.slice(lastIdx)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  function updateTeacherBanner(slideIdx) {
    const slide = SLIDES[slideIdx];
    if (!slide) return;
    const badge = document.getElementById('teacher-slide-badge');
    const heading = document.getElementById('teacher-slide-heading');
    const analogy = document.getElementById('teacher-analogy');
    const summary = document.getElementById('teacher-summary');
    const why = document.getElementById('teacher-why');
    const stepsEl = document.getElementById('teacher-steps');
    const tryEl = document.getElementById('teacher-try');

    if (badge) badge.textContent = `LESSON ${slideIdx + 1} / ${SLIDES.length}`;
    if (heading) heading.textContent = slide.title;
    if (analogy) analogy.textContent = slide.analogy;
    if (summary) summary.textContent = slide.summary;
    if (why) why.textContent = slide.why || 'This idea helps us choose the right way to create, shade, or display a scene.';
    if (stepsEl) {
      stepsEl.innerHTML = slide.steps.map((s) => `<li>${s}</li>`).join('');
    }
    if (tryEl) tryEl.innerHTML = slide.tryText;
  }

  function switchModule(modName) {
    if (!modules[modName]) return;
    activeModule = modName;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.module === modName);
    });
    document.querySelectorAll('.module').forEach((sec) => {
      const isActive = sec.id === `module-${modName}`;
      sec.classList.toggle('active', isActive);
      sec.classList.toggle('visible', isActive);
    });
    requestAnimationFrame(() => {
      modules[modName].onActivate?.();
      modules[modName].resize?.();
    });
  }

  function goToSlide(idx) {
    currentSlideIdx = (idx + SLIDES.length) % SLIDES.length;
    document.getElementById('deckViewport')?.scrollTo({ top: 0, behavior: 'smooth' });
    const slide = SLIDES[currentSlideIdx];
    switchModule(slide.module);
    updateTeacherBanner(currentSlideIdx);
    requestAnimationFrame(() => {
      slide.apply?.();
      modules[slide.module]?.resize?.();
    });
    updatePresenterUI();
  }

  function updatePresenterUI() {
    const slide = SLIDES[currentSlideIdx];
    const counter = document.getElementById('slide-counter');
    const title = document.getElementById('slide-title');
    if (counter) counter.textContent = `${currentSlideIdx + 1} / ${SLIDES.length}`;
    if (title) title.textContent = slide.title;
    document.querySelectorAll('.slide-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === currentSlideIdx);
    });
  }

  function toggleHideUI(force) {
    const next = typeof force === 'boolean' ? force : !document.body.classList.contains('ui-hidden');
    document.body.classList.toggle('ui-hidden', next);
    document.getElementById('btn-show-ui')?.classList.toggle('hidden', !next);
    const lbl = document.getElementById('hide-ui-label');
    if (lbl) lbl.textContent = next ? 'Show UI' : 'Hide UI';
    requestAnimationFrame(() => {
      modules[activeModule]?.resize?.();
    });
  }

  function toggleTeacherGuide(force) {
    const banner = document.getElementById('teacher-banner');
    const btn = document.getElementById('btn-teacher');
    if (!banner) return;
    const shouldShow = typeof force === 'boolean' ? force : banner.classList.contains('hidden');
    banner.classList.toggle('hidden', !shouldShow);
    btn?.classList.toggle('active-toggle', shouldShow);
    requestAnimationFrame(() => {
      modules[activeModule]?.resize?.();
    });
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function setupTooltips() {
    const tipEl = document.getElementById('tooltip');
    if (!tipEl) return;
    let activeTarget = null;

    document.addEventListener('pointerover', (e) => {
      const target = e.target.closest('[data-tip]');
      if (!target) return;
      activeTarget = target;
      tipEl.textContent = target.dataset.tip;
      tipEl.classList.remove('hidden');
      positionTip(e);
    });

    document.addEventListener('pointermove', (e) => {
      if (!activeTarget || tipEl.classList.contains('hidden')) return;
      positionTip(e);
    });

    document.addEventListener('pointerout', (e) => {
      if (activeTarget && !activeTarget.contains(e.relatedTarget)) {
        activeTarget = null;
        tipEl.classList.add('hidden');
      }
    });

    function positionTip(e) {
      const pad = 14;
      const rect = tipEl.getBoundingClientRect();
      let x = e.clientX + pad;
      let y = e.clientY + pad;
      if (x + rect.width > window.innerWidth - 10) x = e.clientX - rect.width - pad;
      if (y + rect.height > window.innerHeight - 10) y = e.clientY - rect.height - pad;
      tipEl.style.left = `${Math.max(8, x)}px`;
      tipEl.style.top = `${Math.max(8, y)}px`;
    }
  }

  function initPresenterDots() {
    const dotsWrap = document.getElementById('slide-dots');
    if (!dotsWrap) return;
    dotsWrap.innerHTML = '';
    SLIDES.forEach((s, i) => {
      const dot = document.createElement('button');
      dot.className = 'slide-dot' + (i === 0 ? ' active' : '');
      dot.title = `${i + 1}. ${s.title}`;
      dot.setAttribute('aria-label', s.title);
      dot.addEventListener('click', () => goToSlide(i));
      dotsWrap.appendChild(dot);
    });
  }

  function bindGlobalEvents() {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mod = btn.dataset.module;
        const firstSlide = SLIDES.findIndex((s) => s.module === mod);
        if (firstSlide >= 0) {
          goToSlide(firstSlide);
        } else switchModule(mod);
      });
    });

    document.getElementById('btn-teacher')?.addEventListener('click', () => toggleTeacherGuide());
    document.getElementById('btn-teacher-collapse')?.addEventListener('click', (e) => {
      const banner = document.getElementById('teacher-banner');
      if (!banner) return;
      const isCompact = banner.classList.toggle('compact');
      e.target.textContent = isCompact ? 'Expand' : 'Compact';
      requestAnimationFrame(() => modules[activeModule]?.resize?.());
    });

    document.getElementById('btn-hide-ui')?.addEventListener('click', () => toggleHideUI());
    document.getElementById('btn-show-ui')?.addEventListener('click', () => toggleHideUI(false));
    document.getElementById('btn-fullscreen')?.addEventListener('click', toggleFullscreen);
    document.getElementById('btn-scroll-up')?.addEventListener('click', () => scrollLecture(-1));
    document.getElementById('btn-scroll-down')?.addEventListener('click', () => scrollLecture(1));
    document.getElementById('deckViewport')?.addEventListener('scroll', updateScrollControls, { passive: true });

    const modal = document.getElementById('notes-modal');
    document.getElementById('btn-notes')?.addEventListener('click', () => modal?.classList.remove('hidden'));
    document.getElementById('btn-close-notes')?.addEventListener('click', () => modal?.classList.add('hidden'));
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });

    document.getElementById('slide-prev')?.addEventListener('click', () => goToSlide(currentSlideIdx - 1));
    document.getElementById('slide-next')?.addEventListener('click', () => goToSlide(currentSlideIdx + 1));

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const viewport = document.querySelector('.deck-viewport');
      if (e.key === 'PageDown') {
        e.preventDefault();
        scrollLecture(1);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        scrollLecture(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        viewport?.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (e.key === 'End') {
        e.preventDefault();
        viewport?.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(currentSlideIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(currentSlideIdx - 1);
      } else if (e.key === 't' || e.key === 'T') {
        toggleTeacherGuide();
      } else if (e.key === 'h' || e.key === 'H') {
        toggleHideUI();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'n' || e.key === 'N') {
        modal?.classList.toggle('hidden');
      } else if (e.key === 'Escape') {
        modal?.classList.add('hidden');
        if (document.body.classList.contains('ui-hidden')) toggleHideUI(false);
      } else if (e.key === '1') goToSlide(SLIDES.findIndex((s) => s.module === 'projections'));
      else if (e.key === '2') goToSlide(SLIDES.findIndex((s) => s.module === 'illumination'));
      else if (e.key === '3') goToSlide(SLIDES.findIndex((s) => s.module === 'colors'));
    });

    window.addEventListener('resize', () => {
      fitDeckStage();
      modules[activeModule]?.resize?.();
      requestAnimationFrame(updateScrollControls);
    });
  }

  window.CGApp = {
    registerModule(name, api) {
      modules[name] = api;
    },
    switchModule,
    renderTex,
    renderInlineMath,
    getActiveModule: () => activeModule
  };

  document.addEventListener('DOMContentLoaded', () => {
    fitDeckStage();
    renderInlineMath(document.body);
    setupTooltips();
    initPresenterDots();
    bindGlobalEvents();

    Object.values(modules).forEach((m) => m.init?.());
    updateTeacherBanner(currentSlideIdx);
    updatePresenterUI();
    requestAnimationFrame(updateScrollControls);
    modules[activeModule]?.onActivate?.();
    modules[activeModule]?.resize?.();
  });
})();
