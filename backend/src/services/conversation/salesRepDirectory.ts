import { getSalesExecutiveModel, INITIAL_SALES_EXECUTIVES } from "../../models/SalesExecutive.js";

export interface SalesRep {
  name: string;
  employeeCode?: string;
  mobile: string;
  area: string;
  state: string;
  pinPrefixes?: string[];
  _id?: string;
}

export class SalesRepDirectory {
  public static defaultRep: SalesRep = {
    name: "Amit Kumar",
    employeeCode: "ML00009",
    mobile: "+91 93151 60881",
    area: "Central Support / Head Office",
    state: "Haryana, Delhi, Gujarat, Punjab, Chandigarh",
  };

  private static cachedExecutives: SalesRep[] = [...INITIAL_SALES_EXECUTIVES];
  private static lastCacheTime = 0;
  private static prefixRoundRobin: Record<string, number> = {};

  /**
   * Refresh in-memory executive list from MongoDB
   */
  static async refreshCache(): Promise<SalesRep[]> {
    try {
      const Model = getSalesExecutiveModel();
      const docs = await Model.find({ isActive: true, department: { $ne: "ECOMMERCE" } }).sort({ orderIndex: 1 }).lean();
      if (docs && docs.length > 0) {
        this.cachedExecutives = docs.map((d: any) => ({
          _id: String(d._id),
          name: d.name,
          employeeCode: d.employeeCode || "",
          mobile: d.mobile,
          area: d.area,
          state: d.state,
          pinPrefixes: d.pinPrefixes || [],
        }));
        this.lastCacheTime = Date.now();

        const fallback = docs.find((d: any) => d.isDefaultFallback);
        if (fallback) {
          this.defaultRep = {
            name: fallback.name,
            employeeCode: fallback.employeeCode || "",
            mobile: fallback.mobile,
            area: fallback.area || "Head Office",
            state: fallback.state || "Pan-India",
          };
        }
      }
    } catch (err: any) {
      console.warn(`[SalesRepDirectory] Cache refresh notice: ${err.message}`);
    }
    return this.cachedExecutives;
  }

  /**
   * Return all active sales executives
   */
  static async getAllExecutives(): Promise<SalesRep[]> {
    if (Date.now() - this.lastCacheTime > 60000) {
      await this.refreshCache();
    }
    return this.cachedExecutives;
  }

  /**
   * Universal Fallback Rep (Amit Kumar: +91 93151 60881)
   */
  static getFallbackRep(): SalesRep {
    return this.defaultRep;
  }

  /**
   * Map 6-digit Indian PIN Code to Regional Sales Manager
   * Uses fair round-robin rotation when multiple executives share a state/PIN prefix.
   */
  static getRepByPin(pinCode: string): SalesRep {
    const cleanPin = pinCode.replace(/\D/g, "");
    if (cleanPin.length !== 6) {
      return this.defaultRep;
    }

    const prefix2 = cleanPin.substring(0, 2);

    // 1. Dynamic Check against database-configured executives (Round-Robin across shared territories)
    if (this.cachedExecutives && this.cachedExecutives.length > 0) {
      const matchedList = this.cachedExecutives.filter(
        (exec) => exec.pinPrefixes && exec.pinPrefixes.includes(prefix2)
      );
      if (matchedList.length > 0) {
        const turn = this.prefixRoundRobin[prefix2] || 0;
        const chosen = matchedList[turn % matchedList.length];
        this.prefixRoundRobin[prefix2] = turn + 1;
        return {
          name: chosen.name,
          employeeCode: chosen.employeeCode,
          mobile: chosen.mobile,
          area: chosen.area,
          state: chosen.state,
        };
      }
    }

    // 2. Built-in Territorial Fallback Mapping
    const fallbackMatches = INITIAL_SALES_EXECUTIVES.filter((exec) =>
      exec.pinPrefixes.includes(prefix2)
    );
    if (fallbackMatches.length > 0) {
      const turn = this.prefixRoundRobin[prefix2] || 0;
      const chosen = fallbackMatches[turn % fallbackMatches.length];
      this.prefixRoundRobin[prefix2] = turn + 1;
      return {
        name: chosen.name,
        employeeCode: chosen.employeeCode,
        mobile: chosen.mobile,
        area: chosen.area,
        state: chosen.state,
      };
    }

    return this.defaultRep;
  }
}
