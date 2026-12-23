export interface CatalogueCategory {
  id: string;
  name: string;
  pdfUrl: string;
  imageUrl?: string;
}

export class CatalogueDirectory {
  public static readonly masterPdfUrl =
    "https://github.com/RN-valves/rn-crm-platform/releases/download/catalogue-v3.6/RN_Price_List_Ver_3.6_May_2026.pdf";

  private static categories: Record<string, CatalogueCategory> = {
    "1": {
      id: "cp_faucets",
      name: "CP Faucets",
      pdfUrl: "https://uuhukdqfyvswwzgnkzsa.supabase.co/storage/v1/object/public/catalogues/catalogues/catalogue_cp_faucets_1787822980251.pdf",
    },
    "2": {
      id: "ptmt_faucets",
      name: "PTMT Faucets",
      pdfUrl: "https://uuhukdqfyvswwzgnkzsa.supabase.co/storage/v1/object/public/catalogues/catalogues/catalogue_ptmt_faucets_1787823150375.pdf",
    },
    "3": {
      id: "accessories",
      name: "Accessories",
      pdfUrl: "https://uuhukdqfyvswwzgnkzsa.supabase.co/storage/v1/object/public/catalogues/catalogues/catalogue_accessories_1787823159985.pdf",
    },
    "4": {
      id: "health_faucets",
      name: "Health Faucets",
      pdfUrl: "https://uuhukdqfyvswwzgnkzsa.supabase.co/storage/v1/object/public/catalogues/catalogues/catalogue_accessories_1787823159985.pdf",
    },
    "5": {
      id: "showers",
      name: "Showers",
      pdfUrl: "https://uuhukdqfyvswwzgnkzsa.supabase.co/storage/v1/object/public/catalogues/catalogues/catalogue_showers_1787823198506.pdf",
    },
    "6": {
      id: "ball_valves",
      name: "Ball Valves",
      pdfUrl: "https://uuhukdqfyvswwzgnkzsa.supabase.co/storage/v1/object/public/catalogues/catalogues/catalogue_ball_valves_1787823204122.pdf",
    },
    "7": {
      id: "all_categories",
      name: "All Categories",
      pdfUrl:
        "https://github.com/RN-valves/rn-crm-platform/releases/download/catalogue-v3.6/RN_Price_List_Ver_3.6_May_2026.pdf",
    },
  };

  static getCategory(choiceOrName: string): CatalogueCategory | null {
    const clean = choiceOrName.trim().toLowerCase();

    // Choice by number
    if (this.categories[clean]) {
      return this.categories[clean];
    }

    // Match by name
    for (const cat of Object.values(this.categories)) {
      if (cat.name.toLowerCase().includes(clean) || clean.includes(cat.name.toLowerCase())) {
        return cat;
      }
    }

    // Keyword matching with common Indian plumbing synonyms
    if (clean.includes("cp") || clean.includes("brass") || clean.includes("metal tap") || clean.includes("brass faucet")) return this.categories["1"];
    if (clean.includes("ptmt") || clean.includes("plastic") || clean.includes("polymer") || clean.includes("pvc")) return this.categories["2"];
    if (clean.includes("access") || clean.includes("towel") || clean.includes("shelf") || clean.includes("jali") || clean.includes("jaali")) return this.categories["3"];
    if (clean.includes("health") || clean.includes("jet") || clean.includes("spray") || clean.includes("bidet")) return this.categories["4"];
    if (clean.includes("shower") || clean.includes("head") || clean.includes("fowara") || clean.includes("rain")) return this.categories["5"];
    if (clean.includes("valve") || clean.includes("ball") || clean.includes("cock") || clean.includes("valv")) return this.categories["6"];
    if (clean.includes("all") || clean.includes("complete") || clean.includes("master") || clean.includes("sab") || clean.includes("pura")) return this.categories["7"];
    if (clean.includes("tap") || clean.includes("nal") || clean.includes("tonti") || clean.includes("faucet")) return this.categories["1"];

    return null;
  }

  /**
   * Parses single OR multi-category selections like "3 4,5,6", "1, 2 & 5", or "CP and Showers".
   */
  static getCategories(input: string): CatalogueCategory[] {
    const raw = String(input || "").trim();
    if (!raw) return [];

    const results: CatalogueCategory[] = [];
    const seen = new Set<string>();
    const pushUnique = (cat: CatalogueCategory | null) => {
      if (cat && !seen.has(cat.id)) {
        seen.add(cat.id);
        results.push(cat);
      }
    };

    // Split on spaces, commas, slashes, plus, ampersand, "and", "aur"
    const tokens = raw
      .split(/[\s,;/+&]+|\band\b|\baur\b/i)
      .map((t) => t.replace(/[^\p{L}\p{N}]/gu, "").trim())
      .filter(Boolean);

    // If user typed multiple valid option digits (e.g. "3 4,5,6")
    const digitMatches = tokens.filter((t) => /^[1-7]$/.test(t));
    if (digitMatches.length > 0) {
      for (const d of digitMatches) {
        pushUnique(this.categories[d] || null);
      }
      if (results.length > 0) return results;
    }

    // Also try matching each text token individually (e.g. "CP, Showers")
    if (tokens.length > 1) {
      for (const t of tokens) {
        if (t.length >= 2) {
          pushUnique(this.getCategory(t));
        }
      }
      if (results.length > 0) return results;
    }

    // Fallback to single category matcher
    pushUnique(this.getCategory(raw));
    return results;
  }

  static getAll(): Record<string, CatalogueCategory> {
    return this.categories;
  }
}
