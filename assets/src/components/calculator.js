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
