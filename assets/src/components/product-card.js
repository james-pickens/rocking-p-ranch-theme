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
          'View Full Details →',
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
