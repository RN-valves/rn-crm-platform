import http from "http";
import https from "https";
import { getIntegrationSettingModel } from "../../models/IntegrationSetting.js";
import { getCrmConnection } from "../../database/connections.js";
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
  if (norm.includes("gaurav mishra")) return "RN01178-S";
  if (norm.includes("gaurav")) return "RN1009";
  if (norm.includes("amit") && !norm.includes("patel")) return "ML00009";
  if (norm.includes("vinod")) return "ML00005";
  if (norm.includes("danish")) return "582";
  if (norm.includes("arpita")) return "RN00722";
  if (norm.includes("khusi") || norm.includes("khushi")) return "RN01165";
  if (norm.includes("pradeep")) return "RN01140";
  if (norm.includes("abhay")) return "RN01153";
  if (norm.includes("pavani")) return "1026";
  return "";
}

export function mapCustomerTypeForSheet(rawType: string, isEcomm = false): string {
  const clean = String(rawType || "").trim();
  if (!clean) {
    return isEcomm ? "Personal Use" : "Dealer";
  }
  const lower = clean.toLowerCase();
  if (lower === "distributor" || lower === "distributer") {
    return "Channel partner";
  }
  if (lower === "other" || lower === "others") {
    return "Others";
  }
  return clean;
}

export function formatLeadForSheet(lead: any) {
  const isEcomm = isEcommerceLead(lead);
  const notesArr = Array.isArray(lead.internalNotes) ? lead.internalNotes : [];
  const latestNote = notesArr.length > 0 ? notesArr[notesArr.length - 1] : lead.requirementDescription || "";
  const assignedExec = lead.assignedEmployeeName || "Unassigned";
  const rawEmpCode = String(lead.employeeCode || "").trim() || resolveEmployeeCode(assignedExec);
  const empCode =
    rawEmpCode === "ML0099"
      ? "RN00722"
      : rawEmpCode === "ML00000"
      ? "RN01165"
      : rawEmpCode;
  const cleanPhone10 = stripIndiaPrefix(lead.phone || "");
  const sheetCustomerType = mapCustomerTypeForSheet(lead.businessType, isEcomm);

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
    businessType: sheetCustomerType,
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Native Node.js HTTP/HTTPS request with explicit IPv4 forcing (family: 4)
 * and proper Google Apps Script 302 redirect handling.
 * Avoids Node fetch/undici's 10s IPv6 ConnectTimeoutError inside Docker.
 */
function requestIpv4WithRedirects(
  targetUrl: string,
  method: "POST" | "GET",
  bodyStr: string | null,
  timeoutMs: number,
  redirectsLeft = 5
): Promise<{ status: number; rawText: string }> {
  return new Promise((resolve, reject) => {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl);
    } catch {
      return reject(new Error(`Invalid Google Sheet webhook URL: ${targetUrl}`));
    }

    const isHttps = parsedUrl.protocol === "https:";
    const transport = isHttps ? https : http;
    const payloadBuf = method === "POST" && bodyStr !== null ? Buffer.from(bodyStr, "utf8") : null;

    const headers: Record<string, string | number> = {
      Accept: "application/json, text/plain, */*",
      "User-Agent": "RN-CRM-SheetSync/2.0",
    };
    if (payloadBuf) {
      headers["Content-Type"] = "text/plain;charset=utf-8";
      headers["Content-Length"] = payloadBuf.length;
    }

    const req = transport.request(
      {
        protocol: parsedUrl.protocol,
        hostname: parsedUrl.hostname,
        port: parsedUrl.port ? Number(parsedUrl.port) : isHttps ? 443 : 80,
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method,
        headers,
        family: 4, // Force IPv4 so Docker bridge never stalls on IPv6 AAAA records
        timeout: timeoutMs,
      },
      (res) => {
        const status = res.statusCode || 0;
        const location = res.headers.location;

        if (
          location &&
          [301, 302, 303, 307, 308].includes(status) &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = new URL(location, parsedUrl).toString();
          // Google Apps Script responds to POST /exec with 302 -> GET script.googleusercontent.com/macros/echo
          const nextMethod: "POST" | "GET" =
            status === 307 || status === 308 ? method : "GET";
          const nextBody = nextMethod === "POST" ? bodyStr : null;
          requestIpv4WithRedirects(nextUrl, nextMethod, nextBody, timeoutMs, redirectsLeft - 1)
            .then(resolve)
            .catch(reject);
          return;
        }

        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on("end", () => {
          resolve({ status, rawText: Buffer.concat(chunks).toString("utf8") });
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`Google Apps Script request timed out after ${timeoutMs}ms`));
    });
    req.on("error", (err) => reject(err));

    if (payloadBuf) {
      req.write(payloadBuf);
    }
    req.end();
  });
}

async function postToAppsScript(
  webhookUrl: string,
  payload: any,
  timeoutMs = 20000,
  maxAttempts = 3
): Promise<{ ok: boolean; data?: any; error?: string }> {
  const bodyStr = JSON.stringify(payload);
  let lastError = "Failed to connect to Google Sheet webhook";

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const { status, rawText } = await requestIpv4WithRedirects(
        webhookUrl,
        "POST",
        bodyStr,
        timeoutMs
      );

      let parsed: any = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { raw: rawText.slice(0, 200) };
      }

      if (status >= 200 && status < 300 && parsed?.success !== false) {
        return { ok: true, data: parsed };
      }

      lastError = parsed?.error || `Google Apps Script returned HTTP ${status}`;
      const isRetryableHttp = status === 429 || status >= 500 || status === 0;
      if (!isRetryableHttp || attempt === maxAttempts) {
        return { ok: false, error: lastError };
      }
    } catch (err: any) {
      const code = err?.code || err?.cause?.code || "";
      const detail = err?.cause?.message || err?.message || "Unknown network error";
      lastError = code ? `${detail} (${code})` : detail;
      if (attempt === maxAttempts) {
        return { ok: false, error: lastError };
      }
    }

    // Exponential backoff before retry: 1.5s -> 4s
    await sleep(attempt === 1 ? 1500 : 4000);
  }

  return { ok: false, error: lastError };
}

async function markLeadsSheetSynced(leadIds: any[]): Promise<void> {
  if (!leadIds.length) return;
  try {
    const db = getCrmConnection();
    if (!db || db.readyState !== 1) return;
    await db.collection("leads").updateMany(
      { _id: { $in: leadIds } },
      { $set: { googleSheetSyncedAt: new Date() } }
    );
  } catch {
    // Non-fatal metadata update
  }
}

/**
 * Real-time non-blocking single lead upsert (triggered automatically on Lead create/update)
 */
export async function syncLeadToGoogleSheet(leadDoc: any): Promise<boolean> {
  try {
    if (!leadDoc || isCorporateBotNumber(leadDoc.phone)) return false;

    const cfg = await getActiveSheetConfig();
    if (!cfg.isEnabled || !cfg.webhookUrl) return false;

    const isEcomm = isEcommerceLead(leadDoc);
    if (isEcomm && !cfg.syncEcommerceLeads) return false;
    if (!isEcomm && !cfg.syncB2bLeads) return false;

    const row = formatLeadForSheet(leadDoc);
    const result = await postToAppsScript(cfg.webhookUrl, {
      action: "upsert_lead",
      lead: row,
    });

    const Model = getIntegrationSettingModel();
    if (result.ok) {
      if (leadDoc._id) {
        await markLeadsSheetSynced([leadDoc._id]);
      }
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
      return true;
    } else {
      console.warn(`[GoogleSheetSync] Failed syncing ${row.leadNumber} after retries: ${result.error}`);
      await Model.updateOne(
        { key: "google_sheets" },
        {
          $set: {
            lastSyncStatus: "error",
            lastSyncMessage: `${row.leadNumber}: ${result.error || "Sync failed"}`,
          },
        }
      ).catch(() => {});
      return false;
    }
  } catch (err: any) {
    console.warn("[GoogleSheetSync] Background sync notice:", err.message);
    return false;
  }
}

let catchupTimer: NodeJS.Timeout | null = null;
let catchupRunning = false;

/**
 * Periodic auto-catchup worker: finds any recent leads (last 7 days) whose
 * Google Sheet sync failed or was missed and automatically pushes them.
 */
export async function runGoogleSheetCatchupOnce(): Promise<number> {
  if (catchupRunning) return 0;
  catchupRunning = true;
  let synced = 0;

  try {
    const cfg = await getActiveSheetConfig();
    if (!cfg.isEnabled || !cfg.webhookUrl) return 0;

    const db = getCrmConnection();
    if (!db || db.readyState !== 1) return 0;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const pendingLeads = await db
      .collection("leads")
      .find({
        createdAt: { $gte: sevenDaysAgo },
        $or: [
          { googleSheetSyncedAt: { $exists: false } },
          { googleSheetSyncedAt: null },
          { $expr: { $gt: ["$updatedAt", "$googleSheetSyncedAt"] } },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(25)
      .toArray();

    const validPending = pendingLeads.filter((l) => !isCorporateBotNumber(l.phone));
    if (validPending.length > 0) {
      const formattedBatch = validPending.map(formatLeadForSheet);
      const batchRes = await postToAppsScript(
        cfg.webhookUrl,
        {
          action: "bulk_upsert",
          leads: formattedBatch,
        },
        30000
      );
      if (batchRes.ok) {
        synced = validPending.length;
        await markLeadsSheetSynced(validPending.map((l) => l._id).filter(Boolean));
        const Model = getIntegrationSettingModel();
        await Model.updateOne(
          { key: "google_sheets" },
          {
            $set: {
              lastSyncedAt: new Date(),
              lastSyncStatus: "success",
              lastSyncMessage: `Auto-catchup synced ${synced} lead(s)`,
            },
            $inc: { totalSyncedCount: synced },
          },
          { upsert: true }
        ).catch(() => {});
      }
    }

    if (synced > 0) {
      console.log(`✅ [GoogleSheetSync] Catch-up automatically synced ${synced} missed lead(s) to Google Sheets.`);
    }
  } catch (err: any) {
    console.warn("[GoogleSheetSync] Catch-up notice:", err.message);
  } finally {
    catchupRunning = false;
  }

  return synced;
}

export function startGoogleSheetAutoCatchup(intervalMs = 5 * 60 * 1000): void {
  if (catchupTimer) return;
  // First pass 30s after DB init, then every 5 minutes
  setTimeout(() => {
    runGoogleSheetCatchupOnce().catch(() => {});
  }, 30000);
  catchupTimer = setInterval(() => {
    runGoogleSheetCatchupOnce().catch(() => {});
  }, intervalMs);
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

  const validLeadDocs = (leads || [])
    .filter((l) => !isCorporateBotNumber(l.phone))
    .filter((l) => {
      const isEcomm = isEcommerceLead(l);
      if (isEcomm && !cfg.syncEcommerceLeads) return false;
      if (!isEcomm && !cfg.syncB2bLeads) return false;
      return true;
    });

  const cleanLeads = validLeadDocs.map(formatLeadForSheet);
  const validLeadIds = validLeadDocs.map((l) => l._id).filter(Boolean);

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
    await markLeadsSheetSynced(validLeadIds);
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
