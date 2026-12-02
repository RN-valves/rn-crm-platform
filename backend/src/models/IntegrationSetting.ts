import { Schema, Document, Model } from "mongoose";
import { getCrmConnection } from "../database/connections.js";

export interface IIntegrationSetting extends Document {
  key: string; // singleton key: "google_sheets"
  webhookUrl: string;
  sheetUrl?: string;
  isEnabled: boolean;
  syncB2bLeads: boolean;
  syncEcommerceLeads: boolean;
  lastSyncedAt?: Date;
  lastSyncStatus?: "idle" | "success" | "error";
  lastSyncMessage?: string;
  totalSyncedCount: number;
  updatedAt: Date;
  createdAt: Date;
}

const IntegrationSettingSchema = new Schema<IIntegrationSetting>(
  {
    key: { type: String, required: true, unique: true, default: "google_sheets" },
    webhookUrl: { type: String, default: "", trim: true },
    sheetUrl: { type: String, default: "", trim: true },
    isEnabled: { type: Boolean, default: true },
    syncB2bLeads: { type: Boolean, default: true },
    syncEcommerceLeads: { type: Boolean, default: true },
    lastSyncedAt: { type: Date, default: null },
    lastSyncStatus: { type: String, enum: ["idle", "success", "error"], default: "idle" },
    lastSyncMessage: { type: String, default: "" },
    totalSyncedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export function getIntegrationSettingModel(): Model<IIntegrationSetting> {
  const db = getCrmConnection();
  return (
    db.models.IntegrationSetting ||
    db.model<IIntegrationSetting>("IntegrationSetting", IntegrationSettingSchema)
  );
}
