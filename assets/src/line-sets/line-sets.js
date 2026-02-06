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
          console.log('âœ“ GWIN-001: Single-zone line sets loaded from product ' + LINE_SET_PRODUCT_IDS.SMALL);
        } else {
          console.warn('âš  GWIN-001: Could not load small line set product');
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
        
        console.log('âœ“ Multi-zone line sets loaded:', Object.keys(MULTI_ZONE_PRODUCTS));
        
        pricesLoaded = true;
        console.log('âœ“ Line set prices loaded successfully');
        if (callback) callback();
      })
      .catch(function(error) {
        console.error('âœ— Failed to load line set prices:', error);
        console.warn('âš  Using fallback prices (all $0.00)');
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