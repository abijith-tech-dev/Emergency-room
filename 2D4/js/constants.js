(function (global) {
  'use strict';

  const ER_CONSTANTS = {
    CANVAS_WIDTH: 960,
    CANVAS_HEIGHT: 560,
    MEDIC_SPEED: 245,
    MEDIC_RADIUS: 15,
    PATIENT_RADIUS: 15,
    INTERACT_PAD: 14,
    TREATMENT_DURATION: 0.55,
    PRIORITY_BONUS: 50,
    PRIORITY_PENALTY: -40,
    FATALITY_PENALTY: -150,
    SWITCH_RESET_BONUS: 35,

    ACUITY: {
      CRITICAL: {
        id: 'CRITICAL',
        rank: 3,
        label: 'CRITICAL',
        short: 'CRIT',
        color: '#ef4444',
        glow: 'rgba(239, 68, 68, 0.35)',
        decayWaiting: 5.0,
        decayBay: 2.3,
        points: 300
      },
      URGENT: {
        id: 'URGENT',
        rank: 2,
        label: 'URGENT',
        short: 'URG',
        color: '#f59e0b',
        glow: 'rgba(245, 158, 11, 0.3)',
        decayWaiting: 3.1,
        decayBay: 1.4,
        points: 200
      },
      STABLE: {
        id: 'STABLE',
        rank: 1,
        label: 'STABLE',
        short: 'STB',
        color: '#10b981',
        glow: 'rgba(16, 185, 129, 0.25)',
        decayWaiting: 1.75,
        decayBay: 0.8,
        points: 120
      }
    },

    RESOURCES: {
      O2: {
        id: 'O2',
        label: 'O₂ TANK',
        short: 'O₂',
        color: '#38bdf8',
        bg: 'rgba(56, 189, 248, 0.18)'
      },
      KIT: {
        id: 'KIT',
        label: 'TRAUMA KIT',
        short: 'KIT',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.18)'
      },
      IV: {
        id: 'IV',
        label: 'IV FLUID',
        short: 'IV',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.18)'
      }
    },

    PATIENT_NAMES: [
      'A. Rivera', 'M. Chen', 'J. Vance', 'S. Patel',
      'K. Okafor', 'L. Novak', 'D. Kim', 'R. Torres',
      'E. Brooks', 'N. Rossi', 'T. Sato', 'H. Alverez',
      'C. Wright', 'P. Nair', 'B. Meyer', 'V. Costa'
    ]
  };

  global.ER_CONSTANTS = ER_CONSTANTS;
})(window);
