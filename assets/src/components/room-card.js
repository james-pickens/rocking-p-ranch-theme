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
