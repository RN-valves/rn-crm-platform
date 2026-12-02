import { getIntegrationSettingModel } from "../../models/IntegrationSetting.js";
import { isCorporateBotNumber } from "../botFilter.js";

let cachedConfig: {
  expiresAt: number;
  webhookUrl: string;
  sheetUrl: string;
  isEnabled: boolean;
  syncB2bLeads: boolean;
  syncEcommerceLeads: boolean;
} | null = null;

export function invalidateGoogleSheetConfigCache(): void {
  cachedConfig = null;
}

function isEcommerceLead(lead: any): boolean {
  if (!lead) return false;
  if (lead.department === "ECOMMERCE") return true;
  if (lead.businessType === "Personal Use" || lead.businessType === "Website Order") return true;
  if (lead.leadSource === "WhatsApp_Ecommerce") return true;
  if (/kanika|tammana|tamanna|e-commerce|ecommerce/i.test(lead.assignedEmployeeName || "")) {
    return true;
  }
  return false;
}

export function stripIndiaPrefix(phone: string): string {
  const raw = String(phone || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length > 10 && raw.startsWith("+91")) {
    return digits.replace(/^91/, "");
  }
  if (digits.length === 10) {
    return digits;
  }
  return raw.replace(/^\+?91[\s\-]?/, "").trim();
}

export function resolveEmployeeCode(execName: string): string {
  const norm = String(execName || "").trim().toLowerCase();
  if (!norm || norm === "unassigned") return "";
  if (norm.includes("amit") && !norm.includes("patel")) return "ML00009";
  if (norm.includes("vinod")) return "ML00005";
  if (norm.includes("danish")) return "582";
  if (norm.includes("gaurav")) return "RN1009";
  if (norm.includes("arpita")) return "ML0099";
  if (norm.includes("khusi") || norm.includes("khushi")) return "ML00000";
  if (norm.includes("pradeep")) return "RN01140";
  return "";
}

export function formatLeadForSheet(lead: any) {
  const isEcomm = isEcommerceLead(lead);
  const notesArr = Array.isArray(lead.internalNotes) ? lead.internalNotes : [];
  const latestNote = notesArr.length > 0 ? notesArr[notesArr.length - 1] : lead.requirementDescription || "";
  const assignedExec = lead.assignedEmployeeName || "Unassigned";
  const empCode = lead.employeeCode || resolveEmployeeCode(assignedExec);
  const cleanPhone10 = stripIndiaPrefix(lead.phone || "");

  return {
    leadNumber: lead.leadNumber || String(lead._id || ""),
    sheetTab: isEcomm ? "E-Commerce Leads" : "Sheet1",
    department: isEcomm ? "ECOMMERCE" : "B2B_SALES",
    createdAt: lead.createdAt
      ? new Date(lead.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
      : new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    updatedAt: lead.updatedAt
      ? new Date(lead.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
      : new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    customerName: lead.customerName || "Customer",
    businessName: lead.businessName || "",
    phone: cleanPhone10,
    businessType: lead.businessType || (isEcomm ? "Personal Use" : "Dealer"),
    productCategory: lead.productCategory || "All Categories",
    pincode: lead.pincode || "",
    employeeCode: empCode,
    // Backward-compatible with existing deployed Apps Script (maps column 9 to Employee Code instead of State / Territory)
    state: empCode,
    city: "",
    assignedExecutive: assignedExec,
    repPhone: stripIndiaPrefix(lead.repPhone || ""),
    status: lead.status || "NEW",
    priority: lead.priority || "MEDIUM",
    estimatedValue: Number(lead.estimatedValue) || 0,
    followupDate: lead.followupDate
      ? new Date(lead.followupDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })
      : "",
    lossReason: lead.lossReason || "",
    latestRemark: latestNote,
    leadSource: lead.leadSource || "WhatsApp_Inbound",
  };
}

const DEFAULT_SHEET_WEBHOOK_URL =
  "https://script.google.com/macros/s/AKfycbxJBZ4a3uqxEK2RQ4BF5M8S_yZ5MYpIYnIoGYR28Qj1jE-Qer5cKQHA1pXfDcVaV1SGAQ/exec";
const DEFAULT_SHEET_LINK =
  "https://docs.google.com/spreadsheets/d/166eUgZ50tvTxJw0iQD70zE9Xc6fdGg3Kx6c4WBHwhMw/edit";

async function getActiveSheetConfig() {
  if (cachedConfig && cachedConfig.expiresAt > Date.now()) {
    return cachedConfig;
  }

  try {
    const Model = getIntegrationSettingModel();
    const doc = await Model.findOne({ key: "google_sheets" }).lean();
    const envUrl = (process.env.GOOGLE_SHEET_WEBHOOK_URL || DEFAULT_SHEET_WEBHOOK_URL).trim();

    const cfg = {
      expiresAt: Date.now() + 15000,
      webhookUrl: (doc?.webhookUrl || envUrl || "").trim(),
      sheetUrl: (doc?.sheetUrl || DEFAULT_SHEET_LINK).trim(),
      isEnabled: doc ? Boolean(doc.isEnabled) : true,
      syncB2bLeads: doc?.syncB2bLeads !== false,
      syncEcommerceLeads: doc?.syncEcommerceLeads !== false,
    };
    cachedConfig = cfg;
    return cfg;
  } catch {
    const envUrl = (process.env.GOOGLE_SHEET_WEBHOOK_URL || DEFAULT_SHEET_WEBHOOK_URL).trim();
    return {
      expiresAt: Date.now() + 5000,
      webhookUrl: envUrl,
      sheetUrl: DEFAULT_SHEET_LINK,
      isEnabled: true,
      syncB2bLeads: true,
      syncEcommerceLeads: true,
    };
  }
}

async function postToAppsScript(webhookUrl: string, payload: any, timeoutMs = 15000): Promise<{ ok: boolean; data?: any; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timer);
    const rawText = await res.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { raw: rawText.slice(0, 200) };
    }
    if (!res.ok || parsed?.success === false) {
      return {
        ok: false,
        error: parsed?.error || `Google Apps Script returned HTTP ${res.status}`,
      };
    }
    return { ok: true, data: parsed };
  } catch (err: any) {
    clearTimeout(timer);
    return { ok: false, error: err.message || "Failed to connect to Google Sheet webhook" };
  }
}

/**
 * Real-time non-blocking single lead upsert (triggered automatically on Lead create/update)
 */
export async function syncLeadToGoogleSheet(leadDoc: any): Promise<void> {
  try {
    if (!leadDoc || isCorporateBotNumber(leadDoc.phone)) return;

    const cfg = await getActiveSheetConfig();
    if (!cfg.isEnabled || !cfg.webhookUrl) return;

    const isEcomm = isEcommerceLead(leadDoc);
    if (isEcomm && !cfg.syncEcommerceLeads) return;
    if (!isEcomm && !cfg.syncB2bLeads) return;

    const row = formatLeadForSheet(leadDoc);
    const result = await postToAppsScript(cfg.webhookUrl, {
      action: "upsert_lead",
      lead: row,
    });

    const Model = getIntegrationSettingModel();
    if (result.ok) {
      await Model.updateOne(
        { key: "google_sheets" },
        {
          $set: {
            lastSyncedAt: new Date(),
            lastSyncStatus: "success",
            lastSyncMessage: `Auto-synced ${row.leadNumber} (${row.customerName} — ${row.status})`,
          },
          $inc: { totalSyncedCount: 1 },
        },
        { upsert: true }
      ).catch(() => {});
    } else {
      await Model.updateOne(
        { key: "google_sheets" },
        {
          $set: {
            lastSyncStatus: "error",
            lastSyncMessage: result.error || "Sync failed",
          },
        }
      ).catch(() => {});
    }
  } catch (err: any) {
    console.warn("[GoogleSheetSync] Background sync notice:", err.message);
  }
}

/**
 * Bulk sync all existing CRM leads (B2B + E-Commerce) to Google Sheet on demand
 */
export async function bulkSyncAllLeadsToGoogleSheet(leads: any[], overrideWebhookUrl?: string): Promise<{
  success: boolean;
  syncedCount: number;
  b2bCount: number;
  ecommerceCount: number;
  error?: string;
}> {
  const cfg = await getActiveSheetConfig();
  const targetUrl = (overrideWebhookUrl || cfg.webhookUrl || "").trim();

  if (!targetUrl) {
    return {
      success: false,
      syncedCount: 0,
      b2bCount: 0,
      ecommerceCount: 0,
      error: "Please paste and save your Google Apps Script Web App URL first.",
    };
  }

  const cleanLeads = (leads || [])
    .filter((l) => !isCorporateBotNumber(l.phone))
    .filter((l) => {
      const isEcomm = isEcommerceLead(l);
      if (isEcomm && !cfg.syncEcommerceLeads) return false;
      if (!isEcomm && !cfg.syncB2bLeads) return false;
      return true;
    })
    .map(formatLeadForSheet);

  const b2bCount = cleanLeads.filter((l) => l.department === "B2B_SALES").length;
  const ecommerceCount = cleanLeads.filter((l) => l.department === "ECOMMERCE").length;

  // Send in fast 25-row batches so Apps Script never hits a 30s timeout even on 1,000+ leads
  const CHUNK_SIZE = 25;
  for (let i = 0; i < cleanLeads.length; i += CHUNK_SIZE) {
    const chunk = cleanLeads.slice(i, i + CHUNK_SIZE);
    const chunkRes = await postToAppsScript(
      targetUrl,
      {
        action: "bulk_upsert",
        leads: chunk,
      },
      30000
    );
    if (!chunkRes.ok) {
      const Model = getIntegrationSettingModel();
      await Model.updateOne(
        { key: "google_sheets" },
        {
          $set: {
            lastSyncStatus: "error",
            lastSyncMessage: chunkRes.error || "Bulk sync failed",
          },
        },
        { upsert: true }
      ).catch(() => {});

      return {
        success: false,
        syncedCount: i,
        b2bCount,
        ecommerceCount,
        error: chunkRes.error || "Failed to push leads batch to Google Sheet",
      };
    }
  }

  const result: { ok: boolean; error?: string } = { ok: true };

  const Model = getIntegrationSettingModel();
  if (result.ok) {
    await Model.updateOne(
      { key: "google_sheets" },
      {
        $set: {
          lastSyncedAt: new Date(),
          lastSyncStatus: "success",
          lastSyncMessage: `Synced ${cleanLeads.length} leads (${b2bCount} B2B + ${ecommerceCount} E-Commerce)`,
        },
        $inc: { totalSyncedCount: cleanLeads.length },
      },
      { upsert: true }
    ).catch(() => {});

    return {
      success: true,
      syncedCount: cleanLeads.length,
      b2bCount,
      ecommerceCount,
    };
  }

  await Model.updateOne(
    { key: "google_sheets" },
    {
      $set: {
        lastSyncStatus: "error",
        lastSyncMessage: result.error || "Bulk sync failed",
      },
    },
    { upsert: true }
  ).catch(() => {});

  return {
    success: false,
    syncedCount: 0,
    b2bCount: 0,
    ecommerceCount: 0,
    error: result.error || "Failed to push leads to Google Sheet",
  };
}
