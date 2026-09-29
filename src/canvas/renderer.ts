import { FloatingText, MagicBall, Particle, Star, TargetItem } from '../types/game';

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  vWidth: number,
  vHeight: number,
  stars: Star[]
) {
  ctx.clearRect(0, 0, vWidth, vHeight);

  // Subtle Arabian arch silhouette in cave background
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.06)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, vHeight);
  ctx.lineTo(28, 160);
  ctx.bezierCurveTo(28, 70, vWidth / 2 - 60, 45, vWidth / 2, 24);
  ctx.bezierCurveTo(vWidth / 2 + 60, 45, vWidth - 28, 70, vWidth - 28, 160);
  ctx.lineTo(vWidth - 28, vHeight);
  ctx.stroke();
  ctx.restore();

  // 洞穴背景星光微粒
  stars.forEach((s) => {
    s.phase += s.blinkSpeed;
    const alpha = 0.3 + Math.sin(s.phase) * 0.25;
    ctx.fillStyle = `rgba(255, 235, 179, ${alpha})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 畫出底部寶庫光暈金箔層
  const treasureGrad = ctx.createLinearGradient(0, vHeight - 45, 0, vHeight);
  treasureGrad.addColorStop(0, 'rgba(212, 175, 55, 0)');
  treasureGrad.addColorStop(1, 'rgba(212, 175, 55, 0.25)');
  ctx.fillStyle = treasureGrad;
  ctx.fillRect(0, vHeight - 45, vWidth, 45);
}

export function drawGenieLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  isPiercingArmed = false,
  isMultiArmed = false
) {
  ctx.save();
  ctx.translate(x, y);

  // 神燈煙霧基底底座光環
  const auraGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 46);
  if (isPiercingArmed) {
    auraGrad.addColorStop(0, 'rgba(255, 190, 0, 0.55)');
    auraGrad.addColorStop(0.7, 'rgba(255, 75, 139, 0.25)');
  } else if (isMultiArmed) {
    auraGrad.addColorStop(0, 'rgba(180, 110, 255, 0.55)');
    auraGrad.addColorStop(0.7, 'rgba(0, 240, 255, 0.25)');
  } else {
    auraGrad.addColorStop(0, 'rgba(0, 240, 255, 0.4)');
    auraGrad.addColorStop(0.7, 'rgba(212, 175, 55, 0.2)');
  }
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, 5, 46, 0, Math.PI * 2);
  ctx.fill();

  // 繪製神燈壺身本體
  ctx.fillStyle = '#f5c026';
  ctx.strokeStyle = '#6e4703';
  ctx.lineWidth = 1.5;

  // 底座
  ctx.beginPath();
  ctx.ellipse(0, 16, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 壺肚
  ctx.beginPath();
  ctx.moveTo(-18, 12);
  ctx.bezierCurveTo(-26, 0, -22, -10, -5, -12);
  ctx.lineTo(5, -12);
  ctx.bezierCurveTo(22, -10, 26, 0, 18, 12);
  ctx.closePath();

  const lampGrad = ctx.createLinearGradient(-20, -12, 20, 15);
  lampGrad.addColorStop(0, '#ffe575');
  lampGrad.addColorStop(0.5, '#e5a70e');
  lampGrad.addColorStop(1, '#8f5c00');
  ctx.fillStyle = lampGrad;
  ctx.fill();
  ctx.stroke();

  // 壺把手 (左側環狀)
  ctx.beginPath();
  ctx.arc(-16, -1, 10, 0.5 * Math.PI, 1.8 * Math.PI);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#d4af37';
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#523400';
  ctx.stroke();

  // 頂蓋
  ctx.beginPath();
  ctx.arc(0, -13, 6, Math.PI, 0);
  ctx.fillStyle = '#ffdf66';
  ctx.fill();
  ctx.stroke();

  // 精靈噴嘴壺嘴 (朝向射擊角度)
  ctx.save();
  ctx.rotate(angle + Math.PI / 2);

  // 旋轉繪製伸出的黃金噴嘴
  ctx.beginPath();
  ctx.moveTo(-5, -10);
  ctx.lineTo(-2, -32);
  ctx.bezierCurveTo(-1, -36, 1, -36, 2, -32);
  ctx.lineTo(5, -10);
  ctx.closePath();
  ctx.fillStyle = '#ffd13b';
  ctx.fill();
  ctx.stroke();

  // 噴嘴魔法發光微粒
  const sparkColor = isPiercingArmed ? '#ffae00' : isMultiArmed ? '#d980ff' : '#00f0ff';
  ctx.beginPath();
  ctx.arc(0, -34, 4 + Math.sin(Date.now() * 0.01) * 1.5, 0, Math.PI * 2);
  ctx.fillStyle = sparkColor;
  ctx.shadowColor = sparkColor;
  ctx.shadowBlur = 12;
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function drawAimGuide(
  ctx: CanvasRenderingContext2D,
  lampX: number,
  lampY: number,
  angle: number,
  isGameOver: boolean,
  remainingShots: number,
  extendedGuide: boolean,
  vWidth: number
) {
  if (isGameOver || remainingShots <= 0) return;
  const startX = lampX + Math.cos(angle) * 36;
  const startY = lampY + Math.sin(angle) * 36;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);

  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
  ctx.lineWidth = 2;

  if (!extendedGuide) {
    const guideLen = 140;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + dx * guideLen, startY + dy * guideLen);
    ctx.stroke();
  } else {
    // 計算至牆壁或頂部的第一段反射預覽
    const maxLen = 320;
    let hitWallX = startX + dx * maxLen;
    let hitWallY = startY + dy * maxLen;
    let bounced = false;
    let reflectDx = dx;
    let reflectDy = dy;
    let remainLen = 0;

    const margin = 8.5;
    let tWall = Infinity;
    if (dx < -0.001) {
      tWall = (margin - startX) / dx;
    } else if (dx > 0.001) {
      tWall = (vWidth - margin - startX) / dx;
    }
    const tCeil = dy < -0.001 ? (margin - startY) / dy : Infinity;

    const tMin = Math.min(tWall, tCeil);
    if (tMin > 0 && tMin < maxLen) {
      hitWallX = startX + dx * tMin;
      hitWallY = startY + dy * tMin;
      bounced = true;
      remainLen = Math.min(130, maxLen - tMin);
      if (tWall < tCeil) {
        reflectDx = -dx;
      } else {
        reflectDy = -dy;
      }
    }

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(hitWallX, hitWallY);
    ctx.stroke();

    if (bounced && remainLen > 5) {
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.45)';
      ctx.beginPath();
      ctx.moveTo(hitWallX, hitWallY);
      ctx.lineTo(hitWallX + reflectDx * remainLen, hitWallY + reflectDy * remainLen);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.8)';
      ctx.beginPath();
      ctx.arc(hitWallX, hitWallY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawCoin(ctx: CanvasRenderingContext2D, c: TargetItem) {
  const radius = c.radius || 15;
  ctx.save();
  ctx.translate(c.x, c.y);
  c.rotation += c.rotSpeed;

  ctx.shadowColor = '#ffd700';
  ctx.shadowBlur = 12;

  const rawCos = Math.cos(c.rotation);
  const scaleX = Math.abs(rawCos) < 0.12 ? (rawCos >= 0 ? 0.12 : -0.12) : rawCos;
  ctx.scale(scaleX, 1);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  const coinGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, radius);
  coinGrad.addColorStop(0, '#fff4b8');
  coinGrad.addColorStop(0.6, '#ffd700');
  coinGrad.addColorStop(1, '#b57c00');
  ctx.fillStyle = coinGrad;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#5a3d00';
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(163, 114, 4, 0.7)';
  ctx.stroke();

  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = '#7a4e00';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', 0, 0);

  ctx.restore();
}

export function drawRuby(ctx: CanvasRenderingContext2D, r: TargetItem) {
  const radius = r.radius || 15;
  ctx.save();
  ctx.translate(r.x, r.y);
  r.rotation += r.rotSpeed;

  ctx.shadowColor = '#ff2a6d';
  ctx.shadowBlur = 14;

  const rawCos = Math.cos(r.rotation);
  const scaleX = Math.abs(rawCos) < 0.18 ? (rawCos >= 0 ? 0.18 : -0.18) : rawCos;
  ctx.scale(scaleX, 1);

  ctx.beginPath();
  const sides = 8;
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides - Math.PI / 8;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const rubyGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, radius);
  rubyGrad.addColorStop(0, '#ffc2d4');
  rubyGrad.addColorStop(0.45, '#ff2a6d');
  rubyGrad.addColorStop(1, '#7a0026');
  ctx.fillStyle = rubyGrad;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#ffd700';
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.font = 'bold 10px sans-serif';
  ctx.fillStyle = '#fff0f5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('❖', 0, 0);

  ctx.restore();
}

export function drawOrbBonus(ctx: CanvasRenderingContext2D, o: TargetItem) {
  const radius = o.radius || 15;
  ctx.save();
  ctx.translate(o.x, o.y);
  o.rotation += o.rotSpeed;

  const pulse = Math.sin(Date.now() * 0.006 + o.animPhase) * 2;

  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 16;

  ctx.save();
  ctx.rotate(o.rotation);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, radius + 2 + pulse * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const orbGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, radius);
  orbGrad.addColorStop(0, '#ffffff');
  orbGrad.addColorStop(0.45, '#70f8ff');
  orbGrad.addColorStop(0.85, '#0096c7');
  orbGrad.addColorStop(1, '#03045e');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.font = 'bold 10px sans-serif';
  ctx.fillStyle = '#021b3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+1', 0, 0.5);

  ctx.restore();
}

export function drawCarpet(ctx: CanvasRenderingContext2D, t: TargetItem) {
  const w = t.width || 44;
  const h = t.height || 22;

  ctx.save();
  ctx.translate(t.x, t.y);

  const waveY = Math.sin(Date.now() * 0.004 + t.animPhase) * 2;
  ctx.translate(0, waveY);

  ctx.shadowColor = t.hp === 2 ? '#9b51e0' : '#ff4b8b';
  ctx.shadowBlur = 10;

  const carpetGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  carpetGrad.addColorStop(0, '#561066');
  carpetGrad.addColorStop(0.5, t.hp === 2 ? '#8f1fb0' : '#cf2d6d');
  carpetGrad.addColorStop(1, '#561066');
  ctx.fillStyle = carpetGrad;

  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 4);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffd700';
  ctx.stroke();

  ctx.fillStyle = '#ffd700';
  for (let i = -h / 2 + 3; i < h / 2; i += 5) {
    ctx.fillRect(-w / 2 - 2, i, 2, 2.5);
    ctx.fillRect(w / 2, i, 2, 2.5);
  }

  ctx.font = '10px sans-serif';
  ctx.fillStyle = '#ffd700';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.hp === 2 ? '◆' : '◇', 0, 1);

  ctx.restore();
}

export function drawBall(ctx: CanvasRenderingContext2D, b: MagicBall) {
  for (let i = 0; i < b.trail.length; i++) {
    const tr = b.trail[i];
    const alpha = (i / b.trail.length) * 0.6;
    const r = b.radius * (i / b.trail.length);
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, r, 0, Math.PI * 2);
    ctx.fillStyle = b.piercing
      ? `rgba(255, 195, 0, ${alpha})`
      : `rgba(0, 240, 255, ${alpha})`;
    ctx.fill();
  }

  ctx.save();
  ctx.translate(b.x, b.y);

  ctx.shadowColor = b.piercing ? '#ffae00' : '#00f0ff';
  ctx.shadowBlur = 18;

  const ballGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, b.radius);
  if (b.piercing) {
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.4, '#ffe680');
    ballGrad.addColorStop(0.8, '#ff8800');
    ballGrad.addColorStop(1, '#992b00');
  } else {
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.4, '#80f5ff');
    ballGrad.addColorStop(0.8, '#00b4d8');
    ballGrad.addColorStop(1, '#003b8e');
  }

  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.fillStyle = ballGrad;
  ctx.fill();

  ctx.restore();
}

export function drawParticlesAndTexts(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  floatingTexts: FloatingText[]
) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= p.decay;
    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y += ft.vy;
    ft.alpha -= 0.02;
    if (ft.alpha <= 0) {
      floatingTexts.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = ft.alpha;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = ft.color || '#ffd700';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}
