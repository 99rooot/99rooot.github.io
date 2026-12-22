// Decorative parametric surface. No external graphics or animation framework.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.getElementById('hero-field');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const hero = canvas.closest('.hero');
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      const major = 52;
      const minor = 22;
      let width = 0;
      let height = 0;
      let frameId = 0;
      let visible = true;
      let start = 0;
      const vertices = Array.from({ length: major * minor }, () => ({ x: 0, y: 0, z: 0 }));
      const tau = Math.PI * 2;

      function draw(time) {
        if (!width || !height) return;
        const mobile = width < 720;
        const t = reducedMotion.matches ? 0 : time * 0.00042;
        pointer.x += (pointer.targetX - pointer.x) * 0.065;
        pointer.y += (pointer.targetY - pointer.y) * 0.065;
        const rotationY = 0.42 + t * 0.42 + pointer.x * 0.45;
        const rotationX = 0.6 + Math.sin(t * 0.65) * 0.12 + pointer.y * 0.36;
        const cosY = Math.cos(rotationY), sinY = Math.sin(rotationY);
        const cosX = Math.cos(rotationX), sinX = Math.sin(rotationX);
        const scale = Math.min(width * (mobile ? 0.26 : 0.205), height * (mobile ? 0.205 : 0.295));
        const centerX = width * (mobile ? 0.64 : 0.76);
        const centerY = height * (mobile ? 0.48 : 0.5);
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < major; i++) {
          const u = i / major * tau;
          for (let j = 0; j < minor; j++) {
            const v = j / minor * tau;
            const twist = v + u * 1.6 + 0.38 * Math.sin(3 * u + t * 1.7);
            const radius = 0.48 + 0.13 * Math.sin(3 * u - 2 * v + t * 2);
            const ring = 1.2 + radius * Math.cos(twist);
            const x = ring * Math.cos(u);
            const y = radius * Math.sin(twist) + 0.18 * Math.sin(2 * u + t);
            const z = ring * Math.sin(u);
            const x1 = x * cosY + z * sinY;
            const z1 = -x * sinY + z * cosY;
            const y2 = y * cosX - z1 * sinX;
            const z2 = y * sinX + z1 * cosX;
            const perspective = 3.8 / (3.8 + z2);
            const point = vertices[i * minor + j];
            point.x = centerX + x1 * scale * perspective;
            point.y = centerY + y2 * scale * perspective;
            point.z = z2;
          }
        }

        // The rear grid is deliberately dimmer to give the surface depth.
        ctx.lineWidth = mobile ? 0.6 : 0.8;
        for (let i = 0; i < major; i++) {
          for (let j = 0; j < minor; j++) {
            const a = vertices[i * minor + j];
            const b = vertices[((i + 1) % major) * minor + j];
            const c = vertices[i * minor + (j + 1) % minor];
            const depth = Math.max(0, Math.min(1, (1.45 - a.z) / 2.9));
            const glow = 0.08 + depth * 0.47;
            ctx.strokeStyle = `rgba(165, 241, 196, ${glow.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(c.x, c.y);
            ctx.stroke();
          }
        }
        for (let i = 0; i < vertices.length; i += 2) {
          const p = vertices[i];
          const depth = Math.max(0, Math.min(1, (1.4 - p.z) / 2.8));
          const light = 0.15 + depth * 0.75;
          ctx.fillStyle = `rgba(199, 255, 126, ${light.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (mobile ? 0.6 : 0.85) + depth * 0.8, 0, tau);
          ctx.fill();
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
