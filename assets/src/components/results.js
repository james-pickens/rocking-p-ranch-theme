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
