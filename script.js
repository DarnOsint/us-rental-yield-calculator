/**
 * US Rental Yield Calculator
 * Author: DarnOsint | MIT License
 */

'use strict';

/* ============================================================
   STATE PROPERTY TAX RATES (effective average, %)
   Sources: Tax Foundation / ATTOM Data 2023-2024
   ============================================================ */
const STATE_TAX_RATES = {
  AL: { rate: 0.41, name: 'Alabama' },
  AK: { rate: 1.04, name: 'Alaska' },
  AZ: { rate: 0.63, name: 'Arizona' },
  AR: { rate: 0.61, name: 'Arkansas' },
  CA: { rate: 0.71, name: 'California' },
  CO: { rate: 0.51, name: 'Colorado' },
  CT: { rate: 1.79, name: 'Connecticut' },
  DE: { rate: 0.57, name: 'Delaware' },
  FL: { rate: 0.89, name: 'Florida' },
  GA: { rate: 0.92, name: 'Georgia' },
  HI: { rate: 0.28, name: 'Hawaii' },
  ID: { rate: 0.69, name: 'Idaho' },
  IL: { rate: 2.05, name: 'Illinois' },
  IN: { rate: 0.85, name: 'Indiana' },
  IA: { rate: 1.57, name: 'Iowa' },
  KS: { rate: 1.41, name: 'Kansas' },
  KY: { rate: 0.86, name: 'Kentucky' },
  LA: { rate: 0.55, name: 'Louisiana' },
  ME: { rate: 1.09, name: 'Maine' },
  MD: { rate: 1.09, name: 'Maryland' },
  MA: { rate: 1.20, name: 'Massachusetts' },
  MI: { rate: 1.54, name: 'Michigan' },
  MN: { rate: 1.12, name: 'Minnesota' },
  MS: { rate: 0.65, name: 'Mississippi' },
  MO: { rate: 0.97, name: 'Missouri' },
  MT: { rate: 0.84, name: 'Montana' },
  NE: { rate: 1.73, name: 'Nebraska' },
  NV: { rate: 0.60, name: 'Nevada' },
  NH: { rate: 2.18, name: 'New Hampshire' },
  NJ: { rate: 2.23, name: 'New Jersey' },
  NM: { rate: 0.80, name: 'New Mexico' },
  NY: { rate: 1.72, name: 'New York' },
  NC: { rate: 0.84, name: 'North Carolina' },
  ND: { rate: 0.98, name: 'North Dakota' },
  OH: { rate: 1.53, name: 'Ohio' },
  OK: { rate: 0.90, name: 'Oklahoma' },
  OR: { rate: 0.97, name: 'Oregon' },
  PA: { rate: 1.58, name: 'Pennsylvania' },
  RI: { rate: 1.63, name: 'Rhode Island' },
  SC: { rate: 0.57, name: 'South Carolina' },
  SD: { rate: 1.31, name: 'South Dakota' },
  TN: { rate: 0.71, name: 'Tennessee' },
  TX: { rate: 1.60, name: 'Texas' },
  UT: { rate: 0.63, name: 'Utah' },
  VT: { rate: 1.90, name: 'Vermont' },
  VA: { rate: 0.82, name: 'Virginia' },
  WA: { rate: 0.98, name: 'Washington' },
  WV: { rate: 0.58, name: 'West Virginia' },
  WI: { rate: 1.85, name: 'Wisconsin' },
  WY: { rate: 0.61, name: 'Wyoming' }
};

/* ============================================================
   HELPERS
   ============================================================ */
function getVal(id) {
  const el = document.getElementById(id);
  return el ? parseFloat(el.value) || 0 : 0;
}

function getStr(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}

function fmt(n, decimals = 2) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function fmtUSD(n) {
  if (isNaN(n)) return '—';
  const abs = Math.abs(n);
  const prefix = n < 0 ? '-$' : '$';
  return prefix + abs.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtPct(n, decimals = 2) {
  if (isNaN(n)) return '—';
  return fmt(n, decimals) + '%';
}

function pctColor(value, thresholds) {
  // thresholds: [bad_max, ok_max, good_max] — above good_max = great
  if (value < thresholds[0]) return 'negative';
  if (value < thresholds[1]) return 'neutral';
  if (value < thresholds[2]) return 'positive';
  return 'positive';
}

/* ============================================================
   MORTGAGE CALCULATOR
   Monthly principal & interest payment.
   ============================================================ */
function calcMortgage(principal, annualRatePct, termYears) {
  if (annualRatePct === 0) return principal / (termYears * 12);
  const r = (annualRatePct / 100) / 12;
  const n = termYears * 12;
  return principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/* ============================================================
   MAIN CALCULATION
   ============================================================ */
function calculate() {
  const purchasePrice  = getVal('purchasePrice');
  const monthlyRent    = getVal('monthlyRent');
  const propTaxRate    = getVal('propTaxRate');     // %
  const hoaFees        = getVal('hoaFees');          // $/month
  const mgmtRate       = getVal('mgmtRate');         // % of gross rent
  const insurance      = getVal('insurance');        // $/yr
  const maintRate      = getVal('maintRate');        // % of property value
  const vacancyRate    = getVal('vacancyRate');      // % of gross rent
  const capexRate      = getVal('capexRate');        // % of gross rent
  const downPaymentPct = getVal('downPayment');      // %
  const interestRate   = getVal('interestRate');     // %
  const loanTerm       = getVal('loanTerm');         // years
  const closingCosts   = getVal('closingCosts');     // $
  const marginalRate   = getVal('marginalRate');     // % tax bracket
  const landValuePct   = getVal('landValue');        // % of purchase price

  if (purchasePrice <= 0 || monthlyRent <= 0) {
    alert('Please enter a valid purchase price and monthly rent.');
    return;
  }

  /* ---- Income ---- */
  const annualGrossRent   = monthlyRent * 12;
  const vacancyLoss       = annualGrossRent * (vacancyRate / 100);
  const effectiveGrossInc = annualGrossRent - vacancyLoss;

  /* ---- Expenses ---- */
  const propTaxAnnual  = purchasePrice * (propTaxRate / 100);
  const hoaAnnual      = hoaFees * 12;
  const mgmtAnnual     = annualGrossRent * (mgmtRate / 100);
  const maintAnnual    = purchasePrice * (maintRate / 100);
  const capexAnnual    = annualGrossRent * (capexRate / 100);
  // Insurance already annual from input

  const totalOpEx = propTaxAnnual + hoaAnnual + mgmtAnnual + insurance + maintAnnual + capexAnnual;

  /* ---- NOI (Net Operating Income) ---- */
  const noi = effectiveGrossInc - totalOpEx;

  /* ---- Yields & Cap Rate ---- */
  const grossYield = (annualGrossRent / purchasePrice) * 100;
  const netYield   = (noi / purchasePrice) * 100;
  const capRate    = netYield; // same for unlevered

  /* ---- GRM ---- */
  const grm = purchasePrice / annualGrossRent;

  /* ---- 1% Rule ---- */
  const onePercent = purchasePrice * 0.01;
  const onePercentRatio = (monthlyRent / onePercent) * 100;
  const onePercentPass  = monthlyRent >= onePercent;

  /* ---- Financing ---- */
  const downPaymentAmt = purchasePrice * (downPaymentPct / 100);
  const loanAmount     = purchasePrice - downPaymentAmt;
  const monthlyMortgage = loanAmount > 0 ? calcMortgage(loanAmount, interestRate, loanTerm) : 0;
  const annualMortgage  = monthlyMortgage * 12;

  /* ---- Cash Flow ---- */
  const monthlyNOI         = noi / 12;
  const monthlyPostMortgage = monthlyNOI - monthlyMortgage;
  const annualCashFlow      = monthlyPostMortgage * 12;

  /* ---- Cash-on-Cash Return ---- */
  const totalCashInvested = downPaymentAmt + closingCosts;
  const cocReturn = totalCashInvested > 0 ? (annualCashFlow / totalCashInvested) * 100 : 0;

  /* ---- Depreciation Tax Benefit ---- */
  const depreciableBase = purchasePrice * (1 - landValuePct / 100);
  const annualDeprDeduction = depreciableBase / 27.5;
  const deprTaxBenefit = annualDeprDeduction * (marginalRate / 100);

  /* ============================================================
     RENDER RESULTS
     ============================================================ */

  // --- 1% Rule Banner ---
  const ruleBanner = document.getElementById('ruleBanner');
  const ruleIcon   = document.getElementById('ruleIcon');
  const ruleDesc   = document.getElementById('ruleDesc');
  const ruleRatio  = document.getElementById('ruleRatio');

  ruleBanner.className = 'rule-banner ' + (onePercentPass ? 'pass' : 'fail');
  ruleIcon.textContent = onePercentPass ? '✅' : '❌';
  ruleDesc.textContent = onePercentPass
    ? `PASS — Monthly rent $${fmt(monthlyRent, 0)} meets or exceeds 1% of purchase price ($${fmt(onePercent, 0)}).`
    : `FAIL — Monthly rent $${fmt(monthlyRent, 0)} is below 1% threshold ($${fmt(onePercent, 0)}).`;
  ruleRatio.textContent = fmt(onePercentRatio, 1) + '% of 1%';

  // --- Key Metrics ---
  setMetric('grossYield',     fmtPct(grossYield),        grossYield < 5 ? 'negative' : grossYield >= 7 ? 'positive' : 'neutral');
  setMetric('netYield',       fmtPct(netYield),          netYield   < 4 ? 'negative' : netYield   >= 6 ? 'positive' : 'neutral');
  setMetric('capRate',        fmtPct(capRate),           capRate    < 4 ? 'negative' : capRate    >= 6 ? 'positive' : 'neutral');
  setMetric('cocReturn',      fmtPct(cocReturn),         cocReturn  < 4 ? 'negative' : cocReturn  >= 8 ? 'positive' : 'neutral');
  setMetric('noi',            fmtUSD(noi),               noi < 0 ? 'negative' : 'positive');
  setMetric('grm',            fmt(grm, 1),               grm > 16 ? 'negative' : grm < 8 ? 'positive' : 'neutral');
  setMetric('cfPreMortgage',  fmtUSD(monthlyNOI),        monthlyNOI  < 0 ? 'negative' : 'positive');
  setMetric('cfPostMortgage', fmtUSD(monthlyPostMortgage), monthlyPostMortgage < 0 ? 'negative' : 'positive');
  setMetric('mortgagePayment', fmtUSD(monthlyMortgage),  'neutral');
  setMetric('deprBenefit',    fmtUSD(deprTaxBenefit),    'positive');

  // --- Expense Breakdown Table ---
  const rows = [
    ['Property Taxes',    propTaxAnnual,  annualGrossRent],
    ['HOA Fees',          hoaAnnual,      annualGrossRent],
    ['Property Mgmt',     mgmtAnnual,     annualGrossRent],
    ['Insurance',         insurance,      annualGrossRent],
    ['Maintenance',       maintAnnual,    annualGrossRent],
    ['Vacancy Loss',      vacancyLoss,    annualGrossRent],
    ['CapEx Reserve',     capexAnnual,    annualGrossRent],
  ];

  const tbody = document.getElementById('breakdownBody');
  tbody.innerHTML = rows.map(([label, annual, base]) => {
    const monthly = annual / 12;
    const pct = base > 0 ? (annual / base) * 100 : 0;
    return `<tr>
      <td>${label}</td>
      <td>${fmtUSD(annual)}</td>
      <td>${fmtUSD(monthly)}</td>
      <td>${fmtPct(pct, 1)}</td>
    </tr>`;
  }).join('');

  const tfoot = document.getElementById('breakdownFoot');
  tfoot.innerHTML = `<tr>
    <td>Total Operating Expenses</td>
    <td>${fmtUSD(totalOpEx)}</td>
    <td>${fmtUSD(totalOpEx / 12)}</td>
    <td>${fmtPct(annualGrossRent > 0 ? (totalOpEx / annualGrossRent) * 100 : 0, 1)}</td>
  </tr>`;

  // --- Income & Return Summary Table ---
  const summaryRows = [
    ['Gross Rental Income (annual)',   fmtUSD(annualGrossRent)],
    ['Vacancy Loss',                   `(${fmtUSD(vacancyLoss)})`],
    ['Effective Gross Income',         fmtUSD(effectiveGrossInc)],
    ['Total Operating Expenses',       `(${fmtUSD(totalOpEx)})`],
    ['Net Operating Income (NOI)',     fmtUSD(noi)],
    ['Annual Debt Service (mortgage)', `(${fmtUSD(annualMortgage)})`],
    ['Annual Pre-Tax Cash Flow',       fmtUSD(annualCashFlow)],
    ['Depreciation Deduction/yr',      fmtUSD(annualDeprDeduction)],
    ['Depreciation Tax Benefit/yr',    fmtUSD(deprTaxBenefit)],
    null, // divider
    ['Down Payment',                   fmtUSD(downPaymentAmt)],
    ['Closing Costs',                  fmtUSD(closingCosts)],
    ['Total Cash Invested',            fmtUSD(totalCashInvested)],
    ['Loan Amount',                    fmtUSD(loanAmount)],
    ['Monthly Mortgage (P&I)',         fmtUSD(monthlyMortgage)],
  ];

  const summaryBody = document.getElementById('summaryBody');
  summaryBody.innerHTML = summaryRows.map((row, i) => {
    if (!row) return `<tr class="divider"><td colspan="2"></td></tr>`;
    return `<tr${i === 6 || i === 8 ? ' style="font-weight:700;color:#f1f5f9"' : ''}>
      <td>${row[0]}</td>
      <td>${row[1]}</td>
    </tr>`;
  }).join('');

  // --- Down payment note ---
  document.getElementById('downPaymentDollar').textContent =
    `= ${fmtUSD(downPaymentAmt)} cash down`;

  // Scroll results into view on mobile
  if (window.innerWidth < 900) {
    document.getElementById('resultsPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function setMetric(id, value, colorClass) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = value;
  el.className = 'metric-value' + (el.dataset.md !== undefined ? ' metric-value-md' : '') +
    (colorClass ? ' ' + colorClass : '');
}

/* ============================================================
   STATE CHANGE — auto-fill property tax rate
   ============================================================ */
function onStateChange() {
  const code = getStr('stateSelect');
  const data = STATE_TAX_RATES[code];
  if (!data) return;
  const taxInput = document.getElementById('propTaxRate');
  taxInput.value = data.rate.toFixed(2);
  document.getElementById('propTaxNote').textContent =
    `${data.name} state average: ${data.rate.toFixed(2)}%`;
}

/* ============================================================
   PROPERTY TYPE CHANGE — show/hide HOA
   ============================================================ */
function onPropertyTypeChange() {
  const type = getStr('propertyType');
  const hoaGroup = document.getElementById('hoaGroup');
  // Show HOA for condos, optionally hide for SFR/multi
  hoaGroup.style.display = type === 'sfr' ? '' : '';
}

/* ============================================================
   DOWN PAYMENT LIVE UPDATE
   ============================================================ */
function onDownPaymentChange() {
  const price = getVal('purchasePrice');
  const pct   = getVal('downPayment');
  const dollar = price * (pct / 100);
  document.getElementById('downPaymentDollar').textContent =
    `= ${fmtUSD(dollar)} cash down`;
}

/* ============================================================
   DONATE BANNER CLOSE
   ============================================================ */
document.getElementById('closeBanner').addEventListener('click', () => {
  const banner = document.getElementById('donateBanner');
  banner.style.transition = 'opacity 0.3s ease, max-height 0.4s ease';
  banner.style.opacity = '0';
  banner.style.maxHeight = '0';
  banner.style.overflow = 'hidden';
  setTimeout(() => { banner.style.display = 'none'; }, 400);
});

/* ============================================================
   EVENT LISTENERS
   ============================================================ */
document.getElementById('calculateBtn').addEventListener('click', calculate);
document.getElementById('stateSelect').addEventListener('change', onStateChange);
document.getElementById('propertyType').addEventListener('change', onPropertyTypeChange);
document.getElementById('downPayment').addEventListener('input', onDownPaymentChange);
document.getElementById('purchasePrice').addEventListener('input', onDownPaymentChange);

// Allow Enter key to trigger calculation from any input
document.querySelectorAll('input, select').forEach(el => {
  el.addEventListener('keydown', e => {
    if (e.key === 'Enter') calculate();
  });
});

// --- Set metric-value-md data attribute so setMetric knows the class ---
['noi','grm','cfPreMortgage','cfPostMortgage','mortgagePayment','deprBenefit'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.dataset.md = '1';
});

/* ============================================================
   INIT — run calculation on page load with defaults
   ============================================================ */
(function init() {
  onStateChange();
  onDownPaymentChange();
  calculate();
})();
