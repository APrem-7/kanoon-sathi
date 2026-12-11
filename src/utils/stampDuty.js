import telanganaSchedule from '../data/telangana_schedule.json';
import keralaSchedule from '../data/kerala_stamp_duty.json';
import mpSchedule from '../data/mp_stamp_duty.json';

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
