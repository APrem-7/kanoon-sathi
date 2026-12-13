import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  BadgeIndianRupee,
  Building2,
  Check,
  ChevronDown,
  Info,
  Landmark,
  MapPin,
  ReceiptIndianRupee,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  calculateDelhiDuty,
  calculateTelanganaDuty, getTelanganaDeeds, getTelanganaDocuments,
  calculateKeralaCharges, getKeralaDeeds, getKeralaDocuments,
  calculateMPCharges, getMPDeeds, getMPDocuments,
  calculateTamilNaduDuty, getTamilNaduTransactions, getTamilNaduSubtypes,
  getTamilNaduScheduleMeta, isTamilNaduConditionBranched, resolveTamilNaduRule,
  calculateUPDuty, getUPDocuments, getUPSubtypes, getUPRules,
  calculateWBDuty, getWBInstruments, getWBSubtypes,
  calculateAPDuty, getAPCategories, getAPDocumentsByCategory, getAPScheduleMeta,
  calculateUttarakhandDuty, getUttarakhandInstruments, getUttarakhandSubtypes, getUttarakhandScheduleMeta,
  calculateRajasthanDuty, getRajasthanCategories, getRajasthanEntriesByCategory, getRajasthanEntryById, getRajasthanBuyerCategories, getRajasthanScheduleMeta,
  calculatePunjabDuty, getPunjabDeeds, getPunjabDeedByItem, getPunjabScheduleMeta,
} from '../../utils/stampDuty';
import './StampDutyCalculator.css';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const INITIAL_TN_INPUTS = {
  marketValue: '',
  propertyValue1: '',
  propertyValue2: '',
  loanAmount: '',
  possessionGiven: 'no',
  advance: '',
  consideration: '',
  proposedCost: '',
  constructionValue: '',
  agreementConsideration: '',
  shares: ['', ''],
  separatedShares: '',
  capitalInvested: '',
  leaseTotal: '',
  leaseYears: '',
  perpetual: false,
  propertyInvolved: 'no',
  corpus: '',
  auctionPrice: '',
};

const INITIAL_UP_INPUTS = {
  transactionValue: '',
  marketValue: '',
  propertyValue1: '',
  propertyValue2: '',
  consideration: '',
  loanAmount: '',
  separatedShares: '',
  purchaseMoney: '',
  settledValue: '',
  leaseYears: '',
  monthlyRent: '',
  premium: '',
  isBuildingOrFlat: false,
  inDevelopmentArea: false,
  buyerCategory: 'standard',
};

const INITIAL_WB_INPUTS = {
  areaClass: '',
  marketValue: '',
  propertyValue1: '',
  propertyValue2: '',
  mixedAreas: false,
  securedAmount: '',
  capitalInvested: '',
  separatedShares: '',
  totalRentPayable: '',
  avgAnnualRent: '',
  leaseYears: '',
  premium: '',
  otherwisePayableDuty: '',
  sharesPlusConsideration: '',
  wbImmovableValue: '',
  isFamilyMember: false,
  isResidential: false,
  priorDutyPaid: false,
  conditionsConfirmed: false,
  originalLeaseExempt: false,
  includeUserCharge: false,
  pageCount: '17',
};

const INITIAL_AP_INPUTS = {
  propertyAvailable: false,
  consideration: '',
  marketValue: '',
  propertyValue2: '',
  loanAmount: '',
  isQualifyingRelative: false,
  isGovtOrUdaCompliance: false,
  leaseTermYears: '',
  isPerpetual: false,
  isResidentialLease: true,
  totalRent: '',
  averageAnnualRent: '',
  premiumOrAdvance: '',
  improvementsLumpSum: '',
};

const INITIAL_UK_INPUTS = {
  includeServices: false,
  chargeableValue: '',
  registrationValue: '',
  auctionConsideration: '',
  agreedAdvance: '',
  womanEligibleConfirmed: false,
  priorUsesCount: '0',
  isJointPurchase: false,
  jointAllocationConfirmed: false,
  womanShareValue: '',
  familyConfirmed: false,
  isReraPromoterAllottee: false,
  isAgriLoan: false,
  agriEligibilityConfirmed: false,
  leaseTermYears: '',
  totalRent: '',
  averageAnnualRent: '',
  premium: '',
  flatScopeConfirmed: false,
  propertyValue2: '',
  separatedShares: '',
  largestRemainingShare: '',
  personsAuthorised: '',
  counterpartFirstBranch: false,
  copyCount: '1',
  searchYears: '12',
  pageCount: '10',
  marriageAfter90Days: false,
};

const INITIAL_RJ_INPUTS = {
  includeMisc: false,
  marketValue: '',
  consideration: '',
  auctionPrice: '',
  loanAmount: '',
  originalLeaseSD: '',
  buyerCategory: 'Male',
  certificateOfIdentitySubmitted: false,
  overlappingConcession: false,
  eligibilityConfirmed: false,
  fullPriorRfPaid: false,
  anywhereRegistration: false,
};

const INITIAL_PB_INPUTS = {
  consideration: '',
  collectorValue: '',
  annualRent: '',
  averageAnnualRent: '',
  leaseTermYears: '',
  leaseBandConfirmed: false,
  mutationRequired: false,
};

function WrapSelect({ name, value, defaultValue, options, onChange, placeholder = 'Select...' }) {
  const [open, setOpen] = useState(false);
  const [internalValue, setInternalValue] = useState(defaultValue ?? options[0]?.value ?? '');
  const rootRef = useRef(null);
  const currentValue = value !== undefined ? value : internalValue;

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const selectedOpt = options.find((o) => o.value === currentValue);

  return (
    <div className="stamp-duty-wrap-select" ref={rootRef}>
      <input type="hidden" name={name} value={currentValue || ''} />
      <button
        type="button"
        className="stamp-duty-wrap-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{selectedOpt ? selectedOpt.label : placeholder}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="stamp-duty-wrap-menu" role="listbox">
          {options.map((opt) => (
            <button
              key={opt.key || opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === currentValue}
              disabled={Boolean(opt.disabled)}
              className={`stamp-duty-wrap-option${opt.value === currentValue ? ' selected' : ''}${opt.disabled ? ' heading' : ''}`}
              onClick={() => {
                if (opt.disabled) return;
                if (value === undefined) setInternalValue(opt.value);
                if (onChange) onChange(opt.value);
                setOpen(false);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function formatTNComponentSummary(comp) {
  if (!comp) return '';
  if (comp.type === 'unspecified') return 'Unspecified in source';
  if (comp.type === 'fixed') return `Fixed ${rupees.format(comp.fixedInr)}`;
  if (comp.type === 'percent') {
    const pct = `${Number((comp.rate * 100).toFixed(4))}%`;
    if (comp.cap !== null && comp.cap !== undefined) {
      const capLabel = comp.capNote || rupees.format(comp.cap);
      return `${pct} (cap ${capLabel}${comp.capApplied ? ' — applied' : ''})`;
    }
    return pct;
  }
  return '';
}

export default function StampDutyCalculator() {
  const [buyer, setBuyer] = useState('woman');
  const [selectedState, setSelectedState] = useState('delhi');
  const [transaction, setTransaction] = useState('sale');
  const [locationType, setLocationType] = useState('Gram Panchayath');
  const [telanganaDocument, setTelanganaDocument] = useState('');
  const [keralaDocument, setKeralaDocument] = useState('');
  const [mpDocument, setMpDocument] = useState('');
  const [mpAreaType, setMpAreaType] = useState('Urban');
  const [tnSubtype, setTnSubtype] = useState('');
  const [tnInputs, setTnInputs] = useState(INITIAL_TN_INPUTS);
  const [tnError, setTnError] = useState('');
  const [upSubtype, setUpSubtype] = useState('');
  const [upInputs, setUpInputs] = useState(INITIAL_UP_INPUTS);
  const [upError, setUpError] = useState('');
  const [wbSubtype, setWbSubtype] = useState('');
  const [wbInputs, setWbInputs] = useState(INITIAL_WB_INPUTS);
  const [wbError, setWbError] = useState('');
  const [apDeedCode, setApDeedCode] = useState('');
  const [apInputs, setApInputs] = useState(INITIAL_AP_INPUTS);
  const [apError, setApError] = useState('');
  const [ukRuleId, setUkRuleId] = useState('');
  const [ukInputs, setUkInputs] = useState(INITIAL_UK_INPUTS);
  const [ukError, setUkError] = useState('');
  const [rjEntryId, setRjEntryId] = useState('');
  const [rjInputs, setRjInputs] = useState(INITIAL_RJ_INPUTS);
  const [rjError, setRjError] = useState('');
  const [pbInputs, setPbInputs] = useState(INITIAL_PB_INPUTS);
  const [pbError, setPbError] = useState('');
  const [result, setResult] = useState(null);

  const telanganaDeeds = useMemo(() => getTelanganaDeeds(), []);
  const telanganaDocs = useMemo(() => getTelanganaDocuments(transaction), [transaction]);

  const keralaDeeds = useMemo(() => getKeralaDeeds(), []);
  const keralaDocs = useMemo(() => getKeralaDocuments(transaction), [transaction]);

  const mpDeeds = useMemo(() => getMPDeeds(), []);
  const mpDocs = useMemo(() => getMPDocuments(transaction), [transaction]);

  const tnTransactions = useMemo(() => getTamilNaduTransactions(), []);
  const tnSubtypes = useMemo(() => getTamilNaduSubtypes(transaction), [transaction]);
  const tnMeta = useMemo(() => getTamilNaduScheduleMeta(), []);

  const upDocuments = useMemo(() => getUPDocuments(), []);
  const upSubtypes = useMemo(() => getUPSubtypes(transaction), [transaction]);
  const upRules = useMemo(() => getUPRules(), []);

  const wbInstruments = useMemo(() => getWBInstruments(), []);
  const wbSubtypes = useMemo(() => getWBSubtypes(transaction), [transaction]);

  const apCategories = useMemo(() => getAPCategories(), []);
  const apDocs = useMemo(() => getAPDocumentsByCategory(transaction), [transaction]);
  const apMeta = useMemo(() => getAPScheduleMeta(), []);

  const ukItems = useMemo(
    () => getUttarakhandInstruments(ukInputs.includeServices),
    [ukInputs.includeServices]
  );
  const ukSubtypes = useMemo(() => getUttarakhandSubtypes(transaction), [transaction]);
  const ukMeta = useMemo(() => getUttarakhandScheduleMeta(), []);

  const rjCategories = useMemo(() => getRajasthanCategories(rjInputs.includeMisc), [rjInputs.includeMisc]);
  const rjEntries = useMemo(
    () => getRajasthanEntriesByCategory(transaction, rjInputs.includeMisc),
    [transaction, rjInputs.includeMisc]
  );
  const rjBuyerCategories = useMemo(() => getRajasthanBuyerCategories(), []);
  const rjMeta = useMemo(() => getRajasthanScheduleMeta(), []);
  const rjSelectedEntry = useMemo(
    () => (selectedState === 'rajasthan' && rjEntryId ? getRajasthanEntryById(rjEntryId) : null),
    [selectedState, rjEntryId]
  );

  const pbDeeds = useMemo(() => getPunjabDeeds(), []);
  const pbMeta = useMemo(() => getPunjabScheduleMeta(), []);
  const pbSelectedRule = useMemo(
    () => (selectedState === 'punjab' ? getPunjabDeedByItem(transaction) : null),
    [selectedState, transaction]
  );

  useEffect(() => {
    if (selectedState === 'telangana' && telanganaDocs.length > 0) {
      setTelanganaDocument(telanganaDocs[0]);
    }
  }, [selectedState, transaction, telanganaDocs]);

  useEffect(() => {
    if (selectedState === 'kerala' && keralaDocs.length > 0) {
      setKeralaDocument(keralaDocs[0]);
    }
  }, [selectedState, transaction, keralaDocs]);

  useEffect(() => {
    if (selectedState === 'mp' && mpDocs.length > 0) {
      setMpDocument(mpDocs[0]);
    }
  }, [selectedState, transaction, mpDocs]);

  useEffect(() => {
    if (selectedState === 'tamil_nadu') {
      setTnSubtype(tnSubtypes[0] || '');
      setTnInputs(INITIAL_TN_INPUTS);
      setTnError('');
      setResult(null);
    }
  }, [selectedState, transaction, tnSubtypes]);

  useEffect(() => {
    if (selectedState === 'uttar_pradesh') {
      setUpSubtype(upSubtypes[0] || '');
      setUpInputs(INITIAL_UP_INPUTS);
      setUpError('');
      setResult(null);
    }
  }, [selectedState, transaction, upSubtypes]);

  useEffect(() => {
    if (selectedState === 'west_bengal') {
      setWbSubtype(wbSubtypes[0] || '');
      setWbInputs(INITIAL_WB_INPUTS);
      setWbError('');
      setResult(null);
    }
  }, [selectedState, transaction, wbSubtypes]);

  useEffect(() => {
    if (selectedState === 'andhra_pradesh' && apDocs.length > 0) {
      setApDeedCode(apDocs[0].deed_code);
    } else {
      setApDeedCode('');
    }
  }, [selectedState, transaction, apDocs]);

  useEffect(() => {
    if (selectedState === 'uttarakhand') {
      if (ukSubtypes.length > 0) {
        setUkRuleId(ukSubtypes[0].rule_id);
      } else {
        setUkRuleId(`service_${transaction}`);
      }
    } else {
      setUkRuleId('');
    }
  }, [selectedState, transaction, ukSubtypes]);

  useEffect(() => {
    if (selectedState === 'rajasthan') {
      const firstChargeable = rjEntries.find((e) => !e.isHeading);
      setRjEntryId(firstChargeable ? firstChargeable.id : '');
    } else {
      setRjEntryId('');
    }
  }, [selectedState, transaction, rjEntries]);

  useEffect(() => {
    if (selectedState === 'delhi') {
      setTransaction('sale');
    } else if (selectedState === 'telangana') {
      setTransaction('Sale');
    } else if (selectedState === 'kerala') {
      setTransaction('Conveyance');
    } else if (selectedState === 'mp') {
      setTransaction('Conveyance');
    } else if (selectedState === 'tamil_nadu') {
      setTransaction(tnTransactions[0] || 'Conveyance (Sale)');
    } else if (selectedState === 'uttar_pradesh') {
      setTransaction(upDocuments[0] || 'Sale Deed (Conveyance)');
    } else if (selectedState === 'west_bengal') {
      setTransaction(wbInstruments[0] || 'Conveyance (Sale)');
    } else if (selectedState === 'andhra_pradesh') {
      setTransaction(apCategories[0]?.major_code || '01');
    } else if (selectedState === 'uttarakhand') {
      setTransaction('1');
    } else if (selectedState === 'rajasthan') {
      setTransaction(rjCategories[0]?.category || 'Sale Deed (Conveyance)');
    } else if (selectedState === 'punjab') {
      setTransaction(pbDeeds[0]?.source_item || '1');
    }
    setTnInputs(INITIAL_TN_INPUTS);
    setTnError('');
    setUpInputs(INITIAL_UP_INPUTS);
    setUpError('');
    setWbInputs(INITIAL_WB_INPUTS);
    setWbError('');
    setApInputs(INITIAL_AP_INPUTS);
    setApError('');
    setUkInputs(INITIAL_UK_INPUTS);
    setUkError('');
    setRjInputs(INITIAL_RJ_INPUTS);
    setRjError('');
    setPbInputs(INITIAL_PB_INPUTS);
    setPbError('');
    setResult(null);
  }, [selectedState, tnTransactions, upDocuments, wbInstruments, apCategories, rjCategories, pbDeeds]);

  const updatePbField = (field, value) => {
    setPbInputs(prev => ({ ...prev, [field]: value }));
    setPbError('');
    setResult(null);
  };

  const updateRjField = (field, value) => {
    setRjInputs(prev => ({ ...prev, [field]: value }));
    setRjError('');
    setResult(null);
  };

  const updateUkField = (field, value) => {
    setUkInputs(prev => ({ ...prev, [field]: value }));
    setUkError('');
    setResult(null);
  };

  const updateApField = (field, value) => {
    setApInputs(prev => ({ ...prev, [field]: value }));
    setApError('');
    setResult(null);
  };

  const updateWbField = (field, value) => {
    setWbInputs(prev => ({ ...prev, [field]: value }));
    setWbError('');
  };

  const updateUpField = (field, value) => {
    setUpInputs(prev => ({ ...prev, [field]: value }));
    setUpError('');
  };

  const upPreviewRule = useMemo(() => {
    if (selectedState !== 'uttar_pradesh') return null;
    const matches = upRules.filter(r => r.document_name === transaction);
    return (upSubtype ? matches.find(r => r.subtype === upSubtype) : matches[0]) || null;
  }, [selectedState, upRules, transaction, upSubtype]);

  const updateTnField = (field, value) => {
    setTnInputs(prev => ({ ...prev, [field]: value }));
    setTnError('');
  };

  const updateTnShare = (index, value) => {
    setTnInputs(prev => {
      const next = [...prev.shares];
      next[index] = value;
      return { ...prev, shares: next };
    });
    setTnError('');
  };

  const addTnShare = () => {
    setTnInputs(prev => ({ ...prev, shares: [...prev.shares, ''] }));
  };

  const removeTnShare = (index) => {
    setTnInputs(prev => ({
      ...prev,
      shares: prev.shares.filter((_, i) => i !== index),
    }));
  };

  const tnResolvedPreview = useMemo(() => {
    if (selectedState !== 'tamil_nadu') return null;
    if (isTamilNaduConditionBranched(transaction)) {
      if (transaction === 'Agreement to sale') {
        return resolveTamilNaduRule(transaction, '', tnInputs).rule;
      }
      if (transaction === 'Declaration of Trust') {
        return resolveTamilNaduRule(transaction, '', tnInputs).rule;
      }
      return null;
    }
    return resolveTamilNaduRule(transaction, tnSubtype, tnInputs).rule || null;
  }, [selectedState, transaction, tnSubtype, tnInputs]);

  const calculate = (event) => {
    event.preventDefault();
    if (selectedState === 'tamil_nadu') {
      const calc = calculateTamilNaduDuty(transaction, tnSubtype, tnInputs);
      if (!calc.ok) {
        setTnError(calc.error);
        setResult(null);
        return;
      }
      setTnError('');
      setResult(calc);
      return;
    }

    if (selectedState === 'uttar_pradesh') {
      const calc = calculateUPDuty(transaction, upSubtype, upInputs);
      if (!calc.ok) {
        setUpError(calc.error);
        setResult(null);
        return;
      }
      setUpError('');
      setResult(calc);
      return;
    }

    if (selectedState === 'west_bengal') {
      const calc = calculateWBDuty(transaction, wbSubtype, wbInputs);
      if (!calc.ok) {
        setWbError(calc.error);
        setResult(null);
        return;
      }
      setWbError('');
      setResult(calc);
      return;
    }

    if (selectedState === 'andhra_pradesh') {
      const calc = calculateAPDuty(apDeedCode, apInputs);
      if (!calc.ok) {
        setApError(calc.error);
        setResult(null);
        return;
      }
      setApError('');
      setResult(calc);
      return;
    }

    if (selectedState === 'uttarakhand') {
      const targetRule = ukRuleId || `service_${transaction}`;
      const calc = calculateUttarakhandDuty(targetRule, ukInputs);
      if (!calc.ok) {
        setUkError(calc.error);
        setResult(null);
        return;
      }
      setUkError('');
      setResult(calc);
      return;
    }

    if (selectedState === 'rajasthan') {
      const calc = calculateRajasthanDuty(rjEntryId, rjInputs);
      if (!calc.ok) {
        setRjError(calc.error);
        setResult(null);
        return;
      }
      setRjError('');
      setResult(calc);
      return;
    }

    if (selectedState === 'punjab') {
      const calc = calculatePunjabDuty(transaction, pbInputs);
      if (!calc.ok) {
        setPbError(calc.error);
        setResult(null);
        return;
      }
      setPbError('');
      setResult(calc);
      return;
    }

    const data = new FormData(event.currentTarget);
    const consideration = Number(data.get('consideration'));
    const circleValue = Number(data.get('circleValue')) || 0;

    if (selectedState === 'delhi') {
      setResult({
        ...calculateDelhiDuty(consideration, circleValue, buyer),
        state: 'delhi'
      });
    } else if (selectedState === 'telangana') {
      const calculation = calculateTelanganaDuty(consideration, circleValue, transaction, telanganaDocument);
      if (calculation) {
        setResult({ ...calculation, state: 'telangana' });
      }
    } else if (selectedState === 'kerala') {
      const calculation = calculateKeralaCharges(consideration, circleValue, transaction, keralaDocument);
      if (calculation) {
        setResult({ ...calculation, state: 'kerala' });
      }
    } else if (selectedState === 'mp') {
      const calculation = calculateMPCharges(consideration, circleValue, transaction, mpDocument, mpAreaType);
      if (calculation) {
        setResult({ ...calculation, state: 'mp' });
      }
    }
  };

  const showTelanganaLocation = false; // We don't use the simple locationType anymore

  return (
    <div className="stamp-duty-view animate-fadeIn">
      <header className="stamp-duty-hero">
        <div>
          <span className="stamp-duty-eyebrow"><Landmark size={14} /> Property registration, simplified</span>
          <h2>Know your stamp duty <span>before you sign.</span></h2>
          <p>Answer a few questions to estimate the government charges on your property transaction.</p>
        </div>
        <div className="stamp-duty-trust"><ShieldCheck size={17} /><span><strong>Private calculation</strong>Your details stay on this device</span></div>
      </header>

      <div className="stamp-duty-grid">
        <form
          className="stamp-duty-form"
          noValidate={selectedState === 'tamil_nadu' || selectedState === 'uttar_pradesh' || selectedState === 'west_bengal' || selectedState === 'andhra_pradesh' || selectedState === 'uttarakhand' || selectedState === 'rajasthan' || selectedState === 'punjab'}
          onSubmit={calculate}
          onReset={() => {
            setBuyer('woman');
            setSelectedState('delhi');
            setTransaction('sale');
            setTnSubtype('');
            setTnInputs(INITIAL_TN_INPUTS);
            setTnError('');
            setUpSubtype('');
            setUpInputs(INITIAL_UP_INPUTS);
            setUpError('');
            setWbSubtype('');
            setWbInputs(INITIAL_WB_INPUTS);
            setWbError('');
            setApDeedCode('');
            setApInputs(INITIAL_AP_INPUTS);
            setApError('');
            setUkRuleId('');
            setUkInputs(INITIAL_UK_INPUTS);
            setUkError('');
            setRjEntryId('');
            setRjInputs(INITIAL_RJ_INPUTS);
            setRjError('');
            setPbInputs(INITIAL_PB_INPUTS);
            setPbError('');
            setResult(null);
          }}
        >
          <div className="stamp-duty-card-title">
            <span>01</span>
            <div><h3>Transaction details</h3><p>Fields used for duty or property valuation.</p></div>
          </div>

          <div className="stamp-duty-fields">
            <label>
              State / Union Territory
              <WrapSelect
                name="state"
                value={selectedState}
                options={[
                  { value: 'delhi', label: 'Delhi' },
                  { value: 'telangana', label: 'Telangana' },
                  { value: 'kerala', label: 'Kerala' },
                  { value: 'mp', label: 'Madhya Pradesh' },
                  { value: 'tamil_nadu', label: 'Tamil Nadu' },
                  { value: 'uttar_pradesh', label: 'Uttar Pradesh' },
                  { value: 'west_bengal', label: 'West Bengal' },
                  { value: 'andhra_pradesh', label: 'Andhra Pradesh' },
                  { value: 'uttarakhand', label: 'Uttarakhand' },
                  { value: 'rajasthan', label: 'Rajasthan' },
                  { value: 'punjab', label: 'Punjab' },
                ]}
                onChange={(val) => setSelectedState(val)}
              />
            </label>
            <label>
              Transaction type
              <WrapSelect
                name="transaction"
                value={transaction}
                options={
                  selectedState === 'delhi'
                    ? [
                        { value: 'sale', label: 'Sale deed' },
                        { value: 'gift', label: 'Gift deed' },
                        { value: 'conveyance', label: 'Conveyance deed' },
                      ]
                    : selectedState === 'telangana'
                      ? telanganaDeeds.map((deed) => ({ value: deed, label: deed }))
                      : selectedState === 'kerala'
                        ? keralaDeeds.map((deed) => ({ value: deed, label: deed }))
                        : selectedState === 'tamil_nadu'
                          ? tnTransactions.map((tx) => ({ value: tx, label: tx }))
                          : selectedState === 'uttar_pradesh'
                            ? upDocuments.map((doc) => ({ value: doc, label: doc }))
                            : selectedState === 'west_bengal'
                              ? wbInstruments.map((inst) => ({ value: inst, label: inst }))
                              : selectedState === 'andhra_pradesh'
                                ? apCategories.map((cat) => ({
                                    value: cat.major_code,
                                    label: cat.type_bilingual || cat.type_en,
                                  }))
                                : selectedState === 'uttarakhand'
                                  ? ukItems.map((item) => ({
                                      value: String(item.item),
                                      label: item.document_or_service,
                                    }))
                                  : selectedState === 'rajasthan'
                                    ? rjCategories.map((cat) => ({
                                        value: cat.category,
                                        label: cat.category,
                                      }))
                                    : selectedState === 'punjab'
                                      ? pbDeeds.map((d) => ({
                                          value: d.source_item,
                                          label: d.deed,
                                        }))
                                      : mpDeeds.map((deed) => ({ value: deed, label: deed }))
                }
                onChange={(val) => {
                  setTransaction(val);
                  if (selectedState === 'andhra_pradesh') {
                    setApInputs(INITIAL_AP_INPUTS);
                    setApError('');
                    setResult(null);
                  } else if (selectedState === 'uttarakhand') {
                    setUkInputs(prev => ({ ...INITIAL_UK_INPUTS, includeServices: prev.includeServices }));
                    setUkError('');
                    setResult(null);
                  } else if (selectedState === 'rajasthan') {
                    setRjInputs(prev => ({ ...INITIAL_RJ_INPUTS, includeMisc: prev.includeMisc }));
                    setRjError('');
                    setResult(null);
                  } else if (selectedState === 'punjab') {
                    setPbInputs(INITIAL_PB_INPUTS);
                    setPbError('');
                    setResult(null);
                  }
                }}
              />
            </label>

            {selectedState === 'telangana' && telanganaDocs.length > 1 && (
              <label className="stamp-duty-field-full" style={{ gridColumn: '1 / -1' }}>
                Specific document / Subtype
                <WrapSelect
                  name="telanganaDocument"
                  value={telanganaDocument}
                  options={telanganaDocs.map((doc) => ({ value: doc, label: doc }))}
                  onChange={(val) => setTelanganaDocument(val)}
                />
              </label>
            )}

            {selectedState === 'kerala' && keralaDocs.length > 1 && (
              <label className="stamp-duty-field-full" style={{ gridColumn: '1 / -1' }}>
                Specific document / Subtype
                <WrapSelect
                  name="keralaDocument"
                  value={keralaDocument}
                  options={keralaDocs.map((doc) => ({ value: doc, label: doc }))}
                  onChange={(val) => setKeralaDocument(val)}
                />
              </label>
            )}

            {selectedState === 'mp' && mpDocs.length > 0 && (
              <label className="stamp-duty-field-full" style={{ gridColumn: '1 / -1' }}>
                Instrument / Document Name
                <WrapSelect
                  name="mpDocument"
                  value={mpDocument}
                  options={mpDocs.map((doc) => ({ value: doc, label: doc }))}
                  onChange={(val) => setMpDocument(val)}
                />
              </label>
            )}

            {selectedState === 'tamil_nadu' && tnSubtypes.length > 1 && (
              <label className="stamp-duty-field-full">
                Specific document / Subtype
                <WrapSelect
                  name="tnSubtype"
                  value={tnSubtype}
                  options={tnSubtypes.map((sub) => ({ value: sub, label: sub }))}
                  onChange={(val) => setTnSubtype(val)}
                />
              </label>
            )}

            {selectedState === 'uttar_pradesh' && upSubtypes.length > 1 && (
              <label className="stamp-duty-field-full">
                Specific document / Subtype
                <WrapSelect
                  name="upSubtype"
                  value={upSubtype}
                  options={upSubtypes.map((sub) => ({ value: sub, label: sub }))}
                  onChange={(val) => {
                    setUpSubtype(val);
                    setUpInputs(INITIAL_UP_INPUTS);
                    setUpError('');
                    setResult(null);
                  }}
                />
              </label>
            )}

            {selectedState === 'west_bengal' && wbSubtypes.length > 1 && (
              <label className="stamp-duty-field-full">
                Specific document / Subtype
                <WrapSelect
                  name="wbSubtype"
                  value={wbSubtype}
                  options={wbSubtypes.map((sub) => ({ value: sub, label: sub }))}
                  onChange={(val) => {
                    setWbSubtype(val);
                    setWbInputs(INITIAL_WB_INPUTS);
                    setWbError('');
                    setResult(null);
                  }}
                />
              </label>
            )}

            {selectedState === 'andhra_pradesh' && apDocs.length > 0 && (
              <label className="stamp-duty-field-full">
                Specific document / Deed code (Major/Minor)
                <WrapSelect
                  name="apDeedCode"
                  value={apDeedCode}
                  options={apDocs.map((doc) => ({
                    value: doc.deed_code,
                    label: `[${doc.deed_code}] ${doc.nature_bilingual || doc.nature_en}`,
                  }))}
                  onChange={(val) => {
                    setApDeedCode(val);
                    setApInputs(INITIAL_AP_INPUTS);
                    setApError('');
                    setResult(null);
                  }}
                />
              </label>
            )}

            {selectedState === 'mp' && (
              <label className="stamp-duty-field-full" style={{ gridColumn: '1 / -1' }}>
                Location Jurisdiction
                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  {[['Urban', 'Urban (Municipal Corp / Council)'], ['Rural', 'Rural (Janpad Panchayat)']].map(([val, label]) => (
                    <label key={val} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: mpAreaType === val ? '600' : '400' }}>
                      <input type="radio" name="mpAreaType" value={val} checked={mpAreaType === val} onChange={() => setMpAreaType(val)} />
                      {label}
                    </label>
                  ))}
                </div>
              </label>
            )}

            {showTelanganaLocation && (
              <label>
                Location type
                <WrapSelect
                  name="locationType"
                  value={locationType}
                  options={[
                    { value: 'Gram Panchayath', label: 'Gram Panchayath' },
                    { value: 'other areas', label: 'Other areas' },
                  ]}
                  onChange={(val) => setLocationType(val)}
                />
              </label>
            )}

            {selectedState === 'uttarakhand' && ukSubtypes.length > 1 && (
              <label className="stamp-duty-field-full">
                Specific case / Rule ID
                <WrapSelect
                  name="ukRuleId"
                  value={ukRuleId}
                  options={ukSubtypes.map((sub) => ({
                    value: sub.rule_id,
                    label: `[${sub.rule_id}] ${sub.case}`,
                  }))}
                  onChange={(val) => {
                    setUkRuleId(val);
                    setUkInputs(prev => ({ ...INITIAL_UK_INPUTS, includeServices: prev.includeServices }));
                    setUkError('');
                    setResult(null);
                  }}
                />
              </label>
            )}

            {selectedState === 'rajasthan' && rjEntries.length > 0 && (
              <label className="stamp-duty-field-full">
                Specific document / Subtype (Rates as published on 1 May 2024)
                <WrapSelect
                  name="rjEntryId"
                  value={rjEntryId}
                  options={rjEntries.map((entry) => ({
                    key: entry.id,
                    value: entry.id,
                    disabled: entry.isHeading,
                    label: entry.isHeading
                      ? `— ${entry.document_subtype} —`
                      : `${entry.indent ? '↳ ' : ''}${entry.document_subtype} (${entry.id})`,
                  }))}
                  onChange={(val) => {
                    setRjEntryId(val);
                    setRjInputs(prev => ({ ...INITIAL_RJ_INPUTS, includeMisc: prev.includeMisc }));
                    setRjError('');
                    setResult(null);
                  }}
                />
              </label>
            )}

            {selectedState !== 'tamil_nadu' && selectedState !== 'uttar_pradesh' && selectedState !== 'west_bengal' && selectedState !== 'andhra_pradesh' && selectedState !== 'uttarakhand' && selectedState !== 'rajasthan' && selectedState !== 'punjab' && (
              <>
                <label>
                  Property type
                  <WrapSelect
                    name="propertyType"
                    defaultValue="residential"
                    options={[
                      { value: 'residential', label: 'Residential flat / house' },
                      { value: 'commercial', label: 'Commercial property' },
                      { value: 'plot', label: 'Residential plot' },
                      { value: 'agricultural', label: 'Agricultural land' },
                    ]}
                  />
                </label>
                <label>
                  District / locality
                  <span className="stamp-duty-input-icon"><MapPin size={15} /><input name="locality" placeholder="e.g. South Delhi" required /></span>
                </label>
              </>
            )}
          </div>

          {selectedState === 'punjab' ? (
            <div className="stamp-duty-fields" style={{ marginTop: '15px' }}>
              {pbSelectedRule?.duty_basis === 'Higher of consideration and collector value' ? (
                <>
                  <label>
                    Consideration amount (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={pbInputs.consideration} onChange={(e) => updatePbField('consideration', e.target.value)} /></span>
                  </label>
                  <label>
                    Collector value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="collectorValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={pbInputs.collectorValue} onChange={(e) => updatePbField('collectorValue', e.target.value)} /></span>
                  </label>
                </>
              ) : pbSelectedRule?.source_item?.startsWith('10.') ? (
                <>
                  <label>
                    Lease term (years, optional boundary check)
                    <input name="leaseTermYears" type="text" inputMode="decimal" placeholder="e.g. 3 or 15" value={pbInputs.leaseTermYears} onChange={(e) => updatePbField('leaseTermYears', e.target.value)} />
                    <small>Printed bands overlap at exact 5, 10, 20 and 30 years.</small>
                  </label>
                  {pbSelectedRule.source_item === '10.i' ? (
                    <label>
                      Annual rent amount (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="annualRent" type="text" inputMode="decimal" placeholder="e.g. 120000" value={pbInputs.annualRent} onChange={(e) => updatePbField('annualRent', e.target.value)} /></span>
                    </label>
                  ) : (
                    <>
                      <label>
                        Average annual rent (AAR, ₹)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="averageAnnualRent" type="text" inputMode="decimal" placeholder="e.g. 240000" value={pbInputs.averageAnnualRent} onChange={(e) => updatePbField('averageAnnualRent', e.target.value)} /></span>
                      </label>
                      <label>
                        Annual rent for RF (₹, defaults to AAR)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="annualRent" type="text" inputMode="decimal" placeholder="Optional if same as AAR" value={pbInputs.annualRent} onChange={(e) => updatePbField('annualRent', e.target.value)} /></span>
                      </label>
                    </>
                  )}
                  {[5, 10, 20, 30].includes(Number(pbInputs.leaseTermYears)) && pbInputs.leaseTermYears !== '' && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input type="checkbox" name="leaseBandConfirmed" checked={pbInputs.leaseBandConfirmed} onChange={(e) => updatePbField('leaseBandConfirmed', e.target.checked)} />
                        Confirm selected lease band applies for exact {pbInputs.leaseTermYears}-year boundary
                      </label>
                    </div>
                  )}
                </>
              ) : (
                <div className="stamp-duty-info-box">
                  Fixed-amount schedule entry (<strong>Item {pbSelectedRule?.source_item}</strong>: {pbSelectedRule?.deed}) — no property valuation required.
                </div>
              )}

              <div className="stamp-duty-field-full">
                <label className="stamp-duty-checkbox">
                  <input
                    type="checkbox"
                    name="mutationRequired"
                    checked={pbInputs.mutationRequired}
                    onChange={(e) => updatePbField('mutationRequired', e.target.checked)}
                  />
                  Mutation required? (adds ₹600)
                </label>
              </div>
            </div>
          ) : selectedState === 'rajasthan' ? (
            <div className="stamp-duty-fields" style={{ marginTop: '15px' }}>
              <div className="stamp-duty-field-full">
                <span className="stamp-duty-badge">Rates as published on {rjMeta.applicableOn}</span>
              </div>
              <div className="stamp-duty-field-full">
                <label className="stamp-duty-checkbox">
                  <input
                    type="checkbox"
                    name="includeMisc"
                    checked={rjInputs.includeMisc}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      const nextCats = getRajasthanCategories(checked);
                      setRjInputs(prev => ({ ...INITIAL_RJ_INPUTS, includeMisc: checked }));
                      setTransaction(nextCats[0]?.category || (checked ? 'Category under Registration Act' : 'Sale Deed (Conveyance)'));
                      setRjError('');
                      setResult(null);
                    }}
                  />
                  Switch to Misc fees master (M001–M036 services)
                </label>
              </div>

              {!rjInputs.includeMisc && rjSelectedEntry && (
                <>
                  {rjSelectedEntry.category_applies === 'Y' && (
                    <>
                      <label className="stamp-duty-field-full">
                        Applicable buyer category (Buyer categories)
                        <WrapSelect
                          name="buyerCategory"
                          value={rjInputs.buyerCategory}
                          options={rjBuyerCategories.map((b) => ({
                            value: b.category,
                            label: `${b.category} (${Number((b.rate * 100).toFixed(2))}% • ${b.notification})`,
                          }))}
                          onChange={(val) => updateRjField('buyerCategory', val)}
                        />
                      </label>
                      {(rjInputs.buyerCategory === 'Disability above 80%' || rjInputs.buyerCategory === 'Transgender') && (
                        <div className="stamp-duty-field-full">
                          <label className="stamp-duty-checkbox">
                            <input
                              type="checkbox"
                              name="certificateOfIdentitySubmitted"
                              checked={rjInputs.certificateOfIdentitySubmitted}
                              onChange={(e) => updateRjField('certificateOfIdentitySubmitted', e.target.checked)}
                            />
                            Certificate of identity submitted &amp; verified (required for 0% remission)
                          </label>
                        </div>
                      )}
                      <div className="stamp-duty-field-full">
                        <label className="stamp-duty-checkbox">
                          <input
                            type="checkbox"
                            name="overlappingConcession"
                            checked={rjInputs.overlappingConcession}
                            onChange={(e) => updateRjField('overlappingConcession', e.target.checked)}
                          />
                          Multiple / overlapping concessions apply (requires clarification)
                        </label>
                      </div>
                    </>
                  )}

                  {/Condition-\s*EC|Udyam/i.test(rjSelectedEntry.sd_after_rebate || '') && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input
                          type="checkbox"
                          name="eligibilityConfirmed"
                          checked={rjInputs.eligibilityConfirmed}
                          onChange={(e) => updateRjField('eligibilityConfirmed', e.target.checked)}
                        />
                        Confirm eligibility certificate / scheme condition ({rjSelectedEntry.sd_after_rebate})
                      </label>
                    </div>
                  )}

                  {/if full registration fees has been paid/i.test(rjSelectedEntry.rf_notification || '') && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input
                          type="checkbox"
                          name="fullPriorRfPaid"
                          checked={rjInputs.fullPriorRfPaid}
                          onChange={(e) => updateRjField('fullPriorRfPaid', e.target.checked)}
                        />
                        Full registration fee already paid on prior agreement/POA (caps RF at ₹1,000)
                      </label>
                    </div>
                  )}

                  {/auction/i.test(rjSelectedEntry.sd_as_published || '') ? (
                    <label className="stamp-duty-field-full">
                      Auction price (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="auctionPrice" type="text" inputMode="decimal" placeholder="e.g. 3000000" value={rjInputs.auctionPrice} onChange={(e) => updateRjField('auctionPrice', e.target.value)} /></span>
                    </label>
                  ) : /loan|secured|bond|contract/i.test(rjSelectedEntry.sd_as_published || '') ? (
                    <label className="stamp-duty-field-full">
                      Amount secured / loan / contract value (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="loanAmount" type="text" inputMode="decimal" placeholder="e.g. 1000000" value={rjInputs.loanAmount} onChange={(e) => updateRjField('loanAmount', e.target.value)} /></span>
                    </label>
                  ) : /consideration/i.test(`${rjSelectedEntry.sd_as_published || ''} ${rjSelectedEntry.sd_after_rebate || ''}`) && !/market value/i.test(rjSelectedEntry.sd_as_published || '') ? (
                    <label className="stamp-duty-field-full">
                      Consideration amount (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="e.g. 2000000" value={rjInputs.consideration} onChange={(e) => updateRjField('consideration', e.target.value)} /></span>
                    </label>
                  ) : (
                    <label className="stamp-duty-field-full">
                      Assessed market value / property value (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={rjInputs.marketValue} onChange={(e) => updateRjField('marketValue', e.target.value)} /></span>
                    </label>
                  )}

                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input
                        type="checkbox"
                        name="anywhereRegistration"
                        checked={rjInputs.anywhereRegistration}
                        onChange={(e) => updateRjField('anywhereRegistration', e.target.checked)}
                      />
                      Anywhere Registration Scheme (site inspection compulsory)
                    </label>
                  </div>
                </>
              )}

              {rjInputs.includeMisc && rjSelectedEntry && (
                <div className="stamp-duty-info-box">
                  Miscellaneous service <strong>{rjSelectedEntry.id}</strong>: {rjSelectedEntry.document_subtype} (RF as published: {rjSelectedEntry.rf_as_published}).
                </div>
              )}
            </div>
          ) : selectedState === 'uttarakhand' ? (
            <div className="stamp-duty-fields" style={{ marginTop: '15px' }}>
              <div className="stamp-duty-field-full">
                <label className="stamp-duty-checkbox">
                  <input
                    type="checkbox"
                    name="includeServices"
                    checked={ukInputs.includeServices}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setUkInputs(prev => ({ ...prev, includeServices: checked }));
                      if (!checked && Number(transaction) >= 44) {
                        setTransaction('1');
                      }
                      setResult(null);
                    }}
                  />
                  Include department services (Items 44–54: searches, copies, marriage — kept separate from property totals)
                </label>
              </div>

              {Number(transaction) >= 44 ? (
                <>
                  {(Number(transaction) === 44 || Number(transaction) === 45) && (
                    <label className="stamp-duty-field-full">
                      Number of years to search
                      <input name="searchYears" type="text" inputMode="numeric" placeholder="e.g. 12" value={ukInputs.searchYears} onChange={(e) => updateUkField('searchYears', e.target.value)} />
                    </label>
                  )}
                  {[46, 48, 50].includes(Number(transaction)) && (
                    <label className="stamp-duty-field-full">
                      Number of pages
                      <input name="pageCount" type="text" inputMode="numeric" placeholder="e.g. 10" value={ukInputs.pageCount} onChange={(e) => updateUkField('pageCount', e.target.value)} />
                    </label>
                  )}
                  {Number(transaction) === 54 && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input type="checkbox" name="marriageAfter90Days" checked={ukInputs.marriageAfter90Days} onChange={(e) => updateUkField('marriageAfter90Days', e.target.checked)} />
                        Application made after 90 days of marriage (₹200 instead of ₹101)
                      </label>
                    </div>
                  )}
                  {![44, 45, 46, 48, 50, 54].includes(Number(transaction)) && (
                    <div className="stamp-duty-info-box">
                      No separate fee listed in the published schedule for Item {transaction}.
                    </div>
                  )}
                </>
              ) : ['receipt', 'poa_1', 'poa_2', 'poa_3', 'poa_4', 'will', 'adoption', 'award_unvalued', 'release_high', 'apprentice', 'acknowledgment', 'affidavit', 'authenticated_poa', 'memorandum_500', 'memorandum_1000', 'reconveyance', 'rectification', 'cancel_will', 'composition', 'dissolve_partnership', 'divorce'].includes(ukRuleId) ? (
                <div className="stamp-duty-info-box">
                  Fixed-charge or status-verified branch (<strong>{ukRuleId}</strong>) — no property valuation required.
                </div>
              ) : ukRuleId === 'rera_agreement' || ((ukRuleId === 'agreement' || ukRuleId === 'agreement_possession') && ukInputs.isReraPromoterAllottee) ? (
                <>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isReraPromoterAllottee" checked={ukRuleId === 'rera_agreement' || ukInputs.isReraPromoterAllottee} onChange={(e) => { updateUkField('isReraPromoterAllottee', e.target.checked); if (!e.target.checked && ukRuleId === 'rera_agreement') setUkRuleId('agreement'); }} />
                      Qualifying promoter-to-allottee agreement under RERA 2016 (Notice 25.3 — ₹1,000 fixed duty)
                    </label>
                  </div>
                  <div className="stamp-duty-info-box">
                    Fixed ₹1,000 stamp duty applies; registration fee requires separate official verification.
                  </div>
                </>
              ) : ukRuleId === 'agreement' ? (
                <>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isReraPromoterAllottee" checked={ukInputs.isReraPromoterAllottee} onChange={(e) => updateUkField('isReraPromoterAllottee', e.target.checked)} />
                      Qualifying promoter-to-allottee agreement under RERA 2016 (Notice 25.3 — takes precedence)
                    </label>
                  </div>
                  <label>
                    Consideration in agreement (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="chargeableValue" type="text" inputMode="decimal" placeholder="e.g. 2000000" value={ukInputs.chargeableValue} onChange={(e) => updateUkField('chargeableValue', e.target.value)} /></span>
                  </label>
                  <label>
                    Agreed advance money (₹, for 2% fee check)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="agreedAdvance" type="text" inputMode="decimal" placeholder="e.g. 200000" value={ukInputs.agreedAdvance} onChange={(e) => updateUkField('agreedAdvance', e.target.value)} /></span>
                  </label>
                </>
              ) : ukRuleId === 'auction' ? (
                <label className="stamp-duty-field-full">
                  Auction consideration (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="auctionConsideration" type="text" inputMode="decimal" placeholder="e.g. 3000000" value={ukInputs.auctionConsideration} onChange={(e) => updateUkField('auctionConsideration', e.target.value)} /></span>
                  <small>Market value is not applicable for Article 18 sale certificates.</small>
                </label>
              ) : ukRuleId === 'sale_woman' ? (
                <>
                  <label>
                    Assessed chargeable value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="chargeableValue" type="text" inputMode="decimal" placeholder="e.g. 3000000" value={ukInputs.chargeableValue} onChange={(e) => updateUkField('chargeableValue', e.target.value)} /></span>
                  </label>
                  <label>
                    Prior qualifying uses under Notice 17.3
                    <WrapSelect
                      name="priorUsesCount"
                      value={ukInputs.priorUsesCount}
                      options={[
                        { value: '0', label: '0 prior uses (eligible)' },
                        { value: '1', label: '1 prior use (1 remaining)' },
                        { value: '2', label: '2+ prior uses (concession exhausted — 5% applies)' },
                      ]}
                      onChange={(val) => updateUkField('priorUsesCount', val)}
                    />
                  </label>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="womanEligibleConfirmed" checked={ukInputs.womanEligibleConfirmed} onChange={(e) => updateUkField('womanEligibleConfirmed', e.target.checked)} />
                      Confirm woman buyer eligibility and prior-use status under Notice 17.3
                    </label>
                  </div>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isJointPurchase" checked={ukInputs.isJointPurchase} onChange={(e) => updateUkField('isJointPurchase', e.target.checked)} />
                      Jointly purchased property
                    </label>
                  </div>
                  {ukInputs.isJointPurchase && (
                    <>
                      <label>
                        Qualifying woman buyer share value (₹)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="womanShareValue" type="text" inputMode="decimal" placeholder="e.g. 1500000" value={ukInputs.womanShareValue} onChange={(e) => updateUkField('womanShareValue', e.target.value)} /></span>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', paddingTop: '16px' }}>
                        <label className="stamp-duty-checkbox">
                          <input type="checkbox" name="jointAllocationConfirmed" checked={ukInputs.jointAllocationConfirmed} onChange={(e) => updateUkField('jointAllocationConfirmed', e.target.checked)} />
                          Ownership share &amp; concession allocation verified
                        </label>
                      </div>
                    </>
                  )}
                </>
              ) : ['family_coowners', 'gift_family', 'settlement_family_up_to_10cr', 'settlement_family_over_10cr'].includes(ukRuleId) ? (
                <>
                  <label className="stamp-duty-field-full">
                    Chargeable value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="chargeableValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={ukInputs.chargeableValue} onChange={(e) => updateUkField('chargeableValue', e.target.value)} /></span>
                  </label>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="familyConfirmed" checked={ukInputs.familyConfirmed} onChange={(e) => updateUkField('familyConfirmed', e.target.checked)} />
                      Confirm qualifying family relationship (father, mother, spouse, son, daughter, daughter-in-law, brother, sister, or grandchild)
                    </label>
                  </div>
                </>
              ) : ukRuleId.startsWith('partition') ? (
                <>
                  <label>
                    Separated shares value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="separatedShares" type="text" inputMode="decimal" placeholder="e.g. 4000000" value={ukInputs.separatedShares} onChange={(e) => updateUkField('separatedShares', e.target.value)} /></span>
                  </label>
                  <label>
                    Largest remaining share value (₹, for fee)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="largestRemainingShare" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={ukInputs.largestRemainingShare} onChange={(e) => updateUkField('largestRemainingShare', e.target.value)} /></span>
                  </label>
                  {ukRuleId !== 'partition' && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input type="checkbox" name="familyConfirmed" checked={ukInputs.familyConfirmed} onChange={(e) => updateUkField('familyConfirmed', e.target.checked)} />
                        Confirm qualifying family relationship under Schedule Item 1
                      </label>
                    </div>
                  )}
                </>
              ) : ['mortgage_with', 'mortgage_without', 'agri_loan'].includes(ukRuleId) ? (
                <>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isAgriLoan" checked={ukRuleId === 'agri_loan' || ukInputs.isAgriLoan} onChange={(e) => { updateUkField('isAgriLoan', e.target.checked); if (!e.target.checked && ukRuleId === 'agri_loan') setUkRuleId('mortgage_with'); }} />
                      Farmer agricultural-work loan ≤ ₹10 lakh from qualifying institution (Notice 24.5)
                    </label>
                  </div>
                  {(ukRuleId === 'agri_loan' || ukInputs.isAgriLoan) && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input type="checkbox" name="agriEligibilityConfirmed" checked={ukInputs.agriEligibilityConfirmed} onChange={(e) => updateUkField('agriEligibilityConfirmed', e.target.checked)} />
                        Confirm farmer status, agricultural purpose &amp; qualifying institution
                      </label>
                    </div>
                  )}
                  <label className="stamp-duty-field-full">
                    Amount secured / loan amount (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="chargeableValue" type="text" inputMode="decimal" placeholder="e.g. 800000" value={ukInputs.chargeableValue} onChange={(e) => updateUkField('chargeableValue', e.target.value)} /></span>
                  </label>
                </>
              ) : ukRuleId === 'exchange' ? (
                <>
                  <label>
                    Property 1 value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="chargeableValue" type="text" inputMode="decimal" placeholder="e.g. 4000000" value={ukInputs.chargeableValue} onChange={(e) => updateUkField('chargeableValue', e.target.value)} /></span>
                  </label>
                  <label>
                    Property 2 value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue2" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={ukInputs.propertyValue2} onChange={(e) => updateUkField('propertyValue2', e.target.value)} /></span>
                  </label>
                </>
              ) : ukRuleId === 'poa_person' ? (
                <label className="stamp-duty-field-full">
                  Number of persons authorised (&gt; 10)
                  <input name="personsAuthorised" type="text" inputMode="numeric" placeholder="e.g. 12" value={ukInputs.personsAuthorised} onChange={(e) => updateUkField('personsAuthorised', e.target.value)} />
                </label>
              ) : ukRuleId === 'counterpart' ? (
                <>
                  <label className="stamp-duty-field-full">
                    Number of copies
                    <input name="copyCount" type="text" inputMode="numeric" placeholder="e.g. 1" value={ukInputs.copyCount} onChange={(e) => updateUkField('copyCount', e.target.value)} />
                  </label>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="counterpartFirstBranch" checked={ukInputs.counterpartFirstBranch} onChange={(e) => updateUkField('counterpartFirstBranch', e.target.checked)} />
                      Original instrument duty did not exceed ₹50 (requires first-branch check)
                    </label>
                  </div>
                </>
              ) : ukRuleId.startsWith('lease_') && ukRuleId !== 'lease_transfer' ? (
                <>
                  {['lease_5', 'lease_10', 'lease_20', 'lease_30', 'lease_both'].includes(ukRuleId) && (
                    <label>
                      Average annual rent (AAR, ₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="averageAnnualRent" type="text" inputMode="decimal" placeholder="e.g. 240000" value={ukInputs.averageAnnualRent} onChange={(e) => updateUkField('averageAnnualRent', e.target.value)} /></span>
                    </label>
                  )}
                  {['lease_short', 'lease_flat'].includes(ukRuleId) && (
                    <label>
                      Total rent (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="totalRent" type="text" inputMode="decimal" placeholder="e.g. 120000" value={ukInputs.totalRent} onChange={(e) => updateUkField('totalRent', e.target.value)} /></span>
                    </label>
                  )}
                  {['lease_premium', 'lease_both', 'lease_flat'].includes(ukRuleId) && (
                    <label>
                      Premium / fine / advance (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="premium" type="text" inputMode="decimal" placeholder="e.g. 500000" value={ukInputs.premium} onChange={(e) => updateUkField('premium', e.target.value)} /></span>
                    </label>
                  )}
                  {ukRuleId === 'lease_both' && (
                    <label>
                      Lease term (years)
                      <input name="leaseTermYears" type="text" inputMode="decimal" placeholder="e.g. 5" value={ukInputs.leaseTermYears} onChange={(e) => updateUkField('leaseTermYears', e.target.value)} />
                    </label>
                  )}
                  {['lease_long', 'lease_premium_long', 'lease_both_long', 'lease_prior'].includes(ukRuleId) && (
                    <label className="stamp-duty-field-full">
                      {ukRuleId === 'lease_prior' ? 'Otherwise payable stamp duty (₹)' : 'Property market value (₹)'}
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="chargeableValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={ukInputs.chargeableValue} onChange={(e) => updateUkField('chargeableValue', e.target.value)} /></span>
                    </label>
                  )}
                  {ukRuleId === 'lease_flat' && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input type="checkbox" name="flatScopeConfirmed" checked={ukInputs.flatScopeConfirmed} onChange={(e) => updateUkField('flatScopeConfirmed', e.target.checked)} />
                        Confirm building/flat proviso scope applies (omitted wording verified)
                      </label>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <label className="stamp-duty-field-full">
                    Assessed chargeable value / subject amount (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="chargeableValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={ukInputs.chargeableValue} onChange={(e) => updateUkField('chargeableValue', e.target.value)} /></span>
                  </label>
                </>
              )}
            </div>
          ) : selectedState === 'andhra_pradesh' ? (
            <div className="stamp-duty-fields" style={{ marginTop: '15px' }}>
              <div className="stamp-duty-field-full">
                <label className="stamp-duty-checkbox">
                  <input
                    type="checkbox"
                    name="propertyAvailable"
                    checked={apInputs.propertyAvailable}
                    onChange={(e) => updateApField('propertyAvailable', e.target.checked)}
                  />
                  Is Property Available? (check when entering property valuation)
                </label>
              </div>

              {['09/05', '30/01', '31/01'].includes(apDeedCode) ? (
                <>
                  <div className="stamp-duty-info-box">
                    Fixed stamp duty applies under the AP Stamp Schedule for deed code <strong>{apDeedCode}</strong>. Transfer duty, registration fee and user charges require official verification unless matched by an exact portal quote.
                  </div>
                  {!apInputs.propertyAvailable && (
                    <label className="stamp-duty-field-full">
                      Consideration / recorded value (₹, optional for exact portal quote)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="e.g. 100000" value={apInputs.consideration} onChange={(e) => updateApField('consideration', e.target.value)} /></span>
                    </label>
                  )}
                </>
              ) : ['02/01', '02/02', '02/08'].includes(apDeedCode) ? (
                <>
                  {apDeedCode === '02/02' && (
                    <div className="stamp-duty-field-full">
                      <label className="stamp-duty-checkbox">
                        <input
                          type="checkbox"
                          name="isGovtOrUdaCompliance"
                          checked={apInputs.isGovtOrUdaCompliance}
                          onChange={(e) => updateApField('isGovtOrUdaCompliance', e.target.checked)}
                        />
                        In favour of Govt / local body / UDA for building or layout compliance (Fixed ₹5,000)
                      </label>
                    </div>
                  )}
                  {(!apInputs.isGovtOrUdaCompliance || apDeedCode !== '02/02') && (
                    <label className="stamp-duty-field-full">
                      Amount secured (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="loanAmount" type="text" inputMode="decimal" placeholder="e.g. 1000000" value={apInputs.loanAmount} onChange={(e) => updateApField('loanAmount', e.target.value)} /></span>
                    </label>
                  )}
                </>
              ) : apDeedCode === '03/01' ? (
                <>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input
                        type="checkbox"
                        name="isQualifyingRelative"
                        checked={apInputs.isQualifyingRelative}
                        onChange={(e) => updateApField('isQualifyingRelative', e.target.checked)}
                      />
                      Gift to qualifying relative u/s 56(2), Govt, local body or UDA (2% instead of 5%)
                    </label>
                  </div>
                  <label className="stamp-duty-field-full">
                    Property market value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={apInputs.marketValue} onChange={(e) => updateApField('marketValue', e.target.value)} /></span>
                  </label>
                </>
              ) : ['03/02', '03/03'].includes(apDeedCode) ? (
                <>
                  {apDeedCode === '03/02' && (
                    <label>
                      Consideration / settlement amount (₹, optional)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="e.g. 2000000" value={apInputs.consideration} onChange={(e) => updateApField('consideration', e.target.value)} /></span>
                    </label>
                  )}
                  <label className={apDeedCode === '03/03' ? 'stamp-duty-field-full' : ''}>
                    Property market value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={apInputs.marketValue} onChange={(e) => updateApField('marketValue', e.target.value)} /></span>
                  </label>
                </>
              ) : apDeedCode === '06/01' ? (
                <>
                  <label>
                    Property 1 market value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 4000000" value={apInputs.marketValue} onChange={(e) => updateApField('marketValue', e.target.value)} /></span>
                  </label>
                  <label>
                    Property 2 market value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue2" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={apInputs.propertyValue2} onChange={(e) => updateApField('propertyValue2', e.target.value)} /></span>
                  </label>
                </>
              ) : apDeedCode === '07/01' ? (
                <>
                  <label>
                    Lease term (years)
                    <input name="leaseTermYears" type="text" inputMode="decimal" disabled={apInputs.isPerpetual} placeholder={apInputs.isPerpetual ? 'Perpetual' : 'e.g. 3'} value={apInputs.leaseTermYears} onChange={(e) => updateApField('leaseTermYears', e.target.value)} />
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '14px' }}>
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isPerpetual" checked={apInputs.isPerpetual} onChange={(e) => updateApField('isPerpetual', e.target.checked)} />
                      In perpetuity
                    </label>
                    {!apInputs.isPerpetual && Number(apInputs.leaseTermYears) >= 1 && Number(apInputs.leaseTermYears) <= 10 && (
                      <label className="stamp-duty-checkbox">
                        <input type="checkbox" name="isResidentialLease" checked={apInputs.isResidentialLease} onChange={(e) => updateApField('isResidentialLease', e.target.checked)} />
                        Residential lease (lower Art. 31(a) rate)
                      </label>
                    )}
                  </div>
                  {!apInputs.isPerpetual && apInputs.leaseTermYears !== '' && Number(apInputs.leaseTermYears) < 1 && (
                    <label className="stamp-duty-field-full">
                      Total rent (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="totalRent" type="text" inputMode="decimal" placeholder="e.g. 200000" value={apInputs.totalRent} onChange={(e) => updateApField('totalRent', e.target.value)} /></span>
                    </label>
                  )}
                  {!apInputs.isPerpetual && Number(apInputs.leaseTermYears) >= 1 && Number(apInputs.leaseTermYears) <= 30 && (
                    <label className="stamp-duty-field-full">
                      Average annual rent (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="averageAnnualRent" type="text" inputMode="decimal" placeholder="e.g. 300000" value={apInputs.averageAnnualRent} onChange={(e) => updateApField('averageAnnualRent', e.target.value)} /></span>
                    </label>
                  )}
                  {(apInputs.isPerpetual || Number(apInputs.leaseTermYears) > 30 || apInputs.propertyAvailable) && (
                    <label className="stamp-duty-field-full">
                      Property market value (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={apInputs.marketValue} onChange={(e) => updateApField('marketValue', e.target.value)} /></span>
                    </label>
                  )}
                  <label>
                    Fine, premium or advance (₹, optional)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="premiumOrAdvance" type="text" inputMode="decimal" placeholder="Optional" value={apInputs.premiumOrAdvance} onChange={(e) => updateApField('premiumOrAdvance', e.target.value)} /></span>
                  </label>
                  <label>
                    Improvements lump sum (₹, optional)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="improvementsLumpSum" type="text" inputMode="decimal" placeholder="Optional" value={apInputs.improvementsLumpSum} onChange={(e) => updateApField('improvementsLumpSum', e.target.value)} /></span>
                  </label>
                  {!apInputs.propertyAvailable && (
                    <label className="stamp-duty-field-full">
                      Consideration (₹, only for no-property portal quote)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="Optional" value={apInputs.consideration} onChange={(e) => updateApField('consideration', e.target.value)} /></span>
                    </label>
                  )}
                </>
              ) : (
                <>
                  <label className={apInputs.propertyAvailable ? '' : 'stamp-duty-field-full'}>
                    Consideration / transaction value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={apInputs.consideration} onChange={(e) => updateApField('consideration', e.target.value)} /></span>
                  </label>
                  {apInputs.propertyAvailable && (
                    <label>
                      Property market value (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5500000" value={apInputs.marketValue} onChange={(e) => updateApField('marketValue', e.target.value)} /></span>
                    </label>
                  )}
                </>
              )}
            </div>
          ) : selectedState === 'uttar_pradesh' ? (
            <div className="stamp-duty-fields" style={{ marginTop: '15px' }}>
              {upPreviewRule?.valuation_basis === 'higher_of_transaction_or_market' && (
                <>
                  <label>
                    Transaction / consideration value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="transactionValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.transactionValue} onChange={(e) => updateUpField('transactionValue', e.target.value)} /></span>
                  </label>
                  <label>
                    Market / circle-rate value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.marketValue} onChange={(e) => updateUpField('marketValue', e.target.value)} /></span>
                  </label>
                </>
              )}

              {upPreviewRule?.valuation_basis === 'higher_of_two_properties' && (
                <>
                  <label>
                    First property value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue1" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.propertyValue1} onChange={(e) => updateUpField('propertyValue1', e.target.value)} /></span>
                  </label>
                  <label>
                    Second property value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue2" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.propertyValue2} onChange={(e) => updateUpField('propertyValue2', e.target.value)} /></span>
                  </label>
                </>
              )}

              {upPreviewRule?.valuation_basis === 'market_value' && (
                <label className="stamp-duty-field-full">
                  Property market value (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.marketValue} onChange={(e) => updateUpField('marketValue', e.target.value)} /></span>
                </label>
              )}

              {upPreviewRule?.valuation_basis === 'consideration' && (
                <label className="stamp-duty-field-full">
                  Consideration amount (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.consideration} onChange={(e) => updateUpField('consideration', e.target.value)} /></span>
                </label>
              )}

              {upPreviewRule?.valuation_basis === 'loan_amount' && (
                <label className="stamp-duty-field-full">
                  Secured / loan amount (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="loanAmount" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.loanAmount} onChange={(e) => updateUpField('loanAmount', e.target.value)} /></span>
                </label>
              )}

              {upPreviewRule?.valuation_basis === 'separated_shares' && (
                <label className="stamp-duty-field-full">
                  Value of separated share(s) (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="separatedShares" type="text" inputMode="decimal" placeholder="e.g. 2000000" value={upInputs.separatedShares} onChange={(e) => updateUpField('separatedShares', e.target.value)} /></span>
                </label>
              )}

              {upPreviewRule?.valuation_basis === 'purchase_money' && (
                <label className="stamp-duty-field-full">
                  Auction purchase money (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="purchaseMoney" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.purchaseMoney} onChange={(e) => updateUpField('purchaseMoney', e.target.value)} /></span>
                </label>
              )}

              {upPreviewRule?.valuation_basis === 'settled_value' && (
                <label className="stamp-duty-field-full">
                  Value of settled property (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="settledValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={upInputs.settledValue} onChange={(e) => updateUpField('settledValue', e.target.value)} /></span>
                </label>
              )}

              {upPreviewRule?.valuation_basis === 'lease_rent_and_premium' && (
                <>
                  <label>
                    Lease duration (years, 1–30)
                    <input name="leaseYears" type="text" inputMode="decimal" placeholder="e.g. 5" value={upInputs.leaseYears} onChange={(e) => updateUpField('leaseYears', e.target.value)} />
                  </label>
                  <label>
                    Monthly rent (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="monthlyRent" type="text" inputMode="decimal" placeholder="e.g. 10000" value={upInputs.monthlyRent} onChange={(e) => updateUpField('monthlyRent', e.target.value)} /></span>
                  </label>
                  <label>
                    Premium / advance (₹, optional)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="premium" type="text" inputMode="decimal" placeholder="0" value={upInputs.premium} onChange={(e) => updateUpField('premium', e.target.value)} /></span>
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', paddingTop: '18px' }}>
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isBuildingOrFlat" checked={upInputs.isBuildingOrFlat} onChange={(e) => updateUpField('isBuildingOrFlat', e.target.checked)} />
                      Building / flat lease ≤ 5 years
                    </label>
                  </div>
                </>
              )}

              {upPreviewRule?.valuation_basis === 'none' && (
                <div className="stamp-duty-info-box">
                  Fixed stamp duty applies for <strong>{upPreviewRule.document_name}</strong> — no property value is required.
                </div>
              )}

              {upPreviewRule?.development_area_rate > 0 && (
                <div className="stamp-duty-field-full">
                  <label className="stamp-duty-checkbox">
                    <input type="checkbox" name="inDevelopmentArea" checked={upInputs.inDevelopmentArea} onChange={(e) => updateUpField('inDevelopmentArea', e.target.checked)} />
                    Notified urban / development area (+2% additional stamp duty)
                  </label>
                </div>
              )}

              {(upPreviewRule?.woman_exemption_eligible || upPreviewRule?.ex_serviceman_eligible || upPreviewRule?.disability_eligible) && (
                <label className="stamp-duty-field-full">
                  Buyer / recipient eligibility
                  <WrapSelect
                    name="upBuyerCategory"
                    value={upInputs.buyerCategory}
                    options={[
                      { value: 'standard', label: 'Standard (no concession)' },
                      ...(upPreviewRule.woman_exemption_eligible
                        ? [{ value: 'woman', label: 'Woman buyer (1% concession up to ₹1 crore — GO 29.07.2025)' }]
                        : []),
                      ...(upPreviewRule.ex_serviceman_eligible
                        ? [{ value: 'ex_serviceman', label: 'Ex-serviceman / martyr dependent (exempt up to ₹20 lakh)' }]
                        : []),
                      ...(upPreviewRule.disability_eligible
                        ? [
                            { value: 'disability_general', label: 'Person with disability (exempt up to ₹5 lakh)' },
                            { value: 'disability_severe', label: 'Severe disability >80% (exempt up to ₹20 lakh, 3% above)' },
                          ]
                        : []),
                    ]}
                    onChange={(val) => updateUpField('buyerCategory', val)}
                  />
                </label>
              )}
            </div>
          ) : selectedState === 'west_bengal' ? (
            <div className="stamp-duty-fields" style={{ marginTop: '15px' }}>
              {(transaction === 'Conveyance (Sale)' ||
                (transaction === 'Agreement' && wbSubtype === 'Sale or lease-cum-sale (Article 5(d))') ||
                (transaction === 'Gift' && !wbInputs.isFamilyMember) ||
                (transaction === 'Exchange' && !wbInputs.mixedAreas) ||
                (transaction === 'Mortgage' && wbSubtype === 'With possession (Article 40(a))') ||
                (transaction === 'Transfer of lease' && !(wbInputs.isFamilyMember && wbInputs.isResidential)) ||
                (transaction === 'Lease' && wbSubtype !== 'Fixed rent only, up to 1 year — Art. 35(a)(i)' && wbSubtype !== 'Lease following a stamped agreement — Art. 35 proviso') ||
                transaction === 'Corporate conveyance') && (
                  <label className="stamp-duty-field-full">
                    Article 23 area class
                    <WrapSelect
                      name="wbAreaClass"
                      value={wbInputs.areaClass}
                      options={[
                        { value: '', label: 'Select area class...' },
                        { value: 'rural', label: 'Panchayat area outside specified urban and notified areas (5% up to ₹1Cr, 6% above)' },
                        { value: 'urban', label: 'Kolkata / Howrah improvement area, municipality, corporation, notified area or specified New Town Kolkata mouza/block (6% up to ₹1Cr, 7% above)' },
                      ]}
                      onChange={(val) => updateWbField('areaClass', val)}
                    />
                  </label>
                )}

              {(transaction === 'Conveyance (Sale)' ||
                transaction === 'Agreement' ||
                transaction === 'Gift' ||
                transaction === 'Transfer of lease' ||
                (transaction === 'Power of attorney' && !wbInputs.priorDutyPaid)) && (
                  <label className="stamp-duty-field-full">
                    Property market value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={wbInputs.marketValue} onChange={(e) => updateWbField('marketValue', e.target.value)} /></span>
                  </label>
                )}

              {transaction === 'Agreement' && wbSubtype === 'Under-construction flat / apartment (Article 5(d) proviso)' && (
                <div className="stamp-duty-field-full">
                  <label className="stamp-duty-checkbox">
                    <input type="checkbox" name="conditionsConfirmed" checked={wbInputs.conditionsConfirmed} onChange={(e) => updateWbField('conditionsConfirmed', e.target.checked)} />
                    Confirm plan sanction, statutory eligibility, applicable dates &amp; Article 23 conditions (2% rate)
                  </label>
                </div>
              )}

              {transaction === 'Gift' && (
                <div className="stamp-duty-field-full">
                  <label className="stamp-duty-checkbox">
                    <input type="checkbox" name="isFamilyMember" checked={wbInputs.isFamilyMember} onChange={(e) => updateWbField('isFamilyMember', e.target.checked)} />
                    Qualifying family member under Article 33 (parent, spouse, son, daughter, son&apos;s wife, grandson, granddaughter, brother or sister)
                  </label>
                </div>
              )}

              {transaction === 'Transfer of lease' && (
                <>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isFamilyMember" checked={wbInputs.isFamilyMember} onChange={(e) => updateWbField('isFamilyMember', e.target.checked)} />
                      Qualifying family member under Article 33
                    </label>
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="isResidential" checked={wbInputs.isResidential} onChange={(e) => updateWbField('isResidential', e.target.checked)} />
                      Residential immovable property (required with family relationship for ₹1,000 cap)
                    </label>
                  </div>
                </>
              )}

              {transaction === 'Exchange' && (
                <>
                  <label>
                    First property market value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue1" type="text" inputMode="decimal" placeholder="e.g. 4000000" value={wbInputs.propertyValue1} onChange={(e) => updateWbField('propertyValue1', e.target.value)} /></span>
                  </label>
                  <label>
                    Second property market value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue2" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={wbInputs.propertyValue2} onChange={(e) => updateWbField('propertyValue2', e.target.value)} /></span>
                  </label>
                  <div className="stamp-duty-field-full">
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="mixedAreas" checked={wbInputs.mixedAreas} onChange={(e) => updateWbField('mixedAreas', e.target.checked)} />
                      Properties fall in different area classes (mixed-area jurisdiction)
                    </label>
                  </div>
                </>
              )}

              {(transaction === 'Mortgage' || transaction === 'Further charge' || transaction === 'Bond') && (
                <label className="stamp-duty-field-full">
                  Secured / loan amount (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="securedAmount" type="text" inputMode="decimal" placeholder="e.g. 501" value={wbInputs.securedAmount} onChange={(e) => updateWbField('securedAmount', e.target.value)} /></span>
                </label>
              )}

              {transaction === 'Partition' && (
                <label className="stamp-duty-field-full">
                  Market value of separated share(s) (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="separatedShares" type="text" inputMode="decimal" placeholder="e.g. 800000" value={wbInputs.separatedShares} onChange={(e) => updateWbField('separatedShares', e.target.value)} /></span>
                </label>
              )}

              {transaction === 'Partnership' && (
                <label className="stamp-duty-field-full">
                  Capital invested (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="capitalInvested" type="text" inputMode="decimal" placeholder="e.g. 501" value={wbInputs.capitalInvested} onChange={(e) => updateWbField('capitalInvested', e.target.value)} /></span>
                </label>
              )}

              {transaction === 'Power of attorney' && (
                <div className="stamp-duty-field-full">
                  <label className="stamp-duty-checkbox">
                    <input type="checkbox" name="priorDutyPaid" checked={wbInputs.priorDutyPaid} onChange={(e) => updateWbField('priorDutyPaid', e.target.checked)} />
                    Proper Article 5(f) duty already paid on agreement for the same parties &amp; property (₹50 override)
                  </label>
                </div>
              )}

              {transaction === 'Surrender of lease' && (
                <div className="stamp-duty-field-full">
                  <label className="stamp-duty-checkbox">
                    <input type="checkbox" name="originalLeaseExempt" checked={wbInputs.originalLeaseExempt} onChange={(e) => updateWbField('originalLeaseExempt', e.target.checked)} />
                    Original lease was exempt from stamp duty (₹0 surrender duty)
                  </label>
                </div>
              )}

              {transaction === 'Affidavit' && (
                <div className="stamp-duty-info-box">
                  Fixed charges apply for ordinary chargeable affidavit (₹10 stamp duty + ₹7 registration fee).
                </div>
              )}

              {transaction === 'Lease' && (
                <>
                  {wbSubtype === 'Fixed rent only, up to 1 year — Art. 35(a)(i)' && (
                    <label className="stamp-duty-field-full">
                      Total rent payable (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="totalRentPayable" type="text" inputMode="decimal" placeholder="e.g. 120000" value={wbInputs.totalRentPayable} onChange={(e) => updateWbField('totalRentPayable', e.target.value)} /></span>
                    </label>
                  )}
                  {(wbSubtype.includes('over 1 through 10') || wbSubtype.includes('over 10 through 30') || wbSubtype.includes('plus rent')) && (
                    <label>
                      Average annual rent (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="avgAnnualRent" type="text" inputMode="decimal" placeholder="e.g. 120000" value={wbInputs.avgAnnualRent} onChange={(e) => updateWbField('avgAnnualRent', e.target.value)} /></span>
                    </label>
                  )}
                  {wbSubtype.includes('plus rent, up to 30') && (
                    <label>
                      Lease term (years, 1–30)
                      <input name="leaseYears" type="text" inputMode="decimal" placeholder="e.g. 5" value={wbInputs.leaseYears} onChange={(e) => updateWbField('leaseYears', e.target.value)} />
                    </label>
                  )}
                  {(wbSubtype.includes('Fine, premium or advance, no rent, up to 30') || wbSubtype.includes('plus rent')) && (
                    <label>
                      Fine / premium / advance / non-refundable security (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="premium" type="text" inputMode="decimal" placeholder="e.g. 500000" value={wbInputs.premium} onChange={(e) => updateWbField('premium', e.target.value)} /></span>
                    </label>
                  )}
                  {(wbSubtype.includes('over 30 years') || wbSubtype.includes('perpetual')) && (
                    <label className="stamp-duty-field-full">
                      Leased property market value (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={wbInputs.marketValue} onChange={(e) => updateWbField('marketValue', e.target.value)} /></span>
                    </label>
                  )}
                  {wbSubtype === 'Lease following a stamped agreement — Art. 35 proviso' && (
                    <label className="stamp-duty-field-full">
                      Otherwise payable lease stamp duty (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="otherwisePayableDuty" type="text" inputMode="decimal" placeholder="e.g. 5000" value={wbInputs.otherwisePayableDuty} onChange={(e) => updateWbField('otherwisePayableDuty', e.target.value)} /></span>
                      <small>Capped at ₹10 for a qualifying lease following a stamped agreement.</small>
                    </label>
                  )}
                </>
              )}

              {transaction === 'Corporate conveyance' && (
                <>
                  <label>
                    Aggregate share market value + consideration (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="sharesPlusConsideration" type="text" inputMode="decimal" placeholder="e.g. 10000000" value={wbInputs.sharesPlusConsideration} onChange={(e) => updateWbField('sharesPlusConsideration', e.target.value)} /></span>
                  </label>
                  <label>
                    Transferor WB immovable property value (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="wbImmovableValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={wbInputs.wbImmovableValue} onChange={(e) => updateWbField('wbImmovableValue', e.target.value)} /></span>
                  </label>
                </>
              )}

              <div className="stamp-duty-field-full" style={{ borderTop: '1px solid #f0eadf', paddingTop: '10px' }}>
                <label className="stamp-duty-checkbox">
                  <input type="checkbox" name="includeUserCharge" checked={wbInputs.includeUserCharge} onChange={(e) => updateWbField('includeUserCharge', e.target.checked)} />
                  Include standard user charge (₹300 up to 17 pages + ₹9 per extra page)
                </label>
                {wbInputs.includeUserCharge && (
                  <label style={{ marginTop: '8px', display: 'block' }}>
                    Document page count (positive whole number)
                    <input name="pageCount" type="text" inputMode="numeric" placeholder="e.g. 17" value={wbInputs.pageCount} onChange={(e) => updateWbField('pageCount', e.target.value)} />
                  </label>
                )}
              </div>
            </div>
          ) : selectedState !== 'tamil_nadu' ? (
            <>
              <fieldset className="stamp-duty-buyer">
                <legend>Buyer category</legend>
                <div>
                  {[
                    ['woman', 'Woman'],
                    ['man', 'Man'],
                    ['joint', 'Joint / entity'],
                  ].map(([value, label]) => (
                    <label className={buyer === value ? 'selected' : ''} key={value}>
                      <input type="radio" name="buyer" value={value} checked={buyer === value} onChange={() => setBuyer(value)} />
                      {label}
                    </label>
                  ))}
                </div>
                {selectedState === 'delhi' && (
                  <small>Joint ownership uses the standard 6% preview rate until party-share rules are connected.</small>
                )}
                {selectedState === 'telangana' && (
                  <small>Buyer category does not generally affect stamp duty rates in Telangana.</small>
                )}
                {selectedState === 'kerala' && (
                  <small>Buyer category does not affect stamp duty rates in Kerala.</small>
                )}
                {selectedState === 'mp' && (
                  <small>Buyer category does not generally affect stamp duty rates in Madhya Pradesh.</small>
                )}
              </fieldset>

              <div className="stamp-duty-fields">
                <label>
                  Sale / consideration amount
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="number" inputMode="numeric" min="1" placeholder="e.g. 7500000" required /></span>
                </label>
                <label>
                  Government circle-rate value
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="circleValue" type="number" inputMode="numeric" min="0" placeholder="Optional if unknown" /></span>
                  <small>Duty applies to whichever property value is higher.</small>
                </label>
                <label>
                  Property / land area
                  <span className="stamp-duty-input-icon"><Building2 size={15} /><input name="area" type="number" min="1" step="any" placeholder="e.g. 1250" required /></span>
                </label>
                <label>
                  Area unit
                  <WrapSelect
                    name="areaUnit"
                    defaultValue="sqft"
                    options={[
                      { value: 'sqft', label: 'Square feet' },
                      { value: 'sqm', label: 'Square metres' },
                      { value: 'sqyd', label: 'Square yards' },
                      { value: 'acre', label: 'Acres' },
                      { value: 'hectare', label: 'Hectares' },
                    ]}
                  />
                </label>
              </div>
            </>
          ) : (
            <div className="stamp-duty-fields" style={{ marginTop: '15px' }}>
              {transaction === 'Agreement to sale' && (
                <>
                  <fieldset className="stamp-duty-buyer stamp-duty-field-full" style={{ margin: 0 }}>
                    <legend>Is possession given?</legend>
                    <div style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                      {[
                        ['no', 'No (Without possession)'],
                        ['yes', 'Yes (With possession)'],
                      ].map(([val, lbl]) => (
                        <label key={val} className={tnInputs.possessionGiven === val ? 'selected' : ''}>
                          <input
                            type="radio"
                            name="possessionGiven"
                            value={val}
                            checked={tnInputs.possessionGiven === val}
                            onChange={() => updateTnField('possessionGiven', val)}
                          />
                          {lbl}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {tnInputs.possessionGiven === 'no' ? (
                    <label className="stamp-duty-field-full">
                      Advance amount (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="advance" type="text" inputMode="decimal" placeholder="e.g. 100000" value={tnInputs.advance} onChange={(e) => updateTnField('advance', e.target.value)} /></span>
                      <small>Registration fee is 1% of the advance amount; stamp duty is ₹200.</small>
                    </label>
                  ) : (
                    <label className="stamp-duty-field-full">
                      Total consideration (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="consideration" type="text" inputMode="decimal" placeholder="e.g. 3000000" value={tnInputs.consideration} onChange={(e) => updateTnField('consideration', e.target.value)} /></span>
                      <small>Registration fee is 1% of total consideration; stamp duty is ₹200.</small>
                    </label>
                  )}
                </>
              )}

              {transaction === 'Partnership deed' && (
                <label className="stamp-duty-field-full">
                  Capital invested (₹)
                  <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="capitalInvested" type="text" inputMode="decimal" placeholder="e.g. 500 or 500000" value={tnInputs.capitalInvested} onChange={(e) => updateTnField('capitalInvested', e.target.value)} /></span>
                  <small>₹500 or below: ₹50 fixed duty. Above ₹500: ₹1,000 fixed duty. Registration fee: 1% of capital invested.</small>
                </label>
              )}

              {transaction === 'Lease' && (
                <>
                  <label className="stamp-duty-field-full">
                    Total rent, premium, fine &amp; advance payable over full term (₹)
                    <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="leaseTotal" type="text" inputMode="decimal" placeholder="e.g. 1200000" value={tnInputs.leaseTotal} onChange={(e) => updateTnField('leaseTotal', e.target.value)} /></span>
                  </label>
                  <label>
                    Lease duration (years)
                    <input name="leaseYears" type="text" inputMode="decimal" disabled={tnInputs.perpetual} placeholder={tnInputs.perpetual ? 'Perpetual lease' : 'e.g. 15, 30, 99'} value={tnInputs.leaseYears} onChange={(e) => updateTnField('leaseYears', e.target.value)} />
                    <small>Below 30 yrs: 1% duty; 30–99 yrs: 4% duty; above 99 yrs / perpetual: 7% duty.</small>
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', paddingTop: '18px' }}>
                    <label className="stamp-duty-checkbox">
                      <input type="checkbox" name="perpetual" checked={tnInputs.perpetual} onChange={(e) => updateTnField('perpetual', e.target.checked)} />
                      Perpetual lease
                    </label>
                  </div>
                </>
              )}

              {transaction === 'Declaration of Trust' && (
                <>
                  <fieldset className="stamp-duty-buyer stamp-duty-field-full" style={{ margin: 0 }}>
                    <legend>Is property involved?</legend>
                    <div style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                      {[
                        ['no', 'No (Corpus only)'],
                        ['yes', 'Yes (Property involved — Sale rule)'],
                      ].map(([val, lbl]) => (
                        <label key={val} className={tnInputs.propertyInvolved === val ? 'selected' : ''}>
                          <input
                            type="radio"
                            name="propertyInvolved"
                            value={val}
                            checked={tnInputs.propertyInvolved === val}
                            onChange={() => updateTnField('propertyInvolved', val)}
                          />
                          {lbl}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {tnInputs.propertyInvolved === 'yes' ? (
                    <label className="stamp-duty-field-full">
                      Property market value (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={tnInputs.marketValue} onChange={(e) => updateTnField('marketValue', e.target.value)} /></span>
                      <small>Uses the Tamil Nadu Conveyance (Sale) rule: 7% stamp duty + 2% registration fee.</small>
                    </label>
                  ) : (
                    <label className="stamp-duty-field-full">
                      Corpus fund (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="corpus" type="text" inputMode="decimal" placeholder="e.g. 500000" value={tnInputs.corpus} onChange={(e) => updateTnField('corpus', e.target.value)} /></span>
                      <small>Fixed ₹1,000 stamp duty + 1% of the corpus fund as registration fee.</small>
                    </label>
                  )}
                </>
              )}

              {!isTamilNaduConditionBranched(transaction) && tnResolvedPreview && (
                <>
                  {tnResolvedPreview.duty_base === 'market_value' && (
                    <label className="stamp-duty-field-full">
                      Property market value (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="marketValue" type="text" inputMode="decimal" placeholder="e.g. 5000000" value={tnInputs.marketValue} onChange={(e) => updateTnField('marketValue', e.target.value)} /></span>
                    </label>
                  )}

                  {tnResolvedPreview.duty_base === 'higher_property' && (
                    <>
                      <label>
                        First property market value (₹)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue1" type="text" inputMode="decimal" placeholder="e.g. 4000000" value={tnInputs.propertyValue1} onChange={(e) => updateTnField('propertyValue1', e.target.value)} /></span>
                      </label>
                      <label>
                        Second property market value (₹)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="propertyValue2" type="text" inputMode="decimal" placeholder="e.g. 5500000" value={tnInputs.propertyValue2} onChange={(e) => updateTnField('propertyValue2', e.target.value)} /></span>
                      </label>
                    </>
                  )}

                  {tnResolvedPreview.duty_base === 'loan_amount' && (
                    <label className="stamp-duty-field-full">
                      Loan amount (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="loanAmount" type="text" inputMode="decimal" placeholder="e.g. 10000000" value={tnInputs.loanAmount} onChange={(e) => updateTnField('loanAmount', e.target.value)} /></span>
                    </label>
                  )}

                  {tnResolvedPreview.duty_base === 'construction_max' && (
                    <>
                      <label>
                        Proposed construction cost (₹)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="proposedCost" type="text" inputMode="decimal" placeholder="e.g. 2500000" value={tnInputs.proposedCost} onChange={(e) => updateTnField('proposedCost', e.target.value)} /></span>
                      </label>
                      <label>
                        Construction value (₹)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="constructionValue" type="text" inputMode="decimal" placeholder="e.g. 2800000" value={tnInputs.constructionValue} onChange={(e) => updateTnField('constructionValue', e.target.value)} /></span>
                      </label>
                      <label className="stamp-duty-field-full">
                        Agreement consideration (₹)
                        <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="agreementConsideration" type="text" inputMode="decimal" placeholder="e.g. 3000000" value={tnInputs.agreementConsideration} onChange={(e) => updateTnField('agreementConsideration', e.target.value)} /></span>
                        <small>Duty and registration fee apply to the highest of these three amounts.</small>
                      </label>
                    </>
                  )}

                  {tnResolvedPreview.duty_base === 'each_share' && (
                    <div className="stamp-duty-share-list">
                      {tnInputs.shares.map((shareVal, idx) => (
                        <div className="stamp-duty-share-row" key={idx}>
                          <label>
                            Family share {idx + 1} market value (₹)
                            <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name={`share_${idx}`} type="text" inputMode="decimal" placeholder={idx === 0 ? 'e.g. 6000000' : 'e.g. 500000'} value={shareVal} onChange={(e) => updateTnShare(idx, e.target.value)} /></span>
                          </label>
                          {tnInputs.shares.length > 1 && (
                            <button type="button" className="stamp-duty-share-btn" onClick={() => removeTnShare(idx)}>Remove</button>
                          )}
                        </div>
                      ))}
                      <button type="button" className="stamp-duty-share-add" onClick={addTnShare}>+ Add share</button>
                      <small style={{ color: '#8b99a8', fontSize: '8.5px' }}>Each share is capped separately (₹40,000 stamp duty, ₹10,000 registration fee) and summed.</small>
                    </div>
                  )}

                  {tnResolvedPreview.duty_base === 'separated_shares' && (
                    <label className="stamp-duty-field-full">
                      Combined value of separated shares (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="separatedShares" type="text" inputMode="decimal" placeholder="e.g. 4000000" value={tnInputs.separatedShares} onChange={(e) => updateTnField('separatedShares', e.target.value)} /></span>
                    </label>
                  )}

                  {(tnResolvedPreview.duty_base === 'auction_price' || tnResolvedPreview.fee_base === 'auction_price') && (
                    <label className="stamp-duty-field-full">
                      Auction price (₹)
                      <span className="stamp-duty-input-icon"><BadgeIndianRupee size={15} /><input name="auctionPrice" type="text" inputMode="decimal" placeholder="e.g. 1000000" value={tnInputs.auctionPrice} onChange={(e) => updateTnField('auctionPrice', e.target.value)} /></span>
                    </label>
                  )}

                  {tnResolvedPreview.duty_type === 'fixed' && tnResolvedPreview.fee_type === 'fixed' && (
                    <div className="stamp-duty-info-box">
                      Fixed charges apply for <strong>{tnResolvedPreview.subtype}</strong> — no property value is required.
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tnError && selectedState === 'tamil_nadu' && (
            <div className="stamp-duty-error" role="alert">{tnError}</div>
          )}
          {upError && selectedState === 'uttar_pradesh' && (
            <div className="stamp-duty-error" role="alert">{upError}</div>
          )}
          {wbError && selectedState === 'west_bengal' && (
            <div className="stamp-duty-error" role="alert">{wbError}</div>
          )}
          {apError && selectedState === 'andhra_pradesh' && (
            <div className="stamp-duty-error" role="alert">{apError}</div>
          )}
          {ukError && selectedState === 'uttarakhand' && (
            <div className="stamp-duty-error" role="alert">{ukError}</div>
          )}
          {rjError && selectedState === 'rajasthan' && (
            <div className="stamp-duty-error" role="alert">{rjError}</div>
          )}
          {pbError && selectedState === 'punjab' && (
            <div className="stamp-duty-error" role="alert">{pbError}</div>
          )}

          <div className="stamp-duty-actions">
            <button type="reset" className="stamp-duty-reset"><RotateCcw size={15} /> Reset</button>
            <button type="submit" className="stamp-duty-submit">Calculate stamp duty <ArrowRight size={16} /></button>
          </div>
        </form>

        <aside className="stamp-duty-result" aria-live="polite">
          {result ? (
            result.state === 'punjab' ? (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div>
                    <small>Estimated total (Item {result.sourceItem} • PDF p.{result.pdfPage})</small>
                    <strong>
                      {result.total !== null ? rupees.format(result.total) : 'Needs official verification'}
                    </strong>
                  </div>
                </div>
                <dl className="stamp-duty-breakdown">
                  <div>
                    <dt>Deed</dt>
                    <dd>{result.deed}</dd>
                  </div>
                  {result.sdBasis !== null && (
                    <div>
                      <dt>Assessed / duty basis</dt>
                      <dd>{rupees.format(result.sdBasis)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Stamp duty ({result.sdNote})</dt>
                    <dd>{result.stampDuty !== null ? rupees.format(result.stampDuty) : 'Needs official verification'}</dd>
                  </div>
                  {result.sic !== null && (
                    <div>
                      <dt>Social infrastructure cess (1%)</dt>
                      <dd>{rupees.format(result.sic)}</dd>
                    </div>
                  )}
                  {result.rfBasis !== null && result.rfBasis !== result.sdBasis && (
                    <div>
                      <dt>Registration fee basis</dt>
                      <dd>{rupees.format(result.rfBasis)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Registration fee ({result.rfNote})</dt>
                    <dd>{result.registrationFee !== null ? rupees.format(result.registrationFee) : 'Needs official verification'}</dd>
                  </div>
                  <div>
                    <dt>Facilitation charges</dt>
                    <dd>{rupees.format(result.facilitation)}</dd>
                  </div>
                  {result.pidb !== null && (
                    <div>
                      <dt>PIDB (1%)</dt>
                      <dd>{rupees.format(result.pidb)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Pasting fee</dt>
                    <dd>{rupees.format(result.pasting)}</dd>
                  </div>
                  <div>
                    <dt>Mutation fee</dt>
                    <dd>{rupees.format(result.mutation)}</dd>
                  </div>
                </dl>
                {result.overlappingLeaseBand && (
                  <p style={{ fontSize: '12px', color: '#9c4221', marginTop: '8px' }}>
                    <strong>Boundary overlap:</strong> Exact 5, 10, 20 or 30-year lease terms overlap printed bands; confirm the applicable band.
                  </p>
                )}
                <div className="stamp-duty-ready"><Check size={15} /> {result.total !== null ? 'Calculated from Punjab Revenue Dept PDF (Page 1).' : 'Verify overlapping lease band before summing total.'}</div>
              </>
            ) : result.state === 'rajasthan' ? (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div>
                    <small>Estimated total ({result.entry.id} • {result.applicableOn})</small>
                    <strong>
                      {result.total !== null ? rupees.format(result.total) : 'Needs official verification'}
                    </strong>
                  </div>
                </div>
                <dl className="stamp-duty-breakdown">
                  <div>
                    <dt>Schedule edition</dt>
                    <dd>Rates as published on {result.applicableOn}</dd>
                  </div>
                  <div>
                    <dt>Source item</dt>
                    <dd>{result.entry.id} (Serial {result.entry.serial}, PDF p.{result.entry.pdf_page}{result.entry.article ? `, Art. ${result.entry.article}` : ''})</dd>
                  </div>
                  {result.basisDisplay && (
                    <div>
                      <dt>{result.basisDisplay.label}</dt>
                      <dd>{rupees.format(result.basisDisplay.value)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Stamp duty ({result.sdNote})</dt>
                    <dd>{result.stampDuty !== null ? rupees.format(result.stampDuty) : 'Needs official verification'}</dd>
                  </div>
                  <div>
                    <dt>Surcharge ({result.surchargeNote})</dt>
                    <dd>{result.surcharge !== null ? rupees.format(result.surcharge) : 'Needs official verification'}</dd>
                  </div>
                  <div>
                    <dt>Registration fee ({result.rfNote})</dt>
                    <dd>{result.registrationFee !== null ? rupees.format(result.registrationFee) : 'Needs official verification'}</dd>
                  </div>
                  <div>
                    <dt>Copying, scanning &amp; indexing (CSI)</dt>
                    <dd>{result.csi !== null ? rupees.format(result.csi) : 'Needs official verification'}</dd>
                  </div>
                </dl>
                <div className="stamp-duty-info-box" style={{ marginTop: '10px' }}>
                  <strong>Site inspection (informational):</strong> {result.inspectionStatus}
                </div>
                {result.verificationReasons?.length > 0 && (
                  <p style={{ fontSize: '12px', color: '#9c4221', marginTop: '8px' }}>
                    <strong>Verification required:</strong> {result.verificationReasons.join(' ')}
                  </p>
                )}
                <div className="stamp-duty-ready"><Check size={15} /> {result.total !== null ? 'All components calculated from RajNivesh 1 May 2024 schedule.' : 'Partial estimate — verify pending component officially.'}</div>
              </>
            ) : result.state === 'uttarakhand' ? (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div>
                    <small>Estimated total ([Item {result.item} • {result.ruleId}])</small>
                    <strong>
                      {result.total !== null ? rupees.format(result.total) : 'Needs official verification'}
                    </strong>
                  </div>
                </div>
                <dl className="stamp-duty-breakdown">
                  <div>
                    <dt>Source item</dt>
                    <dd>Item {result.item}: {result.documentName}{result.pdfPage ? ` (PDF p.${result.pdfPage})` : ''}</dd>
                  </div>
                  {result.dutyBasis !== null && (
                    <div>
                      <dt>Duty basis</dt>
                      <dd>{typeof result.dutyBasis === 'number' ? rupees.format(result.dutyBasis) : result.dutyBasis}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Stamp duty ({result.dutyCalculation})</dt>
                    <dd>{result.stampDuty !== null ? rupees.format(result.stampDuty) : 'Needs official verification'}</dd>
                  </div>
                  {result.feeBasis !== null && (
                    <div>
                      <dt>Fee basis</dt>
                      <dd>{typeof result.feeBasis === 'number' ? rupees.format(result.feeBasis) : result.feeBasis}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Registration fee ({result.feeCalculation})</dt>
                    <dd>{result.registrationFee !== null ? rupees.format(result.registrationFee) : 'Needs official verification'}</dd>
                  </div>
                </dl>
                {result.needsVerificationReason && (
                  <p style={{ fontSize: '12px', color: '#9c4221', marginTop: '10px' }}>
                    <strong>Verification required:</strong> {result.needsVerificationReason}
                  </p>
                )}
                {result.eligibilityNotes && (
                  <p style={{ fontSize: '12px', color: '#4a5568', marginTop: '6px' }}>
                    <strong>Notes:</strong> {result.eligibilityNotes}
                  </p>
                )}
                <div className="stamp-duty-ready"><Check size={15} /> {result.total !== null ? 'Both components computed from Uttarakhand schedule & Notice 1.' : 'Partial estimate — verify pending component officially.'}</div>
              </>
            ) : result.state === 'andhra_pradesh' ? (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div>
                    <small>Estimated total payable ({result.deedCode})</small>
                    <strong>
                      {result.total !== null ? rupees.format(result.total) : 'Needs official calculation'}
                    </strong>
                  </div>
                </div>
                {result.loanLimitExceeded && (
                  <div className="stamp-duty-error" role="alert" style={{ marginBottom: '12px' }}>
                    {result.loanLimitWarning}
                  </div>
                )}
                <dl className="stamp-duty-breakdown">
                  <div>
                    <dt>Document subtype</dt>
                    <dd>{result.doc.nature_en}</dd>
                  </div>
                  {result.basis !== null && (
                    <div>
                      <dt>{result.basisLabel}</dt>
                      <dd>{rupees.format(result.basis)}</dd>
                    </div>
                  )}
                  {result.article && (
                    <div>
                      <dt>Stamp schedule reference</dt>
                      <dd>Art. {result.article} (PDF p.{result.pdfPage})</dd>
                    </div>
                  )}
                  <div>
                    <dt>Stamp duty ({result.rateLabel})</dt>
                    <dd>{result.stampDuty !== null ? rupees.format(result.stampDuty) : 'Needs official calculation'}</dd>
                  </div>
                  <div>
                    <dt>Transfer duty</dt>
                    <dd>{result.transferDuty !== null ? rupees.format(result.transferDuty) : 'Needs official calculation'}</dd>
                  </div>
                  <div>
                    <dt>Registration fee</dt>
                    <dd>{result.registrationFee !== null ? rupees.format(result.registrationFee) : 'Needs official calculation'}</dd>
                  </div>
                  <div>
                    <dt>User charges</dt>
                    <dd>{result.userCharges !== null ? rupees.format(result.userCharges) : 'Needs official calculation'}</dd>
                  </div>
                </dl>
                {result.conditions && (
                  <p style={{ fontSize: '12px', color: '#4a5568', marginTop: '10px' }}>
                    <strong>Note:</strong> {result.conditions}
                  </p>
                )}
                <div className="stamp-duty-ready"><Check size={15} /> {result.mode === 'portal_quote' ? 'Exact AP IGRS portal observation.' : 'Check AP IGRS calculator for missing components.'}</div>
              </>
            ) : result.state === 'west_bengal' ? (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div>
                    <small>Estimated stamp duty</small>
                    <strong>
                      {result.stampDuty !== null ? rupees.format(result.stampDuty) : result.stampDutyDisplay}
                    </strong>
                  </div>
                </div>
                <span className="stamp-duty-badge">Item {result.item} · Article {result.article}</span>
                <div className="stamp-duty-total">
                  <span>Duty + registration fee</span>
                  <strong>{result.total !== null ? rupees.format(result.total) : 'Pending'}</strong>
                  <small>
                    {result.total !== null
                      ? `${result.instrument} (${result.eligibility})`
                      : 'Combined total pending until verification'}
                  </small>
                </div>
                <dl className="stamp-duty-breakdown">
                  {result.basisAmount !== null && (
                    <div><dt>Basis ({result.basisLabel})</dt><dd>{rupees.format(result.basisAmount)}</dd></div>
                  )}
                  <div>
                    <dt>Calculation</dt>
                    <dd style={{ textAlign: 'right', fontWeight: 500 }}>{result.calculationSummary}</dd>
                  </div>
                  <div>
                    <dt>Stamp duty</dt>
                    <dd>{result.stampDuty !== null ? rupees.format(result.stampDuty) : result.stampDutyDisplay}</dd>
                  </div>
                  <div>
                    <dt>Registration fee</dt>
                    <dd>{result.registrationFee !== null ? rupees.format(result.registrationFee) : result.registrationFeeDisplay}</dd>
                  </div>
                  {result.userCharge && (
                    <div>
                      <dt>Standard user charge ({result.userCharge.pages} pages)</dt>
                      <dd>{rupees.format(result.userCharge.amount)}</dd>
                    </div>
                  )}
                  {result.conditionsAndExceptions && (
                    <div><dt>Conditions</dt><dd style={{ textAlign: 'right', fontWeight: 500 }}>{result.conditionsAndExceptions}</dd></div>
                  )}
                  <div>
                    <dt>Official source</dt>
                    <dd><a href={result.sourceUrl} target="_blank" rel="noreferrer" style={{ color: '#b45309' }}>wbregistration.gov.in ↗</a></dd>
                  </div>
                </dl>
                <div className="stamp-duty-ready"><Check size={15} /> Your West Bengal estimate is ready.</div>
              </>
            ) : result.state === 'uttar_pradesh' ? (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div>
                    <small>Estimated stamp duty</small>
                    <strong>
                      {result.stampDuty !== null ? rupees.format(result.stampDuty) : result.stampDutyDisplay}
                    </strong>
                  </div>
                </div>
                <span className="stamp-duty-badge">{result.article} · Effective {result.effectiveDate}</span>
                <div className="stamp-duty-total">
                  <span>Total government charges</span>
                  <strong>{result.total !== null ? rupees.format(result.total) : 'Unavailable'}</strong>
                  <small>
                    {result.total !== null
                      ? `${result.documentName} · ${result.subtype}`
                      : 'Combined total unavailable because a component needs verification'}
                  </small>
                </div>
                <dl className="stamp-duty-breakdown">
                  {result.basisAmount !== null && (
                    <div><dt>Basis ({result.basisLabel})</dt><dd>{rupees.format(result.basisAmount)}</dd></div>
                  )}
                  <div>
                    <dt>Stamp duty</dt>
                    <dd>{result.stampDuty !== null ? rupees.format(result.stampDuty) : result.stampDutyDisplay}</dd>
                  </div>
                  <div>
                    <dt>Registration fee</dt>
                    <dd>{result.registrationFee !== null ? rupees.format(result.registrationFee) : result.registrationFeeDisplay}</dd>
                  </div>
                  {result.exemptionNote && (
                    <div><dt>Exemption / cap</dt><dd style={{ textAlign: 'right', fontWeight: 500 }}>{result.exemptionNote}</dd></div>
                  )}
                  <div>
                    <dt>Official source</dt>
                    <dd><a href={result.sourceUrl} target="_blank" rel="noreferrer" style={{ color: '#b45309' }}>igrsup.gov.in ↗</a></dd>
                  </div>
                </dl>
                <div className="stamp-duty-ready"><Check size={15} /> Your Uttar Pradesh estimate is ready.</div>
              </>
            ) : result.state === 'tamil_nadu' ? (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div>
                    <small>Estimated stamp duty</small>
                    <strong>
                      {result.stampDuty !== null ? rupees.format(result.stampDuty) : 'Stamp duty unspecified in source'}
                    </strong>
                  </div>
                </div>
                <span className="stamp-duty-badge">{tnMeta.label}</span>
                <div className="stamp-duty-total">
                  <span>Combined estimate</span>
                  <strong>{result.total !== null ? rupees.format(result.total) : 'Unavailable'}</strong>
                  <small>
                    {result.total !== null
                      ? `${result.transaction} · ${result.subtype}`
                      : 'Combined total unavailable because stamp duty is unspecified in source'}
                  </small>
                </div>
                <dl className="stamp-duty-breakdown">
                  {result.basisAmount !== null && (
                    <div><dt>Basis ({result.basisLabel})</dt><dd>{rupees.format(result.basisAmount)}</dd></div>
                  )}
                  <div>
                    <dt>Stamp duty ({formatTNComponentSummary(result.duty)})</dt>
                    <dd>{result.stampDuty !== null ? rupees.format(result.stampDuty) : 'Unspecified'}</dd>
                  </div>
                  <div>
                    <dt>Registration fee ({formatTNComponentSummary(result.fee)})</dt>
                    <dd>{rupees.format(result.registrationFee)}</dd>
                  </div>
                  {result.interpretation && (
                    <div><dt>Rule note</dt><dd style={{ textAlign: 'right', fontWeight: 500 }}>{result.interpretation}</dd></div>
                  )}
                </dl>
                <div className="stamp-duty-ready"><Check size={15} /> Your screenshot-based estimate is ready.</div>
              </>
            ) : (
              <>
                <div className="stamp-duty-result-heading">
                  <span><ReceiptIndianRupee size={20} /></span>
                  <div><small>Estimated stamp duty</small><strong>{rupees.format(result.stampDuty)}</strong></div>
                </div>
                <div className="stamp-duty-total">
                  <span>Total government charges</span>
                  <strong>{rupees.format(result.total)}</strong>
                  <small>{result.rate ? (result.rate * 100).toFixed(1) : ''}% of assessable value {result.state === 'delhi' && '+ ₹100'}</small>
                </div>
                <dl className="stamp-duty-breakdown">
                  <div><dt>Assessable value</dt><dd>{rupees.format(result.assessableValue)}</dd></div>
                  {result.state === 'delhi' ? (
                    <>
                      <div><dt>Stamp duty ({result.rate * 100}%)</dt><dd>{rupees.format(result.stampDuty)}</dd></div>
                      <div><dt>Registration fee (1% + ₹100)</dt><dd>{rupees.format(result.registrationFee)}</dd></div>
                    </>
                  ) : result.state === 'kerala' ? (
                    <>
                      <div><dt>Stamp duty ({result.stampDutyRaw})</dt><dd>{rupees.format(result.stampDuty)}</dd></div>
                      <div><dt>Registration fee ({result.registrationFeeRaw})</dt><dd>{rupees.format(result.registrationFee)}</dd></div>
                    </>
                  ) : result.state === 'mp' ? (
                    <>
                      <div><dt>Principal Stamp Duty ({result.principalRaw})</dt><dd>{rupees.format(result.principalSD)}</dd></div>
                      {result.localDuty > 0 && <div><dt>{result.hasLocalDuty ? (result.localDuty > 0 ? (mpAreaType === 'Urban' ? 'Municipal Duty (3%)' : 'Janpad Duty (1%)') : '') : ''}</dt><dd>{rupees.format(result.localDuty)}</dd></div>}
                      {result.upkar > 0 && <div><dt>Upkar Cess (10% of Principal SD)</dt><dd>{rupees.format(result.upkar)}</dd></div>}
                      <div><dt>Registration Fee ({result.regFeeRaw})</dt><dd>{rupees.format(result.registrationFee)}</dd></div>
                    </>
                  ) : (
                    <>
                      <div><dt>Stamp duty ({result.stampDutyRate * 100}%)</dt><dd>{rupees.format(result.stampDuty)}</dd></div>
                      {result.transferDuty > 0 && (
                        <div><dt>Transfer duty ({result.transferDutyRate * 100}%)</dt><dd>{rupees.format(result.transferDuty)}</dd></div>
                      )}
                      <div><dt>Registration fee ({result.registrationFeeRate * 100}%)</dt><dd>{rupees.format(result.registrationFee)}</dd></div>
                    </>
                  )}
                </dl>
                <div className="stamp-duty-ready"><Check size={15} /> Your estimate is ready.</div>
              </>
            )
          ) : (
            <div className="stamp-duty-empty">
              <span><BadgeIndianRupee size={25} /></span>
              <h3>Your estimate will appear here</h3>
              <p>Complete the property details to see stamp duty and registration charges.</p>
            </div>
          )}

          <div className="stamp-duty-note">
            <Info size={15} />
            <p>
              {selectedState === 'tamil_nadu' ? (
                <><strong>Screenshot-based estimate, not an official quote.</strong> Uses supplied undated screenshot rates. Current TNREGINET rates differ on several items (e.g. 4% registration fee on sales, women buyer concessions up to ₹10L, nearest-rupee STAR rounding). Confirm with the sub-registrar.</>
              ) : selectedState === 'uttar_pradesh' ? (
                <><strong>Estimate, not a payment quote.</strong> Uses verified igrsup.gov.in Schedule I-B, 2020 registration fee notification, and 2025/2026 exemption orders. Charges marked &ldquo;Official rate needs verification&rdquo; require confirmation on igrsup.gov.in.</>
              ) : selectedState === 'west_bengal' ? (
                <><strong>Estimate from Directorate captures, not a payment quote.</strong> Uses supplied West Bengal Directorate captures (11 Dec 2026). Fees marked &ldquo;Needs official verification&rdquo; require Article A confirmation.</>
              ) : selectedState === 'andhra_pradesh' ? (
                <><strong>Informational estimate, not an official payment quote.</strong> Exact portal quotes apply only when Property details is unchecked and Market value is ₹0. Other amounts use {apMeta.stampSchedulePdf} ({apMeta.totalDutyRules} explicit rules); components marked &ldquo;Needs official calculation&rdquo; require the AP IGRS Duty &amp; Fee Calculator ({apMeta.registrationFeePdf} differs from live portal fees).</>
              ) : selectedState === 'uttarakhand' ? (
                <><strong>Schedule-based estimate, not a live calculator quote.</strong> Uses Uttarakhand Registration Dept schedule ({ukMeta.instrumentCount} instruments, {ukMeta.serviceCount} services; checked {ukMeta.sourceChecked}) and {ukMeta.feeCapNotice} District circle-rate valuations must be confirmed separately.</>
              ) : selectedState === 'rajasthan' ? (
                <><strong>Rates as published on {rjMeta.applicableOn}.</strong> Uses the supplied RajNivesh PDF ({rjMeta.totalDocuments} document rows, {rjMeta.totalMisc} misc service rows). Later fee changes have not been checked.</>
              ) : selectedState === 'punjab' ? (
                <><strong>Undated departmental PDF estimate (Page 1).</strong> Uses Punjab Revenue Department&rsquo;s &ldquo;Document wise Detail of Stamp Duty&rdquo; ({pbMeta.totalDeeds} deed rules). Blank levy cells are omitted; explicit Nil is shown as ₹0.</>
              ) : (
                <><strong>Estimate, not a payment quote.</strong> This preview uses published rates for {selectedState === 'telangana' ? 'Telangana' : selectedState === 'kerala' ? 'Kerala' : selectedState === 'mp' ? 'Madhya Pradesh' : 'Delhi'}. Confirm the final amount with the sub-registrar.</>
              )}
            </p>
          </div>
          {selectedState === 'delhi' ? (
            <a href="https://revenue.delhi.gov.in/revenue/important-information-regarding-registration-property" target="_blank" rel="noreferrer">View official Delhi guidance ↗</a>
          ) : selectedState === 'telangana' ? (
            <a href="https://registration.telangana.gov.in/readyReckoner.htm" target="_blank" rel="noreferrer">View official Telangana guidance ↗</a>
          ) : selectedState === 'kerala' ? (
            <a href="https://keralaregistration.gov.in/" target="_blank" rel="noreferrer">View official Kerala guidance ↗</a>
          ) : selectedState === 'tamil_nadu' ? (
            <a href="https://tnreginet.gov.in/portal/" target="_blank" rel="noreferrer">View official Tamil Nadu (TNREGINET) guidance ↗</a>
          ) : selectedState === 'uttar_pradesh' ? (
            <a href="https://igrsup.gov.in/igrsup/stampFeesCalculator" target="_blank" rel="noreferrer">View official Uttar Pradesh (IGRSUP) guidance ↗</a>
          ) : selectedState === 'west_bengal' ? (
            <a href="https://wbregistration.gov.in/Stamp_duty.aspx" target="_blank" rel="noreferrer">View official West Bengal Directorate guidance ↗</a>
          ) : selectedState === 'andhra_pradesh' ? (
            <a href="https://registration.ap.gov.in/igrs/DutyFeeCalculator/Property" target="_blank" rel="noreferrer">Open official AP IGRS Duty &amp; Fee Calculator ↗</a>
          ) : selectedState === 'uttarakhand' ? (
            <a href="https://registration.uk.gov.in/document/schedule-of-stamp-duty-and-registration-fee/" target="_blank" rel="noreferrer">View official Uttarakhand Schedule &amp; Notices ↗</a>
          ) : selectedState === 'rajasthan' ? (
            <a href={result?.state === 'rajasthan' ? result.sourcePageUrl : rjMeta.sourcePdf} target="_blank" rel="noreferrer">
              View official RajNivesh PDF{result?.state === 'rajasthan' ? ` (Page ${result.entry.pdf_page})` : ''} ↗
            </a>
          ) : selectedState === 'punjab' ? (
            <a href={pbMeta.departmentPage} target="_blank" rel="noreferrer">
              View official Punjab Revenue Dept schedule ↗
            </a>
          ) : (
            <a href="https://www.mpigr.gov.in/" target="_blank" rel="noreferrer">View official MP IGRS guidance ↗</a>
          )}
        </aside>
      </div>
    </div>
  );
}
