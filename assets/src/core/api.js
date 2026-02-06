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