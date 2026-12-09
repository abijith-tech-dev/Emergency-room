# Triage Ward — Emergency Room (Simulation G0292 Core)

A single-screen 2D HTML5 Canvas/JS emergency room simulation built around **patient prioritization**, **resource allocation**, **sprite collision**, and **HUD state tracking**.

## Game Overview

- **Genre / Category:** Simulation
- **Difficulty:** Hard
- **Core Mechanic:** Emergency Room (`Simulation G0292 Core`)
- **Objective:** Accurately prioritize patients by clinical acuity (`CRITICAL` > `URGENT` > `STABLE`) and allocate limited medical supplies (`O₂`, `TRAUMA KIT`, `IV FLUID`) across treatment bays.

## Levels

1. **Level 1 — Guided Starter Ward:** Establishes emergency room rules with a live guided prompt banner, priority reminders, 3 treatment bays, and unlimited supply stations.
2. **Level 2 — Crisis Protocol:** Combines core ER triage with **secondary environmental switches** (Backup Power Breaker, Bio-Vent Purge, Corridor Shutter Override) and a **strict resource cap** across the ward.

## Controls

- **Desktop Move:** `WASD` or `Arrow Keys` (or click/drag on the canvas floor)
- **Mobile Move:** Virtual thumbstick or tap/drag directly on the ER floor (auto-scaled to preserve `960:560` aspect ratio in portrait & landscape)
- **Interact / Escort / Supply / Switch:** Walk into (sprite collision) patients, bays, supply dispensers, or environmental switches
- **Drop Carried Item (Waste in Lvl 2):** `Q` key or mobile `DROP` button
- **Pause:** `P` or `Escape`
- **Restart:** `R` or HUD Restart button

## Project Structure

- `index.html` — Single-screen layout, HUD telemetry bar, and overlays
- `style.css` — Clinical dark-slate ER theme and responsive styling
- `js/constants.js` — Acuity tiers, resource definitions, and simulation constants
- `js/audio.js` — Web Audio API procedural clinical sound effects
- `js/entities.js` — Medic, patient, bay, supply, switch, particle, and popup models
- `js/collision.js` — AABB wall sliding collision and sprite proximity zone checks
- `js/levels.js` — Level 1 & Level 2 floorplans, patient waves, switches, and caps
- `js/renderer.js` — 2D HTML5 Canvas ward, sprites, EKG monitors, and hazard overlays
- `js/hud.js` — Real-time HUD state tracking and debrief/briefing modal management
- `js/game.js` — Main loop, input controller, triage state machine, and win/lose logic

## Running Locally

Open `index.html` directly in any modern browser, or serve the folder via any static HTTP server.
