import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  BadgeIndianRupee,
  Building2,
  Check,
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
} from '../../utils/stampDuty';
import './StampDutyCalculator.css';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export default function StampDutyCalculator() {
  const [buyer, setBuyer] = useState('woman');
  const [selectedState, setSelectedState] = useState('delhi');
  const [transaction, setTransaction] = useState('sale');
  const [locationType, setLocationType] = useState('Gram Panchayath');
  const [telanganaDocument, setTelanganaDocument] = useState('');
  const [keralaDocument, setKeralaDocument] = useState('');
  const [mpDocument, setMpDocument] = useState('');
  const [mpAreaType, setMpAreaType] = useState('Urban');
  const [result, setResult] = useState(null);

  const telanganaDeeds = useMemo(() => getTelanganaDeeds(), []);
  const telanganaDocs = useMemo(() => getTelanganaDocuments(transaction), [transaction]);

  const keralaDeeds = useMemo(() => getKeralaDeeds(), []);
  const keralaDocs = useMemo(() => getKeralaDocuments(transaction), [transaction]);

  const mpDeeds = useMemo(() => getMPDeeds(), []);
  const mpDocs = useMemo(() => getMPDocuments(transaction), [transaction]);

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
    if (selectedState === 'delhi') {
      setTransaction('sale');
    } else if (selectedState === 'telangana') {
      setTransaction('Sale');
    } else if (selectedState === 'kerala') {
      setTransaction('Conveyance');
    } else if (selectedState === 'mp') {
      setTransaction('Conveyance');
    }
    setResult(null);
  }, [selectedState]);

  const calculate = (event) => {
    event.preventDefault();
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
        <form className="stamp-duty-form" onSubmit={calculate} onReset={() => { setBuyer('woman'); setSelectedState('delhi'); setTransaction('sale'); setResult(null); }}>
          <div className="stamp-duty-card-title">
            <span>01</span>
            <div><h3>Transaction details</h3><p>Fields used for duty or property valuation.</p></div>
          </div>

          <div className="stamp-duty-fields">
            <label>
              State / Union Territory
              <select name="state" value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
                <option value="delhi">Delhi</option>
                <option value="telangana">Telangana</option>
                <option value="kerala">Kerala</option>
                <option value="mp">Madhya Pradesh</option>
              </select>
            </label>
            <label>
              Transaction type
              <select name="transaction" value={transaction} onChange={(e) => setTransaction(e.target.value)}>
                {selectedState === 'delhi' ? (
                  <>
                    <option value="sale">Sale deed</option>
                    <option value="gift">Gift deed</option>
                    <option value="conveyance">Conveyance deed</option>
                  </>
                ) : selectedState === 'telangana' ? (
                  telanganaDeeds.map(deed => (
                    <option key={deed} value={deed}>{deed}</option>
                  ))
                ) : selectedState === 'kerala' ? (
                  keralaDeeds.map(deed => (
                    <option key={deed} value={deed}>{deed}</option>
                  ))
                ) : (
                  mpDeeds.map(deed => (
                    <option key={deed} value={deed}>{deed}</option>
                  ))
                )}
              </select>
            </label>
            
            {selectedState === 'telangana' && telanganaDocs.length > 1 && (
              <label className="stamp-duty-field-full" style={{ gridColumn: '1 / -1' }}>
                Specific document / Subtype
                <select name="telanganaDocument" value={telanganaDocument} onChange={(e) => setTelanganaDocument(e.target.value)}>
                  {telanganaDocs.map(doc => (
                    <option key={doc} value={doc}>{doc}</option>
                  ))}
                </select>
              </label>
            )}

            {selectedState === 'kerala' && keralaDocs.length > 1 && (
              <label className="stamp-duty-field-full" style={{ gridColumn: '1 / -1' }}>
                Specific document / Subtype
                <select name="keralaDocument" value={keralaDocument} onChange={(e) => setKeralaDocument(e.target.value)}>
                  {keralaDocs.map(doc => (
                    <option key={doc} value={doc}>{doc}</option>
                  ))}
                </select>
              </label>
            )}

            {selectedState === 'mp' && mpDocs.length > 0 && (
              <label className="stamp-duty-field-full" style={{ gridColumn: '1 / -1' }}>
                Instrument / Document Name
                <select name="mpDocument" value={mpDocument} onChange={(e) => setMpDocument(e.target.value)}>
                  {mpDocs.map(doc => (
                    <option key={doc} value={doc}>{doc}</option>
                  ))}
                </select>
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
                <select name="locationType" value={locationType} onChange={(e) => setLocationType(e.target.value)}>
                  <option value="Gram Panchayath">Gram Panchayath</option>
                  <option value="other areas">Other areas</option>
                </select>
              </label>
            )}

            <label>
              Property type
              <select name="propertyType" defaultValue="residential">
                <option value="residential">Residential flat / house</option>
                <option value="commercial">Commercial property</option>
                <option value="plot">Residential plot</option>
                <option value="agricultural">Agricultural land</option>
              </select>
            </label>
            <label>
              District / locality
              <span className="stamp-duty-input-icon"><MapPin size={15} /><input name="locality" placeholder="e.g. South Delhi" required /></span>
            </label>
          </div>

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
              <small>Buyer category does not affect stamp duty rates in Madhya Pradesh.</small>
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
              <select name="areaUnit" defaultValue="sqft">
                <option value="sqft">Square feet</option>
                <option value="sqm">Square metres</option>
                <option value="sqyd">Square yards</option>
                <option value="acre">Acres</option>
                <option value="hectare">Hectares</option>
              </select>
            </label>
          </div>

          <div className="stamp-duty-actions">
            <button type="reset" className="stamp-duty-reset"><RotateCcw size={15} /> Reset</button>
            <button type="submit" className="stamp-duty-submit">Calculate stamp duty <ArrowRight size={16} /></button>
          </div>
        </form>

        <aside className="stamp-duty-result" aria-live="polite">
          {result ? (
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
          ) : (
            <div className="stamp-duty-empty">
              <span><BadgeIndianRupee size={25} /></span>
              <h3>Your estimate will appear here</h3>
              <p>Complete the property details to see stamp duty and registration charges.</p>
            </div>
          )}

          <div className="stamp-duty-note"><Info size={15} /><p><strong>Estimate, not a payment quote.</strong> This preview uses published rates for {selectedState === 'telangana' ? 'Telangana' : selectedState === 'kerala' ? 'Kerala' : selectedState === 'mp' ? 'Madhya Pradesh' : 'Delhi'}. Confirm the final amount with the sub-registrar.</p></div>
          {selectedState === 'delhi' ? (
            <a href="https://revenue.delhi.gov.in/revenue/important-information-regarding-registration-property" target="_blank" rel="noreferrer">View official Delhi guidance ↗</a>
          ) : selectedState === 'telangana' ? (
            <a href="https://registration.telangana.gov.in/readyReckoner.htm" target="_blank" rel="noreferrer">View official Telangana guidance ↗</a>
          ) : selectedState === 'kerala' ? (
            <a href="https://keralaregistration.gov.in/" target="_blank" rel="noreferrer">View official Kerala guidance ↗</a>
          ) : (
            <a href="https://www.mpigr.gov.in/" target="_blank" rel="noreferrer">View official MP IGRS guidance ↗</a>
          )}
        </aside>
      </div>
    </div>
  );
}
