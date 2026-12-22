// Hopf fibration, sampled data and the distance graph.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.getElementById('hero-field');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const hero = canvas.closest('.hero');
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      const tau = Math.PI * 2;
      const segmentsPerFiber = 96;
      const samplesPerFiber = 16;
      const latitudeBands = [
        { theta: 0.52, count: 8, offset: 0, color: [91, 204, 180] },
        { theta: 1.05, count: 12, offset: 0.5, color: [145, 231, 169] },
        { theta: 1.52, count: 16, offset: 0, color: [207, 255, 127] }
      ];
      const fibers = [];
      const samples = [];
      const projected = [];
      let width = 0;
      let height = 0;
      let frameId = 0;
      let visible = true;
      let start = 0;
      let mode = 'curves';
      let epsilon = 0.24;
      let nearbyEdges = [];

      // Hopf fiber over (sin θ cos φ, sin θ sin φ, cos θ):
      // (z₁,z₂) = (cos(θ/2)eⁱ⁽ᵗ⁺ᵠ⁾, sin(θ/2)eⁱᵗ) ∈ S³ ⊂ ℂ².
      // Stereographic projection (x₁,x₂,x₃)/(1−x₄) sends every selected fiber to a circle in ℝ³.
      for (const [bandIndex, band] of latitudeBands.entries()) {
        const a = Math.cos(band.theta / 2);
        const b = Math.sin(band.theta / 2);
        for (let k = 0; k < band.count; k++) {
          const phi = tau * (k + band.offset) / band.count;
          const points = [];
          for (let i = 0; i < segmentsPerFiber; i++) {
            const t = tau * i / segmentsPerFiber;
            const denominator = 1 - b * Math.sin(t);
            const point = {
              x: a * Math.cos(t + phi) / denominator,
              y: a * Math.sin(t + phi) / denominator,
              z: b * Math.cos(t) / denominator,
              band: bandIndex,
              screen: { x: 0, y: 0, z: 0 }
            };
            points.push(point);
            projected.push(point);
            if (i % (segmentsPerFiber / samplesPerFiber) === 0) samples.push(point);
          }
          fibers.push({ points, band: bandIndex });
        }
      }

      // The proximity graph is the 1-skeleton of the Vietoris–Rips complex:
      // add an edge exactly when the sampled points' 3D Euclidean distance is at most ε.
      const possibleEdges = [];
      for (let i = 0; i < samples.length; i++) {
        for (let j = i + 1; j < samples.length; j++) {
          const a = samples[i];
          const b = samples[j];
          const distanceSquared = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
          if (distanceSquared <= 0.42 ** 2) possibleEdges.push({ a, b, distanceSquared });
        }
      }
      const controls = hero.querySelectorAll('[data-hopf-mode]');
      const rangeGroup = hero.querySelector('.hopf-range');
      const range = hero.querySelector('#hopf-epsilon');
      const metric = hero.querySelector('#hopf-metric');
      const epsilonValue = hero.querySelector('#hopf-epsilon-value');

      function updateGraph() {
        nearbyEdges = possibleEdges.filter(edge => edge.distanceSquared <= epsilon ** 2);
      }
      function updateControls() {
        controls.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.hopfMode === mode)));
        rangeGroup.hidden = mode !== 'graph';
        epsilonValue.textContent = epsilon.toFixed(2);
        metric.textContent = mode === 'curves' ? `${fibers.length}개 원 섬유 · S³의 입체사영`
          : mode === 'points' ? `${samples.length}개 표본 점 · 3차원 점군`
          : `${samples.length}개 점 · ${nearbyEdges.length.toLocaleString('ko-KR')}개 연결`;
      }
      updateGraph();
      updateControls();
      controls.forEach(button => button.addEventListener('click', () => {
        mode = button.dataset.hopfMode;
        updateControls();
        if (reducedMotion.matches) draw(0);
      }));
      range.addEventListener('input', () => {
        epsilon = Number(range.value);
        updateGraph();
        updateControls();
        if (reducedMotion.matches) draw(0);
      });

      function draw(time) {
        if (!width || !height) return;
        const mobile = width < 720;
        const t = reducedMotion.matches ? 0 : time * 0.00018;
        pointer.x += (pointer.targetX - pointer.x) * 0.055;
        pointer.y += (pointer.targetY - pointer.y) * 0.055;
        const rotationY = 0.58 + t * 0.40 + pointer.x * 0.48;
        const rotationX = 0.58 + Math.sin(t * 0.72) * 0.15 + pointer.y * 0.34;
        const cosY = Math.cos(rotationY), sinY = Math.sin(rotationY);
        const cosX = Math.cos(rotationX), sinX = Math.sin(rotationX);
        const scale = Math.min(width * (mobile ? 0.174 : 0.106), height * (mobile ? 0.135 : 0.192));
        const centerX = width * (mobile ? 0.55 : 0.74);
        const centerY = height * (mobile ? 0.40 : 0.52);
        const camera = 7;
        ctx.clearRect(0, 0, width, height);

        for (const point of projected) {
          const x1 = point.x * cosY + point.z * sinY;
          const z1 = -point.x * sinY + point.z * cosY;
          const y2 = point.y * cosX - z1 * sinX;
          const z2 = point.y * sinX + z1 * cosX;
          const perspective = camera / (camera + z2);
          point.screen.x = centerX + x1 * scale * perspective;
          point.screen.y = centerY + y2 * scale * perspective;
          point.screen.z = z2;
        }

        const depthLevels = 6;
        const depth = z => Math.max(0, Math.min(depthLevels - 1, Math.floor((2.36 - z) / 4.72 * depthLevels)));
        const paths = latitudeBands.map(() => Array.from({ length: depthLevels }, () => new Path2D()));
        if (mode === 'curves') {
          for (const { points, band } of fibers) {
            for (let i = 0; i < points.length; i++) {
              const a = points[i].screen;
              const b = points[(i + 1) % points.length].screen;
              const path = paths[band][depth((a.z + b.z) / 2)];
              path.moveTo(a.x, a.y);
              path.lineTo(b.x, b.y);
            }
          }
          ctx.lineCap = 'round';
          for (let level = 0; level < depthLevels; level++) {
            for (const [bandIndex, band] of latitudeBands.entries()) {
              const rgb = band.color.join(',');
              const alpha = 0.23 + level * 0.105;
              ctx.strokeStyle = `rgba(${rgb},${alpha * 0.22})`;
              ctx.lineWidth = (mobile ? 2.0 : 2.8) + level * 0.14;
              ctx.stroke(paths[bandIndex][level]);
              ctx.strokeStyle = `rgba(${rgb},${alpha})`;
              ctx.lineWidth = (mobile ? 0.65 : 0.85) + level * 0.12;
              ctx.stroke(paths[bandIndex][level]);
            }
          }
        } else if (mode === 'graph') {
          const graphPaths = Array.from({ length: depthLevels }, () => new Path2D());
          for (const { a, b } of nearbyEdges) {
            const path = graphPaths[depth((a.screen.z + b.screen.z) / 2)];
            path.moveTo(a.screen.x, a.screen.y);
            path.lineTo(b.screen.x, b.screen.y);
          }
          for (let level = 0; level < depthLevels; level++) {
            ctx.strokeStyle = `rgba(160,232,186,${0.06 + level * 0.048})`;
            ctx.lineWidth = mobile ? 0.65 : 0.95;
            ctx.stroke(graphPaths[level]);
          }
        }

        if (mode !== 'curves') {
          const pointPaths = latitudeBands.map(() => Array.from({ length: depthLevels }, () => new Path2D()));
          for (const sample of samples) {
            const { x, y, z } = sample.screen;
            const level = depth(z);
            const radius = (mobile ? 1.15 : 1.5) + level * 0.17;
            const path = pointPaths[sample.band][level];
            path.moveTo(x + radius, y);
            path.arc(x, y, radius, 0, tau);
          }
          for (let level = 0; level < depthLevels; level++) {
            for (const [bandIndex, band] of latitudeBands.entries()) {
              ctx.fillStyle = `rgba(${band.color.join(',')},${0.25 + level * 0.12})`;
              ctx.fill(pointPaths[bandIndex][level]);
            }
          }
        }
      }

      function resize() {
        const rect = canvas.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw(0);
      }
      function animate(now) {
        frameId = 0;
        if (!visible || reducedMotion.matches || document.hidden) return;
        if (!start) start = now;
        draw(now - start);
        frameId = requestAnimationFrame(animate);
      }
      function resume() {
        if (!frameId && visible && !reducedMotion.matches && !document.hidden) frameId = requestAnimationFrame(animate);
      }
      function pause() {
        if (frameId) cancelAnimationFrame(frameId);
        frameId = 0;
      }
      hero.addEventListener('pointermove', event => {
        if (reducedMotion.matches || event.pointerType === 'touch') return;
        const bounds = hero.getBoundingClientRect();
        pointer.targetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
        pointer.targetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { pointer.targetX = 0; pointer.targetY = 0; });
      if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
      else window.addEventListener('resize', resize, { passive: true });
      if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (visible) resume(); else pause();
      }, { rootMargin: '40px' }).observe(hero);
      document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else resume(); });
      reducedMotion.addEventListener('change', () => {
        pause();
        if (reducedMotion.matches) { pointer.x = pointer.y = pointer.targetX = pointer.targetY = 0; draw(0); }
        else resume();
      });
      resize();
      resume();
    }
  }

  // Keep the header readable during scroll and expose section content progressively.
  const progress = document.querySelector('.scroll-progress');
  let scrollFrame = 0;
  function updateScroll() {
    scrollFrame = 0;
    const top = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    document.body.classList.toggle('is-scrolled', top > 24);
    if (progress) progress.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, top / total)) : 0})`;
  }
  window.addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }, { passive: true });
  updateScroll();

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    document.body.classList.add('motion-ready');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.13 });
    document.querySelectorAll('.reveal, .project-card').forEach(node => observer.observe(node));
    const collection = document.getElementById('project-collection');
    if (collection) new MutationObserver(() => {
      collection.querySelectorAll('.project-card:not(.revealed)').forEach(node => observer.observe(node));
    }).observe(collection, { childList: true });
  }
})();
