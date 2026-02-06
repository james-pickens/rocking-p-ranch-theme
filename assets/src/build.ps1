# Gwin Calculator - Build Script
# Default: combines modules and copies to air-calculator.js (dev)
# With -p or -prod: combines + obfuscates (production)

param(
    [Alias("p")]
    [switch]$prod
)

Write-Host "`n[BUILD] Building GWIN Calculator..." -ForegroundColor Cyan

# Paths
$SrcDir = "assets/src"
$AssetsDir = "assets"
$CombinedFile = "$AssetsDir/gwin-calculator-combined.js"
$ProductionFile = "$AssetsDir/air-calculator.js"

# Module order (dependencies first)
$Modules = @(
    "core/helpers.js",
    "core/config.js",
    "core/api.js",
    "line-sets/line-sets.js",
    "components/room-card.js",
    "components/product-card.js",
    "components/order-summary.js",
    "components/results.js",
    "components/calculator.js",
    "index.js"
)

# Step 1: Combine modules
Write-Host "`n[COMBINE] Combining modules..." -ForegroundColor Cyan

if (-not (Test-Path $SrcDir)) {
    Write-Host "[ERROR] Source directory not found: $SrcDir" -ForegroundColor Red
    Write-Host "   Make sure you have assets/src/ with all modules" -ForegroundColor Yellow
    exit 1
}

# Build header
$header = @"
/**
 * GWIN HVAC Calculator
 * Built: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
 * Modules: $($Modules.Count)
 */

"@

$combined = $header

foreach ($module in $Modules) {
    $modulePath = Join-Path $SrcDir $module
    
    if (Test-Path $modulePath) {
        Write-Host "  [OK] $module" -ForegroundColor Green
        $combined += "`n// ========== $module ==========`n"
        $combined += (Get-Content $modulePath -Raw)
    } else {
        Write-Host "  [WARN] Missing: $module" -ForegroundColor Yellow
    }
}

# Write combined file
$combined | Out-File -FilePath $CombinedFile -Encoding UTF8
Write-Host "[OK] Combined: $CombinedFile" -ForegroundColor Green

# Step 2: Production or Dev
if ($prod) {
    # PRODUCTION: Obfuscate
    Write-Host "`n[OBFUSCATE] Obfuscating for production..." -ForegroundColor Cyan
    
    javascript-obfuscator $CombinedFile `
        --output $ProductionFile `
        --compact true `
        --control-flow-flattening true `
        --control-flow-flattening-threshold 0.75 `
        --dead-code-injection true `
        --dead-code-injection-threshold 0.4 `
        --string-array true `
        --string-array-encoding base64 `
        --string-array-threshold 0.75 `
        --transform-object-keys true `
        --rename-globals false
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Production build: $ProductionFile" -ForegroundColor Green
        
        # Show file sizes
        $devSize = (Get-Item $CombinedFile).Length / 1KB
        $prodSize = (Get-Item $ProductionFile).Length / 1KB
        Write-Host "`n[INFO] File sizes:" -ForegroundColor Cyan
        Write-Host "   Combined:   $([math]::Round($devSize, 1)) KB"
        Write-Host "   Production: $([math]::Round($prodSize, 1)) KB"
        
        Write-Host "`n[WARNING] REMEMBER:" -ForegroundColor Yellow
        Write-Host "  - NEVER upload source files to Shopify" -ForegroundColor Yellow
        Write-Host "  - ONLY upload air-calculator.js (obfuscated)" -ForegroundColor Yellow
    } else {
        Write-Host "[ERROR] Obfuscation failed" -ForegroundColor Red
        exit 1
    }
} else {
    # DEV: Copy combined file to air-calculator.js for testing
    Write-Host "`n[COPY] Copying to $ProductionFile for dev testing..." -ForegroundColor Cyan
    Copy-Item $CombinedFile $ProductionFile -Force
    Write-Host "[OK] Dev build ready: $ProductionFile" -ForegroundColor Green
    
    # Show file size
    $devSize = (Get-Item $ProductionFile).Length / 1KB
    Write-Host "`n[INFO] File size: $([math]::Round($devSize, 1)) KB" -ForegroundColor Cyan
    
    Write-Host "`n[NEXT STEPS]" -ForegroundColor Yellow
    Write-Host "   Test: shopify theme dev --store=rocking-p-ranch.myshopify.com" -ForegroundColor Gray
    Write-Host "   Prod: .\build.ps1 -p" -ForegroundColor Gray
}

Write-Host "`n[DONE] Build complete!`n" -ForegroundColor Green
