(function (global) {
  'use strict';

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function circleVsRectResolve(circle, rect) {
    const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
    const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= circle.radius * circle.radius) {
      return false;
    }

    if (distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const overlap = circle.radius - dist;
      circle.x += (dx / dist) * overlap;
      circle.y += (dy / dist) * overlap;
      return true;
    }

    const leftPen = circle.x - rect.x;
    const rightPen = rect.x + rect.w - circle.x;
    const topPen = circle.y - rect.y;
    const bottomPen = rect.y + rect.h - circle.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

    if (minPen === leftPen) circle.x = rect.x - circle.radius;
    else if (minPen === rightPen) circle.x = rect.x + rect.w + circle.radius;
    else if (minPen === topPen) circle.y = rect.y - circle.radius;
    else circle.y = rect.y + rect.h + circle.radius;

    return true;
  }

  function resolveWorldBounds(circle, width, height, pad = 20) {
    circle.x = clamp(circle.x, pad + circle.radius, width - pad - circle.radius);
    circle.y = clamp(circle.y, pad + circle.radius, height - pad - circle.radius);
  }

  function circleOverlapsRect(cx, cy, radius, rect, pad = 0) {
    const rx = rect.x - pad;
    const ry = rect.y - pad;
    const rw = rect.w + pad * 2;
    const rh = rect.h + pad * 2;
    const closestX = clamp(cx, rx, rx + rw);
    const closestY = clamp(cy, ry, ry + rh);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= radius * radius;
  }

  function circleOverlapsCircle(a, b, pad = 0) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const r = a.radius + b.radius + pad;
    return dx * dx + dy * dy <= r * r;
  }

  function rectCenter(rect) {
    return {
      x: rect.x + rect.w * 0.5,
      y: rect.y + rect.h * 0.5
    };
  }

  global.ERCollision = {
    clamp,
    circleVsRectResolve,
    resolveWorldBounds,
    circleOverlapsRect,
    circleOverlapsCircle,
    rectCenter
  };
})(window);
