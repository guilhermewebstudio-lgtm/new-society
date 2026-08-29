(function () {
  const stage = document.getElementById('heroCoinStage');
  if (!stage) return;
  const canvas = document.getElementById('heroCanvas');
  const fallback = document.getElementById('badgeFallback');
  if (!canvas || !fallback) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = window.innerWidth < 860;

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  // Keep the lightweight CSS fallback (already visible) on mobile, reduced-motion,
  // no WebGL, or if Three.js failed to load — never block the page on this.
  if (reduceMotion || isSmall || !hasWebGL() || typeof THREE === 'undefined') {
    return;
  }

  canvas.style.display = 'block';
  fallback.style.display = 'none';

  const width = stage.clientWidth;
  const height = stage.clientHeight;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    canvas.style.display = 'none';
    fallback.style.display = '';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
  camera.position.set(0, 0, 9);

  const group = new THREE.Group();
  group.rotation.x = 0.12;
  scene.add(group);

  const texLoader = new THREE.TextureLoader();
  const badgeTex = texLoader.load('/img/badge.png');
  badgeTex.colorSpace = THREE.SRGBColorSpace || badgeTex.colorSpace;

  // Core plate — thin dark disc between the two faces, for real thickness
  const coreGeo = new THREE.CircleGeometry(2.5, 64);
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0b, metalness: 0.5, roughness: 0.6 });
  const coreDisc = new THREE.Mesh(coreGeo, coreMat);
  group.add(coreDisc);

  // Front face — the actual badge artwork (unlit so it always reads correctly,
  // regardless of how the point lights fall — the artwork already has its own baked shading)
  const frontGeo = new THREE.CircleGeometry(2.6, 64);
  const frontMat = new THREE.MeshBasicMaterial({
    map: badgeTex, transparent: true
  });
  const frontDisc = new THREE.Mesh(frontGeo, frontMat);
  frontDisc.position.z = 0.02;
  group.add(frontDisc);

  // Back face — same badge artwork, facing the opposite way. Rotating the mesh
  // 180° makes it face backward, and flipping its texture horizontally cancels
  // out the mirroring that rotation would otherwise cause — so it reads correctly,
  // not backwards, when the coin turns around.
  const backTex = texLoader.load('/img/badge.png');
  backTex.wrapS = THREE.RepeatWrapping;
  backTex.repeat.x = -1;
  backTex.offset.x = 1;
  const backFaceMat = new THREE.MeshBasicMaterial({
    map: backTex, transparent: true
  });
  const backFaceDisc = new THREE.Mesh(frontGeo.clone(), backFaceMat);
  backFaceDisc.rotation.y = Math.PI;
  backFaceDisc.position.z = -0.02;
  group.add(backFaceDisc);

  // Rim — thin metallic torus so the edge reads as a real object, not a flat card
  const rimGeo = new THREE.TorusGeometry(2.57, 0.045, 16, 100);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb7bac1, metalness: 0.9, roughness: 0.22 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  group.add(rim);

  // Lighting — key white, warm gold accent, soft rim light that orbits
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));

  const keyLight = new THREE.PointLight(0xffffff, 1.5, 24);
  keyLight.position.set(4, 4, 6);
  scene.add(keyLight);

  const goldLight = new THREE.PointLight(0xe0ab55, 1.1, 24);
  goldLight.position.set(-4, -2, 4);
  scene.add(goldLight);

  const rimLight = new THREE.PointLight(0xffffff, 0.7, 20);
  rimLight.position.set(0, -3, -3);
  scene.add(rimLight);

  let mouseX = 0, mouseY = 0;
  let rotY = 0, rotX = 0;
  window.addEventListener('mousemove', function (e) {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let tabVisible = true;
  document.addEventListener('visibilitychange', function () {
    tabVisible = !document.hidden;
  });

  let base = 0;
  let raf;
  function animate() {
    raf = requestAnimationFrame(animate);
    if (!tabVisible) return;
    base += 0.0024;
    rotY += (mouseX * 0.32 - rotY) * 0.045;
    rotX += (-mouseY * 0.16 - rotX) * 0.045;
    group.rotation.y = base + rotY;
    group.rotation.x = 0.12 + rotX;
    rimLight.position.x = Math.sin(base * 2) * 5;
    rimLight.position.z = Math.cos(base * 2) * 5 - 2;
    renderer.render(scene, camera);
  }
  animate();

  let resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (window.innerWidth < 860) {
        cancelAnimationFrame(raf);
        canvas.style.display = 'none';
        fallback.style.display = '';
        return;
      }
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }, 150);
  });
})();
