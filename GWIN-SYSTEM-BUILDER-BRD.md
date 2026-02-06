# Gwin Mini-Split System Builder
## Business Requirements Document (BRD)

**Document Version:** 1.0  
**Date:** December 2, 2025  
**Product:** HVAC System Configuration Tool  
**Stakeholder:** Gwin HVAC Distribution

---

## Executive Summary

The Gwin Mini-Split System Builder is an interactive web-based calculator that enables customers to configure appropriate HVAC systems based on their specific room dimensions and requirements. The tool automatically recommends compatible indoor units, outdoor condensers, and line sets while ensuring system specifications meet customer needs.

### Business Objectives

1. **Simplify System Selection** - Guide customers to the correct HVAC equipment without requiring technical expertise
2. **Reduce Configuration Errors** - Automate compatibility checking between indoor units, outdoor condensers, and line sets
3. **Increase Sales Conversion** - Provide immediate pricing and product recommendations
4. **Support Multi-Zone Applications** - Enable customers to configure systems serving multiple rooms from a single outdoor unit

---

## Scope

### In Scope
- Single-zone HVAC system configuration (one room, one indoor unit, one outdoor condenser)
- Multi-zone HVAC system configuration (2-5 rooms, multiple indoor units, one outdoor condenser)
- Automatic BTU load calculation based on room specifications
- Product recommendations with live pricing
- Line set selection and pricing
- Integration with Shopify product catalog
- Add to cart functionality

### Out of Scope
- Manual J load calculation certification
- HVAC installation services
- Ductwork design
- Systems requiring more than 5 zones
- Commercial/industrial applications

---

## Business Rules

### BR-001: System Type Selection
- **Rule:** Users must choose between Single Zone or Multi Zone configuration
- **Rationale:** Single and multi-zone systems have different equipment requirements and pricing structures
- **Impact:** Determines available product options and UI workflow

### BR-002: Room Count Requirements
- **Single Zone:** Exactly 1 room
- **Multi Zone:** Minimum 2 rooms, maximum 5 rooms
- **Rationale:** Multi-zone outdoor units support 2-5 indoor units based on port availability
- **Impact:** Controls Add Room and Delete Room button availability

### BR-003: Room Default Values
- **Area:** 500 square feet
- **Ceiling Height:** 8 feet
- **Windows:** 0
- **Doors:** 1
- **Insulation:** Good
- **Line Set Length:** 15 feet
- **Rationale:** Provides reasonable starting values for typical residential applications
- **Impact:** Pre-populates form fields to accelerate user workflow

### BR-004: BTU Calculation Formula

**Base Load Calculation:**
```
Base BTU = Room Area (sq ft) × 25 BTU/sq ft
```

**Ceiling Height Adjustment:**
```
IF Ceiling Height > 8 feet THEN
    Additional BTU = (Ceiling Height - 8) × 1.6 × Room Area
END IF
```

**Insulation Multiplier:**
- Good: 0 additional BTU (multiplier = 1.0)
- Fair: +3 BTU per square foot
- Poor: +7 BTU per square foot

**Window Heat Load:**
```
Window BTU = Number of Windows × 1,500 BTU
```

**Door Heat Load:**
```
Door BTU = Number of Doors × 300 BTU
```

**Total Room BTU:**
```
Total = Base BTU + Ceiling Adjustment + (Insulation Factor × Area) + Window BTU + Door BTU
```

**Rationale:** Industry-standard heat load approximation for residential spaces  
**Impact:** Determines indoor unit capacity requirements

### BR-005: Indoor Unit Selection (Single Zone)

**Selection Logic:**
1. Calculate total room BTU requirement
2. Round to nearest available BTU capacity (7k, 9k, 12k, 18k, 24k, 36k)
3. Match to product catalog by BTU and SEER rating (19 SEER default)
4. If calculated BTU > unit capacity × 1.1, display warning

**Rationale:** Ensures adequate cooling/heating capacity with 10% safety margin  
**Impact:** Determines which indoor unit SKU is recommended

### BR-006: Indoor Unit Selection (Multi Zone)

**Selection Logic:**
1. Calculate BTU for each room independently
2. Round each to nearest available capacity
3. Match to indoor unit catalog by BTU and selected unit type
4. Available types: High Wall, Slim Duct, Floor/Ceiling, 4-Way Ceiling Cassette

**Rationale:** Multi-zone allows different unit types per room based on installation location  
**Impact:** Provides flexibility for diverse room configurations

### BR-007: Outdoor Condenser Selection (Single Zone)

**Selection Logic:**
1. Match indoor unit BTU to compatible outdoor condenser
2. Outdoor unit capacity must equal indoor unit capacity
3. SEER rating must match (19 SEER)

**Rationale:** Single-zone systems require 1:1 capacity matching  
**Impact:** Ensures system compatibility and warranty compliance

### BR-008: Outdoor Condenser Selection (Multi Zone)

**Capacity Rule:**
```
Required Outdoor Capacity = Sum of all Indoor BTUs
Outdoor Unit must support: Required Capacity + 6,000 BTU maximum
```

**Port Rule:**
```
Outdoor Unit ports ≥ Number of Indoor Units (rooms)
```

**Available Outdoor Units:**
| SKU | Nominal Capacity | Max BTU | Ports |
|-----|------------------|---------|-------|
| GASUM18HPMULO | 18,000 BTU | 24,000 BTU | 2 |
| GASUM24HPMULO | 24,000 BTU | 30,000 BTU | 3 |
| GASUM36HPMULO | 36,000 BTU | 42,000 BTU | 4 |
| GASUM42HPMULO | 42,000 BTU | 48,000 BTU | 5 |

**Selection Priority:**
1. Select the **smallest** outdoor unit that satisfies BOTH capacity and port requirements
2. If total indoor BTU ≤ unit's max BTU AND room count ≤ unit's ports, unit is valid
3. Choose first valid unit from the table above

**Load Indicators:**
- **Green:** Total indoor BTU ≤ 100% of outdoor capacity
- **Yellow:** Total indoor BTU = 101-110% of outdoor capacity (acceptable overload)
- **Orange:** Total indoor BTU = 111-120% of outdoor capacity (warning)

**Rationale:** Multi-zone systems allow slight overloading (up to 20%) since not all zones run simultaneously  
**Impact:** Optimizes equipment cost while ensuring adequate capacity

### BR-009: Line Set Requirements

**Single Zone:**
- One line set required per system
- Length options: 15 ft, 25 ft, 35 ft, 50 ft, 65 ft, 75 ft, 85 ft, 100 ft
- Pricing loaded from API endpoint
- Default: 15 ft (shortest run)

**Multi Zone:**
- One line set required per indoor unit (per room)
- Each room can have different line set length
- Pricing loaded from API endpoint
- Default: 15 ft per room

**Rationale:** Line set length depends on distance between outdoor condenser and each indoor unit  
**Impact:** Affects total system cost; longer runs increase refrigerant charge requirements

### BR-010: Product Pricing Integration

**API Endpoints:**
1. **Product Lookup:** `https://gwin-product-api.vercel.app/api/product-lookup?sku={SKU}`
2. **Line Set Pricing (Single):** `https://gwin-product-api.vercel.app/api/line-set-pricing`
3. **Line Set Pricing (Multi):** `https://gwin-product-api.vercel.app/api/multi-zone-linesets`

**Fallback Behavior:**
- If API fails, display $0.00 for line sets
- Product cards show "Loading..." until API responds
- If product unavailable, display "Product details unavailable"

**Rationale:** Real-time pricing ensures accuracy; graceful degradation maintains functionality  
**Impact:** Provides current pricing while preventing calculator failure

### BR-011: Order Summary Calculation

**Components:**
```
Indoor Unit Total = Sum of all indoor unit prices
Outdoor Unit Total = Outdoor condenser price
Line Set Total = Sum of all line set prices
System Total = Indoor Total + Outdoor Total + Line Set Total
```

**Display Requirements:**
- Show itemized breakdown
- Include SKU references for traceability
- Display total prominently
- Update dynamically as selections change

**Rationale:** Transparent pricing builds customer confidence  
**Impact:** Facilitates purchasing decision

### BR-012: Add to Cart Functionality

**Requirements:**
- Single button adds all system components to cart simultaneously
- Button disabled if any component is unavailable
- Button disabled while products are loading
- Success confirmation displayed after add
- Cart icon/counter updates to reflect new items

**Error Handling:**
- If any item fails to add, display error message
- Do not partially add items (all or nothing)
- Allow user to retry

**Rationale:** Ensures complete system is purchased together  
**Impact:** Prevents incomplete orders and configuration errors

### BR-013: Mode Switching Behavior

**When user switches between Single Zone ↔ Multi Zone:**
1. Clear all results display
2. Reset room count to default (1 for Single, 2 for Multi)
3. Create new empty rooms with default values
4. Require user to recalculate

**Rationale:** Different modes have incompatible configurations; prevents invalid state  
**Impact:** Ensures clean slate for each mode

### BR-014: Input Validation

**Area:**
- Type: Number
- Range: 0 - 100,000 sq ft
- Default: 500 sq ft

**Ceiling Height:**
- Type: Number
- Range: No explicit limit
- Default: 8 ft
- Validation: If > 8 ft, apply adjustment factor

**Windows:**
- Type: Number
- Range: 0+
- Default: 0

**Doors:**
- Type: Number
- Range: 0+
- Default: 1

**Insulation:**
- Type: Dropdown
- Options: Good, Fair, Poor
- Default: Good

**Line Set Length:**
- Type: Dropdown
- Options: 15, 25, 35, 50, 65, 75, 85, 100 feet
- Default: 15 ft

**Rationale:** Prevents invalid input that would cause calculation errors  
**Impact:** Ensures reliable BTU calculations

---

## Functional Requirements

### FR-001: System Type Selection
**As a** customer  
**I want to** select between Single Zone and Multi Zone  
**So that** I can configure the appropriate type of HVAC system for my needs

**Acceptance Criteria:**
- Radio buttons or dropdown clearly labeled "Single Zone" and "Multi Zone"
- Selection persists throughout session
- Switching modes resets calculator to default state
- UI adapts to show appropriate controls for selected mode

---

### FR-002: Room Configuration (Single Zone)
**As a** customer  
**I want to** enter details for one room  
**So that** I can get a system recommendation for a single space

**Acceptance Criteria:**
- Form displays fields for: Room Name, Area, Ceiling Height, Windows, Doors, Insulation, Line Set Length
- Room Name is optional (defaults to "Living Room" or similar)
- All other fields have sensible defaults
- Form validates numeric inputs
- Add Room button is hidden in Single Zone mode
- Delete Room button is hidden in Single Zone mode

---

### FR-003: Room Configuration (Multi Zone)
**As a** customer  
**I want to** configure 2-5 rooms  
**So that** I can get a system recommendation for multiple spaces served by one outdoor unit

**Acceptance Criteria:**
- Initial state shows 2 rooms
- Each room has: Room Name, Area, Ceiling Height, Windows, Doors, Insulation, Unit Type, Line Set Length
- Add Room button appears when < 5 rooms exist
- Add Room button disabled when 5 rooms exist
- Delete Room button appears on each room card when ≥ 2 rooms exist
- Delete Room button disabled when only 2 rooms remain
- Room count indicator shows "Room 1 of X" format

---

### FR-004: BTU Calculation
**As a** customer  
**I want to** see the calculated BTU requirement for each room  
**So that** I understand the heating/cooling load

**Acceptance Criteria:**
- BTU displayed for each room after clicking "View System"
- Calculation follows BR-004 formula exactly
- Display format: "12000 BTU" or "12,000 BTU"
- Calculation updates immediately when inputs change (requires recalculation)

---

### FR-005: Indoor Unit Recommendation
**As a** customer  
**I want to** see recommended indoor units for each room  
**So that** I know which products to purchase

**Acceptance Criteria:**
- System displays SKU of recommended indoor unit
- Product card shows: Image, Title, SKU, Price, Stock Status
- "View Full Details" link opens product page in new tab with variant pre-selected
- Out of stock items clearly marked
- Warning displayed if calculated BTU exceeds unit capacity by >10%

---

### FR-006: Outdoor Condenser Recommendation
**As a** customer  
**I want to** see the recommended outdoor condenser  
**So that** I can purchase the correct outdoor unit

**Acceptance Criteria:**
- System displays single outdoor unit recommendation
- Product card shows: Image, Title, SKU, Capacity, Price, Stock Status
- For Multi Zone: Display capacity, port count, and load percentage
- Color-coded indicator (green/yellow/orange) shows system load level
- "View Full Details" link opens product page

---

### FR-007: Line Set Selection and Pricing
**As a** customer  
**I want to** select appropriate line set lengths  
**So that** I can purchase the correct refrigerant lines

**Acceptance Criteria:**
- Dropdown shows all available lengths (15-100 ft)
- Each length displays format: "25 ft - $145.00"
- Price loads from API asynchronously
- If API fails, displays length without price (graceful degradation)
- Single Zone: One line set selector
- Multi Zone: One line set selector per room

---

### FR-008: Order Summary Display
**As a** customer  
**I want to** see a complete pricing breakdown  
**So that** I understand the total cost before purchasing

**Acceptance Criteria:**
- Summary box displays after clicking "View System"
- Shows: Indoor Unit(s) subtotal, Outdoor Unit subtotal, Line Set subtotal, Grand Total
- For multi-unit systems, indicates quantity (e.g., "2 units")
- Prices update dynamically as products load from API
- All prices displayed in USD with 2 decimal places

---

### FR-009: Add to Cart
**As a** customer  
**I want to** add all recommended components to cart with one click  
**So that** I can quickly proceed to checkout

**Acceptance Criteria:**
- "Add All to Cart" button appears below order summary
- Button disabled while products are loading
- Button disabled if any component is unavailable
- Clicking button adds all items simultaneously
- Success message displays after successful add
- Button temporarily shows "Adding to Cart..." during process
- If any item fails, show error and allow retry

---

### FR-010: Disclaimer and Safety Notice
**As a** stakeholder  
**I want to** display a disclaimer before users access the calculator  
**So that** we manage liability and set proper expectations

**Acceptance Criteria:**
- Disclaimer displays on initial page load
- Text: "This sizing tool is for preliminary estimates only and does not replace a proper Manual J load calculation. Always verify with a licensed HVAC professional."
- "Accept and Continue" button required to proceed
- Calculator controls hidden until disclaimer accepted
- Disclaimer not shown again during same session

---

### FR-011: Results Reset on Input Change
**As a** customer  
**I want to** results to clear when I modify inputs  
**So that** I don't see stale recommendations

**Acceptance Criteria:**
- Changing any input field clears results display
- "View System" button must be clicked again to recalculate
- Prevents confusion from outdated recommendations
- Provides clear visual indication that recalculation is needed

---

### FR-012: Responsive Design
**As a** customer  
**I want to** use the calculator on mobile, tablet, and desktop  
**So that** I can configure systems from any device

**Acceptance Criteria:**
- Layout adapts to screen sizes 320px - 1920px+
- Touch-friendly controls on mobile devices
- Readable text without zooming
- Buttons sized appropriately for touch targets (minimum 44×44px)
- Forms stack vertically on narrow screens

---

### FR-013: Error Handling and User Feedback
**As a** customer  
**I want to** see helpful error messages when issues occur  
**So that** I understand what went wrong and how to fix it

**Acceptance Criteria:**
- API failures display user-friendly messages
- Out-of-stock items clearly indicated
- Invalid input ranges prevented or flagged
- Add to cart failures provide actionable error messages
- Loading states shown during asynchronous operations

---

## Data Requirements

### Product Catalog Integration
**Source:** Shopify Product Database via API  
**Refresh Rate:** Real-time on each calculation  
**Required Fields:**
- SKU (unique identifier)
- Product Title
- Price (USD)
- Availability (in stock / out of stock)
- Product Image URL
- Product Page URL
- Variant ID (for add to cart)

### Line Set Pricing Data
**Source:** Vercel API endpoints  
**Refresh Rate:** On page load and mode change  
**Required Fields:**
- Length (feet)
- Display text (e.g., "25 ft - $145.00")
- Price (USD)
- Variant ID (for multi-zone)

### Configuration Data
**Source:** JSON configuration file (`hvac-calculator-config-gwin.json`)  
**Contains:**
- Available BTU capacities by zone type
- Indoor unit catalog (SKU, BTU, SEER, unit types)
- Outdoor unit catalog (SKU, capacity, ports, max BTU)
- Product matching rules

---

## Non-Functional Requirements

### NFR-001: Performance
- Calculator must respond to user input within 500ms
- Product API calls must complete within 3 seconds
- Graceful degradation if API timeout occurs
- Page load time < 2 seconds on 3G connection

### NFR-002: Security
- JavaScript source code must be obfuscated in production
- API endpoints must use HTTPS
- No sensitive business logic exposed in client code
- Input sanitization to prevent injection attacks

### NFR-003: Reliability
- Calculator must function with API failures (show $0 for unavailable data)
- No data loss if user refreshes page (acceptable: requires re-entry)
- Consistent calculations across all browsers
- Error logging for debugging failed API calls

### NFR-004: Usability
- First-time users should complete calculation within 3 minutes
- Clear visual hierarchy guides user through workflow
- Accessible to WCAG 2.1 Level AA standards
- Browser compatibility: Chrome, Firefox, Safari, Edge (latest 2 versions)

### NFR-005: Maintainability
- Separate source code (`gwin-calculator-nov13.js`) from production build
- Build process documented and automated (`build-production.ps1`)
- Configuration externalized to JSON file
- Code comments explain business rules

---

## Assumptions and Constraints

### Assumptions
1. Users have basic understanding of room dimensions
2. Users can measure ceiling height, count windows/doors
3. Shopify product catalog remains current and accurate
4. API endpoints remain available and responsive
5. Customers purchasing complete systems (not individual components)

### Constraints
1. Maximum 5 zones per multi-zone system (hardware limitation)
2. Calculations are estimates only (not certified load calculations)
3. Limited to residential applications
4. US market only (BTU measurements, pricing in USD)
5. Requires modern web browser with JavaScript enabled

---

## Success Metrics

### Business Metrics
- **Conversion Rate:** % of calculator uses that result in add-to-cart
- **Average Order Value:** Total system cost from calculator
- **Configuration Accuracy:** % of orders requiring post-sale modifications
- **Customer Satisfaction:** Feedback on ease of use

### Technical Metrics
- **API Success Rate:** > 99% of product lookups succeed
- **Calculation Accuracy:** 100% match to documented formulas
- **Page Load Time:** < 2 seconds on average
- **Error Rate:** < 1% of user sessions encounter errors

---

## Risks and Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| API endpoint failure | High | Medium | Graceful degradation, fallback to $0 pricing |
| Product catalog out of sync | High | Low | Regular automated sync checks |
| Incorrect BTU calculations | Critical | Low | Automated testing of formula, code review |
| Customer misuse (incorrect measurements) | Medium | High | Clear instructions, disclaimer, professional verification recommendation |
| Browser compatibility issues | Medium | Low | Cross-browser testing, progressive enhancement |

---

## Appendix A: Calculation Examples

### Example 1: Single Zone - Small Bedroom
**Inputs:**
- Area: 300 sq ft
- Ceiling Height: 8 ft
- Windows: 2
- Doors: 1
- Insulation: Good

**Calculation:**
```
Base BTU = 300 × 25 = 7,500 BTU
Ceiling Adjustment = 0 (height = 8 ft)
Insulation Factor = 0
Window BTU = 2 × 1,500 = 3,000 BTU
Door BTU = 1 × 300 = 300 BTU
Total = 7,500 + 0 + 0 + 3,000 + 300 = 10,800 BTU
```

**Recommendation:** 12,000 BTU indoor unit (GAMAHT12HP23V1EH)

---

### Example 2: Multi Zone - Three Rooms
**Room 1 (Living Room):**
- 500 sq ft, 10 ft ceiling, 4 windows, 2 doors, Fair insulation
- BTU = (500 × 25) + (2 × 1.6 × 500) + (3 × 500) + (4 × 1,500) + (2 × 300) = 21,600 BTU
- Recommendation: 24,000 BTU unit

**Room 2 (Bedroom):**
- 300 sq ft, 8 ft ceiling, 2 windows, 1 door, Good insulation
- BTU = (300 × 25) + 0 + 0 + (2 × 1,500) + (1 × 300) = 10,800 BTU
- Recommendation: 12,000 BTU unit

**Room 3 (Office):**
- 200 sq ft, 8 ft ceiling, 1 window, 1 door, Good insulation
- BTU = (200 × 25) + 0 + 0 + (1 × 1,500) + (1 × 300) = 6,800 BTU
- Recommendation: 7,000 BTU unit

**Total Indoor BTU:** 24,000 + 12,000 + 7,000 = 43,000 BTU  
**Room Count:** 3

**Outdoor Unit Selection:**
- GASUM18HPMULO: Max 24k BTU, 2 ports ❌ (insufficient capacity and ports)
- GASUM24HPMULO: Max 30k BTU, 3 ports ❌ (insufficient capacity)
- GASUM36HPMULO: Max 42k BTU, 4 ports ❌ (43k > 42k max)
- GASUM42HPMULO: Max 48k BTU, 5 ports ✅ (43k ≤ 48k, 3 rooms ≤ 5 ports)

**Recommendation:** GASUM42HPMULO (42k nominal, 48k max, 5 ports)  
**Load Status:** Green (43,000 / 42,000 = 102% - acceptable)

---

## Appendix B: API Response Formats

### Product Lookup Response
```json
{
  "success": true,
  "product": {
    "id": "gid://shopify/Product/1234567890",
    "title": "GWIN Single Wall Mount Air Handler SEER25",
    "handle": "gamaht12hp23v1eh",
    "variantId": "gid://shopify/ProductVariant/9876543210",
    "sku": "GAMAHT12HP23V1EH",
    "price": "441.37",
    "availableForSale": true,
    "inStock": true,
    "productUrl": "https://rocking-p-ranch.myshopify.com/products/gamaht12hp23v1eh",
    "image": {
      "url": "https://cdn.shopify.com/.../image.jpg",
      "alt": "12000 BTU Air Handler"
    }
  }
}
```

### Line Set Pricing Response (Single Zone)
```json
{
  "singleZone": {
    "variants": [
      { "title": "15 feet", "value": "15 feet - $125.00", "price": "125.00", "variantId": "gid://shopify/ProductVariant/..." },
      { "title": "25 feet", "value": "25 feet - $145.00", "price": "145.00", "variantId": "gid://shopify/ProductVariant/..." }
    ]
  }
}
```

### Multi-Zone Linesets Response
```json
{
  "success": true,
  "multiZone": {
    "dropdownOptions": [
      { "label": "15 ft", "displayText": "15 ft - $135.00", "price": "135.00", "variantId": "..." }
    ],
    "products": [
      {
        "btuRange": "7k-9k",
        "pipeSize": "1/4 x 3/8",
        "productId": "gid://shopify/Product/...",
        "variants": [
          { "label": "15 ft", "displayText": "15 ft - $135.00", "price": "135.00", "variantId": "..." }
        ]
      }
    ]
  }
}
```

---

## Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | December 2, 2025 | System Documentation | Initial BRD based on reverse-engineered requirements |

**Approval:**
- [ ] Business Stakeholder
- [ ] Technical Lead
- [ ] Product Owner

**Next Review Date:** TBD
