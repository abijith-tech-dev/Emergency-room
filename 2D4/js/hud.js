(function (global) {
  'use strict';

  const C = global.ER_CONSTANTS;

  class ERHud {
    constructor() {
      this.els = {
        levelBadge: document.getElementById('hud-level-badge'),
        timer: document.getElementById('hud-timer'),
        score: document.getElementById('hud-score'),
        saved: document.getElementById('hud-saved'),
        fatalities: document.getElementById('hud-fatalities'),
        accuracy: document.getElementById('hud-accuracy'),
        carrying: document.getElementById('hud-carrying'),
        capCard: document.getElementById('hud-cap-card'),
        capO2: document.getElementById('cap-o2'),
        capKit: document.getElementById('cap-kit'),
        capIv: document.getElementById('cap-iv'),
        guidedBanner: document.getElementById('guided-banner'),
        guidedText: document.getElementById('guided-text'),
        envAlerts: document.getElementById('env-alerts'),
        overlayBriefing: document.getElementById('overlay-briefing'),
        overlayPause: document.getElementById('overlay-pause'),
        overlayResult: document.getElementById('overlay-result'),
        resultBadge: document.getElementById('result-badge'),
        resultGrade: document.getElementById('result-grade'),
        resultTitle: document.getElementById('result-title'),
        resultReason: document.getElementById('result-reason'),
        resSaved: document.getElementById('res-saved'),
        resFatalities: document.getElementById('res-fatalities'),
        resAccuracy: document.getElementById('res-accuracy'),
        resScore: document.getElementById('res-score'),
        btnNextLevel: document.getElementById('btn-next-level'),
        btnMute: document.getElementById('btn-mute'),
        btnPause: document.getElementById('btn-pause'),
        btnTouchDrop: document.getElementById('btn-touch-drop')
      };
    }

    formatTime(seconds) {
      const s = Math.max(0, Math.ceil(seconds));
      const mins = Math.floor(s / 60);
      const rem = s % 60;
      return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }

    update(state) {
      const cfg = state.levelConfig;
      this.els.levelBadge.textContent = cfg.code;

      this.els.timer.textContent = this.formatTime(state.timeLeft);
      this.els.timer.className = 'metric-value mono' + (state.timeLeft <= 20 ? ' accent-red' : '');

      this.els.score.textContent = String(state.score);
      this.els.saved.textContent = `${state.saved} / ${cfg.targetSaved}`;
      this.els.fatalities.textContent = `${state.fatalities} / ${cfg.maxFatalities}`;

      const acc = state.totalPicks === 0
        ? 100
        : Math.round((state.accuratePicks / state.totalPicks) * 100);
      this.els.accuracy.textContent = `${acc}%`;
      this.els.accuracy.className = 'metric-value mono ' + (
        acc >= 85 ? 'accent-green' : acc >= 65 ? 'accent-amber' : 'accent-red'
      );

      const m = state.medic;
      if (m.carryingPatient) {
        const p = m.carryingPatient;
        this.els.carrying.textContent = `ESCORT: ${p.acuity.short} (${p.resource.short})`;
        this.els.carrying.className = 'metric-value carry-patient';
      } else if (m.carryingResource) {
        this.els.carrying.textContent = C.RESOURCES[m.carryingResource].label;
        this.els.carrying.className = 'metric-value carry-item';
      } else {
        this.els.carrying.textContent = 'NONE';
        this.els.carrying.className = 'metric-value carry-empty';
      }

      if (this.els.btnTouchDrop) {
        if (m.carryingResource) {
          this.els.btnTouchDrop.disabled = false;
          this.els.btnTouchDrop.textContent = `DROP ${C.RESOURCES[m.carryingResource].short}`;
        } else {
          this.els.btnTouchDrop.disabled = true;
          this.els.btnTouchDrop.textContent = 'DROP ITEM';
        }
      }

      if (cfg.strictCap) {
        this.els.capCard.classList.remove('hidden');
        this.updateCapPill(this.els.capO2, 'O₂', state.supplies.find((s) => s.resourceKey === 'O2'));
        this.updateCapPill(this.els.capKit, 'KIT', state.supplies.find((s) => s.resourceKey === 'KIT'));
        this.updateCapPill(this.els.capIv, 'IV', state.supplies.find((s) => s.resourceKey === 'IV'));
      } else {
        this.els.capCard.classList.add('hidden');
      }

      this.els.guidedText.textContent = state.bannerText;
      this.els.guidedBanner.classList.toggle('warn', Boolean(state.bannerWarn));

      this.renderAlerts(state);
    }

    updateCapPill(el, label, station) {
      const stock = station ? station.stock : 0;
      el.textContent = `${label} ${stock}`;
      el.classList.toggle('depleted', stock <= 0);
    }

    renderAlerts(state) {
      const active = [];
      if (state.hazards.powerOut) active.push('POWER FAIL · HIT BREAKER');
      if (state.hazards.bioLeak) active.push('BIO-HAZARD · PURGE VENT');
      if (state.hazards.shutterLocked) active.push('SHUTTER LOCKED · OVERRIDE');

      if (active.length === 0) {
        this.els.envAlerts.classList.add('hidden');
        this.els.envAlerts.innerHTML = '';
        return;
      }

      this.els.envAlerts.classList.remove('hidden');
      this.els.envAlerts.innerHTML = active
        .map((txt) => `<span class="alert-chip">${txt}</span>`)
        .join('');
    }

    hideAllOverlays() {
      this.els.overlayBriefing.classList.add('hidden');
      this.els.overlayPause.classList.add('hidden');
      this.els.overlayResult.classList.add('hidden');
    }

    showBriefing() {
      this.hideAllOverlays();
      this.els.overlayBriefing.classList.remove('hidden');
    }

    setPaused(paused) {
      this.els.overlayPause.classList.toggle('hidden', !paused);
      this.els.btnPause.textContent = paused ? 'RESUME' : 'PAUSE';
    }

    setMuteLabel(muted) {
      this.els.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    }

    showResult(won, reason, state) {
      this.hideAllOverlays();
      const cfg = state.levelConfig;
      const acc = state.totalPicks === 0
        ? 100
        : Math.round((state.accuratePicks / state.totalPicks) * 100);

      let grade = 'FAIL';
      if (won) {
        if (state.fatalities === 0 && acc >= 90) grade = 'S';
        else if (state.fatalities <= 1 && acc >= 75) grade = 'A';
        else if (acc >= 60) grade = 'B';
        else grade = 'C';
      }

      this.els.resultBadge.textContent = won ? `${cfg.code} · CLEARED` : `${cfg.code} · FAILED`;
      this.els.resultGrade.textContent = won ? `GRADE ${grade}` : 'CODE BLACK';
      this.els.resultGrade.classList.toggle('fail', !won);
      this.els.resultTitle.textContent = won ? 'WARD STABILIZED' : 'EMERGENCY OVERLOAD';
      this.els.resultReason.textContent = reason;
      this.els.resSaved.textContent = `${state.saved} / ${cfg.targetSaved}`;
      this.els.resFatalities.textContent = String(state.fatalities);
      this.els.resAccuracy.textContent = `${acc}%`;
      this.els.resScore.textContent = String(state.score);

      if (won && cfg.level === 1) {
        this.els.btnNextLevel.textContent = 'ADVANCE TO LEVEL 2';
        this.els.btnNextLevel.classList.remove('hidden');
      } else if (won && cfg.level === 2) {
        this.els.btnNextLevel.textContent = 'REPLAY FROM LEVEL 1';
        this.els.btnNextLevel.classList.remove('hidden');
      } else {
        this.els.btnNextLevel.classList.add('hidden');
      }

      this.els.overlayResult.classList.remove('hidden');
    }
  }

  global.ERHud = ERHud;
})(window);
