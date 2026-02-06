/**
 * GWIN Calculator - Core Helpers
 * Utility functions used throughout the calculator
 */

// Query selector shorthand
function $$(root, sel) {
  return (root || document).querySelector(sel);
}

// Query selector all shorthand (returns array)
function $$$(root, sel) {
  return Array.prototype.slice.call((root || document).querySelectorAll(sel));
}

// Parse number with default fallback
function num(v, d) {
  var n = (v === '' || v == null) ? NaN : Number(v);
  return isFinite(n) ? n : (d != null ? d : 0);
}

// Clamp integer to min/max range
function clampInt(v, min, max) {
  var n = parseInt(v, 10);
  if (isNaN(n)) n = 0;
  if (min != null && n < min) n = min;
  if (max != null && n > max) n = max;
  return n;
}

// Export for use in other modules
window.GwinHelpers = {
  $$: $$,
  $$$: $$$,
  num: num,
  clampInt: clampInt
};
