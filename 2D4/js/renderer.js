(function (global) {
  'use strict';

  const C = global.ER_CONSTANTS;

  class ERRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dpr = 1;
      this.syncBackingResolution();
    }

    syncBackingResolution() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const targetW = Math.round(C.CANVAS_WIDTH * dpr);
      const targetH = Math.round(C.CANVAS_HEIGHT * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      this.dpr = dpr;
    }

    render(state, elapsed) {
      this.syncBackingResolution();
      const ctx = this.ctx;
      const W = C.CANVAS_WIDTH;
      const H = C.CANVAS_HEIGHT;

      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      this.drawFloor(ctx, W, H);
      this.drawZones(ctx, state);
      this.drawWallsAndShutter(ctx, state, elapsed);
      this.drawIntakeChairs(ctx, state);
      this.drawBays(ctx, state, elapsed);
      this.drawSupplyStations(ctx, state, elapsed);
      this.drawSwitches(ctx, state, elapsed);
      this.drawWaitingPatients(ctx, state, elapsed);
      this.drawGuideIndicator(ctx, state, elapsed);
      this.drawMedic(ctx, state, elapsed);
      this.drawEnvironmentalOverlays(ctx, state, elapsed, W, H);
      this.drawParticlesAndText(ctx, state);
    }

    drawFloor(ctx, W, H) {
      ctx.fillStyle = '#0c1524';
      ctx.fillRect(0, 0, W, H);

      // Subtle sterile floor tiles
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
      ctx.lineWidth = 1;
      const step = 40;
      ctx.beginPath();
      for (let x = 20; x < W - 20; x += step) {
        ctx.moveTo(x, 20);
        ctx.lineTo(x, H - 20);
      }
      for (let y = 20; y < H - 20; y += step) {
        ctx.moveTo(20, y);
        ctx.lineTo(W - 20, y);
      }
      ctx.stroke();

      // Outer clinical boundary frame
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.strokeRect(17, 17, W - 34, H - 34);
    }

    drawZones(ctx, state) {
      // Intake Zone
      ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.fillRect(28, 30, 178, 500);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(28, 30, 178, 500);

      // Bays Zone
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(320, 48, 236, 444);

      // Supply Wing Zone
      ctx.fillStyle = 'rgba(20, 33, 54, 0.45)';
      ctx.fillRect(752, 78, 176, 408);
      ctx.strokeStyle = 'rgba(20, 184, 166, 0.16)';
      ctx.strokeRect(752, 78, 176, 408);

      ctx.font = '700 11px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.fillText('TRIAGE INTAKE', 117, 52);
      ctx.fillText('TREATMENT BAYS', 438, 42);
      ctx.fillText(state.levelConfig.strictCap ? 'CAPPED SUPPLIES' : 'SUPPLY WING', 840, 90);
    }

    drawWallsAndShutter(ctx, state, elapsed) {
      const cfg = state.levelConfig;
      for (const w of cfg.walls) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      // Open passage markers near top & bottom of supply divider in Level 2
      if (cfg.hasSwitches) {
        ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.textAlign = 'center';
        ctx.fillText('NORTH PASS', 671, 56);
        ctx.fillText('SOUTH PASS', 671, 514);
      }

      if (cfg.shutterRect) {
        const s = cfg.shutterRect;
        if (state.hazards.shutterLocked) {
          ctx.fillStyle = '#451a1a';
          ctx.fillRect(s.x, s.y, s.w, s.h);
          ctx.save();
          ctx.beginPath();
          ctx.rect(s.x, s.y, s.w, s.h);
          ctx.clip();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
          ctx.lineWidth = 6;
          for (let y = s.y - 20; y < s.y + s.h + 20; y += 18) {
            ctx.beginPath();
            ctx.moveTo(s.x - 4, y);
            ctx.lineTo(s.x + s.w + 4, y + 14);
            ctx.stroke();
          }
          ctx.restore();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.strokeRect(s.x, s.y, s.w, s.h);
        } else {
          ctx.strokeStyle = 'rgba(20, 184, 166, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(s.x + 4, s.y, s.w - 8, s.h);
          ctx.setLineDash([]);
        }
      }
    }

    drawIntakeChairs(ctx, state) {
      for (let i = 0; i < state.levelConfig.intakeSlots.length; i += 1) {
        const slot = state.levelConfig.intakeSlots[i];
        ctx.fillStyle = '#162338';
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, slot.x - 24, slot.y - 24, 48, 48, 10, true, true);

        ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.textAlign = 'center';
        ctx.fillText(`Q${i + 1}`, slot.x, slot.y + 34);
      }
    }

    drawBays(ctx, state, elapsed) {
      for (const bay of state.bays) {
        const occupied = Boolean(bay.patient);
        ctx.fillStyle = occupied ? 'rgba(19, 34, 56, 0.95)' : 'rgba(15, 27, 45, 0.78)';
        ctx.strokeStyle = occupied ? 'rgba(56, 189, 248, 0.55)' : 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 2;
        this.roundRect(ctx, bay.x, bay.y, bay.w, bay.h, 12, true, true);

        // Inner bed
        const bx = bay.x + 28;
        const by = bay.y + 26;
        const bw = bay.w - 56;
        const bh = bay.h - 52;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, bx, by, bw, bh, 8, true, true);

        // Pillow
        ctx.fillStyle = '#cbd5e1';
        this.roundRect(ctx, bx + 6, by + 10, 22, bh - 20, 5, true, false);

        // Bay label
        ctx.font = '800 11px "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = occupied ? '#7dd3fc' : '#64748b';
        ctx.fillText(bay.label, bay.x + 12, bay.y + 17);

        // EKG screen in top-right of bay
        const ex = bay.x + bay.w - 54;
        const ey = bay.y + 6;
        ctx.fillStyle = state.hazards.powerOut ? '#2a0f14' : '#05151a';
        ctx.strokeStyle = state.hazards.powerOut ? '#ef4444' : '#1e3a4c';
        ctx.lineWidth = 1;
        this.roundRect(ctx, ex, ey, 44, 16, 4, true, true);

        if (occupied && !state.hazards.powerOut) {
          ctx.strokeStyle = bay.patient.acuity.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const waveX = ex + 4;
          const midY = ey + 8;
          ctx.moveTo(waveX, midY);
          const spike = ((elapsed * 3 + bay.id) % 1) * 32;
          for (let px = 0; px < 36; px += 2) {
            let py = midY;
            if (Math.abs(px - spike) < 2) py = midY - 5;
            else if (Math.abs(px - (spike + 3)) < 2) py = midY + 4;
            ctx.lineTo(waveX + px, py);
          }
          ctx.stroke();
        } else if (state.hazards.powerOut) {
          ctx.font = '700 8px monospace';
          ctx.fillStyle = '#fca5a5';
          ctx.textAlign = 'center';
          ctx.fillText('NO PWR', ex + 22, ey + 11);
        }

        if (bay.patient) {
          this.drawPatientSprite(ctx, bay.patient, bx + bw * 0.56, by + bh * 0.5, elapsed, true);
        } else {
          ctx.font = '700 10px "Cascadia Mono", Consolas, monospace';
          ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.textAlign = 'center';
          ctx.fillText('OPEN BAY', bay.x + bay.w * 0.5, bay.y + bay.h * 0.5 + 4);
        }
      }
    }

    drawSupplyStations(ctx, state, elapsed) {
      for (const sup of state.supplies) {
        const res = sup.resource;
        const empty = !sup.unlimited && sup.stock <= 0;
        const holdingSame = state.medic.carryingResource === sup.resourceKey;

        ctx.fillStyle = empty ? 'rgba(40, 15, 22, 0.85)' : 'rgba(17, 29, 48, 0.94)';
        ctx.strokeStyle = empty
          ? '#ef4444'
          : holdingSame
          ? '#ffffff'
          : res.color;
        ctx.lineWidth = holdingSame ? 2.8 : 2;
        this.roundRect(ctx, sup.x, sup.y, sup.w, sup.h, 11, true, true);

        // Icon badge
        const cx = sup.x + 34;
        const cy = sup.y + sup.h * 0.5;
        ctx.fillStyle = empty ? 'rgba(239, 68, 68, 0.15)' : res.bg;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.fill();

        this.drawResourceGlyph(ctx, sup.resourceKey, cx, cy, empty ? '#fca5a5' : res.color);

        // Labels
        ctx.textAlign = 'left';
        ctx.font = '800 12px "Segoe UI", sans-serif';
        ctx.fillStyle = empty ? '#fca5a5' : '#f1f5f9';
        ctx.fillText(res.label, sup.x + 60, sup.y + 34);

        ctx.font = '700 12px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = empty ? '#f87171' : res.color;
        const stockText = sup.unlimited ? 'STOCK: ∞' : `CAP: ${sup.stock}/${sup.maxStock}`;
        ctx.fillText(stockText, sup.x + 60, sup.y + 56);

        if (empty && Math.sin(elapsed * 7) > 0) {
          ctx.font = '800 9px monospace';
          ctx.fillStyle = '#fca5a5';
          ctx.fillText('DEPLETED', sup.x + 60, sup.y + 74);
        }
      }
    }

    drawSwitches(ctx, state, elapsed) {
      for (const sw of state.switches) {
        const active = sw.hazardActive;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8);

        ctx.fillStyle = active ? `rgba(127, 29, 29, ${0.65 + 0.25 * pulse})` : 'rgba(15, 36, 46, 0.9)';
        ctx.strokeStyle = active ? '#ef4444' : '#14b8a6';
        ctx.lineWidth = active ? 2.5 : 1.8;
        this.roundRect(ctx, sw.x, sw.y, sw.w, sw.h, 8, true, true);

        ctx.textAlign = 'center';
        ctx.font = '800 9.5px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = active ? '#fecaca' : '#99f6e4';
        ctx.fillText(sw.label, sw.x + sw.w * 0.5, sw.y + 16);

        ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = active ? '#fca5a5' : '#5eead4';
        ctx.fillText(active ? 'ALERT · TOUCH' : 'ONLINE', sw.x + sw.w * 0.5, sw.y + sw.h - 10);
      }
    }

    drawWaitingPatients(ctx, state, elapsed) {
      for (const p of state.patients) {
        if (p.state === 'WAITING') {
          this.drawPatientSprite(ctx, p, p.x, p.y, elapsed, false);
        }
      }
    }

    drawPatientSprite(ctx, p, x, y, elapsed, inBay) {
      const pulse = p.vitals < 35 ? Math.sin(elapsed * 10 + p.pulsePhase) * 2.5 : 0;
      const r = p.radius + pulse * 0.35;

      // Acuity glow
      ctx.fillStyle = p.acuity.glow;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.fill();

      // Vitals radial ring
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, r + 4, 0, Math.PI * 2);
      ctx.stroke();

      const vitalFrac = Math.max(0, Math.min(1, p.vitals / 100));
      ctx.strokeStyle = vitalFrac > 0.5 ? '#10b981' : vitalFrac > 0.25 ? '#f59e0b' : '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(x, y, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * vitalFrac);
      ctx.stroke();

      // Patient body
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.acuity.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Acuity tag inside sprite
      ctx.font = '800 8.5px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.acuity.color;
      ctx.fillText(p.acuity.short, x, y + 3);

      // Required Resource pill badge next to/above patient
      const badgeX = inBay ? x + 42 : x + 36;
      const badgeY = y - 8;
      ctx.fillStyle = 'rgba(10, 17, 30, 0.95)';
      ctx.strokeStyle = p.resource.color;
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, badgeX - 18, badgeY - 11, 36, 22, 6, true, true);

      ctx.font = '800 10px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = p.resource.color;
      ctx.fillText(p.resource.short, badgeX, badgeY + 4);

      // Vitals % readout
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`${Math.ceil(p.vitals)}%`, badgeX, badgeY + 23);

      // Treatment channel progress bar when treating
      if (p.state === 'TREATING') {
        const bw = 44;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x - bw / 2, y + r + 8, bw, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x - bw / 2, y + r + 8, bw * p.treatProgress, 6);
      }
    }

    drawGuideIndicator(ctx, state, elapsed) {
      if (state.levelConfig.level !== 1 || !state.guideTarget) return;
      const t = state.guideTarget;
      const pulse = 5 + Math.sin(elapsed * 6) * 3;
      ctx.save();
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(t.x, t.y, 26 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawMedic(ctx, state, elapsed) {
      const m = state.medic;
      const bob = (Math.abs(m.vx) > 2 || Math.abs(m.vy) > 2) ? Math.sin(elapsed * 16) * 1.6 : 0;

      // Escorted patient follows right beside medic
      if (m.carryingPatient) {
        const ex = m.x - Math.cos(m.facing) * 24;
        const ey = m.y - Math.sin(m.facing) * 24;
        this.drawPatientSprite(ctx, m.carryingPatient, ex, ey, elapsed, false);
      }

      // Click target indicator
      if (m.moveTarget) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(m.moveTarget.x, m.moveTarget.y, 8 + Math.sin(elapsed * 8) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(m.x, m.y + bob);

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Scrubs body
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // White medical cross
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -2, 10, 4);
      ctx.fillRect(-2, -5, 4, 10);

      // Facing dot
      const fx = Math.cos(m.facing) * (m.radius - 2);
      const fy = Math.sin(m.facing) * (m.radius - 2);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Carried resource pill above medic
      if (m.carryingResource) {
        const res = C.RESOURCES[m.carryingResource];
        ctx.fillStyle = '#0b1322';
        ctx.strokeStyle = res.color;
        ctx.lineWidth = 2;
        this.roundRect(ctx, m.x - 19, m.y - 38, 38, 18, 6, true, true);
        ctx.font = '800 10px "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = res.color;
        ctx.fillText(res.short, m.x, m.y - 25);
      }
    }

    drawEnvironmentalOverlays(ctx, state, elapsed, W, H) {
      if (state.hazards.bioLeak) {
        const alpha = 0.14 + 0.06 * Math.sin(elapsed * 4);
        ctx.fillStyle = `rgba(16, 185, 129, ${alpha})`;
        ctx.fillRect(24, 24, 190, 512);
        ctx.font = '800 11px "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('BIO-HAZARD 1.7x DECAY', 117, 522);
      }

      if (state.hazards.powerOut) {
        const grad = ctx.createRadialGradient(state.medic.x, state.medic.y, 70, state.medic.x, state.medic.y, 520);
        grad.addColorStop(0, 'rgba(127, 29, 29, 0.08)');
        grad.addColorStop(1, 'rgba(2, 6, 14, 0.56)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
    }

    drawParticlesAndText(ctx, state) {
      for (const pt of state.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.textAlign = 'center';
      ctx.font = '800 12px "Cascadia Mono", Consolas, monospace';
      for (const ft of state.floatingTexts) {
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#020617';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    drawResourceGlyph(ctx, key, cx, cy, color) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2;
      if (key === 'O2') {
        ctx.beginPath();
        ctx.roundRect(cx - 6, cy - 9, 12, 18, 4);
        ctx.stroke();
        ctx.fillRect(cx - 3, cy - 13, 6, 4);
      } else if (key === 'KIT') {
        ctx.strokeRect(cx - 9, cy - 7, 18, 14);
        ctx.fillRect(cx - 2, cy - 5, 4, 10);
        ctx.fillRect(cx - 5, cy - 2, 10, 4);
      } else {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.quadraticCurveTo(cx + 8, cy + 2, cx, cy + 10);
        ctx.quadraticCurveTo(cx - 8, cy + 2, cx, cy - 10);
        ctx.stroke();
      }
    }

    roundRect(ctx, x, y, w, h, r, fill, stroke) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) ctx.fill();
      if (stroke) ctx.stroke();
    }
  }

  global.ERRenderer = ERRenderer;
})(window);
