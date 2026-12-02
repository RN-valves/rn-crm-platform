import { Schema, Document, Model } from "mongoose";
import { getCrmConnection } from "../database/connections.js";
import { syncLeadToGoogleSheet } from "../services/integrations/googleSheetService.js";

export type LeadStatus =
  | "NEW"
  | "CONTACTED"
  | "INTERESTED"
  | "QUOTATION_SENT"
  | "NEGOTIATION"
  | "CONVERTED"
  | "LOST";

export type LeadPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface ILeadHistory {
  fromStatus: string;
  toStatus: string;
  updatedBy: string; // User ID, 'AI_BOT', or 'SYSTEM'
  timestamp: Date;
  comment?: string;
}

export interface ILead extends Document {
  leadNumber: string; // e.g. RNL-10024
  customerName: string;
  phone: string; // Normalized E.164
  businessName?: string;
  businessType: "Dealer" | "Distributor" | "Retailer" | "OEM" | "Plumber" | "End User" | "Personal Use" | "Website Order" | "Other";
  department?: "B2B_SALES" | "ECOMMERCE";
  city?: string;
  state?: string;
  productCategory?: string;
  productInterest: string[]; // Codes or names of products
  requirementDescription?: string;
  leadSource: "WhatsApp_Inbound" | "WhatsApp_Ecommerce" | "Website_Form" | "Direct_Call" | "Referral" | "Exhibition";
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  status: LeadStatus;
  priority: LeadPriority;
  estimatedValue?: number;
  followupDate?: Date;
  internalNotes: string[];
  history: ILeadHistory[];
  chatwootConversationId?: string;
  isDuplicateResolved: boolean;
  pincode?: string;
  repNotificationStatus?: "DELIVERED" | "PENDING" | "FAILED";
  repNotifiedAt?: Date;
  repPhone?: string;
  customerReplyStatus?: "REPLIED" | "AWAITING_REPLY";
  lastCustomerMessageAt?: Date;
  lastReplyAt?: Date;
  intentTag?: string;
  routingReason?: string;
  lossReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    leadNumber: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, index: true, trim: true },
    businessName: { type: String, default: "", trim: true },
    businessType: {
      type: String,
      enum: ["Dealer", "Distributor", "Retailer", "OEM", "Plumber", "End User", "Personal Use", "Website Order", "Other"],
      default: "Other",
    },
    department: {
      type: String,
      enum: ["B2B_SALES", "ECOMMERCE"],
      default: "B2B_SALES",
      index: true,
    },
    city: { type: String, default: "", trim: true, index: true },
    state: { type: String, default: "", trim: true },
    productCategory: { type: String, default: "" },
    productInterest: { type: [String], default: [] },
    requirementDescription: { type: String, default: "" },
    leadSource: {
      type: String,
      enum: ["WhatsApp_Inbound", "WhatsApp_Ecommerce", "Website_Form", "Direct_Call", "Referral", "Exhibition"],
      default: "WhatsApp_Inbound",
    },
    assignedEmployeeId: { type: String, default: "", index: true },
    assignedEmployeeName: { type: String, default: "" },
    lossReason: { type: String, default: "" },
    status: {
      type: String,
      enum: ["NEW", "CONTACTED", "INTERESTED", "QUOTATION_SENT", "NEGOTIATION", "CONVERTED", "LOST"],
      default: "NEW",
      index: true,
    },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM",
      index: true,
    },
    estimatedValue: { type: Number, default: 0 },
    followupDate: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
      index: true,
    },
    internalNotes: { type: [String], default: [] },
    history: [
      {
        fromStatus: { type: String, required: true },
        toStatus: { type: String, required: true },
        updatedBy: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        comment: { type: String, default: "" },
      },
    ],
    chatwootConversationId: { type: String, default: "" },
    isDuplicateResolved: { type: Boolean, default: false },
    pincode: { type: String, default: "", index: true },
    repNotificationStatus: {
      type: String,
      enum: ["DELIVERED", "PENDING", "FAILED"],
      default: "DELIVERED",
      index: true,
    },
    repNotifiedAt: { type: Date, default: Date.now },
    repPhone: { type: String, default: "" },
    customerReplyStatus: {
      type: String,
      enum: ["REPLIED", "AWAITING_REPLY"],
      default: "REPLIED",
      index: true,
    },
    lastCustomerMessageAt: { type: Date, default: null },
    lastReplyAt: { type: Date, default: Date.now },
    intentTag: { type: String, default: "Wholesale Dealership" },
    routingReason: { type: String, default: "" },
  },
  { timestamps: true }
);

// Compound indexes for CRM queries and Kanban views
LeadSchema.index({ status: 1, priority: 1 });
LeadSchema.index({ phone: 1, createdAt: -1 });
LeadSchema.index({ assignedEmployeeId: 1, status: 1 });
LeadSchema.index({ customerName: "text", businessName: "text", requirementDescription: "text" });

// Real-time Automatic Google Sheets Sync Hooks (Non-blocking background dispatch)
LeadSchema.post("save", function (doc) {
  setImmediate(() => {
    syncLeadToGoogleSheet(doc).catch(() => {});
  });
});

LeadSchema.post("findOneAndUpdate", function (doc) {
  if (doc) {
    setImmediate(() => {
      syncLeadToGoogleSheet(doc).catch(() => {});
    });
  }
});

export function getLeadModel(): Model<ILead> {
  const db = getCrmConnection();
  return db.models.Lead || db.model<ILead>("Lead", LeadSchema);
}

let backfilledOnce = false;

/**
 * Ensures any untouched NEW lead without a followupDate receives a 24-hour SLA deadline (createdAt + 24h)
 */
export async function backfillUntouchedLeadFollowups(): Promise<void> {
  if (backfilledOnce) return;
  try {
    const Lead = getLeadModel();
    const untouched = await Lead.find({
      status: "NEW",
      $or: [{ followupDate: { $exists: false } }, { followupDate: null }],
    }).select("_id createdAt");

    if (untouched.length > 0) {
      const ops = untouched.map((doc: any) => {
        const baseTime = doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now();
        return {
          updateOne: {
            filter: { _id: doc._id },
            update: { $set: { followupDate: new Date(baseTime + 24 * 60 * 60 * 1000) } },
          },
        };
      });
      await Lead.bulkWrite(ops);
      console.log(`✅ [SLA] Assigned 24-hour follow-up deadlines to ${untouched.length} untouched NEW leads.`);
    }
    backfilledOnce = true;
  } catch (err: any) {
    console.warn("[SLA] Follow-up deadline backfill notice:", err.message);
  }
}
