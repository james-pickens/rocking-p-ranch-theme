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
