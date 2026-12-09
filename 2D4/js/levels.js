(function (global) {
  'use strict';

  const E = global.EREntities;

  function buildCommonLayout(supplyStock) {
    const walls = [
      // Triage divider walls (leaving central doorway y: 175..385)
      { x: 215, y: 20, w: 20, h: 155, label: 'WALL' },
      { x: 215, y: 385, w: 20, h: 155, label: 'WALL' },
      // Supply wing partition (top & bottom open passages y: 20..86 and 474..540)
      { x: 660, y: 86, w: 22, h: 112, label: 'WALL' },
      { x: 660, y: 362, w: 22, h: 112, label: 'WALL' }
    ];

    const intakeSlots = [
      { x: 96, y: 120 },
      { x: 96, y: 225 },
      { x: 96, y: 330 },
      { x: 96, y: 435 }
    ];

    const bays = [
      E.createBay(1, 'BAY 1', 350, 76, 175, 110),
      E.createBay(2, 'BAY 2', 350, 225, 175, 110),
      E.createBay(3, 'BAY 3', 350, 374, 175, 110)
    ];

    const baySolids = bays.map((b) => ({
      bayId: b.id,
      x: b.x + 28,
      y: b.y + 26,
      w: b.w - 56,
      h: b.h - 52
    }));

    const supplies = [
      E.createSupplyStation('sup-o2', 'O2', 782, 96, 126, 92, supplyStock.O2),
      E.createSupplyStation('sup-kit', 'KIT', 782, 234, 126, 92, supplyStock.KIT),
      E.createSupplyStation('sup-iv', 'IV', 782, 372, 126, 92, supplyStock.IV)
    ];

    return { walls, intakeSlots, bays, baySolids, supplies };
  }

  function createLevelConfig(levelNum) {
    if (levelNum === 1) {
      const layout = buildCommonLayout({ O2: Infinity, KIT: Infinity, IV: Infinity });
      return {
        level: 1,
        code: 'LVL 1 · GUIDED WARD',
        title: 'Starter Emergency Ward',
        description: 'Prioritize CRITICAL (Red) patients first, admit to bays, and deliver matching supplies.',
        shiftDuration: 120,
        targetSaved: 8,
        maxFatalities: 2,
        strictCap: false,
        hasSwitches: false,
        medicSpawn: { x: 292, y: 280 },
        ...layout,
        shutterRect: null,
        switches: [],
        hazardEvents: [],
        wave: [
          { time: 0.4, acuity: 'STABLE', resource: 'O2' },
          { time: 1.1, acuity: 'CRITICAL', resource: 'KIT' },
          { time: 8.0, acuity: 'URGENT', resource: 'IV' },
          { time: 15.0, acuity: 'CRITICAL', resource: 'O2' },
          { time: 23.0, acuity: 'STABLE', resource: 'KIT' },
          { time: 30.0, acuity: 'URGENT', resource: 'O2' },
          { time: 37.5, acuity: 'CRITICAL', resource: 'IV' },
          { time: 45.5, acuity: 'URGENT', resource: 'KIT' },
          { time: 53.5, acuity: 'CRITICAL', resource: 'O2' },
          { time: 62.0, acuity: 'STABLE', resource: 'IV' },
          { time: 70.0, acuity: 'CRITICAL', resource: 'KIT' },
          { time: 78.0, acuity: 'URGENT', resource: 'IV' }
        ]
      };
    }

    const layout = buildCommonLayout({ O2: 5, KIT: 5, IV: 5 });
    return {
      level: 2,
      code: 'LVL 2 · CRISIS PROTOCOL',
      title: 'Crisis Surge & Resource Cap',
      description: 'Counter environmental hazards via switches while rationing strictly capped supplies.',
      shiftDuration: 140,
      targetSaved: 10,
      maxFatalities: 2,
      strictCap: true,
      hasSwitches: true,
      medicSpawn: { x: 292, y: 280 },
      ...layout,
      shutterRect: { x: 660, y: 198, w: 22, h: 164 },
      switches: [
        E.createEnvSwitch('sw-power', 'POWER', 'POWER BREAKER', 795, 26, 114, 42),
        E.createEnvSwitch('sw-vent', 'VENT', 'BIO-VENT PURGE', 368, 500, 138, 38),
        E.createEnvSwitch('sw-shutter', 'SHUTTER', 'SHUTTER OVERRIDE', 586, 256, 62, 48)
      ],
      hazardEvents: [
        { time: 10, kind: 'VENT', message: 'BIO-AEROSOL LEAK: Waiting decay accelerated! Hit BIO-VENT PURGE.' },
        { time: 24, kind: 'SHUTTER', message: 'CORRIDOR SHUTTER LOCKED: Hit SHUTTER OVERRIDE or use outer passages.' },
        { time: 38, kind: 'POWER', message: 'GRID BROWNOUT: Bay monitors offline! Reset POWER BREAKER.' },
        { time: 54, kind: 'VENT', message: 'BIO-AEROSOL LEAK: Purge vents immediately!' },
        { time: 70, kind: 'POWER', message: 'GRID BROWNOUT: Reset POWER BREAKER!' },
        { time: 73, kind: 'SHUTTER', message: 'CORRIDOR SHUTTER LOCKED: Shortcut sealed!' },
        { time: 90, kind: 'VENT', message: 'BIO-AEROSOL LEAK: Waiting room contamination!' },
        { time: 105, kind: 'POWER', message: 'GRID BROWNOUT: Reset POWER BREAKER!' },
        { time: 118, kind: 'SHUTTER', message: 'CORRIDOR SHUTTER LOCKED: Shortcut sealed!' }
      ],
      wave: [
        { time: 0.4, acuity: 'URGENT', resource: 'O2' },
        { time: 1.1, acuity: 'CRITICAL', resource: 'KIT' },
        { time: 6.5, acuity: 'STABLE', resource: 'IV' },
        { time: 13.0, acuity: 'CRITICAL', resource: 'O2' },
        { time: 19.5, acuity: 'URGENT', resource: 'KIT' },
        { time: 26.5, acuity: 'CRITICAL', resource: 'IV' },
        { time: 34.0, acuity: 'URGENT', resource: 'O2' },
        { time: 41.5, acuity: 'CRITICAL', resource: 'KIT' },
        { time: 49.0, acuity: 'STABLE', resource: 'IV' },
        { time: 56.5, acuity: 'CRITICAL', resource: 'O2' },
        { time: 64.5, acuity: 'URGENT', resource: 'KIT' },
        { time: 72.5, acuity: 'CRITICAL', resource: 'IV' },
        { time: 81.0, acuity: 'URGENT', resource: 'O2' }
      ]
    };
  }

  global.ERLevels = {
    createLevelConfig
  };
})(window);
