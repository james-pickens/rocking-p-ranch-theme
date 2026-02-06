/**
 * GWIN Calculator - Configuration System
 * Loads and manages HVAC product configuration
 */

var GwinConfig = (function() {
  
  var hvacConfig = null;
  var configReady = false;
  
  /**
   * Load HVAC configuration from JSON file
   */
  function loadHvacConfig(callback) {
    if (configReady) {
      if (callback) callback();
      return;
    }
    
    var configUrl = window.HVAC_CONFIG_URL || '/assets/hvac-calculator-config.json';
    
    fetch(configUrl)
      .then(function(response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function(configData) {
        hvacConfig = configData;
        configReady = true;
        console.log('HVAC config loaded successfully');
        if (callback) callback();
      })
      .catch(function(error) {
        console.error('Failed to load HVAC config:', error);
        alert('Calculator configuration failed to load. Please refresh the page.');
        configReady = true;
        if (callback) callback();
      });
  }
  
  /**
   * Get the loaded config object
   */
  function getConfig() {
    return hvacConfig;
  }
  
  /**
   * Check if config is ready
   */
  function isReady() {
    return configReady;
  }
  
  /**
   * Find single zone air handler by BTU and SEER
   */
  function getSingleZoneModel(btu, seer) {
    if (!hvacConfig || !hvacConfig.productCatalog || !hvacConfig.productCatalog.singleZone) {
      return "N/A";
    }
    
    var handlers = hvacConfig.productCatalog.singleZone.airHandlers || [];
    var match = null;
    
    for (var i = 0; i < handlers.length; i++) {
      if (handlers[i].btu === btu && handlers[i].seer === seer) {
        match = handlers[i];
        break;
      }
    }
    
    if (match) {
      return match.sku || match.name || "N/A";
    }
    
    return "N/A";
  }
  
  /**
   * Get single zone outdoor unit (condenser) by BTU and SEER
   */
  function getSingleZoneOutdoorUnit(btu, seer) {
    if (!hvacConfig || !hvacConfig.productCatalog || !hvacConfig.productCatalog.singleZone) {
      return null;
    }
    
    var outdoorUnits = hvacConfig.productCatalog.singleZone.outdoorUnits || [];
    
    for (var i = 0; i < outdoorUnits.length; i++) {
      if (outdoorUnits[i].btu === btu && outdoorUnits[i].seer === seer) {
        return outdoorUnits[i];
      }
    }
    
    return null;
  }
  
  /**
   * Find closest BTU size from available options
   */
  function getClosestBTU(value, mode) {
    var options = [];
    
    if (hvacConfig && hvacConfig.productCatalog) {
      if (mode === 'Single' && hvacConfig.productCatalog.singleZone && hvacConfig.productCatalog.singleZone.airHandlers) {
        options = hvacConfig.productCatalog.singleZone.airHandlers.map(function(h) { return h.btu; });
      } else if (hvacConfig.productCatalog.multiZone && hvacConfig.productCatalog.multiZone.indoorUnits) {
        options = Object.keys(hvacConfig.productCatalog.multiZone.indoorUnits).map(Number);
      }
    }
    
    // Fallback if no config data
    if (options.length === 0) {
      options = [7000, 9000, 12000, 18000, 24000, 36000];
    }
    
    return options.reduce(function (prev, curr) {
      return Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev;
    });
  }
  
  /**
   * Get multi-zone indoor unit by BTU and type
   */
  function getMultiZoneIndoorUnit(btu, unitType) {
    if (!hvacConfig || !hvacConfig.productCatalog || !hvacConfig.productCatalog.multiZone) {
      return null;
    }
    
    var indoorUnits = hvacConfig.productCatalog.multiZone.indoorUnits;
    var unitsForBTU = indoorUnits[String(btu)];
    
    if (unitsForBTU) {
      for (var i = 0; i < unitsForBTU.length; i++) {
        if (unitsForBTU[i].type === unitType) {
          return unitsForBTU[i];
        }
      }
    }
    
    return null;
  }
  
  /**
   * Get valid outdoor unit options for multi-zone system
   */
  function getAllValidOutdoorOptions(zone, totalBTU, roomCount) {
    // EXPLICIT OUTDOOR UNIT RULES
    // Each indoor unit requires 1 port
    // BTU Rule: Each outdoor unit supports capacity + 6,000 BTU max
    
    var outdoorUnits = [
      { sku: "GASUM18HPMULO", capacity: 18000, maxBTU: 24000, ports: 2 },
      { sku: "GASUM24HPMULO", capacity: 24000, maxBTU: 30000, ports: 3 },
      { sku: "GASUM36HPMULO", capacity: 36000, maxBTU: 42000, ports: 4 },
      { sku: "GASUM42HPMULO", capacity: 42000, maxBTU: 48000, ports: 5 }
    ];
    
    // Find the FIRST (smallest) outdoor unit that satisfies BOTH rules
    var selectedUnit = null;
    
    for (var i = 0; i < outdoorUnits.length; i++) {
      var unit = outdoorUnits[i];
      var btuOK = totalBTU <= unit.maxBTU;
      var portsOK = roomCount <= unit.ports;
      
      if (btuOK && portsOK) {
        selectedUnit = unit;
        break;
      }
    }
    
    if (!selectedUnit) {
      return [];
    }
    
    // Calculate load percentage for display
    var loadPercent = totalBTU / selectedUnit.capacity;
    var color = "green";
    if (loadPercent > 1.0 && loadPercent <= 1.1) color = "yellow";
    else if (loadPercent > 1.1) color = "orange";
    
    return [{
      sku: selectedUnit.sku,
      capacity: selectedUnit.capacity,
      ports: selectedUnit.ports,
      loadPercent: loadPercent,
      color: color
    }];
  }
  
  // Public API
  return {
    load: loadHvacConfig,
    getConfig: getConfig,
    isReady: isReady,
    getSingleZoneModel: getSingleZoneModel,
    getSingleZoneOutdoorUnit: getSingleZoneOutdoorUnit,
    getClosestBTU: getClosestBTU,
    getMultiZoneIndoorUnit: getMultiZoneIndoorUnit,
    getAllValidOutdoorOptions: getAllValidOutdoorOptions
  };
  
})();

// Export for global access
window.GwinConfig = GwinConfig;
