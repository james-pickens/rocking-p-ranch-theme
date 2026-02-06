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