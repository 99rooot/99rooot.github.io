// A sampled tubular surface around the (2,3) torus knot.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.getElementById('hero-field');
  if (canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    const ctx = gl ? null : canvas.getContext('2d');
    if (gl || ctx) {
      const hero = canvas.closest('.hero');
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      const tau = Math.PI * 2;
      const sections = 144;
      const sides = 24;
      const majorRadius = 1.23;
      const minorRadius = 0.49;
      const tubeRadius = 0.255;
      const vertices = [];
      const faces = [];
      let width = 0;
      let height = 0;
      let frameId = 0;
      let visible = true;
      let start = 0;

      const length = v => Math.hypot(v.x, v.y, v.z);
      const normalize = v => {
        const magnitude = length(v);
        return { x: v.x / magnitude, y: v.y / magnitude, z: v.z / magnitude };
      };
      const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
      const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

      // The (2,3)-torus knot γ(t). Its tubular surface uses the Frenet frame
      // F(t,s) = γ(t) + r(cos(s)N(t) + sin(s)B(t)).
      // The mesh consists of uniformly sampled parameter pairs (t,s).
      for (let i = 0; i < sections; i++) {
        const t = tau * i / sections;
        const u = 2 * t, v = 3 * t;
        const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
        const rho = majorRadius + minorRadius * cv;
        const drho = -3 * minorRadius * sv;
        const ddrho = -9 * minorRadius * cv;
        const center = { x: rho * cu, y: rho * su, z: minorRadius * sv };
        const tangent = normalize({ x: drho * cu - 2 * rho * su, y: drho * su + 2 * rho * cu, z: 3 * minorRadius * cv });
        const acceleration = { x: (ddrho - 4 * rho) * cu - 4 * drho * su, y: (ddrho - 4 * rho) * su + 4 * drho * cu, z: -9 * minorRadius * sv };
        const tangentialAcceleration = dot(acceleration, tangent);
        const normal = normalize({
          x: acceleration.x - tangentialAcceleration * tangent.x,
          y: acceleration.y - tangentialAcceleration * tangent.y,
          z: acceleration.z - tangentialAcceleration * tangent.z
        });
        const binormal = cross(tangent, normal);
        for (let j = 0; j < sides; j++) {
          const s = tau * j / sides;
          const c = Math.cos(s), sn = Math.sin(s);
          const radial = { x: c * normal.x + sn * binormal.x, y: c * normal.y + sn * binormal.y, z: c * normal.z + sn * binormal.z };
          vertices.push({
            x: center.x + tubeRadius * radial.x,
            y: center.y + tubeRadius * radial.y,
            z: center.z + tubeRadius * radial.z,
            normal: radial,
            screen: { x: 0, y: 0, z: 0 },
            front: 0,
            light: 0
          });
        }
      }
      for (let i = 0; i < sections; i++) {
        const next = (i + 1) % sections;
        for (let j = 0; j < sides; j++) {
          const across = (j + 1) % sides;
          faces.push({
            a: vertices[i * sides + j], b: vertices[next * sides + j],
            c: vertices[next * sides + across], d: vertices[i * sides + across],
            crossSection: i % 3 === 0,
            sample: i % 6 === 0 && j % 4 === 0,
            z: 0
          });
        }
      }

      function createSurfaceRenderer(gl) {
        const vertexSource = `#version 300 es
          in vec3 aPosition;
          in vec3 aNormal;
          in vec2 aUV;
          uniform mat3 uRotation;
          uniform vec2 uCenter;
          uniform vec2 uScale;
          uniform float uCamera;
          uniform float uPixelRatio;
          uniform bool uPoints;
          out vec3 vNormal;
          out vec2 vUV;
          out float vDepth;
          void main() {
            vec3 p = uRotation * aPosition;
            vNormal = uRotation * aNormal;
            vUV = aUV;
            vDepth = p.z;
            float w = uCamera + p.z;
            const float nearPlane = 1.0;
            const float farPlane = 15.0;
            float z = (farPlane + nearPlane) / (farPlane - nearPlane) * w - 2.0 * farPlane * nearPlane / (farPlane - nearPlane);
            gl_Position = vec4(uCenter * w + p.xy * uScale * uCamera, z, w);
            if (uPoints) gl_Position.z -= 0.0015 * w;
            gl_PointSize = 3.4 * uPixelRatio;
          }`;
        const fragmentSource = `#version 300 es
          precision highp float;
          in vec3 vNormal;
          in vec2 vUV;
          in float vDepth;
          uniform bool uPoints;
          out vec4 color;
          float gridLine(float p) {
            float distanceToLine = abs(fract(p + 0.5) - 0.5);
            return 1.0 - smoothstep(0.25, 1.05, distanceToLine / max(fwidth(p), 0.0001));
          }
          void main() {
            vec3 n = normalize(vNormal);
            float illumination = max(0.0, dot(n, normalize(vec3(-0.40, -0.58, -0.78))));
            float front = clamp(-n.z, 0.0, 1.0);
            float rim = pow(1.0 - front, 2.6);
            float depth = clamp((2.2 - vDepth) / 4.4, 0.0, 1.0);
            if (uPoints) {
              if (front < 0.12) discard;
              float alpha = 1.0 - smoothstep(0.22, 0.5, length(gl_PointCoord - 0.5));
              color = vec4(0.78, 1.0, 0.50, alpha * (0.35 + 0.50 * illumination));
              return;
            }
            vec3 baseColor = vec3(0.035, 0.095, 0.064) + illumination * vec3(0.067, 0.17, 0.090);
            baseColor += rim * vec3(0.024, 0.065, 0.045);
            baseColor *= 0.77 + 0.23 * depth;
            float grid = max(gridLine(vUV.x * 42.0), gridLine(vUV.y * 16.0));
            vec3 lineColor = mix(vec3(0.22, 0.43, 0.28), vec3(0.57, 0.87, 0.55), illumination);
            float lineOpacity = grid * (0.36 + 0.48 * front);
            color = vec4(mix(baseColor, lineColor, lineOpacity), 1.0);
          }`;
        function shader(type, source) {
          const compiled = gl.createShader(type);
          gl.shaderSource(compiled, source);
          gl.compileShader(compiled);
          if (!gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(compiled));
          return compiled;
        }
        const program = gl.createProgram();
        gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSource));
        gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSource));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        const uniforms = Object.fromEntries(['uRotation', 'uCenter', 'uScale', 'uCamera', 'uPixelRatio', 'uPoints'].map(name => [name, gl.getUniformLocation(program, name)]));
        const data = [];
        const sampleData = [];
        const indices = [];
        for (let i = 0; i <= sections; i++) {
          for (let j = 0; j <= sides; j++) {
            const p = vertices[(i % sections) * sides + (j % sides)];
            const attributes = [p.x, p.y, p.z, p.normal.x, p.normal.y, p.normal.z, i / sections, j / sides];
            data.push(...attributes);
            if (i < sections && j < sides && i % 6 === 0 && j % 4 === 0) sampleData.push(...attributes);
            if (i < sections && j < sides) {
              const a = i * (sides + 1) + j;
              const b = a + sides + 1;
              indices.push(a, b, b + 1, a, b + 1, a + 1);
            }
          }
        }
        const stride = 8 * Float32Array.BYTES_PER_ELEMENT;
        function vertexArray(attributes) {
          const vao = gl.createVertexArray();
          gl.bindVertexArray(vao);
          const buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(attributes), gl.STATIC_DRAW);
          for (const [name, count, offset] of [['aPosition', 3, 0], ['aNormal', 3, 3], ['aUV', 2, 6]]) {
            const location = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, count, gl.FLOAT, false, stride, offset * Float32Array.BYTES_PER_ELEMENT);
          }
          return vao;
        }
        const mesh = vertexArray(data);
        const elementBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elementBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
        const samples = vertexArray(sampleData);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);
        return {
          draw(rotation, centerX, centerY, scale, camera, width, height) {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.useProgram(program);
            gl.uniformMatrix3fv(uniforms.uRotation, false, rotation);
            gl.uniform2f(uniforms.uCenter, 2 * centerX / width - 1, 1 - 2 * centerY / height);
            gl.uniform2f(uniforms.uScale, 2 * scale / width, -2 * scale / height);
            gl.uniform1f(uniforms.uCamera, camera);
            gl.uniform1f(uniforms.uPixelRatio, canvas.width / width);
            gl.uniform1i(uniforms.uPoints, 0);
            gl.bindVertexArray(mesh);
            gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
            gl.uniform1i(uniforms.uPoints, 1);
            gl.bindVertexArray(samples);
            gl.drawArrays(gl.POINTS, 0, sampleData.length / 8);
          }
        };
      }

      const surfaceRenderer = gl ? createSurfaceRenderer(gl) : null;

      function draw(time) {
        if (!width || !height) return;
        const mobile = width < 720;
        const t = reducedMotion.matches ? 0 : time * 0.00019;
        pointer.x += (pointer.targetX - pointer.x) * 0.065;
        pointer.y += (pointer.targetY - pointer.y) * 0.065;
        const rotationY = 0.37 + t * 0.38 + pointer.x * 0.48;
        const rotationX = -0.29 + Math.sin(t * 0.68) * 0.12 + pointer.y * 0.36;
        const cosY = Math.cos(rotationY), sinY = Math.sin(rotationY);
        const cosX = Math.cos(rotationX), sinX = Math.sin(rotationX);
        const roll = -0.17 + t * 0.10;
        const cosR = Math.cos(roll), sinR = Math.sin(roll);
        const scale = Math.min(width * (mobile ? 0.186 : 0.117), height * (mobile ? 0.14 : 0.215));
        const centerX = width * (mobile ? 0.56 : 0.746);
        const centerY = height * (mobile ? 0.40 : 0.50);
        const camera = 6.3;
        if (surfaceRenderer) {
          const rotation = new Float32Array([
            cosR * cosY - sinR * sinX * sinY, sinR * cosY + cosR * sinX * sinY, -cosX * sinY,
            -sinR * cosX, cosR * cosX, sinX,
            cosR * sinY + sinR * sinX * cosY, sinR * sinY - cosR * sinX * cosY, cosX * cosY
          ]);
          surfaceRenderer.draw(rotation, centerX, centerY, scale, camera, width, height);
          return;
        }
        ctx.clearRect(0, 0, width, height);

        for (const vertex of vertices) {
          const x1 = vertex.x * cosY + vertex.z * sinY;
          const z1 = -vertex.x * sinY + vertex.z * cosY;
          const y2 = vertex.y * cosX - z1 * sinX;
          const z2 = vertex.y * sinX + z1 * cosX;
          const perspective = camera / (camera + z2);
          vertex.screen.x = centerX + (x1 * cosR - y2 * sinR) * scale * perspective;
          vertex.screen.y = centerY + (x1 * sinR + y2 * cosR) * scale * perspective;
          vertex.screen.z = z2;

          const n = vertex.normal;
          const nx = n.x * cosY + n.z * sinY;
          const nz1 = -n.x * sinY + n.z * cosY;
          const ny = n.y * cosX - nz1 * sinX;
          const nz = n.y * sinX + nz1 * cosX;
          const nrx = nx * cosR - ny * sinR;
          const nry = nx * sinR + ny * cosR;
          vertex.front = Math.max(0, -nz);
          vertex.light = Math.max(0, -0.38 * nrx - 0.54 * nry - 0.75 * nz);
        }

        for (const face of faces) face.z = (face.a.screen.z + face.b.screen.z + face.c.screen.z + face.d.screen.z) / 4;
        faces.sort((a, b) => b.z - a.z);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (const face of faces) {
          const { a, b, c, d } = face;
          const av = a.screen, bv = b.screen, cv = c.screen, dv = d.screen;
          const front = (a.front + b.front + c.front + d.front) / 4;
          const light = (a.light + b.light + c.light + d.light) / 4;
          const intensity = 0.20 + 0.80 * light;
          const red = Math.round(12 + 24 * intensity);
          const green = Math.round(27 + 53 * intensity);
          const blue = Math.round(20 + 28 * intensity);
          ctx.beginPath();
          ctx.moveTo(av.x, av.y);
          ctx.lineTo(bv.x, bv.y);
          ctx.lineTo(cv.x, cv.y);
          ctx.lineTo(dv.x, dv.y);
          ctx.closePath();
          ctx.fillStyle = `rgba(${red},${green},${blue},${0.78 + 0.14 * front})`;
          ctx.fill();

          // Longitudinal curves follow the knot; spaced cross-sections keep the mesh legible.
          const alpha = 0.12 + 0.48 * front + 0.20 * light;
          ctx.strokeStyle = `rgba(162,235,167,${Math.min(0.88, alpha)})`;
          ctx.lineWidth = (mobile ? 0.52 : 0.72) + 0.36 * light;
          ctx.beginPath();
          ctx.moveTo(av.x, av.y);
          ctx.lineTo(bv.x, bv.y);
          if (face.crossSection) {
            ctx.moveTo(av.x, av.y);
            ctx.lineTo(dv.x, dv.y);
          }
          ctx.stroke();

          // Sparse, genuine samples on the same surface read as data points.
          if (face.sample && a.front > 0.25) {
            ctx.beginPath();
            ctx.arc(av.x, av.y, (mobile ? 0.8 : 1.15) + a.light * 0.65, 0, tau);
            ctx.fillStyle = `rgba(210,255,141,${0.40 + 0.48 * a.front})`;
            ctx.fill();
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
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
