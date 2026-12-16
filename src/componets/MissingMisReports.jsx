import { withDeletedLabel } from './deletedOperators.js';
import { useEffect, useRef, useState } from 'react';
import api from '../api/api.js';
import SelectedOperatorActions from './SelectedOperatorActions.jsx';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });

export default function MissingMisReports({ canManage = false, role }) {
    const [manager,setManager]=useState('');
    const hideManagerFilter=['distCoordinator','topDdistCoordinator'].includes(role);
    const [open, setOpen] = useState(false);
    const [date, setDate] = useState(today);
    const [toDate,setToDate]=useState(today);
    const [exporting,setExporting]=useState(false),[exportError,setExportError]=useState('');
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [selectedOperatorIds, setSelectedOperatorIds] = useState([]);
    const controller = useRef(null);
    const closeButton = useRef(null);
    const trigger = useRef(null);
    useEffect(() => () => controller.current?.abort(), []);
    useEffect(() => { if (open) closeButton.current?.focus(); }, [open]);

    const load = async (requestedDate,requestedTo=requestedDate) => {
        controller.current?.abort();
        const request = new AbortController();
        controller.current = request;
        setManager(''); setOpen(true); setDate(requestedDate); setToDate(requestedTo); setExportError(''); setBusy(true); setResult(null); setError(''); setSelectedOperatorIds([]);
        try {
            const response = await api.get('devices/reports/missing-enrolment-records', { params: { fromDate: requestedDate, toDate: requestedTo }, signal: request.signal });
            if (!request.signal.aborted) setResult({ ...response.data, data: withDeletedLabel(response.data.data || []) });
        } catch (err) {
            if (!request.signal.aborted) setError(err.response?.data?.message || 'Unable to load missing MIS reports.');
        } finally { if (!request.signal.aborted) setBusy(false); }
    };
    const close = () => { controller.current?.abort(); setBusy(false); setOpen(false); trigger.current?.focus(); };

    const managerOptions=[...new Set((result?.data||[]).map(o=>o.managerName||'Unassigned'))].sort((a,b)=>a.localeCompare(b));
    const visible=(result?.data||[]).filter(o=>hideManagerFilter||!manager||(o.managerName||'Unassigned')===manager).sort((a,b)=>String(a.managerName||'Unassigned').localeCompare(String(b.managerName||'Unassigned'))||String(a.operatorName||'').localeCompare(String(b.operatorName||''))||String(a.operatorId).localeCompare(String(b.operatorId)));
    return <>
        <button ref={trigger} type="button" onClick={() => load(today())} style={{ padding: '9px 16px', marginLeft: 'auto', background: '#b45309', color: '#fff', border: 'none', borderRadius: 5, cursor: 'pointer' }}>Missing Today’s MIS Reports</button>
        {open && <div onClick={close} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
            <div role="dialog" aria-modal="true" aria-labelledby="missing-mis-title" onClick={event => event.stopPropagation()} onKeyDown={event => {
                if (event.key === 'Escape') close();
                if (event.key === 'Tab') {
                    const controls = [...event.currentTarget.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)')];
                    const first = controls[0], last = controls[controls.length - 1];
                    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
                    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
                }
            }} style={{ background: '#fff', borderRadius: 0, padding: 24, width: '100%', height:'100%', boxSizing:'border-box', display:'flex', flexDirection:'column', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}><h2 id="missing-mis-title" style={{ margin: 0 }}>Operators without MIS Report</h2><button ref={closeButton} type="button" onClick={close}>Close</button></div>
                <div style={{ display: 'flex', alignItems: 'end', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
                    <label>From Date<input type="date" value={date} max={toDate||today()} disabled={busy} onChange={event => { setDate(event.target.value); setResult(null); setError(''); }} style={{ display: 'block', marginTop: 5, padding: 8 }} /></label>
                    <label>To Date<input type="date" value={toDate} min={date} max={today()} disabled={busy} onChange={event=>{setToDate(event.target.value);setResult(null);setError('');}} style={{display:'block',marginTop:5,padding:8}}/></label>
                    {!hideManagerFilter&&<label>District Manager<select value={manager} disabled={busy} onChange={e=>{setManager(e.target.value);setSelectedOperatorIds([]);}} style={{display:'block',marginTop:5,padding:8,maxWidth:280}}><option value="">All</option>{managerOptions.map(name=><option key={name} value={name}>{name}</option>)}</select></label>}
                    <button type="button" disabled={!date || !toDate || date>toDate || busy} onClick={() => load(date,toDate)} style={{ padding: '9px 16px' }}>{busy ? 'Loading...' : 'Search'}</button>
                    <button type="button" style={{ padding: '9px 16px' }} disabled={busy||exporting||!visible.length} onClick={async()=>{setExporting(true);setExportError('');try{const {downloadMissingMis}=await import('./missingMisExcelExport.js');await downloadMissingMis({...result,data:visible});}catch{setExportError('Unable to download Excel. Please try again.');}finally{setExporting(false);}}}>{exporting?'Preparing Excel...':'Download Excel'}</button>
                </div>
                {exportError&&<p role="alert">{exportError}</p>}
                {busy ? <p role="status">Loading missing MIS reports...</p> : error ? <p role="alert" style={{ color: '#d93025' }}>{error}</p> : result ? visible.length === 0 ? <p>No required MIS reports are missing for {result.fromDate} to {result.toDate}.</p> : <>
                    <p>{visible.length} operators missing MIS reports on at least one required date from {result.fromDate} to {result.toDate}.</p>
                    <p>Leave/holiday dates and dates with Auto Lock disabled are excluded.</p>
                    <SelectedOperatorActions selectedOperators={visible.filter(operator => selectedOperatorIds.includes(operator.operatorId))} onClearSelection={() => setSelectedOperatorIds([])} canManage={canManage} />
                    <div style={{flex:1,minHeight:0,overflow:'auto',marginTop:16}}><table className="device-table"><thead><tr><th><input type="checkbox" checked={visible.length > 0 && visible.every(operator => selectedOperatorIds.includes(operator.operatorId))} onChange={() => setSelectedOperatorIds(selected => selected.length === visible.length ? [] : visible.map(operator => operator.operatorId))} aria-label="Select all operators" /></th><th>SL NO</th><th>Operator ID</th><th>Operator Name</th><th>District Manager Name</th><th>Date Range</th><th>Missing Dates</th></tr></thead><tbody>{visible.map((operator, index) => <tr key={operator.operatorId}><td><input type="checkbox" checked={selectedOperatorIds.includes(operator.operatorId)} onChange={() => setSelectedOperatorIds(selected => selected.includes(operator.operatorId) ? selected.filter(id => id !== operator.operatorId) : [...selected, operator.operatorId])} aria-label={`Select ${operator.operatorId}`} /></td><td>{index + 1}</td><td>{operator.operatorId}</td><td>{operator.operatorName || '—'}</td><td>{operator.managerName || '—'}</td><td>{result.fromDate} to {result.toDate}</td><td style={{whiteSpace:'normal',minWidth:220}}>{operator.missingDates?.join(', ')}</td></tr>)}</tbody></table></div>
                </> : <p>Select a date range and click Search.</p>}
            </div>
        </div>}
    </>;
}
