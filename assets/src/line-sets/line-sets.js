/**
 * GWIN Calculator - Line Sets Module
 * 
 * Loads all line set pricing (single-zone + multi-zone) from the single
 * /api/line-set-pricing endpoint, which queries Shopify by exact Product ID.
 * 
 * This avoids the fragile /api/multi-zone-linesets endpoint which broke
 * when products were reordered in the Accessories Collection.
 * 
 * TODO (GWIN-001): Fix pricing to show full retail, not bundle upgrade pricing
 */

var GwinLineSets = (function() {
  
  // Single Zone Line Sets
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
  
  // Multi Zone Line Sets (generic pricing for dropdown display)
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
  
  // Multi-zone products by BTU range (populated from API)
  var MULTI_ZONE_PRODUCTS = null;
  
  var pricesLoaded = false;
  
  /**
   * Load ALL line set prices from the single /api/line-set-pricing endpoint.
   * This endpoint queries Shopify by exact Product ID (not collection position)
   * so it won't break when the store owner reorders collections.
   */
  function loadPrices(callback) {
    if (pricesLoaded) {
      if (callback) callback();
      return;
    }
    
    var apiUrl = window.LINE_SET_PRICING_API_URL || 'https://gwin-product-api.vercel.app/api/line-set-pricing';
    
    fetch(apiUrl)
      .then(function(response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function(data) {
        
        // ---- Parse Single-Zone data ----
        if (data.singleZone) {
          Object.keys(SINGLE_ZONE_LINE_SETS).forEach(function(key) {
            var value = data.singleZone[key];
            if (value && typeof value === 'string') {
              SINGLE_ZONE_LINE_SETS[key].display = value;
              
              // Extract price from display text (e.g. "25 feet - $103.50")
              var priceMatch = value.match(/\$\s*([0-9]+\.?[0-9]*)/);
              if (priceMatch) {
                SINGLE_ZONE_LINE_SETS[key].price = parseFloat(priceMatch[1]);
              }
            }
          });
          console.log('Single-zone line sets updated:', Object.keys(SINGLE_ZONE_LINE_SETS));
        }
        
        // ---- Parse Multi-Zone data ----
        if (data.multiZone) {
          
          // Parse byBtuRange format (from line-set-pricing.js endpoint)
          if (data.multiZone.byBtuRange) {
            MULTI_ZONE_PRODUCTS = {};
            
            var ranges = data.multiZone.byBtuRange;
            Object.keys(ranges).forEach(function(rangeKey) {
              var product = ranges[rangeKey];
              if (!product) return;
              
              MULTI_ZONE_PRODUCTS[rangeKey] = {
                productId: product.productId,
                productTitle: product.productTitle || '',
                diameter: product.diameter || '',
                btuMin: product.btuMin || 0,
                btuMax: product.btuMax || 0,
                variants: {}
              };
              
              // Process variants
              if (product.variants) {
                Object.keys(product.variants).forEach(function(lengthKey) {
                  var v = product.variants[lengthKey];
                  MULTI_ZONE_PRODUCTS[rangeKey].variants[lengthKey] = {
                    variantId: v.variantId,
                    displayText: v.displayText || (lengthKey + ' ft - $' + parseFloat(v.price).toFixed(2)),
                    price: parseFloat(v.price) || 0
                  };
                });
              }
            });
            
            console.log('Multi-zone products loaded by BTU range:', Object.keys(MULTI_ZONE_PRODUCTS));
          }
          
          // Also populate the generic MULTI_ZONE_LINE_SETS from the first product
          // (used for dropdown display when BTU range isn't known yet)
          if (data.multiZone.products) {
            var firstProductId = Object.keys(data.multiZone.products)[0];
            var firstProduct = data.multiZone.products[firstProductId];
            
            if (firstProduct && firstProduct.variants) {
              Object.keys(firstProduct.variants).forEach(function(lengthKey) {
                var v = firstProduct.variants[lengthKey];
                if (MULTI_ZONE_LINE_SETS[lengthKey]) {
                  MULTI_ZONE_LINE_SETS[lengthKey].display = v.displayText || (lengthKey + ' ft - $' + parseFloat(v.price).toFixed(2));
                  MULTI_ZONE_LINE_SETS[lengthKey].price = parseFloat(v.price) || 0;
                  MULTI_ZONE_LINE_SETS[lengthKey].variantId = v.variantId;
                }
              });
            }
          }
        }
        
        pricesLoaded = true;
        console.log('Line set prices loaded from API successfully');
        if (callback) callback();
      })
      .catch(function(error) {
        console.error('Failed to load line set prices:', error);
        pricesLoaded = true;
        if (callback) callback();
      });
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
    var $$$ = window.GwinHelpers ? window.GwinHelpers.$$$ : function(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
    
    var selects = $$$(roomsHost, '[data-input="lineSet"]');
    
    selects.forEach(function(select) {
      var currentValue = select.value;
      select.innerHTML = '';
      
      if (mode === 'Single') {
        Object.keys(SINGLE_ZONE_LINE_SETS).forEach(function(key) {
          var lineSet = SINGLE_ZONE_LINE_SETS[key];
          var opt = document.createElement('option');
          opt.value = key;
          opt.textContent = lineSet.display;
          select.appendChild(opt);
        });
        
        if (currentValue && SINGLE_ZONE_LINE_SETS[currentValue]) {
          select.value = currentValue;
        } else {
          select.value = '15';
        }
      } else {
        Object.keys(MULTI_ZONE_LINE_SETS).forEach(function(key) {
          var lineSet = MULTI_ZONE_LINE_SETS[key];
          var opt = document.createElement('option');
          opt.value = key;
          opt.textContent = lineSet.display;
          select.appendChild(opt);
        });
        
        if (currentValue && MULTI_ZONE_LINE_SETS[currentValue]) {
          select.value = currentValue;
        } else {
          select.value = '15';
        }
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
  
  // Public API
  return {
    loadPrices: loadPrices,
    getData: getData,
    getPrice: getPrice,
    populateDropdowns: populateDropdowns,
    getLineSetInfo: getLineSetInfo,
    getMultiZoneProducts: getMultiZoneProducts
  };
  
})();

// Export for global access
window.GwinLineSets = GwinLineSets;
