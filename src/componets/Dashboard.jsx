import TotalData from './TotalData.jsx';
import ReplaceDeviceRegistration from './ReplaceDeviceRegistration.jsx';
import ManageSoftwareIssue from './ManageSoftwareIssue.jsx';
import MissingMisReports from './MissingMisReports.jsx';
import LockHistory from './LockHistory.jsx';
import UploadOperatorReports from './UploadOperatorReports.jsx';
import WeeklyMismatchRecords from './WeeklyMismatchRecords.jsx';
import SettingsMenu from './SettingsMenu.jsx';
import UninstallList from './UninstallList.jsx';
import './MisReports.css';
import React, { useEffect, useMemo, useRef, useState } from "react";
import api from '../api/api.js';
import ZipEnrolmentReports from './ZipEnrolmentReports.jsx';
import { withDeletedLabel } from './deletedOperators.js';
import SelectedOperatorActions from './SelectedOperatorActions.jsx';
import PerformanceDashboard from './PerformanceDashboard.jsx';
import { useNavigate } from "react-router-dom";
import { HIDE_REPORT_ZIP_TAB, MAX_DEVICE_ALLOWED, SHOW_All_REPORT } from "../constants.js";
const getTodayForDateInput = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
};
const LOCK_REASON_OPTIONS = [
  "EOD MIS not uploaded",
  "OFF MIS not uploaded",
  "EOD MIS and OFF MIS not uploaded",
  "Wrong or incomplete data uploaded",
  "Unauthorised software found",
  "Policy violation",
  "Maintenance",
  "Payment pending"
];
const UNLOCK_REASON_OPTIONS = [
  "EOD MIS uploaded",
  "OFF MIS uploaded",
  "EOD MIS and OFF MIS uploaded",
  "Payment clear",
  "Issue Resolved"
];
const Dashboard = () => {
  const [showTotalData,setShowTotalData]=useState(false);
  const [replacementRequest,setReplacementRequest]=useState(null);
  const [uploadReportDevice,setUploadReportDevice]=useState(null);
  const [showWeeklyMismatch,setShowWeeklyMismatch]=useState(false);
  const [showConfigureSettings,setShowConfigureSettings]=useState(false);
  const [downloadingDatabaseBackup, setDownloadingDatabaseBackup] = useState(false);
  const [devices, setDevices] = useState([]);
  const [maxDeviceAllowed, setMaxDeviceAllowed] = useState(MAX_DEVICE_ALLOWED);
  const [search, setSearch] = useState("");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [updatingSelectedDeviceStatus, setUpdatingSelectedDeviceStatus] = useState(false);
  const [lockReasonDevice, setLockReasonDevice] = useState(null);
  const [lockReasonAction, setLockReasonAction] = useState("lock");
  const [lockReason, setLockReason] = useState("");
  const [lockPaymentAmount, setLockPaymentAmount] = useState("");
  const [unlockIssue, setUnlockIssue] = useState("");
  const [lockReasonError, setLockReasonError] = useState("");
  const [showUninstallList, setShowUninstallList] = useState(false);
  const [showLockHistory, setShowLockHistory] = useState(false);
  const [showUserList, setShowUserList] = useState(false);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [userEditForm, setUserEditForm] = useState({ name: "", email: "", password: "", role: "employee" });
  const [savingUser, setSavingUser] = useState(false);
  const [userEditError, setUserEditError] = useState("");
  const [deletingDeviceId, setDeletingDeviceId] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const menuRef = useRef(null);
  const [coordinators, setCoordinators] = useState([]);
  const navigate = useNavigate();
  const user = localStorage.getItem("user");
  const loggedInUser = JSON.parse(user || "{}");
  const role = loggedInUser.role;
  const isMisAdmin = role === "misAdmin";
  const canShowEodReports = isMisAdmin || !HIDE_REPORT_ZIP_TAB || role === "topDdistCoordinator";
  const roleLabel = String(role || "Unknown").replace(/([A-Z])/g, " $1").trim();
  const loggedInUserName = loggedInUser.user || loggedInUser.name || loggedInUser.email || "User";
  const isTopAdmin = role === "superAdmin" || role === "topAdmin";
  const isDistrictCoordinator = role === "distCoordinator" || role === "topDdistCoordinator";
  const canManageHolidays = ["superAdmin", "admin", "topDdistCoordinator", "distCoordinator"].includes(role);
  const loggedInCoordinatorEmail = loggedInUser.email || "";
  const loggedInCoordinatorName = loggedInUser.user || loggedInUser.email || "District Manager";
  const [showAddCoordinator, setShowAddCoordinator] = useState(false);
  const [holidayRecords, setHolidayRecords] = useState([]);
  const [holidayStatusLoading, setHolidayStatusLoading] = useState(true);
  const [holidayStatusError, setHolidayStatusError] = useState("");
  const [holidayRefresh, setHolidayRefresh] = useState(0);
  const [holidaySearch, setHolidaySearch] = useState("");
  const [showSoftwareIssue,setShowSoftwareIssue]=useState(false);
  const [showManageHolidays, setShowManageHolidays] = useState(false);
  const [holidayFromDate, setHolidayFromDate] = useState(getTodayForDateInput);
  const [holidayToDate, setHolidayToDate] = useState(getTodayForDateInput);
  const [holidayDeviceIds, setHolidayDeviceIds] = useState([]);
  const [savingHolidays, setSavingHolidays] = useState(false);
  const [holidayError, setHolidayError] = useState("");
  const [holidaySuccess, setHolidaySuccess] = useState("");
  const [autoLockSearch, setAutoLockSearch] = useState("");
  const [lockReasonReport,setLockReasonReport]=useState(false);
  const [showManageAutoLock, setShowManageAutoLock] = useState(false);
  const [autoLockCandidates, setAutoLockCandidates] = useState([]);
  const [autoLockToDate,setAutoLockToDate]=useState('');
  const [autoLockLoadedToDate,setAutoLockLoadedToDate]=useState('');
  const [autoLockStatus,setAutoLockStatus]=useState('all');
  const [autoLockManager,setAutoLockManager]=useState('');
  const autoLockKey=item=>item.deviceId+'|'+item.reportDate;
  const [autoLockReportDate, setAutoLockReportDate] = useState("");
  const [autoLockLoadedDate, setAutoLockLoadedDate] = useState("");
  const [autoLockExporting, setAutoLockExporting] = useState(false);
  const [selectedAutoLockDeviceIds, setSelectedAutoLockDeviceIds] = useState([]);
  const [autoLockLoading, setAutoLockLoading] = useState(false);
  const [autoLockSaving, setAutoLockSaving] = useState(false);
  const [autoLockError, setAutoLockError] = useState("");
  const [autoLockSuccess, setAutoLockSuccess] = useState("");
  const [showDeviceRegistration, setShowDeviceRegistration] = useState(false);
  const [showInstallerUpload, setShowInstallerUpload] = useState(false);
  const [showMasterFileUpload, setShowMasterFileUpload] = useState(false);
  const [masterFile, setMasterFile] = useState(null);
  const [uploadingMasterFile, setUploadingMasterFile] = useState(false);
  const [masterFileUploadError, setMasterFileUploadError] = useState("");
  const [masterFileUploadSuccess, setMasterFileUploadSuccess] = useState("");
  const [installerFile, setInstallerFile] = useState(null);
  const [installerVersion, setInstallerVersion] = useState("");
  const [installerUploadError, setInstallerUploadError] = useState("");
  const [installerUploadSuccess, setInstallerUploadSuccess] = useState("");
  const [uploadingInstaller, setUploadingInstaller] = useState(false);
  const [installerUploadProgress, setInstallerUploadProgress] = useState(0);
  const [deviceRegistrationForm, setDeviceRegistrationForm] = useState({ deviceId: "", laptopName: "" });
  const [registeringDevice, setRegisteringDevice] = useState(false);
  const [deviceRegistrationError, setDeviceRegistrationError] = useState("");
  const [coordinatorForm, setCoordinatorForm] = useState({
    name: "",
    email: "",
    password: "",
    districtName: "",
  });
  const [savingCoordinator, setSavingCoordinator] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [showPerformanceDashboard, setShowPerformanceDashboard] = useState(false);
  const [showOperatorPerformanceReport, setShowOperatorPerformanceReport] = useState(false);
  const [reports, setReports] = useState([]);
  const [reportTab, setReportTab] = useState("excel");
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");
  const [selectedMisReport, setSelectedMisReport] = useState(null);
  const [misRecords, setMisRecords] = useState([]);
  const [misRecordsLoading, setMisRecordsLoading] = useState(false);
  const [misRecordsError, setMisRecordsError] = useState("");
  const [misFromDate, setMisFromDate] = useState(getTodayForDateInput);
  const [misToDate, setMisToDate] = useState(getTodayForDateInput);
  const [misOperatorId, setMisOperatorId] = useState("");
  const [misOperatorName, setMisOperatorName] = useState("");
  const [misCoordinatorEmail, setMisCoordinatorEmail] = useState(
    () => isDistrictCoordinator ? loggedInCoordinatorEmail : ""
  );
  const [showUsbTodayModal, setShowUsbTodayModal] = useState(false);
  const [showLaptopSerialNumbers, setShowLaptopSerialNumbers] = useState(false);
  const [uninstallingSoftwareId, setUninstallingSoftwareId] = useState("");
  const [deviceInstalledSoftware, setDeviceInstalledSoftware] = useState([]);
  const [deviceInstalledSoftwareDevice, setDeviceInstalledSoftwareDevice] = useState(null);
  const [deviceInstalledSoftwareLoading, setDeviceInstalledSoftwareLoading] = useState(false);
  const [deviceInstalledSoftwareError, setDeviceInstalledSoftwareError] = useState("");
  const [approvingSoftwareId, setApprovingSoftwareId] = useState("");
  const [showApprovedSoftware, setShowApprovedSoftware] = useState(false);
  const [approvedSoftware, setApprovedSoftware] = useState([]);
  const [approvedSoftwareLoading, setApprovedSoftwareLoading] = useState(false);
  const [approvedSoftwareError, setApprovedSoftwareError] = useState("");
  const [editingApprovedSoftware, setEditingApprovedSoftware] = useState(null);
  const [savingApprovedSoftware, setSavingApprovedSoftware] = useState(false);
  const [usbTodayRecords, setUsbTodayRecords] = useState([]);
  const [usbTodayDate, setUsbTodayDate] = useState("");
  const [usbSelectedDate, setUsbSelectedDate] = useState(getTodayForDateInput);
  const [usbTodayLoading, setUsbTodayLoading] = useState(false);
  const [usbTodayError, setUsbTodayError] = useState("");
  const [selectedDeviceIds, setSelectedDeviceIds] = useState([]);
  const [messageDevice, setMessageDevice] = useState(null);
  const [deviceMessage, setDeviceMessage] = useState("");
  const [messageIsImage, setMessageIsImage] = useState(false);
  const [imageFileName, setImageFileName] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageError, setMessageError] = useState("");
  const [keyDevice, setKeyDevice] = useState(null);
  const [keyType, setKeyType] = useState("unlock");
  const [dynamicKey, setDynamicKey] = useState("");
  const [sendingKey, setSendingKey] = useState(false);
  const [keyError, setKeyError] = useState("");

  useEffect(() => {
    if (!showDropdown) return undefined;

    const closeMenuOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", closeMenuOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeMenuOnOutsideClick);
  }, [showDropdown]);

  const openMessageModal = (device) => {
    setMessageDevice(device);
    setDeviceMessage("");
    setMessageIsImage(false);
    setImageFileName("");
    setImageCaption("");
    setMessageError("");
  };

  const openSelectedMessageModal = () => {
    const recipients = filteredDevices.filter((device) => selectedDeviceIds.includes(device.deviceId));
    if (recipients.length === 0) return;

    setMessageDevice({ isBulk: true, recipients });
    setDeviceMessage("");
    setMessageIsImage(false);
    setImageFileName("");
    setImageCaption("");
    setMessageError("");
  };

  const openUserList = async () => {
    setShowUserList(true);
    setUsersLoading(true);
    setUsersError("");
    try {
      const response = await api.get("auth/users/full");
      setUsers(response.data?.data || []);
    } catch (error) {
      setUsers([]);
      setUsersError(error.response?.data?.message || "Could not load the user list.");
    } finally {
      setUsersLoading(false);
    }
  };

  const handleDeleteUser = async (listedUser) => {
    const userName = listedUser.name || listedUser.email || "this user";
    if (!window.confirm(`Delete ${userName}? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeletingUserId(listedUser._id);
      setUsersError("");
      await api.delete(`auth/users/${listedUser._id}`);
      setUsers((currentUsers) => currentUsers.filter((currentUser) => currentUser._id !== listedUser._id));
    } catch (error) {
      console.error("Delete user error:", error);
      setUsersError(error.response?.data?.message || "Unable to delete the user.");
    } finally {
      setDeletingUserId(null);
    }
  };

  const openUserEdit = (listedUser) => {
    setEditingUser(listedUser);
    setUserEditError("");
    setUserEditForm({
      name: listedUser.name || "",
      email: listedUser.email || "",
      password: listedUser.password || "",
      role: listedUser.role || "employee",
    });
  };

  const closeUserEdit = () => {
    if (!savingUser) {
      setEditingUser(null);
      setUserEditError("");
    }
  };

  const saveUserEdit = async () => {
    if (!editingUser) return;
    try {
      setSavingUser(true);
      setUserEditError("");
      const response = await api.patch(`auth/users/${editingUser._id}`, userEditForm);
      const updatedUser = response.data?.data;
      setUsers((currentUsers) => currentUsers.map((listedUser) =>
        listedUser._id === editingUser._id ? { ...listedUser, ...updatedUser } : listedUser
      ));
      setEditingUser(null);
    } catch (error) {
      setUserEditError(error.response?.data?.message || "Unable to update the user.");
    } finally {
      setSavingUser(false);
    }
  };

  const closeMessageModal = (force = false) => {
    if (force || !sendingMessage) {
      setMessageDevice(null);
      setDeviceMessage("");
      setMessageIsImage(false);
      setImageFileName("");
      setImageCaption("");
      setMessageError("");
    }
  };

  const selectMessageImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessageError("Please select an image file.");
      return;
    }

    // The API keeps this message in memory. Keep the payload small enough for
    // polling responses and for the Windows app to load reliably.
    if (file.size > 5 * 1024 * 1024) {
      setMessageError("Image must be 5 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setDeviceMessage(String(reader.result));
      setImageFileName(file.name);
      setMessageError("");
    };
    reader.onerror = () => setMessageError("Could not read the selected image.");
    reader.readAsDataURL(file);
  };

  const sendDeviceMessage = async () => {
    const message = deviceMessage.trim();

    if (!messageDevice || !message) {
      setMessageError("Please enter a message.");
      return;
    }

    try {
      setSendingMessage(true);
      setMessageError("");

      const recipients = messageDevice.isBulk ? messageDevice.recipients : [messageDevice];
      const results = await Promise.allSettled(recipients.map((recipient) => api.post(
        `devices/${recipient.deviceId}/sendMessage`,
        {
          message,
          deviceId: recipient.deviceId,
          messageType: messageIsImage ? "image" : "text",
          caption: messageIsImage ? imageCaption.trim() : "",
        }
      )));
      const failedCount = results.filter((result) => result.status === "rejected").length;

      if (failedCount > 0) {
        setMessageError(`Message was sent to ${recipients.length - failedCount} device(s), but failed for ${failedCount}.`);
        return;
      }

      closeMessageModal(true);
      if (messageDevice.isBulk) setSelectedDeviceIds([]);
      alert(`Message sent successfully to ${recipients.length} device(s).`);
    } catch (error) {
      console.error("Send device message error:", error);
      setMessageError(
        error.response?.data?.message || "Unable to send the message."
      );
    } finally {
      setSendingMessage(false);
    }
  };

  const openKeyModal = (device, type) => {
    setKeyDevice(device);
    setKeyType(type);
    setDynamicKey("");
    setKeyError("");
  };

  const closeKeyModal = (force = false) => {
    if (force || !sendingKey) {
      setKeyDevice(null);
      setDynamicKey("");
      setKeyError("");
    }
  };

  const sendDynamicKey = async () => {
    const unlockId = dynamicKey.trim();

    if (!keyDevice || !/^\d{4,20}$/.test(unlockId)) {
      setKeyError("Enter a numeric key from 4 to 20 digits.");
      return;
    }

    try {
      setSendingKey(true);
      setKeyError("");
      const endpoint = keyType === "uninstall" ? "sendUnInstallKey" : "sendUnlockKey";

      await api.post(`devices/${keyDevice.deviceId}/${endpoint}`, { unlockId });

      closeKeyModal(true);
      alert(`${keyType === "uninstall" ? "Uninstall" : "Unlock"} key sent successfully.`);
    } catch (error) {
      console.error("Send dynamic key error:", error);
      setKeyError(error.response?.data?.message || "Unable to send the key.");
    } finally {
      setSendingKey(false);
    }
  };

  const openReportList = async () => {
    setShowDropdown(false);
    setReportTab("excel");
    setShowReports(true);
    setSelectedMisReport(null);
    const today = getTodayForDateInput();
    setMisFromDate(today);
    setMisToDate(today);
    loadMisReportData(today, today);
    setReportsLoading(true);
    setReportsError("");

    try {
      const response = await api.get("devices/reports");
      setReports(response.data.data || []);
    } catch (error) {
      console.error("Fetch reports error:", error);
      setReportsError(error.response?.data?.message || "Unable to load uploaded reports.");
    } finally {
      setReportsLoading(false);
    }
  };

  const openPerformanceDashboard = () => {
    setShowDropdown(false);
    setShowPerformanceDashboard(true);
  };
  const downloadDatabaseBackup = async () => {
    if (downloadingDatabaseBackup) return;
    setDownloadingDatabaseBackup(true);
    try {
      const response = await api.get('devices/database-backup', { responseType: 'blob' });
      const disposition = response.headers?.['content-disposition'] || '';
      const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || `database-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.archive.gz`;
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      alert(error.response?.status === 503
        ? 'Database backup is unavailable. Check MongoDB Database Tools on the server.'
        : 'Unable to download the database backup. Please try again.');
    } finally {
      setDownloadingDatabaseBackup(false);
    }
  };

  const openLaptopSerialNumberList = () => {
    setShowDropdown(false);
    setShowLaptopSerialNumbers(true);
  };

  const requestSoftwareUninstall = async (record) => {
    const device = record.device || {};
    const deviceName = device.laptopName || device.deviceId || "this device";
    if (!window.confirm(`Uninstall \"${record.name}\" from ${deviceName}?\n\nThis sends a remote uninstall request to the device and cannot be undone.`)) {
      return;
    }

    setUninstallingSoftwareId(record._id);
    setDeviceInstalledSoftwareError("");
    try {
      const response = await api.post(`devices/installed-software/${record._id}/uninstall`);
      window.alert(response.data?.message || "Uninstall request queued. The device will process it shortly.");
    } catch (error) {
      console.error("Queue software uninstall error:", error);
      const message = error.response?.data?.message || "Unable to queue the uninstall request.";
      setDeviceInstalledSoftwareError(message);
    } finally {
      setUninstallingSoftwareId("");
    }
  };

  const approveInstalledSoftware = async (software) => {
    if (!deviceInstalledSoftwareDevice) return;
    if (!window.confirm(`Approve "${software.name}"?\n\nIt will be added to the Approved Software list.`)) return;

    setApprovingSoftwareId(software._id);
    setDeviceInstalledSoftwareError("");
    try {
      await api.post("devices/approved-software", {
        name: software.name,
        description: "Approved from device inventory"
      });
      await Promise.all([
        openDeviceInstalledSoftware(deviceInstalledSoftwareDevice),
        fetchDevices()
      ]);
    } catch (error) {
      console.error("Approve installed software error:", error);
      setDeviceInstalledSoftwareError(error.response?.data?.message || "Unable to approve this software.");
    } finally {
      setApprovingSoftwareId("");
    }
  };

  const openDeviceInstalledSoftware = async (device) => {
    setDeviceInstalledSoftwareDevice(device);
    setDeviceInstalledSoftware([]);
    setDeviceInstalledSoftwareError("");
    setDeviceInstalledSoftwareLoading(true);
    try {
      const response = await api.get(`devices/${encodeURIComponent(device.deviceId)}/installed-software`);
      setDeviceInstalledSoftwareDevice(response.data.device || device);
      setDeviceInstalledSoftware(response.data.data || []);
    } catch (error) {
      console.error("Fetch device installed software error:", error);
      setDeviceInstalledSoftwareError(error.response?.data?.message || "Unable to load installed software for this device.");
    } finally {
      setDeviceInstalledSoftwareLoading(false);
    }
  };

  const loadApprovedSoftware = async () => {
    setApprovedSoftwareLoading(true);
    setApprovedSoftwareError("");
    try {
      const response = await api.get("devices/approved-software");
      setApprovedSoftware(response.data.data || []);
    } catch (error) {
      console.error("Fetch approved software error:", error);
      setApprovedSoftwareError(error.response?.data?.message || "Unable to load approved software.");
    } finally {
      setApprovedSoftwareLoading(false);
    }
  };

  const openApprovedSoftware = async () => {
    setShowDropdown(false);
    setEditingApprovedSoftware(null);
    setShowApprovedSoftware(true);
    await loadApprovedSoftware();
  };

  const saveApprovedSoftware = async () => {
    if (!editingApprovedSoftware) return;
    setSavingApprovedSoftware(true);
    setApprovedSoftwareError("");
    try {
      if (editingApprovedSoftware._id) await api.patch(`devices/approved-software/${editingApprovedSoftware._id}`, editingApprovedSoftware);
      else await api.post("devices/approved-software", editingApprovedSoftware);
      setEditingApprovedSoftware(null);
      await loadApprovedSoftware();
      await fetchDevices();
    } catch (error) {
      console.error("Save approved software error:", error);
      setApprovedSoftwareError(error.response?.data?.message || "Unable to save approved software.");
    } finally {
      setSavingApprovedSoftware(false);
    }
  };

  const deleteApprovedSoftware = async (software) => {
    if (!window.confirm(`Delete approved software "${software.name}"?`)) return;
    setApprovedSoftwareError("");
    try {
      await api.delete(`devices/approved-software/${software._id}`);
      await loadApprovedSoftware();
      await fetchDevices();
    } catch (error) {
      console.error("Delete approved software error:", error);
      setApprovedSoftwareError(error.response?.data?.message || "Unable to delete approved software.");
    }
  };

  const openOperatorPerformanceReport = () => {
    setShowDropdown(false);
    setShowOperatorPerformanceReport(true);
  };

  useEffect(() => {
    if (!showManageHolidays) return;
    const controller = new AbortController();
    setHolidayStatusLoading(true);
    setHolidayStatusError("");
    setHolidayRecords([]);
    if (!holidayFromDate || !holidayToDate || holidayFromDate > holidayToDate) {
      setHolidayStatusError("Choose a valid date range to view holiday status.");
      setHolidayStatusLoading(false);
      return () => controller.abort();
    }
    api.get("devices/holidays", { params: { fromDate: holidayFromDate, toDate: holidayToDate }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setHolidayRecords(data.data || []); })
      .catch(error => { if (!controller.signal.aborted) setHolidayStatusError(error.response?.data?.message || "Unable to load holiday status."); })
      .finally(() => { if (!controller.signal.aborted) setHolidayStatusLoading(false); });
    return () => controller.abort();
  }, [showManageHolidays, holidayFromDate, holidayToDate, holidayRefresh]);

  const holidayStatusCell = (deviceId) => {
    if (holidayStatusLoading) return "Loading...";
    if (holidayStatusError) return "Status unavailable";
    const ranges = holidayRecords.filter(item => item.deviceId === deviceId);
    if (!ranges.length) return <span style={{ color: "#64748b" }}>Not marked as holiday</span>;
    return <div><strong style={{ color: "#15803d" }}>Marked as holiday</strong>
      {ranges.map(item => <small key={item._id} style={{ display: "block" }}>{item.fromDate} to {item.toDate}</small>)}
    </div>;
  };

  const openManageHolidays = () => {
    setHolidaySearch("");
    const today = getTodayForDateInput();
    setShowDropdown(false);
    setHolidayFromDate(today);
    setHolidayToDate(today);
    setHolidayDeviceIds([]);
    setHolidayError("");
    setHolidaySuccess("");
    setHolidayStatusLoading(true);
    setShowManageHolidays(true);
  };

  const toggleHolidayDevice = (deviceId) => {
    setHolidayDeviceIds((selected) => selected.includes(deviceId)
      ? selected.filter((id) => id !== deviceId)
      : [...selected, deviceId]);
  };

  const filteredHolidayDevices = devices.filter(device => device.isActive !== false).filter(device =>
    [device.operatorName, device.stationId].some(value =>
      String(value ?? "").toLowerCase().includes(holidaySearch.trim().toLowerCase())));
  const visibleHolidayDeviceIds = filteredHolidayDevices.map(device => device.deviceId).filter(Boolean);
  const allVisibleHolidayDevicesSelected = visibleHolidayDeviceIds.length > 0 &&
    visibleHolidayDeviceIds.every(id => holidayDeviceIds.includes(id));

  const toggleAllHolidayDevices = () => {
    const availableDeviceIds = visibleHolidayDeviceIds;
    setHolidayDeviceIds(selected => availableDeviceIds.every(id => selected.includes(id))
      ? selected.filter(id => !availableDeviceIds.includes(id))
      : [...new Set([...selected, ...availableDeviceIds])]);
  };

  useEffect(() => {
    const inactiveIds = new Set(devices.filter(device => device.isActive === false).map(device => device.deviceId));
    setHolidayDeviceIds(selected => selected.filter(id => !inactiveIds.has(id)));
    setSelectedAutoLockDeviceIds(selected => selected.filter(id => !inactiveIds.has(id)));
  }, [devices]);

  const saveDeviceHolidays = async () => {
    if (!holidayDeviceIds.length) {
      setHolidayError("Select at least one device.");
      return;
    }
    if (!holidayFromDate || !holidayToDate || holidayFromDate > holidayToDate) {
      setHolidayError("Choose a valid From date and To date.");
      return;
    }
    try {
      setSavingHolidays(true);
      setHolidayError("");
      setHolidaySuccess("");
      const response = await api.post("devices/holidays", {
        deviceIds: holidayDeviceIds,
        fromDate: holidayFromDate,
        toDate: holidayToDate,
      });
      setHolidaySuccess(response.data?.message || "Holiday saved successfully.");
      setHolidayStatusLoading(true);
      setHolidayRefresh(value => value + 1);
      if (autoLockCandidates.some(item=>item.reportDate>=holidayFromDate && item.reportDate<=holidayToDate)) {
        const savedIds = new Set(holidayDeviceIds);
        setAutoLockCandidates(items => items.filter(item => !(savedIds.has(item.deviceId) && item.reportDate>=holidayFromDate && item.reportDate<=holidayToDate)));
        setSelectedAutoLockDeviceIds([]);
      }
      setHolidayDeviceIds([]);
    } catch (error) {
      setHolidayError(error.response?.data?.message || "Unable to save the holiday.");
    } finally {
      setSavingHolidays(false);
    }
  };

  const loadAutoLockCandidates = async (reportDate = "", toDate = reportDate, reportMode = lockReasonReport) => {
    setAutoLockCandidates([]);
    setSelectedAutoLockDeviceIds([]);
    setAutoLockLoadedDate("");
    setAutoLockLoading(true);
    setAutoLockError("");
    setAutoLockSuccess("");
    try {
      const todayIST=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      const response = await api.get("devices/auto-lock-management", { params: reportMode ? { fromDate:reportDate||todayIST,toDate:toDate||reportDate||todayIST,excludeSundays:true } : (reportDate ? {reportDate} : {}) });
      const loadedDate=response.data?.fromDate||response.data?.reportDate||reportDate;
      const loadedTo=response.data?.toDate||loadedDate;
      const candidates=withDeletedLabel(response.data?.data||[]).filter(item=>!item.isHoliday).map(item=>({...item,reportDate:item.reportDate||loadedDate}));
      setAutoLockCandidates(candidates);
      setAutoLockReportDate(loadedDate);setAutoLockToDate(loadedTo);
      setAutoLockLoadedDate(loadedDate);setAutoLockLoadedToDate(loadedTo);
      setSelectedAutoLockDeviceIds([]);
    } catch (error) {
      setAutoLockError(error.response?.data?.message || "Unable to load automatic lock details.");
    } finally {
      setAutoLockLoading(false);
    }
  };

  const openManageAutoLock = () => {
    setLockReasonReport(false);
    setShowDropdown(false);
    setAutoLockSearch("");setAutoLockStatus("all");setAutoLockManager('');
    setShowManageAutoLock(true);
    loadAutoLockCandidates("","",false);
  };

  const openLockReasonReport = () => {
    setLockReasonReport(true);setShowDropdown(false);setAutoLockSearch('');setAutoLockStatus('all');setAutoLockManager('');setShowManageAutoLock(true);loadAutoLockCandidates('','',true);
  };

  const toggleAutoLockDevice = (deviceId) => {
    setSelectedAutoLockDeviceIds((selected) => selected.includes(deviceId)
      ? selected.filter((id) => id !== deviceId)
      : [...selected, deviceId]);
  };

  const disableSelectedAutoLocks = async () => {
    if (!selectedAutoLockDeviceIds.length) {
      setAutoLockError("Select at least one operator.");
      return;
    }
    if (!window.confirm(`Disable automatic lock for ${selectedAutoLockDeviceIds.length} selected device/report-date row(s) ${lockReasonReport ? "for report dates " + autoLockLoadedDate + " to " + autoLockLoadedToDate : "on report date " + autoLockLoadedDate}?`)) return;
    setAutoLockSaving(true);
    setAutoLockError("");
    setAutoLockSuccess("");
    try {
      const selected=autoLockCandidates.filter(item=>selectedAutoLockDeviceIds.includes(autoLockKey(item))&&!item.isAutoLockDisabled);
      for(const day of [...new Set(selected.map(item=>item.reportDate))]){
        const ids=selected.filter(item=>item.reportDate===day).map(item=>item.deviceId);
        for(let i=0;i<ids.length;i+=350)await api.post('devices/auto-lock-management/disable',{reportDate:day,deviceIds:ids.slice(i,i+350)});
      }
      await loadAutoLockCandidates(autoLockLoadedDate,autoLockLoadedToDate);
      setAutoLockSuccess('Automatic lock disabled for the selected device/date rows.');
    } catch (error) {
      setAutoLockError(error.response?.data?.message || "Unable to disable automatic lock.");
    } finally {
      setAutoLockSaving(false);
    }
  };

  const openMisReportData = async (report) => {
    setSelectedMisReport(report);
    setMisRecords([]);
    setMisRecordsError("");
    setMisRecordsLoading(true);

    try {
      const response = await api.get(`devices/reports/${report._id}/enrolment-records`);
      setMisRecords(response.data.data || []);
    } catch (error) {
      console.error("Fetch MIS report data error:", error);
      setMisRecordsError(error.response?.data?.message || "Unable to load MIS report data.");
    } finally {
      setMisRecordsLoading(false);
    }
  };

  const displayValue = (value) => value === null || value === undefined || value === "" ? "-" : value;
  const displayUsbSerialNumber = (value) => (
    typeof value === "string" && value.includes("&") ? "-" : displayValue(value)
  );
  const displayUsbDeviceName = (usbDevice) => {
    const name = usbDevice?.name || usbDevice?.description || "";
    const normalizedName = name.toLowerCase();

    if (normalizedName.includes("mtp") || normalizedName.includes("portable device")) {
      return `Mobile phone — ${name}`;
    }

    if (normalizedName.includes("usb input device")) {
      // Windows calls many HID peripherals "USB Input Device". It can be a
      // mouse or keyboard, so retain the Windows name instead of guessing.
      return `Mouse / keyboard — ${name}`;
    }

    return name;
  };

  const misTotals = useMemo(() => {
    const totalFields = [
      "total",
      "newEnrolments",
      "mbuAge5To7And15To17",
      "mbuAge7To15AndAbove17",
      "demographicUpdate",
      "biometricUpdate",
      "totalCollectionFromResident"
    ];

    return misRecords.reduce((totals, record) => {
      totalFields.forEach((field) => {
        const value = Number(record[field]);
        if (Number.isFinite(value)) totals[field] += value;
      });
      return totals;
    }, Object.fromEntries(totalFields.map((field) => [field, 0])));
  }, [misRecords]);

  const downloadMisReportExcel = async () => {
    if (!misRecords.length) {
      alert("Search for MIS report data before downloading Excel.");
      return;
    }

    const headers = [
      "Sl#", "Date", "Station ID", "Operator ID", "Operator Name",
      "District", "Block/ULB/ICDS", "Station Type", "Operator Type",
      "Total", "New", "MBU 5-7 & 15-17", "MBU 7-15 & Above 17",
      "Demographic Update", "Biometric Update", "Total Collection"
    ];
    const reportRows = misRecords.map((record, index) => [
      index + 1,
      displayValue(record.reportDate),
      displayValue(record.stationId),
      displayValue(record.operatorId),
      displayValue(record.operatorName),
      displayValue(record.district),
      displayValue(record.blockUlbIcdsName),
      displayValue(record.stationType),
      displayValue(record.operatorType),
      displayValue(record.total),
      displayValue(record.newEnrolments),
      displayValue(record.mbuAge5To7And15To17),
      displayValue(record.mbuAge7To15AndAbove17),
      displayValue(record.demographicUpdate),
      displayValue(record.biometricUpdate),
      displayValue(record.totalCollectionFromResident)
    ]);

    try {
      const { downloadMisWorkbook } = await import('./misExcelExport.js');
      await downloadMisWorkbook(headers, reportRows,
        ["", "", "", "", "", "", "", "", "Cumulative Total", misTotals.total, misTotals.newEnrolments, misTotals.mbuAge5To7And15To17, misTotals.mbuAge7To15AndAbove17, misTotals.demographicUpdate, misTotals.biometricUpdate, misTotals.totalCollectionFromResident],
        misFromDate, misToDate);
    } catch {
      alert("Unable to download the Excel report. Please try again.");
    }
  };

  const visibleReports = useMemo(() => reports.filter((report) => {
    if (report.reportType) return report.reportType === reportTab;
    return reportTab === "excel"
      ? report.fileName?.toLowerCase().endsWith(".xlsx")
      : report.fileName?.toLowerCase().endsWith(".zip");
  }), [reports, reportTab]);

  const fetchCoordinators = async () => {
    try {
      const res = await api.get('auth/users/dist-coordinators');
      setCoordinators(res.data.data || []);
    } catch (error) {
      console.error("Fetch coordinators error:", error);
    }
  };

  const handleCoordinatorFormChange = (e) => {
    const { name, value } = e.target;
    setCoordinatorForm((prev) => ({ ...prev, [name]: value }));
  };

  const openAddCoordinatorModal = () => {
    setCoordinatorForm({ name: "", email: "", password: "", districtName: "" });
    setShowAddCoordinator(true);
    setShowDropdown(false); // close the admin dropdown when modal opens
  };

  const closeAddCoordinatorModal = () => {
    setShowAddCoordinator(false);
  };

  const openDeviceRegistrationModal = () => {
    setDeviceRegistrationForm({ deviceId: "", laptopName: "" });
    setDeviceRegistrationError("");
    setShowDeviceRegistration(true);
    setShowDropdown(false);
  };

  const closeDeviceRegistrationModal = () => {
    if (!registeringDevice) setShowDeviceRegistration(false);
  };

  const openInstallerUploadModal = () => {
    setInstallerFile(null);
    setInstallerVersion("");
    setInstallerUploadError("");
    setInstallerUploadSuccess("");
    setInstallerUploadProgress(0);
    setShowInstallerUpload(true);
    setShowDropdown(false);
  };

  const closeInstallerUploadModal = () => {
    if (!uploadingInstaller) setShowInstallerUpload(false);
  };

  const openMasterFileUploadModal = () => {
    setMasterFile(null);
    setMasterFileUploadError("");
    setMasterFileUploadSuccess("");
    setShowMasterFileUpload(true);
    setShowDropdown(false);
  };

  const closeMasterFileUploadModal = () => {
    if (!uploadingMasterFile) setShowMasterFileUpload(false);
  };

  const uploadMasterFile = async () => {
    if (!masterFile) {
      setMasterFileUploadError("Select an Excel .xlsx or .xls file first.");
      return;
    }
    const formData = new FormData();
    formData.append("file", masterFile);
    setUploadingMasterFile(true);
    setMasterFileUploadError("");
    setMasterFileUploadSuccess("");
    try {
      const response = await api.post("devices/master/predeviceinfos", formData);
      const data = response.data?.data || {};
      setMasterFileUploadSuccess(`Processed ${data.processed || 0}: ${data.inserted || 0} added, ${data.updated || 0} updated, ${data.unchanged || 0} unchanged.`);
      setMasterFile(null);
    } catch (error) {
      setMasterFileUploadError(error.response?.data?.message || "Unable to import the master file.");
    } finally {
      setUploadingMasterFile(false);
    }
  };

  const uploadInstaller = async () => {
    if (!installerFile) {
      setInstallerUploadError("Select an MSI installer file first.");
      return;
    }

    if (!/^\d+\.\d+\.\d+$/.test(installerVersion.trim())) {
      setInstallerUploadError("Enter the installer version in the format 1.0.27.");
      return;
    }

    const formData = new FormData();
    formData.append("version", installerVersion.trim());
    formData.append("file", installerFile);
    setInstallerUploadError("");
    setInstallerUploadSuccess("");
    setInstallerUploadProgress(0);
    setUploadingInstaller(true);
    try {
      const response = await api.post("devices/updates", formData, {
        timeout: 20 * 60 * 1000,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setInstallerUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        }
      });
      setInstallerUploadSuccess(response.data.message || "Installer uploaded successfully.");
      setInstallerFile(null);
    } catch (error) {
      console.error("Installer upload error:", error);
      const status = error.response?.status ? ` (HTTP ${error.response.status})` : "";
      const details = error.response?.data?.message || error.message || "Unable to upload the installer.";
      setInstallerUploadError(`${details}${status}`);
    } finally {
      setUploadingInstaller(false);
    }
  };

  const registerDeviceManually = async () => {
    const deviceId = deviceRegistrationForm.deviceId.trim();
    const laptopName = deviceRegistrationForm.laptopName.trim();
    if (!deviceId || !laptopName) {
      setDeviceRegistrationError("Device ID and laptop name are required.");
      return;
    }

    try {
      setRegisteringDevice(true);
      setDeviceRegistrationError("");
      // The existing app registration endpoint expects these legacy field names.
      // Supply the computer name in both fields so it displays correctly for
      // manually created records as well as app-created records.
      await api.post("devices/register", {
        deviceId,
        laptopName,
        userName: laptopName,
        status: "false",
      });
      await fetchDevices();
      setShowDeviceRegistration(false);
      alert("Device registered successfully.");
    } catch (error) {
      setDeviceRegistrationError(error.response?.data?.message || "Unable to register the device.");
    } finally {
      setRegisteringDevice(false);
    }
  };

  const handleAddCoordinator = async () => {
    const { name, email, password, districtName } = coordinatorForm;

    if (!name || !email || !password ) {
      alert("Please fill in all fields");
      return;
    }

    try {
      setSavingCoordinator(true);

      await api.post('auth/users/dist-coordinator', coordinatorForm);

      alert("District Manager added successfully");
      closeAddCoordinatorModal();
    } catch (error) {
      console.error("Add dist coordinator error:", error);
      alert(
        error.response?.data?.message || "Unable to add district manager"
      );
    } finally {
      setSavingCoordinator(false);
    }
  };

  // Edit modal state
  const [editingDevice, setEditingDevice] = useState(null); // holds the device being edited
  const [editForm, setEditForm] = useState({
    computerName: "",
    stationId: "",
    operatorId: "",
    operatorName: "",
    distCoordinatorName: "",
    districtName: "",
    block: "",
    coordinatorEmail: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [masterLookupLoading, setMasterLookupLoading] = useState(false);
  const [masterLookupMessage, setMasterLookupMessage] = useState("");

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const res = await api.get('devices');
      setDevices(res.data.data || []);
      setMaxDeviceAllowed(res.data.maxDeviceAllowed || MAX_DEVICE_ALLOWED);
    } catch (error) {
      console.error("Fetch devices error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    if (api.defaults?.headers?.common?.Authorization) {
      delete api.defaults.headers.common.Authorization;
    }

    navigate("/");
  };

  const loadMisReportData = async (fromDate = misFromDate, toDate = misToDate, coordinatorEmail = misCoordinatorEmail) => {
    if (!fromDate || !toDate) {
      setMisRecordsError("Choose both From and To dates.");
      return;
    }

    setMisRecords([]);
    setMisRecordsError("");
    setMisRecordsLoading(true);
    try {
      const response = await api.get("devices/reports/enrolment-records", {
        params: {
          fromDate,
          toDate,
          operatorId: misOperatorId.trim(),
          operatorName: misOperatorName.trim(),
          coordinatorEmail,
        },
      });
      setMisRecords(response.data.data || []);
    } catch (error) {
      console.error("Fetch MIS report range error:", error);
      setMisRecordsError(error.response?.data?.message || "Unable to load MIS report data.");
    } finally {
      setMisRecordsLoading(false);
    }
  };



  const loadTodayUsbDevices = async () => {
    setUsbTodayRecords([]);
    setUsbTodayDate("");
    setUsbTodayError("");
    setShowUsbTodayModal(true);
    setUsbTodayLoading(true);
    try {
      const response = await api.get("devices/usb-devices");
      setUsbTodayRecords(response.data.data?.records || []);
    } catch (error) {
      console.error("Fetch today's USB devices error:", error);
      setUsbTodayError(error.response?.data?.message || "Unable to load connected USB devices.");
    } finally {
      setUsbTodayLoading(false);
    }
  };

  const handleDeleteDevice = async (device) => {
    const deviceName = device.laptopName || device.deviceId || "this device";
    if (!window.confirm(`Delete ${deviceName}? This removes it from the device list. Its reports up to today stay available.`)) {
      return;
    }

    try {
      setDeletingDeviceId(device._id);
      await api.delete(`devices/${device._id}`);
      setDevices((currentDevices) =>
        currentDevices.filter((currentDevice) => currentDevice._id !== device._id)
      );
    } catch (error) {
      console.error("Delete device error:", error);
      alert(error.response?.data?.message || "Unable to delete the device.");
    } finally {
      setDeletingDeviceId(null);
    }
  };
  const handleCoordinatorSelect = (e) => {
    const selectedEmail = e.target.value;

    const selectedCoordinator = coordinators.find(
      (c) => c.email === selectedEmail
    );

    setEditForm((prev) => ({
      ...prev,
      coordinatorEmail: selectedEmail,
      distCoordinatorName: selectedCoordinator?.name || "",
      districtName: selectedCoordinator?.districtName || prev.districtName,
    }));
  };
  useEffect(() => {
    fetchDevices();
    fetchCoordinators();
  }, []);

  const updateDeviceLockStatus = async (device, newLockStatus, reason = "") => {
    try {
      setUpdatingId(device._id);

      const response = await api.patch(
        `devices/${device.deviceId}/status`,
        { lock: newLockStatus, reason }
      );

      const result = response.data;

      setDevices((prevDevices) =>
        prevDevices.map((item) =>
          item._id === device._id
            ? { ...item, lock: newLockStatus, status:newLockStatus, paymentPendingLock:newLockStatus && /^payment pending(?:\s*-|$)/i.test(reason.trim()) }
            : item
        )
      );

      console.log("Device updated:", result);
      return true;
    } catch (error) {
      console.error("Update device error:", error);
      const errorMessage = error.response?.data?.message || "Unable to update device lock status";
      if (newLockStatus) {
        setLockReasonError(errorMessage);
      } else {
        alert(errorMessage);
      }
      return false;
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggle = (device) => {
    setLockReasonDevice(device);
    setLockReasonAction(device.lock ? "unlock" : "lock");
    setLockReason("");
    setLockPaymentAmount("");
    setUnlockIssue("");
    setLockReasonError("");
  };

  const confirmLockDevice = async () => {
    if (!lockReasonDevice) return;
    let reason = lockReason.trim();
    if (!reason) {
      setLockReasonError(`Please select the reason for ${lockReasonAction}ing this device.`);
      return;
    }
    if (lockReasonAction === "lock" && reason === "Payment pending") {
      const amount = lockPaymentAmount.trim();
      if (!amount) {
        setLockReasonError("Enter the pending payment amount.");
        return;
      }
      reason = `Payment pending - Amount: ${amount}`;
    }
    if (lockReasonAction === "unlock" && reason === "Payment clear") {
      const amount = lockPaymentAmount.trim();
      if (!amount) {
        setLockReasonError("Enter the cleared payment amount.");
        return;
      }
      reason = `Payment clear - Amount: ${amount}`;
    }
    if (lockReasonAction === "unlock" && reason === "Issue Resolved") {
      const issue = unlockIssue.trim();
      if (!issue) {
        setLockReasonError("Enter the resolved issue.");
        return;
      }
      reason = `Issue Resolved - ${issue}`;
    }

    const device = lockReasonDevice;
    const updated = await updateDeviceLockStatus(device, lockReasonAction === "lock", reason);
    if (updated) {
      setLockReasonDevice(null);
      setLockReasonAction("lock");
      setLockReason("");
      setLockPaymentAmount("");
      setUnlockIssue("");
      setLockReasonError("");
    }
  };

  const closeLockReasonModal = () => {
    if (updatingId !== lockReasonDevice?._id) {
      setLockReasonDevice(null);
      setLockReasonAction("lock");
      setLockReason("");
      setLockPaymentAmount("");
      setUnlockIssue("");
      setLockReasonError("");
    }
  };

  const openLockHistory = () => { setShowDropdown(false); setShowLockHistory(true); };

  // Open edit modal, pre-fill form with existing values
  const openEditModal = (device) => {
    setEditingDevice(device);
    setMasterLookupLoading(false);
    setMasterLookupMessage("");
    setEditForm({
      computerName: String(device.laptopName || device.userName || "").trim().replace(/\$+$/, ""),
      stationId: device.stationId || "",
      operatorId: device.operatorId || "",
      operatorName: device.operatorName || "",
      distCoordinatorName: device.distCoordinatorName || "",
      districtName: device.districtName || "",
      block: device.block || "",
      coordinatorEmail: device.coordinatorEmail || device.distCoordinatorMail || "", // NEW
    });
  };

  const closeEditModal = () => {
    setEditingDevice(null);
  };

  const handleEditFormChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleStationIdBlur = async () => {
    const stationId = String(editForm.stationId || "").trim();
    const existingStationId = String(editingDevice?.stationId || "").trim();
    if (!stationId || stationId === existingStationId) return;

    setMasterLookupLoading(true);
    setMasterLookupMessage("");
    try {
      const response = await api.get(`devices/master/predeviceinfos/${encodeURIComponent(stationId)}`);
      const master = response.data?.data;
      if (!master) return;
      setEditForm((previous) => ({
        ...previous,
        stationId: master.stationId || stationId,
        operatorId: master.operatorId || "",
        operatorName: master.operatorName || "",
        districtName: master.districtName || "",
        block: master.block || "",
        ...(isDistrictCoordinator ? {} : {
          coordinatorEmail: master.distCoordinatorEmail || "",
          distCoordinatorName: master.distCoordinatorName || "",
        }),
      }));
      setMasterLookupMessage("Operator and location details were filled from the master file.");
    } catch (error) {
      if (error.response?.status === 404) {
        setMasterLookupMessage("No master record was found. You can enter the details manually.");
      } else {
        setMasterLookupMessage(error.response?.data?.message || "Unable to look up the Station ID.");
      }
    } finally {
      setMasterLookupLoading(false);
    }
  };

  const handleEditSave = async () => {
    if (!editingDevice) return;

    try {
      setSavingEdit(true);

      const response = await api.patch(
        `devices/${editingDevice.deviceId}`,
        editForm
      );

      const result = response.data;

      setDevices((prevDevices) =>
        prevDevices.map((item) =>
          item._id === editingDevice._id
            ? { ...item, ...(result.data || {}) }
            : item
        )
      );

      console.log("Device details updated:", result);
      closeEditModal();
    } catch (error) {
      console.error("Update device details error:", error);
      if(error.response?.data?.code==='DEVICE_REPLACEMENT_REQUIRED' && ['admin','superAdmin','topAdmin'].includes(role)) setReplacementRequest(error.response.data);
      else alert(error.response?.data?.message || "Unable to update device details");
    } finally {
      setSavingEdit(false);
    }
  };

  const filteredDevices = useMemo(() => {
    const searchValue = search.toLowerCase();

    return devices.filter((device) => {
      const matchesSearch = (
        device.laptopName?.toLowerCase().includes(searchValue) ||
        device.deviceId?.toLowerCase().includes(searchValue) ||
        device.userName?.toLowerCase().includes(searchValue) ||
        device.stationId?.toLowerCase().includes(searchValue) ||
        device.status?.toLowerCase().includes(searchValue) ||
        device.operatorId?.toLowerCase().includes(searchValue) ||
        device.operatorName?.toLowerCase().includes(searchValue) ||
        device.districtName?.toLowerCase().includes(searchValue) ||
        device.block?.toLowerCase().includes(searchValue)
      );

      if (!matchesSearch) return false;

      const isLocked = device.lock === true || String(device.status).toLowerCase() === "true";
      if (deviceFilter === "locked") return isLocked;
      if (deviceFilter === "unlocked") return !isLocked;
      if (deviceFilter === "online") return device.connectionStatus === "online";
      if (deviceFilter === "offline") return device.connectionStatus !== "online";
      if (deviceFilter === "active") return device.isActive !== false;
      if (deviceFilter === "inactive") return device.isActive === false;
      if (deviceFilter === "coordinator-assigned") {
        return Boolean(device.coordinatorEmail || device.distCoordinatorMail || device.distCoordinatorName);
      }
      if (deviceFilter.startsWith("coordinator:")) {
        const selectedCoordinator = deviceFilter.substring("coordinator:".length);
        return (
          device.coordinatorEmail === selectedCoordinator ||
          device.distCoordinatorMail === selectedCoordinator ||
          device.distCoordinatorName === selectedCoordinator
        );
      }

      return true;
    });
  }, [devices, search, deviceFilter]);

  const autoLockManagers=[...new Set(autoLockCandidates.map(item=>item.distCoordinatorName||'Unassigned'))].sort((a,b)=>a.localeCompare(b));
  const filteredAutoLockCandidates = autoLockCandidates.filter(item=>isDistrictCoordinator||!autoLockManager||(item.distCoordinatorName||'Unassigned')===autoLockManager).filter(item => autoLockStatus === "all" || (autoLockStatus === "disabled" ? item.isAutoLockDisabled : !item.isAutoLockDisabled)).filter(item =>
    !devices.some(device => device.deviceId === item.deviceId && device.isActive === false)).filter(item =>
    [item.operatorName, item.operatorId].some(value =>
      String(value || "").toLowerCase().includes(autoLockSearch.trim().toLowerCase()))).sort((a,b)=>String(a.distCoordinatorName||'Unassigned').localeCompare(String(b.distCoordinatorName||'Unassigned'))||String(a.operatorName||'').localeCompare(String(b.operatorName||''))||String(a.operatorId).localeCompare(String(b.operatorId))||String(a.reportDate).localeCompare(String(b.reportDate))||String(a.deviceId).localeCompare(String(b.deviceId)));

  const downloadAutoLockExcel = async () => {
    if (autoLockLoading || autoLockSaving || autoLockExporting || !filteredAutoLockCandidates.length || (autoLockReportDate !== autoLockLoadedDate || autoLockToDate !== autoLockLoadedToDate)) return;
    setAutoLockExporting(true);
    try {
      const { autoLockExportOptions, downloadManagementWorkbook } = await import('./managementExcelExport.js');
      const options=autoLockExportOptions(filteredAutoLockCandidates, lockReasonReport ? autoLockLoadedDate+' to '+autoLockLoadedToDate : autoLockLoadedDate, autoLockSearch);
      if(lockReasonReport){options.title='LockReason Report';options.columns=options.columns.filter((_,index)=>index!==6);options.rows=options.rows.map(row=>row.filter((_,index)=>index!==6));}
      else {options.subtitle=options.subtitle.replace('Report dates:','Report date:');options.columns=options.columns.slice(0,7);options.rows=options.rows.map(row=>row.slice(0,7));}
      await downloadManagementWorkbook(options, (lockReasonReport?'LockReason-Report_':'Manage-Auto-Lock_') + autoLockLoadedDate + '.xlsx');
    } catch { setAutoLockError("Unable to download Excel. Please try again."); }
    finally { setAutoLockExporting(false); }
  };

  const selectedFilteredDeviceIds = filteredDevices
    .map((device) => device.deviceId)
    .filter(Boolean);
  const allFilteredDevicesSelected = selectedFilteredDeviceIds.length > 0 &&
    selectedFilteredDeviceIds.every((deviceId) => selectedDeviceIds.includes(deviceId));
  const hasInactiveSelectedDevice = devices.some((device) =>
    selectedDeviceIds.includes(device.deviceId) && device.isActive === false
  );
  const selectedLockedDeviceIds = devices
    .filter((device) => selectedDeviceIds.includes(device.deviceId) &&
      (device.lock === true || String(device.status).toLowerCase() === "true"))
    .map((device) => device.deviceId);

  const toggleDeviceSelection = (deviceId) => {
    setSelectedDeviceIds((previous) => previous.includes(deviceId)
      ? previous.filter((id) => id !== deviceId)
      : [...previous, deviceId]);
  };

  const toggleAllFilteredDevices = () => {
    setSelectedDeviceIds((previous) => {
      if (allFilteredDevicesSelected) {
        return previous.filter((id) => !selectedFilteredDeviceIds.includes(id));
      }
      return [...new Set([...previous, ...selectedFilteredDeviceIds])];
    });
  };

  const updateSelectedDeviceStatus = async (isActive) => {
    if (!selectedDeviceIds.length || updatingSelectedDeviceStatus) return;
    const action = isActive ? "enable" : "disable";
    if (!window.confirm(`${action === "disable" ? "Disable" : "Enable"} ${selectedDeviceIds.length} selected device(s)?`)) return;

    try {
      setUpdatingSelectedDeviceStatus(true);
      await api.patch("devices/active-status/bulk", { deviceIds: selectedDeviceIds, isActive });
      setDevices((previous) => previous.map((device) => selectedDeviceIds.includes(device.deviceId)
        ? { ...device, isActive, ...(isActive ? {} : { lock: false, status: "false" }) }
        : device));
      setSelectedDeviceIds([]);
    } catch (error) {
      alert(error.response?.data?.message || `Unable to ${action} selected devices.`);
    } finally {
      setUpdatingSelectedDeviceStatus(false);
    }
  };

  const unlockSelectedDevices = async () => {
    if (!selectedLockedDeviceIds.length || updatingSelectedDeviceStatus) return;
    if (!window.confirm(`Unlock ${selectedLockedDeviceIds.length} selected locked device(s)?`)) return;

    try {
      setUpdatingSelectedDeviceStatus(true);
      await api.patch("devices/lock-status/bulk", {
        deviceIds: selectedLockedDeviceIds,
        lock: false,
        reason: "Bulk unlock"
      });
      const unlockedIds = new Set(selectedLockedDeviceIds);
      setDevices((previous) => previous.map((device) => unlockedIds.has(device.deviceId)
        ? { ...device, lock: false, status: false }
        : device));
      setSelectedDeviceIds((previous) => previous.filter((deviceId) => !unlockedIds.has(deviceId)));
    } catch (error) {
      alert(error.response?.data?.message || "Unable to unlock the selected devices.");
    } finally {
      setUpdatingSelectedDeviceStatus(false);
    }
  };

  const totalDevices = devices.length;

  const lockedDevices = devices.filter((device) => device.lock === true).length;
  const unlockedDevices = devices.filter((device) => device.lock !== true).length;
  const onlineDevices = devices.filter(
    (device) => device.connectionStatus === "online"
  ).length;

  const formatLastSeen = (lastSeen) => {
    if (!lastSeen) return "Never";
    const date = new Date(lastSeen);
    return Number.isNaN(date.getTime()) ? "Never" : date.toLocaleString();
  };

  return (
    <div className="dashboard">
      {replacementRequest&&<ReplaceDeviceRegistration request={replacementRequest} onClose={()=>setReplacementRequest(null)} onDone={result=>{setDevices(items=>items.filter(item=>item.deviceId!==result.replacedDeviceId).map(item=>item.deviceId===result.data.deviceId?{...item,...result.data}:item));setReplacementRequest(null);closeEditModal();}}/>}

      {/* Header */}
      <div
        className="dashboard-header"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", position: "relative" }}
      >
        <div style={{ textAlign: "center", flex: 1 }}>
          <h1>Device Dashboard</h1>
          <p>Manage and monitor registered laptops</p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div style={{ fontWeight: 600, whiteSpace: "nowrap", color: "#1e3a5f" }}>
              Devices: {totalDevices} / {maxDeviceAllowed}
            </div>

            {role === "superAdmin" && (
              <button onClick={openUserList} id="userListId" type="button" style={{ padding: "10px 14px", display:'none' }}>
                👥 User List
              </button>
            )}

            {!isMisAdmin && <div ref={menuRef} className="admin-menu" style={{ position: "relative" }}>
              <div
                className="admin"
                onClick={() => setShowDropdown((prev) => !prev)}
                style={{ cursor: "pointer" }}
              >
                Menu ▾
              </div>

            {showDropdown && (
              <div
              className="admin-dropdown"
              style={{
                position: "absolute",
                right: 0,
                top: "100%",
                background: "#fff",
                border: "1px solid #ddd",
                borderRadius: "6px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                minWidth: "240px",
                zIndex: 10,
              }}
            >
              {['admin', 'superAdmin'].includes(role) && <button
                onClick={() => { setShowDropdown(false); setShowUninstallList(true); }}
                style={{ width: '100%', padding: '10px 14px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', borderBottom: '1px solid #eee' }}>
                Uninstall List
              </button>}
              <button
                onClick={openAddCoordinatorModal}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  borderBottom: "1px solid #eee",
                  display: isDistrictCoordinator ? 'none' :'block'
                }}
              >
                ➕ Add Dist Manager
              </button>
              <button onClick={()=>{setShowDropdown(false);setShowTotalData(true);}} style={{width:'100%',padding:'10px 14px',textAlign:'left',background:'none',border:'none',borderBottom:'1px solid #eee',cursor:'pointer'}}>Operator Total Data</button>
              {role === "superAdmin" && <button onClick={()=>{setShowDropdown(false);setShowConfigureSettings(true);}} style={{width:'100%',padding:'10px 14px',textAlign:'left',background:'none',border:'none',borderBottom:'1px solid #eee',cursor:'pointer'}}>⚙️ Configure Settings</button>}
              {role === 'superAdmin' && <button type="button" onClick={()=>{setShowDropdown(false);downloadDatabaseBackup();}} disabled={downloadingDatabaseBackup} style={{width:'100%',padding:'10px 14px',textAlign:'left',background:'none',border:'none',borderBottom:'1px solid #eee',cursor:downloadingDatabaseBackup?'wait':'pointer'}}>{downloadingDatabaseBackup?'Preparing Database Backup...':'⬇️ Download Database Backup'}</button>}
              {(role === 'admin' || isTopAdmin || isDistrictCoordinator) && <button onClick={()=>{setShowDropdown(false);setShowWeeklyMismatch(true);}} style={{width:'100%',padding:'10px 14px',textAlign:'left',background:'none',border:'none',borderBottom:'1px solid #eee',cursor:'pointer'}}>Weekly Mismatch Records</button>}
              {isTopAdmin && (
                <button
                  onClick={openDeviceRegistrationModal}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  💻 Device Registration
                </button>
              )}
              {role === "superAdmin" && (
                <button
                  onClick={openMasterFileUploadModal}
                  style={{
                    width: "100%", padding: "10px 14px", textAlign: "left", background: "none",
                    border: "none", cursor: "pointer", borderBottom: "1px solid #eee",
                  }}
                >
                  📄 Upload Master File (PreDeviceInfo)
                </button>
              )}
              {(role === "admin" || isTopAdmin) && (
                <button
                  onClick={openLaptopSerialNumberList}
                  style={{
                    width: "100%", padding: "10px 14px", textAlign: "left", background: "none",
                    border: "none", cursor: "pointer", borderBottom: "1px solid #eee",
                  }}
                >
                  🔢 Show Laptop Serial Number
                </button>
              )}
              {(isTopAdmin || role === "superAdmin") && (
                <button
                  onClick={() => { setShowDropdown(false); loadTodayUsbDevices(); }}
                  style={{
                    width: "100%", padding: "10px 14px", textAlign: "left", background: "none",
                    border: "none", cursor: "pointer", borderBottom: "1px solid #eee",
                  }}
                >
                  🔌 Show Connected Devices
                </button>
              )}
              {(role === "admin" || isTopAdmin) && (
                <button
                  onClick={openApprovedSoftware}
                  style={{ width: "100%", padding: "10px 14px", textAlign: "left", background: "none", border: "none", cursor: "pointer", borderBottom: "1px solid #eee" }}
                >
                  ✅ Show Approved Software
                </button>
              )}
              {(role === "admin" || isTopAdmin) && (
                <button
                  onClick={openPerformanceDashboard}
                  style={{
                    width: "100%", padding: "10px 14px", textAlign: "left", background: "none",
                    border: "none", cursor: "pointer", borderBottom: "1px solid #eee",
                  }}
                >
                  📊 Performance Dashboard
                </button>
              )}
              {isDistrictCoordinator && (SHOW_All_REPORT || !HIDE_REPORT_ZIP_TAB || role === "topDdistCoordinator") && (
                <button
                  onClick={openOperatorPerformanceReport}
                  style={{
                    width: "100%", padding: "10px 14px", textAlign: "left", background: "none",
                    border: "none", cursor: "pointer", borderBottom: "1px solid #eee",
                  }}
                >
                  📈 Operator Performance Report
                </button>
              )}
              {canManageHolidays&&<button onClick={()=>{setShowDropdown(false);setShowSoftwareIssue(true);}} style={{width:'100%',padding:'10px 14px',textAlign:'left',background:'none',border:0,cursor:'pointer'}}>Manage Software Issue</button>}
              {canManageHolidays && (
                <button
                  onClick={openManageHolidays}
                  style={{
                    width: "100%", padding: "10px 14px", textAlign: "left", background: "none",
                    border: "none", cursor: "pointer", borderBottom: "1px solid #eee",
                  }}
                >
                  🗓️ Manage Holiday
                </button>
              )}
              <button
                onClick={openManageAutoLock}
                style={{
                  width: "100%", padding: "10px 14px", textAlign: "left", background: "none",
                  border: "none", cursor: "pointer", borderBottom: "1px solid #eee",
                }}
              >
                🔒 Manage Auto Lock
              </button>
              <button onClick={openLockReasonReport} style={{width:"100%",padding:"10px 14px",textAlign:"left",background:"none",border:"none",cursor:"pointer",borderBottom:"1px solid #eee"}}>Missing Data</button>
              {isTopAdmin && (
                <button
                  onClick={openInstallerUploadModal}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  ⬆️ Install New Version
                </button>
              )}
              {(role === "admin" || isTopAdmin || isDistrictCoordinator) && (
                <button
                  onClick={openLockHistory}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    textAlign: "left",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  📋 Show Lock Reasons
                </button>
              )}
                 {(SHOW_All_REPORT || role === "topDdistCoordinator") && (
              <button
                onClick={openReportList}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  borderBottom: "1px solid #eee",
                }}
              >
                📄 Report List
              </button>
                 )}
              <button
                onClick={handleLogout}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                🚪 Logout
              </button>
              </div>
            )}
            </div>}
            {isMisAdmin && <button type="button" onClick={handleLogout}>Logout</button>}
          </div>
            <div style={{ color: "#1e3a5f", fontSize: "11px", lineHeight: 1.25, textAlign: "right", whiteSpace: "nowrap" }}>
              <strong>{loggedInUserName}</strong>
              <span style={{ display: "block", textTransform: "uppercase" }}>{roleLabel}</span>
            </div>
        </div>
      </div>


      {/* Statistics */}
      <div className="stats">
        <div className="stat-card">
          <span>Total Devices</span>
          <strong>{totalDevices}</strong>
        </div>
        <div className="stat-card locked">
          <span>Locked</span>
          <strong>{lockedDevices}</strong>
        </div>
        <div className="stat-card unlocked">
          <span>Unlocked</span>
          <strong>{unlockedDevices}</strong>
        </div>
        <div className="stat-card online">
          <span>Online</span>
          <strong>{onlineDevices}</strong>
        </div>
      </div>


      {isMisAdmin && (
        <section className="mis-reports" aria-labelledby="mis-reports-title">
          <h2 id="mis-reports-title">MIS-REPORTS</h2>
          <details style={{marginBottom:16}}>
            <summary style={{cursor:'pointer',fontWeight:600}}>Lock / Unlock Devices</summary>
            <div style={{maxHeight:'60vh',overflow:'auto',marginTop:12}}>
              <table style={{width:'100%'}}><thead><tr><th>Operator</th><th>Operator ID</th><th>Laptop</th><th>Action</th></tr></thead>
                <tbody>{devices.filter(device=>device.isActive!==false).map(device=><tr key={device._id}>
                  <td>{device.operatorName || '-'}</td><td>{device.operatorId || '-'}</td><td>{device.laptopName}</td>
                  <td><button type="button" disabled={updatingId===device._id || (Boolean(device.misAdminLockOwner) && device.misAdminLockOwner!==String(loggedInUser.email||'').trim().toLowerCase())}
                    title={device.misAdminLockOwner ? 'Locked by ' + device.misAdminLockOwner : ''} onClick={()=>handleToggle(device)}>{device.lock ? 'Unlock' : 'Lock'}</button></td>
                </tr>)}</tbody>
              </table>
            </div>
          </details>
          <div className="mis-report-grid">
            <button type="button" onClick={openLaptopSerialNumberList}>All Laptop Serial Numbers</button>
            <button type="button" onClick={loadTodayUsbDevices}>Show Connected Devices</button>
            <button type="button" onClick={openPerformanceDashboard}>District Manager Performance</button>
            <button type="button" onClick={openOperatorPerformanceReport}>All Operator Performance</button>
            <button type="button" onClick={openReportList}>Off Data &amp; EOD Data</button>
            <button type="button" onClick={openLockHistory}>Show Lock Reasons</button>
            <button type="button" onClick={()=>setShowWeeklyMismatch(true)}>Weekly Mismatch Records</button>
            <button type="button" onClick={openManageAutoLock}>Manage Auto Lock</button>
          </div>
        </section>
      )}

      {/* Device List */}
      {!isMisAdmin && <div className="device-container">
        <div className="device-toolbar">
          <div className="device-filter-controls">
            <input
              type="text"
              placeholder="Search laptop, device ID, user, operator, district..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={deviceFilter}
              onChange={(e) => setDeviceFilter(e.target.value)}
              aria-label="Filter devices"
            >
              <option value="all">All devices</option>
              <optgroup label="Lock Status">
                <option value="locked">Locked</option>
                <option value="unlocked">Unlocked</option>
              </optgroup>
              <optgroup label="Connection">
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </optgroup>
              <optgroup label="Device Status">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </optgroup>
              <optgroup label="District Manager">
                <option value="coordinator-assigned">Has District Manager</option>
                {coordinators.map((coordinator) => (
                  <option
                    key={coordinator._id || coordinator.email || coordinator.name}
                    value={`coordinator:${coordinator.email || coordinator.name}`}
                  >
                    {coordinator.name || coordinator.email}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              onClick={openSelectedMessageModal}
              disabled={selectedDeviceIds.length === 0 || hasInactiveSelectedDevice}
              title="Send the same message to the selected devices"
            >
              💬 Message Selected{selectedDeviceIds.length ? ` (${selectedDeviceIds.length})` : ""}
            </button>
            {role === "superAdmin" && <>
              <button
                type="button"
                onClick={unlockSelectedDevices}
                disabled={selectedLockedDeviceIds.length === 0 || updatingSelectedDeviceStatus}
                title="Unlock only the selected devices that are currently locked"
              >
                Unlock Selected{selectedLockedDeviceIds.length ? ` (${selectedLockedDeviceIds.length})` : ""}
              </button>
              <button
                type="button"
                onClick={() => updateSelectedDeviceStatus(false)}
                disabled={selectedDeviceIds.length === 0 || updatingSelectedDeviceStatus}
                title="Disable selected devices and stop remote actions and uploads"
              >
                Disable Selected
              </button>
              <button
                type="button"
                onClick={() => updateSelectedDeviceStatus(true)}
                disabled={selectedDeviceIds.length === 0 || updatingSelectedDeviceStatus}
                title="Enable selected devices"
              >
                Enable Selected
              </button>
            </>}
            {isDistrictCoordinator && (
              <span style={{ fontWeight: 600, whiteSpace: "nowrap", color: "#1e3a5f" }}>
                {loggedInCoordinatorName}
              </span>
            )}
            <button onClick={fetchDevices}>Refresh</button>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading devices...</div>
        ) : (
          <div className="device-table-scroll">
          <table className="device-table">
            <thead>
              <tr>
                <th style={{ width: "42px", textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={allFilteredDevicesSelected}
                    onChange={toggleAllFilteredDevices}
                    disabled={selectedFilteredDeviceIds.length === 0}
                    title="Select all visible devices"
                    aria-label="Select all visible devices"
                  />
                </th>
                <th>Computer Name</th>
                {/* <th>Device ID</th> */}
                {/* <th>User</th> */}
                <th>Lock Action</th>
                <th>Lock Status</th>
                <th>Device Status</th>
                <th>Station ID</th>
                <th>Operator ID</th>
                <th>Operator Name</th>
                {!isDistrictCoordinator && <th>Dist. Manager</th>}
                <th>District Name</th>
                <th>Block</th>
                <th>Action</th>
                <th>Last Seen</th>
                <th>App Version</th>
              </tr>
            </thead>

            <tbody>
              {filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={isDistrictCoordinator ? 13 : 14} className="no-data">
                    No devices found
                  </td>
                </tr>
              ) : (
                filteredDevices.map((device) => (
                  <tr key={device._id} className={device.isActive === false ? "device-row-inactive" : ""}>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={selectedDeviceIds.includes(device.deviceId)}
                        onChange={() => toggleDeviceSelection(device.deviceId)}
                        aria-label={`Select ${device.laptopName || device.deviceId}`}
                      />
                    </td>
                    <td>
                      <div className="device-name" style={device.paymentPendingLock && (device.lock===true||String(device.status).toLowerCase()==='true') ? {color:'#dc2626',fontWeight:700} : undefined}>
                        <span
                          className={`connection-status-dot ${device.connectionStatus === "online" ? "online" : "offline"}`}
                          title={device.connectionStatus === "online" ? "Online" : "Offline"}
                          aria-label={device.connectionStatus === "online" ? "Online" : "Offline"}
                        ></span>
                        {device.hasUnapprovedSoftware && <span title="This device has unapproved software" aria-label="Unapproved software" style={{ color: "#d32f2f", fontWeight: 800, fontSize: "18px", lineHeight: 1 }}>!</span>}
                        <button type="button" onClick={() => openDeviceInstalledSoftware(device)} title="Show installed software" style={{ border: 0, background: "transparent", padding: 0, color: "inherit", cursor: "pointer", font: "inherit", textAlign: "left" }}>💻 {device.laptopName || "Unknown"}</button>
                      </div>
                    </td>

                    {/* <td>
                      <span className="device-id">{device.deviceId}</span>
                    </td> */}

                    {/* <td>{device.userName || "-"}</td> */}

                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          className={`toggle ${device.lock === true ? "active" : ""
                            }`}
                          disabled={updatingId === device._id || device.isActive === false || (Boolean(device.misAdminLockOwner) && !(role === 'misAdmin' && String(loggedInUser.email || '').trim().toLowerCase() === device.misAdminLockOwner))}
                          onClick={() => handleToggle(device)}
                          title={device.misAdminLockOwner ? 'Locked by MIS Admin: ' + device.misAdminLockOwner : device.lock ? 'Unlock device' : 'Lock device'}
                        >
                          <span></span>
                        </button>


                      </div>
                    </td>
                    <td>
                      {device.lock === true ? (
                        <span className="status locked">🔒 Locked</span>
                      ) : (
                        <span className="status unlocked">🔓 Unlocked</span>
                      )}
                    </td>
                    <td>
                      {device.isActive === false
                        ? <span className="status locked">Inactive</span>
                        : <span className="status unlocked">Active</span>}
                    </td>
                    <td>{device.stationId || "-"}</td>
                    <td>{device.operatorId || "-"}</td>
                    <td>{String(device.operatorName || "-").toUpperCase()}</td>
                    {!isDistrictCoordinator && <td>{String(device.distCoordinatorName || "-").toUpperCase()}</td>}
                    <td>{device.districtName || "-"}</td>
                    <td>{device.block || "-"}</td>

                    <td>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                          onClick={() => openMessageModal(device)}
                          disabled={device.isActive === false}
                          title="Send information message to this device"
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            border: "none",
                            background: "#2563eb",
                            color: "#fff",
                            cursor: "pointer",
                          }}
                        >
                          💬 Send Message
                        </button>
{/* 
                        <button
                          onClick={() => openKeyModal(device, "unlock")}
                          title="Send a temporary unlock key to this device"
                          style={{ padding: "6px 12px", borderRadius: "6px", border: "none", background: "#16a34a", color: "#fff", cursor: "pointer" }}
                        >
                          🔑 Send Unlock Key
                        </button>
*/}

                        {(role === "superAdmin" || isDistrictCoordinator) && (
                          <button
                            onClick={() => openKeyModal(device, "uninstall")}
                            disabled={device.isActive === false}
                            title="Send a temporary uninstall key to this device"
                            style={{ padding: "6px 12px", borderRadius: "6px", border: "none", background: "#b45309", color: "#fff", cursor: "pointer" }}
                          >
                            🗑️ Send Uninstall Key
                          </button>
                        )}

                        {(role === 'superAdmin' || role === 'admin' || isDistrictCoordinator) && <button disabled={device.isActive === false || !device.operatorId} onClick={()=>setUploadReportDevice(device)} style={{padding:'6px 12px',borderRadius:6,border:0,background:'#0f766e',color:'#fff',cursor:'pointer'}}>Upload Reports</button>}
                        {(role === 'admin' || isTopAdmin || isDistrictCoordinator) && (
                        <button
                          className="edit-btn"
                          onClick={() => openEditModal(device)}
                          title="Edit operator/district details"
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            border: "1px solid #ccc",
                            background: "#f5f5f5",
                            cursor: "pointer",
                          }}
                        >
                          ✏️ Edit
                        </button>
                        )}
                        {isTopAdmin && (
                          <button
                            onClick={() => handleDeleteDevice(device)}
                            disabled={deletingDeviceId === device._id}
                            title="Delete this device"
                            style={{
                              padding: "6px 12px",
                              borderRadius: "6px",
                              border: "none",
                              background: "#dc2626",
                              color: "#fff",
                              cursor: deletingDeviceId === device._id ? "wait" : "pointer",
                            }}
                          >
                            {deletingDeviceId === device._id ? "Deleting..." : "🗑️ Delete"}
                          </button>
                        )}
                      </div>
                    </td>
                    <td>{formatLastSeen(device.lastSeen)}</td>
                    <td>{device.applicationVersion || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        )}
      </div>}

      {uploadReportDevice && <UploadOperatorReports device={uploadReportDevice} onClose={()=>setUploadReportDevice(null)} />}
      {lockReasonDevice && (
        <div
          className="modal-overlay"
          onClick={closeLockReasonModal}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "12px", padding: "24px", width: "460px", maxWidth: "92%" }}
          >
            <h2 style={{ margin: "0 0 8px" }}>{lockReasonAction === "lock" ? "Lock Device" : "Unlock Device"}</h2>
            <p style={{ margin: "0 0 16px", color: "#4b5563" }}>
              Provide a reason before {lockReasonAction}ing <strong>{lockReasonDevice.laptopName || lockReasonDevice.deviceId}</strong>.
            </p>
            <label style={{ display: "block", fontWeight: 600 }}>
              {lockReasonAction === "lock" ? "Lock reason" : "Unlock reason"}
              {lockReasonAction === "lock" ? (
                <select
                  value={lockReason}
                  onChange={(event) => {
                    setLockReason(event.target.value);
                    if (event.target.value !== "Payment pending") setLockPaymentAmount("");
                    if (lockReasonError) setLockReasonError("");
                  }}
                  autoFocus
                  disabled={updatingId === lockReasonDevice._id}
                  style={{ width: "100%", boxSizing: "border-box", marginTop: "8px", padding: "10px" }}
                >
                  <option value="">Select lock reason</option>
                  {LOCK_REASON_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : (
                <select
                  value={lockReason}
                  onChange={(event) => {
                    setLockReason(event.target.value);
                    if (event.target.value !== "Payment clear") setLockPaymentAmount("");
                    if (event.target.value !== "Issue Resolved") setUnlockIssue("");
                    if (lockReasonError) setLockReasonError("");
                  }}
                  autoFocus
                  disabled={updatingId === lockReasonDevice._id}
                  style={{ width: "100%", boxSizing: "border-box", marginTop: "8px", padding: "10px" }}
                >
                  <option value="">Select unlock reason</option>
                  {UNLOCK_REASON_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              )}
            </label>
            {((lockReasonAction === "lock" && lockReason === "Payment pending") || (lockReasonAction === "unlock" && lockReason === "Payment clear")) && (
              <label style={{ display: "block", marginTop: "14px", fontWeight: 600 }}>
                {lockReasonAction === "lock" ? "Pending amount" : "Cleared amount"}
                <input
                  type="text"
                  inputMode="decimal"
                  value={lockPaymentAmount}
                  onChange={(event) => {
                    setLockPaymentAmount(event.target.value);
                    if (lockReasonError) setLockReasonError("");
                  }}
                  placeholder="Enter amount"
                  maxLength="50"
                  autoFocus
                  disabled={updatingId === lockReasonDevice._id}
                  style={{ width: "100%", boxSizing: "border-box", marginTop: "8px", padding: "10px" }}
                />
              </label>
            )}
            {lockReasonAction === "unlock" && lockReason === "Issue Resolved" && (
              <label style={{ display: "block", marginTop: "14px", fontWeight: 600 }}>
                Resolved issue
                <textarea
                  value={unlockIssue}
                  onChange={(event) => {
                    setUnlockIssue(event.target.value);
                    if (lockReasonError) setLockReasonError("");
                  }}
                  placeholder="Enter the issue that was resolved"
                  maxLength="500"
                  rows="3"
                  autoFocus
                  disabled={updatingId === lockReasonDevice._id}
                  style={{ width: "100%", boxSizing: "border-box", marginTop: "8px", padding: "10px", resize: "vertical" }}
                />
              </label>
            )}
            {lockReasonError && <p style={{ color: "#b91c1c", marginBottom: 0 }}>{lockReasonError}</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button onClick={closeLockReasonModal} disabled={updatingId === lockReasonDevice._id}>Cancel</button>
              <button
                onClick={confirmLockDevice}
                disabled={updatingId === lockReasonDevice._id || !lockReason.trim() || ((lockReason === "Payment pending" || lockReason === "Payment clear") && !lockPaymentAmount.trim()) || (lockReasonAction === "unlock" && lockReason === "Issue Resolved" && !unlockIssue.trim())}
                style={{ padding: "8px 18px", border: "none", borderRadius: "6px", background: lockReasonAction === "lock" ? "#dc2626" : "#16a34a", color: "#fff", cursor: "pointer" }}
              >
                {updatingId === lockReasonDevice._id ? `${lockReasonAction === "lock" ? "Locking" : "Unlocking"}...` : lockReasonAction === "lock" ? "Lock" : "Unlock"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showUninstallList && ['admin', 'superAdmin'].includes(role) && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1000, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div role="dialog" aria-modal="true" aria-label="Uninstall List" style={{ background: '#fff', padding: 24, borderRadius: 10, width: 'min(1200px, 95vw)', maxHeight: '90vh', overflow: 'auto' }}>
            <button autoFocus onClick={() => setShowUninstallList(false)} style={{ float: 'right' }}>Close</button>
            <UninstallList />
          </div>
        </div>
      )}
      {role === "superAdmin" && showConfigureSettings && <SettingsMenu onClose={()=>setShowConfigureSettings(false)} />}
      {showTotalData && <TotalData onClose={()=>setShowTotalData(false)}/>}
      {showWeeklyMismatch && <WeeklyMismatchRecords onClose={()=>setShowWeeklyMismatch(false)}/>}
      {showLockHistory && <LockHistory onClose={()=>setShowLockHistory(false)}/> }

      {showReports && (
        <div
          className="modal-overlay"
          style={{ position: "fixed", inset: 0, background: "#fff", zIndex: 100 }}
        >
          <div
            className="modal-content"
            style={{ background: "#fff", padding: "24px", width: "100%", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", overflow: "hidden" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0 }}>Reports</h2>
              <button onClick={() => setShowReports(false)}>Close</button>
            </div>

            <div style={{ display: "flex", gap: "8px", marginBottom: "18px", borderBottom: "1px solid #e5e7eb" }}>
              <button
                onClick={() => setReportTab("excel")}
                style={{ padding: "9px 14px", border: "none", borderBottom: reportTab === "excel" ? "3px solid #2563eb" : "3px solid transparent", background: "transparent", color: reportTab === "excel" ? "#2563eb" : "#374151", fontWeight: 600, cursor: "pointer" }}
              >
                OFF Govt. Portal MIS Report
              </button>
              {canShowEodReports && (
                <button
                  onClick={() => setReportTab("zip")}
                  style={{ padding: "9px 14px", border: "none", borderBottom: reportTab === "zip" ? "3px solid #2563eb" : "3px solid transparent", background: "transparent", color: reportTab === "zip" ? "#2563eb" : "#374151", fontWeight: 600, cursor: "pointer" }}
                >
                  EOD MIS Report
                </button>
              )}
            </div>

            {reportTab === "excel" || !canShowEodReports ? (
              <>
                <div style={{ display: "flex", alignItems: "end", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
                  <label>
                    From date
                    <input type="date" value={misFromDate} max={misToDate || undefined} onChange={(event) => setMisFromDate(event.target.value)} style={{ display: "block", marginTop: "5px", padding: "8px" }} />
                  </label>
                  <label>
                    To date
                    <input type="date" value={misToDate} min={misFromDate || undefined} onChange={(event) => setMisToDate(event.target.value)} style={{ display: "block", marginTop: "5px", padding: "8px" }} />
                  </label>
                  <label>
                    Operator ID
                    <input type="text" value={misOperatorId} onChange={(event) => setMisOperatorId(event.target.value)} placeholder="Search operator ID" style={{ display: "block", marginTop: "5px", padding: "8px" }} />
                  </label>
                  <label>
                    Operator Name
                    <input type="text" value={misOperatorName} onChange={(event) => setMisOperatorName(event.target.value)} placeholder="Search operator name" style={{ display: "block", marginTop: "5px", padding: "8px" }} />
                  </label>
                  <label>
                    Dist. Manager
                    <select
                      value={misCoordinatorEmail}
                      disabled={isDistrictCoordinator}
                      onChange={(event) => {
                        const coordinatorEmail = event.target.value;
                        setMisCoordinatorEmail(coordinatorEmail);
                        loadMisReportData(misFromDate, misToDate, coordinatorEmail);
                      }}
                      style={{ display: "block", marginTop: "5px", padding: "8px", minWidth: "190px", background: isDistrictCoordinator ? "#f3f4f6" : "#fff", cursor: isDistrictCoordinator ? "not-allowed" : "pointer" }}
                    >
                      {!isDistrictCoordinator && <option value="">All District Managers</option>}
                      {coordinators.map((coordinator) => (
                        <option key={coordinator._id || coordinator.email} value={coordinator.email}>
                          {coordinator.name || coordinator.email}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button onClick={() => loadMisReportData()} disabled={misRecordsLoading} style={{ padding: "9px 16px" }}>
                    {misRecordsLoading ? "Loading..." : "Search"}
                  </button>
                  <button onClick={downloadMisReportExcel} disabled={!misRecords.length || misRecordsLoading} style={{ padding: "9px 16px", background: "#166534", color: "#fff", border: "none", borderRadius: "5px", cursor: !misRecords.length || misRecordsLoading ? "not-allowed" : "pointer", opacity: !misRecords.length || misRecordsLoading ? 0.6 : 1 }}>
                    ⬇ Download Excel
                  </button>
                  <MissingMisReports role={role} canManage={role === "admin" || isTopAdmin || isDistrictCoordinator} />
                </div>
                {misRecordsError ? <p style={{ color: "#d93025" }}>{misRecordsError}</p> : misRecordsLoading ? <p>Loading MIS report data...</p> : misRecords.length === 0 ? <p>No MIS data found for the selected date range.</p> : (
                  <div className="mis-report-table-scroll">
                    <table className="mis-report-table">
                      <thead><tr>
                        <th>Sl#</th><th>Date</th><th>Station ID</th><th>Operator ID</th><th>Operator Name</th><th>District</th><th>Block/ULB/ICDS</th><th>Station Type</th><th>Operator Type</th><th>Total</th><th>New</th><th>MBU 5-7 & 15-17</th><th>MBU 7-15 & Above 17</th><th>Demographic Update</th><th>Biometric Update</th><th>Total Collection</th>
                      </tr></thead>
                      <tbody>{misRecords.map((record, index) => <tr key={record._id}>
                        <td>{index + 1}</td><td>{displayValue(record.reportDate)}</td><td>{displayValue(record.stationId)}</td><td>{displayValue(record.operatorId)}</td><td>{displayValue(record.operatorName)}</td><td>{displayValue(record.district)}</td><td>{displayValue(record.blockUlbIcdsName)}</td><td>{displayValue(record.stationType)}</td><td>{displayValue(record.operatorType)}</td><td>{displayValue(record.total)}</td><td>{displayValue(record.newEnrolments)}</td><td>{displayValue(record.mbuAge5To7And15To17)}</td><td>{displayValue(record.mbuAge7To15AndAbove17)}</td><td>{displayValue(record.demographicUpdate)}</td><td>{displayValue(record.biometricUpdate)}</td><td>{displayValue(record.totalCollectionFromResident)}</td>
                      </tr>)}</tbody>
                      <tfoot>
                        <tr>
                          <td colSpan="9">Cumulative Total</td>
                          <td className="mis-total-cell">{misTotals.total}</td><td className="mis-total-cell">{misTotals.newEnrolments}</td><td className="mis-total-cell">{misTotals.mbuAge5To7And15To17}</td><td className="mis-total-cell">{misTotals.mbuAge7To15AndAbove17}</td><td className="mis-total-cell">{misTotals.demographicUpdate}</td><td className="mis-total-cell">{misTotals.biometricUpdate}</td><td className="mis-total-cell">{misTotals.totalCollectionFromResident}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <ZipEnrolmentReports reports={visibleReports} loading={reportsLoading} error={reportsError} coordinators={coordinators} isDistrictCoordinator={isDistrictCoordinator} coordinatorEmail={loggedInCoordinatorEmail} coordinatorName={loggedInCoordinatorName} role={role} />
            )}
          </div>
        </div>
      )}
      {showUserList && (
        <div
          className="modal-overlay"
          onClick={() => setShowUserList(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "1100px", maxWidth: "94%", maxHeight: "82vh", display: "flex", flexDirection: "column" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
              <h2 style={{ margin: 0 }}>User List</h2>
              <button onClick={() => setShowUserList(false)} type="button">Close</button>
            </div>
            {usersError && <p role="alert" style={{ color: "#d93025" }}>{usersError}</p>}
            {usersLoading ? <p>Loading users...</p> : !usersError && (
              <div style={{ overflow: "auto" }}>
                <table className="device-table" style={{ minWidth: "1220px" }}>
                  <thead><tr><th>User ID</th><th>Name</th><th>Email</th><th>Password</th><th>Role</th><th>Device ID</th><th>District Name</th><th>Action</th></tr></thead>
                  <tbody>
                    {users.length === 0 ? <tr><td colSpan="8" className="no-data">No users found</td></tr> : users.map((listedUser) => (
                      <tr key={listedUser._id}>
                        <td>{listedUser._id || "-"}</td>
                        <td>{listedUser.name || "-"}</td>
                        <td>{listedUser.email || "-"}</td>
                        <td>{listedUser.password || "-"}</td>
                        <td>{listedUser.role || "-"}</td>
                        <td>{listedUser.deviceId || "-"}</td>
                        <td>{listedUser.districtName || "-"}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => openUserEdit(listedUser)}
                            disabled={deletingUserId === listedUser._id}
                            style={{ padding: "6px 12px", marginRight: "8px", borderRadius: "6px", border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" }}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(listedUser)}
                            disabled={deletingUserId === listedUser._id || String(listedUser.email || "").toLowerCase() === String(loggedInUser.email || "").toLowerCase()}
                            title={String(listedUser.email || "").toLowerCase() === String(loggedInUser.email || "").toLowerCase() ? "You cannot delete your own account" : "Delete this user"}
                            style={{ padding: "6px 12px", borderRadius: "6px", border: "none", background: "#dc2626", color: "#fff", cursor: deletingUserId === listedUser._id ? "wait" : "pointer" }}
                          >
                            {deletingUserId === listedUser._id ? "Deleting..." : "🗑️ Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
      {editingUser && (
        <div
          className="modal-overlay"
          onClick={closeUserEdit}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 210 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "430px", maxWidth: "90%" }}
          >
            <h2 style={{ marginTop: 0 }}>Edit User</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label>
                Name
                <input type="text" value={userEditForm.name} onChange={(event) => setUserEditForm((current) => ({ ...current, name: event.target.value }))} style={{ width: "100%", boxSizing: "border-box", marginTop: "4px", padding: "8px" }} />
              </label>
              <label>
                Email
                <input type="email" value={userEditForm.email} onChange={(event) => setUserEditForm((current) => ({ ...current, email: event.target.value }))} style={{ width: "100%", boxSizing: "border-box", marginTop: "4px", padding: "8px" }} />
              </label>
              <label>
                Password
                <input type="text" value={userEditForm.password} onChange={(event) => setUserEditForm((current) => ({ ...current, password: event.target.value }))} style={{ width: "100%", boxSizing: "border-box", marginTop: "4px", padding: "8px" }} />
              </label>
              <label>
                Role
                <select value={userEditForm.role} onChange={(event) => setUserEditForm((current) => ({ ...current, role: event.target.value }))} style={{ width: "100%", marginTop: "4px", padding: "8px" }}>
                  <option value="employee">Employee</option>
                  <option value="distCoordinator">District Manager</option>
                  <option value="topDdistCoordinator">Top District Manager</option>
                  <option value="admin">Admin</option>
                  <option value="superAdmin">Super Admin</option>
                  <option value="topAdmin">Top Admin</option>
                  <option value="misAdmin">MIS Admin</option>
                </select>
              </label>
            </div>
            {userEditError && <p role="alert" style={{ color: "#d93025", marginBottom: 0 }}>{userEditError}</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button type="button" onClick={closeUserEdit} disabled={savingUser}>Cancel</button>
              <button type="button" onClick={saveUserEdit} disabled={savingUser} style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "5px", padding: "8px 14px", cursor: savingUser ? "wait" : "pointer" }}>
                {savingUser ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
      {showManageAutoLock && (
        <div className="modal-overlay" onClick={() => !autoLockSaving && setShowManageAutoLock(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 210 }}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()} style={{ background: "#fff", borderRadius: 0, padding: "clamp(12px, 2vw, 24px)", width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%", boxSizing: "border-box", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
              <div>
                <h2 style={{ margin: 0 }}>{lockReasonReport?"LockReason Report":"Manage Auto Lock"}</h2>
                {!lockReasonReport&&<div role="note" style={{ marginTop: 10, padding: "10px 14px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 6, color: "#1e3a5f" }}>
                  <p lang="or" style={{ margin: 0, lineHeight: 1.7 }}>ଯଦି ଅପରେଟରଙ୍କ ପାଖରେ ଅପଲୋଡ୍ କରିବା ପାଇଁ କୌଣସି ଡାଟା ନାହିଁ।</p>
                  <p lang="en" style={{ margin: "4px 0 0" }}>If operator has zero data to upload</p>
                </div>}
                <p style={{ margin: "6px 0 0", color: "#4b5563" }}>Operators below have not uploaded one or both required reports.{!lockReasonReport&&" Disabling applies only to the displayed report date."}</p>
              </div>
              <button type="button" onClick={() => setShowManageAutoLock(false)} disabled={autoLockSaving}>Close</button>
            </div>
            <div style={{ display: "flex", alignItems: "end", gap: "12px", margin: "18px 0", flexWrap: "wrap" }}>
              <label>
                {lockReasonReport?"From Date":"Report date"}
                <input type="date" value={autoLockReportDate} onChange={(event) => {setAutoLockReportDate(event.target.value);if(!lockReasonReport)setAutoLockToDate(event.target.value);}} disabled={autoLockLoading || autoLockSaving} style={{ display: "block", marginTop: "5px", padding: "8px" }} />
              </label>
              {lockReasonReport&&<label>To Date<input type="date" value={autoLockToDate} min={autoLockReportDate} onChange={e=>setAutoLockToDate(e.target.value)} disabled={autoLockLoading||autoLockSaving} style={{display:'block',marginTop:5,padding:8}}/></label>}
              {lockReasonReport&&!isDistrictCoordinator&&<label>District Manager<select value={autoLockManager} onChange={e=>{setAutoLockManager(e.target.value);setSelectedAutoLockDeviceIds([]);}} disabled={autoLockLoading||autoLockSaving} style={{display:'block',marginTop:5,padding:8,maxWidth:280}}><option value="">All District Managers</option>{autoLockManagers.map(name=><option key={name} value={name}>{name}</option>)}</select></label>}
              {lockReasonReport&&<label>Auto Lock<select value={autoLockStatus} onChange={e=>{setAutoLockStatus(e.target.value);setSelectedAutoLockDeviceIds([]);}} disabled={autoLockSaving} style={{display:'block',marginTop:5,padding:8}}><option value="all">All</option><option value="enabled">Enabled</option><option value="disabled">Disabled</option></select></label>}
              <button type="button" onClick={() => loadAutoLockCandidates(autoLockReportDate,autoLockToDate)} disabled={autoLockLoading || autoLockSaving || !autoLockReportDate || !autoLockToDate || autoLockReportDate>autoLockToDate} style={{ padding: "8px 14px" }}>{autoLockLoading ? "Loading..." : "Load"}</button>
              <button type="button" onClick={downloadAutoLockExcel} disabled={autoLockLoading || autoLockSaving || autoLockExporting || !!autoLockError || !filteredAutoLockCandidates.length || (autoLockReportDate !== autoLockLoadedDate || autoLockToDate !== autoLockLoadedToDate)} title="Download the displayed operators; load the selected date first" style={{ padding: "8px 14px" }}>{autoLockExporting ? "Preparing Excel..." : "Download Excel"}</button>
              <label>Operator
                <input type="search" placeholder="Search Operator name or ID" value={autoLockSearch} onChange={event => setAutoLockSearch(event.target.value)} disabled={autoLockSaving} style={{ display: "block", marginTop: 5, padding: 8 }} />
              </label>
              <span style={{ color: "#1e3a5f", fontWeight: 600 }}>{!lockReasonReport&&`${selectedAutoLockDeviceIds.length} selected · `}{filteredAutoLockCandidates.length} shown</span>
            </div>
            {lockReasonReport&&<p style={{margin:'0 0 12px',color:'#475569'}}>Shows missing reports dated within the selected From Date and To Date. Sundays are excluded. Dates are not shifted to the previous day.</p>}
            {autoLockError && <p role="alert" style={{ color: "#d93025", marginTop: 0 }}>{autoLockError}</p>}
            {autoLockSuccess && <p style={{ color: "#18864b", marginTop: 0 }}>{autoLockSuccess}</p>}
            <div style={{ overflow: "auto", border: "1px solid #e5e7eb", borderRadius: "6px", flex: 1, minHeight: 0 }}>
              <table className="device-table" style={{ minWidth: "900px" }}>
                <thead><tr>
                  {!lockReasonReport&&<th><input type="checkbox" checked={filteredAutoLockCandidates.filter((item) => !item.isAutoLockDisabled).length > 0 && filteredAutoLockCandidates.filter((item) => !item.isAutoLockDisabled).every((item) => selectedAutoLockDeviceIds.includes(autoLockKey(item)))} onChange={() => {
                    const selectableIds = filteredAutoLockCandidates.filter((item) => !item.isAutoLockDisabled).map(autoLockKey);
                    setSelectedAutoLockDeviceIds((selected) => selectableIds.every(id => selected.includes(id))
                      ? selected.filter(id => !selectableIds.includes(id))
                      : [...new Set([...selected, ...selectableIds])]);
                  }} disabled={autoLockLoading || autoLockSaving || !filteredAutoLockCandidates.some(item => !item.isAutoLockDisabled)} aria-label="Select all visible eligible devices" /></th>}
                  <th>Sl#</th><th>Laptop Name</th><th>Operator ID</th><th>Operator Name</th><th>Dist. Manager Name</th><th>Missing Report</th>{!lockReasonReport&&<th>Auto Lock</th>}{lockReasonReport&&<th>Date Range (Missing Reports)</th>}
                </tr></thead>
                <tbody>
                  {autoLockLoading ? <tr><td colSpan={lockReasonReport?7:8} className="no-data">Loading...</td></tr> : autoLockCandidates.length === 0 ? <tr><td colSpan={lockReasonReport?7:8} className="no-data">No operators need auto-lock management for these dates. Sundays and operators on holiday are excluded.</td></tr> : filteredAutoLockCandidates.length === 0 ? <tr><td colSpan={lockReasonReport?7:8} className="no-data">No operators match your search.</td></tr> : filteredAutoLockCandidates.map((item, index) => {
                    const missingText = item.missingOffGovtMis && item.missingEodMis ? "OFF MIS and EOD MIS" : item.missingOffGovtMis ? "OFF MIS" : "EOD MIS";
                    return <tr key={autoLockKey(item)} style={{ opacity: item.isAutoLockDisabled ? 0.55 : 1 }}>
                      {!lockReasonReport&&<td><input type="checkbox" checked={selectedAutoLockDeviceIds.includes(autoLockKey(item))} onChange={() => toggleAutoLockDevice(autoLockKey(item))} disabled={autoLockSaving || item.isAutoLockDisabled} aria-label={`Select ${item.operatorId}`} /></td>}
                      <td>{index + 1}</td><td>{displayValue(item.laptopName)}</td><td>{displayValue(item.operatorId)}</td><td>{displayValue(item.operatorName)}</td><td>{displayValue(item.distCoordinatorName)}</td><td>{missingText}</td>{!lockReasonReport&&<td>{item.isAutoLockDisabled ? "Disabled" : "Enabled"}<small style={{display:'block'}}>For {item.reportDate}</small></td>}{lockReasonReport&&<td style={{whiteSpace:'normal',minWidth:240}}>{item.reportDate}</td>}
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "18px" }}>
              <button type="button" onClick={() => setShowManageAutoLock(false)} disabled={autoLockSaving}>Close</button>
              {!lockReasonReport&&<button type="button" onClick={disableSelectedAutoLocks} disabled={autoLockLoading || autoLockSaving || !selectedAutoLockDeviceIds.length || autoLockReportDate!==autoLockLoadedDate || autoLockToDate!==autoLockLoadedToDate} style={{ background: "#b91c1c", color: "#fff", border: "none", borderRadius: "5px", padding: "8px 14px", cursor: autoLockSaving ? "wait" : "pointer" }}>{autoLockSaving ? "Disabling..." : "Disable Auto Lock"}</button>}
            </div>
          </div>
        </div>
      )}
      {showSoftwareIssue && <ManageSoftwareIssue onClose={()=>setShowSoftwareIssue(false)}/>}
      {showManageHolidays && (
        <div
          className="modal-overlay"
          onClick={() => !savingHolidays && setShowManageHolidays(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 210 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: 0, padding: "clamp(12px, 2vw, 24px)", width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%", boxSizing: "border-box", overflow: "hidden", display: "flex", flexDirection: "column" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
              <div>
                <h2 style={{ margin: 0 }}>Manage Holiday</h2>
                <div role="note" style={{ marginTop: 10, padding: "10px 14px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 6, color: "#1e3a5f" }}>
                  <p lang="or" style={{ margin: 0, lineHeight: 1.7 }}>ଯଦି ଅପରେଟର ଛୁଟିରେ ଅଛନ୍ତି ଅଥବା ଆଜି କୌଣସି ଛୁଟି ଦିନ ଅଛି।</p>
                  <p lang="en" style={{ margin: "4px 0 0" }}>Operator is on leave or It is a holiday</p>
                </div>
                <p style={{ margin: "6px 0 0", color: "#4b5563" }}>Selected devices will not receive scheduled missing-report messages during this date range.</p>
              </div>
              <button type="button" onClick={() => setShowManageHolidays(false)} disabled={savingHolidays}>Close</button>
            </div>
            <div style={{ display: "flex", alignItems: "end", gap: "12px", margin: "18px 0", flexWrap: "wrap" }}>
              <label>
                From date
                <input type="date" value={holidayFromDate} max={holidayToDate || undefined} onChange={(event) => setHolidayFromDate(event.target.value)} disabled={savingHolidays} style={{ display: "block", marginTop: "5px", padding: "8px" }} />
              </label>
              <label>
                To date
                <input type="date" value={holidayToDate} min={holidayFromDate || undefined} onChange={(event) => setHolidayToDate(event.target.value)} disabled={savingHolidays} style={{ display: "block", marginTop: "5px", padding: "8px" }} />
              </label>
              <label>Search operator or station
                <input type="search" placeholder="Operator name or station ID" value={holidaySearch} onChange={event => setHolidaySearch(event.target.value)} disabled={savingHolidays} style={{ display: "block", marginTop: 5, padding: 8 }} />
              </label>
              <span style={{ color: "#1e3a5f", fontWeight: 600 }}>{holidayDeviceIds.length} selected · {filteredHolidayDevices.length} shown</span>
            </div>
            {holidayStatusError && <p role="alert" style={{ color: "#d93025" }}>{holidayStatusError} <button type="button" onClick={() => setHolidayRefresh(value => value + 1)}>Retry</button></p>}
            {holidayError && <p role="alert" style={{ color: "#d93025", marginTop: 0 }}>{holidayError}</p>}
            {holidaySuccess && <p style={{ color: "#18864b", marginTop: 0 }}>{holidaySuccess}</p>}
            <div style={{ overflow: "auto", border: "1px solid #e5e7eb", borderRadius: "6px", flex: 1, minHeight: 0 }}>
              <table className="device-table" style={{ minWidth: "780px" }}>
                <thead>
                  <tr>
                    <th><input type="checkbox" checked={allVisibleHolidayDevicesSelected} onChange={toggleAllHolidayDevices} disabled={savingHolidays || !visibleHolidayDeviceIds.length} aria-label="Select all matching devices" /></th>
                    <th>Laptop Name</th><th>Operator Name</th><th>Station ID</th><th>Dist. Manager Name</th><th>Holiday Status (saved dates)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHolidayDevices.length === 0 ? <tr><td colSpan="6" className="no-data">No operators or stations match your search.</td></tr> : filteredHolidayDevices.map((device) => (
                    <tr key={device.deviceId}>
                      <td><input type="checkbox" checked={holidayDeviceIds.includes(device.deviceId)} onChange={() => toggleHolidayDevice(device.deviceId)} disabled={savingHolidays} aria-label={`Select ${device.laptopName || device.deviceId}`} /></td>
                      <td>{device.laptopName || "-"}</td>
                      <td>{device.operatorName || "-"}</td>
                      <td>{device.stationId || "-"}</td>
                      <td>{device.distCoordinatorName || "-"}</td>
                      <td>{holidayStatusCell(device.deviceId)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "18px" }}>
              <button type="button" onClick={() => setShowManageHolidays(false)} disabled={savingHolidays}>Cancel</button>
              <button type="button" onClick={saveDeviceHolidays} disabled={savingHolidays || !holidayDeviceIds.length} style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "5px", padding: "8px 14px", cursor: savingHolidays ? "wait" : "pointer" }}>
                {savingHolidays ? "Saving..." : "Mark Selected as Holiday"}
              </button>
            </div>
          </div>
        </div>
      )}
      {showPerformanceDashboard && <PerformanceDashboard onClose={() => setShowPerformanceDashboard(false)} />}
      {showOperatorPerformanceReport && <PerformanceDashboard reportType="operator" onClose={() => setShowOperatorPerformanceReport(false)} />}

      {showUsbTodayModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowUsbTodayModal(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "1480px", maxWidth: "96%", maxHeight: "80vh", display: "flex", flexDirection: "column" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
              <h2 style={{ margin: 0 }}>Connected USB Devices</h2>
              <button onClick={() => setShowUsbTodayModal(false)}>Close</button>
            </div>
            {usbTodayLoading ? <p>Loading connected USB devices...</p> : usbTodayError ? <p style={{ color: "#d93025" }}>{usbTodayError}</p> : usbTodayRecords.length === 0 ? <p>No connected USB devices have been recorded yet.</p> : (
              <div style={{ overflow: "auto", marginTop: "16px" }}>
                <table style={{ width: "100%", minWidth: "1320px", borderCollapse: "collapse" }}>
                  <thead><tr><th>Operator ID</th><th>OPR_Name</th><th>District Manager Name</th><th>Laptop Serial Number</th><th>USB1</th><th>USB2</th><th>USB3</th><th>USB4</th><th>USB5</th></tr></thead>
                  <tbody>{usbTodayRecords.map(record => {
                    const device = record.device || {};
                    const externalDevices = (record.devices || []).slice(0, 5);
                    return (
                      <tr key={record.deviceId}>
                        <td>{displayValue(device.operatorId)}</td>
                        <td>{displayValue(device.operatorName)}</td>
                        <td>{displayValue(device.distCoordinatorName)}</td>
                        <td>{displayValue(device.laptopSerialNumber)}</td>
                        {[0, 1, 2, 3, 4].map(index => (
                          <td key={index}>
                            {externalDevices[index]
                              ? <>
                                  <div>{displayValue(displayUsbDeviceName(externalDevices[index]))}</div>
                                  <small style={{ color: "#596579" }}>
                                    Serial: {displayUsbSerialNumber(externalDevices[index].serialNumber)}
                                  </small>
                                </>
                              : "-"}
                          </td>
                        ))}
                      </tr>
                    );
                  })}</tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showLaptopSerialNumbers && (
        <div
          className="modal-overlay"
          onClick={() => setShowLaptopSerialNumbers(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "960px", maxWidth: "96%", maxHeight: "80vh", display: "flex", flexDirection: "column" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
              <h2 style={{ margin: 0 }}>Laptop Serial Numbers</h2>
              <button onClick={() => setShowLaptopSerialNumbers(false)}>Close</button>
            </div>
            <div style={{ overflow: "auto", marginTop: "16px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><th>Sl#</th><th>Laptop Serial Number</th><th>Operator ID</th><th>Operator Name</th><th>District Manager Name</th></tr></thead>
                <tbody>{devices
                  .filter((device) => String(device.laptopSerialNumber || "").trim())
                  .sort((left, right) => String(left.laptopSerialNumber || "").localeCompare(String(right.laptopSerialNumber || "")))
                  .map((device, index) => (
                    <tr key={device._id || device.deviceId}>
                      <td>{index + 1}</td>
                      <td>{displayValue(device.laptopSerialNumber)}</td>
                      <td>{displayValue(device.operatorId)}</td>
                      <td>{displayValue(device.operatorName)}</td>
                      <td>{displayValue(device.distCoordinatorName)}</td>
                    </tr>
                  ))}</tbody>
              </table>
              {!devices.some((device) => String(device.laptopSerialNumber || "").trim()) && <p>No laptop serial numbers have been saved yet.</p>}
            </div>
          </div>
        </div>
      )}

      {deviceInstalledSoftwareDevice && (
        <div className="modal-overlay" onClick={() => setDeviceInstalledSoftwareDevice(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 205 }}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()} style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "80vw", maxWidth: "1500px", maxHeight: "82vh", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
              <div><h2 style={{ margin: 0 }}>Installed Software</h2><small style={{ color: "#596579" }}>{deviceInstalledSoftwareDevice.laptopName || deviceInstalledSoftwareDevice.deviceId} — unapproved software is shown first.</small></div>
              <button type="button" onClick={() => setDeviceInstalledSoftwareDevice(null)}>Close</button>
            </div>
            {deviceInstalledSoftwareLoading ? <p>Loading installed software...</p> : deviceInstalledSoftwareError ? <p style={{ color: "#d93025" }}>{deviceInstalledSoftwareError}</p> : deviceInstalledSoftware.length === 0 ? <p>No installed software has been synchronized for this device.</p> : (
              <div style={{ overflow: "auto", marginTop: "16px" }}>
                <table style={{ width: "100%", minWidth: "880px", borderCollapse: "collapse" }}>
                  <thead><tr><th>App</th><th>Version</th><th>Publisher</th><th>Status</th>{role === "superAdmin" && <th>Action</th>}</tr></thead>
                  <tbody>{deviceInstalledSoftware.map((software) => <tr key={software._id || software.softwareKey}>
                    <td>{displayValue(software.name)}</td><td>{displayValue(software.version)}</td><td>{displayValue(software.publisher)}</td>
                    <td><span style={{ display: "inline-block", padding: "4px 10px", borderRadius: "999px", fontWeight: 700, fontSize: "12px", color: software.isApproved ? "#087f5b" : "#c62828", background: software.isApproved ? "#e0f2ea" : "#fde3e1" }}>{software.isApproved ? "Approved" : "Unapproved"}</span></td>
                    {role === "superAdmin" && <td style={{ whiteSpace: "nowrap" }}>{!software.isApproved && <span style={{ display: "inline-flex", gap: "6px", flexWrap: "nowrap" }}><button type="button" onClick={() => approveInstalledSoftware(software)} disabled={approvingSoftwareId === software._id} style={{ background: "#087f5b", color: "#fff", border: 0, borderRadius: "4px", padding: "6px 10px", cursor: "pointer", whiteSpace: "nowrap" }}>{approvingSoftwareId === software._id ? "Approving..." : "Approve"}</button><button type="button" onClick={() => requestSoftwareUninstall({ ...software, device: deviceInstalledSoftwareDevice })} disabled={!software.canUninstall || uninstallingSoftwareId === software._id} title={software.canUninstall ? "Queue remote uninstall" : "Windows did not report an uninstall command for this software"} style={{ background: "#c62828", color: "#fff", border: 0, borderRadius: "4px", padding: "6px 10px", cursor: software.canUninstall ? "pointer" : "not-allowed", opacity: software.canUninstall ? 1 : 0.55, whiteSpace: "nowrap" }}>{uninstallingSoftwareId === software._id ? "Queuing..." : "Remove"}</button></span>}</td>}
                  </tr>)}</tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showApprovedSoftware && (
        <div className="modal-overlay" onClick={() => setShowApprovedSoftware(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 205 }}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()} style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "900px", maxWidth: "96%", maxHeight: "86vh", overflow: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
              <div><h2 style={{ margin: 0 }}>Approved Software</h2><small style={{ color: "#596579" }}>A red ! in the device list means the device has software not listed here.</small></div>
              <div style={{ display: "flex", gap: "8px" }}>{role === "superAdmin" && <button type="button" onClick={() => setEditingApprovedSoftware({ name: "", description: "" })}>Add Approved Software</button>}<button type="button" onClick={() => setShowApprovedSoftware(false)}>Close</button></div>
            </div>
            {approvedSoftwareError && <p style={{ color: "#d93025" }}>{approvedSoftwareError}</p>}
            {editingApprovedSoftware && role === "superAdmin" && (
              <div style={{ marginTop: "16px", padding: "16px", background: "#f5f8fc", border: "1px solid #d5dfed", borderRadius: "6px" }}>
                <h3 style={{ marginTop: 0 }}>{editingApprovedSoftware._id ? "Edit Approved Software" : "Add Approved Software"}</h3>
                <label style={{ display: "block", marginBottom: "12px" }}>Software name<input value={editingApprovedSoftware.name || ""} onChange={(event) => setEditingApprovedSoftware({ ...editingApprovedSoftware, name: event.target.value })} style={{ display: "block", width: "100%" }} /></label>
                <label style={{ display: "block" }}>Description<textarea value={editingApprovedSoftware.description || ""} onChange={(event) => setEditingApprovedSoftware({ ...editingApprovedSoftware, description: event.target.value })} rows="3" style={{ display: "block", width: "100%", resize: "vertical" }} /></label>
                <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}><button type="button" onClick={saveApprovedSoftware} disabled={savingApprovedSoftware}>{savingApprovedSoftware ? "Saving..." : "Save"}</button><button type="button" onClick={() => setEditingApprovedSoftware(null)}>Cancel</button></div>
              </div>
            )}
            {approvedSoftwareLoading ? <p>Loading approved software...</p> : <div style={{ overflow: "auto", marginTop: "16px" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Sl#</th><th>Software Name</th><th>Description</th>{role === "superAdmin" && <th>Action</th>}</tr></thead><tbody>{approvedSoftware.map((software, index) => <tr key={software._id}><td>{index + 1}</td><td>{software.name}</td><td>{software.description || "-"}</td>{role === "superAdmin" && <td><button type="button" onClick={() => setEditingApprovedSoftware({ ...software })}>Edit</button><button type="button" onClick={() => deleteApprovedSoftware(software)} style={{ marginLeft: "6px", color: "#b71c1c" }}>Delete</button></td>}</tr>)}</tbody></table>{!approvedSoftware.length && <p>No approved software has been added yet.</p>}</div>}
          </div>
        </div>
      )}

      {messageDevice && (
        <div
          className="modal-overlay"
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
          onClick={closeMessageModal}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "960px", maxWidth: "96%", maxHeight: "86vh", overflow: "auto" }}
          >
            <h2 style={{ marginTop: 0 }}>
              {messageDevice.isBulk
                ? `Send Message — ${messageDevice.recipients.length} Selected Devices`
                : `Send Message — ${messageDevice.operatorName || "Unknown operator"} - ${messageDevice.operatorId || "No operator ID"}`}
            </h2>
            <label style={{ display: "block" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                <input
                  type="checkbox"
                  checked={messageIsImage}
                  onChange={(event) => {
                    setMessageIsImage(event.target.checked);
                    setDeviceMessage("");
                    setImageFileName("");
                    setImageCaption("");
                    setMessageError("");
                  }}
                  disabled={sendingMessage}
                />
                Send image
              </span>
              {messageIsImage ? (
                <>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    onChange={selectMessageImage}
                    disabled={sendingMessage}
                    style={{ width: "100%", boxSizing: "border-box", marginTop: "6px", padding: "10px" }}
                    autoFocus
                  />
                  <small style={{ display: "block", marginTop: "8px", color: "#4b5563" }}>
                    {imageFileName ? `Selected: ${imageFileName}` : "PNG, JPG, GIF, or WebP — maximum 5 MB"}
                  </small>
                  <textarea
                    value={imageCaption}
                    onChange={(event) => setImageCaption(event.target.value)}
                    placeholder="Optional text to show above the image"
                    rows="3"
                    maxLength="500"
                    disabled={sendingMessage}
                    style={{ width: "100%", boxSizing: "border-box", marginTop: "12px", padding: "10px", resize: "vertical" }}
                  />
                </>
              ) : (
                <textarea
                  value={deviceMessage}
                  onChange={(event) => setDeviceMessage(event.target.value)}
                  placeholder="Type the information message to show on this device"
                  rows="5"
                  maxLength="500"
                  disabled={sendingMessage}
                  style={{ width: "100%", boxSizing: "border-box", marginTop: "6px", padding: "10px", resize: "vertical" }}
                  autoFocus
                />
              )}
            </label>
            {messageError && <p style={{ color: "#d93025", marginBottom: 0 }}>{messageError}</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button onClick={closeMessageModal} disabled={sendingMessage}>Cancel</button>
              <button
                onClick={sendDeviceMessage}
                disabled={sendingMessage || !deviceMessage.trim()}
                style={{ padding: "8px 16px", border: "none", borderRadius: "6px", background: "#2563eb", color: "#fff", cursor: "pointer" }}
              >
                {sendingMessage ? "Sending..." : "Send"}
              </button>
            </div>
          </div>
        </div>
      )}

      {keyDevice && (
        <div
          className="modal-overlay"
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
          onClick={closeKeyModal}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "400px", maxWidth: "90%" }}
          >
            <h2 style={{ marginTop: 0 }}>
              Send {keyType === "uninstall" ? "Uninstall" : "Unlock"} Key — {keyDevice.laptopName || keyDevice.deviceId}
            </h2>
            <label style={{ display: "block" }}>
              Numeric key
              <input
                type="password"
                inputMode="numeric"
                value={dynamicKey}
                onChange={(event) => setDynamicKey(event.target.value.replace(/\D/g, ""))}
                placeholder="4 to 20 digits"
                maxLength="20"
                disabled={sendingKey}
                autoFocus
                style={{ width: "100%", boxSizing: "border-box", marginTop: "6px", padding: "10px" }}
              />
            </label>
            {keyError && <p style={{ color: "#d93025", marginBottom: 0 }}>{keyError}</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button onClick={closeKeyModal} disabled={sendingKey}>Cancel</button>
              <button
                onClick={sendDynamicKey}
                disabled={sendingKey || !dynamicKey.trim()}
                style={{ padding: "8px 16px", border: "none", borderRadius: "6px", background: "#2563eb", color: "#fff", cursor: "pointer" }}
              >
                {sendingKey ? "Sending..." : "Send Key"}
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Edit Modal */}
      {editingDevice && (
        <div
          className="modal-overlay"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
          onClick={closeEditModal}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: "8px",
              padding: "24px",
              width: "400px",
              maxWidth: "90%",
            }}
          >
            <h2 style={{ marginTop: 0 }}>
              Edit Details — {editingDevice.laptopName || editingDevice.deviceId}
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {role === "superAdmin" && (
                <label>
                  Laptop Name
                  <input
                    type="text"
                    name="computerName"
                    value={editForm.computerName}
                    onChange={handleEditFormChange}
                    placeholder="Example: 02298-OCCL3508"
                    style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                  />
                  <small style={{ display: "block", marginTop: "4px", color: "#64748b" }}>
                    The trailing $ is added automatically.
                  </small>
                </label>
              )}
              <label>
                Station ID
                <input
                  type="text"
                  name="stationId"
                  value={editForm.stationId}
                  onChange={handleEditFormChange}
                  onBlur={handleStationIdBlur}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
                <small style={{ display: "block", marginTop: "4px", color: "#64748b" }}>
                  {masterLookupLoading ? "Looking up master details..." : "Changing the Station ID fills details from the master file when available."}
                </small>
                {masterLookupMessage && (
                  <small style={{ display: "block", marginTop: "4px", color: masterLookupMessage.startsWith("Operator") ? "#18864b" : "#b45309" }}>
                    {masterLookupMessage}
                  </small>
                )}
              </label>

              <label>
                Operator ID
                <input
                  type="text"
                  name="operatorId"
                  value={editForm.operatorId}
                  onChange={handleEditFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>

              <label>
                Operator Name
                <input
                  type="text"
                  name="operatorName"
                  value={editForm.operatorName}
                  onChange={handleEditFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>

              {isDistrictCoordinator ? (
                <label>
                  District Manager
                  <input
                    type="text"
                    value={editForm.distCoordinatorName || loggedInCoordinatorName}
                    readOnly
                    style={{ width: "100%", padding: "8px", marginTop: "4px", background: "#f5f5f5" }}
                  />
                </label>
              ) : (
                <>
                  <label>
                    District Manager (select by email)
                    <select
                      name="coordinatorEmail"
                      value={editForm.coordinatorEmail}
                      onChange={handleCoordinatorSelect}
                      style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                    >
                      <option value="">-- Select manager --</option>
                      {coordinators.map((c) => (
                        <option key={c._id} value={c.email}>
                          {c.email} {c.name ? `(${c.name})` : ""}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    District Manager Name
                    <input
                      type="text"
                      name="distCoordinatorName"
                      value={editForm.distCoordinatorName}
                      readOnly
                      style={{ width: "100%", padding: "8px", marginTop: "4px", background: "#f5f5f5" }}
                    />
                  </label>
                </>
              )}

              <label>
                District Name
                <input
                  type="text"
                  name="districtName"
                  value={editForm.districtName}
                  onChange={handleEditFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>

              <label>
                Block
                <input
                  type="text"
                  name="block"
                  value={editForm.block}
                  onChange={handleEditFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "20px",
              }}
            >
              <button
                onClick={closeEditModal}
                disabled={savingEdit}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "1px solid #ccc",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleEditSave}
                disabled={savingEdit}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "none",
                  background: "#2563eb",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}


      {showAddCoordinator && (
        <div
          className="modal-overlay"
          style={{
            position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 100,
          }}
          onClick={closeAddCoordinatorModal}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "400px", maxWidth: "90%" }}
          >
            <h2 style={{ marginTop: 0 }}>Add District Manager</h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label>
                Name
                <input
                  type="text"
                  name="name"
                  value={coordinatorForm.name}
                  onChange={handleCoordinatorFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={coordinatorForm.email}
                  onChange={handleCoordinatorFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>

              <label>
                Password
                <input
                  type="text"
                  name="password"
                  value={coordinatorForm.password}
                  onChange={handleCoordinatorFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>

              <label
               style={{ display:'none'}}
              >
                District Name1
                <input
                  type="text"
                  name="districtName"
                  value={coordinatorForm.districtName}
                  onChange={handleCoordinatorFormChange}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button
                onClick={closeAddCoordinatorModal}
                disabled={savingCoordinator}
                style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #ccc", background: "#fff", cursor: "pointer" }}
              >
                Cancel
              </button>

              <button
                onClick={handleAddCoordinator}
                disabled={savingCoordinator}
                style={{ padding: "8px 16px", borderRadius: "6px", border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" }}
              >
                {savingCoordinator ? "Creating..." : "Create Manager"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeviceRegistration && (
        <div
          className="modal-overlay"
          onClick={closeDeviceRegistrationModal}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "400px", maxWidth: "90%" }}
          >
            <h2 style={{ marginTop: 0 }}>Device Registration</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label>
                Device ID
                <input
                  type="text"
                  value={deviceRegistrationForm.deviceId}
                  onChange={(event) => setDeviceRegistrationForm((current) => ({ ...current, deviceId: event.target.value }))}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>
              <label>
                Laptop Name
                <input
                  type="text"
                  value={deviceRegistrationForm.laptopName}
                  onChange={(event) => setDeviceRegistrationForm((current) => ({ ...current, laptopName: event.target.value }))}
                  style={{ width: "100%", padding: "8px", marginTop: "4px" }}
                />
              </label>
              {deviceRegistrationError && <div style={{ color: "#dc2626", fontSize: "14px" }}>{deviceRegistrationError}</div>}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button onClick={closeDeviceRegistrationModal} disabled={registeringDevice} style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #ccc", background: "#fff", cursor: "pointer" }}>Cancel</button>
              <button onClick={registerDeviceManually} disabled={registeringDevice} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" }}>
                {registeringDevice ? "Registering..." : "Register Device"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showMasterFileUpload && (
        <div
          className="modal-overlay"
          onClick={closeMasterFileUploadModal}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "440px", maxWidth: "90%" }}
          >
            <h2 style={{ marginTop: 0 }}>Upload Master File (PreDeviceInfo)</h2>
            <p style={{ color: "#4b5563" }}>
              Upload the Excel master file. Existing Station IDs are updated and new Station IDs are added.
            </p>
            <p style={{ marginBottom: "8px", fontWeight: 600 }}>Excel format — keep these column names in the first row:</p>
            <div style={{ overflowX: "auto", border: "1px solid #d7dee8", borderRadius: "6px" }}>
              <table style={{ width: "100%", minWidth: "900px", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#1f4f8a", color: "#fff" }}>
                    <th style={{ padding: "9px", textAlign: "left" }}>stationId</th>
                    <th style={{ padding: "9px", textAlign: "left" }}>operatorId</th>
                    <th style={{ padding: "9px", textAlign: "left" }}>operatorName</th>
                    <th style={{ padding: "9px", textAlign: "left" }}>distCoordinatorEmail</th>
                    <th style={{ padding: "9px", textAlign: "left" }}>distCoordinatorName</th>
                    <th style={{ padding: "9px", textAlign: "left" }}>districtName</th>
                    <th style={{ padding: "9px", textAlign: "left" }}>block</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ background: "#f7faff" }}>
                    <td style={{ padding: "9px" }}>21005</td>
                    <td style={{ padding: "9px" }}>OCCL2005</td>
                    <td style={{ padding: "9px" }}>Operator Name</td>
                    <td style={{ padding: "9px" }}>manager@example.com</td>
                    <td style={{ padding: "9px" }}>Manager Name</td>
                    <td style={{ padding: "9px" }}>ANGUL</td>
                    <td style={{ padding: "9px" }}>ANGUL MPL</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <small style={{ display: "block", marginTop: "8px", color: "#596579" }}>Station ID is required. Column names are matched without spaces, dots, or capitalization differences.</small>
            <input
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={(event) => {
                setMasterFile(event.target.files?.[0] || null);
                setMasterFileUploadError("");
                setMasterFileUploadSuccess("");
              }}
              disabled={uploadingMasterFile}
              style={{ width: "100%", margin: "12px 0" }}
            />
            {masterFile && <p style={{ fontSize: "13px" }}>Selected: {masterFile.name}</p>}
            {masterFileUploadError && <p style={{ color: "#d93025" }}>{masterFileUploadError}</p>}
            {masterFileUploadSuccess && <p style={{ color: "#18864b" }}>{masterFileUploadSuccess}</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button onClick={closeMasterFileUploadModal} disabled={uploadingMasterFile}>Cancel</button>
              <button
                onClick={uploadMasterFile}
                disabled={!masterFile || uploadingMasterFile}
                style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "5px", padding: "8px 14px", cursor: uploadingMasterFile ? "wait" : "pointer" }}
              >
                {uploadingMasterFile ? "Uploading..." : "Upload and Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showInstallerUpload && (
        <div
          className="modal-overlay"
          onClick={closeInstallerUploadModal}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ background: "#fff", borderRadius: "8px", padding: "24px", width: "440px", maxWidth: "90%" }}
          >
            <h2 style={{ marginTop: 0 }}>Install New Version</h2>
            <p style={{ color: "#4b5563" }}>Upload the new LockDevices MSI installer. It will be saved on this server for the future automatic-update service.</p>
            <label style={{ display: "block", fontWeight: 600 }}>
              Installer version
              <input
                type="text"
                value={installerVersion}
                onChange={(event) => setInstallerVersion(event.target.value)}
                placeholder="Example: 1.0.27"
                disabled={uploadingInstaller}
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: "6px", padding: "8px" }}
              />
            </label>
            <input
              type="file"
              accept=".msi,application/x-msi"
              onChange={(event) => {
                const selectedFile = event.target.files?.[0] || null;
                setInstallerFile(selectedFile);
                if (selectedFile) {
                  const semanticVersionMatch = selectedFile.name.match(/(?:-|_)(\d+\.\d+\.\d+)\.msi$/i);
                  const buildNumberMatch = selectedFile.name.match(/(?:-|_)(\d+)\.msi$/i);
                  if (semanticVersionMatch) {
                    setInstallerVersion(semanticVersionMatch[1]);
                  } else if (buildNumberMatch) {
                    setInstallerVersion(`1.0.${buildNumberMatch[1]}`);
                  }
                }
                setInstallerUploadError("");
                setInstallerUploadSuccess("");
              }}
              disabled={uploadingInstaller}
              style={{ width: "100%", margin: "12px 0" }}
            />
            {installerFile && <p style={{ fontSize: "13px" }}>Selected: {installerFile.name}</p>}
            {uploadingInstaller && <div style={{ margin: "10px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}><span>Uploading installer…</span><span>{installerUploadProgress}%</span></div>
              <div style={{ height: "8px", background: "#e5e7eb", borderRadius: "8px", overflow: "hidden" }}><div style={{ width: `${installerUploadProgress}%`, height: "100%", background: "#2563eb", transition: "width 0.2s" }} /></div>
            </div>}
            {installerUploadError && <p style={{ color: "#d93025" }}>{installerUploadError}</p>}
            {installerUploadSuccess && <p style={{ color: "#18864b" }}>{installerUploadSuccess}</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button onClick={closeInstallerUploadModal} disabled={uploadingInstaller}>Cancel</button>
              <button onClick={uploadInstaller} disabled={!installerFile || !installerVersion.trim() || uploadingInstaller} style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "5px", padding: "8px 14px", cursor: uploadingInstaller ? "wait" : "pointer" }}>
                {uploadingInstaller ? "Uploading..." : "Upload MSI"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
