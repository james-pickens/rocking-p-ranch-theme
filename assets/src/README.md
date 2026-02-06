# GWIN Calculator - Modular Architecture v2.0

## Overview

The GWIN HVAC Calculator has been refactored from a monolithic 1400+ line file into organized, maintainable modules.

## Directory Structure

```
src/
├── core/
│   ├── helpers.js        # Utility functions ($$ $$$ num clampInt)
│   ├── config.js         # HVAC config loading, BTU lookups
│   └── api.js            # Product API, cart operations
│
├── components/
│   ├── room-card.js      # Room input UI and data sync
│   ├── product-card.js   # Product display from Shopify
│   ├── order-summary.js  # Order totals, Add to Cart
│   ├── results.js        # Results display
│   └── calculator.js     # Main orchestrator
│
├── line-sets/
│   └── line-sets.js      # Line set pricing (NEEDS FIXING)
│
├── index.js              # Entry point, initialization
└── build.ps1             # Build script
```

## Modules

### Core

| Module | Purpose | Global |
|--------|---------|--------|
| `helpers.js` | DOM utilities, number parsing | `GwinHelpers` |
| `config.js` | HVAC config, BTU calculations | `GwinConfig` |
| `api.js` | Shopify API, cart operations | `GwinAPI` |

### Components

| Module | Purpose | Global |
|--------|---------|--------|
| `room-card.js` | Room input UI | `GwinRoomCard` |
| `product-card.js` | Product display | `GwinProductCard` |
| `order-summary.js` | Order totals, cart | `GwinOrderSummary` |
| `results.js` | Results rendering | `GwinResults` |
| `calculator.js` | Main orchestrator | `GwinCalculator` |

### Line Sets

| Module | Purpose | Global |
|--------|---------|--------|
| `line-sets.js` | Line set pricing | `GwinLineSets` |

## Building

### Development Build (unobfuscated)

```powershell
.\build.ps1
```

Creates: `assets/gwin-calculator-dev.js`

### Production Build (obfuscated)

```powershell
.\build.ps1 -Production
```

Creates: `assets/air-calculator.js`

### Watch Mode (auto-rebuild on changes)

```powershell
.\build.ps1 -Watch
```

## Setup in Your Theme

1. Copy the `src/` folder to your theme's `assets/src/` directory
2. Copy `build.ps1` to your theme root
3. Run `.\build.ps1` to generate the combined file
4. Push to Shopify

## Known Issues / TODO

### Line Set Pricing (HIGH PRIORITY)

The current line set logic assumes "15ft free" which was based on **incorrect requirements**. This only applies to BUNDLED systems, not individual units.

**Fix needed:**
- Single Zone: Show FULL prices for all line sets
- Multi Zone: Show FULL prices per line set
- Bundles (future): 15ft included, others are upgrades

Location: `src/line-sets/line-sets.js`

## Adding New Features

### Example: Adding Accessories

1. Create `src/accessories/accessories.js`
2. Add to module list in `build.ps1`
3. Import/call from `calculator.js` or `results.js`

```javascript
// src/accessories/accessories.js
var GwinAccessories = (function() {
  
  function getAvailableAccessories(systemType) {
    // Fetch from API or config
  }
  
  function buildAccessorySelector() {
    // Build UI
  }
  
  return {
    getAvailable: getAvailableAccessories,
    buildSelector: buildAccessorySelector
  };
  
})();

window.GwinAccessories = GwinAccessories;
```

## Testing

For quick testing without obfuscation:

```powershell
Copy-Item assets/gwin-calculator-dev.js assets/air-calculator.js -Force
shopify theme push --store=your-store.myshopify.com
```

Or use `shopify theme dev` for local preview.
