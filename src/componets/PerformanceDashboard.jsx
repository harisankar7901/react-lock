import TotalData from './TotalData.jsx';
import { performanceHolidayDays, withoutHolidayReports, zeroDataDays } from "./performanceHolidays.js";
import { deletedDayRanges, withDeletedLabel } from "./deletedOperators.js";
import React, { useEffect, useMemo, useRef, useState } from "react";
import api from "../api/api.js";
import "./PerformanceDashboard.css";

// Static sample data for now. Replace this array with an API response later.
const districtManagers = [
  { name: "ALOK KUMAR PADHIHARI", dataCollected: 111, operatorDataSync: 12, totalOperators: 40, compliance: 30, countOfTotal: 12, totalCollection: 2450, pendingAmount: 245000, balanceToPay: 242550, color: "#4c77d4" },
  { name: "BALMUKUND SAHU", dataCollected: 78, operatorDataSync: 6, totalOperators: 25, compliance: 48, countOfTotal: 6, totalCollection: 1400, pendingAmount: 56000, balanceToPay: 54550, color: "#ef8732" },
  { name: "MANAS MOHANTA", dataCollected: 121, operatorDataSync: 10, totalOperators: 30, compliance: 40, countOfTotal: 10, totalCollection: 2975, pendingAmount: 197700, balanceToPay: 194650, color: "#f0bc16" },
  { name: "NRUSINGHA PUTEL", dataCollected: 252, operatorDataSync: 15, totalOperators: 20, compliance: 60, countOfTotal: 15, totalCollection: 2700, pendingAmount: 90564, balanceToPay: 88114, color: "#74c438" },
  { name: "TRILOCHAN SAHU", dataCollected: 219, operatorDataSync: 21, totalOperators: 20, compliance: 60, countOfTotal: 21, totalCollection: 6625, pendingAmount: 844750, balanceToPay: 842550, color: "#35c0b1" },
];

// Keep the Payment Outstanding section blank until its live data is connected.
const SHOW_PAYMENT_OUTSTANDING_DATA = false;
// Keep the complete Payment Outstanding section hidden for now.
const SHOW_PAYMENT_OUTSTANDING_SECTION = false;

function getToday() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date()).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}

function getCurrentMonth() {
  return getToday().slice(0, 7);
}

function getMonthDateRange(month) {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return { fromDate: getToday(), toDate: getToday() };

  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const fromDate = `${month}-01`;
  const monthEndDate = `${month}-${String(lastDay).padStart(2, "0")}`;
  // The current month only includes days up to today; completed months use their full range.
  return { fromDate, toDate: month === getCurrentMonth() ? getToday() : monthEndDate };
}

function daysInRange(fromDate, toDate) {
  const from = new Date(`${fromDate}T00:00:00Z`);
  const to = new Date(`${toDate}T00:00:00Z`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return 0;

  let workingDays = 0;
  for (const date = new Date(from); date <= to; date.setUTCDate(date.getUTCDate() + 1)) {
    // Sunday (0) is a holiday and does not count toward compliance.
    if (date.getUTCDay() !== 0) workingDays += 1;
  }
  return workingDays;
}

function operatorDayCounts(records, dateField) {
  const seen = new Set();
  const counts = new Map();
  for (const record of records) {
    const operatorId = String(record.operatorId || "").trim();
    const day = String(record[dateField] || "").trim();
    if (!operatorId || !day) continue;
    const key = JSON.stringify([day, operatorId]);
    if (seen.has(key)) continue;
    seen.add(key);
    counts.set(operatorId, (counts.get(operatorId) || 0) + 1);
  }
  return counts;
}

const money = (value) => new Intl.NumberFormat("en-IN").format(value);

function performanceColor(value) {
  if (value >= 95) return "#1aac96";
  if (value >= 85) return "#e0a52f";
  return "#d65b52";
}

function getActiveManagerForDevice(device, managers) {
  const deviceManagerValues = [
    device.distCoordinatorName,
    device.coordinatorEmail,
    device.distCoordinatorMail,
  ].map((value) => String(value || "").trim().toLowerCase()).filter(Boolean);

  return managers.find((manager) => {
    const managerName = String(manager.name || "").trim().toLowerCase();
    const managerEmail = String(manager.email || "").trim().toLowerCase();
    return deviceManagerValues.includes(managerName) || deviceManagerValues.includes(managerEmail);
  }) || null;
}

export default function PerformanceDashboard({ onClose, onLogout, reportType = "district" }) {
  const [showTotalData, setShowTotalData] = useState(false);
  const [showReportMenu, setShowReportMenu] = useState(false);
  const isOperatorReport = reportType === "operator";
  const reportTitle = isOperatorReport ? "Operator Performance Report" : "District Manager Performance Report";
  const groupLabel = isOperatorReport ? "Operator" : "District Manager";
  const dashboardRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [filterMode, setFilterMode] = useState("month");
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [fromDate, setFromDate] = useState(() => getMonthDateRange(getCurrentMonth()).fromDate);
  const [toDate, setToDate] = useState(() => getMonthDateRange(getCurrentMonth()).toDate);
  const [customFromDate, setCustomFromDate] = useState(() => getMonthDateRange(getCurrentMonth()).fromDate);
  const [customToDate, setCustomToDate] = useState(() => getMonthDateRange(getCurrentMonth()).toDate);
  const [selectedManager, setSelectedManager] = useState("all");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [liveKpis, setLiveKpis] = useState(null);
  const [kpiError, setKpiError] = useState("");
  const [performanceRowsData, setPerformanceRowsData] = useState([]);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const selectMonth = (month) => {
    setFilterMode("month");
    setSelectedMonth(month);
    const range = getMonthDateRange(month);
    setFromDate(range.fromDate);
    setToDate(range.toDate);
  };

  const selectQuickDay = (offset) => {
    const date = new Date(getToday() + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + offset);
    const day = date.toISOString().slice(0, 10);
    setFilterMode("dateRange");
    setCustomFromDate(day);
    setCustomToDate(day);
    setFromDate(day);
    setToDate(day);
    setKpiError("");
    setExportError("");
    setRefreshVersion(version => version + 1);
  };

  const applyCustomDateRange = () => {
    if (!customFromDate || !customToDate || customFromDate > customToDate) {
      setKpiError("Choose a valid From date and To date.");
      return;
    }
    setKpiError("");
    setFilterMode("dateRange");
    setFromDate(customFromDate);
    setToDate(customToDate);
  };

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(document.fullscreenElement === dashboardRef.current);
    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  useEffect(() => {
    const refreshTimer = window.setInterval(() => setRefreshVersion((version) => version + 1), 30 * 60 * 1000);
    return () => window.clearInterval(refreshTimer);
  }, []);

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await dashboardRef.current?.requestFullscreen();
  };

  useEffect(() => {
    const controller = new AbortController();
    setLiveKpis(null);
    setPerformanceRowsData([]);
    setKpiError("");

    Promise.all([
      api.get("devices", { params: { reportView: true, fromDate }, signal: controller.signal }),
      api.get("devices/reports/zip-enrolment-summary", {
        params: { fromDate, toDate },
        signal: controller.signal,
      }),
      api.get("devices/reports/enrolment-records", {
        params: { fromDate, toDate },
        signal: controller.signal,
      }),
      api.get("auth/users/dist-coordinators", { signal: controller.signal }),
      api.get("devices/reports/performance-holidays", { params: { fromDate, toDate }, signal: controller.signal }),
    ]).then(([devicesResponse, summaryResponse, offMisResponse, managersResponse, holidaysResponse]) => {
      if (controller.signal.aborted) return;
      const devices = withDeletedLabel(devicesResponse.data?.data || []).filter(device => device.isActive !== false);
      const summaryRecords = summaryResponse.data?.data || [];
      const offMisRecords = offMisResponse.data?.data || [];
      const activeManagers = managersResponse.data?.data || [];
      const selectedDayCount = daysInRange(fromDate, toDate);
      const onlineDeviceCount = devices.filter((device) => device.connectionStatus === "online").length;
      const lockedDeviceCount = devices.filter((device) =>
        device.lock === true || String(device.status || "").toLowerCase() === "true"
      ).length;
      // District reports contain only devices assigned to an active manager.
      // This excludes any assignment left behind by a deleted manager account.
      const reportDevices = isOperatorReport
        ? devices
        : devices.filter((device) => getActiveManagerForDevice(device, activeManagers));
      const operatorIds = new Set(reportDevices
        .map((device) => String(device.operatorId || "").trim())
        .filter(Boolean));
      const totalOperators = operatorIds.size;
      const softwareDays=performanceHolidayDays(holidaysResponse.data?.softwareIssues||[],fromDate,toDate,true);
      const zeroDays = zeroDataDays(holidaysResponse.data?.zeroData || [], fromDate, toDate);
      const leaveDays = performanceHolidayDays(holidaysResponse.data?.leaves || [], fromDate, toDate, true);
      const holidays = performanceHolidayDays([...(holidaysResponse.data?.data || []), ...deletedDayRanges(devices, toDate)], fromDate, toDate);
      const eligibleOff = operatorDayCounts(withoutHolidayReports(offMisRecords, 'reportDate', holidays), 'reportDate');
      const eligibleEod = operatorDayCounts(withoutHolidayReports(summaryRecords, 'date', holidays), 'date');
      const expectedOperatorDays = [...operatorIds].reduce((sum, id) => sum + Math.max(0, selectedDayCount - (holidays.get(id)?.size || 0)), 0);
      const eligibleTotal = [...operatorIds].reduce((sum, id) => sum + (eligibleOff.get(id) || 0) + (eligibleEod.get(id) || 0), 0);
      const offMisCountsByOperator = operatorDayCounts(offMisRecords, 'reportDate');
      const eodMisCountsByOperator = operatorDayCounts(summaryRecords, 'date');
      const offMisOperators = [...operatorIds].reduce((sum, id) => sum + (offMisCountsByOperator.get(id) || 0), 0);
      const eodMisOperators = [...operatorIds].reduce((sum, id) => sum + (eodMisCountsByOperator.get(id) || 0), 0);

      const summaryByOperator = new Map();
      for (const record of summaryRecords) {
        const operatorId = String(record.operatorId || "").trim();
        if (!operatorId) continue;
        const current = summaryByOperator.get(operatorId) || { totalData: 0, totalAmountCharged: 0, demography: 0 };
        current.totalData += Number(record.totalData) || 0;
        current.totalAmountCharged += Number(record.totalAmountCharged) || 0;
        current.demography += Number(record.demography) || 0;
        summaryByOperator.set(operatorId, current);
      }

      // Group by District Coordinator for the manager report, or directly by
      // operator for the Operator Performance Report. Duplicate device records
      // never cause an operator to be counted twice.
      const performanceGroups = new Map();
      for (const device of reportDevices) {
        const operatorId = String(device.operatorId || "").trim();
        if (!operatorId) continue;
        const activeManager = !isOperatorReport
          ? getActiveManagerForDevice(device, activeManagers)
          : null;

        // Only active District Managers appear in this report.
        if (!isOperatorReport && !activeManager) continue;

        const groupId = isOperatorReport
          ? operatorId
          : String(activeManager.email || activeManager.name).trim();
        const groupName = isOperatorReport
          ? String(device.operatorName || operatorId).trim() || operatorId
          : String(activeManager.name || activeManager.email).trim();
        if (!performanceGroups.has(groupId)) {
          performanceGroups.set(groupId, { id: groupId, name: groupName, operatorIds: new Set() });
        }
        performanceGroups.get(groupId).operatorIds.add(operatorId);
      }

      const nextPerformanceRows = [...performanceGroups.values()]
        .map(({ id, name, operatorIds: assignedOperatorIds }) => {
          const operatorList = [...assignedOperatorIds];
          const operatorDataSync = operatorList.reduce((sum, operatorId) => sum + (summaryByOperator.get(operatorId)?.demography || 0), 0);
          const totalData = operatorList.reduce((sum, operatorId) => sum + (summaryByOperator.get(operatorId)?.totalData || 0), 0);
          const totalCollection = operatorList.reduce((sum, operatorId) => sum + (summaryByOperator.get(operatorId)?.totalAmountCharged || 0), 0);
          const assignedTotalOperators = operatorList.length;
          const softwareIssueDays=operatorList.reduce((sum,id)=>sum+(softwareDays.get(id)?.size||0),0);
          const zeroData = operatorList.reduce((sum, id) => sum + (zeroDays.get(id)?.size || 0), 0);
          const holidayDays = operatorList.reduce((sum, id) => sum + (leaveDays.get(id)?.size || 0), 0);
          const excludedDays = operatorList.reduce((sum, id) => sum + (holidays.get(id)?.size || 0), 0);
          const expectedDays = Math.max(0, assignedTotalOperators * selectedDayCount - excludedDays);
          const eligibleReports = operatorList.reduce((sum, id) => sum + (eligibleOff.get(id) || 0) + (eligibleEod.get(id) || 0), 0);
          const offMisCount = operatorList.reduce((sum, operatorId) => sum + (offMisCountsByOperator.get(operatorId) || 0), 0);
          const eodMisCount = operatorList.reduce((sum, operatorId) => sum + (eodMisCountsByOperator.get(operatorId) || 0), 0);
          return {
            id,
            name,
            // Total Data comes directly from the EOD MIS Report Summary's TOTAL DATA column.
            dataCollected: totalData,
            totalCollection,
            operatorDataSync,
            offGovtMisCount: offMisCount,
            eodMisCount,
            totalOperators: assignedTotalOperators,
            softwareIssueDays, zeroData, holidayDays, expectedDays, eligibleReports,
            // Use the same percentage formula as Average Completion.
            compliance: expectedDays
              ? (eligibleReports / (2 * expectedDays)) * 100
              : 0,
            averageCompletion: expectedDays
              ? (eligibleReports / (2 * expectedDays)) * 100
              : 0,
          };
        })
        .sort((left, right) => left.name.localeCompare(right.name));

      setPerformanceRowsData(nextPerformanceRows);
      setLiveKpis({
        totalOperators,
        onlineDeviceCount,
        lockedDeviceCount,
        offMisOperators,
        eodMisOperators,
        expectedOperatorDays,
        averageCompletion: expectedOperatorDays
          ? (eligibleTotal / (2 * expectedOperatorDays)) * 100
          : 0,
      });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      setKpiError(error.response?.data?.message || "Unable to load live EOD MIS totals.");
    });

    return () => controller.abort();
  }, [fromDate, toDate, reportType, refreshVersion]);

  const rows = useMemo(() => selectedManager === "all"
    ? performanceRowsData
    : performanceRowsData.filter((manager) => manager.id === selectedManager), [performanceRowsData, selectedManager]);

  // Payment outstanding remains the static demonstration section for now.
  const paymentRows = districtManagers;

  const totals = useMemo(() => paymentRows.reduce((sum, row) => ({
    dataCollected: sum.dataCollected + row.dataCollected,
    operatorDataSync: sum.operatorDataSync + row.operatorDataSync,
    totalOperators: sum.totalOperators + row.totalOperators,
    countOfTotal: sum.countOfTotal + row.countOfTotal,
    totalCollection: sum.totalCollection + row.totalCollection,
    pendingAmount: sum.pendingAmount + row.pendingAmount,
    balanceToPay: sum.balanceToPay + row.balanceToPay,
  }), { dataCollected: 0, operatorDataSync: 0, totalOperators: 0, countOfTotal: 0, totalCollection: 0, pendingAmount: 0, balanceToPay: 0 }), [paymentRows]);

  const reportTotals = useMemo(() => rows.reduce((sum, row) => ({
    dataCollected: sum.dataCollected + row.dataCollected,
    totalCollection: sum.totalCollection + row.totalCollection,
    operatorDataSync: sum.operatorDataSync + row.operatorDataSync,
    offGovtMisCount: sum.offGovtMisCount + row.offGovtMisCount,
    eodMisCount: sum.eodMisCount + row.eodMisCount,
    totalOperators: sum.totalOperators + row.totalOperators,
    softwareIssueDays: sum.softwareIssueDays + row.softwareIssueDays,
    zeroData: sum.zeroData + row.zeroData,
    holidayDays: sum.holidayDays + row.holidayDays,
    expectedDays: sum.expectedDays + row.expectedDays,
    eligibleReports: sum.eligibleReports + row.eligibleReports,
  }), { softwareIssueDays: 0, zeroData: 0, holidayDays: 0, expectedDays: 0, eligibleReports: 0, dataCollected: 0, totalCollection: 0, operatorDataSync: 0, offGovtMisCount: 0, eodMisCount: 0, totalOperators: 0 }), [rows]);
  const selectedWorkingDayCount = daysInRange(fromDate, toDate);
  const compliance = reportTotals.expectedDays
    ? (reportTotals.eligibleReports / (2 * reportTotals.expectedDays)) * 100
    : 0;
  const averageCompliance = rows.length ? rows.reduce((sum, row) => sum + row.compliance, 0) / rows.length : 0;
  const atRiskCount = selectedWorkingDayCount
    ? performanceRowsData.filter((row) => row.expectedDays > 0 && row.averageCompletion < 85).length
    : 0;
  const performanceRows = [...rows].sort((left, right) => right.compliance - left.compliance);
  const downloadPerformanceExcel = async () => {
    if (!liveKpis || kpiError || !rows.length || exporting) return;
    setExporting(true); setExportError("");
    try {
      const { performanceExportOptions, downloadManagementWorkbook } = await import('./managementExcelExport.js');
      await downloadManagementWorkbook(performanceExportOptions(rows, reportTotals, fromDate, toDate), 'District-Manager-Performance_' + fromDate + '_to_' + toDate + '.xlsx');
    } catch { setExportError("Unable to download Excel. Please try again."); }
    finally { setExporting(false); }
  };

  return (
    <div className="excel-performance-overlay">
      <section ref={dashboardRef} className={`excel-performance-dashboard${isOperatorReport ? "" : " district-performance-dashboard"}`} aria-label={reportTitle}>
        <header className="excel-performance-header">
          <div><h1>{reportTitle}</h1></div>
          <div className="excel-header-device-counts" aria-label="Device status counts">
            <span>Online Devices <b>{liveKpis ? liveKpis.onlineDeviceCount : "…"}</b></span>
            <span>Locked Devices <b>{liveKpis ? liveKpis.lockedDeviceCount : "…"}</b></span>
          </div>
          <div className="excel-report-controls">
            {!isOperatorReport && <>
              <button type="button" onClick={() => selectQuickDay(0)} title="Show today's report (India time)">Today</button>
              <button type="button" onClick={() => selectQuickDay(-1)} title="Show yesterday's report (India time)">Yesterday</button>
            </>}
            <label>Search by
              <select
                value={filterMode}
                onChange={(event) => {
                  const mode = event.target.value;
                  if (mode === "month") selectMonth(selectedMonth);
                  else setFilterMode("dateRange");
                }}
              >
                <option value="month">Month</option>
                <option value="dateRange">Date range</option>
              </select>
            </label>
            {filterMode === "month" && <label>Month <input type="month" value={selectedMonth} onChange={(event) => selectMonth(event.target.value)} /></label>}
            {!isFullscreen && <>
              {filterMode === "dateRange" && <>
                <label>From date <input type="date" value={customFromDate} max={customToDate} onChange={(event) => setCustomFromDate(event.target.value)} /></label>
                <label>To date <input type="date" value={customToDate} min={customFromDate} onChange={(event) => setCustomToDate(event.target.value)} /></label>
                <button type="button" onClick={applyCustomDateRange}>Search</button>
              </>}
              <label>{groupLabel}
                <select value={selectedManager} onChange={(event) => setSelectedManager(event.target.value)}>
                  <option value="all">All</option>
                  {performanceRowsData.map((manager) => <option key={manager.id} value={manager.id}>{manager.name}</option>)}
                </select>
              </label>
            </>}
            <button type="button" onClick={toggleFullscreen}>{isFullscreen ? "Exit full screen" : "Full screen"}</button>
            {!isOperatorReport && <button type="button" onClick={downloadPerformanceExcel} disabled={!liveKpis || !!kpiError || !rows.length || exporting}>{exporting ? "Preparing Excel..." : "Download Excel"}</button>}
            <div style={{position:'relative'}}>
              <button type="button" aria-expanded={showReportMenu} onClick={() => setShowReportMenu(value => !value)}>Menu</button>
              {showReportMenu && <div style={{position:'absolute',right:0,top:'100%',zIndex:20,minWidth:180,padding:6,background:'#fff',border:'1px solid #cbd5e1',borderRadius:7,boxShadow:'0 4px 16px #0002'}}>
                <button type="button" onClick={() => { setShowReportMenu(false); setShowTotalData(true); }} style={{width:'100%',textAlign:'left',color:'#183653',background:'#fff'}}>Operator Total Data</button>
              </div>}
            </div>
            {onClose && <button type="button" onClick={onClose}>Close</button>}
            {onLogout && <button type="button" onClick={onLogout}>Logout</button>}
          </div>
        </header>

        <main className="excel-performance-content">
          <div className="excel-kpi-strip">
            <article className="excel-kpi teal"><span>Total Operators</span><strong>{liveKpis ? liveKpis.totalOperators : "…"}</strong><small>&nbsp;</small><b>OP</b></article>
            <article className="excel-kpi gold"><span>Operators Fulfilled</span><div className="excel-kpi-dual"><label>OFF Govt. data sync count <strong>{liveKpis ? liveKpis.offMisOperators : "…"}</strong></label><label>EOD data sync count <strong>{liveKpis ? liveKpis.eodMisOperators : "…"}</strong></label></div><small>Operator uploads OFF Govt &amp; EOD data</small><b>OK</b></article>
            <article className="excel-kpi blue"><span>Average Completion</span><strong>{liveKpis ? (liveKpis.expectedOperatorDays ? `${liveKpis.averageCompletion.toFixed(1)}%` : "N/A") : "…"}</strong><small>Completion excludes approved holiday report requirements</small><b>%</b></article>
            <article className="excel-kpi red"><span>{isOperatorReport ? "At Risk Operator" : "At Risk Districts"}</span><strong>{atRiskCount}</strong><small>Below 85% average completion</small><b>!</b></article>
          </div>
          {kpiError && <p className="excel-kpi-error">{kpiError}</p>}
          {exportError && <p role="alert" className="excel-kpi-error">{exportError}</p>}
          <section className="excel-report-card">
            <div className="excel-report-title"><span>{reportTitle}</span><small>Data from {fromDate} to {toDate}</small></div>
            <div className="excel-report-grid">
              <div className="excel-table-wrap"><table className={`excel-report-table${isOperatorReport ? "" : " compact-manager-column"}`}><thead><tr><th rowSpan="2">{isOperatorReport ? "Operator Name" : "Dist Manager Name"}</th>{!isOperatorReport && <th rowSpan="2">Total Operator</th>}<th rowSpan="2">Total Data</th><th rowSpan="2">Total Collection</th><th colSpan="2">Operator Data Sync</th><th rowSpan="2">Leaves</th><th rowSpan="2">S/W Issue</th><th rowSpan="2" title="Days with Auto Lock disabled for each operator">Zero Data</th><th rowSpan="2">% of Compliance</th></tr><tr><th>OFF Govt. Portal MIS</th><th>EOD MIS Report</th></tr></thead>
                <tbody>{rows.map((row) => <tr key={row.id}><td>{String(row.name || "-").toUpperCase()}</td>{!isOperatorReport && <td>{row.totalOperators}</td>}<td>{row.dataCollected}</td><td>{money(row.totalCollection)}</td><td>{row.offGovtMisCount}</td><td>{row.eodMisCount}</td><td title="Leave/holiday dates marked in Manage Holiday">{row.holidayDays}</td><td title="Operator-days with an active software issue">{row.softwareIssueDays}</td><td title="Operator-days with Auto Lock disabled">{row.zeroData}</td><td>{row.expectedDays ? row.compliance.toFixed(2) : "N/A (Holiday)"}</td></tr>)}</tbody>
                <tfoot><tr><td>Grand Total</td>{!isOperatorReport && <td>{reportTotals.totalOperators}</td>}<td>{reportTotals.dataCollected}</td><td>{money(reportTotals.totalCollection)}</td><td>{reportTotals.offGovtMisCount}</td><td>{reportTotals.eodMisCount}</td><td>{reportTotals.holidayDays}</td><td>{reportTotals.softwareIssueDays}</td><td>{reportTotals.zeroData}</td><td>{reportTotals.expectedDays ? compliance.toFixed(2) : "N/A"}</td></tr></tfoot>
              </table></div>
              <div className="excel-performance-side">
                <div className="excel-performance-side-title"><span>Performance by {groupLabel}</span></div>
                <div className="excel-performance-legend"><span><i className="good" />On Target (95%+)</span><span><i className="warn" />Needs Push (85–94.9%)</span><span><i className="bad" />At Risk (&lt;85%)</span></div>
                <div className="excel-performance-list">{performanceRows.map((row, index) => <div className="excel-performance-row" key={row.id}>
                  <b>{index + 1}</b><span title={row.name}>{row.name}<small>{groupLabel}</small></span><div><i style={{ width: `${Math.min(row.compliance, 100)}%`, background: performanceColor(row.compliance) }} /></div><strong>{row.expectedDays ? `${row.compliance.toFixed(1)}%` : "N/A"}</strong>
                </div>)}</div>
              </div>
            </div>
          </section>

          {!isOperatorReport && SHOW_PAYMENT_OUTSTANDING_SECTION && <section className="excel-report-card">
            <div className="excel-report-title"><span>{isOperatorReport ? "Operator Payment Outstanding Report" : "District Manager Payment Outstanding Report"}</span><small>Collection and balance summary</small></div>
            <div className="excel-report-grid">
              <div className="excel-table-wrap"><table className="excel-report-table payment"><thead><tr><th>Dist_Coordi</th><th>Count of Total</th><th>Sum of Total Collection</th><th>Pending Amount</th><th>Balance Need to Pay</th></tr></thead>
                {SHOW_PAYMENT_OUTSTANDING_DATA && <><tbody>{paymentRows.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.countOfTotal}</td><td>{money(row.totalCollection)}</td><td className="excel-danger">{money(row.pendingAmount)}</td><td className="excel-danger">{money(row.balanceToPay)}</td></tr>)}</tbody>
                <tfoot><tr><td>Grand Total</td><td>{totals.countOfTotal}</td><td>{money(totals.totalCollection)}</td><td className="excel-danger">{money(totals.pendingAmount)}</td><td className="excel-danger">{money(totals.balanceToPay)}</td></tr></tfoot></>}
              </table></div>
              <div className="excel-bar-panel">{SHOW_PAYMENT_OUTSTANDING_DATA && <><div className="excel-chart-label"><span>Collection comparison</span><small>Count and total collection</small></div><div className="excel-bar-chart">{paymentRows.map((row) => <div className="excel-bar-row" key={row.name}><span title={row.name}>{row.name.split(" ").slice(0, 2).join(" ")}</span><div><i className="count" style={{ width: `${(row.countOfTotal / Math.max(...paymentRows.map((item) => item.countOfTotal))) * 100}%` }} /><b className="collection" style={{ width: `${(row.totalCollection / Math.max(...paymentRows.map((item) => item.totalCollection))) * 100}%` }} /></div><strong>{row.countOfTotal} / {money(row.totalCollection)}</strong></div>)}</div><div className="excel-bar-key"><span><i /> Count of Total</span><span><b /> Sum of Total Collection</span></div></>}</div>
            </div>
          </section>}
        </main>
      </section>
    </div>
  );
}
