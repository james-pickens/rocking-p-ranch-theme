/**
 * GWIN Calculator - Line Sets Module
 * 
 * IMPORTANT: This module contains line set logic that needs revision.
 * The "free 15ft" logic was based on incorrect requirements - it applies 
 * to BUNDLED systems only, not individual units returned by the calculator.
 * 
 * TODO: Fix line set pricing logic:
 * - Single Zone: Should show FULL prices (not upgrade pricing from 15')
 * - Multi Zone: Should show FULL prices per line set per zone
 * - Bundles (future): 15' included free, others are upgrade pricing
 */

var GwinLineSets = (function() {
  
  // Single Zone Line Sets
  // TODO: These show "upgrade pricing" from 15' which is WRONG for non-bundled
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
  
  // Multi Zone Line Sets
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
   * Load line set prices from API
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
        
        // Parse single-zone data
        if (data.singleZone && data.singleZone.variants) {
          data.singleZone.variants.forEach(function(variant) {
            var lengthMatch = variant.value.match(/^(\d+)\s+feet/i);
            if (lengthMatch) {
              var key = lengthMatch[1];
              if (SINGLE_ZONE_LINE_SETS[key]) {
                SINGLE_ZONE_LINE_SETS[key].display = variant.value;
                SINGLE_ZONE_LINE_SETS[key].variantId = variant.variantId;
                
                var priceMatch = variant.value.match(/\$?\s*([0-9]+\.?[0-9]*)\s*$/);
                if (priceMatch) {
                  SINGLE_ZONE_LINE_SETS[key].price = parseFloat(priceMatch[1]);
                }
              }
            }
          });
        }
        
        // Parse multi-zone data
        if (data.multiZone) {
          if (data.multiZone.byBtuRange) {
            MULTI_ZONE_PRODUCTS = data.multiZone.byBtuRange;
          } else {
            // Fallback for old format
            Object.keys(data.multiZone).forEach(function(key) {
              if (MULTI_ZONE_LINE_SETS[key] && data.multiZone[key]) {
                MULTI_ZONE_LINE_SETS[key].display = data.multiZone[key];
                var priceMatch = data.multiZone[key].match(/\$?\s*([0-9]+\.?[0-9]*)\s*$/);
                if (priceMatch) {
                  MULTI_ZONE_LINE_SETS[key].price = parseFloat(priceMatch[1]);
                }
              }
            });
          }
        }
        
        pricesLoaded = true;
        console.log('Line set prices loaded successfully');
        if (callback) callback();
      })
      .catch(function(error) {
        console.error('Failed to load line set prices:', error);
        pricesLoaded = true;
        if (callback) callback();
      });
  }
  
  /**
   * Load multi-zone line sets from separate API endpoint
   */
  function loadMultiZoneLineSets(callback) {
    fetch('https://gwin-product-api.vercel.app/api/multi-zone-linesets')
      .then(function(response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function(data) {
        if (data.success && data.multiZone) {
          // Populate dropdown options
          if (data.multiZone.dropdownOptions) {
            data.multiZone.dropdownOptions.forEach(function(opt) {
              var lengthMatch = opt.title.match(/^(\d+)/);
              if (lengthMatch) {
                var key = lengthMatch[1];
                if (MULTI_ZONE_LINE_SETS[key]) {
                  MULTI_ZONE_LINE_SETS[key].display = opt.displayText;
                  MULTI_ZONE_LINE_SETS[key].price = parseFloat(opt.price);
                  MULTI_ZONE_LINE_SETS[key].variantId = opt.variantId;
                }
              }
            });
          }
          
          // Store products for BTU-based logic
          if (data.multiZone.products) {
            MULTI_ZONE_PRODUCTS = {};
            data.multiZone.products.forEach(function(product) {
              var key;
              if (product.btuRange.indexOf('7k') >= 0) key = '7k-12k';
              else if (product.btuRange.indexOf('18k') >= 0) key = '18k';
              else if (product.btuRange.indexOf('24k') >= 0) key = '24k-36k';
              
              if (key) {
                var diameterMatch = product.productTitle.match(/(\d+\/\d+\s*x\s*\d+\/\d+)/);
                var variants = {};
                
                product.variants.forEach(function(v) {
                  var len = v.title.match(/^(\d+)/);
                  if (len) {
                    variants[len[1]] = {
                      variantId: v.variantId,
                      displayText: v.title + ' - $' + parseFloat(v.price).toFixed(2)
                    };
                  }
                });
                
                MULTI_ZONE_PRODUCTS[key] = {
                  productId: product.productId,
                  diameter: diameterMatch ? diameterMatch[1] : '',
                  variants: variants
                };
              }
            });
          }
        }
        if (callback) callback();
      })
      .catch(function(error) {
        console.error('Multi-zone line sets failed:', error);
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
    var $$ = window.GwinHelpers ? window.GwinHelpers.$$ : function(r, s) { return r.querySelector(s); };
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
    loadMultiZoneLineSets: loadMultiZoneLineSets,
    getData: getData,
    getPrice: getPrice,
    populateDropdowns: populateDropdowns,
    getLineSetInfo: getLineSetInfo,
    getMultiZoneProducts: getMultiZoneProducts
  };
  
})();

// Export for global access
window.GwinLineSets = GwinLineSets;
