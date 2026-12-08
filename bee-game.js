(() => {
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');
  const field = document.getElementById('playfield');
  const scoreLabel = document.getElementById('score');
  const toast = document.getElementById('toast');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, dpr = 1, lastTime = 0, score = 0, nextBeeAt = 0;
  const bee = { x: 0, y: 0, vx: 90, vy: 60, phase: 0, caught: false };
  let particles = [];
  const flowers = [];
  const rand = (min, max) => min + Math.random() * (max - min);

  function resize() {
    const rect = field.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flowers.length = 0;
    for (let i = 0; i < 9; i++) flowers.push({ x: (i + .5) * width / 9, y: height * rand(.76, .94), size: rand(10, 18), hue: [345, 45, 275, 195][i % 4], sway: rand(0, Math.PI * 2) });
    if (!bee.x || bee.x > width) bee.x = width * .5;
    if (!bee.y || bee.y > height) bee.y = height * .42;
  }
  window.addEventListener('resize', resize, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(field);

  function drawFlower(f, time) {
    const sway = Math.sin(time * .001 + f.sway) * 3;
    const x = f.x + sway, y = f.y;
    ctx.strokeStyle = '#438a48'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 5); ctx.quadraticCurveTo(x - 3, y - 10, x, y - 22); ctx.stroke();
    ctx.fillStyle = '#55a95b'; ctx.beginPath(); ctx.ellipse(x - 5, y - 8, 7, 3, -.5, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      ctx.fillStyle = `hsl(${f.hue} 90% 75%)`;
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * f.size * .62, y - 24 + Math.sin(a) * f.size * .62, f.size * .45, f.size * .3, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffca45'; ctx.beginPath(); ctx.arc(x, y - 24, f.size * .32, 0, Math.PI * 2); ctx.fill();
  }

  function drawBee(time) {
    const bobY = Math.sin(time * .004 + bee.phase) * 5;
    ctx.save(); ctx.translate(bee.x, bee.y + bobY); ctx.rotate(Math.sin(time * .002 + bee.phase) * .12);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.setLineDash([3, 8]);
    ctx.beginPath(); ctx.moveTo(-26, 8); ctx.quadraticCurveTo(-48, 0, -57, 8); ctx.stroke(); ctx.setLineDash([]);
    const flutter = Math.sin(time * .035) * .2;
    ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.strokeStyle = '#b7dfe8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(-5, -12, 9, 14 + flutter * 8, -.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(8, -11, 9, 14 - flutter * 8, .4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffc928'; ctx.strokeStyle = '#533d29'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 23, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 21, 16, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#463629'; ctx.fillRect(-3, -20, 7, 40); ctx.fillRect(10, -20, 7, 40); ctx.restore();
    ctx.fillStyle = '#302c2a'; ctx.beginPath(); ctx.arc(-9, -4, 2.3, 0, Math.PI * 2); ctx.arc(8, -4, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#302c2a'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 1, 5, .15, Math.PI - .15); ctx.stroke();
    ctx.strokeStyle = '#533d29'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -15); ctx.quadraticCurveTo(-14, -24, -18, -20); ctx.moveTo(9, -15); ctx.quadraticCurveTo(14, -24, 18, -20); ctx.stroke();
    ctx.fillStyle = '#ff8e9a'; ctx.beginPath(); ctx.arc(-14, 3, 3, 0, Math.PI * 2); ctx.arc(14, 3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawParticles(dt) {
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.life -= dt;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color;
      if (p.star) { ctx.font = `${p.size}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(p.star, p.x, p.y); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  function frame(time) {
    const dt = Math.min((time - (lastTime || time)) / 1000, .04); lastTime = time;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255,226,112,.82)'; ctx.beginPath(); ctx.arc(width - 48, 48, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    for (const [x, y, s] of [[.18, .16, 1], [.65, .25, .72]]) { ctx.beginPath(); ctx.arc(width*x, height*y, 17*s, 0, Math.PI*2); ctx.arc(width*x+18*s,height*y-5*s,22*s,0,Math.PI*2); ctx.arc(width*x+39*s,height*y,15*s,0,Math.PI*2); ctx.fill(); }
    flowers.forEach(f => drawFlower(f, time));
    if (!bee.caught) {
      const speed = reduceMotion ? .6 : 1;
      bee.x += bee.vx * dt * speed; bee.y += bee.vy * dt * speed;
      const margin = 52;
      if (bee.x < margin || bee.x > width - margin) bee.vx *= -1;
      if (bee.y < height * .23 || bee.y > height * .72) bee.vy *= -1;
      bee.x = Math.max(margin, Math.min(width - margin, bee.x));
      bee.y = Math.max(height * .23, Math.min(height * .72, bee.y));
      drawBee(time);
    } else if (time > nextBeeAt) {
      bee.caught = false; bee.x = rand(60, Math.max(61, width - 60)); bee.y = rand(height * .28, height * .67);
      bee.vx = (Math.random() < .5 ? -1 : 1) * rand(70, 120); bee.vy = (Math.random() < .5 ? -1 : 1) * rand(45, 85); bee.phase = rand(0, 6);
    }
    drawParticles(dt);
    requestAnimationFrame(frame);
  }

  function catchBee(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (bee.caught || Math.hypot(x - bee.x, y - bee.y) > 64) return;
    event.preventDefault(); bee.caught = true; nextBeeAt = performance.now() + 850;
    score++; scoreLabel.textContent = String(score);
    toast.classList.remove('show'); void toast.offsetWidth; toast.classList.add('show');
    const colors = ['#ff6b8a', '#ffd447', '#70d7ff', '#a881ff', '#75d97b'];
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2, speed = rand(45, 190);
      particles.push({ x: bee.x, y: bee.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: rand(.65, 1.35), maxLife: 1.35, size: rand(3, 7), color: colors[i % colors.length] });
    }
    for (let i = 0; i < 6; i++) particles.push({ x: bee.x + rand(-30, 30), y: bee.y + rand(-25, 25), vx: rand(-30, 30), vy: rand(-80, -25), life: 1, maxLife: 1, size: 24, color: '#fff', star: ['✨', '⭐', '🌼'][i % 3] });
    if (navigator.vibrate) navigator.vibrate(25);
  }
  canvas.addEventListener('pointerdown', catchBee, { passive: false });
  resize(); requestAnimationFrame(frame);
})();
