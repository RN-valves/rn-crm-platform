"use client";

import { useState, useEffect } from "react";
import Header from "../../components/Header";
import { crmApi } from "../../lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import {
  Activity,
  Server,
  Database,
  Webhook,
  ShieldCheck,
  CheckCircle2,
  Clock,
  FileText,
  Copy,
  Check,
  FileSpreadsheet,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const GOOGLE_APPS_SCRIPT_CODE = `function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(20000);
  try {
    var payload = JSON.parse(e.postData.contents || "{}");
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (payload.action === "upsert_lead" && payload.lead) {
      upsertRow(ss, payload.lead);
      return jsonOut({ success: true, mode: "single", leadNumber: payload.lead.leadNumber });
    }

    if (payload.action === "bulk_upsert" && Array.isArray(payload.leads)) {
      for (var i = 0; i < payload.leads.length; i++) {
        upsertRow(ss, payload.leads[i]);
      }
      return jsonOut({ success: true, mode: "bulk", count: payload.leads.length });
    }

    return jsonOut({ success: true, message: "RN Valves CRM Sheet Webhook Ready" });
  } catch (err) {
    return jsonOut({ success: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function upsertRow(ss, l) {
  var isEcomm = l.department === "ECOMMERCE";
  var tabName = isEcomm ? "E-Commerce Leads" : "Sheet1";
  var headers = isEcomm
    ? ["Lead ID", "Created At", "Inquiry Type", "Customer Name", "Phone", "E-Commerce Executive", "Status", "Order Value (INR)", "Notes / Order ID", "Last Updated"]
    : ["Lead ID", "Created At", "Customer Name", "Firm / Shop Name", "Phone", "Customer Type", "Product Category", "PIN Code", "Employee Code", "Assigned Executive", "Status", "Deal Value (INR)", "Next Follow-up", "Loss Reason", "Latest Remark", "Last Updated"];

  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#DCEBFF");
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#DCEBFF");
    sheet.setFrozenRows(1);
  }

  var cleanPhone = String(l.phone || "").replace(/^\\+?91[\\s\\-]?/, "");
  var rawType = String(l.businessType || "").trim();
  var lowerType = rawType.toLowerCase();
  var sheetType = (lowerType === "distributor" || lowerType === "distributer") ? "Channel partner" : (lowerType === "other" || lowerType === "others") ? "Others" : rawType;
  var lowExec = String(l.assignedExecutive || "").trim().toLowerCase();
  var fallbackCode = lowExec.indexOf("gaurav mishra") > -1 ? "RN01178-S"
    : lowExec.indexOf("gaurav") > -1 ? "RN1009"
    : lowExec.indexOf("abhay") > -1 ? "RN01153"
    : lowExec.indexOf("pavani") > -1 ? "1026"
    : lowExec.indexOf("arpita") > -1 ? "RN00722"
    : (lowExec.indexOf("khusi") > -1 || lowExec.indexOf("khushi") > -1) ? "RN01165"
    : (lowExec.indexOf("amit") > -1 && lowExec.indexOf("patel") === -1) ? "ML00009"
    : lowExec.indexOf("vinod") > -1 ? "ML00005"
    : lowExec.indexOf("danish") > -1 ? "582"
    : lowExec.indexOf("pradeep") > -1 ? "RN01140" : "";
  var empCode = l.employeeCode || l.state || fallbackCode;
  var rowValues = isEcomm
    ? [l.leadNumber, l.createdAt, sheetType, l.customerName, cleanPhone, l.assignedExecutive, l.status, l.estimatedValue || 0, l.latestRemark || "", l.updatedAt]
    : [l.leadNumber, l.createdAt, l.customerName, l.businessName || "", cleanPhone, sheetType, l.productCategory, l.pincode || "", empCode, l.assignedExecutive, l.status, l.estimatedValue || 0, l.followupDate || "", l.lossReason || "", l.latestRemark || "", l.updatedAt];

  var lastRow = sheet.getLastRow();
  var targetRowIndex = -1;
  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var r = 0; r < ids.length; r++) {
      if (String(ids[r][0]).trim() === String(l.leadNumber).trim()) {
        targetRowIndex = r + 2;
        break;
      }
    }
  }

  if (targetRowIndex > 0) {
    sheet.getRange(targetRowIndex, 1, 1, rowValues.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

export default function SettingsAndHealth() {
  const [health, setHealth] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState(null);
  const [restartingWa, setRestartingWa] = useState(false);

  // Google Sheets Live Sync State
  const [sheetCfg, setSheetCfg] = useState({
    webhookUrl: "",
    sheetUrl: "",
    isEnabled: true,
    syncB2bLeads: true,
    syncEcommerceLeads: true,
    lastSyncedAt: null,
    lastSyncStatus: "idle",
    lastSyncMessage: "",
    totalSyncedCount: 0,
  });
  const [savingSheet, setSavingSheet] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [sheetBanner, setSheetBanner] = useState(null);
  const [showScriptGuide, setShowScriptGuide] = useState(false);

  const handleRestartWhatsApp = async () => {
    setRestartingWa(true);
    try {
      await crmApi.restartWhatsApp();
      await fetchHealth();
    } catch (err) {
      alert(err.message || "Failed to restart WhatsApp instance");
    } finally {
      setRestartingWa(false);
    }
  };

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const [healthRes, logsRes, gsRes] = await Promise.all([
        crmApi.getSystemHealth(),
        crmApi.getAuditLogs(),
        crmApi.getGoogleSheetsConfig().catch(() => null),
      ]);
      setHealth(healthRes);
      setAuditLogs(logsRes.logs || []);
      if (gsRes?.config) {
        setSheetCfg(gsRes.config);
      }
    } catch (err) {
      console.error("Health fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSheetConfig = async (e) => {
    e?.preventDefault();
    setSavingSheet(true);
    setSheetBanner(null);
    try {
      const res = await crmApi.updateGoogleSheetsConfig(sheetCfg);
      setSheetBanner({ type: "success", text: res.message || "Google Sheets settings saved!" });
      await fetchHealth();
    } catch (err) {
      setSheetBanner({ type: "error", text: err.message || "Failed to save settings" });
    } finally {
      setSavingSheet(false);
    }
  };

  const handleBulkSyncSheets = async () => {
    setSyncingSheet(true);
    setSheetBanner(null);
    try {
      const res = await crmApi.syncAllLeadsToGoogleSheets({
        webhookUrl: sheetCfg.webhookUrl,
        sheetUrl: sheetCfg.sheetUrl,
      });
      setSheetBanner({ type: "success", text: res.message || "All leads synced to Google Sheet!" });
      await fetchHealth();
    } catch (err) {
      setSheetBanner({ type: "error", text: err.message || "Sync failed" });
    } finally {
      setSyncingSheet(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-slate-50 dark:bg-slate-950 transition-colors">
      <Header
        title="System Health & Integrations"
        subtitle="Live connection diagnostics for Evolution API, Chatwoot, Redis Queues, and Security Trail"
        onRefresh={fetchHealth}
        loading={loading}
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto w-full">
        {/* Service Diagnostics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Evolution API */}
          <Card hover>
            <CardContent className="p-5 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Evolution API
                </span>
                <Server
                  className={`w-5 h-5 ${
                    health?.services?.evolutionApi?.status === "open"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-500"
                  }`}
                />
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        health?.services?.evolutionApi?.status === "open"
                          ? "bg-emerald-500 animate-pulse"
                          : health?.services?.evolutionApi?.status === "connecting"
                          ? "bg-amber-500 animate-ping"
                          : "bg-rose-500"
                      }`}
                    ></span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      RNchat ({health?.services?.evolutionApi?.status || "checking..."})
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    Auto-Heal Watchdog ON
                  </p>
                  <button
                    type="button"
                    disabled={restartingWa}
                    onClick={handleRestartWhatsApp}
                    className="px-2.5 py-1 rounded-lg bg-[#DCEBFF] dark:bg-rn-900/60 text-slate-900 dark:text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
                  >
                    {restartingWa ? "Reconnecting..." : "Reconnect"}
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Chatwoot */}
          <Card hover>
            <CardContent className="p-5 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Chatwoot Inbox
                </span>
                <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    API Channel Active
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Shared Agent Desk
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Redis & Queues */}
          <Card hover>
            <CardContent className="p-5 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  BullMQ Queues
                </span>
                <Server className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    5 Active Queues
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Exponential Backoff
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Dual Database */}
          <Card hover>
            <CardContent className="p-5 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Databases
                </span>
                <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    Dual MongoDB
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  CRM + Read-Only eCommerce
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Google Sheets Real-Time Auto-Sync Card */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Google Sheets Live Lead Auto-Sync</span>
                  {sheetCfg.isEnabled && sheetCfg.webhookUrl ? (
                    <Badge variant="success" size="xs">
                      Auto-Sync Active
                    </Badge>
                  ) : (
                    <Badge variant="neutral" size="xs">
                      Setup Pending
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  Automatically uploads every new & updated B2B and E-Commerce lead directly into your Google Sheet in real time (zero duplicates).
                </CardDescription>
              </div>
              {sheetCfg.sheetUrl && (
                <a
                  href={sheetCfg.sheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-100 transition-colors shrink-0"
                >
                  <span>Open Google Sheet</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4 text-xs">
            {sheetBanner && (
              <div
                className={`p-3 rounded-xl border font-semibold flex items-center justify-between ${
                  sheetBanner.type === "success"
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                    : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
                }`}
              >
                <span>{sheetBanner.text}</span>
              </div>
            )}

            {/* 2-Minute Setup Guide Accordion */}
            <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowScriptGuide((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800 transition-colors"
              >
                <span>📋 2-Minute Google Sheet Setup Instructions & Apps Script Code</span>
                {showScriptGuide ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showScriptGuide && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-slate-200/70 dark:border-slate-800">
                  <ol className="list-decimal pl-4 space-y-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
                    <li>
                      Open your Google Sheet and click <strong>Extensions → Apps Script</strong>.
                    </li>
                    <li>
                      Delete any existing code in <code>Code.gs</code>, click{" "}
                      <strong>Copy Apps Script</strong> below, and paste it in.
                    </li>
                    <li>
                      Click <strong>Deploy → New deployment</strong> → Select type:{" "}
                      <strong>Web app</strong> → Execute as: <strong>Me</strong> → Who has access:{" "}
                      <strong>Anyone</strong> → Click <strong>Deploy</strong>.
                    </li>
                    <li>
                      Copy the generated <strong>Web app URL</strong> (
                      <code>https://script.google.com/macros/s/.../exec</code>) and paste it below!
                    </li>
                  </ol>

                  <div className="relative">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Apps Script (Code.gs)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(GOOGLE_APPS_SCRIPT_CODE, "gas_code")}
                        className="px-2.5 py-1 rounded-lg bg-[#DCEBFF] dark:bg-rn-900/60 text-slate-900 dark:text-white font-semibold text-[11px] inline-flex items-center gap-1.5 hover:opacity-90"
                      >
                        {copiedKey === "gas_code" ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Apps Script</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] max-h-48 overflow-y-auto leading-relaxed">
                      {GOOGLE_APPS_SCRIPT_CODE}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSaveSheetConfig} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Apps Script Web App URL *
                  </label>
                  <input
                    type="url"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value={sheetCfg.webhookUrl || ""}
                    onChange={(e) =>
                      setSheetCfg({ ...sheetCfg, webhookUrl: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-[#1091d0]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Google Sheet Link (Optional Quick-Open Shortcut)
                  </label>
                  <input
                    type="url"
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    value={sheetCfg.sheetUrl || ""}
                    onChange={(e) =>
                      setSheetCfg({ ...sheetCfg, sheetUrl: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#1091d0]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={sheetCfg.isEnabled !== false}
                      onChange={(e) =>
                        setSheetCfg({ ...sheetCfg, isEnabled: e.target.checked })
                      }
                      className="rounded accent-[#1091d0]"
                    />
                    <span>Enable Live Auto-Sync</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={sheetCfg.syncB2bLeads !== false}
                      onChange={(e) =>
                        setSheetCfg({ ...sheetCfg, syncB2bLeads: e.target.checked })
                      }
                      className="rounded accent-[#1091d0]"
                    />
                    <span>B2B Pipeline Leads Tab</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={sheetCfg.syncEcommerceLeads !== false}
                      onChange={(e) =>
                        setSheetCfg({ ...sheetCfg, syncEcommerceLeads: e.target.checked })
                      }
                      className="rounded accent-[#1091d0]"
                    />
                    <span>E-Commerce Leads Tab</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    loading={savingSheet}
                  >
                    {savingSheet ? "Saving..." : "Save Settings"}
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    icon={RefreshCw}
                    loading={syncingSheet}
                    onClick={handleBulkSyncSheets}
                  >
                    {syncingSheet ? "Uploading Leads..." : "Sync All Existing Leads Now"}
                  </Button>
                </div>
              </div>

              {sheetCfg.lastSyncMessage && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Status:{" "}
                    <strong
                      className={
                        sheetCfg.lastSyncStatus === "error"
                          ? "text-rose-600"
                          : "text-emerald-600"
                      }
                    >
                      {sheetCfg.lastSyncMessage}
                    </strong>
                  </span>
                  {sheetCfg.lastSyncedAt && (
                    <span>
                      Last Synced: {new Date(sheetCfg.lastSyncedAt).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Webhooks Endpoints Card */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Webhook className="w-4 h-4 text-rn-600" />
                <span>Active Webhook Listeners</span>
              </CardTitle>
              <CardDescription>
                Incoming webhooks routed to CRM workers
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 font-mono text-xs">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/90 dark:border-slate-800 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-slate-400 font-sans block">
                  Evolution API Inbound Webhook
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  POST /api/webhooks/evolution
                </span>
              </div>
              <button
                onClick={() => handleCopy("/api/webhooks/evolution", "evo")}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                title="Copy endpoint"
              >
                {copiedKey === "evo" ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/90 dark:border-slate-800 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-slate-400 font-sans block">
                  Chatwoot Agent Event Webhook
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  POST /api/webhooks/chatwoot
                </span>
              </div>
              <button
                onClick={() => handleCopy("/api/webhooks/chatwoot", "chatwoot")}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                title="Copy endpoint"
              >
                {copiedKey === "chatwoot" ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Audit Trail */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Security & Activity Audit Logs</CardTitle>
              <CardDescription>
                Real-time trace of human agent takeovers, lead movements, and AI actions
              </CardDescription>
            </div>
            <Badge variant="neutral" size="sm">
              {auditLogs.length} Events Logged
            </Badge>
          </CardHeader>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-6 py-3.5">Actor</th>
                  <th className="px-6 py-3.5">Action Taken</th>
                  <th className="px-6 py-3.5">Target Entity</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-10 text-center text-slate-400 dark:text-slate-500 text-xs"
                    >
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr
                      key={log._id || log.createdAt}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-6 py-3.5 font-bold text-slate-900 dark:text-white">
                        {log.actorName}
                      </td>
                      <td className="px-6 py-3.5">
                        <Badge variant="primary" size="xs">
                          {log.action}
                        </Badge>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-slate-600 dark:text-slate-400">
                        {log.entityId}
                      </td>
                      <td className="px-6 py-3.5 text-slate-400 font-mono">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </main>
    </div>
  );
}
