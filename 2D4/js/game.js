(function (global) {
  'use strict';

  const C = global.ER_CONSTANTS;
  const E = global.EREntities;
  const Col = global.ERCollision;
  const Levels = global.ERLevels;
  const Sound = global.ERSound;

  class ERGame {
    constructor() {
      this.canvas = document.getElementById('er-canvas');
      this.stageWrap = this.canvas.parentElement;
      this.renderer = new global.ERRenderer(this.canvas);
      this.hud = new global.ERHud();

      this.keys = new Set();
      this.stickVec = { x: 0, y: 0 };
      this.canvasPointerId = null;
      this.mode = 'BRIEFING'; // BRIEFING | PLAYING | PAUSED | ENDED
      this.currentLevelNum = 1;
      this.state = null;
      this.lastTimestamp = 0;
      this.elapsed = 0;

      this.bindControls();
      this.setupResponsiveAspect();
      this.loadLevel(1, false);
      this.hud.showBriefing();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    setupResponsiveAspect() {
      const fit = () => {
        if (!this.stageWrap) return;
        const style = global.getComputedStyle(this.stageWrap);
        const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const availW = Math.max(120, this.stageWrap.clientWidth - padX);
        const availH = Math.max(80, this.stageWrap.clientHeight - padY);
        const targetRatio = C.CANVAS_WIDTH / C.CANVAS_HEIGHT;

        let drawW = availW;
        let drawH = drawW / targetRatio;
        if (drawH > availH) {
          drawH = availH;
          drawW = drawH * targetRatio;
        }
        this.canvas.style.width = `${Math.floor(drawW)}px`;
        this.canvas.style.height = `${Math.floor(drawH)}px`;
      };

      fit();
      if (typeof global.ResizeObserver === 'function') {
        const ro = new global.ResizeObserver(() => fit());
        ro.observe(this.stageWrap);
      }
      global.addEventListener('resize', fit);
      global.addEventListener('orientationchange', () => setTimeout(fit, 120));
      if (global.visualViewport) {
        global.visualViewport.addEventListener('resize', fit);
      }
    }

    bindControls() {
      global.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
          e.preventDefault();
        }
        this.keys.add(key);

        if (key === 'p' || key === 'escape') {
          if (this.mode === 'PLAYING') this.setPaused(true);
          else if (this.mode === 'PAUSED') this.setPaused(false);
        } else if (key === 'r' && (this.mode === 'PLAYING' || this.mode === 'PAUSED' || this.mode === 'ENDED')) {
          this.loadLevel(this.currentLevelNum, true);
        } else if (key === 'q' && this.mode === 'PLAYING') {
          this.dropCarriedResource();
        }
      });

      global.addEventListener('keyup', (e) => {
        this.keys.delete(e.key.toLowerCase());
      });

      const updateCanvasTarget = (e) => {
        if (this.mode !== 'PLAYING' || !this.state) return;
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const scaleX = C.CANVAS_WIDTH / rect.width;
        const scaleY = C.CANVAS_HEIGHT / rect.height;
        this.state.medic.moveTarget = {
          x: Col.clamp((e.clientX - rect.left) * scaleX, 20, C.CANVAS_WIDTH - 20),
          y: Col.clamp((e.clientY - rect.top) * scaleY, 20, C.CANVAS_HEIGHT - 20)
        };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        this.canvasPointerId = e.pointerId;
        updateCanvasTarget(e);
      });
      this.canvas.addEventListener('pointermove', (e) => {
        if (this.canvasPointerId === e.pointerId) {
          updateCanvasTarget(e);
        }
      });
      const clearCanvasPointer = (e) => {
        if (this.canvasPointerId === e.pointerId) {
          this.canvasPointerId = null;
        }
      };
      this.canvas.addEventListener('pointerup', clearCanvasPointer);
      this.canvas.addEventListener('pointercancel', clearCanvasPointer);

      this.bindTouchStick();

      const btnTouchDrop = document.getElementById('btn-touch-drop');
      if (btnTouchDrop) {
        btnTouchDrop.addEventListener('click', () => {
          if (this.mode === 'PLAYING') this.dropCarriedResource();
        });
      }

      document.getElementById('btn-start-l1').addEventListener('click', () => {
        this.loadLevel(1, true);
      });
      document.getElementById('btn-start-l2').addEventListener('click', () => {
        this.loadLevel(2, true);
      });
      document.getElementById('btn-resume').addEventListener('click', () => {
        this.setPaused(false);
      });
      document.getElementById('btn-pause').addEventListener('click', () => {
        if (this.mode === 'PLAYING') this.setPaused(true);
        else if (this.mode === 'PAUSED') this.setPaused(false);
      });
      document.getElementById('btn-restart').addEventListener('click', () => {
        this.loadLevel(this.currentLevelNum, true);
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        this.loadLevel(this.currentLevelNum, true);
      });
      document.getElementById('btn-retry-level').addEventListener('click', () => {
        this.loadLevel(this.currentLevelNum, true);
      });
      document.getElementById('btn-next-level').addEventListener('click', () => {
        const next = this.currentLevelNum === 1 ? 2 : 1;
        this.loadLevel(next, true);
      });
      document.getElementById('btn-level-toggle').addEventListener('click', () => {
        const next = this.currentLevelNum === 1 ? 2 : 1;
        this.loadLevel(next, true);
      });
      document.getElementById('btn-mute').addEventListener('click', () => {
        const muted = Sound.toggleMute();
        this.hud.setMuteLabel(muted);
      });
    }

    bindTouchStick() {
      const base = document.getElementById('touch-stick-base');
      const knob = document.getElementById('touch-stick-knob');
      if (!base || !knob) return;

      let activePointerId = null;
      const maxPull = 26;

      const updateStick = (clientX, clientY) => {
        const rect = base.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const rawX = clientX - cx;
        const rawY = clientY - cy;
        const dist = Math.hypot(rawX, rawY);
        const clamped = Math.min(maxPull, dist);
        const angle = Math.atan2(rawY, rawX);

        const kx = dist > 0.01 ? Math.cos(angle) * clamped : 0;
        const ky = dist > 0.01 ? Math.sin(angle) * clamped : 0;
        knob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;

        if (dist < 4) {
          this.stickVec.x = 0;
          this.stickVec.y = 0;
        } else {
          this.stickVec.x = kx / maxPull;
          this.stickVec.y = ky / maxPull;
          if (this.state) this.state.medic.moveTarget = null;
        }
      };

      const resetStick = () => {
        activePointerId = null;
        this.stickVec.x = 0;
        this.stickVec.y = 0;
        knob.style.transform = 'translate(0px, 0px)';
      };

      base.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        activePointerId = e.pointerId;
        if (base.setPointerCapture) base.setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      });

      base.addEventListener('pointermove', (e) => {
        if (activePointerId !== e.pointerId) return;
        updateStick(e.clientX, e.clientY);
      });

      base.addEventListener('pointerup', (e) => {
        if (activePointerId === e.pointerId) resetStick();
      });
      base.addEventListener('pointercancel', (e) => {
        if (activePointerId === e.pointerId) resetStick();
      });
    }

    loadLevel(levelNum, startImmediately) {
      this.currentLevelNum = levelNum;
      const cfg = Levels.createLevelConfig(levelNum);
      this.state = {
        levelConfig: cfg,
        medic: E.createMedic(cfg.medicSpawn.x, cfg.medicSpawn.y),
        bays: cfg.bays,
        supplies: cfg.supplies,
        switches: cfg.switches,
        patients: [],
        particles: [],
        floatingTexts: [],
        nextPatientId: 1,
        waveIndex: 0,
        hazardIndex: 0,
        shiftElapsed: 0,
        timeLeft: cfg.shiftDuration,
        score: 0,
        saved: 0,
        fatalities: 0,
        totalPicks: 0,
        accuratePicks: 0,
        hazards: {
          powerOut: false,
          bioLeak: false,
          shutterLocked: false
        },
        guideTarget: null,
        bannerText: cfg.description,
        bannerWarn: false
      };

      this.hud.hideAllOverlays();
      this.hud.setPaused(false);
      this.hud.update(this.state);
      this.mode = startImmediately ? 'PLAYING' : 'BRIEFING';
    }

    setPaused(paused) {
      if (this.mode !== 'PLAYING' && this.mode !== 'PAUSED') return;
      this.mode = paused ? 'PAUSED' : 'PLAYING';
      this.hud.setPaused(paused);
    }

    dropCarriedResource() {
      const m = this.state.medic;
      if (!m.carryingResource) return;
      const dropped = C.RESOURCES[m.carryingResource].short;
      m.carryingResource = null;
      const msg = this.state.levelConfig.strictCap
        ? `DROPPED ${dropped} (-1 CAP)`
        : `DROPPED ${dropped}`;
      this.state.floatingTexts.push(E.createFloatingText(m.x, m.y - 24, msg, '#f87171'));
      Sound.priorityError();
      this.checkResourceCapDepletion();
    }

    loop(ts) {
      const dt = this.lastTimestamp ? Math.min(0.05, (ts - this.lastTimestamp) / 1000) : 0;
      this.lastTimestamp = ts;
      this.elapsed += dt;

      if (this.mode === 'PLAYING' && this.state) {
        this.update(dt);
      }

      if (this.state) {
        this.renderer.render(this.state, this.elapsed);
      }

      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }

    update(dt) {
      const st = this.state;
      const cfg = st.levelConfig;

      st.shiftElapsed += dt;
      st.timeLeft = Math.max(0, st.timeLeft - dt);

      this.processSpawns(st);
      this.processHazards(st);
      this.updateMedicMovement(st, dt);
      this.handleCollisionsAndInteractions(st);
      this.updatePatients(st, dt);
      this.updateParticlesAndText(st, dt);
      this.updateGuidanceBanner(st);
      this.hud.update(st);

      if (this.mode === 'PLAYING') {
        this.checkEndConditions(st, cfg);
      }
    }

    processSpawns(st) {
      const wave = st.levelConfig.wave;
      const activeCount = st.patients.filter(
        (p) => p.state !== 'SAVED' && p.state !== 'FLATLINED'
      ).length;
      if (activeCount === 0 && st.waveIndex < wave.length) {
        const gap = wave[st.waveIndex].time - st.shiftElapsed;
        if (gap > 0.8) {
          const shift = gap - 0.8;
          for (let i = st.waveIndex; i < wave.length; i += 1) {
            wave[i].time -= shift;
          }
        }
      }

      while (st.waveIndex < wave.length && st.shiftElapsed >= wave[st.waveIndex].time) {
        const freeSlotIndex = this.findFreeIntakeSlot(st);
        if (freeSlotIndex === -1) {
          break; // Wait until an intake chair opens
        }
        const spec = wave[st.waveIndex];
        const slot = st.levelConfig.intakeSlots[freeSlotIndex];
        const p = E.createPatient(
          st.nextPatientId++,
          spec.acuity,
          spec.resource,
          freeSlotIndex,
          slot.x,
          slot.y
        );
        st.patients.push(p);
        st.waveIndex += 1;
        E.spawnParticles(st.particles, slot.x, slot.y, p.acuity.color, 8);
      }
    }

    findFreeIntakeSlot(st) {
      const used = new Set(
        st.patients.filter((p) => p.state === 'WAITING').map((p) => p.slotIndex)
      );
      for (let i = 0; i < st.levelConfig.intakeSlots.length; i += 1) {
        if (!used.has(i)) return i;
      }
      return -1;
    }

    processHazards(st) {
      const events = st.levelConfig.hazardEvents;
      while (st.hazardIndex < events.length && st.shiftElapsed >= events[st.hazardIndex].time) {
        const ev = events[st.hazardIndex];
        st.hazardIndex += 1;
        this.activateHazard(st, ev.kind, ev.message);
      }
    }

    activateHazard(st, kind, message) {
      if (kind === 'POWER') st.hazards.powerOut = true;
      else if (kind === 'VENT') st.hazards.bioLeak = true;
      else if (kind === 'SHUTTER') st.hazards.shutterLocked = true;

      const sw = st.switches.find((s) => s.kind === kind);
      if (sw) sw.hazardActive = true;

      st.floatingTexts.push(E.createFloatingText(C.CANVAS_WIDTH * 0.5, 64, message, '#fca5a5'));
      Sound.hazardAlert();
    }

    updateMedicMovement(st, dt) {
      const m = st.medic;
      if (m.interactCooldown > 0) m.interactCooldown = Math.max(0, m.interactCooldown - dt);

      let dx = 0;
      let dy = 0;
      if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

      if (dx === 0 && dy === 0 && (Math.abs(this.stickVec.x) > 0.05 || Math.abs(this.stickVec.y) > 0.05)) {
        dx = this.stickVec.x;
        dy = this.stickVec.y;
      }

      if (dx !== 0 || dy !== 0) {
        m.moveTarget = null;
        const len = Math.hypot(dx, dy);
        if (len > 1) {
          dx /= len;
          dy /= len;
        }
      } else if (m.moveTarget) {
        const tx = m.moveTarget.x - m.x;
        const ty = m.moveTarget.y - m.y;
        const dist = Math.hypot(tx, ty);
        if (dist <= 6) {
          m.moveTarget = null;
        } else {
          dx = tx / dist;
          dy = ty / dist;
        }
      }

      m.vx = dx * m.speed;
      m.vy = dy * m.speed;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      if (Math.abs(m.vx) > 1 || Math.abs(m.vy) > 1) {
        m.facing = Math.atan2(m.vy, m.vx);
      }

      // Solid obstacle collision & sliding
      Col.resolveWorldBounds(m, C.CANVAS_WIDTH, C.CANVAS_HEIGHT, 20);
      for (const wall of st.levelConfig.walls) {
        Col.circleVsRectResolve(m, wall);
      }
      if (st.levelConfig.shutterRect && st.hazards.shutterLocked) {
        Col.circleVsRectResolve(m, st.levelConfig.shutterRect);
      }
      for (const solid of st.levelConfig.baySolids) {
        Col.circleVsRectResolve(m, solid);
      }
      for (const sup of st.supplies) {
        Col.circleVsRectResolve(m, sup);
      }
    }

    handleCollisionsAndInteractions(st) {
      const m = st.medic;

      // 1. Environmental switches (Level 2)
      for (const sw of st.switches) {
        if (sw.hazardActive && Col.circleOverlapsRect(m.x, m.y, m.radius, sw, 6)) {
          sw.hazardActive = false;
          if (sw.kind === 'POWER') st.hazards.powerOut = false;
          else if (sw.kind === 'VENT') st.hazards.bioLeak = false;
          else if (sw.kind === 'SHUTTER') st.hazards.shutterLocked = false;

          st.score += C.SWITCH_RESET_BONUS;
          const center = Col.rectCenter(sw);
          E.spawnParticles(st.particles, center.x, center.y, '#14b8a6', 14);
          st.floatingTexts.push(E.createFloatingText(center.x, center.y - 12, `RESTORED +${C.SWITCH_RESET_BONUS}`, '#5eead4'));
          Sound.switchFlip();
        }
      }

      // 2. Waiting patients pickup (only when hands are empty)
      if (!m.carryingPatient && !m.carryingResource) {
        for (const p of st.patients) {
          if (p.state === 'WAITING' && Col.circleOverlapsCircle(m, p, 6)) {
            this.pickupWaitingPatient(st, p);
            break;
          }
        }
      }

      // 3. Treatment bays: admit escorted patient OR deliver matching resource
      for (const bay of st.bays) {
        if (!Col.circleOverlapsRect(m.x, m.y, m.radius, bay, 4)) continue;
        const center = Col.rectCenter(bay);

        if (m.carryingPatient && !bay.patient) {
          const p = m.carryingPatient;
          m.carryingPatient = null;
          p.state = 'IN_BAY';
          p.bayId = bay.id;
          bay.patient = p;
          E.spawnParticles(st.particles, center.x, center.y, '#38bdf8', 10);
          st.floatingTexts.push(E.createFloatingText(center.x, bay.y + 12, `ADMITTED · NEEDS ${p.resource.short}`, '#7dd3fc'));
          Sound.admit();
          break;
        }

        if (m.carryingResource && bay.patient && bay.patient.state === 'IN_BAY') {
          const p = bay.patient;
          if (p.resourceKey === m.carryingResource) {
            m.carryingResource = null;
            p.state = 'TREATING';
            p.treatProgress = 0;
            E.spawnParticles(st.particles, center.x, center.y, p.resource.color, 12);
            st.floatingTexts.push(E.createFloatingText(center.x, bay.y + 14, 'TREATING...', '#38bdf8'));
            Sound.pickup();
          } else if (m.interactCooldown <= 0) {
            m.interactCooldown = 0.6;
            st.floatingTexts.push(E.createFloatingText(center.x, bay.y + 14, `NEEDS ${p.resource.short}!`, '#fbbf24'));
            Sound.priorityError();
          }
          break;
        }
      }

      // 4. Supply stations pickup
      for (const sup of st.supplies) {
        if (!Col.circleOverlapsRect(m.x, m.y, m.radius, sup, 10)) continue;
        if (m.carryingPatient) {
          if (m.interactCooldown <= 0) {
            m.interactCooldown = 0.65;
            st.floatingTexts.push(E.createFloatingText(m.x, m.y - 24, 'ADMIT PATIENT FIRST!', '#fbbf24'));
          }
          break;
        }
        if (m.carryingResource === sup.resourceKey) break;
        if (m.interactCooldown > 0) break;
        if (!sup.unlimited && sup.stock <= 0) {
          m.interactCooldown = 0.6;
          st.floatingTexts.push(E.createFloatingText(sup.x + 60, sup.y + 20, `${sup.resource.short} DEPLETED!`, '#f87171'));
          Sound.priorityError();
          break;
        }

        const wasCarrying = m.carryingResource;
        if (!sup.unlimited) sup.stock -= 1;
        m.carryingResource = sup.resourceKey;
        m.interactCooldown = 0.55;

        const center = Col.rectCenter(sup);
        if (wasCarrying && st.levelConfig.strictCap) {
          st.floatingTexts.push(E.createFloatingText(center.x, sup.y - 8, `SWAPPED (-1 ${C.RESOURCES[wasCarrying].short} WASTED)`, '#fbbf24'));
        } else {
          st.floatingTexts.push(E.createFloatingText(center.x, sup.y - 8, `+ ${sup.resource.label}`, sup.resource.color));
        }
        E.spawnParticles(st.particles, center.x, center.y, sup.resource.color, 9);
        Sound.pickup();
        break;
      }
    }

    pickupWaitingPatient(st, picked) {
      const waiting = st.patients.filter((p) => p.state === 'WAITING');
      let highestRank = 0;
      for (const w of waiting) {
        if (w.acuity.rank > highestRank) highestRank = w.acuity.rank;
      }

      st.totalPicks += 1;
      if (picked.acuity.rank >= highestRank) {
        st.accuratePicks += 1;
        st.score += C.PRIORITY_BONUS;
        st.floatingTexts.push(E.createFloatingText(picked.x, picked.y - 22, `PRIORITY OK +${C.PRIORITY_BONUS}`, '#34d399'));
        Sound.pickup();
      } else {
        st.score = Math.max(0, st.score + C.PRIORITY_PENALTY);
        st.floatingTexts.push(E.createFloatingText(picked.x, picked.y - 22, `WRONG PRIORITY ${C.PRIORITY_PENALTY}`, '#f87171'));
        Sound.priorityError();
      }

      picked.state = 'ESCORTED';
      st.medic.carryingPatient = picked;
    }

    updatePatients(st, dt) {
      for (const p of st.patients) {
        if (p.state === 'SAVED' || p.state === 'FLATLINED') continue;

        if (p.state === 'TREATING') {
          const speedMult = st.hazards.powerOut ? 0.45 : 1.0;
          p.treatProgress += (dt / C.TREATMENT_DURATION) * speedMult;
          if (p.treatProgress >= 1) {
            this.completePatientTreatment(st, p);
          }
          continue;
        }

        let decayRate = p.acuity.decayBay;
        if (p.state === 'WAITING') {
          decayRate = p.acuity.decayWaiting * (st.hazards.bioLeak ? 1.7 : 1.0);
        } else if (p.state === 'IN_BAY' && st.hazards.powerOut) {
          decayRate = p.acuity.decayBay * 1.65;
        }

        p.vitals -= decayRate * dt;
        if (p.vitals <= 0) {
          this.handleFlatline(st, p);
        }
      }
    }

    completePatientTreatment(st, p) {
      const bay = st.bays.find((b) => b.id === p.bayId);
      if (bay) bay.patient = null;

      p.state = 'SAVED';
      st.saved += 1;
      const vitalBonus = Math.round(p.vitals * 0.5);
      const pts = p.acuity.points + vitalBonus;
      st.score += pts;

      const cx = bay ? bay.x + bay.w * 0.5 : p.x;
      const cy = bay ? bay.y + bay.h * 0.5 : p.y;
      E.spawnParticles(st.particles, cx, cy, '#10b981', 18);
      st.floatingTexts.push(E.createFloatingText(cx, cy - 16, `SAVED +${pts}`, '#34d399'));
      Sound.treatSuccess();
    }

    handleFlatline(st, p) {
      p.vitals = 0;
      p.state = 'FLATLINED';
      st.fatalities += 1;
      st.score = Math.max(0, st.score + C.FATALITY_PENALTY);

      let fx = p.x;
      let fy = p.y;
      if (st.medic.carryingPatient && st.medic.carryingPatient.id === p.id) {
        st.medic.carryingPatient = null;
        fx = st.medic.x;
        fy = st.medic.y;
      }
      if (p.bayId !== null) {
        const bay = st.bays.find((b) => b.id === p.bayId);
        if (bay) {
          bay.patient = null;
          fx = bay.x + bay.w * 0.5;
          fy = bay.y + bay.h * 0.5;
        }
      }

      E.spawnParticles(st.particles, fx, fy, '#ef4444', 18);
      st.floatingTexts.push(E.createFloatingText(fx, fy - 14, `FLATLINE ${C.FATALITY_PENALTY}`, '#ef4444'));
      Sound.flatline();
    }

    updateParticlesAndText(st, dt) {
      for (let i = st.particles.length - 1; i >= 0; i -= 1) {
        const pt = st.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        if (pt.life <= 0) st.particles.splice(i, 1);
      }

      for (let i = st.floatingTexts.length - 1; i >= 0; i -= 1) {
        const ft = st.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) st.floatingTexts.splice(i, 1);
      }
    }

    updateGuidanceBanner(st) {
      const m = st.medic;
      st.guideTarget = null;
      st.bannerWarn = false;

      if (st.levelConfig.level === 2) {
        const activeHazard = st.switches.find((s) => s.hazardActive);
        if (activeHazard) {
          st.bannerText = `ENVIRONMENTAL ALERT: Collide with ${activeHazard.label} switch to restore ward systems!`;
          st.bannerWarn = true;
          return;
        }
        st.bannerText = 'LEVEL 2 PROTOCOL: Prioritize CRITICAL patients, conserve strict supply cap, and watch switches.';
        return;
      }

      // Level 1 guided rule prompts + visual target ring
      if (m.carryingPatient) {
        const openBay = st.bays.find((b) => !b.patient);
        if (openBay) {
          st.guideTarget = Col.rectCenter(openBay);
          st.bannerText = `STEP 2: Escort ${m.carryingPatient.acuity.label} patient into ${openBay.label} (needs ${m.carryingPatient.resource.label}).`;
        } else {
          st.bannerText = 'BAYS FULL: Wait for a bay to clear or drop supply if needed.';
          st.bannerWarn = true;
        }
        return;
      }

      const bayPatients = st.bays.map((b) => b.patient).filter((p) => p && p.state === 'IN_BAY');
      bayPatients.sort((a, b) => b.acuity.rank - a.acuity.rank || a.vitals - b.vitals);

      if (m.carryingResource) {
        const matchingBay = st.bays.find(
          (b) => b.patient && b.patient.state === 'IN_BAY' && b.patient.resourceKey === m.carryingResource
        );
        if (matchingBay) {
          st.guideTarget = Col.rectCenter(matchingBay);
          st.bannerText = `STEP 3: Deliver ${C.RESOURCES[m.carryingResource].label} to ${matchingBay.label} to stabilize patient.`;
        } else {
          st.bannerText = `HOLDING ${C.RESOURCES[m.carryingResource].label}: Press Q to drop or admit a matching patient.`;
          st.bannerWarn = true;
        }
        return;
      }

      const waiting = st.patients.filter((p) => p.state === 'WAITING');
      waiting.sort((a, b) => b.acuity.rank - a.acuity.rank || a.vitals - b.vitals);
      const openBay = st.bays.find((b) => !b.patient);

      if (waiting.length > 0 && openBay && (waiting[0].acuityKey === 'CRITICAL' || bayPatients.length === 0)) {
        const top = waiting[0];
        st.guideTarget = { x: top.x, y: top.y };
        st.bannerText = `STEP 1: Prioritize ${top.acuity.label} patient in Intake (${top.resource.short} needed) — collide to escort.`;
        return;
      }

      if (bayPatients.length > 0) {
        const topBayPatient = bayPatients[0];
        const sup = st.supplies.find((s) => s.resourceKey === topBayPatient.resourceKey);
        if (sup) st.guideTarget = Col.rectCenter(sup);
        st.bannerText = `STEP 3: Collect ${topBayPatient.resource.label} from Supply Wing for BAY ${topBayPatient.bayId}.`;
        return;
      }

      if (waiting.length > 0) {
        const top = waiting[0];
        st.guideTarget = { x: top.x, y: top.y };
        st.bannerText = `STEP 1: Prioritize ${top.acuity.label} patient in Intake (${top.resource.short} needed) — collide to escort.`;
        return;
      }

      st.bannerText = 'GUIDED WARD: Stand ready at Triage Intake for incoming patients.';
    }

    checkResourceCapDepletion() {
      const st = this.state;
      if (!st || !st.levelConfig.strictCap) return false;
      const remainingNeeded = st.levelConfig.targetSaved - st.saved;
      const inStock = st.supplies.reduce((acc, s) => acc + s.stock, 0);
      const carried = st.medic.carryingResource ? 1 : 0;
      const activeTreatments = st.patients.filter((p) => p.state === 'TREATING').length;
      if (inStock + carried + activeTreatments < remainingNeeded) {
        this.endGame(false, 'Strict resource cap exhausted — remaining supplies cannot save enough patients.');
        return true;
      }
      return false;
    }

    checkEndConditions(st, cfg) {
      if (st.saved >= cfg.targetSaved) {
        this.endGame(true, `Saved ${st.saved} patients with ${st.fatalities} fatalities.`);
        return;
      }
      if (st.fatalities > cfg.maxFatalities) {
        this.endGame(false, `Code Black: ${st.fatalities} fatalities exceeded maximum threshold (${cfg.maxFatalities}).`);
        return;
      }
      if (st.timeLeft <= 0) {
        this.endGame(false, `Shift timer expired with ${st.saved} / ${cfg.targetSaved} patients saved.`);
        return;
      }
      this.checkResourceCapDepletion();
    }

    endGame(won, reason) {
      this.mode = 'ENDED';
      if (won) {
        this.state.score += Math.round(this.state.timeLeft * 5);
        Sound.levelWin();
      } else {
        Sound.levelLose();
      }
      this.hud.update(this.state);
      this.hud.showResult(won, reason, this.state);
    }
  }

  global.addEventListener('DOMContentLoaded', () => {
    global.erGame = new ERGame();
  });
})(window);
