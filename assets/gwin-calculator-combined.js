/**
 * GWIN HVAC Calculator
 * Built: 2026-02-06 06:03:56
 * Modules: 10
 */

// ========== core/helpers.js ==========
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

// ========== core/config.js ==========
/**
 * GWIN Calculator - Configuration System
 * Loads and manages HVAC product configuration
 */

var GwinConfig = (function() {
  
  var hvacConfig = null;
  var configReady = false;
  
  /**
   * Load HVAC configuration from JSON file
   */
  function loadHvacConfig(callback) {
    if (configReady) {
      if (callback) callback();
      return;
    }
    
    var configUrl = window.HVAC_CONFIG_URL || '/assets/hvac-calculator-config.json';
    
    fetch(configUrl)
      .then(function(response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function(configData) {
        hvacConfig = configData;
        configReady = true;
        console.log('HVAC config loaded successfully');
        if (callback) callback();
      })
      .catch(function(error) {
        console.error('Failed to load HVAC config:', error);
        alert('Calculator configuration failed to load. Please refresh the page.');
        configReady = true;
        if (callback) callback();
      });
  }
  
  /**
   * Get the loaded config object
   */
  function getConfig() {
    return hvacConfig;
  }
  
  /**
   * Check if config is ready
   */
  function isReady() {
    return configReady;
  }
  
  /**
   * Find single zone air handler by BTU and SEER
   */
  function getSingleZoneModel(btu, seer) {
    if (!hvacConfig || !hvacConfig.productCatalog || !hvacConfig.productCatalog.singleZone) {
      return "N/A";
    }
    
    var handlers = hvacConfig.productCatalog.singleZone.airHandlers || [];
    var match = null;
    
    for (var i = 0; i < handlers.length; i++) {
      if (handlers[i].btu === btu && handlers[i].seer === seer) {
        match = handlers[i];
        break;
      }
    }
    
    if (match) {
      return match.sku || match.name || "N/A";
    }
    
    return "N/A";
  }
  
  /**
   * Get single zone outdoor unit (condenser) by BTU and SEER
   */
  function getSingleZoneOutdoorUnit(btu, seer) {
    if (!hvacConfig || !hvacConfig.productCatalog || !hvacConfig.productCatalog.singleZone) {
      return null;
    }
    
    var outdoorUnits = hvacConfig.productCatalog.singleZone.outdoorUnits || [];
    
    for (var i = 0; i < outdoorUnits.length; i++) {
      if (outdoorUnits[i].btu === btu && outdoorUnits[i].seer === seer) {
        return outdoorUnits[i];
      }
    }
    
    return null;
  }
  
  /**
   * Find closest BTU size from available options
   */
  function getClosestBTU(value, mode) {
    var options = [];
    
    if (hvacConfig && hvacConfig.productCatalog) {
      if (mode === 'Single' && hvacConfig.productCatalog.singleZone && hvacConfig.productCatalog.singleZone.airHandlers) {
        options = hvacConfig.productCatalog.singleZone.airHandlers.map(function(h) { return h.btu; });
      } else if (hvacConfig.productCatalog.multiZone && hvacConfig.productCatalog.multiZone.indoorUnits) {
        options = Object.keys(hvacConfig.productCatalog.multiZone.indoorUnits).map(Number);
      }
    }
    
    // Fallback if no config data
    if (options.length === 0) {
      options = [7000, 9000, 12000, 18000, 24000, 36000];
    }
    
    return options.reduce(function (prev, curr) {
      return Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev;
    });
  }
  
  /**
   * Get multi-zone indoor unit by BTU and type
   */
  function getMultiZoneIndoorUnit(btu, unitType) {
    if (!hvacConfig || !hvacConfig.productCatalog || !hvacConfig.productCatalog.multiZone) {
      return null;
    }
    
    var indoorUnits = hvacConfig.productCatalog.multiZone.indoorUnits;
    var unitsForBTU = indoorUnits[String(btu)];
    
    if (unitsForBTU) {
      for (var i = 0; i < unitsForBTU.length; i++) {
        if (unitsForBTU[i].type === unitType) {
          return unitsForBTU[i];
        }
      }
    }
    
    return null;
  }
  
  /**
   * Get valid outdoor unit options for multi-zone system
   */
  function getAllValidOutdoorOptions(zone, totalBTU, roomCount) {
    // EXPLICIT OUTDOOR UNIT RULES
    // Each indoor unit requires 1 port
    // BTU Rule: Each outdoor unit supports capacity + 6,000 BTU max
    
    var outdoorUnits = [
      { sku: "GASUM18HPMULO", capacity: 18000, maxBTU: 24000, ports: 2 },
      { sku: "GASUM24HPMULO", capacity: 24000, maxBTU: 30000, ports: 3 },
      { sku: "GASUM36HPMULO", capacity: 36000, maxBTU: 42000, ports: 4 },
      { sku: "GASUM42HPMULO", capacity: 42000, maxBTU: 48000, ports: 5 }
    ];
    
    // Find the FIRST (smallest) outdoor unit that satisfies BOTH rules
    var selectedUnit = null;
    
    for (var i = 0; i < outdoorUnits.length; i++) {
      var unit = outdoorUnits[i];
      var btuOK = totalBTU <= unit.maxBTU;
      var portsOK = roomCount <= unit.ports;
      
      if (btuOK && portsOK) {
        selectedUnit = unit;
        break;
      }
    }
    
    if (!selectedUnit) {
      return [];
    }
    
    // Calculate load percentage for display
    var loadPercent = totalBTU / selectedUnit.capacity;
    var color = "green";
    if (loadPercent > 1.0 && loadPercent <= 1.1) color = "yellow";
    else if (loadPercent > 1.1) color = "orange";
    
    return [{
      sku: selectedUnit.sku,
      capacity: selectedUnit.capacity,
      ports: selectedUnit.ports,
      loadPercent: loadPercent,
      color: color
    }];
  }
  
  // Public API
  return {
    load: loadHvacConfig,
    getConfig: getConfig,
    isReady: isReady,
    getSingleZoneModel: getSingleZoneModel,
    getSingleZoneOutdoorUnit: getSingleZoneOutdoorUnit,
    getClosestBTU: getClosestBTU,
    getMultiZoneIndoorUnit: getMultiZoneIndoorUnit,
    getAllValidOutdoorOptions: getAllValidOutdoorOptions
  };
  
})();

// Export for global access
window.GwinConfig = GwinConfig;
// ========== core/api.js ==========
/**
 * GWIN Calculator - API Module
 * Handles product fetching and cart operations
 */

var GwinAPI = (function() {
  
  // API URLs - can be overridden via window globals
  var PRODUCT_API_URL = 'https://gwin-product-api-liart.vercel.app/api/product-lookup';
  var LINE_SET_API_URL = 'https://gwin-product-api-liart.vercel.app/api/line-set-pricing';
  
  /**
   * Fetch product details by SKU
   */
  async function fetchProductBySKU(sku) {
    try {
      var url = (window.PRODUCT_API_URL || PRODUCT_API_URL) + '?sku=' + encodeURIComponent(sku);
      var response = await fetch(url);
      
      if (!response.ok) {
        console.error('Product API error:', response.status);
        return null;
      }
      
      var data = await response.json();
      
      if (data.success && data.product) {
        return data.product;
      } else {
        console.warn('Product not found:', sku);
        return null;
      }
      
    } catch (error) {
      console.error('Error fetching product:', error);
      return null;
    }
  }
  
  /**
   * Add single item to Shopify cart
   */
  async function addToCart(variantId, quantity) {
    quantity = quantity || 1;
    
    try {
      // Extract numeric ID from Shopify GID if needed
      var numericId = variantId.toString().split('/').pop();
      
      var response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ id: parseInt(numericId), quantity: quantity }]
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to add to cart');
      }
      
      var data = await response.json();
      return { success: true, data: data };
      
    } catch (error) {
      console.error('Error adding to cart:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Add multiple items to cart
   */
  async function addMultipleToCart(variantIds) {
    var results = [];
    
    for (var i = 0; i < variantIds.length; i++) {
      var numericId = variantIds[i].toString().split('/').pop();
      
      try {
        await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: [{ id: parseInt(numericId), quantity: 1 }] })
        });
        results.push({ variantId: variantIds[i], success: true });
      } catch (error) {
        results.push({ variantId: variantIds[i], success: false, error: error.message });
      }
    }
    
    return results;
  }
  
  /**
   * Show toast notification
   */
  function showToast(message, type) {
    type = type || 'success';
    
    var existing = document.querySelector('.cart-success-toast');
    if (existing) existing.remove();
    
    var toast = document.createElement('div');
    toast.className = 'cart-success-toast' + (type === 'error' ? ' toast-error' : '');
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(function() { toast.classList.add('show'); }, 100);
    setTimeout(function() {
      toast.classList.remove('show');
      setTimeout(function() { toast.remove(); }, 300);
    }, 3000);
  }
  
  /**
   * Open cart drawer or redirect to cart
   */
  function openCart() {
    if (window.Shopify && window.Shopify.theme && window.Shopify.theme.cartDrawer) {
      window.Shopify.theme.cartDrawer.open();
    } else if (window.theme && window.theme.cart && typeof window.theme.cart.open === 'function') {
      window.theme.cart.open();
    } else {
      // Fallback: reload page
      setTimeout(function() {
        window.location.reload();
      }, 500);
    }
  }
  
  // Public API
  return {
    fetchProductBySKU: fetchProductBySKU,
    addToCart: addToCart,
    addMultipleToCart: addMultipleToCart,
    showToast: showToast,
    openCart: openCart
  };
  
})();

// Export for global access
window.GwinAPI = GwinAPI;
// ========== line-sets/line-sets.js ==========
/**
 * GWIN Calculator - Line Sets Module
 * 
 * GWIN-001: Line Set Pricing Fix - Revised Approach
 * 
 * Uses universal product lookup API to fetch line sets by Product ID
 * instead of hardcoded data or fragile collection-based queries.
 * 
 * Line Set Products (no SKUs, lookup by Product ID):
 * - 7947392450622: 1/4 x 3/8 diameter (7k-12k BTU)
 * - 7947415322686: 1/4 x 1/2 diameter (18k BTU)
 * - 7947425284158: 1/4 x 5/8 diameter (24k-36k BTU)
 */

var GwinLineSets = (function() {
  
  // Line set product IDs
  const LINE_SET_PRODUCT_IDS = {
    'SMALL': '7947392450622',   // 1/4 x 3/8 - for 7k, 9k, 12k BTU
    'MEDIUM': '7947415322686',  // 1/4 x 1/2 - for 18k BTU
    'LARGE': '7947425284158'    // 1/4 x 5/8 - for 24k, 36k BTU
  };
  
  // Single Zone Line Sets - populated from SMALL product (7k-12k range)
  var SINGLE_ZONE_LINE_SETS = {
    "15": { length: 15, display: "15 ft", price: 0 },
    "25": { length: 25, display: "25 ft", price: 0 },
    "35": { length: 35, display: "35 ft", price: 0 },
    "50": { length: 50, display: "50 ft", price: 0 },
    "65": { length: 65, display: "65 ft", price: 0 },
    "75": { length: 75, display: "75 ft", price: 0 },
    "85": { length: 85, display: "85 ft", price: 0 },
    "100": { length: 100, display: "100 ft", price: 0 }
  };
  
  // Multi Zone Line Sets (same structure for dropdown display)
  var MULTI_ZONE_LINE_SETS = {
    "15": { length: 15, display: "15 ft", price: 0 },
    "25": { length: 25, display: "25 ft", price: 0 },
    "35": { length: 35, display: "35 ft", price: 0 },
    "50": { length: 50, display: "50 ft", price: 0 },
    "65": { length: 65, display: "65 ft", price: 0 },
    "75": { length: 75, display: "75 ft", price: 0 },
    "85": { length: 85, display: "85 ft", price: 0 },
    "100": { length: 100, display: "100 ft", price: 0 }
  };
  
  // Multi-zone products indexed by BTU range
  var MULTI_ZONE_PRODUCTS = null;
  
  var pricesLoaded = false;
  
  /**
   * Load line set prices using batch product lookup API
   * 
   * GWIN-001: Uses product-lookup-batch API to fetch all 3 line set products
   * in a single request by Product ID
   */
  function loadPrices(callback) {
    if (pricesLoaded) {
      if (callback) callback();
      return;
    }
    
    // Use batch lookup to get all 3 products at once
    var productIds = Object.values(LINE_SET_PRODUCT_IDS).join(',');
    var apiUrl = window.PRODUCT_API_URL || 'https://gwin-product-api-liart.vercel.app';
    var endpoint = `${apiUrl}/api/product-lookup-batch?productIds=${productIds}`;
    
    fetch(endpoint)
      .then(function(response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function(data) {
        
        if (!data.success || !data.products) {
          throw new Error('Invalid API response');
        }
        
        // Map products by their requested ID for easy lookup
        var productMap = {};
        data.products.forEach(function(product) {
          productMap[product.requestedId] = product;
        });
        
        // ---- Populate Single-Zone from SMALL product (7k-12k) ----
        var smallProduct = productMap[LINE_SET_PRODUCT_IDS.SMALL];
        
        if (smallProduct && smallProduct.variants) {
          smallProduct.variants.forEach(function(variant) {
            if (variant.lengthFeet && SINGLE_ZONE_LINE_SETS[variant.lengthFeet]) {
              var key = variant.lengthFeet.toString();
              SINGLE_ZONE_LINE_SETS[key].display = variant.displayText;
              SINGLE_ZONE_LINE_SETS[key].price = variant.price;
              SINGLE_ZONE_LINE_SETS[key].variantId = variant.variantId;
            }
          });
          console.log('Ã¢Å“â€œ GWIN-001: Single-zone line sets loaded from product ' + LINE_SET_PRODUCT_IDS.SMALL);
        } else {
          console.warn('Ã¢Å¡Â  GWIN-001: Could not load small line set product');
        }
        
        // ---- Populate Multi-Zone products by BTU range ----
        MULTI_ZONE_PRODUCTS = {
          '7k-12k': createLineSetData(smallProduct, 7000, 12000),
          '18k': createLineSetData(productMap[LINE_SET_PRODUCT_IDS.MEDIUM], 13000, 18000),
          '24k-36k': createLineSetData(productMap[LINE_SET_PRODUCT_IDS.LARGE], 19000, 36000)
        };
        
        // Also populate generic MULTI_ZONE_LINE_SETS from SMALL product
        if (smallProduct && smallProduct.variants) {
          smallProduct.variants.forEach(function(variant) {
            if (variant.lengthFeet && MULTI_ZONE_LINE_SETS[variant.lengthFeet]) {
              var key = variant.lengthFeet.toString();
              MULTI_ZONE_LINE_SETS[key].display = variant.displayText;
              MULTI_ZONE_LINE_SETS[key].price = variant.price;
              MULTI_ZONE_LINE_SETS[key].variantId = variant.variantId;
            }
          });
        }
        
        console.log('Ã¢Å“â€œ Multi-zone line sets loaded:', Object.keys(MULTI_ZONE_PRODUCTS));
        
        pricesLoaded = true;
        console.log('Ã¢Å“â€œ Line set prices loaded successfully');
        if (callback) callback();
      })
      .catch(function(error) {
        console.error('Ã¢Å“â€” Failed to load line set prices:', error);
        console.warn('Ã¢Å¡Â  Using fallback prices (all $0.00)');
        pricesLoaded = true;
        if (callback) callback();
      });
  }
  
  /**
   * Create line set data structure from product API response
   */
  function createLineSetData(product, btuMin, btuMax) {
    if (!product || !product.variants) {
      return {
        productId: null,
        productTitle: '',
        diameter: '',
        btuMin: btuMin,
        btuMax: btuMax,
        variants: {}
      };
    }
    
    var variants = {};
    product.variants.forEach(function(variant) {
      if (variant.lengthFeet) {
        var key = variant.lengthFeet.toString();
        variants[key] = {
          variantId: variant.variantId,
          displayText: variant.displayText,
          price: variant.price
        };
      }
    });
    
    // Extract diameter from title (e.g., "1/4 x 3/8 GWIN Line Set...")
    var diameterMatch = product.title.match(/(\d+\/\d+\s*x\s*\d+\/\d+)/);
    var diameter = diameterMatch ? diameterMatch[1] : '';
    
    return {
      productId: product.productId,
      productTitle: product.title,
      diameter: diameter,
      btuMin: btuMin,
      btuMax: btuMax,
      variants: variants
    };
  }
  
  /**
   * Get line set data for a mode
   */
  function getData(mode) {
    return mode === 'Single' ? SINGLE_ZONE_LINE_SETS : MULTI_ZONE_LINE_SETS;
  }
  
  /**
   * Get price for a specific line set
   */
  function getPrice(mode, length) {
    var lineSets = getData(mode);
    var lineSet = lineSets[length];
    return lineSet ? lineSet.price : 0;
  }
  
  /**
   * Populate line set dropdown selects
   */
  function populateDropdowns(mode, roomsHost) {
    var $$$ = window.GwinHelpers ? window.GwinHelpers.$$$ : function(r, s) { 
      return Array.prototype.slice.call(r.querySelectorAll(s)); 
    };
    
    var selects = $$$(roomsHost, '[data-input="lineSet"]');
    
    selects.forEach(function(select) {
      var currentValue = select.value;
      select.innerHTML = '';
      
      var lineSets = getData(mode);
      
      Object.keys(lineSets).forEach(function(key) {
        var lineSet = lineSets[key];
        var opt = document.createElement('option');
        opt.value = key;
        opt.textContent = lineSet.display;
        select.appendChild(opt);
      });
      
      // Restore previous selection or default to 15ft
      if (currentValue && lineSets[currentValue]) {
        select.value = currentValue;
      } else {
        select.value = '15';
      }
    });
  }
  
  /**
   * Get line set info for a room result
   */
  function getLineSetInfo(mode, lineSetKey) {
    var lineSets = getData(mode);
    var lineSetData = lineSets[lineSetKey] || {};
    
    return {
      length: lineSetKey,
      display: lineSetData.display || (lineSetKey + ' ft'),
      price: lineSetData.price || 0,
      variantId: lineSetData.variantId || null
    };
  }
  
  /**
   * Get multi-zone products by BTU range
   */
  function getMultiZoneProducts() {
    return MULTI_ZONE_PRODUCTS;
  }
  
  /**
   * Get the appropriate line set product for a given BTU
   */
  function getLineSetForBTU(btu) {
    if (!MULTI_ZONE_PRODUCTS) return null;
    
    if (btu <= 12000) return MULTI_ZONE_PRODUCTS['7k-12k'];
    if (btu <= 18000) return MULTI_ZONE_PRODUCTS['18k'];
    return MULTI_ZONE_PRODUCTS['24k-36k'];
  }
  
  // Public API
  return {
    loadPrices: loadPrices,
    getData: getData,
    getPrice: getPrice,
    populateDropdowns: populateDropdowns,
    getLineSetInfo: getLineSetInfo,
    getMultiZoneProducts: getMultiZoneProducts,
    getLineSetForBTU: getLineSetForBTU
  };
  
})();

// Export for global access
window.GwinLineSets = GwinLineSets;
// ========== components/room-card.js ==========
/**
 * GWIN Calculator - Room Card Component
 * Handles room input UI and data management
 */

var GwinRoomCard = (function() {
  
  // Room name autocomplete options
  var ROOM_NAMES = [
    'Living Room', 'Bedroom', 'Dining Room', 'Kitchen',
    'Bathroom', 'Office', 'Garage', 'Basement',
    'Master Bedroom', 'Family Room', 'Den', 'Sunroom'
  ];
  
  /**
   * Create empty room data object
   * All numeric fields initialize to empty string (will show placeholder)
   */
  function createEmptyRoom() {
    return {
      roomName: '',
      area: '',
      ceilingHeight: '',
      windows: '',
      doors: '',
      insulation: 'Good',
      unitType: 'High Wall',
      lineSet: '15'
    };
  }
  
  /**
   * Build room card HTML template
   */
  function buildTemplate(index, mode) {
    var showUnit = (mode === 'Multi');
    
    return [
      '<div class="room-card" data-room-index="' + index + '">',
        // Delete button for multi-zone
        (showUnit ? 
          '<button type="button" class="room-delete-btn" data-action="delete-room" data-room-index="' + index + '" title="Delete Room">&times;</button>'
        : ''),
        
        '<div class="ahc-row compact">',
          // Room Name
          '<div>',
            '<label class="ahc-mini-label">Room</label>',
            '<input class="ahc-mini-inp" list="ahc-roomnames" data-input="roomName" placeholder="Living Room" maxlength="40" />',
          '</div>',
          
          // Area
          '<div>',
            '<label class="ahc-mini-label">Area (ft&sup2;)</label>',
            '<input class="ahc-mini-inp" data-input="area" type="number" inputmode="numeric" min="0" max="100000" step="1" placeholder="0" />',
          '</div>',
          
          // Ceiling Height
          '<div>',
            '<label class="ahc-mini-label">H (ft)</label>',
            '<input class="ahc-mini-inp" data-input="ceilingHeight" type="text" inputmode="numeric" maxlength="2" placeholder="0" />',
          '</div>',
          
          // Windows
          '<div>',
            '<label class="ahc-mini-label">Win</label>',
            '<input class="ahc-mini-inp" data-input="windows" type="text" inputmode="numeric" maxlength="2" placeholder="0" />',
          '</div>',
          
          // Doors
          '<div>',
            '<label class="ahc-mini-label">Door</label>',
            '<input class="ahc-mini-inp" data-input="doors" type="text" inputmode="numeric" maxlength="2" placeholder="0" />',
          '</div>',
          
          // Insulation
          '<div>',
            '<label class="ahc-mini-label">Insul</label>',
            '<select class="ahc-mini-sel" data-input="insulation">',
              '<option value="Good">Good</option>',
              '<option value="Fair">Fair</option>',
              '<option value="Poor">Poor</option>',
            '</select>',
          '</div>',
        '</div>',
        
        // Line Set Dropdown
        '<div class="form-group" style="margin-top:8px;">',
          '<label class="ahc-mini-label">Line Set Length</label>',
          '<select class="ahc-mini-sel" data-input="lineSet">',
          '</select>',
        '</div>',
        
        // Unit Type (multi-zone only)
        (showUnit ? (
          '<div style="margin-top:6px;">' +
            '<span class="ahc-mini-label">Unit Type</span>' +
            '<select class="ahc-mini-sel" data-input="unitType">' +
              '<option>High Wall</option>' +
              '<option>Slim Duct</option>' +
              '<option>Floor/Ceiling</option>' +
              '<option>4-Way Ceiling Cassette</option>' +
            '</select>' +
          '</div>'
        ) : ''),
        
      '</div>'
    ].join('');
  }
  
  /**
   * Build datalist HTML for room name autocomplete
   */
  function buildDatalist() {
    var options = ROOM_NAMES.map(function(name) {
      return '<option>' + name + '</option>';
    }).join('');
    
    return '<datalist id="ahc-roomnames">' + options + '</datalist>';
  }
  
  /**
   * Ensure datalist exists in document
   */
  function ensureDatalist() {
    if (!document.getElementById('ahc-roomnames')) {
      document.body.insertAdjacentHTML('beforeend', buildDatalist());
    }
  }
  
  /**
   * Sync form data from state to DOM
   */
  function syncToDOM(roomsBox, rooms) {
    rooms.forEach(function(form, i) {
      var card = roomsBox.querySelector('[data-room-index="' + i + '"]');
      if (!card) return;
      
      var setValue = function(selector, value) {
        var el = card.querySelector(selector);
        if (el) el.value = value;
      };
      
      setValue('[data-input="roomName"]', form.roomName || '');
      setValue('[data-input="area"]', form.area || '');
      setValue('[data-input="ceilingHeight"]', form.ceilingHeight || '');
      setValue('[data-input="windows"]', form.windows || '');
      setValue('[data-input="doors"]', form.doors || '');
      setValue('[data-input="insulation"]', form.insulation || 'Good');
      setValue('[data-input="unitType"]', form.unitType || 'High Wall');
      setValue('[data-input="lineSet"]', form.lineSet || '15');
    });
  }
  
  /**
   * Sync form data from DOM to state
   */
  function syncFromDOM(roomsBox, rooms) {
    rooms.forEach(function(form, i) {
      var card = roomsBox.querySelector('[data-room-index="' + i + '"]');
      if (!card) return;
      
      var getValue = function(selector, defaultVal) {
        var el = card.querySelector(selector);
        return el ? el.value : (defaultVal || '');
      };
      
      form.roomName = getValue('[data-input="roomName"]');
      form.area = getValue('[data-input="area"]');
      form.ceilingHeight = getValue('[data-input="ceilingHeight"]', '');
      form.windows = getValue('[data-input="windows"]', '');
      form.doors = getValue('[data-input="doors"]', '');
      form.insulation = getValue('[data-input="insulation"]', 'Good');
      form.unitType = getValue('[data-input="unitType"]', 'High Wall');
      form.lineSet = getValue('[data-input="lineSet"]', '15');
    });
  }
  
  // Public API
  return {
    createEmptyRoom: createEmptyRoom,
    buildTemplate: buildTemplate,
    buildDatalist: buildDatalist,
    ensureDatalist: ensureDatalist,
    syncToDOM: syncToDOM,
    syncFromDOM: syncFromDOM
  };
  
})();

// Export for global access
window.GwinRoomCard = GwinRoomCard;

// ========== components/product-card.js ==========
/**
 * GWIN Calculator - Product Card Component
 * Displays product information fetched from Shopify
 */

var GwinProductCard = (function() {
  
  /**
   * Display a product card in a container
   */
  async function display(sku, containerId) {
    var container = document.getElementById(containerId);
    if (!container) return;
    
    // Show loading state
    container.innerHTML = '<div class="product-loading">Loading product details...</div>';
    
    // Fetch product data
    var product = await GwinAPI.fetchProductBySKU(sku);
    
    if (!product) {
      container.innerHTML = '<div class="product-error">Product details unavailable</div>';
      return;
    }
    
    // Store product data on container for order summary
    container.dataset.productPrice = product.price;
    container.dataset.variantId = product.variantId;
    container.dataset.productTitle = product.title;
    container.dataset.available = (product.availableForSale && product.inStock) ? 'true' : 'false';
    
    // Build HTML
    var html = [];
    
    html.push('<div class="product-card">');
    
    // Top row: Image + View link (left) | Price (right)
    html.push('<div class="product-top-row">');
    
    // Left section: Image and View link
    html.push('<div class="product-left-section">');
    
    // Product image
    if (product.image && product.image.url) {
      html.push(
        '<div class="product-image-container">',
          '<img src="' + product.image.url + '" ',
               'alt="' + (product.image.alt || product.title) + '" ',
               'class="product-image" />',
        '</div>'
      );
    }
    
    // View details link with variant ID
    if (product.productUrl) {
      var numericVariantId = product.variantId.split('/').pop();
      var variantUrl = product.productUrl + '?variant=' + numericVariantId;
      
      html.push(
        '<a href="' + variantUrl + '" ',
           'target="_blank" ',
           'class="view-product-link">',
          'View Full Details â†’',
        '</a>'
      );
    }
    
    html.push('</div>'); // Close product-left-section
    
    // Right section: Price
    html.push('<div class="product-price-section">');
    html.push('<p class="product-price">$' + product.price + '</p>');
    
    // Stock status
    if (!product.availableForSale || !product.inStock) {
      if (product.availableForSale && !product.inStock) {
        html.push('<p class="low-stock">Low Stock - Contact Us</p>');
      } else {
        html.push('<p class="out-of-stock">Currently Unavailable</p>');
      }
    }
    html.push('</div>'); // Close product-price-section
    
    html.push('</div>'); // Close product-top-row
    
    // Bottom row: Title
    html.push('<div class="product-bottom-row">');
    html.push('<h4 class="product-title">' + product.title + '</h4>');
    html.push('</div>');
    
    html.push('</div>'); // Close product-card
    
    container.innerHTML = html.join('');
    
    // Trigger order summary update
    if (window.GwinOrderSummary) {
      GwinOrderSummary.update();
    }
  }
  
  /**
   * Build line set display HTML (no API fetch needed)
   */
  function buildLineSetCard(lineSetInfo) {
    var desc = lineSetInfo.display.split(' - $')[0] || lineSetInfo.display;
    var price = lineSetInfo.price || 0;
    
    return [
      '<div class="line-set-box">',
        '<span class="line-set-label"><strong>Line Set:</strong></span>',
        '<div class="product-card line-set-product-card">',
          '<div class="product-top-row">',
            '<div class="product-left-section">',
              '<span class="line-set-value">' + desc + '</span>',
            '</div>',
            '<div class="product-price-section">',
              '<p class="product-price">$' + price.toFixed(2) + '</p>',
            '</div>',
          '</div>',
        '</div>',
      '</div>'
    ].join('');
  }
  
  // Public API
  return {
    display: display,
    buildLineSetCard: buildLineSetCard
  };
  
})();

// Export for global access
window.GwinProductCard = GwinProductCard;

// ========== components/order-summary.js ==========
/**
 * GWIN Calculator - Order Summary Component
 * Manages order total display and Add to Cart functionality
 */

var GwinOrderSummary = (function() {
  
  /**
   * Update order summary with current product prices
   */
  function update() {
    var summaryBox = document.getElementById('order-summary-box');
    var indoorPriceEl = document.getElementById('summary-indoor-price');
    var outdoorPriceEl = document.getElementById('summary-outdoor-price');
    var totalPriceEl = document.getElementById('summary-total-price');
    var addAllBtn = document.getElementById('add-all-to-cart-btn');
    
    if (!summaryBox) return;
    
    // Get indoor unit containers
    var indoorContainers = document.querySelectorAll('[id^="product-details-"][data-product-price]');
    var indoorTotal = 0;
    var allVariantIds = [];
    var allAvailable = true;
    
    indoorContainers.forEach(function(container) {
      var price = parseFloat(container.dataset.productPrice) || 0;
      indoorTotal += price;
      
      if (container.dataset.variantId) {
        allVariantIds.push(container.dataset.variantId);
      }
      
      if (container.dataset.available !== 'true') {
        allAvailable = false;
      }
    });
    
    // Get outdoor unit containers (single-zone condensers + multi-zone outdoor)
    var outdoorContainers = document.querySelectorAll('[id^="condenser-details-"][data-product-price], [id^="outdoor-product-details-"][data-product-price]');
    var outdoorTotal = 0;
    
    outdoorContainers.forEach(function(container) {
      var price = parseFloat(container.dataset.productPrice) || 0;
      outdoorTotal += price;
      
      if (container.dataset.variantId) {
        allVariantIds.push(container.dataset.variantId);
      }
      
      if (container.dataset.available !== 'true') {
        allAvailable = false;
      }
    });
    
    // Get line set total from data attribute
    var lineSetTotal = parseFloat(summaryBox.dataset.linesetTotal) || 0;
    var grandTotal = indoorTotal + outdoorTotal + lineSetTotal;
    
    // Update display
    if (indoorPriceEl) {
      indoorPriceEl.textContent = '$' + indoorTotal.toFixed(2);
    }
    if (outdoorPriceEl) {
      outdoorPriceEl.textContent = '$' + outdoorTotal.toFixed(2);
    }
    if (totalPriceEl) {
      totalPriceEl.textContent = '$' + grandTotal.toFixed(2);
    }
    
    // Update Add to Cart button
    if (addAllBtn) {
      if (allAvailable && allVariantIds.length > 0) {
        addAllBtn.disabled = false;
        addAllBtn.textContent = 'Add to Cart - $' + grandTotal.toFixed(2);
        addAllBtn.onclick = function() {
          addAllToCart(allVariantIds, grandTotal);
        };
      } else if (!allAvailable) {
        addAllBtn.disabled = true;
        addAllBtn.textContent = 'Some Items Unavailable';
      } else {
        addAllBtn.disabled = true;
        addAllBtn.textContent = 'Add to Cart';
      }
    }
  }
  
  /**
   * Add all items to cart
   */
  async function addAllToCart(variantIds, total) {
    var btn = document.getElementById('add-all-to-cart-btn');
    
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Adding to Cart...';
    }
    
    try {
      // Add each variant to cart
      var results = await GwinAPI.addMultipleToCart(variantIds);
      
      // Check for failures
      var failures = results.filter(function(r) { return !r.success; });
      
      if (failures.length === 0) {
        // Success
        if (btn) {
          btn.textContent = '&#10004; Added to Cart!';
          btn.style.background = '#10b981';
        }
        
        GwinAPI.showToast('Items added to cart!');
        
        // Reset button after delay
        setTimeout(function() {
          update();
        }, 2000);
      } else {
        throw new Error(failures.length + ' items failed to add');
      }
      
    } catch (error) {
      console.error('Add to cart failed:', error);
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Error - Try Again';
        btn.style.background = '#dc2626';
      }
      GwinAPI.showToast('Failed to add items to cart', 'error');
    }
  }
  
  /**
   * Build order summary HTML
   */
  function buildHTML(mode, results, totalLineSetPrice) {
    var indoorSkuDisplay = '';
    var outdoorSkuDisplay = '';
    var lineSetDescription = '';
    
    if (mode === 'Single' && results.length > 0) {
      if (results[0].sku) {
        indoorSkuDisplay = ' (' + results[0].sku + ')';
      }
      if (results[0].outdoorSku) {
        outdoorSkuDisplay = ' (' + results[0].outdoorSku + ')';
      }
      if (results[0].lineSetDisplay) {
        var lineSetName = results[0].lineSetDisplay.split(' - $')[0] || results[0].lineSetDisplay;
        lineSetDescription = ' (' + lineSetName + ')';
      }
    } else if (mode === 'Multi' && results.length > 0) {
      var validSkus = results.filter(function(r) { 
        return r.sku && r.sku !== 'N/A' && !r.sku.includes('&#9888;'); 
      });
      if (validSkus.length > 0) {
        indoorSkuDisplay = ' (' + validSkus.length + ' indoor unit' + (validSkus.length > 1 ? 's' : '') + ')';
      }
      outdoorSkuDisplay = ' (see above)';
      
      var lineSetDescriptions = results.map(function(r) { 
        var display = r.lineSetDisplay || '15 ft';
        return display.split(' - $')[0] || display;
      });
      var allSame = lineSetDescriptions.every(function(d) { return d === lineSetDescriptions[0]; });
      if (allSame) {
        lineSetDescription = ' (' + results.length + ' &times; ' + lineSetDescriptions[0] + ')';
      } else {
        lineSetDescription = ' (' + results.length + ' line sets)';
      }
    }
    
    return [
      '<div id="order-summary-box" class="total-load-box order-summary" data-lineset-total="' + totalLineSetPrice + '">',
        '<div class="summary-title">Order Summary</div>',
        '<div class="summary-row"><span>Indoor Unit' + indoorSkuDisplay + ':</span> <span id="summary-indoor-price">Loading...</span></div>',
        '<div class="summary-row"><span>Outdoor Unit' + outdoorSkuDisplay + ':</span> <span id="summary-outdoor-price">Loading...</span></div>',
        '<div class="summary-row"><span>Line Set' + lineSetDescription + ':</span> <span>$' + totalLineSetPrice.toFixed(2) + '</span></div>',
        '<div class="summary-row summary-total"><span>Total:</span> <span id="summary-total-price">Loading...</span></div>',
      '</div>',
      '<button id="add-all-to-cart-btn" class="add-to-cart-btn calculate-button" style="margin-top:15px;" disabled>',
        'Loading...',
      '</button>'
    ].join('');
  }
  
  // Public API
  return {
    update: update,
    addAllToCart: addAllToCart,
    buildHTML: buildHTML
  };
  
})();

// Export for global access
window.GwinOrderSummary = GwinOrderSummary;

// ========== components/results.js ==========
/**
 * GWIN Calculator - Results Component
 * Handles calculation results display
 */

var GwinResults = (function() {
  
  /**
   * Build results HTML for single-zone mode
   */
  function buildSingleZoneHTML(result, index) {
    var html = [];
    
    html.push(
      '<div class="result-item">',
        '<span class="result-name">' + (result.roomName || 'Room 1') + ':</span> ',
        '<span class="result-btu">' + result.btu + ' BTU</span>',
        
        // Indoor unit
        '<div class="indoor-box">',
          '<span class="indoor-label"><strong>Recommended System:</strong></span> ',
          '<span class="indoor-value">' + result.model + '</span>',
          '<div id="product-details-' + index + '" class="product-details-container"></div>',
        '</div>'
    );
    
    // Condenser (outdoor unit)
    if (result.outdoorSku) {
      html.push(
        '<div class="condenser-box">',
          '<span class="condenser-label"><strong>Recommended Condenser:</strong></span> ',
          '<span class="condenser-value">' + result.outdoorSku + '</span>',
          '<div id="condenser-details-' + index + '" class="product-details-container"></div>',
        '</div>'
      );
    }
    
    // Line set
    html.push(GwinProductCard.buildLineSetCard({
      display: result.lineSetDisplay,
      price: result.lineSetPrice
    }));
    
    html.push('</div>');
    
    return html.join('');
  }
  
  /**
   * Build results HTML for multi-zone mode
   */
  function buildMultiZoneHTML(results, total, outdoorOptions) {
    var html = [];
    
    // Individual room results
    results.forEach(function(r, i) {
      html.push(
        '<div class="result-item ' + (i < results.length - 1 ? 'result-item-bordered' : '') + '">',
          '<span class="result-name">' + (r.roomName || ('Room ' + (i + 1))) + ':</span> ',
          '<span class="result-btu">' + r.btu + ' BTU</span>',
          '<div class="indoor-box">',
            '<span class="indoor-label"><strong>Recommended System:</strong></span> ',
            '<span class="indoor-value">' + r.model + '</span>',
            '<div id="product-details-' + i + '" class="product-details-container"></div>',
          '</div>'
      );
      
      // Line set for this room
      html.push(GwinProductCard.buildLineSetCard({
        display: r.lineSetDisplay,
        price: r.lineSetPrice
      }));
      
      html.push('</div>');
    });
    
    // Total system load
    html.push('<div class="total-load-box"><strong>Total System Load:</strong> <span class="total-load-value">' + total + ' BTU</span></div>');
    
    // Outdoor unit options
    if (outdoorOptions.length) {
      html.push('<h4 class="outdoor-title">Recommended Outdoor Unit:</h4>');
      outdoorOptions.forEach(function(opt, optIndex) {
        var colorClass = opt.color === 'green' ? 'outdoor-card-green'
                       : opt.color === 'yellow' ? 'outdoor-card-yellow'
                       : opt.color === 'orange' ? 'outdoor-card-orange' : '';
        html.push(
          '<div class="outdoor-card ' + colorClass + '">',
            '<div class="outdoor-model">' + opt.sku + '</div>',
            '<div class="outdoor-specs">' + opt.capacity + ' BTU Capacity | ' + opt.ports + ' Port' + (opt.ports > 1 ? 's' : '') + '</div>',
            '<div class="outdoor-load">System Load: ' + (opt.loadPercent * 100).toFixed(1) + '%</div>',
            '<div id="outdoor-product-details-' + optIndex + '" class="product-details-container" data-outdoor-sku="' + opt.sku + '"></div>',
          '</div>'
        );
      });
    } else {
      html.push('<div class="error-card">&#9888; System requirements exceed limits. Maximum supported: 48,000 BTU total and 5 indoor units. Consider multiple GWIN systems or contact a professional for a custom solution.</div>');
    }
    
    return html.join('');
  }
  
  /**
   * Build complete results display
   */
  function buildHTML(mode, results, total, outdoorOptions, totalLineSetPrice) {
    var html = ['<h3 class="results-title">Results</h3>'];
    
    if (mode === 'Single') {
      html.push(buildSingleZoneHTML(results[0], 0));
    } else {
      html.push(buildMultiZoneHTML(results, total, outdoorOptions));
    }
    
    // Order summary
    html.push(GwinOrderSummary.buildHTML(mode, results, totalLineSetPrice));
    
    return html.join('');
  }
  
  /**
   * Fetch and display product cards after results are rendered
   */
  function fetchProductCards(mode, results, resultsBox) {
    // Fetch indoor unit product cards
    results.forEach(function(r, i) {
      if (r.sku && r.sku !== 'N/A' && !r.sku.includes('&#9888;')) {
        GwinProductCard.display(r.sku, 'product-details-' + i);
      }
      
      // Single-zone condenser
      if (mode === 'Single' && r.outdoorSku) {
        GwinProductCard.display(r.outdoorSku, 'condenser-details-' + i);
      }
    });
    
    // Multi-zone outdoor units
    if (mode === 'Multi') {
      var outdoorContainers = resultsBox.querySelectorAll('[id^="outdoor-product-details-"]');
      outdoorContainers.forEach(function(container) {
        var sku = container.getAttribute('data-outdoor-sku');
        if (sku) {
          GwinProductCard.display(sku, container.id);
        }
      });
    }
  }
  
  // Public API
  return {
    buildHTML: buildHTML,
    fetchProductCards: fetchProductCards
  };
  
})();

// Export for global access
window.GwinResults = GwinResults;

// ========== components/calculator.js ==========
/**
 * GWIN Calculator - Main Calculator Component
 * Orchestrates all calculator functionality
 */

var GwinCalculator = (function() {
  
  var $$ = function(root, sel) { return (root || document).querySelector(sel); };
  var $$$ = function(root, sel) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var num = function(v, d) { var n = (v === '' || v == null) ? NaN : Number(v); return isFinite(n) ? n : (d != null ? d : 0); };
  
  /**
   * Build main calculator HTML structure
   */
  function buildMainHTML(title, description) {
    return [
      title ? '<h2 class="calc-title">' + title + '</h2>' : '',
      description ? '<p class="calc-description">' + description + '</p>' : '',
      '<div class="calculator-container">',
        
        // Disclaimer gate
        '<div class="disclaimer-box" data-role="disclaimer">',
          '<h3 class="disclaimer-title">&#128274; Disclaimer</h3>',
          '<p class="disclaimer-text">This sizing tool is for preliminary estimates only and does not replace a proper Manual J load calculation. Always verify with a licensed HVAC professional.</p>',
          '<button class="disclaimer-button" data-action="accept">Accept and Continue</button>',
        '</div>',
        
        // App body (hidden until disclaimer accepted)
        '<div data-role="app" style="display:none;">',
          
          // System Type
          '<div class="form-group">',
            '<label class="form-label">System Type</label>',
            '<select class="form-select" data-field="mode">',
              '<option value="Single">Single Zone</option>',
              '<option value="Multi">Multi Zone</option>',
            '</select>',
          '</div>',
          
          // Climate Zone
          '<div class="form-group">',
            '<label class="form-label">Climate Zone</label>',
            '<select class="form-select" data-field="zone">',
              '<option value="South">South</option>',
              '<option value="North">North</option>',
            '</select>',
          '</div>',
          
          // Rooms container
          '<div data-role="rooms"></div>',
          
          // Add Room button (multi-zone only)
          '<button class="add-room-button" data-action="add-room" type="button" style="display:none;">+ Add Another Room</button>',
          
          // Calculate button
          '<button class="calculate-button" data-action="calculate">View System</button>',
          
          // Results container
          '<div class="results-container" data-role="results" style="display:none;"></div>',
        '</div>',
        
      '</div>'
    ].join('');
  }
  
  /**
   * Calculate BTU load for a room
   */
  function calculateRoomBTU(form) {
    var area = num(form.area);
    var height = num(form.ceilingHeight);
    var windows = num(form.windows);
    var doors = num(form.doors);
    
    // Base: 25 BTU/sqft
    var btuPerSqFt = 25;
    
    // Height adjustment: Only for ceilings OVER 8 feet
    if (height > 8) {
      btuPerSqFt += (height - 8) * 1.6;
    }
    
    // Insulation adjustment (per square foot)
    if (form.insulation === "Fair") btuPerSqFt += 3;
    else if (form.insulation === "Poor") btuPerSqFt += 7;
    
    // Calculate total load
    var areaLoad = area * btuPerSqFt;
    var windowLoad = windows * 1500;
    var doorLoad = doors * 300;
    var totalLoad = Math.round(areaLoad + windowLoad + doorLoad);
    
    return isFinite(totalLoad) ? totalLoad : 0;
  }
  
  /**
   * Process single-zone calculation results
   */
  function processSingleZoneResult(form, btuLoad) {
    var closestBTU = GwinConfig.getClosestBTU(btuLoad, 'Single');
    var model = GwinConfig.getSingleZoneModel(closestBTU, 25);
    var outdoorUnit = GwinConfig.getSingleZoneOutdoorUnit(closestBTU, 25);
    var outdoorSku = outdoorUnit ? outdoorUnit.sku : null;
    
    // Check for oversized load
    if (btuLoad > closestBTU * 1.1) {
      model = "&#9888; Load exceeds capacity. Recommend multiple systems or contact professional.";
      outdoorSku = null;
    }
    
    if (model === "N/A") {
      model = "Model not available for this capacity";
    }
    
    // Get line set info
    var lineSetInfo = GwinLineSets.getLineSetInfo('Single', form.lineSet || '15');
    
    return {
      btu: btuLoad,
      closestBTU: closestBTU,
      roomName: form.roomName,
      model: model,
      sku: model,
      outdoorSku: outdoorSku,
      lineSetLength: lineSetInfo.length,
      lineSetDisplay: lineSetInfo.display,
      lineSetPrice: lineSetInfo.price
    };
  }
  
  /**
   * Process multi-zone calculation results
   */
  function processMultiZoneResult(form, btuLoad) {
    var closest = GwinConfig.getClosestBTU(btuLoad, 'Multi');
    var model = "Model not available";
    
    var unit = GwinConfig.getMultiZoneIndoorUnit(closest, form.unitType);
    if (unit) {
      model = unit.sku;
    }
    
    // Get line set info
    var lineSetInfo = GwinLineSets.getLineSetInfo('Multi', form.lineSet || '15');
    
    return {
      btu: btuLoad,
      roomName: form.roomName,
      model: model,
      sku: model,
      lineSetLength: lineSetInfo.length,
      lineSetDisplay: lineSetInfo.display,
      lineSetPrice: lineSetInfo.price
    };
  }
  
  /**
   * Mount calculator instance on a root element
   */
  function mountInstance(root) {
    var title = root.getAttribute('data-title') || 'Air Handling Calculator';
    var desc = root.getAttribute('data-description') || '';
    
    // Render main structure
    root.innerHTML = buildMainHTML(title, desc);
    
    // Ensure datalist exists
    GwinRoomCard.ensureDatalist();
    
    // Get DOM references
    var disclaimer = $$(root, '[data-role="disclaimer"]');
    var app = $$(root, '[data-role="app"]');
    var selMode = $$(root, '[data-field="mode"]');
    var zoneSel = $$(root, '[data-field="zone"]');
    var roomsBox = $$(root, '[data-role="rooms"]');
    var btnCalc = $$(root, '[data-action="calculate"]');
    var resultsBox = $$(root, '[data-role="results"]');
    var btnAccept = $$(root, '[data-action="accept"]');
    var btnAddRoom = $$(root, '[data-action="add-room"]');
    
    // State
    var state = {
      mode: 'Single',
      roomCount: 1,
      zone: 'South',
      rooms: [GwinRoomCard.createEmptyRoom()]
    };
    
    // --- UI Update Functions ---
    
    function updateAddRoomButton() {
      if (!btnAddRoom) return;
      
      if (state.mode === 'Multi') {
        btnAddRoom.style.display = '';
        btnAddRoom.disabled = state.roomCount >= 5;
        
        if (state.roomCount >= 5) {
          btnAddRoom.textContent = 'Maximum Rooms Reached (5)';
        } else {
          btnAddRoom.textContent = '+ Add Another Room (' + state.roomCount + '/5)';
        }
      } else {
        btnAddRoom.style.display = 'none';
      }
    }
    
    function updateModeUI() {
      if (state.mode === 'Multi') {
        if (state.roomCount < 2) state.roomCount = 2;
      } else {
        state.roomCount = 1;
      }
      drawRooms();
      updateAddRoomButton();
      resultsBox.style.display = 'none';
    }
    
    function drawRooms() {
      // Ensure rooms array matches count
      while (state.rooms.length < state.roomCount) {
        state.rooms.push(GwinRoomCard.createEmptyRoom());
      }
      if (state.rooms.length > state.roomCount) {
        state.rooms.length = state.roomCount;
      }
      
      // Build room cards HTML
      var html = [];
      for (var i = 0; i < state.roomCount; i++) {
        html.push(GwinRoomCard.buildTemplate(i, state.mode));
      }
      roomsBox.innerHTML = html.join('');
      
      // Sync state to DOM
      GwinRoomCard.syncToDOM(roomsBox, state.rooms);
      
      // Populate line set dropdowns
      GwinLineSets.populateDropdowns(state.mode, roomsBox);
      
      // Update button
      updateAddRoomButton();
    }
    
    function syncFromDOM() {
      GwinRoomCard.syncFromDOM(roomsBox, state.rooms);
    }
    
    // --- Calculate Function ---
    
    function calculate() {
      syncFromDOM();
      
      var total = 0;
      var results = state.rooms.map(function(form) {
        var btuLoad = calculateRoomBTU(form);
        total += btuLoad;
        
        if (state.mode === 'Single') {
          return processSingleZoneResult(form, btuLoad);
        } else {
          return processMultiZoneResult(form, btuLoad);
        }
      });
      
      // Calculate total line set price
      var totalLineSetPrice = results.reduce(function(sum, r) {
        return sum + (r.lineSetPrice || 0);
      }, 0);
      
      // Get outdoor options for multi-zone
      var outdoorOptions = [];
      if (state.mode === 'Multi') {
        outdoorOptions = GwinConfig.getAllValidOutdoorOptions(state.zone, total, state.roomCount);
      }
      
      // Build and display results
      resultsBox.innerHTML = GwinResults.buildHTML(state.mode, results, total, outdoorOptions, totalLineSetPrice);
      resultsBox.style.display = '';
      
      // Fetch product cards
      GwinResults.fetchProductCards(state.mode, results, resultsBox);
    }
    
    // --- Reset Function ---
    
    function resetAll() {
      state.mode = 'Single';
      state.roomCount = 1;
      state.zone = 'South';
      state.rooms = [GwinRoomCard.createEmptyRoom()];
      
      selMode.value = 'Single';
      zoneSel.value = 'South';
      
      resultsBox.innerHTML = '';
      resultsBox.style.display = 'none';
      drawRooms();
      
      // Return to disclaimer gate
      app.style.display = 'none';
      disclaimer.style.display = '';
    }
    
    // Store reset function for modal close
    root.__calculatorReset = resetAll;
    
    // --- Event Listeners ---
    
    // Accept disclaimer
    btnAccept.addEventListener('click', function() {
      disclaimer.style.display = 'none';
      app.style.display = '';
      updateModeUI();
    });
    
    // Mode change
    selMode.addEventListener('change', function() {
      resultsBox.style.display = 'none';
      resultsBox.innerHTML = '';
      
      state.mode = selMode.value;
      state.roomCount = (state.mode === 'Multi') ? 2 : 1;
      
      // Reset rooms
      state.rooms = [];
      for (var i = 0; i < state.roomCount; i++) {
        state.rooms.push(GwinRoomCard.createEmptyRoom());
      }
      
      drawRooms();
      updateAddRoomButton();
    });
    
    // Zone change
    zoneSel.addEventListener('change', function() {
      state.zone = zoneSel.value;
      resultsBox.style.display = 'none';
      resultsBox.innerHTML = '';
    });
    
    // Calculate button
    btnCalc.addEventListener('click', calculate);
    
    // Add room button
    if (btnAddRoom) {
      btnAddRoom.addEventListener('click', function() {
        if (state.roomCount >= 5) {
          alert('Maximum 5 rooms allowed');
          return;
        }
        
        syncFromDOM();
        state.rooms.push(GwinRoomCard.createEmptyRoom());
        state.roomCount = state.rooms.length;
        
        resultsBox.style.display = 'none';
        resultsBox.innerHTML = '';
        
        drawRooms();
        updateAddRoomButton();
        
        // Scroll to new room
        setTimeout(function() {
          var newCard = roomsBox.querySelector('[data-room-index="' + (state.roomCount - 1) + '"]');
          if (newCard) {
            newCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 100);
      });
    }
    
    // Delete room (delegated)
    roomsBox.addEventListener('click', function(e) {
      var deleteBtn = e.target.closest('[data-action="delete-room"]');
      if (!deleteBtn) return;
      
      var roomIndex = parseInt(deleteBtn.getAttribute('data-room-index'), 10);
      
      if (state.roomCount <= 1) {
        alert('You must have at least one room');
        return;
      }
      
      if (state.mode === 'Multi' && state.roomCount <= 2) {
        alert('Multi-zone systems require at least 2 rooms');
        return;
      }
      
      syncFromDOM();
      state.rooms.splice(roomIndex, 1);
      state.roomCount = state.rooms.length;
      
      resultsBox.style.display = 'none';
      resultsBox.innerHTML = '';
      
      drawRooms();
      updateAddRoomButton();
    });
    
    // Clear results on input change (delegated)
    roomsBox.addEventListener('input', function(e) {
      if (e.target.matches('[data-input]') && resultsBox.style.display !== 'none') {
        resultsBox.style.display = 'none';
        resultsBox.innerHTML = '';
      }
    });
    
    roomsBox.addEventListener('change', function(e) {
      if (e.target.matches('[data-input]') && resultsBox.style.display !== 'none') {
        resultsBox.style.display = 'none';
        resultsBox.innerHTML = '';
      }
    });
    
    // Initialize
    updateModeUI();
  }
  
  /**
   * Initialize all calculator instances on page
   */
  function initAll(context) {
    $$$(context || document, '[data-air-calculator]').forEach(function(root) {
      if (root.__airCalcMounted) return;
      root.__airCalcMounted = true;
      mountInstance(root);
    });
  }
  
  // Public API
  return {
    mountInstance: mountInstance,
    initAll: initAll,
    calculateRoomBTU: calculateRoomBTU
  };
  
})();

// Export for global access
window.GwinCalculator = GwinCalculator;

// ========== index.js ==========
/**
 * GWIN HVAC Calculator
 * Modular Architecture v2.0
 * 
 * This is the main entry point that initializes all modules
 * and sets up the calculator functionality.
 * 
 * Module Structure:
 * - core/helpers.js      - Utility functions
 * - core/config.js       - HVAC configuration loading
 * - core/api.js          - Product API and cart operations
 * - line-sets/line-sets.js - Line set pricing and selection
 * - components/room-card.js - Room input UI
 * - components/product-card.js - Product display
 * - components/order-summary.js - Order totals and cart
 * - components/results.js - Results display
 * - components/calculator.js - Main orchestrator
 */

(function() {
  'use strict';
  
  // Set the Product API URL (Vercel serverless functions)
  // window.PRODUCT_API_URL = 'https://gwin-product-api-liart.vercel.app';
  
  /**
   * Initialize calculator when all dependencies are loaded
   */
  function initializeCalculator() {
    // Load HVAC config first
    GwinConfig.load(function() {
      // Then load line set prices (includes multi-zone)
      GwinLineSets.loadPrices(function() {
        // Finally initialize calculator instances
        GwinCalculator.initAll();
        console.log('GWIN Calculator initialized successfully');
      });
    });
  }
  
  /**
   * DOM Ready handler
   */
  function onDOMReady(callback) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback);
    } else {
      callback();
    }
  }
  
  // Initialize when DOM is ready
  onDOMReady(initializeCalculator);
  
  // Shopify theme editor lifecycle support
  document.addEventListener('shopify:section:load', function(e) {
    GwinCalculator.initAll(e.target);
  });
  
  // Modal open/close handlers
  document.addEventListener('click', function(e) {
    // Open modal
    var openBtn = e.target.closest('[data-ahc-open]');
    if (openBtn) {
      var sid = openBtn.getAttribute('data-ahc-open');
      var modal = document.getElementById('ahc-modal-' + sid);
      if (modal) modal.hidden = false;
    }
    
    // Close modal
    if (e.target.closest('[data-ahc-close]')) {
      var modalEl = e.target.closest('.ahc-modal');
      if (modalEl) {
        modalEl.hidden = true;
        
        // Reset calculator when modal closes
        var calculator = modalEl.querySelector('[data-air-calculator]');
        if (calculator && calculator.__calculatorReset) {
          calculator.__calculatorReset();
        }
      }
    }
  });
  
})();
