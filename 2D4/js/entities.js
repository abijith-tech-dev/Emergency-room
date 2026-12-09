(function (global) {
  'use strict';

  const C = global.ER_CONSTANTS;

  function createMedic(x, y) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      radius: C.MEDIC_RADIUS,
      speed: C.MEDIC_SPEED,
      facing: 0,
      walkPhase: 0,
      carryingPatient: null,
      carryingResource: null,
      interactCooldown: 0,
      moveTarget: null
    };
  }

  function createPatient(id, acuityKey, resourceKey, slotIndex, x, y, initialVitals = 100) {
    const acuity = C.ACUITY[acuityKey];
    const resource = C.RESOURCES[resourceKey];
    const name = C.PATIENT_NAMES[(id - 1) % C.PATIENT_NAMES.length];
    return {
      id,
      name,
      acuityKey,
      acuity,
      resourceKey,
      resource,
      slotIndex,
      x,
      y,
      radius: C.PATIENT_RADIUS,
      vitals: initialVitals,
      state: 'WAITING',
      bayId: null,
      treatProgress: 0,
      pulsePhase: (id * 1.1) % (Math.PI * 2)
    };
  }

  function createBay(id, label, x, y, w, h) {
    return {
      id,
      label,
      x,
      y,
      w,
      h,
      patient: null
    };
  }

  function createSupplyStation(id, resourceKey, x, y, w, h, stock) {
    const resource = C.RESOURCES[resourceKey];
    return {
      id,
      resourceKey,
      resource,
      x,
      y,
      w,
      h,
      stock,
      maxStock: stock,
      unlimited: !Number.isFinite(stock)
    };
  }

  function createEnvSwitch(id, kind, label, x, y, w, h) {
    return {
      id,
      kind,
      label,
      x,
      y,
      w,
      h,
      hazardActive: false,
      flashPhase: 0
    };
  }

  function createFloatingText(x, y, text, color = '#f8fafc') {
    return {
      x,
      y,
      vy: -36,
      text,
      color,
      life: 1.15,
      maxLife: 1.15
    };
  }

  function spawnParticles(list, x, y, color, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 45 + Math.random() * 95;
      list.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2.2 + Math.random() * 2.5,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75
      });
    }
  }

  global.EREntities = {
    createMedic,
    createPatient,
    createBay,
    createSupplyStation,
    createEnvSwitch,
    createFloatingText,
    spawnParticles
  };
})(window);
