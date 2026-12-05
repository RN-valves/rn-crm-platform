import dns from "dns";
import mongoose, { Connection } from "mongoose";
import { config } from "../config/env.js";

// Direct shard & microservice DNS accelerator: Bypasses Docker DNS latency/failures
const ATLAS_HOST_MAP: Record<string, string> = {
  // MongoDB Atlas Shards
  "ac-k85qtjy-shard-00-00.jbtr81i.mongodb.net": "159.41.242.133",
  "ac-k85qtjy-shard-00-01.jbtr81i.mongodb.net": "159.41.242.144",
  "ac-k85qtjy-shard-00-02.jbtr81i.mongodb.net": "159.41.242.157",
  "rncluster.jbtr81i.mongodb.net": "159.41.242.133",

  // Evolution API & Internal Microservices
  "wa-api.rnvalves.com": "104.21.31.167",
  "crm-api.rnvalves.com": "104.21.31.167",
  "inbox.rnvalves.com": "104.21.31.167",
};

// Prefer IPv4 globally (Docker bridge networks often lack IPv6 routes, causing 'fetch failed' on Google APIs)
try {
  dns.setDefaultResultOrder("ipv4first");
} catch {}

const publicDnsResolver = new dns.Resolver();
try {
  publicDnsResolver.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);
} catch {}

const originalLookup = dns.lookup;
(dns as any).lookup = (hostname: string, options: any, callback: any) => {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  if (ATLAS_HOST_MAP[hostname]) {
    const ip = ATLAS_HOST_MAP[hostname];
    if (options && options.all) {
      return callback(null, [{ address: ip, family: 4 }]);
    }
    return callback(null, ip, 4);
  }

  const lookupOpts = typeof options === "object" && options !== null ? { ...options, family: options.family || 4 } : { family: 4 };
  return originalLookup(hostname, lookupOpts, (err: any, address: any, family: any) => {
    const hasValidAddress = Array.isArray(address) ? address.length > 0 : Boolean(address);
    if (!err && hasValidAddress) {
      return callback(null, address, family);
    }
    // Fallback to Google/Cloudflare Public IPv4 DNS if container DNS fails
    publicDnsResolver.resolve4(hostname, (resErr, addresses) => {
      if (!resErr && addresses && addresses.length > 0) {
        if (options && options.all) {
          return callback(
            null,
            addresses.map((ip) => ({ address: ip, family: 4 }))
          );
        }
        return callback(null, addresses[0], 4);
      }
      return originalLookup(hostname, options, callback);
    });
  });
};

let crmConnection: Connection;
let ecommConnection: Connection;

export let lastCrmError: string | null = null;
export let lastEcommError: string | null = null;

export async function initDatabases(): Promise<{ crmConnection: Connection; ecommConnection: Connection }> {
  try {
    const crmUri = config.CRM_MONGODB_URI;
    const ecommUri = config.ECOMM_MONGODB_URI;

    // 1. Dedicated CRM Database Connection (Writeable)
    crmConnection = mongoose.createConnection(crmUri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });

    crmConnection.on("connected", () => {
      lastCrmError = null;
      console.log("✅ [Database] Connected to RN CRM database (Atlas).");
    });

    crmConnection.on("error", (err) => {
      lastCrmError = err.message;
      console.error("❌ [Database] RN CRM database connection error:", err.message);
    });

    crmConnection.on("disconnected", () => {
      console.warn("⚠️ [Database] RN CRM database connection disconnected.");
    });

    // 2. Existing eCommerce Database Connection (Strict Read-Only)
    ecommConnection = mongoose.createConnection(ecommUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      readPreference: "secondaryPreferred",
    });

    ecommConnection.on("connected", () => {
      lastEcommError = null;
      console.log("✅ [Database] Connected to RN eCommerce database (read-only mode).");
    });

    ecommConnection.on("error", (err) => {
      lastEcommError = err.message;
      console.error("❌ [Database] RN eCommerce database connection error:", err.message);
    });

    ecommConnection.on("disconnected", () => {
      console.warn("⚠️ [Database] RN eCommerce database connection disconnected.");
    });

    // Await initial connection handshake non-fatally
    try {
      await Promise.allSettled([
        crmConnection.asPromise(),
        ecommConnection.asPromise(),
      ]);
      console.log(`✅ [Database] Handshake finished. CRM: ${crmConnection.readyState}, ECOMM: ${ecommConnection.readyState}`);
    } catch (connErr: any) {
      console.warn("⚠️ [Database] Initial connection handshake notice:", connErr?.message || connErr);
    }

    return { crmConnection, ecommConnection };
  } catch (error: any) {
    console.error("❌ [Database] Failed to initialize database connections:", error?.message || error);
    throw error;
  }
}

export function getCrmConnection(): Connection {
  if (!crmConnection) {
    throw new Error("CRM Database connection has not been initialized yet.");
  }
  return crmConnection;
}

export function getEcommConnection(): Connection {
  if (!ecommConnection) {
    throw new Error("eCommerce Database connection has not been initialized yet.");
  }
  return ecommConnection;
}
