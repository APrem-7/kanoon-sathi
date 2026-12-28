import telanganaSchedule from '../data/telangana_schedule.json' with { type: 'json' };
import keralaSchedule from '../data/kerala_stamp_duty.json' with { type: 'json' };
import mpSchedule from '../data/mp_stamp_duty.json' with { type: 'json' };
import tamilNaduSchedule from '../data/tamil_nadu_schedule.json' with { type: 'json' };
import upSchedule from '../data/up_schedule.json' with { type: 'json' };
import wbSchedule from '../data/wb_schedule.json' with { type: 'json' };
import apSchedule from '../data/ap_schedule.json' with { type: 'json' };
import uttarakhandSchedule from '../data/uttarakhand_schedule.json' with { type: 'json' };
import rajasthanSchedule from '../data/rajasthan_schedule.json' with { type: 'json' };
import punjabSchedule from '../data/punjab_schedule.json' with { type: 'json' };

export function calculateDelhiDuty(consideration, circleValue, buyer) {
  const assessableValue = Math.max(consideration, circleValue || 0);
  const rate = buyer === 'woman' ? 0.04 : 0.06;
  const stampDuty = Math.round(assessableValue * rate);
  const registrationFee = Math.round(assessableValue * 0.01) + 100;

  return { assessableValue, rate, stampDuty, registrationFee, total: stampDuty + registrationFee, breakdown: { 'Stamp duty': stampDuty, 'Registration fee': registrationFee } };
}

export function getTelanganaDeeds() {
  return [...new Set(telanganaSchedule.rows.map(r => r.deed_name))];
}

export function getTelanganaDocuments(deedName) {
  const docs = telanganaSchedule.rows
    .filter(r => r.deed_name === deedName)
    .map(r => r.document_name);
  return [...new Set(docs)];
}

export function calculateTelanganaDuty(consideration, circleValue, deedName, documentName) {
  const assessableValue = Math.max(consideration, circleValue || 0);
  
  const row = telanganaSchedule.rows.find(r => r.deed_name === deedName && r.document_name === documentName);
  
  if (!row) {
    return null;
  }

  const stampDutyRate = (row.stamp_duty_percent || 0) / 100;
  const transferDutyRate = (row.transfer_duty_percent || 0) / 100;
  const registrationFeeRate = (row.registration_fee_percent || 0) / 100;

  const stampDuty = Math.round(assessableValue * stampDutyRate);
  const transferDuty = Math.round(assessableValue * transferDutyRate);
  const registrationFee = Math.round(assessableValue * registrationFeeRate);

  const total = stampDuty + transferDuty + registrationFee;
  
  return {
    assessableValue,
    rate: stampDutyRate + transferDutyRate + registrationFeeRate,
    stampDutyRate,
    transferDutyRate,
    registrationFeeRate,
    stampDuty,
    transferDuty,
    registrationFee,
    total
  };
}

// ─── Kerala ──────────────────────────────────────────────────────────────────

export function getKeralaDeeds() {
  return [...new Set(keralaSchedule.rows.map(r => r.deed_name))];
}

export function getKeralaDocuments(deedName) {
  const docs = keralaSchedule.rows
    .filter(r => r.deed_name === deedName)
    .map(r => r.document_name);
  return [...new Set(docs)];
}

export function calculateKeralaCharges(consideration, circleValue, deedName, documentName) {
  const assessableValue = Math.max(consideration, circleValue || 0);

  const row = keralaSchedule.rows.find(
    r => r.deed_name === deedName && r.document_name === documentName
  );
  if (!row) return null;

  const extractFixed = (raw) => {
    if (!raw || /nil/i.test(raw)) return 0;
    const match = raw.match(/Rs\.?\s*([\d,]+)/i);
    return match ? parseInt(match[1].replace(/,/g, ''), 10) : 0;
  };

  let stampDuty = row.stamp_duty_percent !== null
    ? Math.round(assessableValue * row.stamp_duty_percent / 100)
    : extractFixed(row.stamp_duty_raw);

  let registrationFee = row.registration_fee_percent !== null
    ? Math.round(assessableValue * row.registration_fee_percent / 100)
    : extractFixed(row.registration_fee_raw);

  // Apply Kerala statutory caps
  const sub = row.sub_item || '';
  const deed = row.deed_name || '';

  if ((deed === 'Gift' && sub.includes('31(a)')) ||
      (deed === 'Partition' && sub.includes('42 a')) ||
      (deed === 'Release' && sub.includes('48(a)')) ||
      (deed === 'Settlement' && sub.includes('51A(a)'))) {
    if (stampDuty < 1000) stampDuty = 1000;
  }
  if (sub === '5(c)' && stampDuty > 1000) stampDuty = 1000;
  if (sub === '5(f)') {
    if (stampDuty < 200) stampDuty = 200;
    if (stampDuty > 100000) stampDuty = 100000;
  }
  if (sub === '6(1)' || sub === '6(2)') {
    if (stampDuty < 200) stampDuty = 200;
    if (stampDuty > 10000) stampDuty = 10000;
  }
  if (sub === '37(d)') {
    if (stampDuty > 20000) stampDuty = 20000;
    if (registrationFee > 500) registrationFee = 500;
  }
  if (sub === '48(b)') {
    if (stampDuty > 1000) stampDuty = 1000;
    if (registrationFee > 525) registrationFee = 525;
  }

  return {
    assessableValue,
    stampDutyRate: row.stamp_duty_percent !== null ? row.stamp_duty_percent / 100 : null,
    registrationFeeRate: row.registration_fee_percent !== null ? row.registration_fee_percent / 100 : null,
    stampDutyRaw: row.stamp_duty_raw,
    registrationFeeRaw: row.registration_fee_raw,
    chargeableValueBasis: row.chargeable_value_basis,
    stampDuty,
    transferDuty: 0,
    registrationFee,
    total: stampDuty + registrationFee,
    rate: (row.stamp_duty_percent || 0) / 100 + (row.registration_fee_percent || 0) / 100,
  };
}

// ─── Madhya Pradesh ──────────────────────────────────────────────────────────

export function getMPDeeds() {
  return [...new Set((mpSchedule.rows || []).map(r => r.deed_name).filter(Boolean))];
}

export function getMPDocuments(deedName) {
  const docs = (mpSchedule.rows || [])
    .filter(r => r.deed_name === deedName)
    .map(r => r.instrument_name);
  return [...new Set(docs)];
}

export function calculateMPCharges(consideration, circleValue, deedName, instrumentName, areaType = 'Urban') {
  const val = Math.max(parseFloat(consideration) || 0, parseFloat(circleValue) || 0);
  if (val <= 0) return null;

  const row = (mpSchedule.rows || []).find(
    r => r.deed_name === deedName && r.instrument_name === instrumentName
  );
  if (!row) return null;

  const parsePercent = (str) => {
    if (!str) return 0;
    const m = str.match(/(\d+(\.\d+)?)%/);
    return m ? parseFloat(m[1]) : 0;
  };
  const parseFixed = (str) => {
    if (!str) return 0;
    const m = str.replace(/,/g, '').match(/(\d+)\s*Rs/i) || str.replace(/,/g, '').match(/Rs\.?\s*(\d+)/i);
    return m ? parseFloat(m[1]) : 0;
  };

  // Principal Stamp Duty
  let principalSD = 0;
  const pPct = parsePercent(row.principal_stamp_duty_raw);
  principalSD = pPct > 0 ? (val * pPct) / 100 : parseFixed(row.principal_stamp_duty_raw);
  if (row.min_stamp_duty) { const mn = parseFixed(row.min_stamp_duty); if (mn > 0 && principalSD < mn) principalSD = mn; }
  if (row.max_stamp_duty) { const mx = parseFixed(row.max_stamp_duty); if (mx > 0 && principalSD > mx) principalSD = mx; }

  // Local Duty (Municipal 3% Urban / Janpad 1% Rural)
  let localDuty = 0;
  if (row.municipal_duty_raw || row.janpad_duty_raw) {
    if (areaType === 'Urban') {
      const munPct = parsePercent(row.municipal_duty_raw) || 3.0;
      localDuty = (val * munPct) / 100;
    } else {
      const janPct = parsePercent(row.janpad_duty_raw) || 1.0;
      localDuty = (val * janPct) / 100;
    }
  }

  // Upkar (10% on principal SD)
  const upkar = row.upkar_raw ? principalSD * 0.10 : 0;

  const totalStampDuty = principalSD + localDuty + upkar;

  // Registration Fee
  let regFee = 0;
  if (row.registration_fee_raw?.includes('3/4')) {
    regFee = Math.max(totalStampDuty * 0.75, 1000);
  } else {
    const rPct = parsePercent(row.registration_fee_raw);
    regFee = rPct > 0 ? (val * rPct) / 100 : parseFixed(row.registration_fee_raw);
  }
  if (row.min_reg_fee) { const mn = parseFixed(row.min_reg_fee); if (mn > 0 && regFee < mn) regFee = mn; }
  if (row.max_reg_fee) { const mx = parseFixed(row.max_reg_fee); if (mx > 0 && regFee > mx) regFee = mx; }

  return {
    assessableValue: Math.round(val),
    principalSD: Math.round(principalSD),
    localDuty: Math.round(localDuty),
    upkar: Math.round(upkar),
    totalStampDuty: Math.round(totalStampDuty),
    stampDuty: Math.round(totalStampDuty),   // alias for shared result panel
    registrationFee: Math.round(regFee),
    regFee: Math.round(regFee),
    total: Math.round(totalStampDuty + regFee),
    hasLocalDuty: Boolean(row.municipal_duty_raw || row.janpad_duty_raw),
    principalRaw: row.principal_stamp_duty_raw,
    regFeeRaw: row.registration_fee_raw,
    upkarRaw: row.upkar_raw,
    registrationType: row.registration_type,
  };
}

// ─── Tamil Nadu ──────────────────────────────────────────────────────────────

const TN_CONDITION_BRANCHED_TRANSACTIONS = new Set([
  'Agreement to sale',
  'Partnership deed',
  'Lease',
  'Declaration of Trust',
]);

export function getTamilNaduScheduleMeta() {
  return tamilNaduSchedule.source;
}

export function getTamilNaduRows() {
  return tamilNaduSchedule.rows;
}

export function getTamilNaduTransactions() {
  return [...new Set(tamilNaduSchedule.rows.map(r => r.transaction))];
}

export function isTamilNaduConditionBranched(transaction) {
  return TN_CONDITION_BRANCHED_TRANSACTIONS.has(transaction);
}

export function getTamilNaduSubtypes(transaction) {
  if (TN_CONDITION_BRANCHED_TRANSACTIONS.has(transaction)) {
    return [];
  }
  return tamilNaduSchedule.rows
    .filter(r => r.transaction === transaction)
    .map(r => r.subtype);
}

export function parseNonNegativeNumber(value, label = 'Amount') {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return { ok: false, error: `${label} is required.` };
  }
  const str = String(value).trim();
  if (str === '') {
    return { ok: false, error: `${label} is required.` };
  }
  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { ok: false, error: `${label} must be a valid number.` };
  }
  if (num < 0) {
    return { ok: false, error: `${label} cannot be negative.` };
  }
  return { ok: true, value: num };
}

/**
 * Decimal-safe multiplication of an INR amount by a decimal rate (e.g. 0.07),
 * rounded to the nearest integer rupee (0.50 and above rounded up).
 */
export function multiplyRateNearestRupee(amount, rate) {
  const amountPaise = BigInt(Math.round(amount * 100));
  const ratePpm = BigInt(Math.round(rate * 1_000_000));
  const resultPaise = (amountPaise * ratePpm + 500_000n) / 1_000_000n;
  return Number((resultPaise + 50n) / 100n);
}

function getBaseSpec(baseKey) {
  switch (baseKey) {
    case 'market_value':
      return { key: 'marketValue', label: 'Property market value' };
    case 'loan_amount':
      return { key: 'loanAmount', label: 'Loan amount' };
    case 'advance':
      return { key: 'advance', label: 'Advance amount' };
    case 'consideration':
      return { key: 'consideration', label: 'Total consideration' };
    case 'capital_invested':
      return { key: 'capitalInvested', label: 'Capital invested' };
    case 'separated_shares':
      return { key: 'separatedShares', label: 'Combined value of separated shares' };
    case 'lease_total':
      return { key: 'leaseTotal', label: 'Total rent, premium, fine & advance payable over full term' };
    case 'corpus':
      return { key: 'corpus', label: 'Corpus fund' };
    case 'auction_price':
      return { key: 'auctionPrice', label: 'Auction price' };
    case 'higher_property':
      return { key: 'higherProperty', label: 'Higher of the two property market values' };
    case 'construction_max':
      return { key: 'constructionMax', label: 'Highest of proposed cost, construction value & agreement consideration' };
    case 'each_share':
      return { key: 'eachShare', label: 'Each share market value' };
    default:
      return { key: baseKey, label: baseKey };
  }
}

function resolveBasisAmount(baseKey, inputs) {
  if (baseKey === 'none') return { ok: true, value: null, label: 'Fixed charge (no value basis)' };

  if (baseKey === 'higher_property') {
    const v1 = parseNonNegativeNumber(inputs.propertyValue1, 'First property market value');
    if (!v1.ok) return v1;
    const v2 = parseNonNegativeNumber(inputs.propertyValue2, 'Second property market value');
    if (!v2.ok) return v2;
    return {
      ok: true,
      value: Math.max(v1.value, v2.value),
      label: 'Higher of two property market values',
    };
  }

  if (baseKey === 'construction_max') {
    const p1 = parseNonNegativeNumber(inputs.proposedCost, 'Proposed construction cost');
    if (!p1.ok) return p1;
    const p2 = parseNonNegativeNumber(inputs.constructionValue, 'Construction value');
    if (!p2.ok) return p2;
    const p3 = parseNonNegativeNumber(inputs.agreementConsideration, 'Agreement consideration');
    if (!p3.ok) return p3;
    return {
      ok: true,
      value: Math.max(p1.value, p2.value, p3.value),
      label: 'Highest of proposed cost, construction value & agreement consideration',
    };
  }

  if (baseKey === 'each_share') {
    const rawShares = Array.isArray(inputs.shares) ? inputs.shares : [];
    if (rawShares.length === 0) {
      return { ok: false, error: 'At least one family share value is required.' };
    }
    const parsedShares = [];
    for (let i = 0; i < rawShares.length; i++) {
      const s = parseNonNegativeNumber(rawShares[i], `Share ${i + 1} value`);
      if (!s.ok) return s;
      parsedShares.push(s.value);
    }
    return {
      ok: true,
      value: parsedShares.reduce((sum, v) => sum + v, 0),
      shares: parsedShares,
      label: `Individual family shares (${parsedShares.length})`,
    };
  }

  const spec = getBaseSpec(baseKey);
  const parsed = parseNonNegativeNumber(inputs[spec.key], spec.label);
  if (!parsed.ok) return parsed;
  return { ok: true, value: parsed.value, label: spec.label };
}

function evaluateTamilNaduComponent(kind, rule, saleRule, inputs) {
  const type = kind === 'duty' ? rule.duty_type : rule.fee_type;
  const base = kind === 'duty' ? rule.duty_base : rule.fee_base;
  const rate = kind === 'duty' ? rule.duty_rate : rule.fee_rate;
  const fixedInr = kind === 'duty' ? rule.duty_fixed_inr : rule.fee_fixed_inr;
  const capInr = kind === 'duty' ? rule.duty_cap_inr : rule.fee_cap_inr;

  if (type === 'use_sale') {
    if (!saleRule) return { ok: false, error: 'Tamil Nadu sale rule not found.' };
    return evaluateTamilNaduComponent(kind, saleRule, saleRule, inputs);
  }

  if (type === 'unspecified') {
    return {
      ok: true,
      type: 'unspecified',
      amount: null,
      displayText: 'Stamp duty unspecified in source',
      rate: null,
      fixedInr: null,
      cap: null,
      capApplied: false,
      basisAmount: null,
      basisLabel: 'Unspecified in source',
    };
  }

  if (type === 'fixed') {
    return {
      ok: true,
      type: 'fixed',
      amount: fixedInr,
      displayText: null,
      rate: null,
      fixedInr,
      cap: null,
      capApplied: false,
      basisAmount: null,
      basisLabel: 'Fixed charge',
    };
  }

  if (type === 'percent') {
    const basis = resolveBasisAmount(base, inputs);
    if (!basis.ok) return basis;

    if (base === 'each_share') {
      let totalAmount = 0;
      let anyCapApplied = false;
      const perShare = basis.shares.map((shareVal) => {
        const raw = multiplyRateNearestRupee(shareVal, rate);
        const capped = capInr !== null && raw > capInr ? capInr : raw;
        if (capInr !== null && raw > capInr) anyCapApplied = true;
        totalAmount += capped;
        return { shareVal, raw, amount: capped, capped: capInr !== null && raw > capInr };
      });
      return {
        ok: true,
        type: 'percent',
        amount: totalAmount,
        displayText: null,
        rate,
        fixedInr: null,
        cap: capInr,
        capApplied: anyCapApplied,
        capNote: capInr !== null ? `₹${capInr.toLocaleString('en-IN')} per share` : null,
        basisAmount: basis.value,
        basisLabel: basis.label,
        perShare,
      };
    }

    const raw = multiplyRateNearestRupee(basis.value, rate);
    const capApplied = capInr !== null && raw > capInr;
    const amount = capApplied ? capInr : raw;
    return {
      ok: true,
      type: 'percent',
      amount,
      displayText: null,
      rate,
      fixedInr: null,
      cap: capInr,
      capApplied,
      basisAmount: basis.value,
      basisLabel: basis.label,
    };
  }

  return { ok: false, error: `Unsupported ${kind} type: ${type}` };
}

export function resolveTamilNaduRule(transaction, subtype, inputs = {}) {
  if (transaction === 'Agreement to sale') {
    const ruleId = inputs.possessionGiven === 'yes' ? 'agreement_possession' : 'agreement_advance';
    return { ok: true, rule: tamilNaduSchedule.rows.find(r => r.rule_id === ruleId) };
  }

  if (transaction === 'Partnership deed') {
    const cap = parseNonNegativeNumber(inputs.capitalInvested, 'Capital invested');
    if (!cap.ok) return cap;
    const ruleId = cap.value <= 500 ? 'partnership_low' : 'partnership_high';
    return { ok: true, rule: tamilNaduSchedule.rows.find(r => r.rule_id === ruleId) };
  }

  if (transaction === 'Lease') {
    const isPerpetual = Boolean(inputs.perpetual);
    let ruleId;
    if (isPerpetual) {
      ruleId = 'lease_long';
    } else {
      const term = parseNonNegativeNumber(inputs.leaseYears, 'Lease duration (years)');
      if (!term.ok) return term;
      if (term.value < 30) ruleId = 'lease_short';
      else if (term.value <= 99) ruleId = 'lease_medium';
      else ruleId = 'lease_long';
    }
    return { ok: true, rule: tamilNaduSchedule.rows.find(r => r.rule_id === ruleId) };
  }

  if (transaction === 'Declaration of Trust') {
    const ruleId = inputs.propertyInvolved === 'yes' ? 'trust_property' : 'trust_corpus';
    return { ok: true, rule: tamilNaduSchedule.rows.find(r => r.rule_id === ruleId) };
  }

  const matches = tamilNaduSchedule.rows.filter(r => r.transaction === transaction);
  const rule = subtype
    ? matches.find(r => r.subtype === subtype)
    : matches[0];
  if (!rule) {
    return { ok: false, error: 'Selected Tamil Nadu document rule was not found.' };
  }
  return { ok: true, rule };
}

export function calculateTamilNaduByRuleId(ruleId, inputs = {}) {
  const rule = tamilNaduSchedule.rows.find(r => r.rule_id === ruleId);
  if (!rule) return { ok: false, error: `Unknown Tamil Nadu rule_id: ${ruleId}` };

  // Validate condition inputs when invoked directly by ruleId if applicable
  if (rule.rule_id === 'partnership_low' || rule.rule_id === 'partnership_high') {
    const cap = parseNonNegativeNumber(inputs.capitalInvested, 'Capital invested');
    if (!cap.ok) return cap;
  }

  const saleRule = tamilNaduSchedule.rows.find(r => r.rule_id === 'sale');
  const duty = evaluateTamilNaduComponent('duty', rule, saleRule, inputs);
  if (!duty.ok) return duty;

  const fee = evaluateTamilNaduComponent('fee', rule, saleRule, inputs);
  if (!fee.ok) return fee;

  const total =
    duty.amount !== null && fee.amount !== null
      ? duty.amount + fee.amount
      : null;

  const basisAmount =
    fee.basisAmount !== null
      ? fee.basisAmount
      : duty.basisAmount;

  const basisLabel =
    fee.basisAmount !== null
      ? fee.basisLabel
      : duty.basisLabel;

  return {
    ok: true,
    state: 'tamil_nadu',
    ruleId: rule.rule_id,
    sourceItem: rule.source_item,
    transaction: rule.transaction,
    subtype: rule.subtype,
    interpretation: rule.interpretation,
    basisAmount,
    basisLabel,
    duty,
    fee,
    stampDuty: duty.amount,
    registrationFee: fee.amount,
    total,
  };
}

export function calculateTamilNaduDuty(transaction, subtype, inputs = {}) {
  const resolved = resolveTamilNaduRule(transaction, subtype, inputs);
  if (!resolved.ok) return resolved;
  return calculateTamilNaduByRuleId(resolved.rule.rule_id, inputs);
}

// ─── Uttar Pradesh ───────────────────────────────────────────────────────────

export function getUPScheduleMeta() {
  return upSchedule.source;
}

export function getUPRules() {
  return upSchedule.rules;
}

export function getUPDocuments() {
  return [...new Set(upSchedule.rules.map(r => r.document_name))];
}

export function getUPSubtypes(documentName) {
  return upSchedule.rules
    .filter(r => r.document_name === documentName)
    .map(r => r.subtype);
}

export function getUPLiveCalculatorExamples() {
  return upSchedule.live_calculator_examples || [];
}

export function getUPLiveLeaseExamples() {
  return upSchedule.live_lease_examples || [];
}

export function roundUpToNext10(amount) {
  if (amount <= 0) return 0;
  return Math.ceil(amount / 10) * 10;
}

function getUPLeaseMultiplier(years) {
  if (years <= 1) return 1;
  if (years <= 5) return 3;
  if (years <= 10) return 4;
  if (years <= 20) return 5;
  return 6;
}

function resolveUPBasis(rule, inputs) {
  switch (rule.valuation_basis) {
    case 'none':
      return { ok: true, value: 0, label: 'Fixed stamp duty (no property value required)' };
    case 'higher_of_transaction_or_market': {
      const tx = parseNonNegativeNumber(inputs.transactionValue, 'Transaction / consideration value');
      if (!tx.ok) return tx;
      const mv = parseNonNegativeNumber(inputs.marketValue, 'Market / circle-rate value');
      if (!mv.ok) return mv;
      return {
        ok: true,
        value: Math.max(tx.value, mv.value),
        label: 'Greater of transaction value and market value',
      };
    }
    case 'higher_of_two_properties': {
      const v1 = parseNonNegativeNumber(inputs.propertyValue1, 'First property value');
      if (!v1.ok) return v1;
      const v2 = parseNonNegativeNumber(inputs.propertyValue2, 'Second property value');
      if (!v2.ok) return v2;
      return {
        ok: true,
        value: Math.max(v1.value, v2.value),
        label: 'Greatest property value in exchange',
      };
    }
    case 'market_value': {
      const mv = parseNonNegativeNumber(inputs.marketValue, 'Property market value');
      if (!mv.ok) return mv;
      return { ok: true, value: mv.value, label: 'Property market value' };
    }
    case 'consideration': {
      const c = parseNonNegativeNumber(inputs.consideration, 'Consideration amount');
      if (!c.ok) return c;
      return { ok: true, value: c.value, label: 'Consideration amount' };
    }
    case 'loan_amount': {
      const loan = parseNonNegativeNumber(inputs.loanAmount, 'Secured / loan amount');
      if (!loan.ok) return loan;
      return { ok: true, value: loan.value, label: 'Secured / loan amount' };
    }
    case 'separated_shares': {
      const s = parseNonNegativeNumber(inputs.separatedShares, 'Value of separated share(s)');
      if (!s.ok) return s;
      return { ok: true, value: s.value, label: 'Value of separated share(s)' };
    }
    case 'purchase_money': {
      const p = parseNonNegativeNumber(inputs.purchaseMoney, 'Auction purchase money');
      if (!p.ok) return p;
      return { ok: true, value: p.value, label: 'Auction purchase money' };
    }
    case 'settled_value': {
      const sv = parseNonNegativeNumber(inputs.settledValue, 'Value of settled property');
      if (!sv.ok) return sv;
      return { ok: true, value: sv.value, label: 'Value of settled property' };
    }
    case 'lease_rent_and_premium': {
      const yrs = parseNonNegativeNumber(inputs.leaseYears, 'Lease duration (years)');
      if (!yrs.ok) return yrs;
      if (yrs.value <= 0 || yrs.value > 30) {
        return { ok: false, error: 'Lease duration for this subtype must be between 1 and 30 years (use Above 30 Years otherwise).' };
      }
      const rent = parseNonNegativeNumber(inputs.monthlyRent, 'Monthly rent');
      if (!rent.ok) return rent;
      const prem = inputs.premium === '' || inputs.premium === undefined
        ? { ok: true, value: 0 }
        : parseNonNegativeNumber(inputs.premium, 'Premium / advance');
      if (!prem.ok) return prem;

      const annualRent = rent.value * 12;
      const multiplier = getUPLeaseMultiplier(yrs.value);
      const assessable = inputs.isBuildingOrFlat && yrs.value <= 5
        ? annualRent * yrs.value + prem.value
        : annualRent * multiplier + prem.value;

      return {
        ok: true,
        value: assessable,
        leaseYears: yrs.value,
        multiplier,
        isBuildingOrFlat: Boolean(inputs.isBuildingOrFlat),
        label: inputs.isBuildingOrFlat && yrs.value <= 5
          ? `Total rent (${yrs.value} yrs) + premium (Art. 35(c)(i) 2nd proviso)`
          : `${multiplier}× average annual rent + premium (Art. 35(a))`,
      };
    }
    default:
      return { ok: false, error: `Unsupported UP valuation basis: ${rule.valuation_basis}` };
  }
}

export function calculateUPByRuleId(ruleId, inputs = {}) {
  const rule = upSchedule.rules.find(r => r.rule_id === ruleId);
  if (!rule) return { ok: false, error: `Unknown Uttar Pradesh rule_id: ${ruleId}` };

  const basis = resolveUPBasis(rule, inputs);
  if (!basis.ok) return basis;

  const inDevArea = Boolean(inputs.inDevelopmentArea);
  const buyerCategory = inputs.buyerCategory || (inputs.womanBuyer ? 'woman' : 'standard');
  const effectiveDevRate = rule.development_area_rate && inDevArea ? rule.development_area_rate : 0;

  let stampDuty = null;
  let exemptionNote = null;

  if (!rule.stamp_duty_verified) {
    stampDuty = null;
  } else if (rule.stamp_duty_type === 'fixed') {
    stampDuty = rule.stamp_duty_fixed_inr;
  } else if (rule.stamp_duty_type === 'lease_term') {
    let raw = multiplyRateNearestRupee(basis.value, rule.stamp_duty_rate);
    if (basis.isBuildingOrFlat && basis.leaseYears <= 5) {
      raw = Math.min(10000, Math.max(100, raw));
    }
    stampDuty = roundUpToNext10(raw);
  } else {
    const totalRate = rule.stamp_duty_rate + effectiveDevRate;
    let duty = multiplyRateNearestRupee(basis.value, totalRate);

    if (buyerCategory === 'woman' && rule.woman_exemption_eligible) {
      const concession = multiplyRateNearestRupee(Math.min(basis.value, 10_000_000), 0.01);
      duty = Math.max(0, duty - concession);
      exemptionNote = '1% women buyer concession applied up to ₹1 crore (GO 29.07.2025).';
    } else if (buyerCategory === 'ex_serviceman' && rule.ex_serviceman_eligible) {
      const taxable = Math.max(0, basis.value - 2_000_000);
      duty = multiplyRateNearestRupee(taxable, totalRate);
      exemptionNote = 'Ex-serviceman / martyr dependent exemption on first ₹20 lakh (GO 11.11.2016).';
    } else if (buyerCategory === 'disability_general' && rule.disability_eligible) {
      const taxable = Math.max(0, basis.value - 500_000);
      duty = multiplyRateNearestRupee(taxable, totalRate);
      exemptionNote = 'General disability exemption on first ₹5 lakh (GO 20.03.2015).';
    } else if (buyerCategory === 'disability_severe' && rule.disability_eligible) {
      const taxable = Math.max(0, basis.value - 2_000_000);
      duty = multiplyRateNearestRupee(taxable, 0.03 + effectiveDevRate);
      exemptionNote = 'Severe disability (>80%) exemption on first ₹20 lakh and 3% base above (GO 20.03.2015).';
    }

    if (rule.stamp_duty_cap_inr !== undefined && rule.stamp_duty_cap_inr !== null && duty > rule.stamp_duty_cap_inr) {
      duty = rule.stamp_duty_cap_inr;
      exemptionNote = `Stamp duty capped at ₹${rule.stamp_duty_cap_inr.toLocaleString('en-IN')}.`;
    }

    stampDuty = rule.rounding === 'next_10' ? roundUpToNext10(duty) : duty;
  }

  let registrationFee = null;
  if (rule.registration_fee_verified && rule.registration_fee_type === 'percent') {
    registrationFee = multiplyRateNearestRupee(basis.value, rule.registration_fee_rate);
  }

  const total = stampDuty !== null && registrationFee !== null ? stampDuty + registrationFee : null;

  return {
    ok: true,
    state: 'uttar_pradesh',
    ruleId: rule.rule_id,
    portalCode: rule.portal_code,
    documentName: rule.document_name,
    subtype: rule.subtype,
    article: rule.article,
    effectiveDate: rule.effective_date,
    sourceUrl: rule.source_url,
    secondarySourceUrl: rule.secondary_source_url,
    notes: rule.notes,
    exemptionNote,
    basisAmount: rule.valuation_basis === 'none' ? null : basis.value,
    basisLabel: basis.label,
    stampDuty,
    stampDutyVerified: rule.stamp_duty_verified,
    stampDutyDisplay: stampDuty !== null ? null : 'Official rate needs verification',
    registrationFee,
    registrationFeeVerified: rule.registration_fee_verified,
    registrationFeeDisplay: registrationFee !== null ? null : 'Official rate needs verification',
    total,
    inDevelopmentArea: inDevArea,
    effectiveDevRate,
  };
}

export function calculateUPDuty(documentName, subtype, inputs = {}) {
  const matches = upSchedule.rules.filter(r => r.document_name === documentName);
  const rule = subtype ? matches.find(r => r.subtype === subtype) : matches[0];
  if (!rule) {
    return { ok: false, error: 'Selected Uttar Pradesh document rule was not found.' };
  }
  return calculateUPByRuleId(rule.rule_id, inputs);
}

// ─── West Bengal ─────────────────────────────────────────────────────────────

export function getWBScheduleMeta() {
  return wbSchedule.source;
}

export function getWBRules() {
  return wbSchedule.rules;
}

export function getWBExpectedExamples() {
  return wbSchedule.expected_examples || [];
}

export function getWBConveyanceHistory() {
  return wbSchedule.conveyance_history || [];
}

export function calculateWBUserCharge(pageCount) {
  if (pageCount === null || pageCount === undefined || String(pageCount).trim() === '') {
    return { ok: false, error: 'Please enter a positive whole page count for the standard user charge.' };
  }
  const num = Number(String(pageCount).trim());
  if (!Number.isInteger(num) || num < 1) {
    return { ok: false, error: 'Page count must be a positive whole number (1 or greater).' };
  }
  const uc = wbSchedule.user_charge;
  const extraPages = Math.max(0, num - uc.included_pages);
  const amount = uc.base_inr + uc.extra_page_inr * extraPages;
  return {
    ok: true,
    pages: num,
    includedPages: uc.included_pages,
    extraPages,
    amount,
    formula: `₹${uc.base_inr} + ₹${uc.extra_page_inr} × max(0, ${num} − ${uc.included_pages})`,
  };
}

function matchWBBand(rules, amount) {
  return rules.find(r => {
    const lowOk = r.lower_exclusive_inr === null || amount > r.lower_exclusive_inr;
    const highOk = r.upper_inclusive_inr === null || amount <= r.upper_inclusive_inr;
    return lowOk && highOk;
  });
}

function getWBConveyanceRule(areaClass, marketValue) {
  const prefix = areaClass === 'rural' ? 'sale_rural_' : 'sale_urban_';
  const candidates = wbSchedule.rules.filter(r => r.rule_id.startsWith(prefix));
  return matchWBBand(candidates, marketValue);
}

function computeWBConveyanceDuty(areaClass, amount) {
  const convRule = getWBConveyanceRule(areaClass, amount);
  const duty = multiplyRateNearestRupee(amount, convRule.duty_rate);
  return { duty, rate: convRule.duty_rate, rule: convRule };
}

const WB_INSTRUMENT_GROUPS = [
  { instrument: 'Conveyance (Sale)', subtypes: ['Sale deed (Article 23)'] },
  {
    instrument: 'Agreement',
    subtypes: [
      'Sale or lease-cum-sale (Article 5(d))',
      'Under-construction flat / apartment (Article 5(d) proviso)',
      'Developer agreement (Article 5(f))',
    ],
  },
  { instrument: 'Gift', subtypes: ['Gift deed (Article 33)'] },
  { instrument: 'Exchange', subtypes: ['Exchange of properties (Article 31)'] },
  {
    instrument: 'Mortgage',
    subtypes: [
      'With possession (Article 40(a))',
      'Without possession (Article 40(b))',
    ],
  },
  {
    instrument: 'Lease',
    subtypes: [
      'Fixed rent only, up to 1 year — Art. 35(a)(i)',
      'Rent only, over 1 through 10 years — Art. 35(a)(ii)',
      'Rent only, over 10 through 30 years — Art. 35(a)(iii)',
      'Rent only, over 30 years or renewed — Art. 35(a)(iv)',
      'Fine, premium or advance, no rent, up to 30 years — Art. 35(b)(i)',
      'Fine, premium or advance, no rent, over 30 years / perpetual — Art. 35(b)(ii)',
      'Premium or advance plus rent, up to 30 years — Art. 35(c)(i)',
      'Premium or advance plus rent, over 30 years / perpetual — Art. 35(c)(ii)',
      'Lease following a stamped agreement — Art. 35 proviso',
    ],
  },
  { instrument: 'Power of attorney', subtypes: ['Developer POA (Article 48(g))'] },
  { instrument: 'Partnership', subtypes: ['Partnership deed (Article 46)'] },
  { instrument: 'Partition', subtypes: ['Partition deed (Article 45)'] },
  { instrument: 'Further charge', subtypes: ['Without possession (Article 32(b)(ii))'] },
  { instrument: 'Bond', subtypes: ['Bond (Item 3)'] },
  { instrument: 'Affidavit', subtypes: ['Ordinary chargeable affidavit (Article 4)'] },
  { instrument: 'Surrender of lease', subtypes: ['Surrender of lease (Article 61)'] },
  { instrument: 'Transfer of lease', subtypes: ['Transfer of lease (Article 63)'] },
  {
    instrument: 'Corporate conveyance',
    subtypes: [
      'Amalgamation or merger (Article 23A)',
      'Reconstruction or demerger (Article 23A)',
    ],
  },
];

export function getWBInstruments() {
  return WB_INSTRUMENT_GROUPS.map(g => g.instrument);
}

export function getWBSubtypes(instrument) {
  return WB_INSTRUMENT_GROUPS.find(g => g.instrument === instrument)?.subtypes || [];
}

function requireWBAreaClass(inputs) {
  if (inputs.areaClass !== 'rural' && inputs.areaClass !== 'urban') {
    return {
      ok: false,
      error: 'Please select the Article 23 area class (Panchayat area or Specified Urban / Notified / New Town area).',
    };
  }
  return { ok: true, value: inputs.areaClass };
}

function evaluateWBRegistrationFee(rule, basisAmount) {
  if (rule.fee_method === 'fixed') {
    return {
      verified: true,
      amount: rule.fee_fixed_inr,
      note: rule.registration_details,
    };
  }
  if (rule.fee_method === 'percent') {
    const raw = multiplyRateNearestRupee(basisAmount, rule.fee_rate);
    const amount = rule.fee_min_inr ? Math.max(rule.fee_min_inr, raw) : raw;
    return {
      verified: true,
      amount,
      note: `${(rule.fee_rate * 100).toFixed(0)}% of basis${rule.fee_min_inr ? `, min ₹${rule.fee_min_inr}` : ''}`,
    };
  }
  // verify_basis or confirm_deed_fee_valuation
  return {
    verified: false,
    amount: null,
    displayText: 'Needs official verification',
    note: rule.registration_details || 'Confirm fee basis under Article A',
  };
}

export function calculateWBByRuleId(ruleId, inputs = {}) {
  const rule = wbSchedule.rules.find(r => r.rule_id === ruleId);
  if (!rule) return { ok: false, error: `Unknown West Bengal rule_id: ${ruleId}` };

  let stampDuty = null;
  let stampDutyVerified = true;
  let basisAmount = null;
  let basisLabel = 'Fixed charge (no property value required)';
  let calculationSummary = rule.duty_details;
  let feeBasisAmount = null;
  let forcePendingFee = false;

  // Handle each duty_method cleanly
  if (rule.duty_method === 'fixed' || rule.duty_method === 'fixed_override' || rule.duty_method === 'exempt') {
    stampDuty = rule.duty_fixed_inr;
    calculationSummary = `Fixed ₹${stampDuty.toLocaleString('en-IN')}`;
  } else if (rule.duty_method === 'band_fixed') {
    const fieldLabel = rule.duty_basis === 'partnership_capital' ? 'Capital invested' : 'Property market value';
    const rawVal = rule.duty_basis === 'partnership_capital' ? inputs.capitalInvested : inputs.marketValue;
    const parsed = parseNonNegativeNumber(rawVal, fieldLabel);
    if (!parsed.ok) return parsed;
    basisAmount = parsed.value;
    basisLabel = fieldLabel;
    // Re-resolve exact band for the provided amount
    const prefix = rule.rule_id.startsWith('developer_agreement_')
      ? 'developer_agreement_'
      : rule.rule_id.startsWith('developer_poa_')
      ? 'developer_poa_'
      : 'partnership_';
    const bandRule = matchWBBand(wbSchedule.rules.filter(r => r.rule_id.startsWith(prefix)), basisAmount);
    stampDuty = bandRule.duty_fixed_inr;
    calculationSummary = `Band ₹${stampDuty.toLocaleString('en-IN')} (${bandRule.eligibility})`;
  } else if (rule.duty_method === 'percent' && rule.rule_id.startsWith('sale_')) {
    const mv = parseNonNegativeNumber(inputs.marketValue, 'Property market value');
    if (!mv.ok) return mv;
    const area = requireWBAreaClass(inputs);
    if (!area.ok) return area;
    basisAmount = mv.value;
    feeBasisAmount = mv.value;
    basisLabel = 'Property market value';
    const conv = computeWBConveyanceDuty(area.value, mv.value);
    stampDuty = conv.duty;
    calculationSummary = `${(conv.rate * 100).toFixed(0)}% of ₹${mv.value.toLocaleString('en-IN')} (Art. 23 ${area.value})`;
  } else if (rule.duty_method === 'percent') {
    const isBond = rule.duty_basis === 'secured_amount';
    const isPartition = rule.duty_basis === 'separated_shares_market_value';
    const val = parseNonNegativeNumber(
      isBond ? inputs.securedAmount : isPartition ? inputs.separatedShares : inputs.marketValue,
      isBond ? 'Secured amount' : isPartition ? 'Market value of separated shares' : 'Market value'
    );
    if (!val.ok) return val;
    basisAmount = val.value;
    feeBasisAmount = val.value;
    basisLabel = isBond ? 'Secured amount' : isPartition ? 'Separated shares market value' : 'Market value';
    stampDuty = multiplyRateNearestRupee(basisAmount, rule.duty_rate);
    calculationSummary = `${(rule.duty_rate * 100).toFixed(1)}% of ₹${basisAmount.toLocaleString('en-IN')}`;
  } else if (rule.duty_method === 'capped_percent') {
    if (rule.rule_id === 'lease_transfer_family' && (!inputs.isFamilyMember || !inputs.isResidential)) {
      return calculateWBByRuleId('lease_transfer_other', inputs);
    }
    const mv = parseNonNegativeNumber(inputs.marketValue, 'Property market value');
    if (!mv.ok) return mv;
    basisAmount = mv.value;
    feeBasisAmount = mv.value;
    basisLabel = 'Property market value';
    const raw = multiplyRateNearestRupee(mv.value, rule.duty_rate);
    stampDuty = Math.min(rule.duty_cap_inr, raw);
    calculationSummary = `${(rule.duty_rate * 100).toFixed(1)}% of ₹${mv.value.toLocaleString('en-IN')}, capped at ₹${rule.duty_cap_inr.toLocaleString('en-IN')}`;
  } else if (rule.duty_method === 'conditional_percent') {
    const mv = parseNonNegativeNumber(inputs.marketValue, 'Property market value');
    if (!mv.ok) return mv;
    basisAmount = mv.value;
    basisLabel = 'Property market value';
    if (!inputs.conditionsConfirmed) {
      stampDuty = null;
      stampDutyVerified = false;
      calculationSummary = 'Needs official verification (confirm plan sanction, eligibility & Art. 23 conditions)';
    } else {
      stampDuty = multiplyRateNearestRupee(mv.value, rule.duty_rate);
      calculationSummary = `${(rule.duty_rate * 100).toFixed(0)}% of ₹${mv.value.toLocaleString('en-IN')} (Art. 5(d) proviso)`;
    }
  } else if (rule.duty_method === 'ceil_step') {
    const sec = parseNonNegativeNumber(inputs.securedAmount, 'Secured amount');
    if (!sec.ok) return sec;
    basisAmount = sec.value;
    basisLabel = 'Secured amount';
    const steps = sec.value === 0 ? 0 : Math.ceil(sec.value / rule.step_size_inr);
    const raw = steps * rule.duty_per_step_inr;
    stampDuty = Math.min(rule.duty_cap_inr, raw);
    calculationSummary = `ceil(₹${sec.value.toLocaleString('en-IN')} / ₹${rule.step_size_inr}) × ₹${rule.duty_per_step_inr}, cap ₹${rule.duty_cap_inr.toLocaleString('en-IN')}`;
  } else if (rule.duty_method === 'conveyance') {
    if (rule.duty_basis === 'greater_property_market_value') {
      const v1 = parseNonNegativeNumber(inputs.propertyValue1, 'First property market value');
      if (!v1.ok) return v1;
      const v2 = parseNonNegativeNumber(inputs.propertyValue2, 'Second property market value');
      if (!v2.ok) return v2;
      basisAmount = Math.max(v1.value, v2.value);
      feeBasisAmount = basisAmount;
      basisLabel = 'Higher of the two property market values';
      if (inputs.mixedAreas) {
        stampDuty = null;
        stampDutyVerified = false;
        forcePendingFee = true;
        calculationSummary = 'Needs official verification (mixed-area exchange jurisdiction)';
      } else {
        const area = requireWBAreaClass(inputs);
        if (!area.ok) return area;
        const conv = computeWBConveyanceDuty(area.value, basisAmount);
        stampDuty = conv.duty;
        calculationSummary = `${(conv.rate * 100).toFixed(0)}% of ₹${basisAmount.toLocaleString('en-IN')} (Art. 23 ${area.value})`;
      }
    } else if (rule.duty_basis === '2_times_average_annual_rent' || rule.duty_basis === '3_times_average_annual_rent') {
      const mult = rule.duty_basis.startsWith('2_') ? 2 : 3;
      const rent = parseNonNegativeNumber(inputs.avgAnnualRent, 'Average annual rent');
      if (!rent.ok) return rent;
      const area = requireWBAreaClass(inputs);
      if (!area.ok) return area;
      basisAmount = rent.value * mult;
      basisLabel = `${mult} × average annual rent`;
      const conv = computeWBConveyanceDuty(area.value, basisAmount);
      stampDuty = conv.duty;
      calculationSummary = `${(conv.rate * 100).toFixed(0)}% of ₹${basisAmount.toLocaleString('en-IN')} (${mult}× avg annual rent)`;
    } else if (rule.duty_basis === 'premium_or_advance') {
      const prem = parseNonNegativeNumber(inputs.premium, 'Fine / premium / advance');
      if (!prem.ok) return prem;
      const area = requireWBAreaClass(inputs);
      if (!area.ok) return area;
      basisAmount = prem.value;
      basisLabel = 'Fine, premium or advance';
      const conv = computeWBConveyanceDuty(area.value, basisAmount);
      stampDuty = conv.duty;
      calculationSummary = `${(conv.rate * 100).toFixed(0)}% of ₹${basisAmount.toLocaleString('en-IN')}`;
    } else {
      const isSecured = rule.duty_basis === 'secured_amount';
      const val = parseNonNegativeNumber(isSecured ? inputs.securedAmount : inputs.marketValue, isSecured ? 'Secured amount' : 'Property market value');
      if (!val.ok) return val;
      const area = requireWBAreaClass(inputs);
      if (!area.ok) return area;
      basisAmount = val.value;
      feeBasisAmount = val.value;
      basisLabel = isSecured ? 'Secured amount' : 'Property market value';
      const conv = computeWBConveyanceDuty(area.value, basisAmount);
      stampDuty = conv.duty;
      calculationSummary = `${(conv.rate * 100).toFixed(0)}% of ₹${basisAmount.toLocaleString('en-IN')} (Art. 23 ${area.value})`;
    }
  } else if (rule.duty_method === 'bottomry_bond') {
    const rent = parseNonNegativeNumber(inputs.totalRentPayable, 'Total rent payable');
    if (!rent.ok) return rent;
    basisAmount = rent.value;
    basisLabel = 'Total rent payable (<= 1 year)';
    stampDuty = multiplyRateNearestRupee(basisAmount, rule.duty_rate);
    calculationSummary = `4% of ₹${basisAmount.toLocaleString('en-IN')} (Art. 16 bond duty)`;
  } else if (rule.duty_method === 'sum_duties') {
    const yrs = parseNonNegativeNumber(inputs.leaseYears, 'Lease term (years)');
    if (!yrs.ok) return yrs;
    if (yrs.value <= 0 || yrs.value > 30) return { ok: false, error: 'Lease term must be between 1 and 30 years for Art. 35(c)(i).' };
    const rent = parseNonNegativeNumber(inputs.avgAnnualRent, 'Average annual rent');
    if (!rent.ok) return rent;
    const prem = parseNonNegativeNumber(inputs.premium, 'Fine / premium / advance');
    if (!prem.ok) return prem;
    const area = requireWBAreaClass(inputs);
    if (!area.ok) return area;

    const premDuty = computeWBConveyanceDuty(area.value, prem.value).duty;
    let rentDuty = 0;
    if (yrs.value <= 1) rentDuty = multiplyRateNearestRupee(rent.value * yrs.value, 0.04);
    else if (yrs.value <= 10) rentDuty = computeWBConveyanceDuty(area.value, rent.value * 2).duty;
    else rentDuty = computeWBConveyanceDuty(area.value, rent.value * 3).duty;

    basisAmount = prem.value + rent.value;
    basisLabel = 'Rent + premium / advance';
    stampDuty = premDuty + rentDuty;
    calculationSummary = `Rent duty ₹${rentDuty.toLocaleString('en-IN')} + premium duty ₹${premDuty.toLocaleString('en-IN')}`;
  } else if (rule.duty_method === 'higher_of_duties') {
    const mv = parseNonNegativeNumber(inputs.marketValue, 'Leased property market value');
    if (!mv.ok) return mv;
    const rent = parseNonNegativeNumber(inputs.avgAnnualRent, 'Average annual rent');
    if (!rent.ok) return rent;
    const prem = parseNonNegativeNumber(inputs.premium, 'Fine / premium / advance');
    if (!prem.ok) return prem;
    const area = requireWBAreaClass(inputs);
    if (!area.ok) return area;

    const mvDuty = computeWBConveyanceDuty(area.value, mv.value).duty;
    const rentPremDuty = computeWBConveyanceDuty(area.value, rent.value * 3).duty + computeWBConveyanceDuty(area.value, prem.value).duty;
    basisAmount = Math.max(mv.value, rent.value * 3 + prem.value);
    basisLabel = 'Higher of market-value duty and (3× avg annual rent + premium) duties';
    stampDuty = Math.max(mvDuty, rentPremDuty);
    calculationSummary = `max(MV duty ₹${mvDuty.toLocaleString('en-IN')}, rent+prem duty ₹${rentPremDuty.toLocaleString('en-IN')})`;
  } else if (rule.duty_method === 'cap_prior_duty') {
    const other = parseNonNegativeNumber(inputs.otherwisePayableDuty, 'Otherwise payable lease duty');
    if (!other.ok) return other;
    basisAmount = other.value;
    basisLabel = 'Otherwise payable lease duty';
    stampDuty = Math.min(rule.duty_cap_inr, other.value);
    calculationSummary = `min(₹${rule.duty_cap_inr}, ₹${other.value.toLocaleString('en-IN')})`;
  } else if (rule.duty_method === 'corporate_cap') {
    const shares = parseNonNegativeNumber(inputs.sharesPlusConsideration, 'Aggregate share market value + consideration');
    if (!shares.ok) return shares;
    const wbProp = parseNonNegativeNumber(inputs.wbImmovableValue, 'Transferor WB immovable property market value');
    if (!wbProp.ok) return wbProp;
    const area = requireWBAreaClass(inputs);
    if (!area.ok) return area;
    basisAmount = shares.value;
    basisLabel = 'Aggregate shares + consideration';
    const convDuty = computeWBConveyanceDuty(area.value, shares.value).duty;
    const cap = Math.max(multiplyRateNearestRupee(wbProp.value, 0.02), multiplyRateNearestRupee(shares.value, 0.005));
    stampDuty = Math.min(convDuty, cap);
    calculationSummary = `min(conveyance ₹${convDuty.toLocaleString('en-IN')}, cap ₹${cap.toLocaleString('en-IN')}) — manual review`;
  }

  // Registration fee evaluation
  let fee;
  if (forcePendingFee || rule.fee_method === 'verify_basis' || rule.fee_basis === 'confirm_deed_fee_valuation') {
    fee = {
      verified: false,
      amount: null,
      displayText: 'Needs official verification',
      note: rule.registration_details || 'Confirm fee valuation basis under Article A',
    };
  } else {
    fee = evaluateWBRegistrationFee(rule, feeBasisAmount ?? basisAmount ?? 0);
  }

  // Optional standard user charge
  let userCharge = null;
  if (inputs.includeUserCharge) {
    const uc = calculateWBUserCharge(inputs.pageCount);
    if (!uc.ok) return uc;
    userCharge = uc;
  }

  const total = stampDutyVerified && stampDuty !== null && fee.verified && fee.amount !== null
    ? stampDuty + fee.amount
    : null;

  return {
    ok: true,
    state: 'west_bengal',
    ruleId: rule.rule_id,
    item: rule.item,
    instrument: rule.instrument,
    article: rule.article,
    eligibility: rule.eligibility,
    basisAmount,
    basisLabel,
    calculationSummary,
    stampDuty,
    stampDutyVerified,
    stampDutyDisplay: stampDutyVerified ? null : 'Needs official verification',
    registrationFee: fee.amount,
    registrationFeeVerified: fee.verified,
    registrationFeeDisplay: fee.verified ? null : fee.displayText,
    registrationNote: fee.note,
    total,
    userCharge,
    sourceUrl: rule.additional_official_source || wbSchedule.source.official_url,
    conditionsAndExceptions: rule.conditions_and_exceptions,
  };
}

export function calculateWBDuty(instrument, subtype, inputs = {}) {
  let ruleId = null;

  switch (instrument) {
    case 'Conveyance (Sale)': {
      const mv = parseNonNegativeNumber(inputs.marketValue, 'Property market value');
      if (!mv.ok) return mv;
      const area = requireWBAreaClass(inputs);
      if (!area.ok) return area;
      ruleId = getWBConveyanceRule(area.value, mv.value).rule_id;
      break;
    }
    case 'Agreement': {
      if (subtype === 'Sale or lease-cum-sale (Article 5(d))') ruleId = 'sale_agreement';
      else if (subtype === 'Under-construction flat / apartment (Article 5(d) proviso)') ruleId = 'flat_agreement';
      else {
        const mv = parseNonNegativeNumber(inputs.marketValue, 'Property market value');
        if (!mv.ok) return mv;
        ruleId = matchWBBand(wbSchedule.rules.filter(r => r.rule_id.startsWith('developer_agreement_')), mv.value).rule_id;
      }
      break;
    }
    case 'Gift':
      ruleId = inputs.isFamilyMember ? 'gift_family' : 'gift_other';
      break;
    case 'Exchange':
      ruleId = 'exchange';
      break;
    case 'Mortgage':
      ruleId = subtype === 'With possession (Article 40(a))' ? 'mortgage_possession' : 'mortgage_no_possession';
      break;
    case 'Lease': {
      const map = {
        'Fixed rent only, up to 1 year — Art. 35(a)(i)': 'lease_a1',
        'Rent only, over 1 through 10 years — Art. 35(a)(ii)': 'lease_a2',
        'Rent only, over 10 through 30 years — Art. 35(a)(iii)': 'lease_a3',
        'Rent only, over 30 years or renewed — Art. 35(a)(iv)': 'lease_a4',
        'Fine, premium or advance, no rent, up to 30 years — Art. 35(b)(i)': 'lease_b1',
        'Fine, premium or advance, no rent, over 30 years / perpetual — Art. 35(b)(ii)': 'lease_b2',
        'Premium or advance plus rent, up to 30 years — Art. 35(c)(i)': 'lease_c1',
        'Premium or advance plus rent, over 30 years / perpetual — Art. 35(c)(ii)': 'lease_c2',
        'Lease following a stamped agreement — Art. 35 proviso': 'lease_prior_agreement',
      };
      ruleId = map[subtype] || 'lease_a1';
      break;
    }
    case 'Power of attorney': {
      // Article 48(g) prior-duty exception takes precedence over developer POA bands
      if (inputs.priorDutyPaid) {
        ruleId = 'poa_prior_agreement';
      } else {
        const mv = parseNonNegativeNumber(inputs.marketValue, 'Property market value');
        if (!mv.ok) return mv;
        ruleId = matchWBBand(wbSchedule.rules.filter(r => r.rule_id.startsWith('developer_poa_')), mv.value).rule_id;
      }
      break;
    }
    case 'Partnership': {
      const cap = parseNonNegativeNumber(inputs.capitalInvested, 'Capital invested');
      if (!cap.ok) return cap;
      ruleId = matchWBBand(wbSchedule.rules.filter(r => r.rule_id.startsWith('partnership_')), cap.value).rule_id;
      break;
    }
    case 'Partition':
      ruleId = 'partition';
      break;
    case 'Further charge':
      ruleId = 'further_charge';
      break;
    case 'Bond':
      ruleId = 'bond';
      break;
    case 'Affidavit':
      ruleId = 'affidavit';
      break;
    case 'Surrender of lease':
      ruleId = inputs.originalLeaseExempt ? 'surrender_exempt' : 'surrender_taxable';
      break;
    case 'Transfer of lease':
      ruleId = inputs.isFamilyMember && inputs.isResidential ? 'lease_transfer_family' : 'lease_transfer_other';
      break;
    case 'Corporate conveyance':
      ruleId = subtype === 'Amalgamation or merger (Article 23A)' ? 'company_merger' : 'company_demerger';
      break;
    default:
      return { ok: false, error: `Unknown West Bengal instrument: ${instrument}` };
  }

  return calculateWBByRuleId(ruleId, inputs);
}

// ---------------------------------------------------------------------------
// Andhra Pradesh (Document catalogue + Duty rules + Portal quotes)
// ---------------------------------------------------------------------------

const AP_CALCULATOR_URL = 'https://registration.ap.gov.in/igrs/DutyFeeCalculator/Property';
const AP_SPECIALTY_MORTGAGE_LIMITS = {
  '02/11': 10000,
  '02/13': 30000,
  '02/14': 15000,
  '02/15': 6500,
};

export function getAPScheduleMeta() {
  return {
    calculatorUrl: AP_CALCULATOR_URL,
    stampSchedulePdf: 'StamDutyFee.pdf',
    registrationFeePdf: 'RegistrationFees.pdf',
    totalDocuments: apSchedule.catalogue.length,
    totalDutyRules: apSchedule.duty_rules.length,
    totalPortalQuotes: apSchedule.portal_quotes.length,
    workbook: apSchedule.source?.workbook || 'Andhra_Pradesh_Stamp_Duty.xlsx',
  };
}

export function getAPCategories() {
  const seen = new Set();
  const categories = [];
  for (const doc of apSchedule.catalogue) {
    const majorCode = doc.deed_code.split('/')[0];
    if (!seen.has(majorCode)) {
      seen.add(majorCode);
      categories.push({
        major_code: majorCode,
        type_en: doc.type_en,
        type_bilingual: doc.type_bilingual,
      });
    }
  }
  return categories;
}

export function getAPDocumentsByCategory(majorCodeOrTypeEn) {
  const ruledCodes = new Set(apSchedule.duty_rules.map((r) => r.deed_code).filter(Boolean));
  return apSchedule.catalogue
    .filter((doc) => doc.deed_code.split('/')[0] === majorCodeOrTypeEn || doc.type_en === majorCodeOrTypeEn)
    .map((doc) => ({
      ...doc,
      has_duty_rule: ruledCodes.has(doc.deed_code),
    }));
}

export function getAPDocumentByCode(deedCode) {
  return apSchedule.catalogue.find((doc) => doc.deed_code === deedCode) || null;
}

export function getAPPortalQuotes(deedCode) {
  return apSchedule.portal_quotes.filter((q) => q.deed_code === deedCode);
}

export function getAPDutyRules(deedCode) {
  return apSchedule.duty_rules.filter((r) => r.deed_code === deedCode);
}

function parseOptionalNonNegative(value, label) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { ok: true, provided: false, value: null };
  }
  const parsed = parseNonNegativeNumber(value, label);
  if (!parsed.ok) return parsed;
  return { ok: true, provided: true, value: parsed.value };
}

export function calculateAPDuty(deedCode, inputs = {}) {
  const doc = getAPDocumentByCode(deedCode);
  if (!doc) {
    return { ok: false, error: 'Please select a valid Andhra Pradesh document subtype.' };
  }

  const propertyAvailable = Boolean(inputs.propertyAvailable);
  const consParsed = parseOptionalNonNegative(inputs.consideration, 'consideration');
  if (!consParsed.ok) return consParsed;

  const mvParsed = parseOptionalNonNegative(inputs.marketValue, 'market value');
  if (!mvParsed.ok) return mvParsed;

  const loanParsed = parseOptionalNonNegative(inputs.loanAmount, 'amount secured');
  if (!loanParsed.ok) return loanParsed;

  const mv2Parsed = parseOptionalNonNegative(inputs.propertyValue2, 'second property market value');
  if (!mv2Parsed.ok) return mv2Parsed;

  // Specialty mortgages: never use an above-limit sample to grant a concession
  const specialtyLimit = AP_SPECIALTY_MORTGAGE_LIMITS[deedCode];
  if (specialtyLimit !== undefined) {
    const checkAmount = loanParsed.provided ? loanParsed.value : consParsed.value;
    if (checkAmount !== null && checkAmount > specialtyLimit) {
      return {
        ok: true,
        state: 'andhra_pradesh',
        deedCode,
        doc,
        mode: 'needs_official_calculation',
        propertyAvailable,
        loanLimitExceeded: true,
        loanLimit: specialtyLimit,
        loanLimitWarning: `Amount (₹${checkAmount.toLocaleString('en-IN')}) exceeds the stated loan limit (₹${specialtyLimit.toLocaleString('en-IN')}) for ${doc.nature_en}. Do not apply the specialty concession; verify on the AP IGRS calculator.`,
        stampDuty: null,
        transferDuty: null,
        registrationFee: null,
        userCharges: null,
        total: null,
        basis: checkAmount,
        basisLabel: 'Entered amount (exceeds specialty loan limit)',
        article: null,
        pdfPage: null,
        rateLabel: 'Needs official calculation',
        conditions: 'Above loan limit in label',
        calculatorUrl: AP_CALCULATOR_URL,
      };
    }
  }

  const matchingRules = getAPDutyRules(deedCode);
  const primaryRule = matchingRules[0] || null;

  // Exact Portal Quote match: only when propertyAvailable is unchecked, MV is 0/blank,
  // and no property-dependent lease/exchange inputs override it.
  const hasLeaseSpecificInputs =
    deedCode === '07/01' &&
    (propertyAvailable ||
      inputs.isPerpetual ||
      (inputs.leaseTermYears !== undefined && String(inputs.leaseTermYears).trim() !== '') ||
      (inputs.totalRent !== undefined && String(inputs.totalRent).trim() !== '') ||
      (inputs.averageAnnualRent !== undefined && String(inputs.averageAnnualRent).trim() !== '') ||
      (inputs.premiumOrAdvance !== undefined && String(inputs.premiumOrAdvance).trim() !== '') ||
      (inputs.improvementsLumpSum !== undefined && String(inputs.improvementsLumpSum).trim() !== ''));

  const isNoPropertyQuoteEligible =
    !propertyAvailable &&
    (!mvParsed.provided || mvParsed.value === 0) &&
    !hasLeaseSpecificInputs &&
    !mv2Parsed.provided &&
    consParsed.provided;

  if (isNoPropertyQuoteEligible) {
    const exactQuote = apSchedule.portal_quotes.find(
      (q) =>
        q.deed_code === deedCode &&
        q.consideration === consParsed.value &&
        q.market_value === 0 &&
        q.eligibility !== 'Above loan limit in label'
    );
    if (exactQuote) {
      return {
        ok: true,
        state: 'andhra_pradesh',
        deedCode,
        doc,
        mode: 'portal_quote',
        propertyAvailable: false,
        loanLimitExceeded: false,
        stampDuty: exactQuote.stamp_duty,
        transferDuty: exactQuote.transfer_duty,
        registrationFee: exactQuote.registration_fee,
        userCharges: exactQuote.user_charges,
        total: exactQuote.total,
        basis: exactQuote.consideration,
        basisLabel: 'Exact portal quote (Property details unchecked, Market value ₹0)',
        article: primaryRule?.article || null,
        pdfPage: primaryRule?.pdf_page || null,
        rateLabel: 'Exact AP IGRS portal observation',
        conditions: exactQuote.eligibility,
        calculatorUrl: AP_CALCULATOR_URL,
      };
    }
  }

  // No explicit rule in Duty rules -> Needs official calculation
  if (matchingRules.length === 0) {
    return {
      ok: true,
      state: 'andhra_pradesh',
      deedCode,
      doc,
      mode: 'needs_official_calculation',
      propertyAvailable,
      loanLimitExceeded: false,
      stampDuty: null,
      transferDuty: null,
      registrationFee: null,
      userCharges: null,
      total: null,
      basis: mvParsed.provided ? mvParsed.value : consParsed.value,
      basisLabel: 'Unmapped subtype in Duty rules',
      article: null,
      pdfPage: null,
      rateLabel: 'Needs official calculation',
      conditions: 'Blank rule mapping in Document catalogue; verify on the AP IGRS portal.',
      calculatorUrl: AP_CALCULATOR_URL,
    };
  }

  // Evaluate explicit Duty rules (stamp duty only; transfer/reg/user charges need official calculation)
  let stampDuty = null;
  let basis = null;
  let basisLabel = '';
  let rateLabel = '';
  let article = primaryRule.article;
  let pdfPage = primaryRule.pdf_page;
  let conditions = primaryRule.conditions || '';
  let capApplied = false;

  const requireBasisFromConsOrMv = (requireMvWhenPropertyAvailable = true) => {
    if (propertyAvailable && requireMvWhenPropertyAvailable && !mvParsed.provided) {
      return { ok: false, error: 'Please enter the property market value when property details are available.' };
    }
    if (!consParsed.provided && !mvParsed.provided) {
      return { ok: false, error: 'Please enter the consideration or market value.' };
    }
    return { ok: true };
  };

  switch (deedCode) {
    case '01/01': {
      if (!consParsed.provided) return { ok: false, error: 'Please enter the consideration amount.' };
      if (propertyAvailable && !mvParsed.provided) {
        return { ok: false, error: 'Please enter the property market value when property details are available.' };
      }
      basis = Math.max(consParsed.value, mvParsed.provided ? mvParsed.value : 0);
      basisLabel = mvParsed.provided ? 'Higher of consideration and market value' : 'Consideration';
      stampDuty = multiplyRateNearestRupee(basis, 0.05);
      rateLabel = '5% (Art. 47-A)';
      break;
    }
    case '01/02':
    case '01/03':
    case '01/11':
    case '01/09':
    case '01/10': {
      const req = requireBasisFromConsOrMv(true);
      if (!req.ok) return req;
      basis = Math.max(consParsed.provided ? consParsed.value : 0, mvParsed.provided ? mvParsed.value : 0);
      basisLabel = mvParsed.provided && consParsed.provided
        ? 'Higher of consideration and market value (Art. 6(B))'
        : mvParsed.provided
          ? 'Market value (Art. 6(B))'
          : 'Consideration (Art. 6(B))';
      stampDuty = multiplyRateNearestRupee(basis, primaryRule.rate);
      rateLabel = `${(primaryRule.rate * 100).toFixed(1).replace(/\.0$/, '')}% (${primaryRule.article})`;
      break;
    }
    case '02/01': {
      const amount = loanParsed.provided ? loanParsed.value : consParsed.value;
      if (amount === null) return { ok: false, error: 'Please enter the amount secured.' };
      basis = amount;
      basisLabel = 'Amount secured';
      stampDuty = multiplyRateNearestRupee(basis, 0.02);
      rateLabel = '2% (Art. 35(a))';
      break;
    }
    case '02/02': {
      if (inputs.isGovtOrUdaCompliance) {
        basis = null;
        basisLabel = 'Fixed (Govt / Local body / UDA building or layout compliance)';
        stampDuty = 5000;
        rateLabel = 'Fixed ₹5,000 (Art. 35(b))';
      } else {
        const amount = loanParsed.provided ? loanParsed.value : consParsed.value;
        if (amount === null) return { ok: false, error: 'Please enter the amount secured.' };
        basis = amount;
        basisLabel = 'Amount secured';
        stampDuty = multiplyRateNearestRupee(basis, 0.005);
        rateLabel = '0.5% (Art. 35(b))';
      }
      break;
    }
    case '02/08': {
      const amount = loanParsed.provided ? loanParsed.value : consParsed.value;
      if (amount === null) return { ok: false, error: 'Please enter the amount secured.' };
      basis = amount;
      basisLabel = 'Amount secured';
      const raw = multiplyRateNearestRupee(basis, 0.005);
      capApplied = raw > 50000;
      stampDuty = Math.min(raw, 50000);
      rateLabel = '0.5% capped at ₹50,000 (Art. 7(a))';
      break;
    }
    case '03/01': {
      if (!mvParsed.provided) return { ok: false, error: 'Please enter the property market value.' };
      basis = mvParsed.value;
      basisLabel = 'Property market value';
      const rate = inputs.isQualifyingRelative ? 0.02 : 0.05;
      stampDuty = multiplyRateNearestRupee(basis, rate);
      rateLabel = inputs.isQualifyingRelative
        ? '2% (Art. 29 — qualifying relative / govt / local body / UDA)'
        : '5% (Art. 29 — other gift)';
      break;
    }
    case '03/02': {
      const req = requireBasisFromConsOrMv(false);
      if (!req.ok) return req;
      basis = Math.max(consParsed.provided ? consParsed.value : 0, mvParsed.provided ? mvParsed.value : 0);
      basisLabel = 'Amount or market value of property settled';
      stampDuty = multiplyRateNearestRupee(basis, 0.02);
      rateLabel = '2% (Art. 49 A(a) — qualifying family)';
      break;
    }
    case '03/03': {
      if (!mvParsed.provided) return { ok: false, error: 'Please enter the property market value.' };
      basis = mvParsed.value;
      basisLabel = 'Property market value';
      stampDuty = multiplyRateNearestRupee(basis, 0.03);
      rateLabel = '3% (Art. 49 A(b) — other settlement)';
      break;
    }
    case '06/01': {
      if (!mvParsed.provided || !mv2Parsed.provided) {
        return { ok: false, error: 'Please enter the market values of both exchanged properties.' };
      }
      basis = Math.max(mvParsed.value, mv2Parsed.value);
      basisLabel = 'Market value of highest-valued property exchanged';
      stampDuty = multiplyRateNearestRupee(basis, 0.04);
      rateLabel = '4% (Art. 27)';
      break;
    }
    case '07/01': {
      const isPerpetual = Boolean(inputs.isPerpetual);
      const termParsed = parseOptionalNonNegative(inputs.leaseTermYears, 'lease term (years)');
      if (!termParsed.ok) return termParsed;
      const totalRentParsed = parseOptionalNonNegative(inputs.totalRent, 'total rent');
      if (!totalRentParsed.ok) return totalRentParsed;
      const aarParsed = parseOptionalNonNegative(inputs.averageAnnualRent, 'average annual rent');
      if (!aarParsed.ok) return aarParsed;
      const premParsed = parseOptionalNonNegative(inputs.premiumOrAdvance, 'fine, premium or advance');
      if (!premParsed.ok) return premParsed;
      const impParsed = parseOptionalNonNegative(inputs.improvementsLumpSum, 'improvements lump sum');
      if (!impParsed.ok) return impParsed;

      let rentDuty = 0;
      const parts = [];

      if (isPerpetual || (termParsed.provided && termParsed.value > 30)) {
        if (!mvParsed.provided) {
          return { ok: false, error: 'Please enter the property market value for a lease over 30 years or in perpetuity.' };
        }
        rentDuty = multiplyRateNearestRupee(mvParsed.value, 0.03);
        basis = mvParsed.value;
        basisLabel = 'Property market value (lease > 30 years or perpetual)';
        parts.push('3% of market value');
        pdfPage = 13;
      } else if (termParsed.provided) {
        const yrs = termParsed.value;
        if (yrs < 1) {
          if (!totalRentParsed.provided) return { ok: false, error: 'Please enter total rent for a lease under 1 year.' };
          rentDuty = multiplyRateNearestRupee(totalRentParsed.value, 0.004);
          basis = totalRentParsed.value;
          basisLabel = 'Total rent (lease < 1 year)';
          parts.push('0.4% of total rent');
          pdfPage = 12;
        } else {
          if (!aarParsed.provided) return { ok: false, error: 'Please enter average annual rent.' };
          basis = aarParsed.value;
          let rentRate = 0.01;
          if (yrs <= 5) {
            rentRate = inputs.isResidentialLease ? 0.005 : 0.01;
            basisLabel = `Average annual rent (1–5 years, ${inputs.isResidentialLease ? 'residential' : 'other'})`;
          } else if (yrs <= 10) {
            rentRate = inputs.isResidentialLease ? 0.01 : 0.02;
            basisLabel = `Average annual rent (5–10 years, ${inputs.isResidentialLease ? 'residential' : 'other'})`;
          } else if (yrs <= 20) {
            rentRate = 0.06;
            basisLabel = 'Average annual rent (10–20 years)';
            pdfPage = 13;
          } else {
            rentRate = 0.15;
            basisLabel = 'Average annual rent (20–30 years)';
            pdfPage = 13;
          }
          rentDuty = multiplyRateNearestRupee(aarParsed.value, rentRate);
          parts.push(`${(rentRate * 100).toFixed(1).replace(/\.0$/, '')}% of average annual rent`);
        }
      } else if (!premParsed.provided && !impParsed.provided) {
        return { ok: false, error: 'Please enter the lease term (or perpetual) and rent/market value, or premium/improvements.' };
      }

      let extraDuty = 0;
      if (premParsed.provided && premParsed.value > 0) {
        extraDuty += multiplyRateNearestRupee(premParsed.value, 0.02);
        parts.push('2% of premium/advance');
        if (basis === null) {
          basis = premParsed.value;
          basisLabel = 'Fine, premium or advance (Art. 31(b))';
        }
      }
      if (impParsed.provided && impParsed.value > 0) {
        extraDuty += multiplyRateNearestRupee(impParsed.value, 0.02);
        parts.push('2% of improvements lump sum');
      }

      stampDuty = rentDuty + extraDuty;
      article = '31(a)–(d)';
      rateLabel = parts.join(' + ');
      conditions = 'Resolve shared endpoints from the detailed clauses before quoting at a boundary.';
      break;
    }
    case '09/05': {
      basis = null;
      basisLabel = 'Fixed (Qualifying GPA in favour of family member)';
      stampDuty = 1000;
      rateLabel = 'Fixed ₹1,000 (Art. 42)';
      break;
    }
    case '30/01': {
      basis = null;
      basisLabel = 'Fixed (Adoption deed)';
      stampDuty = 35;
      rateLabel = 'Fixed ₹35 (Art. 3)';
      break;
    }
    case '31/01': {
      basis = null;
      basisLabel = 'Fixed (Chargeable affidavit)';
      stampDuty = 10;
      rateLabel = 'Fixed ₹10 (Art. 4)';
      break;
    }
    default:
      return {
        ok: true,
        state: 'andhra_pradesh',
        deedCode,
        doc,
        mode: 'needs_official_calculation',
        propertyAvailable,
        loanLimitExceeded: false,
        stampDuty: null,
        transferDuty: null,
        registrationFee: null,
        userCharges: null,
        total: null,
        basis: null,
        basisLabel: 'Needs official calculation',
        article: primaryRule.article,
        pdfPage: primaryRule.pdf_page,
        rateLabel: 'Needs official calculation',
        conditions: primaryRule.conditions || '',
        calculatorUrl: AP_CALCULATOR_URL,
      };
  }

  return {
    ok: true,
    state: 'andhra_pradesh',
    deedCode,
    doc,
    mode: 'duty_rule',
    propertyAvailable,
    loanLimitExceeded: false,
    stampDuty,
    transferDuty: null,
    registrationFee: null,
    userCharges: null,
    total: null,
    basis,
    basisLabel,
    article,
    pdfPage,
    rateLabel,
    capApplied,
    conditions,
    calculatorUrl: AP_CALCULATOR_URL,
  };
}

// ---------------------------------------------------------------------------
// Uttarakhand (Published schedule + Rules + Notice index + Examples)
// ---------------------------------------------------------------------------

const UK_FEE_CAP = 50000; // Notice 1 (16 Nov 2025): ₹50,000 replaces ₹25,000 in clause (a)
const UK_WOMAN_THRESHOLD = 2500000;
const UK_SOURCES_URL = 'https://registration.uk.gov.in/document/schedule-of-stamp-duty-and-registration-fee/';
const UK_NOTICES_URL = 'https://registration.uk.gov.in/stampduty-registration-fee/';

export function getUttarakhandScheduleMeta() {
  return {
    sourceChecked: uttarakhandSchedule.start_here?.['Source checked'] || '2026-12-12',
    scheduleUrl: UK_SOURCES_URL,
    noticesUrl: UK_NOTICES_URL,
    totalItems: uttarakhandSchedule.published_schedule.length,
    instrumentCount: uttarakhandSchedule.published_schedule.filter((p) => p.kind === 'instrument').length,
    serviceCount: uttarakhandSchedule.published_schedule.filter((p) => p.kind === 'service').length,
    totalRules: uttarakhandSchedule.rules.length,
    totalExamples: uttarakhandSchedule.examples.length,
    feeCapNotice: 'Notice 1 (16 Nov 2025): ₹50,000 fee cap replaces ₹25,000 in clause (a).',
  };
}

export function getUttarakhandInstruments(includeServices = false) {
  return uttarakhandSchedule.published_schedule.filter((item) =>
    includeServices ? true : item.kind === 'instrument'
  );
}

export function getUttarakhandServices() {
  return uttarakhandSchedule.published_schedule.filter((item) => item.kind === 'service');
}

export function getUttarakhandSubtypes(itemNumber) {
  const num = Number(itemNumber);
  return uttarakhandSchedule.rules.filter((r) => r.item === num);
}

export function getUttarakhandRuleById(ruleId) {
  return uttarakhandSchedule.rules.find((r) => r.rule_id === ruleId) || null;
}

export function getUttarakhandPublishedItem(itemNumber) {
  const num = Number(itemNumber);
  return uttarakhandSchedule.published_schedule.find((p) => p.item === num) || null;
}

export function getUttarakhandExamples() {
  return uttarakhandSchedule.examples;
}

function ukRegFee2PctCapped(value) {
  return Math.min(multiplyRateNearestRupee(value, 0.02), UK_FEE_CAP);
}

function ukRoundUpTo10(amount) {
  return Math.ceil(amount / 10) * 10;
}

function ukParsePaiseStep(amount, firstLimit, firstRateOrFixed, stepSize, stepDuty, isFirstFixed = false) {
  if (amount <= firstLimit) {
    return isFirstFixed ? firstRateOrFixed : Math.round(amount * firstRateOrFixed * 100) / 100;
  }
  const base = isFirstFixed ? firstRateOrFixed : Math.round(firstLimit * firstRateOrFixed * 100) / 100;
  const steps = Math.ceil((amount - firstLimit) / stepSize);
  return Math.round((base + steps * stepDuty) * 100) / 100;
}

function calculateUKService(itemNum, inputs) {
  const pub = getUttarakhandPublishedItem(itemNum);
  if (!pub) return { ok: false, error: `Unknown Uttarakhand service item: ${itemNum}` };

  const yearsParsed = parseOptionalNonNegative(inputs.searchYears, 'number of years');
  if (!yearsParsed.ok) return yearsParsed;
  const pagesParsed = parseOptionalNonNegative(inputs.pageCount, 'page count');
  if (!pagesParsed.ok) return pagesParsed;

  let courtOrStampFee = 0;
  let serviceFee = null;
  let basisLabel = pub.document_or_service;
  let dutyCalculation = pub.stamp_duty_published || 'NA';
  let feeCalculation = pub.registration_fee_published || 'NA';

  switch (itemNum) {
    case 44: {
      if (!yearsParsed.provided) return { ok: false, error: 'Please enter the number of years to search.' };
      courtOrStampFee = 2;
      serviceFee = 5 * Math.ceil(yearsParsed.value) + 5;
      dutyCalculation = '₹2 court fee';
      feeCalculation = `₹5/yr × ${Math.ceil(yearsParsed.value)} + ₹5 application fee`;
      break;
    }
    case 45: {
      if (!yearsParsed.provided) return { ok: false, error: 'Please enter the number of years to search.' };
      courtOrStampFee = 0;
      serviceFee = Math.min(5 * Math.ceil(yearsParsed.value), 100) + 5;
      dutyCalculation = 'NA';
      feeCalculation = `min(₹5/yr × ${Math.ceil(yearsParsed.value)}, ₹100) + ₹5 application fee`;
      break;
    }
    case 46:
    case 48:
    case 50: {
      if (!pagesParsed.provided || pagesParsed.value < 1) {
        return { ok: false, error: 'Please enter a positive page count.' };
      }
      const mult = itemNum === 46 ? 1 : itemNum === 48 ? 2 : 3;
      const baseFee = Math.max(100, 2 * Math.ceil(pagesParsed.value));
      courtOrStampFee = 2;
      serviceFee = baseFee * mult;
      dutyCalculation = '₹2 court fee';
      feeCalculation = mult === 1
        ? `max(₹100, ₹2 × ${Math.ceil(pagesParsed.value)} pages)`
        : `${mult}× general copy fee (${baseFee})`;
      break;
    }
    case 54: {
      const after90 = Boolean(inputs.marriageAfter90Days);
      courtOrStampFee = 0;
      serviceFee = after90 ? 200 : 101;
      dutyCalculation = 'NA';
      feeCalculation = after90 ? '₹200 (after 90 days)' : '₹101 (within 90 days)';
      break;
    }
    default: {
      courtOrStampFee = 0;
      serviceFee = 0;
      dutyCalculation = 'NA';
      feeCalculation = 'NA (no separate fee listed)';
    }
  }

  return {
    ok: true,
    state: 'uttarakhand',
    isService: true,
    item: itemNum,
    ruleId: `service_${itemNum}`,
    documentName: pub.document_or_service,
    caseLabel: 'Department service / search / copy',
    pdfPage: pub.pdf_page,
    stampDuty: courtOrStampFee,
    registrationFee: serviceFee,
    total: serviceFee !== null ? courtOrStampFee + serviceFee : null,
    dutyBasis: basisLabel,
    dutyCalculation,
    feeBasis: basisLabel,
    feeCalculation,
    eligibilityNotes: 'Separate department service (excluded from property stamp-duty totals).',
    additionalSource: UK_SOURCES_URL,
  };
}

export function calculateUttarakhandDuty(itemOrRuleId, inputs = {}) {
  // Allow calling with a service item number (44-54) or ruleId
  if (typeof itemOrRuleId === 'number' && itemOrRuleId >= 44 && itemOrRuleId <= 54) {
    return calculateUKService(itemOrRuleId, inputs);
  }
  if (typeof itemOrRuleId === 'string' && itemOrRuleId.startsWith('service_')) {
    return calculateUKService(Number(itemOrRuleId.replace('service_', '')), inputs);
  }

  // Priority routing: RERA promoter-to-allottee agreement before ordinary agreement (Notice 25.3)
  let effectiveRuleId = itemOrRuleId;
  if ((effectiveRuleId === 'agreement' || effectiveRuleId === 'agreement_possession') && inputs.isReraPromoterAllottee) {
    effectiveRuleId = 'rera_agreement';
  }
  // Agricultural loan exemption check (Notice 24.5)
  if ((effectiveRuleId === 'mortgage_with' || effectiveRuleId === 'mortgage_without') && inputs.isAgriLoan) {
    effectiveRuleId = 'agri_loan';
  }

  const rule = getUttarakhandRuleById(effectiveRuleId);
  if (!rule) {
    return { ok: false, error: `Unknown Uttarakhand rule: ${itemOrRuleId}` };
  }
  const pub = getUttarakhandPublishedItem(rule.item);

  const valParsed = parseOptionalNonNegative(inputs.chargeableValue, 'chargeable value');
  if (!valParsed.ok) return valParsed;
  const regValParsed = parseOptionalNonNegative(inputs.registrationValue, 'registration value');
  if (!regValParsed.ok) return regValParsed;

  const getChargeable = (label = 'chargeable value') => {
    if (!valParsed.provided) return { ok: false, error: `Please enter the ${label}.` };
    return { ok: true, value: valParsed.value };
  };
  const getRegValue = (fallback) => (regValParsed.provided ? regValParsed.value : fallback);

  let stampDuty = null;
  let registrationFee = null;
  let dutyBasis = valParsed.provided ? valParsed.value : null;
  let feeBasis = regValParsed.provided ? regValParsed.value : dutyBasis;
  let dutyCalculation = rule.duty_calculation;
  let feeCalculation = rule.registration_fee;
  let needsVerificationReason = null;

  switch (rule.rule_id) {
    case 'sale': {
      const c = getChargeable('assessed chargeable value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = multiplyRateNearestRupee(c.value, 0.05);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `5% × ₹${c.value.toLocaleString('en-IN')}`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'sale_woman': {
      const c = getChargeable('assessed chargeable value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      feeBasis = rv;
      registrationFee = ukRegFee2PctCapped(rv);
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;

      const priorUses = Number(inputs.priorUsesCount ?? 0);
      if (priorUses >= 2) {
        stampDuty = multiplyRateNearestRupee(c.value, 0.05);
        dutyCalculation = `5% × ₹${c.value.toLocaleString('en-IN')} (Notice 17.3 lifetime limit of 2 uses exhausted)`;
        break;
      }

      if (!inputs.womanEligibleConfirmed) {
        stampDuty = null;
        needsVerificationReason = 'Confirm woman buyer eligibility and prior-use status under Notice 17.3.';
        dutyCalculation = 'Needs official verification (confirm Notice 17.3 eligibility & prior use)';
        break;
      }

      if (inputs.isJointPurchase) {
        if (!inputs.jointAllocationConfirmed) {
          stampDuty = null;
          needsVerificationReason = 'Joint purchase: obtain ownership shares and verify concession allocation before applying discount.';
          dutyCalculation = 'Needs official verification (joint ownership share allocation unresolved)';
          break;
        }
        const shareParsed = parseOptionalNonNegative(inputs.womanShareValue, 'qualifying woman share value');
        if (!shareParsed.ok) return shareParsed;
        if (!shareParsed.provided || shareParsed.value > c.value) {
          return { ok: false, error: 'Please enter a valid qualifying woman share value (≤ total value).' };
        }
        const wVal = shareParsed.value;
        const otherVal = c.value - wVal;
        const wConcessionPortion = Math.min(wVal, UK_WOMAN_THRESHOLD);
        const wExcessPortion = Math.max(0, wVal - UK_WOMAN_THRESHOLD);
        stampDuty =
          multiplyRateNearestRupee(wConcessionPortion, 0.0375) +
          multiplyRateNearestRupee(wExcessPortion, 0.05) +
          multiplyRateNearestRupee(otherVal, 0.05);
        dutyCalculation = `3.75% on ₹${wConcessionPortion.toLocaleString('en-IN')} + 5% on ₹${(wExcessPortion + otherVal).toLocaleString('en-IN')}`;
      } else {
        const first25L = Math.min(c.value, UK_WOMAN_THRESHOLD);
        const excess = Math.max(0, c.value - UK_WOMAN_THRESHOLD);
        stampDuty = multiplyRateNearestRupee(first25L, 0.0375) + multiplyRateNearestRupee(excess, 0.05);
        dutyCalculation = excess > 0
          ? `3.75% × ₹25,00,000 + 5% × ₹${excess.toLocaleString('en-IN')}`
          : `3.75% × ₹${first25L.toLocaleString('en-IN')}`;
      }
      break;
    }
    case 'sale_movable': {
      const c = getChargeable('subject amount');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = multiplyRateNearestRupee(c.value, 0.02);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `2% × ₹${c.value.toLocaleString('en-IN')}`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'family_coowners': {
      const c = getChargeable('qualifying transfer value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      feeBasis = rv;
      registrationFee = ukRegFee2PctCapped(rv);
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      if (!inputs.familyConfirmed) {
        stampDuty = null;
        needsVerificationReason = 'Confirm qualifying family relationship and specified shares (Notice 11.4).';
        dutyCalculation = 'Needs official verification (confirm qualifying family co-owner shares)';
      } else {
        stampDuty = Math.min(multiplyRateNearestRupee(c.value, 0.0025), 1000);
        dutyCalculation = `min(0.25% × ₹${c.value.toLocaleString('en-IN')}, ₹1,000)`;
      }
      break;
    }
    case 'auction': {
      const aucParsed = parseOptionalNonNegative(inputs.auctionConsideration ?? inputs.chargeableValue, 'auction consideration');
      if (!aucParsed.ok) return aucParsed;
      if (!aucParsed.provided) return { ok: false, error: 'Please enter the auction consideration.' };
      dutyBasis = aucParsed.value;
      feeBasis = aucParsed.value;
      stampDuty = multiplyRateNearestRupee(aucParsed.value, 0.05);
      registrationFee = ukRegFee2PctCapped(aucParsed.value);
      dutyCalculation = `5% × ₹${aucParsed.value.toLocaleString('en-IN')} (auction price only)`;
      feeCalculation = `min(2% × ₹${aucParsed.value.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'agreement': {
      const c = getChargeable('agreement consideration');
      if (!c.ok) return c;
      const advParsed = parseOptionalNonNegative(inputs.agreedAdvance, 'agreed advance');
      if (!advParsed.ok) return advParsed;
      const halfCons = c.value / 2;
      stampDuty = 40 * Math.ceil(halfCons / 1000);
      dutyCalculation = `₹40 × ceil(₹${halfCons.toLocaleString('en-IN')} / ₹1,000)`;
      registrationFee = null;
      feeBasis = advParsed.provided ? advParsed.value : null;
      needsVerificationReason = 'Confirm registration fee ceiling for item 3(i) advance-money branch.';
      feeCalculation = advParsed.provided
        ? `Needs official verification (2% × ₹${advParsed.value.toLocaleString('en-IN')} = ₹${multiplyRateNearestRupee(advParsed.value, 0.02).toLocaleString('en-IN')}; confirm fee ceiling)`
        : 'Needs official verification (2% × advance money; confirm fee ceiling)';
      break;
    }
    case 'agreement_possession': {
      const c = getChargeable('conveyance value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = multiplyRateNearestRupee(c.value, 0.05);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `5% × ₹${c.value.toLocaleString('en-IN')} (Article 23 conveyance basis)`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'rera_agreement': {
      stampDuty = 1000;
      dutyBasis = null;
      dutyCalculation = 'Fixed ₹1,000 (Notice 25.3 — RERA promoter-to-allottee agreement)';
      registrationFee = null;
      feeBasis = null;
      needsVerificationReason = 'Determine registration fee separately for qualifying RERA promoter-to-allottee agreement.';
      feeCalculation = 'Needs official verification (determine registration fee separately)';
      break;
    }
    case 'lease_short':
    case 'lease_5':
    case 'lease_10':
    case 'lease_20':
    case 'lease_30':
    case 'lease_long':
    case 'lease_premium':
    case 'lease_premium_long':
    case 'lease_both':
    case 'lease_both_long':
    case 'lease_prior':
    case 'lease_flat':
    case 'hire_purchase': {
      const termParsed = parseOptionalNonNegative(inputs.leaseTermYears, 'lease term (years)');
      if (!termParsed.ok) return termParsed;
      const aarParsed = parseOptionalNonNegative(inputs.averageAnnualRent, 'average annual rent');
      if (!aarParsed.ok) return aarParsed;
      const totalRentParsed = parseOptionalNonNegative(inputs.totalRent ?? inputs.chargeableValue, 'total rent');
      if (!totalRentParsed.ok) return totalRentParsed;
      const premParsed = parseOptionalNonNegative(inputs.premium, 'premium / fine / advance');
      if (!premParsed.ok) return premParsed;

      if (rule.rule_id === 'lease_short') {
        if (!totalRentParsed.provided) return { ok: false, error: 'Please enter total rent.' };
        dutyBasis = totalRentParsed.value;
        feeBasis = totalRentParsed.value;
        stampDuty = multiplyRateNearestRupee(totalRentParsed.value, 0.02);
        registrationFee = ukRegFee2PctCapped(totalRentParsed.value);
        dutyCalculation = `2% × ₹${totalRentParsed.value.toLocaleString('en-IN')}`;
        feeCalculation = `min(2% × ₹${totalRentParsed.value.toLocaleString('en-IN')}, ₹50,000)`;
      } else if (['lease_5', 'lease_10', 'lease_20', 'lease_30'].includes(rule.rule_id)) {
        if (!aarParsed.provided) return { ok: false, error: 'Please enter average annual rent (AAR).' };
        const mult = rule.rule_id === 'lease_5' ? 3 : rule.rule_id === 'lease_10' ? 4 : rule.rule_id === 'lease_20' ? 5 : 6;
        const feeMult = rule.rule_id === 'lease_30' ? 3 : 1;
        dutyBasis = aarParsed.value * mult;
        feeBasis = aarParsed.value * feeMult;
        stampDuty = multiplyRateNearestRupee(dutyBasis, 0.02);
        registrationFee = ukRegFee2PctCapped(feeBasis);
        dutyCalculation = `2% × ${mult} × AAR (₹${aarParsed.value.toLocaleString('en-IN')})`;
        feeCalculation = `min(2% × ${feeMult} × AAR, ₹50,000)`;
      } else if (['lease_long', 'lease_premium_long', 'lease_both_long', 'hire_purchase'].includes(rule.rule_id)) {
        const c = getChargeable('property market value');
        if (!c.ok) return c;
        stampDuty = multiplyRateNearestRupee(c.value, 0.05);
        dutyCalculation = `5% × ₹${c.value.toLocaleString('en-IN')} (market value)`;
        registrationFee = null;
        feeBasis = null;
        needsVerificationReason = 'Confirm term-specific registration fee basis in item 4.';
        feeCalculation = 'Needs official verification (use term-specific fee basis in item 4)';
      } else if (rule.rule_id === 'lease_premium') {
        if (!premParsed.provided) return { ok: false, error: 'Please enter the premium / fine / advance amount.' };
        dutyBasis = premParsed.value;
        stampDuty = multiplyRateNearestRupee(premParsed.value, 0.02);
        dutyCalculation = `2% × ₹${premParsed.value.toLocaleString('en-IN')}`;
        registrationFee = null;
        needsVerificationReason = 'Confirm item 4 registration fee basis.';
        feeCalculation = 'Needs official verification (see item 4 fee column)';
      } else if (rule.rule_id === 'lease_both') {
        if (!premParsed.provided || !aarParsed.provided || !termParsed.provided) {
          return { ok: false, error: 'Please enter lease term (years), average annual rent, and premium/advance.' };
        }
        const yrs = termParsed.value;
        const mult = yrs <= 1 ? null : yrs <= 5 ? 3 : yrs <= 10 ? 4 : yrs <= 20 ? 5 : 6;
        const rentPart = mult === null
          ? (totalRentParsed.provided ? multiplyRateNearestRupee(totalRentParsed.value, 0.02) : multiplyRateNearestRupee(aarParsed.value, 0.02))
          : multiplyRateNearestRupee(aarParsed.value * mult, 0.02);
        stampDuty = multiplyRateNearestRupee(premParsed.value, 0.02) + rentPart;
        dutyBasis = premParsed.value + (mult ? aarParsed.value * mult : aarParsed.value);
        dutyCalculation = `2% × ₹${premParsed.value.toLocaleString('en-IN')} + rent-only duty`;
        const feeRentMult = yrs <= 20 ? 1 : 3;
        feeBasis = premParsed.value + aarParsed.value * feeRentMult;
        registrationFee = ukRegFee2PctCapped(feeBasis);
        feeCalculation = `min(2% × (upfront + ${feeRentMult} × AAR), ₹50,000)`;
      } else if (rule.rule_id === 'lease_prior') {
        const c = getChargeable('otherwise payable duty');
        if (!c.ok) return c;
        stampDuty = Math.min(c.value, 50);
        dutyCalculation = `min(₹${c.value.toLocaleString('en-IN')}, ₹50)`;
        registrationFee = null;
        needsVerificationReason = 'Confirm item 4 registration fee basis.';
        feeCalculation = 'Needs official verification (see item 4 fee column)';
      } else if (rule.rule_id === 'lease_flat') {
        if (!totalRentParsed.provided && !premParsed.provided) {
          return { ok: false, error: 'Please enter total rent and/or premium/advance.' };
        }
        const basisSum = (totalRentParsed.provided ? totalRentParsed.value : 0) + (premParsed.provided ? premParsed.value : 0);
        dutyBasis = basisSum;
        if (!inputs.flatScopeConfirmed) {
          stampDuty = null;
          needsVerificationReason = 'Building/flat proviso omits scope words in published text; verify applicability before applying.';
          dutyCalculation = 'Needs official verification (confirm building/flat scope)';
        } else {
          const raw = Math.min(10000, Math.max(100, multiplyRateNearestRupee(basisSum, 0.02)));
          stampDuty = ukRoundUpTo10(raw);
          dutyCalculation = `Round up to ₹10 of clamp(2% × ₹${basisSum.toLocaleString('en-IN')}, ₹100, ₹10,000)`;
        }
        registrationFee = null;
        feeCalculation = 'Needs official verification (see item 4 fee column)';
      }
      break;
    }
    case 'mortgage_with':
    case 'mortgage_without': {
      const c = getChargeable('amount secured');
      if (!c.ok) return c;
      const rate = rule.rule_id === 'mortgage_with' ? 0.05 : 0.07;
      const rv = getRegValue(c.value);
      stampDuty = multiplyRateNearestRupee(c.value, rate);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `${rate * 100}% × ₹${c.value.toLocaleString('en-IN')}`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'agri_loan': {
      const c = getChargeable('loan amount');
      if (!c.ok) return c;
      if (c.value > 1_000_000) {
        return { ok: false, error: 'Agricultural loan exemption (Notice 24.5) applies only up to ₹10,00,000.' };
      }
      if (!inputs.agriEligibilityConfirmed) {
        stampDuty = null;
        needsVerificationReason = 'Confirm farmer/agricultural work and qualifying institution under Notice 24.5.';
        dutyCalculation = 'Needs official verification (confirm Notice 24.5 eligibility)';
      } else {
        stampDuty = 0;
        dutyCalculation = '₹0 (Notice 24.5 agricultural loan ≤ ₹10 lakh exemption)';
      }
      registrationFee = null;
      feeCalculation = 'Needs official verification (determine fee independently)';
      break;
    }
    case 'bond_small': {
      const c = getChargeable('bond amount');
      if (!c.ok) return c;
      if (c.value > 100) return { ok: false, error: 'Use bond_other for amounts over ₹100.' };
      const rv = getRegValue(c.value);
      stampDuty = 10;
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = 'Fixed ₹10 (≤ ₹100)';
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'bond_other': {
      const c = getChargeable('bond amount');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = null;
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      needsVerificationReason = 'Confirm treatment of additional ₹1,000 or part under item 6.';
      dutyCalculation = 'Needs official verification (confirm ₹1,000 or part treatment)';
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'bill_1':
    case 'bill_2':
    case 'bill_3':
    case 'bill_4':
    case 'bill_5': {
      const c = getChargeable('bill amount');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      const rates = {
        bill_1: [1.25, 2.5],
        bill_2: [2.5, 5],
        bill_3: [3.75, 7.5],
        bill_4: [5, 10],
        bill_5: [10, 20],
      };
      const [upTo500, per1000] = rates[rule.rule_id];
      stampDuty = c.value <= 500 ? upTo500 : Math.ceil(c.value / 1000) * per1000;
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = c.value <= 500
        ? `Fixed ₹${upTo500} (≤ ₹500)`
        : `₹${per1000} × ceil(₹${c.value.toLocaleString('en-IN')} / ₹1,000)`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'poa_4': {
      stampDuty = null;
      registrationFee = 50;
      needsVerificationReason = 'Verify intermediate band lower limit in Article 48.';
      dutyCalculation = 'Needs official verification (verify lower limit in Article 48)';
      feeCalculation = 'Fixed ₹50';
      break;
    }
    case 'poa_sale':
    case 'poa_irrevocable':
    case 'exchange':
    case 'gift':
    case 'gift_family': {
      let basisAmt;
      if (rule.rule_id === 'exchange') {
        const mv2Parsed = parseOptionalNonNegative(inputs.propertyValue2, 'second property value');
        if (!mv2Parsed.ok) return mv2Parsed;
        const c = getChargeable('first property value');
        if (!c.ok) return c;
        if (!mv2Parsed.provided) return { ok: false, error: 'Please enter the second property value.' };
        basisAmt = Math.max(c.value, mv2Parsed.value);
        dutyBasis = basisAmt;
      } else {
        const c = getChargeable('property value / consideration');
        if (!c.ok) return c;
        basisAmt = c.value;
      }
      if (rule.rule_id === 'gift_family' && !inputs.familyConfirmed) {
        stampDuty = null;
        needsVerificationReason = 'Confirm qualifying family relationship under Schedule Item 1.';
        dutyCalculation = 'Needs official verification (confirm family relationship)';
      } else {
        const rate = rule.rule_id === 'gift_family' ? 0.01 : 0.05;
        stampDuty = multiplyRateNearestRupee(basisAmt, rate);
        dutyCalculation = `${rate * 100}% × ₹${basisAmt.toLocaleString('en-IN')}`;
      }
      registrationFee = null;
      feeBasis = null;
      needsVerificationReason = needsVerificationReason || 'Confirm registration fee basis and ceiling in the fee table.';
      feeCalculation = 'Needs official verification (confirm fee basis & ceiling)';
      break;
    }
    case 'poa_person': {
      const pParsed = parseOptionalNonNegative(inputs.personsAuthorised, 'number of persons authorised');
      if (!pParsed.ok) return pParsed;
      if (!pParsed.provided || pParsed.value <= 10) {
        return { ok: false, error: 'Please enter more than 10 persons authorised.' };
      }
      const persons = Math.ceil(pParsed.value);
      dutyBasis = persons;
      stampDuty = 10 * persons;
      registrationFee = 50;
      dutyCalculation = `₹10 × ${persons} persons`;
      feeCalculation = 'Fixed ₹50';
      break;
    }
    case 'award': {
      const c = getChargeable('award value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = ukParsePaiseStep(c.value, 1000, 0.04, 1000, 10, false);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = c.value <= 1000
        ? `4% × ₹${c.value.toLocaleString('en-IN')}`
        : `4% on first ₹1,000 (₹40) + ₹10 × ceil((₹${c.value.toLocaleString('en-IN')} - ₹1,000) / ₹1,000)`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'award_unvalued': {
      stampDuty = 40;
      dutyBasis = 1000;
      dutyCalculation = 'Fixed ₹40 (4% on fixed ₹1,000 basis)';
      registrationFee = null;
      needsVerificationReason = 'Confirm registration fee basis and ceiling in the fee table.';
      feeCalculation = 'Needs official verification (confirm fee basis & ceiling)';
      break;
    }
    case 'partition':
    case 'partition_family_up_to_10cr':
    case 'partition_family_over_10cr':
    case 'partition_family_outside': {
      const sepParsed = parseOptionalNonNegative(inputs.separatedShares ?? inputs.chargeableValue, 'separated shares value');
      if (!sepParsed.ok) return sepParsed;
      if (!sepParsed.provided) return { ok: false, error: 'Please enter the separated shares value.' };
      const remParsed = parseOptionalNonNegative(inputs.largestRemainingShare, 'largest remaining share value');
      if (!remParsed.ok) return remParsed;
      if (!remParsed.provided) return { ok: false, error: 'Please enter the largest remaining share value (for registration fee).' };

      dutyBasis = sepParsed.value;
      feeBasis = remParsed.value;
      registrationFee = ukRegFee2PctCapped(remParsed.value);
      feeCalculation = `min(2% × ₹${remParsed.value.toLocaleString('en-IN')}, ₹50,000)`;

      if (rule.rule_id === 'partition') {
        stampDuty = multiplyRateNearestRupee(sepParsed.value, 0.07);
        dutyCalculation = `7% × ₹${sepParsed.value.toLocaleString('en-IN')}`;
      } else if (!inputs.familyConfirmed) {
        stampDuty = null;
        needsVerificationReason = 'Confirm qualifying family relationship under Schedule Item 1.';
        dutyCalculation = 'Needs official verification (confirm family relationship)';
      } else if (rule.rule_id === 'partition_family_up_to_10cr') {
        stampDuty = Math.min(multiplyRateNearestRupee(sepParsed.value, 0.005), 100000);
        dutyCalculation = `min(0.5% × ₹${sepParsed.value.toLocaleString('en-IN')}, ₹1,00,000)`;
      } else if (rule.rule_id === 'partition_family_over_10cr') {
        stampDuty = Math.min(multiplyRateNearestRupee(sepParsed.value, 0.005), 300000);
        dutyCalculation = `min(0.5% × ₹${sepParsed.value.toLocaleString('en-IN')}, ₹3,00,000)`;
      } else {
        stampDuty = Math.min(multiplyRateNearestRupee(sepParsed.value, 0.0025), 25000);
        dutyCalculation = `min(0.25% × ₹${sepParsed.value.toLocaleString('en-IN')}, ₹25,000)`;
      }
      break;
    }
    case 'partnership': {
      const rv = regValParsed.provided ? regValParsed.value : (valParsed.provided ? valParsed.value : null);
      if (rv === null) return { ok: false, error: 'Please enter the partnership value for registration fee.' };
      stampDuty = 700;
      dutyBasis = 10000;
      feeBasis = rv;
      registrationFee = ukRegFee2PctCapped(rv);
      dutyCalculation = '7% × ₹10,000 = ₹700';
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'release_low': {
      const c = getChargeable('claim value');
      if (!c.ok) return c;
      if (c.value > 2500) return { ok: false, error: 'Use release_high for claims above ₹2,500.' };
      stampDuty = multiplyRateNearestRupee(c.value, 0.07);
      registrationFee = 100;
      dutyCalculation = `7% × ₹${c.value.toLocaleString('en-IN')}`;
      feeCalculation = 'Fixed ₹100';
      break;
    }
    case 'settlement_family_up_to_10cr':
    case 'settlement_family_over_10cr':
    case 'settlement': {
      const c = getChargeable('value settled');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      feeBasis = rv;
      registrationFee = ukRegFee2PctCapped(rv);
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      if (rule.rule_id === 'settlement') {
        stampDuty = multiplyRateNearestRupee(c.value, 0.07);
        dutyCalculation = `7% × ₹${c.value.toLocaleString('en-IN')}`;
      } else if (!inputs.familyConfirmed) {
        stampDuty = null;
        needsVerificationReason = 'Confirm qualifying family relationship under Schedule Item 1.';
        dutyCalculation = 'Needs official verification (confirm family relationship)';
      } else if (rule.rule_id === 'settlement_family_up_to_10cr') {
        stampDuty = Math.min(multiplyRateNearestRupee(c.value, 0.005), 100000);
        dutyCalculation = `min(0.5% × ₹${c.value.toLocaleString('en-IN')}, ₹1,00,000)`;
      } else {
        stampDuty = Math.min(multiplyRateNearestRupee(c.value, 0.005), 300000);
        dutyCalculation = `min(0.5% × ₹${c.value.toLocaleString('en-IN')}, ₹3,00,000)`;
      }
      break;
    }
    case 'trust': {
      const c = getChargeable('trust value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = ukParsePaiseStep(c.value, 10000, 0.07, 1000, 10, false);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = c.value <= 10000
        ? `7% × ₹${c.value.toLocaleString('en-IN')}`
        : `7% on first ₹10,000 (₹700) + ₹10 × ceil((₹${c.value.toLocaleString('en-IN')} - ₹10,000) / ₹1,000)`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'bond_20_low':
    case 'bond_20_high':
    case 'bond_38_low':
    case 'bond_38_high': {
      const c = getChargeable('amount secured');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      const isLow = rule.rule_id.endsWith('_low');
      if (isLow && c.value > 100) return { ok: false, error: 'Select the > ₹100 rule for amounts over ₹100.' };
      if (!isLow && c.value <= 100) return { ok: false, error: 'Select the ≤ ₹100 rule for amounts up to ₹100.' };
      stampDuty = rule.fixed_duty_inr;
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `Fixed ₹${rule.fixed_duty_inr}`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'respondentia': {
      const c = getChargeable('debt secured');
      if (!c.ok) return c;
      stampDuty = multiplyRateNearestRupee(c.value, 0.07);
      registrationFee = 100;
      dutyCalculation = `7% × ₹${c.value.toLocaleString('en-IN')}`;
      feeCalculation = 'Fixed ₹100';
      break;
    }
    case 'counterpart': {
      const copiesParsed = parseOptionalNonNegative(inputs.copyCount ?? 1, 'number of copies');
      if (!copiesParsed.ok) return copiesParsed;
      const copies = Math.max(1, Math.ceil(copiesParsed.value ?? 1));
      stampDuty = inputs.counterpartFirstBranch ? null : 50;
      if (inputs.counterpartFirstBranch) {
        needsVerificationReason = 'Check first branch in underlying Article 25 when original duty ≤ ₹50.';
        dutyCalculation = 'Needs official verification (check first branch in Article 25)';
      } else {
        dutyCalculation = 'Fixed ₹50';
      }
      registrationFee = Math.max(100, 2 * copies);
      feeCalculation = `max(₹100, ₹2 × ${copies} copies)`;
      break;
    }
    case 'customs': {
      const c = getChargeable('chargeable bond value');
      if (!c.ok) return c;
      stampDuty = Math.min(multiplyRateNearestRupee(c.value, 0.07), 150);
      registrationFee = 100;
      dutyCalculation = `min(7% × ₹${c.value.toLocaleString('en-IN')}, ₹150)`;
      feeCalculation = 'Fixed ₹100';
      break;
    }
    case 'debenture':
    case 'share_warrant': {
      const c = getChargeable('instrument / share value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = null;
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      needsVerificationReason = `Confirm branch and rupee/paise units in source item ${rule.item}.`;
      dutyCalculation = `Needs official verification (confirm item ${rule.item} branch & rupee/paise units)`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'development':
    case 'lease_transfer': {
      const c = getChargeable(rule.rule_id === 'development' ? 'land value' : 'transfer consideration');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = multiplyRateNearestRupee(c.value, 0.05);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `5% × ₹${c.value.toLocaleString('en-IN')}`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'surrender': {
      const c = getChargeable('original lease duty');
      if (!c.ok) return c;
      stampDuty = ukRoundUpTo10(Math.min(70, c.value));
      dutyCalculation = `Round up to ₹10 of min(₹70, ₹${c.value.toLocaleString('en-IN')})`;
      registrationFee = null;
      needsVerificationReason = 'Registration fee for surrender of lease follows the underlying lease term.';
      feeCalculation = 'Needs official verification (as for lease)';
      break;
    }
    case 'transfer_debenture': {
      const c = getChargeable('share / debenture value');
      if (!c.ok) return c;
      const rv = getRegValue(c.value);
      stampDuty = c.value <= 500 ? 10 : c.value <= 1000 ? 20 : 20 + Math.ceil((c.value - 1000) / 500) * 10;
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = c.value <= 500
        ? 'Fixed ₹10 (≤ ₹500)'
        : c.value <= 1000
          ? 'Fixed ₹20 (₹501–₹1,000)'
          : `₹20 + ₹10 × ceil((₹${c.value.toLocaleString('en-IN')} - ₹1,000) / ₹500)`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'transfer_security': {
      const c = getChargeable('duty on original instrument');
      if (!c.ok) return c;
      const rv = regValParsed.provided ? regValParsed.value : c.value;
      stampDuty = Math.min(c.value, 100);
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `min(₹${c.value.toLocaleString('en-IN')}, ₹100)`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'transfer_administrator':
    case 'transfer_trust': {
      const rv = regValParsed.provided ? regValParsed.value : (valParsed.provided ? valParsed.value : null);
      if (rv === null) return { ok: false, error: 'Please enter the applicable value for registration fee.' };
      stampDuty = rule.fixed_duty_inr;
      registrationFee = ukRegFee2PctCapped(rv);
      feeBasis = rv;
      dutyCalculation = `Fixed ₹${rule.fixed_duty_inr}`;
      feeCalculation = `min(2% × ₹${rv.toLocaleString('en-IN')}, ₹50,000)`;
      break;
    }
    case 'goods': {
      const c = getChargeable('goods value');
      if (!c.ok) return c;
      if (c.value <= 100) return { ok: false, error: 'Item 43 applies when goods value exceeds ₹100.' };
      stampDuty = 10;
      registrationFee = 100;
      dutyCalculation = 'Fixed ₹10 (> ₹100)';
      feeCalculation = 'Fixed ₹100';
      break;
    }
    default: {
      // Fixed-duty & fixed-fee items: receipt, poa_1..3, will, adoption, release_high,
      // apprentice, acknowledgment, affidavit, authenticated_poa, memorandum_500/1000,
      // reconveyance, rectification, cancel_will, composition, dissolve_partnership, divorce
      stampDuty = rule.fixed_duty_inr;
      dutyCalculation = `Fixed ₹${rule.fixed_duty_inr}`;
      if (rule.registration_fee === '₹10') registrationFee = 10;
      else if (rule.registration_fee === '₹50') registrationFee = 50;
      else if (rule.registration_fee === '₹100') registrationFee = 100;
      else registrationFee = null;
      feeCalculation = rule.registration_fee;
      break;
    }
  }

  const total = stampDuty !== null && registrationFee !== null ? stampDuty + registrationFee : null;

  return {
    ok: true,
    state: 'uttarakhand',
    isService: false,
    item: rule.item,
    ruleId: rule.rule_id,
    documentName: pub?.document_or_service || rule.case,
    caseLabel: rule.case,
    pdfPage: pub?.pdf_page || null,
    stampDuty,
    registrationFee,
    total,
    dutyBasis,
    dutyCalculation,
    feeBasis,
    feeCalculation,
    needsVerificationReason,
    eligibilityNotes: rule.eligibility_notes,
    additionalSource: rule.additional_source,
    scheduleUrl: UK_SOURCES_URL,
    noticesUrl: UK_NOTICES_URL,
  };
}

// ---------------------------------------------------------------------------
// Rajasthan (RajNivesh 1 May 2024 PDF + Document/Misc masters + Components)
// ---------------------------------------------------------------------------

const RJ_SOURCE_PDF = 'https://rajnivesh.rajasthan.gov.in/Uploads/3fc839e7-2e7f-44c0-8e19-9c539e5b7f7b.pdf';

export function getRajasthanScheduleMeta() {
  return {
    applicableOn: rajasthanSchedule.source?.applicable_on || '1 May 2024',
    sourcePdf: rajasthanSchedule.source?.source_pdf || RJ_SOURCE_PDF,
    totalDocuments: rajasthanSchedule.document_master.length,
    totalMisc: rajasthanSchedule.misc_fees_master.length,
    totalExamples: rajasthanSchedule.example_estimates.length,
  };
}

export function getRajasthanBuyerCategories() {
  return rajasthanSchedule.buyer_categories;
}

export function getRajasthanCategories(includeMisc = false) {
  const list = includeMisc ? rajasthanSchedule.misc_fees_master : rajasthanSchedule.document_master;
  const seen = new Set();
  const categories = [];
  for (const row of list) {
    const cat = row.document_category || 'Other';
    if (!seen.has(cat)) {
      seen.add(cat);
      categories.push({
        category: cat,
        main_head: row.main_head,
        isMisc: includeMisc,
      });
    }
  }
  return categories;
}

export function getRajasthanEntriesByCategory(category, includeMisc = false) {
  const list = includeMisc ? rajasthanSchedule.misc_fees_master : rajasthanSchedule.document_master;
  return list
    .filter((row) => (row.document_category || 'Other') === category)
    .map((row) => ({
      ...row,
      isHeading: row.entry_type === 'Section heading',
      indent: Boolean(row.section_heading),
    }));
}

export function getRajasthanEntryById(id) {
  return (
    rajasthanSchedule.document_master.find((r) => r.id === id) ||
    rajasthanSchedule.misc_fees_master.find((r) => r.id === id) ||
    null
  );
}

export function getRajasthanExamples() {
  return rajasthanSchedule.example_estimates;
}

export function getRajasthanInspectionStatus(value, inspectionFlag, anywhereRegistration = false) {
  if (anywhereRegistration) {
    return 'Compulsory (Anywhere Registration Scheme)';
  }
  if (inspectionFlag !== 'Y') {
    return 'Not required';
  }
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Depends on assessed document value (≤₹10L Not required; ₹10L–₹50L Random; >₹50L Compulsory)';
  }
  if (value <= 1_000_000) return 'Not required (up to and including ₹10 lakh)';
  if (value <= 5_000_000) return 'Random (above ₹10 lakh through ₹50 lakh)';
  return 'Compulsory (above ₹50 lakh)';
}

function rjParseMinFromText(text) {
  if (!text) return null;
  const m = text.match(/Min(?:imum)?\.?\s*Rs\.?\s*([\d,]+)/i);
  if (!m) return null;
  return Number(m[1].replace(/,/g, ''));
}

function rjSelectBasisValue(basisText, inputs) {
  const b = (basisText || '').toLowerCase();
  if (b.includes('auction')) {
    return { key: 'auctionPrice', label: 'Auction price', val: inputs.auctionPrice ?? inputs.marketValue };
  }
  if (b.includes('consideration')) {
    return { key: 'consideration', label: 'Consideration amount', val: inputs.consideration ?? inputs.marketValue };
  }
  if (b.includes('loan') || b.includes('secured') || b.includes('bond') || b.includes('contract')) {
    return { key: 'loanAmount', label: 'Amount secured / contract value', val: inputs.loanAmount ?? inputs.marketValue };
  }
  return { key: 'marketValue', label: 'Market value', val: inputs.marketValue };
}

function rjNeedsValueForComponent(comp) {
  if (!comp) return false;
  return ['Percent', 'Percent with basis', 'Percent with cap'].includes(comp.amount_format);
}

function rjEvaluateSimpleComponent(comp, fallbackComp, basisAmount, sdAmountForFee = null) {
  if (!comp) return { ok: true, value: null, status: 'unspecified', note: 'Unspecified in source' };

  let active = comp;
  if (comp.amount_format === 'Unspecified') {
    if (!fallbackComp || fallbackComp.amount_format === 'Unspecified') {
      return { ok: true, value: null, status: 'unspecified', note: 'Unspecified in source' };
    }
    active = fallbackComp;
  }

  if (active.amount_format === 'Explicit zero') {
    return { ok: true, value: 0, status: 'zero', note: active.published_text || '0' };
  }

  if (active.amount_format === 'Fixed rupees') {
    return { ok: true, value: active.fixed_inr, status: 'fixed', note: active.published_text || `₹${active.fixed_inr}` };
  }

  if (active.amount_format === 'Cap only') {
    if (!fallbackComp || !['Percent', 'Percent with basis', 'Percent with cap'].includes(fallbackComp.amount_format)) {
      return { ok: true, value: null, status: 'needs_verification', note: `${active.published_text} (underlying charge requires verification)` };
    }
    if (basisAmount === null) return { ok: false, error: 'Please enter the required valuation / amount.' };
    const baseVal = multiplyRateNearestRupee(basisAmount, fallbackComp.rate);
    const capped = active.cap_inr !== null ? Math.min(baseVal, active.cap_inr) : baseVal;
    return {
      ok: true,
      value: capped,
      status: 'capped',
      note: `${(fallbackComp.rate * 100).toFixed(2).replace(/\.?0+$/, '')}% capped at ₹${active.cap_inr?.toLocaleString('en-IN')}`,
    };
  }

  if (active.amount_format === 'See source wording') {
    return { ok: true, value: null, status: 'needs_verification', note: `Needs official verification (${active.published_text})` };
  }

  if (['Percent', 'Percent with basis', 'Percent with cap'].includes(active.amount_format)) {
    const bLower = (active.basis_text || '').toLowerCase();
    if (bLower.includes('sd on original lease')) {
      if (sdAmountForFee === null) {
        return { ok: true, value: null, status: 'needs_verification', note: `Needs official verification (${active.published_text})` };
      }
      return {
        ok: true,
        value: multiplyRateNearestRupee(sdAmountForFee, active.rate),
        status: 'percent',
        note: active.published_text,
      };
    }
    if (bLower.includes('amount of sd')) {
      if (sdAmountForFee === null) {
        return { ok: true, value: null, status: 'needs_verification', note: 'Needs official verification (20% of payable stamp duty)' };
      }
      return {
        ok: true,
        value: multiplyRateNearestRupee(sdAmountForFee, active.rate),
        status: 'percent_of_sd',
        note: `${(active.rate * 100).toFixed(0)}% of payable stamp duty`,
      };
    }

    if (basisAmount === null) return { ok: false, error: 'Please enter the required valuation / amount.' };
    let val = multiplyRateNearestRupee(basisAmount, active.rate);
    const minVal = rjParseMinFromText(active.basis_text) ?? rjParseMinFromText(active.published_text);
    if (minVal !== null) val = Math.max(val, minVal);
    if (active.cap_inr !== null) val = Math.min(val, active.cap_inr);
    const pctStr = `${Number((active.rate * 100).toFixed(4))}%`;
    const capStr = active.cap_inr !== null ? ` (max ₹${active.cap_inr.toLocaleString('en-IN')})` : '';
    return { ok: true, value: val, status: 'percent', note: `${pctStr}${capStr}` };
  }

  return { ok: true, value: null, status: 'needs_verification', note: 'Needs official verification' };
}

export function calculateRajasthanDuty(entryId, inputs = {}) {
  const entry = getRajasthanEntryById(entryId);
  if (!entry) {
    return { ok: false, error: `Unknown Rajasthan entry: ${entryId}` };
  }
  if (entry.entry_type === 'Section heading') {
    return { ok: false, error: 'Please select a chargeable instrument or service rather than a section heading.' };
  }
  if (entry.entry_type === 'Individual case • duty unspecified') {
    return {
      ok: true,
      state: 'rajasthan',
      applicableOn: '1 May 2024',
      sourcePdf: RJ_SOURCE_PDF,
      sourcePageUrl: `${RJ_SOURCE_PDF}#page=${entry.pdf_page || 1}`,
      entry,
      isMisc: false,
      stampDuty: null,
      surcharge: null,
      registrationFee: null,
      csi: entry.scanning_fee_inr ?? 300,
      total: null,
      sdNote: 'Needs official verification (individual case rebate by Govt)',
      surchargeNote: 'Needs official verification',
      rfNote: 'Needs official verification',
      csiNote: `₹${entry.scanning_fee_inr ?? 300}`,
      inspectionStatus: getRajasthanInspectionStatus(null, entry.inspection, Boolean(inputs.anywhereRegistration)),
      verificationReasons: ['Individual case rebate by Government — duty unspecified in schedule.'],
    };
  }

  const isMisc = entry.id.startsWith('M');
  const comps = rajasthanSchedule.components_by_id[entry.id] || {};
  const sdBase = comps['SD base'];
  const sdAfter = comps['SD after rebate'];
  const rfBase = comps['RF or other fee base'];
  const rfAfter = comps['RF after rebate'];
  const csiComp = comps['Scanning / CSI'];

  const mvParsed = parseOptionalNonNegative(inputs.marketValue, 'market value');
  if (!mvParsed.ok) return mvParsed;
  const consParsed = parseOptionalNonNegative(inputs.consideration, 'consideration');
  if (!consParsed.ok) return consParsed;
  const aucParsed = parseOptionalNonNegative(inputs.auctionPrice, 'auction price');
  if (!aucParsed.ok) return aucParsed;
  const loanParsed = parseOptionalNonNegative(inputs.loanAmount, 'amount secured / loan amount');
  if (!loanParsed.ok) return loanParsed;
  const origLeaseSdParsed = parseOptionalNonNegative(inputs.originalLeaseSD, 'original lease stamp duty');
  if (!origLeaseSdParsed.ok) return origLeaseSdParsed;

  const parsedInputs = {
    marketValue: mvParsed.provided ? mvParsed.value : null,
    consideration: consParsed.provided ? consParsed.value : null,
    auctionPrice: aucParsed.provided ? aucParsed.value : null,
    loanAmount: loanParsed.provided ? loanParsed.value : null,
  };

  const verificationReasons = [];
  let stampDuty = null;
  let surcharge = null;
  let registrationFee = null;
  let csi = null;
  let sdNote = '';
  let surchargeNote = '30% of payable stamp duty';
  let rfNote = '';
  let csiNote = '';
  let basisDisplay = null;

  // 1. Evaluate Stamp Duty (SD)
  if (isMisc) {
    stampDuty = 0;
    surcharge = 0;
    sdNote = '₹0 (miscellaneous service)';
    surchargeNote = '₹0';
  } else if (inputs.overlappingConcession) {
    stampDuty = null;
    surcharge = null;
    sdNote = 'Needs official verification (clarify overlapping concessions)';
    surchargeNote = 'Needs official verification';
    verificationReasons.push('Overlapping concessions selected — clarify which single notification/category applies.');
  } else if (entry.category_applies === 'Y' && (!sdAfter || sdAfter.amount_format !== 'See source wording')) {
    const catName = inputs.buyerCategory || 'Male';
    const buyerCat = rajasthanSchedule.buyer_categories.find((b) => b.category === catName) || rajasthanSchedule.buyer_categories[0];
    const basisInfo = rjSelectBasisValue(sdBase?.basis_text || entry.sd_as_published, parsedInputs);
    if (basisInfo.val === null) {
      return { ok: false, error: `Please enter the ${basisInfo.label.toLowerCase()}.` };
    }
    basisDisplay = { label: basisInfo.label, value: basisInfo.val };

    if ((buyerCat.category === 'Disability above 80%' || buyerCat.category === 'Transgender') && !inputs.certificateOfIdentitySubmitted) {
      stampDuty = null;
      surcharge = null;
      sdNote = `Needs official verification (certificate of identity required for ${buyerCat.category})`;
      surchargeNote = 'Needs official verification';
      verificationReasons.push(`Certificate of identity must be verified before applying 0% remission for ${buyerCat.category} (${buyerCat.notification}).`);
    } else {
      stampDuty = multiplyRateNearestRupee(basisInfo.val, buyerCat.rate);
      surcharge = multiplyRateNearestRupee(stampDuty, 0.30);
      sdNote = `${Number((buyerCat.rate * 100).toFixed(2))}% (${buyerCat.category} • ${buyerCat.notification})`;
    }
  } else {
    // Check if SD has a conditional EC / eligibility requirement in text
    const sdCondMatch = /Condition-\s*EC|Udyam/i.test(entry.sd_after_rebate || '');
    const activeSdComp = sdAfter && sdAfter.amount_format !== 'Unspecified' ? sdAfter : sdBase;
    const basisInfo = rjSelectBasisValue(activeSdComp?.basis_text || sdBase?.basis_text || entry.sd_as_published, parsedInputs);
    if (rjNeedsValueForComponent(activeSdComp) && basisInfo.val === null) {
      return { ok: false, error: `Please enter the ${basisInfo.label.toLowerCase()}.` };
    }
    if (basisInfo.val !== null) {
      basisDisplay = { label: basisInfo.label, value: basisInfo.val };
    }

    if (sdCondMatch && !inputs.eligibilityConfirmed) {
      stampDuty = null;
      surcharge = null;
      sdNote = `Needs official verification (${entry.sd_after_rebate})`;
      surchargeNote = 'Needs official verification';
      verificationReasons.push(`Confirm eligibility certificate / scheme condition: ${entry.sd_after_rebate}`);
    } else {
      const sdEval = rjEvaluateSimpleComponent(sdAfter, sdBase, basisInfo.val, origLeaseSdParsed.value);
      if (!sdEval.ok) return sdEval;
      stampDuty = sdEval.value;
      sdNote = sdEval.note;
      if (stampDuty === null) {
        surcharge = null;
        surchargeNote = 'Needs official verification';
        verificationReasons.push(sdEval.note);
      } else {
        surcharge = multiplyRateNearestRupee(stampDuty, 0.30);
      }
    }
  }

  // 2. Evaluate Registration Fee (RF)
  const rfNotifCond = /if full registration fees has been paid/i.test(entry.rf_notification || '');
  if (rfNotifCond && !inputs.fullPriorRfPaid) {
    const rfBasisVal = basisDisplay?.value ?? parsedInputs.marketValue ?? parsedInputs.consideration;
    const rfEval = rjEvaluateSimpleComponent(rfBase, null, rfBasisVal, stampDuty);
    if (!rfEval.ok) return rfEval;
    registrationFee = rfEval.value;
    rfNote = registrationFee !== null ? `${rfEval.note} (prior full RF rebate not confirmed)` : rfEval.note;
  } else {
    const activeRfComp = rfAfter && rfAfter.amount_format !== 'Unspecified' ? rfAfter : rfBase;
    const rfBasisVal = basisDisplay?.value ?? parsedInputs.marketValue ?? parsedInputs.consideration ?? parsedInputs.loanAmount ?? parsedInputs.auctionPrice;
    if (rjNeedsValueForComponent(activeRfComp) && !(activeRfComp?.basis_text || '').toLowerCase().includes('amount of sd') && rfBasisVal === null) {
      return { ok: false, error: 'Please enter the property / transaction value for registration fee.' };
    }
    const rfEval = rjEvaluateSimpleComponent(rfAfter, rfBase, rfBasisVal, stampDuty);
    if (!rfEval.ok) return rfEval;
    registrationFee = rfEval.value;
    rfNote = rfEval.note;
    if (registrationFee === null) {
      verificationReasons.push(`Registration fee: ${rfEval.note}`);
    }
  }

  // 3. Evaluate Scanning / CSI
  if (isMisc) {
    csi = 0;
    csiNote = '₹0 (included in misc service)';
  } else if (!csiComp || csiComp.amount_format === 'Unspecified') {
    csi = entry.scanning_fee_inr ?? null;
    csiNote = csi !== null ? `₹${csi}` : 'Not specified';
  } else if (csiComp.amount_format === 'Explicit zero') {
    csi = 0;
    csiNote = '₹0';
  } else if (csiComp.amount_format === 'Fixed rupees') {
    csi = csiComp.fixed_inr;
    csiNote = `₹${csi}`;
  } else {
    csi = null;
    csiNote = 'Needs official verification';
    verificationReasons.push('CSI / scanning fee needs verification.');
  }

  const allComponentsKnown =
    stampDuty !== null && surcharge !== null && registrationFee !== null && (csi !== null || isMisc || entry.id === 'D037');
  const total = allComponentsKnown ? stampDuty + surcharge + registrationFee + (csi || 0) : null;

  const inspectionValue = basisDisplay?.value ?? parsedInputs.marketValue ?? parsedInputs.consideration ?? parsedInputs.auctionPrice;
  const inspectionStatus = isMisc
    ? 'Not applicable (miscellaneous service)'
    : getRajasthanInspectionStatus(inspectionValue, entry.inspection, Boolean(inputs.anywhereRegistration));

  return {
    ok: true,
    state: 'rajasthan',
    applicableOn: '1 May 2024',
    sourcePdf: RJ_SOURCE_PDF,
    sourcePageUrl: `${RJ_SOURCE_PDF}#page=${entry.pdf_page || 1}`,
    entry,
    isMisc,
    basisDisplay,
    stampDuty,
    surcharge,
    registrationFee,
    csi: csi ?? 0,
    total,
    sdNote,
    surchargeNote,
    rfNote,
    csiNote,
    inspectionStatus,
    verificationReasons,
  };
}

// ---------------------------------------------------------------------------
// Punjab (Department PDF page 1 — Document wise Detail of Stamp Duty)
// ---------------------------------------------------------------------------

export function getPunjabScheduleMeta() {
  return {
    departmentPage: punjabSchedule.source?.department_page || 'https://revenue.punjab.gov.in/?q=stamp-dutymutationregistration-other-fees',
    officialPdf: punjabSchedule.source?.official_pdf || 'https://revenue.punjab.gov.in/sites/default/files/Document%20wise%20Detail%20of%20Stamp%20Duty.pdf',
    pdfPages: punjabSchedule.source?.pdf_pages || 1,
    effectiveDate: punjabSchedule.source?.effective_date || null,
    totalDeeds: punjabSchedule.deed_rules.length,
  };
}

export function getPunjabDeeds() {
  return punjabSchedule.deed_rules;
}

export function getPunjabDeedByItem(sourceItem) {
  return punjabSchedule.deed_rules.find((r) => r.source_item === String(sourceItem)) || null;
}

export function calculatePunjabDuty(sourceItem, inputs = {}) {
  const rule = getPunjabDeedByItem(sourceItem);
  if (!rule) {
    return { ok: false, error: `Unknown Punjab deed item: ${sourceItem}` };
  }

  const mutationRequired = Boolean(inputs.mutationRequired);
  const mutation = mutationRequired ? rule.mutation_if_required_inr : 0;
  const pasting = rule.pasting_inr;

  let stampDuty = null;
  let sic = null;
  let pidb = null;
  let registrationFee = null;
  let facilitation = rule.facilitation_inr;
  let sdBasis = null;
  let rfBasis = null;
  let sdNote = '';
  let rfNote = '';
  let overlappingLeaseBand = false;

  if (rule.duty_basis === 'Higher of consideration and collector value') {
    const consParsed = parseOptionalNonNegative(inputs.consideration, 'consideration');
    if (!consParsed.ok) return consParsed;
    const collParsed = parseOptionalNonNegative(inputs.collectorValue, 'collector value');
    if (!collParsed.ok) return collParsed;
    if (!consParsed.provided || !collParsed.provided) {
      return { ok: false, error: 'Please enter both consideration and collector value.' };
    }
    const assessed = Math.max(consParsed.value, collParsed.value);
    if (assessed <= 0) {
      return { ok: false, error: 'At least one of consideration or collector value must be greater than ₹0.' };
    }
    sdBasis = assessed;
    rfBasis = assessed;
    stampDuty = multiplyRateNearestRupee(assessed, rule.duty_rate);
    sdNote = `${Number((rule.duty_rate * 100).toFixed(2))}% of ₹${assessed.toLocaleString('en-IN')}`;
    sic = rule.sic_rate !== null ? multiplyRateNearestRupee(assessed, rule.sic_rate) : null;
    pidb = rule.pidb_rate !== null ? multiplyRateNearestRupee(assessed, rule.pidb_rate) : null;

    const rfRaw = multiplyRateNearestRupee(assessed, rule.rf_rate);
    registrationFee = rule.rf_ceiling_inr !== null ? Math.min(rfRaw, rule.rf_ceiling_inr) : rfRaw;
    rfNote = rule.rf_ceiling_inr !== null
      ? `min(${Number((rule.rf_rate * 100).toFixed(2))}%, ₹${rule.rf_ceiling_inr.toLocaleString('en-IN')})`
      : `${Number((rule.rf_rate * 100).toFixed(2))}%`;

    if (rule.source_item === '1') {
      facilitation = assessed <= 1_000_000 ? 1000 : assessed <= 3_000_000 ? 3000 : 5000;
    }
  } else if (rule.source_item.startsWith('10.')) {
    const termParsed = parseOptionalNonNegative(inputs.leaseTermYears, 'lease term (years)');
    if (!termParsed.ok) return termParsed;
    if (termParsed.provided && [5, 10, 20, 30].includes(termParsed.value) && !inputs.leaseBandConfirmed) {
      overlappingLeaseBand = true;
      sdNote = `Needs official verification (exact ${termParsed.value}-year term falls on overlapping printed bands)`;
      rfNote = 'Needs official verification (confirm overlapping lease band)';
    } else {
      const aarParsed = parseOptionalNonNegative(inputs.averageAnnualRent, 'average annual rent');
      if (!aarParsed.ok) return aarParsed;
      const rentParsed = parseOptionalNonNegative(inputs.annualRent, 'annual rent');
      if (!rentParsed.ok) return rentParsed;

      if (rule.source_item === '10.i') {
        if (!rentParsed.provided) return { ok: false, error: 'Please enter annual rent.' };
        sdBasis = rentParsed.value * rule.basis_multiplier;
        rfBasis = rentParsed.value * rule.basis_multiplier;
      } else {
        if (!aarParsed.provided) return { ok: false, error: 'Please enter average annual rent.' };
        const rfRent = rentParsed.provided ? rentParsed.value : aarParsed.value;
        sdBasis = aarParsed.value * rule.basis_multiplier;
        rfBasis = rfRent * rule.basis_multiplier;
      }
      stampDuty = multiplyRateNearestRupee(sdBasis, rule.duty_rate);
      registrationFee = multiplyRateNearestRupee(rfBasis, rule.rf_rate);
      sdNote = `${Number((rule.duty_rate * 100).toFixed(2))}% of ₹${sdBasis.toLocaleString('en-IN')}${rule.basis_multiplier > 1 ? ` (×${rule.basis_multiplier})` : ''}`;
      rfNote = `${Number((rule.rf_rate * 100).toFixed(2))}% of ₹${rfBasis.toLocaleString('en-IN')}${rule.basis_multiplier > 1 ? ` (×${rule.basis_multiplier})` : ''}`;
    }
  } else {
    // Fixed-amount deeds (Items 2–7, 11)
    stampDuty = rule.duty_fixed_inr;
    registrationFee = rule.rf_fixed_inr;
    sdNote = stampDuty === 0 ? 'Nil (₹0)' : `Fixed ₹${stampDuty.toLocaleString('en-IN')}`;
    rfNote = registrationFee === 0 ? 'Nil (₹0)' : `Fixed ₹${registrationFee.toLocaleString('en-IN')}`;
  }

  const allReady = stampDuty !== null && registrationFee !== null;
  const total = allReady
    ? stampDuty + (sic ?? 0) + registrationFee + facilitation + (pidb ?? 0) + pasting + mutation
    : null;

  return {
    ok: true,
    state: 'punjab',
    sourceItem: rule.source_item,
    pdfPage: rule.pdf_page,
    deed: rule.deed,
    rule,
    sdBasis,
    rfBasis,
    stampDuty,
    sic,
    pidb,
    registrationFee,
    facilitation,
    pasting,
    mutation,
    total,
    sdNote,
    rfNote,
    overlappingLeaseBand,
    effectiveDate: null,
    departmentPage: punjabSchedule.source?.department_page,
    officialPdf: punjabSchedule.source?.official_pdf,
  };
}
