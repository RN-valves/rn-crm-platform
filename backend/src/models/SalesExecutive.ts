import { Schema, Document, Model } from "mongoose";
import bcrypt from "bcryptjs";
import { getCrmConnection } from "../database/connections.js";

export interface ISalesExecutive extends Document {
  name: string;
  employeeCode?: string;
  mobile: string;
  area: string;
  state: string;
  pinPrefixes: string[]; // e.g. ["11", "20", "21"]
  pin?: string; // 4-digit security PIN for rep portal access
  pinHash?: string; // Bcrypt hashed PIN
  role: "ADMIN" | "SALES";
  department?: "B2B_SALES" | "ECOMMERCE";
  isActive: boolean;
  isDefaultFallback: boolean;
  orderIndex: number;
  createdAt: Date;
  updatedAt: Date;
}

const SalesExecutiveSchema = new Schema<ISalesExecutive>(
  {
    name: { type: String, required: true, trim: true },
    employeeCode: { type: String, default: "", trim: true },
    mobile: { type: String, required: true, trim: true },
    area: { type: String, default: "", trim: true },
    state: { type: String, required: true, trim: true },
    pinPrefixes: { type: [String], default: [] },
    pin: { type: String, default: "1234", trim: true },
    pinHash: { type: String, default: "" },
    role: { type: String, enum: ["ADMIN", "SALES"], default: "SALES" },
    department: { type: String, enum: ["B2B_SALES", "ECOMMERCE"], default: "B2B_SALES" },
    isActive: { type: Boolean, default: true },
    isDefaultFallback: { type: Boolean, default: false },
    orderIndex: { type: Number, default: 0 },
  },
  { timestamps: true }
);

let SalesExecutiveModel: Model<ISalesExecutive> | null = null;

export function getSalesExecutiveModel(): Model<ISalesExecutive> {
  if (!SalesExecutiveModel) {
    const conn = getCrmConnection();
    SalesExecutiveModel = conn.model<ISalesExecutive>("SalesExecutive", SalesExecutiveSchema);
  }
  return SalesExecutiveModel;
}

export function normalizeExecutiveName(name: string): string {
  const norm = String(name || "").trim().toLowerCase();
  if (!norm) return "";
  if (norm.includes("gaurav mishra")) return "Gaurav Mishra";
  if (norm.includes("gaurav")) return "Gaurav Khandelwal";
  if (norm.includes("arpita")) return "Arpita Srivastava";
  if (norm.includes("danish")) return "Danish Husain Ansari";
  if (norm.includes("pradeep")) return "Pradeep";
  if (norm.includes("vinod")) return "Vinod Kumar";
  if (norm.includes("khusi") || norm.includes("khushi")) return "Khushi Sethi";
  if (norm.includes("amit") && !norm.includes("patel")) return "Amit Kumar";
  if (norm.includes("abhay")) return "Abhay Deo Singh";
  if (norm.includes("pavani")) return "Pavani Avadutha";
  if (norm.includes("kanika")) return "Kanika E-commerce";
  if (norm.includes("tammana") || norm.includes("tamanna")) return "Tammana E-commerce";
  return String(name || "").trim();
}

export const INITIAL_SALES_EXECUTIVES = [
  {
    name: "Arpita Srivastava",
    employeeCode: "RN00722",
    mobile: "+91 93155 96055",
    area: "Bihar, Delhi, Jharkhand, Uttar Pradesh, Haryana",
    state: "Bihar, Delhi, Jharkhand, Uttar Pradesh, Haryana",
    pinPrefixes: ["11", "12", "13", "20", "21", "22", "23", "24", "25", "26", "27", "28", "80", "81", "82", "83", "84", "85"],
    pin: "1234",
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 1,
  },
  {
    name: "Danish Husain Ansari",
    employeeCode: "582",
    mobile: "+91 98701 99883",
    area: "Tamil Nadu, Kerala, Rajasthan",
    state: "Tamil Nadu, Kerala, Rajasthan",
    pinPrefixes: ["30", "31", "32", "33", "34", "60", "61", "62", "63", "64", "67", "68", "69"],
    pin: "1234",
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 2,
  },
  {
    name: "Pradeep",
    employeeCode: "RN01140",
    mobile: "+91 98702 88812",
    area: "Karnataka, Maharashtra, Chhattisgarh",
    state: "Karnataka, Maharashtra, Chhattisgarh",
    pinPrefixes: ["40", "41", "42", "43", "44", "49", "56", "57", "58", "59"],
    pin: "1234",
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 3,
  },
  {
    name: "Vinod Kumar",
    employeeCode: "ML00005",
    mobile: "+91 96433 08980",
    area: "Karnataka, Maharashtra, Uttarakhand, Telangana",
    state: "Karnataka, Maharashtra, Uttarakhand, Telangana",
    pinPrefixes: ["24", "26", "40", "41", "42", "43", "44", "50", "56", "57", "58", "59"],
    pin: "1234",
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 4,
  },
  {
    name: "Gaurav Khandelwal",
    employeeCode: "RN1009",
    mobile: "+91 93155 93842",
    area: "Chhattisgarh, Madhya Pradesh, Himachal Pradesh, Arunachal Pradesh",
    state: "Chhattisgarh, Madhya Pradesh, Himachal Pradesh, Arunachal Pradesh",
    pinPrefixes: ["17", "45", "46", "47", "48", "49"],
    pin: "1234",
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 5,
  },
  {
    name: "Khushi Sethi",
    employeeCode: "RN01165",
    mobile: "+91 80765 55914",
    area: "Andaman And Nicobar Islands, Assam, Chandigarh, Dadra And Nagar Haveli And Daman And Diu, Delhi, Goa, Gujarat, Haryana, Himachal Pradesh, Jammu And Kashmir, Jharkhand, Ladakh, Lakshadweep, Madhya Pradesh, Manipur, Meghalaya, Mizoram, Nagaland, Odisha, Puducherry, Punjab, Rajasthan, Sikkim, Tripura, Uttarakhand, West Bengal",
    state: "Odisha, Goa, North-East & Multi-State Pan-India",
    pinPrefixes: ["75", "76", "77", "79"],
    pin: "1234",
    department: "B2B_SALES" as const,
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 6,
  },
  {
    name: "Amit Kumar",
    employeeCode: "ML00009",
    mobile: "+91 93151 60881",
    area: "Haryana, Delhi, Gujarat, Punjab, Chandigarh",
    state: "Haryana, Delhi, Gujarat, Punjab, Chandigarh",
    pinPrefixes: ["11", "12", "13", "14", "15", "16", "36", "37", "38", "39"],
    pin: "1234",
    isActive: true,
    isDefaultFallback: true,
    orderIndex: 7,
  },
  {
    name: "Abhay Deo Singh",
    employeeCode: "RN01153",
    mobile: "+91 96671 82910",
    area: "Jharkhand, Bihar, Uttar Pradesh",
    state: "Jharkhand, Bihar, Uttar Pradesh",
    pinPrefixes: ["20", "21", "22", "23", "24", "25", "26", "27", "28", "80", "81", "82", "83", "84", "85"],
    pin: "1234",
    department: "B2B_SALES" as const,
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 8,
  },
  {
    name: "Gaurav Mishra",
    employeeCode: "RN01178-S",
    mobile: "+91 93156 00189",
    area: "Jammu And Kashmir, West Bengal, Assam",
    state: "Jammu And Kashmir, West Bengal, Assam",
    pinPrefixes: ["18", "19", "70", "71", "72", "73", "74", "78"],
    pin: "1234",
    department: "B2B_SALES" as const,
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 9,
  },
  {
    name: "Pavani Avadutha",
    employeeCode: "1026",
    mobile: "+91 80765 55914",
    area: "Andhra Pradesh, Telangana",
    state: "Andhra Pradesh, Telangana",
    pinPrefixes: ["50", "51", "52", "53"],
    pin: "1234",
    department: "B2B_SALES" as const,
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 10,
  },
];

export const ECOMMERCE_EXECUTIVES = [
  {
    name: "Kanika E-commerce",
    mobile: "+91 93156 03920",
    area: "Online Shopping & Website Orders (rnvalves.com)",
    state: "Pan-India E-Commerce",
    pinPrefixes: [] as string[],
    pin: "1234",
    department: "ECOMMERCE" as const,
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 101,
  },
  {
    name: "Tammana E-commerce",
    mobile: "+91 96253 14298",
    area: "Online Shopping & Website Orders (rnvalves.com)",
    state: "Pan-India E-Commerce",
    pinPrefixes: [] as string[],
    pin: "1234",
    department: "ECOMMERCE" as const,
    isActive: true,
    isDefaultFallback: false,
    orderIndex: 102,
  },
];

export async function seedSalesExecutivesIfEmpty(): Promise<void> {
  try {
    const Model = getSalesExecutiveModel();
    const count = await Model.countDocuments();
    const defaultPinHash = await bcrypt.hash("1234", 10);

    if (count === 0) {
      console.log("🌱 [Seed] Seeding RN Valves Sales & E-Commerce Executives into database...");
      const initialWithHash = [...INITIAL_SALES_EXECUTIVES, ...ECOMMERCE_EXECUTIVES].map((exec: any) => ({
        ...exec,
        department: exec.department || "B2B_SALES",
        role: "SALES",
        pin: "1234",
        pinHash: defaultPinHash,
        isActive: true,
      }));
      await Model.insertMany(initialWithHash);
      console.log("✅ [Seed] Successfully seeded Sales & E-Commerce Executives.");
    } else {
      // Ensure E-Commerce Executives (Kanika & Tammana) exist in DB
      for (const ecommExec of ECOMMERCE_EXECUTIVES) {
        const clean10 = ecommExec.mobile.replace(/\D/g, "").slice(-10);
        const existing = await Model.findOne({
          $or: [
            { name: new RegExp(`^${ecommExec.name}$`, "i") },
            { mobile: new RegExp(`${clean10}$`) },
          ],
        });
        if (!existing) {
          await Model.create({
            ...ecommExec,
            role: "SALES",
            pinHash: defaultPinHash,
          });
          console.log(`✅ [Seed] Added E-Commerce Executive: ${ecommExec.name} (${ecommExec.mobile})`);
        } else if (existing.department !== "ECOMMERCE") {
          existing.department = "ECOMMERCE";
          if (!existing.pinHash) {
            existing.pinHash = await bcrypt.hash(existing.pin || "1234", 10);
          }
          await existing.save();
        }
      }

      // Sync & upsert all 10 seeded B2B Sales Executives (employeeCode, full name, states, PIN prefixes)
      const existingB2b = await Model.find({ department: { $ne: "ECOMMERCE" } });
      for (const initExec of INITIAL_SALES_EXECUTIVES) {
        const matchedDoc = existingB2b.find(
          (doc) =>
            (initExec.employeeCode && doc.employeeCode === initExec.employeeCode) ||
            normalizeExecutiveName(doc.name) === initExec.name
        );

        if (!matchedDoc) {
          await Model.create({
            ...initExec,
            department: "B2B_SALES",
            role: "SALES",
            pinHash: defaultPinHash,
          });
          console.log(`✅ [Seed] Added B2B Sales Executive: ${initExec.name} (${initExec.employeeCode})`);
        } else {
          let changed = false;
          if (matchedDoc.name !== initExec.name) {
            matchedDoc.name = initExec.name;
            changed = true;
          }
          if (initExec.employeeCode && matchedDoc.employeeCode !== initExec.employeeCode) {
            matchedDoc.employeeCode = initExec.employeeCode;
            changed = true;
          }
          if (matchedDoc.mobile !== initExec.mobile) {
            matchedDoc.mobile = initExec.mobile;
            changed = true;
          }
          if (!matchedDoc.state || matchedDoc.state !== initExec.state) {
            matchedDoc.state = initExec.state;
            matchedDoc.area = initExec.area;
            matchedDoc.pinPrefixes = initExec.pinPrefixes;
            matchedDoc.orderIndex = initExec.orderIndex;
            changed = true;
          }
          if (changed) {
            await matchedDoc.save();
          }
        }
      }

      // Migrate existing records: ensure role is SALES and pinHash exists
      const unhashed = await Model.find({
        $or: [
          { role: { $exists: false } },
          { role: null },
          { pinHash: { $exists: false } },
          { pinHash: "" },
          { pinHash: null },
        ],
      });

      for (const exec of unhashed) {
        const pinToHash = exec.pin || "1234";
        const hash = await bcrypt.hash(pinToHash, 10);
        exec.role = "SALES";
        exec.pin = pinToHash;
        exec.pinHash = hash;
        if (!exec.department) exec.department = "B2B_SALES";
        if (exec.isActive === undefined) exec.isActive = true;
        await exec.save();
      }
      if (unhashed.length > 0) {
        console.log(`✅ [Seed] Migrated ${unhashed.length} Sales Executives with hashed security PINs and SALES role.`);
      }
    }
  } catch (err: any) {
    console.warn(`[Seed] Sales Executives seed notice: ${err.message}`);
  }
}
