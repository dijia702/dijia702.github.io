/* 首屏的渐进增强：文字、导航与静态构图不等待 WebGL。 */
const host = document.querySelector('[data-hero-scene]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 761px) and (pointer: fine)');
let dispose = null;
let pending = false;

async function mount() {
  if (!host || dispose || pending || reduced.matches || !desktop.matches) return;
  pending = true;
  let renderer;
  try {
    const THREE = await import('./vendor/three/three.module.min.js');
    if (reduced.matches || !desktop.matches) return;
    const canvas = host.querySelector('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setClearColor(0xf6f7f9, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .98;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-3.5, 3.5, 3.5, -3.5, .1, 60);
    camera.position.set(5.6, 3.4, 9);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xa1a9b8, 2.8));
    const key = new THREE.DirectionalLight(0xffffff, 3.4);
    key.position.set(-3, 6, 7); scene.add(key);
    const rim = new THREE.DirectionalLight(0xdce5ff, 3);
    rim.position.set(5, 2, -3); scene.add(rim);
    const group = new THREE.Group();
    group.rotation.set(-.08, -.1, -.12);
    scene.add(group);
    const red = new THREE.MeshStandardMaterial({ color: 0xb9251c, metalness: .22, roughness: .3 });
    const silver = new THREE.MeshStandardMaterial({ color: 0xc2c9d5, metalness: .55, roughness: .23 });
    const pieces = [];
    // 三段实体组成 Z；细小银色连接件表达搭建过程。
    function beam(width, height, depth, x, y, z, rotation, material, phase) {
      const shape = new THREE.Shape();
      const radius = .065, w = width / 2, h = height / 2;
      shape.moveTo(-w + radius, -h);
      shape.lineTo(w - radius, -h); shape.quadraticCurveTo(w, -h, w, -h + radius);
      shape.lineTo(w, h - radius); shape.quadraticCurveTo(w, h, w - radius, h);
      shape.lineTo(-w + radius, h); shape.quadraticCurveTo(-w, h, -w, h - radius);
      shape.lineTo(-w, -h + radius); shape.quadraticCurveTo(-w, -h, -w + radius, -h);
      const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .045, bevelThickness: .045, bevelSegments: 3, steps: 1, curveSegments: 5 });
      geometry.translate(0, 0, -depth / 2);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z); mesh.rotation.z = rotation;
      group.add(mesh); pieces.push({mesh, x, y, z, phase});
    }
    beam(3.45, .7, .76, 0, 1.65, .12, 0, red, 1);
    beam(.76, 4.12, .76, 0, 0, .12, -.68, red, 0);
    beam(3.45, .7, .76, 0, -1.65, .12, 0, red, -1);
    beam(.2, .92, 1.17, -1.16, 1.65, .02, 0, silver, 1);
    beam(.2, .92, 1.17, 1.16, -1.65, .02, 0, silver, -1);
    const ambientShape = new THREE.Mesh(new THREE.TorusGeometry(2.65, .011, 6, 90), silver);
    ambientShape.rotation.set(.2, .25, 0); ambientShape.position.z = -.8;
    group.add(ambientShape);
    let raf = 0, active = true, visible = true, entered = false;
    let targetX = -.08, targetY = -.1;
    let start = performance.now();
    const baseX = -.08, baseY = -.1;
    function render(now) {
      raf = 0;
      if (!active || !visible || document.hidden) return;
      const progress = Math.min(1, (now - start) / 800);
      const ease = 1 - Math.pow(1 - progress, 4);
      for (const p of pieces) { p.mesh.position.y = p.y + p.phase * .6 * (1 - ease); p.mesh.position.z = p.z + .25 * (1 - ease); }
      group.rotation.x += (targetX - group.rotation.x) * .095;
      group.rotation.y += (targetY - group.rotation.y) * .095;
      renderer.render(scene, camera);
      if (!entered) { host.dataset.rendered = 'true'; entered = true; }
      if (progress < 1 || Math.abs(targetX - group.rotation.x) + Math.abs(targetY - group.rotation.y) > .0004) raf = requestAnimationFrame(render);
    }
    function requestFrame() { if (active && visible && !document.hidden && !raf) raf = requestAnimationFrame(render); }
    function resize() {
      const {width, height} = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      const halfHeight = 3.05, aspect = width / height;
      camera.left = -halfHeight * aspect; camera.right = halfHeight * aspect;
      camera.top = halfHeight; camera.bottom = -halfHeight; camera.updateProjectionMatrix(); requestFrame();
    }
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host);
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; } requestFrame(); });
    observer.observe(host);
    function move(event) {
      const rect = host.getBoundingClientRect();
      targetY = baseY + ((event.clientX - rect.left) / rect.width - .5) * .26;
      targetX = baseX + ((event.clientY - rect.top) / rect.height - .5) * .14;
      requestFrame();
    }
    let idle;
    function pointer(event) { move(event); clearTimeout(idle); idle = setTimeout(reset, 1400); }
    function reset() { targetX = baseX; targetY = baseY; requestFrame(); }
    function visibility() { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; } requestFrame(); }
    function lost(event) { event.preventDefault(); cleanup(); host.dataset.fallback = 'context-lost'; }
    host.addEventListener('pointermove', pointer); host.addEventListener('pointerleave', reset);
    document.addEventListener('visibilitychange', visibility); canvas.addEventListener('webglcontextlost', lost);
    function cleanup() {
      active = false; cancelAnimationFrame(raf); clearTimeout(idle);
      resizeObserver.disconnect(); observer.disconnect();
      host.removeEventListener('pointermove', pointer); host.removeEventListener('pointerleave', reset);
      document.removeEventListener('visibilitychange', visibility); canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse(object => { object.geometry?.dispose(); }); red.dispose(); silver.dispose(); renderer.dispose();
      delete host.dataset.rendered; dispose = null;
    }
    dispose = cleanup; resize(); requestFrame();
  } catch {
    renderer?.dispose(); host.dataset.fallback = 'unavailable'; delete host.dataset.rendered;
  } finally { pending = false; }
}
function sync() { if (reduced.matches || !desktop.matches) dispose?.(); else mount(); }
reduced.addEventListener('change', sync); desktop.addEventListener('change', sync);
if (host) { if ('requestIdleCallback' in window) requestIdleCallback(sync, {timeout: 1200}); else setTimeout(sync, 30); }
