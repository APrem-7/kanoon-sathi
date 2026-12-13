import assert from 'node:assert/strict';
import {
  calculateDelhiDuty,
  calculateTelanganaDuty,
  getTamilNaduRows,
  calculateTamilNaduDuty,
  calculateTamilNaduByRuleId,
  getUPRules,
  getUPLiveCalculatorExamples,
  getUPLiveLeaseExamples,
  calculateUPByRuleId,
  calculateUPDuty,
  getWBRules,
  getWBExpectedExamples,
  calculateWBDuty,
  calculateWBUserCharge,
  getAPScheduleMeta,
  getAPCategories,
  getAPDocumentsByCategory,
  getAPPortalQuotes,
  calculateAPDuty,
  getUttarakhandScheduleMeta,
  getUttarakhandInstruments,
  getUttarakhandServices,
  getUttarakhandExamples,
  calculateUttarakhandDuty,
  getRajasthanScheduleMeta,
  getRajasthanBuyerCategories,
  getRajasthanEntriesByCategory,
  calculateRajasthanDuty,
  getPunjabScheduleMeta,
  getPunjabDeeds,
  calculatePunjabDuty,
} from './stampDuty.js';

// Existing Delhi tests (updated to match current return shape)
const delhiWoman = calculateDelhiDuty(5_000_000, 5_500_000, 'woman');
assert.equal(delhiWoman.assessableValue, 5_500_000);
assert.equal(delhiWoman.rate, 0.04);
assert.equal(delhiWoman.stampDuty, 220_000);
assert.equal(delhiWoman.registrationFee, 55_100);
assert.equal(delhiWoman.total, 275_100);
assert.equal(calculateDelhiDuty(5_000_000, 0, 'joint').total, 350_100);

// Existing Telangana sanity check
const tgSale = calculateTelanganaDuty(5_000_000, 0, 'Sale', 'Sale Deed (in Gram Panchayath)');
assert.ok(tgSale && tgSale.total > 0);

// 1. Verify all 31 unique Tamil Nadu rules are imported
const tnRows = getTamilNaduRows();
assert.equal(tnRows.length, 31);
assert.equal(new Set(tnRows.map(r => r.rule_id)).size, 31);

// 2. Worked acceptance cases from prompt & Try examples
// Sale at ₹50,00,000
const tnSale = calculateTamilNaduDuty('Conveyance (Sale)', 'Sale deed', { marketValue: 5_000_000 });
assert.equal(tnSale.ok, true);
assert.equal(tnSale.stampDuty, 350_000);
assert.equal(tnSale.registrationFee, 100_000);
assert.equal(tnSale.total, 450_000);

// Simple mortgage on ₹1,00,00,000
const tnMortgage = calculateTamilNaduDuty('Simple mortgage', 'Simple mortgage', { loanAmount: 10_000_000 });
assert.equal(tnMortgage.ok, true);
assert.equal(tnMortgage.stampDuty, 50_000);
assert.equal(tnMortgage.registrationFee, 15_000);
assert.equal(tnMortgage.total, 65_000);

// Exchange (40L and 55L -> basis 55L)
const tnExchange = calculateTamilNaduDuty('Exchange', 'Exchange of properties', {
  propertyValue1: 4_000_000,
  propertyValue2: 5_500_000,
});
assert.equal(tnExchange.basisAmount, 5_500_000);
assert.equal(tnExchange.stampDuty, 385_000);
assert.equal(tnExchange.registrationFee, 110_000);
assert.equal(tnExchange.total, 495_000);

// Family partition with shares of ₹60,00,000 and ₹5,00,000
const tnPartFamily = calculateTamilNaduDuty('Partition', 'Among family members', {
  shares: [6_000_000, 500_000],
});
assert.equal(tnPartFamily.ok, true);
assert.equal(tnPartFamily.stampDuty, 45_000);
assert.equal(tnPartFamily.registrationFee, 15_000);
assert.equal(tnPartFamily.total, 60_000);

// Agreement to sale: without possession vs with possession
const tnAgrNo = calculateTamilNaduDuty('Agreement to sale', '', {
  possessionGiven: 'no',
  advance: 100_000,
});
assert.equal(tnAgrNo.ruleId, 'agreement_advance');
assert.equal(tnAgrNo.stampDuty, 200);
assert.equal(tnAgrNo.registrationFee, 1_000);
assert.equal(tnAgrNo.total, 1_200);

const tnAgrYes = calculateTamilNaduDuty('Agreement to sale', '', {
  possessionGiven: 'yes',
  consideration: 3_000_000,
});
assert.equal(tnAgrYes.ruleId, 'agreement_possession');
assert.equal(tnAgrYes.stampDuty, 200);
assert.equal(tnAgrYes.registrationFee, 30_000);
assert.equal(tnAgrYes.total, 30_200);

// Partnership capital of ₹500 and ₹501
const tnPart500 = calculateTamilNaduDuty('Partnership deed', '', { capitalInvested: 500 });
assert.equal(tnPart500.ruleId, 'partnership_low');
assert.equal(tnPart500.stampDuty, 50);
assert.equal(tnPart500.registrationFee, 5);

const tnPart501 = calculateTamilNaduDuty('Partnership deed', '', { capitalInvested: 501 });
assert.equal(tnPart501.ruleId, 'partnership_high');
assert.equal(tnPart501.stampDuty, 1_000);
assert.equal(tnPart501.registrationFee, 5);

// Lease terms: < 30, === 30, === 99, > 99, perpetual
const tnLease29 = calculateTamilNaduDuty('Lease', '', { leaseTotal: 1_000_000, leaseYears: 29, perpetual: false });
assert.equal(tnLease29.ruleId, 'lease_short');
assert.equal(tnLease29.stampDuty, 10_000);
assert.equal(tnLease29.registrationFee, 10_000);

const tnLease30 = calculateTamilNaduDuty('Lease', '', { leaseTotal: 1_000_000, leaseYears: 30, perpetual: false });
assert.equal(tnLease30.ruleId, 'lease_medium');
assert.equal(tnLease30.stampDuty, 40_000);

const tnLease99 = calculateTamilNaduDuty('Lease', '', { leaseTotal: 1_000_000, leaseYears: 99, perpetual: false });
assert.equal(tnLease99.ruleId, 'lease_medium');
assert.equal(tnLease99.stampDuty, 40_000);

const tnLease100 = calculateTamilNaduDuty('Lease', '', { leaseTotal: 5_000_000, leaseYears: 100, perpetual: false });
assert.equal(tnLease100.ruleId, 'lease_long');
assert.equal(tnLease100.stampDuty, 350_000);
assert.equal(tnLease100.registrationFee, 40_000); // capped at 40,000

const tnLeasePerp = calculateTamilNaduDuty('Lease', '', { leaseTotal: 5_000_000, leaseYears: '', perpetual: true });
assert.equal(tnLeasePerp.ruleId, 'lease_long');
assert.equal(tnLeasePerp.stampDuty, 350_000);

// Trust branches
const tnTrustCorpus = calculateTamilNaduDuty('Declaration of Trust', '', { propertyInvolved: 'no', corpus: 500_000 });
assert.equal(tnTrustCorpus.ruleId, 'trust_corpus');
assert.equal(tnTrustCorpus.stampDuty, 1_000);
assert.equal(tnTrustCorpus.registrationFee, 5_000);

const tnTrustProp = calculateTamilNaduDuty('Declaration of Trust', '', { propertyInvolved: 'yes', marketValue: 5_000_000 });
assert.equal(tnTrustProp.ruleId, 'trust_property');
assert.equal(tnTrustProp.stampDuty, 350_000);
assert.equal(tnTrustProp.registrationFee, 100_000);
assert.equal(tnTrustProp.total, 450_000);

// Sale certificate filing at ₹10,00,000
const tnCertFiling = calculateTamilNaduDuty('Sale certificate', 'Sale certificate filing', { auctionPrice: 1_000_000 });
assert.equal(tnCertFiling.stampDuty, null);
assert.equal(tnCertFiling.duty.displayText, 'Stamp duty unspecified in source');
assert.equal(tnCertFiling.registrationFee, 30_000);
assert.equal(tnCertFiling.total, null);

// Receipt
const tnReceipt = calculateTamilNaduDuty('Receipt', 'Receipt', {});
assert.equal(tnReceipt.stampDuty, 1);
assert.equal(tnReceipt.registrationFee, 200);
assert.equal(tnReceipt.total, 201);

// 3. Exercise every single one of the 31 imported rules
const sampleInputs = {
  marketValue: 1_000_000,
  propertyValue1: 1_000_000,
  propertyValue2: 2_000_000,
  loanAmount: 1_000_000,
  advance: 100_000,
  consideration: 1_000_000,
  proposedCost: 1_000_000,
  constructionValue: 1_500_000,
  agreementConsideration: 1_200_000,
  shares: [1_000_000, 500_000],
  separatedShares: 1_000_000,
  capitalInvested: 500,
  leaseTotal: 1_000_000,
  corpus: 500_000,
  auctionPrice: 1_000_000,
};

for (const row of tnRows) {
  const res = calculateTamilNaduByRuleId(row.rule_id, sampleInputs);
  assert.equal(res.ok, true, `Rule ${row.rule_id} failed: ${res.error}`);
  assert.equal(res.ruleId, row.rule_id);
}

// 4. Input validation: preserve valid 0, reject negative & non-numeric
const zeroSale = calculateTamilNaduDuty('Conveyance (Sale)', 'Sale deed', { marketValue: '0' });
assert.equal(zeroSale.ok, true);
assert.equal(zeroSale.total, 0);

const negSale = calculateTamilNaduDuty('Conveyance (Sale)', 'Sale deed', { marketValue: '-100' });
assert.equal(negSale.ok, false);

const badSale = calculateTamilNaduDuty('Conveyance (Sale)', 'Sale deed', { marketValue: 'abc' });
assert.equal(badSale.ok, false);

const blankSale = calculateTamilNaduDuty('Conveyance (Sale)', 'Sale deed', { marketValue: '' });
assert.equal(blankSale.ok, false);

// ─── Uttar Pradesh Tests ─────────────────────────────────────────────────────

const upRules = getUPRules();
assert.ok(upRules.length >= 20);
for (const r of upRules) {
  assert.ok(r.source_url && r.source_url.startsWith('https://igrsup.gov.in/'), `UP rule ${r.rule_id} must have igrsup.gov.in source_url`);
}

// All 20 Live calculator examples from UP_Stamp_Duty.xlsx
const liveExamples = getUPLiveCalculatorExamples();
assert.equal(liveExamples.length, 20);
for (const ex of liveExamples) {
  const res = calculateUPByRuleId(ex.rule_id, {
    transactionValue: ex.transaction,
    marketValue: ex.marketValue,
    propertyValue1: ex.transaction,
    propertyValue2: ex.marketValue,
    consideration: ex.transaction,
    loanAmount: ex.transaction,
    womanBuyer: ex.womanBuyer,
    inDevelopmentArea: ex.inDevelopmentArea,
  });
  assert.equal(res.ok, true, `Live example ${ex.document} (woman=${ex.womanBuyer}) failed: ${res.error}`);
  assert.equal(res.stampDuty, ex.stampDuty, `Stamp duty mismatch for ${ex.document} (woman=${ex.womanBuyer})`);
  assert.equal(res.registrationFee, ex.registrationFee, `Reg fee mismatch for ${ex.document} (woman=${ex.womanBuyer})`);
  assert.equal(res.total, ex.stampDuty + ex.registrationFee);
}

// Live lease examples (6 recorded portal cases)
const liveLeaseExamples = getUPLiveLeaseExamples();
assert.equal(liveLeaseExamples.length, 6);
for (const ex of liveLeaseExamples) {
  assert.equal(ex.stampDuty + ex.registrationFee, ex.total);
}

// Statutory <= 30 yr lease calculation & unverified registration fee check
const upLease5 = calculateUPByRuleId('up_lease_up_to_30', {
  leaseYears: 5,
  monthlyRent: 10000,
  premium: 0,
  isBuildingOrFlat: true,
});
assert.equal(upLease5.ok, true);
assert.equal(upLease5.stampDuty, 12000 > 10000 ? 10000 : 12000); // capped at ₹10,000 under Art. 35(c)(i) 2nd proviso
assert.equal(upLease5.registrationFee, null);
assert.equal(upLease5.registrationFeeDisplay, 'Official rate needs verification');
assert.equal(upLease5.total, null);

// Family Gift GO (08.01.2026) & Family Partition GO (04.09.2025)
const upFamilyGift = calculateUPDuty('Gift Deed', 'Qualifying Family Gift (GO 08.01.2026)', {
  transactionValue: 5_000_000,
  marketValue: 5_000_000,
});
assert.equal(upFamilyGift.stampDuty, 5_000);
assert.equal(upFamilyGift.registrationFee, 50_000);
assert.equal(upFamilyGift.total, 55_000);

const upFamilyPart = calculateUPDuty('Partition Deed', 'Qualifying Ancestral Family Partition (GO 04.09.2025)', {
  separatedShares: 2_000_000,
});
assert.equal(upFamilyPart.stampDuty, 5_000);
assert.equal(upFamilyPart.registrationFeeDisplay, 'Official rate needs verification');
assert.equal(upFamilyPart.total, null);

// Development area (+2%) and Ex-serviceman exemption (first ₹20L exempt)
const upDevSale = calculateUPDuty('Sale Deed (Conveyance)', 'Immovable Property', {
  transactionValue: 5_000_000,
  marketValue: 5_000_000,
  inDevelopmentArea: true,
  buyerCategory: 'standard',
});
assert.equal(upDevSale.stampDuty, 350_000);
assert.equal(upDevSale.registrationFee, 50_000);

const upExServ = calculateUPDuty('Sale Deed (Conveyance)', 'Immovable Property', {
  transactionValue: 5_000_000,
  marketValue: 5_000_000,
  inDevelopmentArea: false,
  buyerCategory: 'ex_serviceman',
});
assert.equal(upExServ.stampDuty, 150_000); // 5% on (50L - 20L) = 1.5L

// ─── West Bengal Tests ───────────────────────────────────────────────────────

const wbRules = getWBRules();
assert.equal(wbRules.length, 47);
assert.equal(new Set(wbRules.map(r => r.rule_id)).size, 47);

const wbExpected = getWBExpectedExamples();
assert.equal(wbExpected.length, 13);

const wbExampleRuns = [
  calculateWBDuty('Conveyance (Sale)', 'Sale deed (Article 23)', { areaClass: 'rural', marketValue: 5_000_000 }),
  calculateWBDuty('Conveyance (Sale)', 'Sale deed (Article 23)', { areaClass: 'urban', marketValue: 5_000_000 }),
  calculateWBDuty('Conveyance (Sale)', 'Sale deed (Article 23)', { areaClass: 'rural', marketValue: 10_000_000 }),
  calculateWBDuty('Conveyance (Sale)', 'Sale deed (Article 23)', { areaClass: 'rural', marketValue: 10_001_000 }),
  calculateWBDuty('Gift', 'Gift deed (Article 33)', { isFamilyMember: true, marketValue: 2_000_000 }),
  calculateWBDuty('Affidavit', 'Ordinary chargeable affidavit (Article 4)', {}),
  calculateWBDuty('Agreement', 'Developer agreement (Article 5(f))', { marketValue: 6_000_000 }),
  calculateWBDuty('Agreement', 'Developer agreement (Article 5(f))', { marketValue: 6_000_001 }),
  calculateWBDuty('Power of attorney', 'Developer POA (Article 48(g))', { priorDutyPaid: true, marketValue: 10_000_000 }),
  calculateWBDuty('Partnership', 'Partnership deed (Article 46)', { capitalInvested: 501 }),
  calculateWBDuty('Mortgage', 'Without possession (Article 40(b))', { securedAmount: 501 }),
  calculateWBDuty('Further charge', 'Without possession (Article 32(b)(ii))', { securedAmount: 6_000_000 }),
  calculateWBDuty('Partition', 'Partition deed (Article 45)', { separatedShares: 800_000 }),
];

wbExpected.forEach((exp, idx) => {
  const actual = wbExampleRuns[idx];
  assert.equal(actual.ok, true, `WB expected example #${idx + 1} (${exp.document}) failed: ${actual.error}`);
  assert.equal(actual.stampDuty, exp.stamp_duty, `WB stamp duty mismatch for #${idx + 1} ${exp.document}`);
  assert.equal(actual.registrationFee, exp.registration_fee, `WB reg fee mismatch for #${idx + 1} ${exp.document}`);
  assert.equal(actual.total, exp.total, `WB total mismatch for #${idx + 1} ${exp.document}`);
});

// Additional WB boundary & condition checks
assert.equal(calculateWBDuty('Partnership', 'Partnership deed (Article 46)', { capitalInvested: 500 }).stampDuty, 20);
assert.equal(calculateWBDuty('Conveyance (Sale)', 'Sale deed (Article 23)', { areaClass: 'rural', marketValue: 1_000 }).registrationFee, 50);
assert.equal(calculateWBDuty('Conveyance (Sale)', 'Sale deed (Article 23)', { areaClass: '', marketValue: 5_000_000 }).ok, false);

// Transfer of lease: family + residential vs non-residential
const wbLeaseFamRes = calculateWBDuty('Transfer of lease', 'Transfer of lease (Article 63)', {
  isFamilyMember: true,
  isResidential: true,
  marketValue: 2_000_000,
});
assert.equal(wbLeaseFamRes.stampDuty, 1_000);
assert.equal(wbLeaseFamRes.registrationFee, 20_000);

const wbLeaseFamNonRes = calculateWBDuty('Transfer of lease', 'Transfer of lease (Article 63)', {
  isFamilyMember: true,
  isResidential: false,
  areaClass: 'rural',
  marketValue: 2_000_000,
});
assert.equal(wbLeaseFamNonRes.stampDuty, 100_000); // falls back to Art. 23 conveyance

// Lease following stamped agreement ₹10 ceiling
const wbLeasePrior = calculateWBDuty('Lease', 'Lease following a stamped agreement — Art. 35 proviso', {
  otherwisePayableDuty: 5_000,
});
assert.equal(wbLeasePrior.stampDuty, 10);
assert.equal(wbLeasePrior.registrationFeeDisplay, 'Needs official verification');

// Mixed-area exchange & unverified flat agreement
const wbMixedExchange = calculateWBDuty('Exchange', 'Exchange of properties (Article 31)', {
  propertyValue1: 4_000_000,
  propertyValue2: 5_000_000,
  mixedAreas: true,
});
assert.equal(wbMixedExchange.stampDuty, null);
assert.equal(wbMixedExchange.registrationFee, null);

const wbUnverifiedFlat = calculateWBDuty('Agreement', 'Under-construction flat / apartment (Article 5(d) proviso)', {
  marketValue: 5_000_000,
  conditionsConfirmed: false,
});
assert.equal(wbUnverifiedFlat.stampDuty, null);
assert.equal(wbUnverifiedFlat.registrationFee, 7);

// User charges: 17 pages (₹300), 18 pages (₹309), invalid rejected
assert.equal(calculateWBUserCharge(17).amount, 300);
assert.equal(calculateWBUserCharge(18).amount, 309);
assert.equal(calculateWBUserCharge(0).ok, false);
assert.equal(calculateWBUserCharge(17.5).ok, false);

// Switching back to Telangana still returns its own rates
assert.equal(calculateTelanganaDuty(5_000_000, 0, 'Sale', 'Sale Deed (in Gram Panchayath)').stampDuty, 275_000);

// ---------------------------------------------------------------------------
// Andhra Pradesh regression tests
// ---------------------------------------------------------------------------
const apMeta = getAPScheduleMeta();
assert.equal(apMeta.totalDocuments, 115);
assert.equal(apMeta.totalDutyRules, 30);
assert.equal(apMeta.totalPortalQuotes, 237);

const apCategories = getAPCategories();
assert.equal(apCategories.length, 25);

// 01/01 Sale Deed, property-details unchecked, ₹50,00,000
const apSale50L = calculateAPDuty('01/01', { propertyAvailable: false, consideration: 5_000_000, marketValue: 0 });
assert.equal(apSale50L.ok, true);
assert.equal(apSale50L.mode, 'portal_quote');
assert.equal(apSale50L.stampDuty, 250_000);
assert.equal(apSale50L.transferDuty, 75_000);
assert.equal(apSale50L.registrationFee, 50_000);
assert.equal(apSale50L.userCharges, 500);
assert.equal(apSale50L.total, 375_500);

// 01/01 Sale Deed, property-details unchecked, ₹1,00,000
const apSale1L = calculateAPDuty('01/01', { propertyAvailable: false, consideration: 100_000, marketValue: 0 });
assert.equal(apSale1L.ok, true);
assert.equal(apSale1L.total, 8_000);

// 01/01 Sale Deed with propertyAvailable: true uses 5% of higher of cons & MV; other fees need official calc
const apSaleProp = calculateAPDuty('01/01', { propertyAvailable: true, consideration: 5_000_000, marketValue: 6_000_000 });
assert.equal(apSaleProp.ok, true);
assert.equal(apSaleProp.mode, 'duty_rule');
assert.equal(apSaleProp.stampDuty, 300_000);
assert.equal(apSaleProp.transferDuty, null);
assert.equal(apSaleProp.registrationFee, null);
assert.equal(apSaleProp.userCharges, null);
assert.equal(apSaleProp.total, null);

// Specialty mortgage above stated loan limit is flagged and does NOT grant concession
const apSpecOver = calculateAPDuty('02/11', { propertyAvailable: false, consideration: 100_000, marketValue: 0 });
assert.equal(apSpecOver.ok, true);
assert.equal(apSpecOver.loanLimitExceeded, true);
assert.equal(apSpecOver.loanLimit, 10_000);
assert.equal(apSpecOver.stampDuty, null);
assert.equal(apSpecOver.total, null);

// 07/01 Lease with propertyAvailable: true does NOT inherit no-property ₹500 result
const apLeasePropMissing = calculateAPDuty('07/01', { propertyAvailable: true, consideration: 100_000 });
assert.equal(apLeasePropMissing.ok, false);

const apLeaseRes = calculateAPDuty('07/01', {
  propertyAvailable: true,
  leaseTermYears: 3,
  isResidentialLease: true,
  averageAnnualRent: 200_000,
  premiumOrAdvance: 50_000,
});
assert.equal(apLeaseRes.ok, true);
assert.equal(apLeaseRes.stampDuty, 2_000); // 0.5% * 200k = 1000 + 2% * 50k = 1000
assert.equal(apLeaseRes.total, null);

const apLeasePerp = calculateAPDuty('07/01', { propertyAvailable: true, isPerpetual: true, marketValue: 1_000_000 });
assert.equal(apLeasePerp.ok, true);
assert.equal(apLeasePerp.stampDuty, 30_000);

// Explicit Duty rules: Gift (03/01), Settlement (03/02, 03/03), Exchange (06/01), Deposit of title deeds cap (02/08), Govt mortgage (02/02)
assert.equal(calculateAPDuty('03/01', { marketValue: 1_000_000, isQualifyingRelative: true }).stampDuty, 20_000);
assert.equal(calculateAPDuty('03/01', { marketValue: 1_000_000, isQualifyingRelative: false }).stampDuty, 50_000);
assert.equal(calculateAPDuty('03/02', { marketValue: 1_000_000 }).stampDuty, 20_000);
assert.equal(calculateAPDuty('03/03', { marketValue: 1_000_000 }).stampDuty, 30_000);
assert.equal(calculateAPDuty('06/01', { marketValue: 3_000_000, propertyValue2: 4_000_000 }).stampDuty, 160_000);
assert.equal(calculateAPDuty('02/08', { loanAmount: 20_000_000 }).stampDuty, 50_000); // capped at ₹50,000
assert.equal(calculateAPDuty('02/02', { isGovtOrUdaCompliance: true }).stampDuty, 5_000);
assert.equal(calculateAPDuty('09/05', { propertyAvailable: true }).stampDuty, 1_000);
assert.equal(calculateAPDuty('30/01', { propertyAvailable: true }).stampDuty, 35);
assert.equal(calculateAPDuty('31/01', { propertyAvailable: true }).stampDuty, 10);

// Unmapped subtype (blank rule mapping) with non-quote amount -> Needs official calculation
const apUnmapped = calculateAPDuty('05/02', { propertyAvailable: false, consideration: 777_777 });
assert.equal(apUnmapped.ok, true);
assert.equal(apUnmapped.mode, 'needs_official_calculation');
assert.equal(apUnmapped.stampDuty, null);
assert.equal(apUnmapped.total, null);

// Verify all 237 Portal quotes
const apSaleQuotes = getAPPortalQuotes('01/01');
assert.ok(apSaleQuotes.length >= 2);
for (const docCat of apCategories) {
  for (const doc of getAPDocumentsByCategory(docCat.major_code)) {
    for (const q of getAPPortalQuotes(doc.deed_code)) {
      const res = calculateAPDuty(doc.deed_code, {
        propertyAvailable: false,
        consideration: q.consideration,
        marketValue: q.market_value,
      });
      assert.equal(res.ok, true, `AP quote ${doc.deed_code} @ ${q.consideration}`);
      if (q.eligibility === 'Above loan limit in label') {
        assert.equal(res.loanLimitExceeded, true, `Expected loanLimitExceeded for ${doc.deed_code} @ ${q.consideration}`);
        assert.equal(res.total, null);
      } else {
        assert.equal(res.stampDuty, q.stamp_duty, `Stamp duty mismatch ${doc.deed_code} @ ${q.consideration}`);
        assert.equal(res.transferDuty, q.transfer_duty, `Transfer duty mismatch ${doc.deed_code} @ ${q.consideration}`);
        assert.equal(res.registrationFee, q.registration_fee, `Reg fee mismatch ${doc.deed_code} @ ${q.consideration}`);
        assert.equal(res.userCharges, q.user_charges, `User charges mismatch ${doc.deed_code} @ ${q.consideration}`);
        assert.equal(res.total, q.total, `Total mismatch ${doc.deed_code} @ ${q.consideration}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Uttarakhand regression & boundary tests
// ---------------------------------------------------------------------------
const ukMeta = getUttarakhandScheduleMeta();
assert.equal(ukMeta.instrumentCount, 43);
assert.equal(ukMeta.serviceCount, 11);
assert.equal(ukMeta.totalItems, 54);
assert.equal(ukMeta.totalRules, 86);
assert.equal(ukMeta.totalExamples, 9);
assert.equal(getUttarakhandInstruments(false).length, 43);
assert.equal(getUttarakhandServices().length, 11);

// Workbook Examples (all 9)
const ukEx1 = calculateUttarakhandDuty('sale', { chargeableValue: 5_000_000 });
assert.equal(ukEx1.stampDuty, 250_000);
assert.equal(ukEx1.registrationFee, 50_000);
assert.equal(ukEx1.total, 300_000);

const ukEx2 = calculateUttarakhandDuty('sale', { chargeableValue: 2_000_000 });
assert.equal(ukEx2.stampDuty, 100_000);
assert.equal(ukEx2.registrationFee, 40_000);
assert.equal(ukEx2.total, 140_000);

const ukEx3 = calculateUttarakhandDuty('sale_woman', { chargeableValue: 2_500_000, womanEligibleConfirmed: true, priorUsesCount: 0 });
assert.equal(ukEx3.stampDuty, 93_750);
assert.equal(ukEx3.registrationFee, 50_000);
assert.equal(ukEx3.total, 143_750);

const ukEx4 = calculateUttarakhandDuty('sale_woman', { chargeableValue: 3_000_000, womanEligibleConfirmed: true, priorUsesCount: 0 });
assert.equal(ukEx4.stampDuty, 118_750);
assert.equal(ukEx4.registrationFee, 50_000);
assert.equal(ukEx4.total, 168_750);

const ukEx5 = calculateUttarakhandDuty('sale_movable', { chargeableValue: 1_000_000 });
assert.equal(ukEx5.stampDuty, 20_000);
assert.equal(ukEx5.registrationFee, 20_000);
assert.equal(ukEx5.total, 40_000);

const ukEx6 = calculateUttarakhandDuty('auction', { auctionConsideration: 3_000_000 });
assert.equal(ukEx6.stampDuty, 150_000);
assert.equal(ukEx6.registrationFee, 50_000);
assert.equal(ukEx6.total, 200_000);

const ukEx7 = calculateUttarakhandDuty('will', {});
assert.equal(ukEx7.stampDuty, 0);
assert.equal(ukEx7.registrationFee, 100);
assert.equal(ukEx7.total, 100);

const ukEx8 = calculateUttarakhandDuty('affidavit', {});
assert.equal(ukEx8.stampDuty, 10);
assert.equal(ukEx8.registrationFee, 100);
assert.equal(ukEx8.total, 110);

const ukEx9 = calculateUttarakhandDuty('rera_agreement', {});
assert.equal(ukEx9.stampDuty, 1_000);
assert.equal(ukEx9.registrationFee, null);
assert.equal(ukEx9.total, null);

// Boundary: exhausted woman concession & joint purchase verification
const ukWomanExhausted = calculateUttarakhandDuty('sale_woman', { chargeableValue: 3_000_000, womanEligibleConfirmed: true, priorUsesCount: 2 });
assert.equal(ukWomanExhausted.stampDuty, 150_000);

const ukWomanJointPending = calculateUttarakhandDuty('sale_woman', {
  chargeableValue: 3_000_000,
  womanEligibleConfirmed: true,
  isJointPurchase: true,
  jointAllocationConfirmed: false,
});
assert.equal(ukWomanJointPending.stampDuty, null);
assert.equal(ukWomanJointPending.registrationFee, 50_000);
assert.equal(ukWomanJointPending.total, null);

const ukWomanJointOk = calculateUttarakhandDuty('sale_woman', {
  chargeableValue: 3_000_000,
  womanEligibleConfirmed: true,
  isJointPurchase: true,
  jointAllocationConfirmed: true,
  womanShareValue: 1_500_000,
});
assert.equal(ukWomanJointOk.stampDuty, 131_250); // 3.75% of 15L + 5% of 15L

// RERA precedence & Agricultural loan exemption
const ukReraPrec = calculateUttarakhandDuty('agreement', { isReraPromoterAllottee: true, chargeableValue: 5_000_000 });
assert.equal(ukReraPrec.ruleId, 'rera_agreement');
assert.equal(ukReraPrec.stampDuty, 1_000);
assert.equal(ukReraPrec.registrationFee, null);

const ukAgri = calculateUttarakhandDuty('mortgage_with', { isAgriLoan: true, agriEligibilityConfirmed: true, chargeableValue: 500_000 });
assert.equal(ukAgri.ruleId, 'agri_loan');
assert.equal(ukAgri.stampDuty, 0);
assert.equal(ukAgri.registrationFee, null);

// Stepped charges & "or part thereof"
assert.equal(calculateUttarakhandDuty('bill_1', { chargeableValue: 500 }).stampDuty, 1.25);
assert.equal(calculateUttarakhandDuty('bill_1', { chargeableValue: 1_500 }).stampDuty, 5);
assert.equal(calculateUttarakhandDuty('award', { chargeableValue: 2_500 }).stampDuty, 60);
assert.equal(calculateUttarakhandDuty('trust', { chargeableValue: 11_500 }).stampDuty, 720);
assert.equal(calculateUttarakhandDuty('transfer_debenture', { chargeableValue: 1_200 }).stampDuty, 30);
assert.equal(calculateUttarakhandDuty('surrender', { chargeableValue: 42 }).stampDuty, 50);

// Family partition duty cap (₹25,000) distinct from ₹50,000 registration-fee ceiling
const ukPartOut = calculateUttarakhandDuty('partition_family_outside', {
  separatedShares: 20_000_000,
  largestRemainingShare: 3_000_000,
  familyConfirmed: true,
});
assert.equal(ukPartOut.stampDuty, 25_000);
assert.equal(ukPartOut.registrationFee, 50_000);
assert.equal(ukPartOut.total, 75_000);

// Service selected explicitly (Item 44 NEC 10 years)
const ukNec = calculateUttarakhandDuty(44, { searchYears: 10 });
assert.equal(ukNec.isService, true);
assert.equal(ukNec.stampDuty, 2);
assert.equal(ukNec.registrationFee, 55);
assert.equal(ukNec.total, 57);

// ---------------------------------------------------------------------------
// Rajasthan regression & boundary tests (1 May 2024 RajNivesh schedule)
// ---------------------------------------------------------------------------
const rjMeta = getRajasthanScheduleMeta();
assert.equal(rjMeta.applicableOn, '1 May 2024');
assert.equal(rjMeta.totalDocuments, 414);
assert.equal(rjMeta.totalMisc, 36);
assert.equal(rjMeta.totalExamples, 6);
assert.equal(getRajasthanBuyerCategories().length, 8);

// Example 1: D002 General male @ ₹50,00,000
const rjEx1 = calculateRajasthanDuty('D002', { marketValue: 5_000_000, buyerCategory: 'Male' });
assert.equal(rjEx1.stampDuty, 300_000);
assert.equal(rjEx1.surcharge, 90_000);
assert.equal(rjEx1.registrationFee, 50_000);
assert.equal(rjEx1.csi, 300);
assert.equal(rjEx1.total, 440_300);

// D002 Male and female joint (6%)
const rjJoint = calculateRajasthanDuty('D002', { marketValue: 5_000_000, buyerCategory: 'Male and female joint' });
assert.equal(rjJoint.total, 440_300);

// Example 2: D002 Female, other than SC/ST/BPL @ ₹50,00,000
const rjEx2 = calculateRajasthanDuty('D002', { marketValue: 5_000_000, buyerCategory: 'Female, other than SC/ST/BPL' });
assert.equal(rjEx2.stampDuty, 250_000);
assert.equal(rjEx2.surcharge, 75_000);
assert.equal(rjEx2.registrationFee, 50_000);
assert.equal(rjEx2.csi, 300);
assert.equal(rjEx2.total, 375_300);

// Example 3: D002 Female, SC/ST/BPL @ ₹50,00,000
const rjEx3 = calculateRajasthanDuty('D002', { marketValue: 5_000_000, buyerCategory: 'Female, SC/ST/BPL' });
assert.equal(rjEx3.stampDuty, 200_000);
assert.equal(rjEx3.surcharge, 60_000);
assert.equal(rjEx3.total, 310_300);

// Example 4: D002 Disability above 80% with certificate submitted vs missing certificate
const rjEx4 = calculateRajasthanDuty('D002', {
  marketValue: 5_000_000,
  buyerCategory: 'Disability above 80%',
  certificateOfIdentitySubmitted: true,
});
assert.equal(rjEx4.stampDuty, 0);
assert.equal(rjEx4.surcharge, 0);
assert.equal(rjEx4.registrationFee, 50_000);
assert.equal(rjEx4.csi, 300);
assert.equal(rjEx4.total, 50_300);

const rjMissingCert = calculateRajasthanDuty('D002', {
  marketValue: 5_000_000,
  buyerCategory: 'Transgender',
  certificateOfIdentitySubmitted: false,
});
assert.equal(rjMissingCert.stampDuty, null);
assert.equal(rjMissingCert.surcharge, null);
assert.equal(rjMissingCert.total, null);

// Example 5 & 6: D112 (daughter) and D114 (wife, RF capped at ₹1,000)
const rjEx5 = calculateRajasthanDuty('D112', { marketValue: 5_000_000 });
assert.equal(rjEx5.stampDuty, 0);
assert.equal(rjEx5.surcharge, 0);
assert.equal(rjEx5.registrationFee, 50_000);
assert.equal(rjEx5.csi, 300);
assert.equal(rjEx5.total, 50_300);

const rjEx6 = calculateRajasthanDuty('D114', { marketValue: 5_000_000 });
assert.equal(rjEx6.stampDuty, 0);
assert.equal(rjEx6.surcharge, 0);
assert.equal(rjEx6.registrationFee, 1_000);
assert.equal(rjEx6.csi, 300);
assert.equal(rjEx6.total, 1_300);

// Explicit zero (D005) vs blank/dash rebate (D009 falls back to 6% base)
const rjExplicitZero = calculateRajasthanDuty('D005', { marketValue: 1_000_000 });
assert.equal(rjExplicitZero.stampDuty, 0);
assert.equal(rjExplicitZero.surcharge, 0);
assert.equal(rjExplicitZero.registrationFee, 10_000);

const rjBlankRebate = calculateRajasthanDuty('D328', { loanAmount: 1_000_000 });
assert.equal(rjBlankRebate.stampDuty, 2_500);
assert.equal(rjBlankRebate.surcharge, 750);
assert.equal(rjBlankRebate.registrationFee, 10_000);
assert.equal(rjBlankRebate.csi, 300);
assert.equal(rjBlankRebate.total, 13_550);

// Complex text expression (D009 TDR) -> SD needs official verification
assert.equal(calculateRajasthanDuty('D009', { marketValue: 1_000_000 }).stampDuty, null);

// Inspection thresholds: <=10L Not required, >10L..50L Random, >50L Compulsory
assert.match(calculateRajasthanDuty('D002', { marketValue: 1_000_000 }).inspectionStatus, /Not required/);
assert.match(calculateRajasthanDuty('D002', { marketValue: 1_000_001 }).inspectionStatus, /Random/);
assert.match(calculateRajasthanDuty('D002', { marketValue: 5_000_000 }).inspectionStatus, /Random/);
assert.match(calculateRajasthanDuty('D002', { marketValue: 5_000_001 }).inspectionStatus, /Compulsory/);
assert.match(calculateRajasthanDuty('D002', { marketValue: 500_000, anywhereRegistration: true }).inspectionStatus, /Compulsory/);

// Conditional RF rebate (D004)
assert.equal(calculateRajasthanDuty('D004', { marketValue: 5_000_000, fullPriorRfPaid: false }).registrationFee, 50_000);
assert.equal(calculateRajasthanDuty('D004', { marketValue: 5_000_000, fullPriorRfPaid: true }).registrationFee, 1_000);

// Lease fee based on SD (D046 telescopic lease -> SD & RF need official verification)
const rjLease = calculateRajasthanDuty('D046', { marketValue: 5_000_000 });
assert.equal(rjLease.stampDuty, null);
assert.equal(rjLease.registrationFee, null);
assert.equal(rjLease.total, null);

// Section heading rejected, Misc fees master (M002) supported
assert.equal(calculateRajasthanDuty('D001', { marketValue: 5_000_000 }).ok, false);
const rjMisc = calculateRajasthanDuty('M002', {});
assert.equal(rjMisc.stampDuty, 0);
assert.equal(rjMisc.registrationFee, 200);
assert.equal(rjMisc.total, 200);

// ---------------------------------------------------------------------------
// Punjab regression & boundary tests (Undated departmental PDF, Page 1)
// ---------------------------------------------------------------------------
const pbMeta = getPunjabScheduleMeta();
assert.equal(pbMeta.totalDeeds, 16);
assert.equal(pbMeta.effectiveDate, null);
assert.equal(getPunjabDeeds().length, 16);

// Hand-calculated Sale estimate at ₹50,00,000
const pbSale50L = calculatePunjabDuty('1', { consideration: 5_000_000, collectorValue: 5_000_000, mutationRequired: false });
assert.equal(pbSale50L.stampDuty, 250_000);
assert.equal(pbSale50L.sic, 50_000);
assert.equal(pbSale50L.registrationFee, 50_000);
assert.equal(pbSale50L.facilitation, 5_000);
assert.equal(pbSale50L.pidb, 50_000);
assert.equal(pbSale50L.pasting, 200);
assert.equal(pbSale50L.mutation, 0);
assert.equal(pbSale50L.total, 405_200);

// Sale facilitation slab boundaries & ₹2,00,000 RF ceiling & mutation ₹600
assert.equal(calculatePunjabDuty('1', { consideration: 1_000_000, collectorValue: 0 }).facilitation, 1_000);
assert.equal(calculatePunjabDuty('1', { consideration: 1_000_001, collectorValue: 0 }).facilitation, 3_000);
assert.equal(calculatePunjabDuty('1', { consideration: 3_000_000, collectorValue: 0 }).facilitation, 3_000);
assert.equal(calculatePunjabDuty('1', { consideration: 3_000_001, collectorValue: 0 }).facilitation, 5_000);
const pbSale3Cr = calculatePunjabDuty('1', { consideration: 20_000_000, collectorValue: 30_000_000, mutationRequired: true });
assert.equal(pbSale3Cr.sdBasis, 30_000_000);
assert.equal(pbSale3Cr.registrationFee, 200_000); // capped at ₹2,00,000
assert.equal(pbSale3Cr.mutation, 600);

// Fixed-amount deeds (Items 2–7, 11)
assert.equal(calculatePunjabDuty('2', {}).total, 700);
assert.equal(calculatePunjabDuty('3', {}).total, 4_600);
assert.equal(calculatePunjabDuty('4', {}).total, 6_600);
assert.equal(calculatePunjabDuty('5', {}).total, 3_300);
assert.equal(calculatePunjabDuty('6', {}).total, 3_600);
assert.equal(calculatePunjabDuty('7', {}).total, 2_800);
assert.equal(calculatePunjabDuty('11', {}).total, 4_700);

// Mortgages (Items 8 & 9)
const pbMortWithout = calculatePunjabDuty('8', { consideration: 1_000_000, collectorValue: 1_000_000 });
assert.equal(pbMortWithout.stampDuty, 40_000);
assert.equal(pbMortWithout.registrationFee, 10_000);
assert.equal(pbMortWithout.facilitation, 1_000);
assert.equal(pbMortWithout.total, 51_200);
assert.equal(calculatePunjabDuty('9', { consideration: 1_000_000, collectorValue: 1_000_000 }).total, 50_700);

// Leases (10.i–10.vi) with multiplier on both SD & RF bases + overlapping boundary check
assert.equal(calculatePunjabDuty('10.i', { annualRent: 100_000 }).total, 5_700); // 4k + 1k + 500 + 200
assert.equal(calculatePunjabDuty('10.ii', { averageAnnualRent: 100_000 }).total, 9_700); // 8k + 1k + 500 + 200
assert.equal(calculatePunjabDuty('10.iii', { averageAnnualRent: 100_000 }).total, 4_700); // 3k + 1k + 500 + 200
assert.equal(calculatePunjabDuty('10.iv', { averageAnnualRent: 100_000 }).total, 8_700); // (3%*200k=6k) + (1%*200k=2k) + 500 + 200
assert.equal(calculatePunjabDuty('10.v', { averageAnnualRent: 100_000 }).total, 12_700); // 9k + 3k + 500 + 200
assert.equal(calculatePunjabDuty('10.vi', { averageAnnualRent: 100_000 }).total, 16_700); // 12k + 4k + 500 + 200

const pbLeaseOverlap = calculatePunjabDuty('10.ii', { leaseTermYears: 5, averageAnnualRent: 100_000, leaseBandConfirmed: false });
assert.equal(pbLeaseOverlap.overlappingLeaseBand, true);
assert.equal(pbLeaseOverlap.stampDuty, null);
assert.equal(pbLeaseOverlap.total, null);

// Missing inputs rejected
assert.equal(calculatePunjabDuty('1', { consideration: '' }).ok, false);

// Switching back to Telangana still returns its own rates
assert.equal(calculateTelanganaDuty(5_000_000, 0, 'Sale', 'Sale Deed (in Gram Panchayath)').stampDuty, 275_000);

console.log('All stampDuty tests passed (Delhi, Telangana, 31 TN rules, UP 20 live examples, WB 13 expected examples + 47 rules, AP 115 docs + 30 rules + 237 portal quotes, UK 54 items + 86 rules + 9 examples, RJ 414 docs + 36 misc + 6 examples, PB 16 rules).');
