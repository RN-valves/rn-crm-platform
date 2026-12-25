"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "../../components/Header";
import { crmApi } from "../../lib/api";
import { Card, CardContent } from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Input from "../../components/ui/Input";
import {
  Users,
  Kanban,
  UserCheck,
  UserX,
  UserCog,
  PhoneMissed,
  Bot,
  ArrowRight,
  Phone,
  Building,
  MapPin,
  ExternalLink,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  FileSpreadsheet,
  Download,
  IndianRupee,
  Sparkles,
  XCircle,
  PhoneCall,
  Calendar,
  ShoppingBag,
} from "lucide-react";
import Link from "next/link";
import Pagination from "../../components/ui/Pagination";
import ManageAssignmentModal from "../../components/ManageAssignmentModal";
import ReengageModal from "../../components/ReengageModal";
import LeadFollowupModal from "../../components/LeadFollowupModal";

const VALID_DIST_TABS = ["executives", "leads", "ecommerce", "dropped", "human", "queries", "reports", "rep_portal"];

function LeadDistributionInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams.get("tab");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(
    tabFromUrl && VALID_DIST_TABS.includes(tabFromUrl) ? tabFromUrl : "executives"
  );
  const [selectedRepFilter, setSelectedRepFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [reassigningId, setReassigningId] = useState(null);
  const [reassignMsg, setReassignMsg] = useState("");

  // Sync activeTab when sidebar submenu link changes ?tab=
  useEffect(() => {
    const next = tabFromUrl && VALID_DIST_TABS.includes(tabFromUrl) ? tabFromUrl : "executives";
    setActiveTab(next);
  }, [tabFromUrl]);

  const switchTab = (nextTab) => {
    setActiveTab(nextTab);
    router.replace(`/distribution?tab=${nextTab}`, { scroll: false });
  };

  // Manage Assignment Modal State
  const [manageModalTarget, setManageModalTarget] = useState(null);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);

  // Re-engagement Modal State
  const [reengageModalTarget, setReengageModalTarget] = useState(null);
  const [isReengageModalOpen, setIsReengageModalOpen] = useState(false);

  // Follow-up Update Modal State
  const [followupModalLead, setFollowupModalLead] = useState(null);
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);

  // Reports Tab Filters
  const [reportRepFilter, setReportRepFilter] = useState("ALL");
  const [reportStatusFilter, setReportStatusFilter] = useState("ALL");
  const [reportDateRange, setReportDateRange] = useState("ALL"); // "ALL", "TODAY", "YESTERDAY", "LAST_7", "LAST_30", "CUSTOM"
  const [reportCustomStart, setReportCustomStart] = useState("");
  const [reportCustomEnd, setReportCustomEnd] = useState("");

  // Rep Portal Selected Rep
  const [portalRepName, setPortalRepName] = useState("");

  // Live Rep Alert Resend State
  const [resendingLeadId, setResendingLeadId] = useState(null);
  const [resendStatusMsg, setResendStatusMsg] = useState("");

  // Pagination States for all views
  const [leadsPage, setLeadsPage] = useState(1);
  const [leadsPageSize, setLeadsPageSize] = useState(25);

  const [droppedPage, setDroppedPage] = useState(1);
  const [droppedPageSize, setDroppedPageSize] = useState(25);

  const [humanPage, setHumanPage] = useState(1);
  const [humanPageSize, setHumanPageSize] = useState(25);

  const [reportsPage, setReportsPage] = useState(1);
  const [reportsPageSize, setReportsPageSize] = useState(25);

  const [portalPage, setPortalPage] = useState(1);
  const [portalPageSize, setPortalPageSize] = useState(25);

  // E-Commerce Panel Filters & Pagination
  const [ecommRepFilter, setEcommRepFilter] = useState("ALL");
  const [ecommStatusFilter, setEcommStatusFilter] = useState("ALL");
  const [ecommTypeFilter, setEcommTypeFilter] = useState("ALL");
  const [ecommPage, setEcommPage] = useState(1);
  const [ecommPageSize, setEcommPageSize] = useState(25);

  // Resolved / Normal Queries Filters & Pagination
  const [queryCatFilter, setQueryCatFilter] = useState("ALL");
  const [queriesPage, setQueriesPage] = useState(1);
  const [queriesPageSize, setQueriesPageSize] = useState(25);
  const [resolvingPhone, setResolvingPhone] = useState(null);

  // Auto-reset page 1 when search or filters change
  useEffect(() => {
    setLeadsPage(1);
    setDroppedPage(1);
    setHumanPage(1);
    setReportsPage(1);
    setPortalPage(1);
    setEcommPage(1);
    setQueriesPage(1);
  }, [searchQuery, selectedRepFilter, reportRepFilter, reportStatusFilter, reportDateRange, portalRepName, ecommRepFilter, ecommStatusFilter, ecommTypeFilter, queryCatFilter]);

  const openFollowupModal = (lead) => {
    setFollowupModalLead(lead);
    setIsFollowupModalOpen(true);
  };

  const openReengageModal = (target) => {
    setReengageModalTarget(target);
    setIsReengageModalOpen(true);
  };

  const openManageModal = (target) => {
    setManageModalTarget(target);
    setIsManageModalOpen(true);
  };

  const handleResendRepAlert = async (lead) => {
    setResendingLeadId(lead._id);
    try {
      const res = await crmApi.resendRepAlert({ leadId: lead._id, phone: lead.phone });
      setResendStatusMsg(`Alert re-sent to ${lead.assignedEmployeeName}!`);
      fetchData();
      setTimeout(() => setResendStatusMsg(""), 4000);
    } catch (err) {
      alert(err?.response?.data?.error || err?.message || "Failed to resend alert");
    } finally {
      setResendingLeadId(null);
    }
  };

  const fetchData = async (force = false) => {
    setLoading(true);
    try {
      const res = await crmApi.getDistributionAnalytics(force);
      setData(res);
      if (typeof window !== "undefined" && res) {
        const execList = res.executives || [];
        const unassigned = res.unassignedLeads || [];
        const totalLeadsCount =
          unassigned.length +
          execList.reduce((sum, ex) => sum + ((ex.leads || []).length || 0), 0);
        window.dispatchEvent(
          new CustomEvent("rn-distribution-counts", {
            detail: {
              executives: execList.length,
              leads: totalLeadsCount || res.summary?.totalLeads || 0,
              ecommerce: (res.ecommerceLeads || []).length,
              queries: (res.resolvedQueries || []).length,
              dropped: (res.droppedAtHi || []).length,
              human: (res.humanTakeovers || []).length,
            },
          })
        );
      }
    } catch (err) {
      console.error("Failed to fetch distribution analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleReassignLead = async (leadId, newRepName, newRepMobile) => {
    setReassigningId(leadId);
    setReassignMsg("");
    try {
      await crmApi.assignLeadToExecutive({
        leadId,
        executiveName: newRepName,
        executivePhone: newRepMobile,
      });
      setReassignMsg(`Lead successfully assigned to ${newRepName}!`);
      await fetchData();
      setTimeout(() => setReassignMsg(""), 3000);
    } catch (err) {
      alert(err.message || "Failed to assign lead");
    } finally {
      setReassigningId(null);
    }
  };

  const summary = data?.summary || {
    totalInquiries: 0,
    totalLeads: 0,
    totalAssignedLeads: 0,
    totalUnassignedLeads: 0,
    totalHumanTakeovers: 0,
    totalDroppedAtHi: 0,
    leadCompletionRate: 0,
  };

  const executives = data?.executives || [];
  const ecommerceExecutives = data?.ecommerceExecutives || [];
  const ecommerceLeads = data?.ecommerceLeads || [];
  const ecommerceSummary = data?.ecommerceSummary || {
    totalLeads: 0,
    newCount: 0,
    contactedCount: 0,
    inProgressCount: 0,
    convertedCount: 0,
    lostCount: 0,
    personalUseCount: 0,
    websiteOrderCount: 0,
    totalValue: 0,
  };
  const unassignedLeads = data?.unassignedLeads || [];
  const humanTakeovers = data?.humanTakeovers || [];
  const droppedAtHi = data?.droppedAtHi || [];
  const resolvedQueries = data?.resolvedQueries || [];

  const handleQuickResolveQuery = async (
    phone,
    name = "",
    queryType = "QUERY_RESOLVED",
    action = "resolve"
  ) => {
    setResolvingPhone(phone);
    try {
      const res = await crmApi.resolveCustomerQuery({ phone, name, queryType, action });
      setReassignMsg(res?.message || "Query status updated!");
      await fetchData(true);
      setTimeout(() => setReassignMsg(""), 3500);
    } catch (err) {
      alert(err.message || "Failed to update query status");
    } finally {
      setResolvingPhone(null);
    }
  };

  // Flatten all leads for the Leads tab
  const allLeads = [
    ...unassignedLeads.map((l) => ({ ...l, assignedEmployeeName: "Unassigned" })),
    ...executives.flatMap((ex) =>
      (ex.leads || []).map((l) => ({ ...l, assignedEmployeeName: ex.name }))
    ),
  ];

  const filteredLeads = allLeads.filter((lead) => {
    const matchesRep =
      selectedRepFilter === "ALL"
        ? true
        : selectedRepFilter === "UNASSIGNED"
        ? lead.assignedEmployeeName === "Unassigned"
        : lead.assignedEmployeeName === selectedRepFilter;

    if (!matchesRep) return false;
    if (!searchQuery.trim()) return true;

    const s = searchQuery.toLowerCase();
    return (
      lead.customerName?.toLowerCase().includes(s) ||
      lead.phone?.toLowerCase().includes(s) ||
      lead.leadNumber?.toLowerCase().includes(s) ||
      lead.businessName?.toLowerCase().includes(s) ||
      lead.city?.toLowerCase().includes(s)
    );
  });

  // Set default portal executive once executives load
  useEffect(() => {
    if (executives.length > 0 && !portalRepName) {
      setPortalRepName(executives[0].name);
    }
  }, [executives, portalRepName]);

  // Excel / CSV Export Utility with UTF-8 BOM
  const exportToExcel = (leadsList, filename = "RN_Valves_Lead_Distribution_Report") => {
    if (!leadsList || leadsList.length === 0) {
      alert("No leads available to export in current filter.");
      return;
    }

    const headers = [
      "Lead ID",
      "Customer Name",
      "Business / Firm Name",
      "Phone Number",
      "City",
      "State",
      "PIN Code",
      "Requirement / Category",
      "Assigned Sales Executive",
      "Executive Mobile",
      "Lead Status",
      "Estimated / Deal Value (INR)",
      "Next Follow-up Date",
      "Rep WhatsApp Notification",
      "Customer Replied",
      "Routing Reason",
      "Loss Reason",
      "Follow-up Remarks",
      "Created Date & Time",
    ];

    const rows = leadsList.map((l) => {
      const cleanNotes = (l.internalNotes || []).join(" | ").replace(/[\r\n",]/g, " ");
      const fDate = l.followupDate ? new Date(l.followupDate).toLocaleDateString("en-IN") : "";
      const cDate = l.createdAt ? new Date(l.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "";
      return [
        l.leadNumber || "",
        `"${(l.customerName || "").replace(/"/g, '""')}"`,
        `"${(l.businessName || "").replace(/"/g, '""')}"`,
        `"${l.phone || ""}"`,
        `"${(l.city || "").replace(/"/g, '""')}"`,
        `"${(l.state || "").replace(/"/g, '""')}"`,
        `"${l.pincode || ""}"`,
        `"${(l.productCategory || "Wholesale Dealership").replace(/"/g, '""')}"`,
        `"${(l.assignedEmployeeName || "Unassigned").replace(/"/g, '""')}"`,
        `"${l.repPhone || l.assignedEmployeePhone || ""}"`,
        `"${l.status || "NEW"}"`,
        Number(l.estimatedValue) || 0,
        `"${fDate}"`,
        `"${l.repNotificationStatus || "DELIVERED"}"`,
        `"${l.customerReplyStatus || "REPLIED"}"`,
        `"${(l.routingReason || "").replace(/"/g, '""')}"`,
        `"${(l.lossReason || "").replace(/"/g, '""')}"`,
        `"${cleanNotes}"`,
        `"${cDate}"`,
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().split("T")[0];
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered Leads for Reports Tab (including Custom Date Range)
  const filteredReportLeads = allLeads.filter((l) => {
    if (reportRepFilter !== "ALL") {
      if (reportRepFilter === "UNASSIGNED" && l.assignedEmployeeName !== "Unassigned") return false;
      if (reportRepFilter !== "UNASSIGNED" && l.assignedEmployeeName !== reportRepFilter) return false;
    }
    if (reportStatusFilter !== "ALL" && l.status !== reportStatusFilter) {
      return false;
    }
    if (reportDateRange !== "ALL" && l.createdAt) {
      const created = new Date(l.createdAt).getTime();
      const now = Date.now();
      const oneDay = 24 * 60 * 60 * 1000;
      if (reportDateRange === "TODAY") {
        const startOfToday = new Date().setHours(0, 0, 0, 0);
        if (created < startOfToday) return false;
      } else if (reportDateRange === "YESTERDAY") {
        const startOfYesterday = new Date(Date.now() - oneDay).setHours(0, 0, 0, 0);
        const endOfYesterday = new Date().setHours(0, 0, 0, 0);
        if (created < startOfYesterday || created >= endOfYesterday) return false;
      } else if (reportDateRange === "LAST_7") {
        if (now - created > 7 * oneDay) return false;
      } else if (reportDateRange === "LAST_30") {
        if (now - created > 30 * oneDay) return false;
      } else if (reportDateRange === "CUSTOM") {
        if (reportCustomStart) {
          const sTime = new Date(reportCustomStart).setHours(0, 0, 0, 0);
          if (created < sTime) return false;
        }
        if (reportCustomEnd) {
          const eTime = new Date(reportCustomEnd).setHours(23, 59, 59, 999);
          if (created > eTime) return false;
        }
      }
    }
    if (searchQuery.trim()) {
      const s = searchQuery.toLowerCase();
      return (
        l.customerName?.toLowerCase().includes(s) ||
        l.phone?.toLowerCase().includes(s) ||
        l.leadNumber?.toLowerCase().includes(s) ||
        l.businessName?.toLowerCase().includes(s) ||
        l.city?.toLowerCase().includes(s) ||
        l.assignedEmployeeName?.toLowerCase().includes(s)
      );
    }
    return true;
  });

  // Executive-wise summary breakdown for the current report filter
  const reportExecutiveSummary = executives.map((ex) => {
    const repLeads = filteredReportLeads.filter((l) => l.assignedEmployeeName === ex.name);
    const won = repLeads.filter((l) => l.status === "CONVERTED").length;
    const lost = repLeads.filter((l) => l.status === "LOST").length;
    const active = repLeads.length - won - lost;
    const value = repLeads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
    return {
      name: ex.name,
      state: ex.state,
      mobile: ex.mobile,
      total: repLeads.length,
      won,
      active,
      lost,
      winRate: repLeads.length > 0 ? Math.round((won / repLeads.length) * 100) : 0,
      value,
    };
  });

  // Loss Reason Intelligence Breakdown
  const lostReportLeads = filteredReportLeads.filter((l) => l.status === "LOST");
  const lossBreakdownMap = {};
  lostReportLeads.forEach((l) => {
    const reason = (l.lossReason || "Not Specified").trim();
    lossBreakdownMap[reason] = (lossBreakdownMap[reason] || 0) + 1;
  });
  const lossBreakdownList = Object.entries(lossBreakdownMap)
    .map(([reason, count]) => ({
      reason,
      count,
      percent: lostReportLeads.length > 0 ? Math.round((count / lostReportLeads.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const exportExecutiveSummaryExcel = () => {
    const headers = [
      "Sales Executive",
      "Assigned Territory",
      "Mobile",
      "Total Leads",
      "Won (Converted)",
      "Active Follow-up",
      "Lost",
      "Win Rate (%)",
      "Total Deal Value (INR)",
    ];
    const rows = reportExecutiveSummary.map((r) => [
      r.name,
      r.state || "",
      r.mobile || "",
      r.total,
      r.won,
      r.active,
      r.lost,
      `${r.winRate}%`,
      r.value,
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RN_Valves_Executive_Summary_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Dedicated Section Metadata for Dynamic Page Header
  const SECTION_HEADERS = {
    executives: {
      title: "Sales Executives & Territory Matrix",
      subtitle: "Live territory allocation, PIN-based lead routing, and executive conversion metrics",
    },
    leads: {
      title: "All Pipeline Leads",
      subtitle: "Manage, assign, and update follow-up outcomes across all inbound inquiries",
    },
    ecommerce: {
      title: "E-Commerce Department Panel — Online Shopping & Personal Use",
      subtitle:
        "Track live status of every WhatsApp customer shared with Kanika & Tammana E-commerce (excluded from Dropped at Hi)",
    },
    dropped: {
      title: 'Dropped at "Hi" — Abandoned Inquiries',
      subtitle: "Re-engage incomplete WhatsApp visitors or route them directly to a sales executive",
    },
    human: {
      title: "Human Takeovers — Live Handover Queue",
      subtitle: "Conversations paused from AI mode awaiting sales executive assignment or reply",
    },
    queries: {
      title: "Customer Queries Resolved & Normal Query Chats",
      subtitle:
        "General inquiries, support/HR/catalogue queries, and resolved chats separated from Dropped at Hi",
    },
    reports: {
      title: "Reports & Excel Analytics Center",
      subtitle: "Filter leads by executive, stage, and date range to generate Excel & PDF reports",
    },
    rep_portal: {
      title: "Sales Rep Workspace Preview",
      subtitle: "Inspect and update individual executive follow-ups, deal values, and win/loss status",
    },
  };
  const currentHeader = SECTION_HEADERS[activeTab] || SECTION_HEADERS.executives;

  // Selected Sales Executive for Portal
  const selectedPortalExec = executives.find((e) => e.name === portalRepName) || executives[0];
  const portalLeads = allLeads.filter((l) => l.assignedEmployeeName === (selectedPortalExec?.name || portalRepName));

  const filteredDropped = droppedAtHi.filter((d) => {
    if (!searchQuery.trim()) return true;
    const s = searchQuery.toLowerCase();
    return (
      d.phone?.toLowerCase().includes(s) ||
      d.name?.toLowerCase().includes(s) ||
      d.dropOffStage?.toLowerCase().includes(s) ||
      d.city?.toLowerCase().includes(s)
    );
  });

  const filteredHuman = humanTakeovers.filter((h) => {
    if (!searchQuery.trim()) return true;
    const s = searchQuery.toLowerCase();
    return (
      h.phone?.toLowerCase().includes(s) ||
      h.customerName?.toLowerCase().includes(s) ||
      h.pauseReason?.toLowerCase().includes(s)
    );
  });

  const filteredEcommerceLeads = ecommerceLeads.filter((l) => {
    if (ecommRepFilter !== "ALL" && l.assignedEmployeeName !== ecommRepFilter) return false;
    if (ecommTypeFilter !== "ALL") {
      if (ecommTypeFilter === "WEBSITE_ORDER" && l.businessType !== "Website Order") return false;
      if (ecommTypeFilter === "PERSONAL_USE" && l.businessType === "Website Order") return false;
    }
    if (ecommStatusFilter !== "ALL") {
      if (ecommStatusFilter === "NEW" && l.status !== "NEW") return false;
      if (ecommStatusFilter === "CONTACTED" && l.status !== "CONTACTED") return false;
      if (
        ecommStatusFilter === "IN_PROGRESS" &&
        !["INTERESTED", "QUOTATION_SENT", "NEGOTIATION"].includes(l.status)
      ) {
        return false;
      }
      if (ecommStatusFilter === "CONVERTED" && l.status !== "CONVERTED") return false;
      if (ecommStatusFilter === "LOST" && l.status !== "LOST") return false;
    }
    if (!searchQuery.trim()) return true;
    const s = searchQuery.toLowerCase();
    return (
      l.customerName?.toLowerCase().includes(s) ||
      l.phone?.toLowerCase().includes(s) ||
      l.leadNumber?.toLowerCase().includes(s) ||
      l.requirementDescription?.toLowerCase().includes(s)
    );
  });

  const exportEcommerceExcel = () => {
    if (!filteredEcommerceLeads.length) {
      alert("No E-Commerce enquiries to export.");
      return;
    }
    const headers = [
      "Lead ID",
      "Inquiry Type",
      "Customer Name",
      "Phone",
      "Assigned E-Commerce Executive",
      "Status",
      "Order Value (INR)",
      "Follow-up Date",
      "Notes / Order ID",
      "Created At",
    ];
    const rows = filteredEcommerceLeads.map((l) => [
      l.leadNumber || "",
      l.businessType || "Personal Use",
      l.customerName || "",
      l.phone || "",
      l.assignedEmployeeName || "",
      l.status || "NEW",
      l.estimatedValue || 0,
      l.followupDate ? new Date(l.followupDate).toLocaleDateString("en-IN") : "",
      (l.internalNotes || []).slice(-1)[0] || l.requirementDescription || "",
      l.createdAt ? new Date(l.createdAt).toLocaleString("en-IN") : "",
    ]);
    downloadCsv(`RN_Valves_Ecommerce_Leads_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  const filteredResolvedQueries = resolvedQueries.filter((qItem) => {
    if (queryCatFilter !== "ALL" && qItem.queryCategory !== queryCatFilter) return false;
    if (!searchQuery.trim()) return true;
    const s = searchQuery.toLowerCase();
    return (
      qItem.phone?.toLowerCase().includes(s) ||
      qItem.name?.toLowerCase().includes(s) ||
      qItem.queryLabel?.toLowerCase().includes(s) ||
      qItem.resolutionNote?.toLowerCase().includes(s)
    );
  });

  const exportQueriesExcel = () => {
    if (!filteredResolvedQueries.length) {
      alert("No resolved / normal queries to export.");
      return;
    }
    const headers = [
      "Customer Name",
      "Phone",
      "Query Type",
      "Resolution / Chat Summary",
      "Interactions",
      "Last Active",
    ];
    const rows = filteredResolvedQueries.map((q) => [
      q.name || "",
      q.phone || "",
      q.queryLabel || "",
      q.resolutionNote || "",
      q.totalEnquiriesCount || 1,
      q.lastContactedAt ? new Date(q.lastContactedAt).toLocaleString("en-IN") : "",
    ]);
    downloadCsv(`RN_Valves_Resolved_Normal_Queries_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#F8FAFC] dark:bg-slate-950 transition-colors">
      <Header
        title={currentHeader.title}
        subtitle={currentHeader.subtitle}
        onRefresh={() => fetchData(true)}
        loading={loading}
      />

      <main className="p-4 sm:p-6 lg:p-7 space-y-5 max-w-7xl mx-auto w-full">
        {reassignMsg && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center justify-between animate-in fade-in shadow-sm">
            <span>✅ {reassignMsg}</span>
          </div>
        )}

        {/* 1. Overview KPI Tiles (Shown on Executives & All Pipeline Leads views) */}
        {(activeTab === "executives" || activeTab === "leads") && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {/* Total Inquiries */}
          <Card hover>
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Total Inquiries
                </span>
                <MessageSquare className="w-4 h-4 text-blue-500" />
              </div>
              <div className="mt-2.5">
                {loading ? (
                  <div className="h-7 w-12 bg-slate-200 dark:bg-slate-800 rounded animate-pulse"></div>
                ) : (
                  <p className="text-2xl font-black text-slate-900 dark:text-white">
                    {summary.totalInquiries}
                  </p>
                )}
                <p className="text-[10px] text-slate-400 mt-0.5">Started chat</p>
              </div>
            </CardContent>
          </Card>

          {/* Fully Qualified Leads */}
          <Card hover>
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Formed Leads
                </span>
                <Kanban className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="mt-2.5">
                {loading ? (
                  <div className="h-7 w-12 bg-slate-200 dark:bg-slate-800 rounded animate-pulse"></div>
                ) : (
                  <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {summary.totalLeads}
                  </p>
                )}
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                  {summary.leadCompletionRate}% Qualified
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Assigned Leads */}
          <Card hover>
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Assigned Leads
                </span>
                <UserCheck className="w-4 h-4 text-rn-600" />
              </div>
              <div className="mt-2.5">
                {loading ? (
                  <div className="h-7 w-12 bg-slate-200 dark:bg-slate-800 rounded animate-pulse"></div>
                ) : (
                  <p className="text-2xl font-black text-rn-600 dark:text-rn-400">
                    {summary.totalAssignedLeads}
                  </p>
                )}
                <p className="text-[10px] text-slate-400 mt-0.5">Routed by PIN</p>
              </div>
            </CardContent>
          </Card>

          {/* Unassigned Leads */}
          <div
            className={`p-4 rounded-2xl border shadow-sm flex flex-col justify-between cursor-pointer transition-all ${
              summary.totalUnassignedLeads > 0
                ? "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900 ring-2 ring-rose-200 dark:ring-rose-900/40"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            }`}
            onClick={() => {
              switchTab("leads");
              setSelectedRepFilter("UNASSIGNED");
            }}
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Unassigned
              </span>
              <UserX className="w-4 h-4 text-rose-600" />
            </div>
            <div className="mt-2.5">
              {loading ? (
                <div className="h-7 w-12 bg-slate-200 dark:bg-slate-800 rounded animate-pulse"></div>
              ) : (
                <p className="text-2xl font-black text-rose-600 dark:text-rose-400">
                  {summary.totalUnassignedLeads}
                </p>
              )}
              <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-0.5">
                {summary.totalUnassignedLeads > 0 ? "Needs Routing ⚠️" : "All Routed ✅"}
              </p>
            </div>
          </div>

          {/* Dropped Off at "Hi" */}
          <Card
            hover
            className="cursor-pointer"
            onClick={() => switchTab("dropped")}
          >
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Dropped at "Hi"
                </span>
                <PhoneMissed className="w-4 h-4 text-amber-600" />
              </div>
              <div className="mt-2.5">
                {loading ? (
                  <div className="h-7 w-12 bg-slate-200 dark:bg-slate-800 rounded animate-pulse"></div>
                ) : (
                  <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
                    {summary.totalDroppedAtHi}
                  </p>
                )}
                <p className="text-[10px] text-slate-400 mt-0.5">Abandoned at greeting</p>
              </div>
            </CardContent>
          </Card>

          {/* Human Handover */}
          <Card
            hover
            className="cursor-pointer"
            onClick={() => switchTab("human")}
          >
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
                  Human Handover
                </span>
                <Bot className="w-4 h-4 text-purple-600" />
              </div>
              <div className="mt-2.5">
                {loading ? (
                  <div className="h-7 w-12 bg-slate-200 dark:bg-slate-800 rounded animate-pulse"></div>
                ) : (
                  <p className="text-2xl font-black text-purple-600 dark:text-purple-400">
                    {summary.totalHumanTakeovers}
                  </p>
                )}
                <p className="text-[10px] text-slate-400 mt-0.5">Human mode active</p>
              </div>
            </CardContent>
          </Card>
        </div>
        )}

        {/* 2. Clean Minimalist Section Switcher & Search Toolbar */}
        <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 rounded-2xl border border-slate-200/85 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Clean Segmented Sub-View Pills (Synchronized with Left Sidebar Dropdown) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: "executives", label: "Sales Executives", count: executives.length, icon: Users },
              { id: "leads", label: "All Pipeline Leads", count: allLeads.length, icon: Kanban },
              { id: "ecommerce", label: "E-Commerce Panel", count: ecommerceLeads.length, icon: ShoppingBag },
              { id: "dropped", label: 'Dropped at "Hi"', count: droppedAtHi.length, icon: PhoneMissed },
              { id: "human", label: "Human Takeovers", count: humanTakeovers.length, icon: Bot },
              { id: "queries", label: "Resolved / Normal Queries", count: resolvedQueries.length, icon: CheckCircle2 },
              { id: "reports", label: "Reports & Excel", count: allLeads.length, icon: FileSpreadsheet },
              { id: "rep_portal", label: "Sales Rep Portal", count: null, icon: UserCheck },
            ].map((tabItem) => {
              const Icon = tabItem.icon;
              const isSelected = activeTab === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => switchTab(tabItem.id)}
                  className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs whitespace-nowrap transition-all ${
                    isSelected
                      ? "bg-[#DCEBFF] dark:bg-rn-900/60 text-slate-900 dark:text-white font-semibold"
                      : "text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-100/90 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? "text-[#1091d0] dark:text-rn-400" : "text-slate-400"
                    }`}
                  />
                  <span>{tabItem.label}</span>
                  {tabItem.count !== null && (
                    <span
                      className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                        isSelected
                          ? "bg-[#C2DBFA] dark:bg-rn-800 text-slate-800 dark:text-rn-100"
                          : "bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {tabItem.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Search + Standalone Rep Portal Link */}
          <div className="flex items-center gap-2.5 w-full lg:w-auto">
            <div className="flex-1 lg:w-60">
              <Input
                type="text"
                placeholder="Search phone, rep, city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={Search}
              />
            </div>
            <Link
              href="/rep-portal"
              target="_blank"
              className="text-xs font-semibold text-[#1091d0] dark:text-rn-300 hover:bg-[#EDF5FF] dark:hover:bg-slate-800 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F9FF] dark:bg-slate-800/70 border border-[#D3E7FC] dark:border-slate-700 shrink-0 transition-colors"
            >
              <span>Rep Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* TAB 1: SALES EXECUTIVE DISTRIBUTION MATRIX */}
        {activeTab === "executives" && (
          <div className="space-y-6">
            <Card>
              <div className="p-4 px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                    Executive Territory Allocation & Live Performance
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Lead routing determined dynamically by customer area PIN code match
                  </p>
                </div>
                <Badge variant="primary" size="sm">
                  {summary.totalAssignedLeads} Routed Leads
                </Badge>
              </div>

              <div className="table-responsive">
                <table className="table table-hover table-striped align-middle mb-0 text-xs">
                  <thead className="table-light border-bottom text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Sales Executive</th>
                      <th className="px-4 py-3">Assigned Region</th>
                      <th className="px-4 py-3">WhatsApp Contact</th>
                      <th className="px-4 py-3 text-center">Total Leads</th>
                      <th className="px-4 py-3 text-center">Won</th>
                      <th className="px-4 py-3 text-center">In Progress</th>
                      <th className="px-4 py-3">Share of Leads</th>
                      <th className="px-4 py-3 text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {loading ? (
                      [1, 2, 3, 4].map((k) => (
                        <tr key={k} className="animate-pulse">
                          <td className="px-6 py-4">
                            <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-32 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="h-4 w-6 bg-slate-200 dark:bg-slate-800 rounded mx-auto"></div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="h-4 w-6 bg-slate-100 dark:bg-slate-800/60 rounded mx-auto"></div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="h-4 w-6 bg-slate-100 dark:bg-slate-800/60 rounded mx-auto"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-2 w-28 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="h-6 w-16 bg-slate-200 dark:bg-slate-800 rounded ml-auto"></div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <>
                        {executives.map((ex) => (
                          <tr
                            key={ex.name}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-slate-900 dark:text-white text-sm">
                                  {ex.name}
                                </span>
                                {ex.employeeCode && (
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                                    {ex.employeeCode}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400">RN Sales Executive</span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-medium text-slate-700 dark:text-slate-300">
                                {ex.state}
                              </span>
                              {ex.area && ex.area !== ex.state && (
                                <p className="text-[10px] text-slate-400 truncate max-w-xs" title={ex.area}>
                                  {ex.area}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4 font-mono font-medium text-slate-600 dark:text-slate-300">
                              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                                {ex.mobile}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center font-bold text-sm text-slate-900 dark:text-white">
                              <span
                                className={`px-2.5 py-1 rounded-full ${
                                  ex.leadsCount > 0
                                    ? "bg-rn-50 dark:bg-rn-950/60 text-rn-700 dark:text-rn-300 font-extrabold"
                                    : "text-slate-400"
                                }`}
                              >
                                {ex.leadsCount}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center font-bold text-emerald-600 dark:text-emerald-400">
                              {ex.convertedCount}
                            </td>
                            <td className="px-6 py-4 text-center font-semibold text-slate-700 dark:text-slate-300">
                              {ex.inProgressCount}
                            </td>
                            <td className="px-6 py-4">
                              <div className="space-y-1">
                                <div className="flex justify-between text-[10px]">
                                  <span className="font-bold text-slate-700 dark:text-slate-300">
                                    {ex.sharePercent}%
                                  </span>
                                  <span className="text-slate-400">
                                    ₹{ex.totalEstimatedValue ? ex.totalEstimatedValue.toLocaleString("en-IN") : "0"}
                                  </span>
                                </div>
                                <div className="h-1.5 w-32 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-rn-600 rounded-full transition-all"
                                    style={{ width: `${ex.sharePercent}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => {
                                  switchTab("leads");
                                  setSelectedRepFilter(ex.name);
                                }}
                              >
                                View Leads →
                              </Button>
                            </td>
                          </tr>
                        ))}

                        {/* Unassigned Leads Row */}
                        <tr
                          className={`border-t-2 ${
                            summary.totalUnassignedLeads > 0
                              ? "bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                              : "bg-slate-50/40 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800"
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="font-bold text-rose-700 dark:text-rose-400 text-sm flex items-center gap-1.5">
                              <UserX className="w-4 h-4 text-rose-600 shrink-0" />
                              Unassigned / Unrouted
                            </div>
                            <span className="text-[10px] text-rose-600 dark:text-rose-400">
                              PIN not matched to any territory
                            </span>
                          </td>
                          <td className="px-6 py-4 text-rose-700 dark:text-rose-400 text-xs italic">
                            Unmapped PINs
                          </td>
                          <td className="px-6 py-4 text-slate-400 font-mono text-xs">—</td>
                          <td className="px-6 py-4 text-center font-black text-rose-700 dark:text-rose-400 text-sm">
                            <span className="px-2.5 py-1 bg-rose-100 dark:bg-rose-950 rounded-full">
                              {summary.totalUnassignedLeads}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center text-slate-400">—</td>
                          <td className="px-6 py-4 text-center font-bold text-rose-700 dark:text-rose-400">
                            {summary.totalUnassignedLeads}
                          </td>
                          <td className="px-6 py-4 text-xs text-rose-700 dark:text-rose-400 font-semibold">
                            {summary.totalUnassignedLeads > 0
                              ? "Requires Manual Assignment"
                              : "None pending"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {summary.totalUnassignedLeads > 0 && (
                              <Button
                                variant="danger"
                                size="xs"
                                onClick={() => {
                                  switchTab("leads");
                                  setSelectedRepFilter("UNASSIGNED");
                                }}
                              >
                                Assign Now →
                              </Button>
                            )}
                          </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* TAB 2: DETAILED LEADS LIST */}
        {activeTab === "leads" && (
          <div className="space-y-4">
            {/* Live Delivery & Handover Tracking KPI Snapshot */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Rep WhatsApp Delivered
                  </p>
                  <p className="text-xl font-black text-emerald-900 dark:text-emerald-100 mt-0.5">
                    {filteredLeads.filter((l) => l.repNotificationStatus !== "FAILED" && l.assignedEmployeeName && l.assignedEmployeeName !== "Unassigned").length} Leads
                  </p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400 mt-0.5">
                    Territory sales reps notified with customer data
                  </p>
                </div>
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    Customers Replied / Handled
                  </p>
                  <p className="text-xl font-black text-blue-900 dark:text-blue-100 mt-0.5">
                    {filteredLeads.filter((l) => l.customerReplyStatus !== "AWAITING_REPLY").length} Inquiries
                  </p>
                  <p className="text-[11px] text-blue-700/80 dark:text-blue-400 mt-0.5">
                    Catalogues & initial greetings delivered
                  </p>
                </div>
                <MessageSquare className="w-6 h-6 text-blue-600 shrink-0" />
              </div>

              <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    Territory Routing Accuracy
                  </p>
                  <p className="text-xl font-black text-purple-900 dark:text-purple-100 mt-0.5">
                    {summary.totalLeads > 0 ? Math.round((summary.totalAssignedLeads / summary.totalLeads) * 100) : 100}% Routed
                  </p>
                  <p className="text-[11px] text-purple-700/80 dark:text-purple-400 mt-0.5">
                    Customers mapped to respective state reps
                  </p>
                </div>
                <MapPin className="w-6 h-6 text-purple-600 shrink-0" />
              </div>
            </div>

            {resendStatusMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="font-bold">{resendStatusMsg}</span>
              </div>
            )}

            {/* Filter Bar */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-400">Filter by Rep:</span>
                {["ALL", "UNASSIGNED", ...executives.map((e) => e.name)].map((rep) => (
                  <button
                    key={rep}
                    onClick={() => setSelectedRepFilter(rep)}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all text-xs ${
                      selectedRepFilter === rep
                        ? rep === "UNASSIGNED"
                          ? "bg-rose-600 text-white shadow-sm"
                          : "bg-rn-600 text-white shadow-sm"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {rep === "ALL"
                      ? "All Leads"
                      : rep === "UNASSIGNED"
                      ? `⚠️ Unassigned (${summary.totalUnassignedLeads})`
                      : rep}
                  </button>
                ))}
              </div>

              <span className="text-xs text-slate-400 font-medium">
                Showing {filteredLeads.length} leads
              </span>
            </div>

            {/* Leads Table */}
            <Card>
              <div className="table-responsive">
                <table className="table table-hover table-striped align-middle mb-0 text-xs">
                  <thead className="table-light border-bottom text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Lead ID</th>
                      <th className="px-4 py-3">Customer / Firm</th>
                      <th className="px-4 py-3">Phone Number</th>
                      <th className="px-4 py-3">Territory Route & PIN</th>
                      <th className="px-4 py-3">Assigned Sales Executive</th>
                      <th className="px-4 py-3 text-center">Rep WhatsApp Alert</th>
                      <th className="px-4 py-3 text-center">Customer Reply</th>
                      <th className="px-4 py-3">Stage</th>
                      <th className="px-4 py-3 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {loading ? (
                      [1, 2, 3, 4, 5].map((k) => (
                        <tr key={k} className="animate-pulse">
                          <td className="px-6 py-4">
                            <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-28 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="h-4 w-20 bg-slate-100 dark:bg-slate-800/60 rounded mx-auto"></div>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="h-4 w-16 bg-slate-100 dark:bg-slate-800/60 rounded mx-auto"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-4 w-16 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded ml-auto"></div>
                          </td>
                        </tr>
                      ))
                    ) : filteredLeads.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-slate-400 text-xs">
                          No leads matching this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredLeads
                        .slice((leadsPage - 1) * leadsPageSize, leadsPage * leadsPageSize)
                        .map((lead) => {
                        const isUnassigned =
                          !lead.assignedEmployeeName || lead.assignedEmployeeName === "Unassigned";

                        const isRepDelivered =
                          !isUnassigned && lead.repNotificationStatus !== "FAILED";

                        return (
                          <tr
                            key={lead._id}
                            className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
                              isUnassigned ? "bg-rose-50/30 dark:bg-rose-950/20" : ""
                            }`}
                          >
                            <td className="px-6 py-4 font-mono font-bold text-slate-500">
                              <div>{lead.leadNumber}</div>
                              <div className="text-[10px] text-slate-400 font-normal">
                                {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : ""}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {lead.customerName}
                              </div>
                              {lead.businessName && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                                  <Building className="w-3 h-3 text-slate-400" />
                                  {lead.businessName}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4 font-mono text-slate-700 dark:text-slate-300">
                              {lead.phone}
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-medium text-slate-800 dark:text-slate-200">
                                {lead.city || lead.state || "India"}
                              </div>
                              {lead.pincode && (
                                <p className="text-[10px] text-slate-500 font-mono">
                                  PIN: {lead.pincode}
                                </p>
                              )}
                              {lead.routingReason && (
                                <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1" title={lead.routingReason}>
                                  {lead.routingReason}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              {isUnassigned ? (
                                <Badge variant="danger" size="xs">
                                  ⚠️ Not Assigned
                                </Badge>
                              ) : (
                                <div>
                                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rn-50 dark:bg-rn-950/60 text-rn-700 dark:text-rn-300 border border-rn-200 dark:border-rn-800 inline-block">
                                    👤 {lead.assignedEmployeeName}
                                  </span>
                                  {lead.repPhone && (
                                    <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                                      {lead.repPhone}
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 text-center">
                              {isUnassigned ? (
                                <span className="text-[11px] text-slate-400 italic">Unassigned</span>
                              ) : isRepDelivered ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Sent to Rep</span>
                                </span>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                    Failed
                                  </span>
                                  <button
                                    onClick={() => handleResendRepAlert(lead)}
                                    disabled={resendingLeadId === lead._id}
                                    className="px-2 py-0.5 bg-amber-500 hover:bg-amber-600 text-white rounded text-[10px] font-bold flex items-center gap-1 transition-colors"
                                    title="Resend WhatsApp alert to sales executive"
                                  >
                                    <Send className="w-2.5 h-2.5" />
                                    <span>{resendingLeadId === lead._id ? "..." : "Resend"}</span>
                                  </button>
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 text-center">
                              {lead.customerReplyStatus === "AWAITING_REPLY" ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  <Clock className="w-2.5 h-2.5 text-amber-600" />
                                  <span>Awaiting Reply</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                  <CheckCircle2 className="w-3 h-3 text-blue-600" />
                                  <span>Replied</span>
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <Badge
                                variant={
                                  lead.status === "CONVERTED"
                                    ? "success"
                                    : lead.status === "NEW"
                                    ? "info"
                                    : "neutral"
                                }
                                size="xs"
                              >
                                {lead.status}
                              </Badge>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => openFollowupModal(lead)}
                                  className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold rounded-xl text-xs inline-flex items-center gap-1 shadow-sm transition-colors"
                                  title="Update Follow-up Progress, Stage & Outcome"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Update</span>
                                </button>
                                <button
                                  onClick={() =>
                                    openManageModal({
                                      leadId: lead._id,
                                      phone: lead.phone,
                                      customerName: lead.customerName,
                                      currentAgentName: lead.assignedEmployeeName,
                                      city: lead.city,
                                      businessName: lead.businessName,
                                    })
                                  }
                                  className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold rounded-xl text-xs inline-flex items-center gap-1 shadow-sm transition-colors"
                                  title="Reassign or Manage Sales Person"
                                >
                                  <UserCog className="w-3.5 h-3.5" />
                                  <span>Manage</span>
                                </button>
                                <Link
                                  href={`/inbox?phone=${encodeURIComponent(lead.phone || "")}`}
                                  className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition-colors"
                                  title="Open Inbox"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                totalItems={filteredLeads.length}
                currentPage={leadsPage}
                pageSize={leadsPageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                onPageChange={(p) => setLeadsPage(p)}
                onPageSizeChange={(sz) => {
                  setLeadsPageSize(sz);
                  setLeadsPage(1);
                }}
              />
            </Card>
          </div>
        )}

        {/* TAB 3: ABANDONED AT "HI" */}
        {activeTab === "dropped" && (
          <div className="space-y-4">
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-5 text-amber-900 dark:text-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-sm flex items-center gap-2">
                  <PhoneMissed className="w-4 h-4 text-amber-600" />
                  Incomplete WhatsApp Inquiries (Dropped at Greeting)
                </h4>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-1 leading-relaxed">
                  These visitors sent an initial greeting ("Hi", "Hello") but dropped off. Send a re-engagement greeting asking for their Name & Area PIN Code. Once they reply with their PIN, our AI automatically transfers the lead to the respective territorial Sales Executive!
                </p>
              </div>
              {filteredDropped.length > 0 && (
                <button
                  onClick={() =>
                    openReengageModal({
                      isBulk: true,
                      count: filteredDropped.length,
                      phones: filteredDropped.map((d) => d.phone),
                    })
                  }
                  className="shrink-0 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>⚡ Re-engage All ({filteredDropped.length})</span>
                </button>
              )}
            </div>

            <Card>
              <div className="table-responsive">
                <table className="table table-hover table-striped align-middle mb-0 text-xs">
                  <thead className="table-light border-bottom text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Phone Number</th>
                      <th className="px-4 py-3">Captured Name</th>
                      <th className="px-4 py-3">Drop-off Stage</th>
                      <th className="px-4 py-3">Interactions</th>
                      <th className="px-4 py-3">Last Active</th>
                      <th className="px-4 py-3 text-end">Re-engage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {loading ? (
                      [1, 2, 3, 4].map((k) => (
                        <tr key={k} className="animate-pulse">
                          <td className="px-6 py-4">
                            <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-48 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-8 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded ml-auto"></div>
                          </td>
                        </tr>
                      ))
                    ) : filteredDropped.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-xs">
                          No dropped off inquiries found.
                        </td>
                      </tr>
                    ) : (
                      filteredDropped
                        .slice((droppedPage - 1) * droppedPageSize, droppedPage * droppedPageSize)
                        .map((d) => (
                        <tr
                          key={d._id || d.phone}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="px-6 py-4 font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            {d.phone}
                          </td>
                          <td className="px-6 py-4 text-slate-700 dark:text-slate-300 font-medium">
                            {d.name}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="warning" size="xs">
                              {d.dropOffStage}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-200">
                            {d.totalEnquiriesCount} interactions
                          </td>
                          <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                            {new Date(d.lastContactedAt).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() =>
                                  openManageModal({
                                    phone: d.phone,
                                    customerName:
                                      d.name && d.name !== "Incomplete Visitor" && d.name !== "WhatsApp Customer"
                                        ? d.name
                                        : "Customer",
                                    currentAgentName: "Unassigned Agent",
                                    city: d.city || "",
                                    businessName: d.businessName || "",
                                    reason: d.dropOffStage || "Dropped at greeting",
                                  })
                                }
                                className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold rounded-xl text-xs inline-flex items-center gap-1 shadow-sm transition-colors"
                                title="Directly assign to Sales Person"
                              >
                                <UserCog className="w-3.5 h-3.5" />
                                <span>Manage</span>
                              </button>
                              <button
                                onClick={() =>
                                  openReengageModal({
                                    phone: d.phone,
                                    name: d.name,
                                    dropOffStage: d.dropOffStage,
                                    totalEnquiriesCount: d.totalEnquiriesCount,
                                  })
                                }
                                className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold rounded-xl text-xs inline-flex items-center gap-1 shadow-sm transition-colors"
                                title="Send WhatsApp greeting asking for Name & PIN"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Greet & Ask PIN</span>
                              </button>
                              <button
                                type="button"
                                disabled={resolvingPhone === d.phone}
                                onClick={() =>
                                  handleQuickResolveQuery(d.phone, d.name, "QUERY_RESOLVED", "resolve")
                                }
                                className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-300 hover:text-emerald-700 border border-slate-200 dark:border-slate-700 font-semibold rounded-xl text-xs inline-flex items-center gap-1 transition-colors"
                                title="Move to Resolved / Normal Queries"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Resolved</span>
                              </button>
                              <Link
                                href={`/inbox?phone=${encodeURIComponent(d.phone || "")}`}
                                className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition-colors"
                                title="Open WhatsApp Inbox"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                totalItems={filteredDropped.length}
                currentPage={droppedPage}
                pageSize={droppedPageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                onPageChange={(p) => setDroppedPage(p)}
                onPageSizeChange={(sz) => {
                  setDroppedPageSize(sz);
                  setDroppedPage(1);
                }}
              />
            </Card>
          </div>
        )}

        {/* TAB 4: HUMAN TAKEOVER REQUESTS */}
        {activeTab === "human" && (
          <div className="space-y-4">
            <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/50 rounded-2xl p-5 text-purple-900 dark:text-purple-200">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Bot className="w-4 h-4 text-purple-600" />
                Human Takeover Converted Inquiries
              </h4>
              <p className="text-xs text-purple-800/80 dark:text-purple-300/80 mt-1 leading-relaxed">
                These users requested live sales executive support. AI bot auto-replies are paused to let human agents handle quotation negotiations.
              </p>
            </div>

            <Card>
              <div className="table-responsive">
                <table className="table table-hover table-striped align-middle mb-0 text-xs">
                  <thead className="table-light border-bottom text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Customer Phone</th>
                      <th className="px-4 py-3">Customer Name / Firm</th>
                      <th className="px-4 py-3">Handover Reason</th>
                      <th className="px-4 py-3">Assigned Agent / Team</th>
                      <th className="px-4 py-3">Last Message</th>
                      <th className="px-4 py-3 text-end">Inbox Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {loading ? (
                      [1, 2, 3].map((k) => (
                        <tr key={k} className="animate-pulse">
                          <td className="px-6 py-4">
                            <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-40 bg-slate-200 dark:bg-slate-800 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded ml-auto"></div>
                          </td>
                        </tr>
                      ))
                    ) : filteredHuman.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-xs">
                          No human takeover requests currently pending.
                        </td>
                      </tr>
                    ) : (
                      filteredHuman
                        .slice((humanPage - 1) * humanPageSize, humanPage * humanPageSize)
                        .map((h) => (
                        <tr
                          key={h._id || h.phone}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="px-6 py-4 font-mono font-bold text-slate-900 dark:text-white">
                            {h.phone}
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {h.customerName}
                            </div>
                            {h.businessName && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {h.businessName}
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="purple" size="xs">
                              {h.pauseReason}
                            </Badge>
                          </td>
                          <td className="px-6 py-4">
                            {h.assignedAgentName && h.assignedAgentName !== "Unassigned Agent" ? (
                              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                👤 {h.assignedAgentName}
                              </span>
                            ) : (
                              <Badge variant="danger" size="xs">
                                ⚠️ Unassigned Agent
                              </Badge>
                            )}
                          </td>
                          <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                            {new Date(h.lastCustomerMessageAt).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() =>
                                  openManageModal({
                                    phone: h.phone,
                                    customerName: h.customerName,
                                    currentAgentName: h.assignedAgentName,
                                    city: h.city,
                                    businessName: h.businessName,
                                    reason: h.pauseReason,
                                  })
                                }
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-sm transition-colors"
                              >
                                <UserCog className="w-3.5 h-3.5" />
                                <span>Manage</span>
                              </button>
                              <button
                                type="button"
                                disabled={resolvingPhone === h.phone}
                                onClick={() =>
                                  handleQuickResolveQuery(
                                    h.phone,
                                    h.customerName,
                                    "QUERY_RESOLVED",
                                    "resolve"
                                  )
                                }
                                className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold rounded-xl text-xs inline-flex items-center gap-1 transition-colors"
                                title="Mark Customer Query Resolved"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Resolved</span>
                              </button>
                              <Link
                                href={`/inbox?phone=${encodeURIComponent(h.phone || "")}`}
                                className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950 text-slate-700 dark:text-slate-200 hover:text-purple-600 font-bold rounded-xl text-xs inline-flex items-center gap-1 transition-colors"
                                title="Open WhatsApp Chat"
                              >
                                <span>Chat</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                totalItems={filteredHuman.length}
                currentPage={humanPage}
                pageSize={humanPageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                onPageChange={(p) => setHumanPage(p)}
                onPageSizeChange={(sz) => {
                  setHumanPageSize(sz);
                  setHumanPage(1);
                }}
              />
            </Card>
          </div>
        )}

        {/* TAB 4b: CUSTOMER QUERIES RESOLVED & NORMAL QUERY CHATS */}
        {activeTab === "queries" && (
          <div className="space-y-4">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              <Card hover className="cursor-pointer" onClick={() => setQueryCatFilter("ALL")}>
                <CardContent className="p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Total Resolved / Normal
                  </span>
                  <p className="text-2xl font-black text-slate-900 dark:text-white mt-1.5">
                    {resolvedQueries.length}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Excluded from Dropped at "Hi"
                  </p>
                </CardContent>
              </Card>

              <Card hover className="cursor-pointer" onClick={() => setQueryCatFilter("QUERY_RESOLVED")}>
                <CardContent className="p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">
                    Queries Resolved
                  </span>
                  <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1.5">
                    {resolvedQueries.filter((q) => q.queryCategory === "QUERY_RESOLVED").length}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Closed by CRM team</p>
                </CardContent>
              </Card>

              <Card hover className="cursor-pointer" onClick={() => setQueryCatFilter("CUSTOMER_CARE")}>
                <CardContent className="p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1091d0] block">
                    Support / HR Queries
                  </span>
                  <p className="text-2xl font-black text-[#1091d0] dark:text-rn-400 mt-1.5">
                    {resolvedQueries.filter((q) => q.queryCategory === "CUSTOMER_CARE").length}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Care / Service / HR shared</p>
                </CardContent>
              </Card>

              <Card hover className="cursor-pointer" onClick={() => setQueryCatFilter("CATALOGUE_PRICE")}>
                <CardContent className="p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 block">
                    Catalogue / Price Chat
                  </span>
                  <p className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1.5">
                    {
                      resolvedQueries.filter(
                        (q) =>
                          q.queryCategory === "CATALOGUE_PRICE" ||
                          q.queryCategory === "REP_INFO_VIEWED" ||
                          q.queryCategory === "NORMAL_QUERY"
                      ).length
                    }
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Normal product / info chats</p>
                </CardContent>
              </Card>
            </div>

            <Card className="overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: "ALL", label: `All (${resolvedQueries.length})` },
                    { id: "QUERY_RESOLVED", label: "Customer Query Resolved" },
                    { id: "NORMAL_QUERY", label: "Normal Query Chat" },
                    { id: "CUSTOMER_CARE", label: "Support / HR Shared" },
                    { id: "CATALOGUE_PRICE", label: "Catalogue / Price Checked" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setQueryCatFilter(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs transition-all ${
                        queryCatFilter === f.id
                          ? "bg-[#DCEBFF] dark:bg-rn-900/60 text-slate-900 dark:text-white font-semibold"
                          : "bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <Button
                  variant="secondary"
                  size="xs"
                  icon={FileSpreadsheet}
                  onClick={exportQueriesExcel}
                >
                  Export Excel ({filteredResolvedQueries.length})
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 dark:bg-slate-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                      <th className="py-3 px-4">Phone Number</th>
                      <th className="py-3 px-4">Customer Name</th>
                      <th className="py-3 px-4">Query Category</th>
                      <th className="py-3 px-4">Resolution / Chat Summary</th>
                      <th className="py-3 px-4">Interactions</th>
                      <th className="py-3 px-4">Last Active</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {filteredResolvedQueries.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          No resolved or normal query chats match your filter.
                        </td>
                      </tr>
                    ) : (
                      filteredResolvedQueries
                        .slice((queriesPage - 1) * queriesPageSize, queriesPage * queriesPageSize)
                        .map((q) => {
                          const catBadge =
                            q.queryCategory === "QUERY_RESOLVED"
                              ? "success"
                              : q.queryCategory === "CUSTOMER_CARE"
                              ? "info"
                              : q.queryCategory === "CATALOGUE_PRICE"
                              ? "purple"
                              : "neutral";

                          return (
                            <tr
                              key={q._id || q.phone}
                              className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                                {q.phone}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                                {q.name}
                              </td>
                              <td className="py-3.5 px-4">
                                <Badge variant={catBadge} size="sm">
                                  {q.queryLabel}
                                </Badge>
                              </td>
                              <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                                <p className="line-clamp-2 text-[11px]">{q.resolutionNote}</p>
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                                {q.totalEnquiriesCount || 1} msgs
                              </td>
                              <td className="py-3.5 px-4 text-slate-500">
                                {q.lastContactedAt
                                  ? new Date(q.lastContactedAt).toLocaleString("en-IN", {
                                      day: "2-digit",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : ""}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openManageModal({
                                        phone: q.phone,
                                        customerName: q.name,
                                        currentAgentName: "Unassigned Agent",
                                        city: q.city || "",
                                        businessName: q.businessName || "",
                                        reason: q.queryLabel,
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#DCEBFF] text-slate-700 dark:text-slate-200 font-semibold text-[11px] transition-colors"
                                  >
                                    Manage
                                  </button>
                                  <button
                                    type="button"
                                    disabled={resolvingPhone === q.phone}
                                    onClick={() =>
                                      handleQuickResolveQuery(
                                        q.phone,
                                        q.name,
                                        "QUERY_RESOLVED",
                                        "reopen"
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-amber-600 text-[11px] font-medium transition-colors"
                                    title="Move back to Dropped at Hi"
                                  >
                                    Reopen
                                  </button>
                                  <Link
                                    href={`/inbox?phone=${encodeURIComponent(q.phone || "")}`}
                                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    title="View WhatsApp Chat"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                totalItems={filteredResolvedQueries.length}
                currentPage={queriesPage}
                pageSize={queriesPageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                onPageChange={(p) => setQueriesPage(p)}
                onPageSizeChange={(sz) => {
                  setQueriesPageSize(sz);
                  setQueriesPage(1);
                }}
              />
            </Card>
          </div>
        )}

        {/* TAB 5: REPORTS & EXCEL EXPORT PANEL */}
        {activeTab === "reports" && (
          <div className="space-y-5 animate-fadeIn">
            {/* Top Action & Export Toolbar */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/85 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                  <span>Lead Distribution & Executive Performance Reports</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Generate detailed lead sheets, executive summary scorecards, and print-ready PDF reports.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() =>
                    exportToExcel(
                      filteredReportLeads,
                      `RN_Valves_Leads_Report_${reportRepFilter}_${reportStatusFilter}`
                    )
                  }
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Leads Excel ({filteredReportLeads.length})</span>
                  <Download className="w-3 h-3" />
                </button>

                <button
                  type="button"
                  onClick={exportExecutiveSummaryExcel}
                  className="px-3.5 py-2 bg-[#1091d0] hover:bg-[#0c7db5] text-white font-semibold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Executive Summary Excel</span>
                  <Download className="w-3 h-3" />
                </button>

                <button
                  type="button"
                  onClick={() => typeof window !== "undefined" && window.print()}
                  className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-xs inline-flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition-all"
                >
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            {/* Filter Controls Bar */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/85 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs no-print">
              <div className="flex flex-wrap items-center gap-3">
                {/* Rep Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-500">Executive:</span>
                  <select
                    value={reportRepFilter}
                    onChange={(e) => setReportRepFilter(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#1091d0]"
                  >
                    <option value="ALL">All Sales Executives ({executives.length})</option>
                    <option value="UNASSIGNED">Unassigned Only</option>
                    {executives.map((e) => (
                      <option key={e.name} value={e.name}>
                        {e.name} ({e.leadsCount || 0} leads)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-500">Stage:</span>
                  <select
                    value={reportStatusFilter}
                    onChange={(e) => setReportStatusFilter(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#1091d0]"
                  >
                    <option value="ALL">All Statuses / Outcomes</option>
                    <option value="CONVERTED">Converted / Won Deals</option>
                    <option value="QUOTATION_SENT">Quotation Sent</option>
                    <option value="NEGOTIATION">In Negotiation</option>
                    <option value="CONTACTED">Contacted (Follow-up)</option>
                    <option value="NEW">New Inquiries</option>
                    <option value="LOST">Lost Deals</option>
                  </select>
                </div>

                {/* Date Range Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-500">Timeline:</span>
                  <select
                    value={reportDateRange}
                    onChange={(e) => setReportDateRange(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#1091d0]"
                  >
                    <option value="ALL">All Time</option>
                    <option value="TODAY">Today</option>
                    <option value="YESTERDAY">Yesterday</option>
                    <option value="LAST_7">Last 7 Days</option>
                    <option value="LAST_30">Last 30 Days</option>
                    <option value="CUSTOM">Custom Date Range</option>
                  </select>
                </div>

                {reportDateRange === "CUSTOM" && (
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={reportCustomStart}
                      onChange={(e) => setReportCustomStart(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
                    />
                    <span className="text-slate-400">to</span>
                    <input
                      type="date"
                      value={reportCustomEnd}
                      onChange={(e) => setReportCustomEnd(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
                    />
                  </div>
                )}
              </div>

              <div className="text-slate-500 font-medium">
                Showing <strong className="text-slate-800 dark:text-white">{filteredReportLeads.length}</strong> matching leads
              </div>
            </div>

            {/* 5 Minimalist Report KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Filtered Leads
                </span>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {filteredReportLeads.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">In selected criteria</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-emerald-200/90 dark:border-emerald-800/60 rounded-2xl p-4 shadow-sm">
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
                  Won (Converted)
                </span>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  {filteredReportLeads.filter((l) => l.status === "CONVERTED").length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {filteredReportLeads.length > 0
                    ? Math.round(
                        (filteredReportLeads.filter((l) => l.status === "CONVERTED").length /
                          filteredReportLeads.length) *
                          100
                      )
                    : 0}% Win Rate
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-sky-200/90 dark:border-sky-800/60 rounded-2xl p-4 shadow-sm">
                <span className="text-[10px] font-bold text-[#1091d0] dark:text-sky-400 uppercase tracking-wider block">
                  Active Follow-up
                </span>
                <p className="text-2xl font-black text-[#1091d0] dark:text-sky-400 mt-1">
                  {filteredReportLeads.filter((l) => l.status !== "CONVERTED" && l.status !== "LOST").length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Quotes & negotiations</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-rose-200/90 dark:border-rose-800/60 rounded-2xl p-4 shadow-sm">
                <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                  Lost Deals
                </span>
                <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
                  {lostReportLeads.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Competitor / pricing</p>
              </div>

              <div className="col-span-2 md:col-span-1 bg-white dark:bg-slate-900 border border-indigo-200/90 dark:border-indigo-800/60 rounded-2xl p-4 shadow-sm">
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                  Pipeline Value
                </span>
                <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 truncate">
                  ₹{filteredReportLeads.reduce((s, l) => s + (Number(l.estimatedValue) || 0), 0).toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Estimated order value</p>
              </div>
            </div>

            {/* Executive Scorecard & Loss Reason Market Intelligence Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Executive Summary Table */}
              <Card className="lg:col-span-2">
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Executive-Wise Report Scorecard
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Click any executive row to filter detailed report below
                    </p>
                  </div>
                  {reportRepFilter !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setReportRepFilter("ALL")}
                      className="text-[11px] font-semibold text-[#1091d0] hover:underline"
                    >
                      Show All Executives
                    </button>
                  )}
                </div>
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0 text-xs">
                    <thead>
                      <tr>
                        <th className="px-4 py-2.5">Executive</th>
                        <th className="px-3 py-2.5 text-center">Assigned</th>
                        <th className="px-3 py-2.5 text-center">Won</th>
                        <th className="px-3 py-2.5 text-center">Follow-up</th>
                        <th className="px-3 py-2.5 text-center">Lost</th>
                        <th className="px-3 py-2.5 text-center">Win %</th>
                        <th className="px-4 py-2.5 text-end">Value (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportExecutiveSummary.map((r) => (
                        <tr
                          key={r.name}
                          onClick={() =>
                            setReportRepFilter(reportRepFilter === r.name ? "ALL" : r.name)
                          }
                          className={`cursor-pointer ${
                            reportRepFilter === r.name ? "bg-[#EEF6FF] dark:bg-rn-950/40" : ""
                          }`}
                        >
                          <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                            {r.name}
                            <span className="block text-[10px] text-slate-400 font-normal truncate max-w-[180px]">
                              {r.state}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center font-bold text-slate-800 dark:text-slate-200">
                            {r.total}
                          </td>
                          <td className="px-3 py-2.5 text-center font-bold text-emerald-600">
                            {r.won}
                          </td>
                          <td className="px-3 py-2.5 text-center font-semibold text-[#1091d0]">
                            {r.active}
                          </td>
                          <td className="px-3 py-2.5 text-center font-semibold text-rose-600">
                            {r.lost}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-[11px]">
                              {r.winRate}%
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-end font-bold text-slate-900 dark:text-white">
                            ₹{r.value.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Loss Reason Market Intelligence */}
              <Card>
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Loss Reason Intelligence
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Why lost inquiries did not convert ({lostReportLeads.length} lost)
                  </p>
                </div>
                <div className="p-4 space-y-3">
                  {lossBreakdownList.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No lost deals in the selected period — great job!
                    </div>
                  ) : (
                    lossBreakdownList.map((item) => (
                      <div key={item.reason} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300 truncate pr-2">
                            {item.reason}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white shrink-0">
                            {item.count} ({item.percent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full transition-all"
                            style={{ width: `${Math.max(item.percent, 6)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>

            {/* Reports Leads Table */}
            <Card>
              <div className="table-responsive">
                <table className="table table-hover table-striped align-middle mb-0 text-xs">
                  <thead className="table-light border-bottom text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Lead ID & Date</th>
                      <th className="px-4 py-3">Customer / Firm</th>
                      <th className="px-4 py-3">Phone Number</th>
                      <th className="px-4 py-3">Territory / PIN</th>
                      <th className="px-4 py-3">Assigned Executive</th>
                      <th className="px-4 py-3">Status / Outcome</th>
                      <th className="px-4 py-3 text-end">Deal Value (₹)</th>
                      <th className="px-4 py-3">Follow-up Date</th>
                      <th className="px-4 py-3">Latest Notes</th>
                      <th className="px-4 py-3 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredReportLeads.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center text-slate-400 text-xs">
                          No leads matched the selected report filters.
                        </td>
                      </tr>
                    ) : (
                      filteredReportLeads
                        .slice((reportsPage - 1) * reportsPageSize, reportsPage * reportsPageSize)
                        .map((lead) => (
                        <tr
                          key={lead._id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="px-6 py-4 font-mono font-bold text-slate-600 dark:text-slate-400">
                            <div>{lead.leadNumber}</div>
                            <div className="text-[10px] text-slate-400 font-normal">
                              {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : ""}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {lead.customerName}
                            </div>
                            {lead.businessName && (
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Building className="w-3 h-3 text-slate-400" />
                                {lead.businessName}
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-700 dark:text-slate-300">
                            {lead.phone}
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {lead.city || lead.state || "India"}
                            </div>
                            {lead.pincode && (
                              <p className="text-[10px] text-slate-400 font-mono">
                                PIN: {lead.pincode}
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rn-50 dark:bg-rn-950/60 text-rn-700 dark:text-rn-300 border border-rn-200 dark:border-rn-800 inline-block">
                              👤 {lead.assignedEmployeeName}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <Badge
                              variant={
                                lead.status === "CONVERTED"
                                  ? "success"
                                  : lead.status === "LOST"
                                  ? "danger"
                                  : lead.status === "QUOTATION_SENT" || lead.status === "NEGOTIATION"
                                  ? "purple"
                                  : lead.status === "CONTACTED"
                                  ? "warning"
                                  : "info"
                              }
                              size="xs"
                            >
                              {lead.status === "CONVERTED" ? "🎉 WON" : lead.status}
                            </Badge>
                            {lead.lossReason && (
                              <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1 font-medium">
                                Reason: {lead.lossReason}
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right font-bold text-slate-900 dark:text-white">
                            {lead.estimatedValue ? `₹${Number(lead.estimatedValue).toLocaleString("en-IN")}` : "—"}
                          </td>
                          <td className="px-6 py-4 text-slate-500">
                            {lead.followupDate ? new Date(lead.followupDate).toLocaleDateString() : "—"}
                          </td>
                          <td className="px-6 py-4 max-w-xs text-slate-600 dark:text-slate-400 truncate">
                            {lead.internalNotes && lead.internalNotes.length > 0
                              ? lead.internalNotes[lead.internalNotes.length - 1]
                              : "No notes"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openFollowupModal(lead)}
                                className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold rounded-xl text-xs inline-flex items-center gap-1 shadow-sm transition-colors"
                                title="Update Follow-up Progress & Outcome"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Update</span>
                              </button>
                              <Link
                                href={`/inbox?phone=${encodeURIComponent(lead.phone || "")}`}
                                className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl transition-colors"
                                title="Open WhatsApp Chat"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                totalItems={filteredReportLeads.length}
                currentPage={reportsPage}
                pageSize={reportsPageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                onPageChange={(p) => setReportsPage(p)}
                onPageSizeChange={(sz) => {
                  setReportsPageSize(sz);
                  setReportsPage(1);
                }}
              />
            </Card>
          </div>
        )}

        {/* TAB 6: SALES REP FOLLOW-UP PORTAL */}
        {activeTab === "rep_portal" && (
          <div className="space-y-6 animate-fadeIn">
            {/* Sales Rep Selector */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs text-slate-500 uppercase tracking-wider">
                  Select Sales Executive:
                </span>
                {executives.map((exec) => {
                  const isSelected = portalRepName === exec.name;
                  return (
                    <button
                      key={exec.name}
                      onClick={() => setPortalRepName(exec.name)}
                      className={`px-3 py-1.5 rounded-xl font-bold transition-all text-xs flex items-center gap-2 ${
                        isSelected
                          ? "bg-rn-600 text-white shadow-sm"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      <span>👤 {exec.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {exec.leadsCount || 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedPortalExec && (
                <button
                  onClick={() =>
                    exportToExcel(
                      portalLeads,
                      `RN_Valves_Leads_${selectedPortalExec.name.replace(/\s+/g, "_")}`
                    )
                  }
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Download {selectedPortalExec.name}'s Leads</span>
                  <Download className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Selected Rep Performance Dashboard */}
            {selectedPortalExec && (
              <div className="bg-gradient-to-br from-rn-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-rn-800/50 space-y-4">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-rn-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
                        {selectedPortalExec.name.charAt(0)}
                      </div>
                      <div>
                        <h2 className="text-lg font-black">{selectedPortalExec.name}</h2>
                        <p className="text-xs text-rn-200 font-mono">
                          📞 {selectedPortalExec.mobile}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 mt-2 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rn-400 shrink-0" />
                      <span>
                        Territory: <strong>{selectedPortalExec.area || selectedPortalExec.state}</strong>
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full md:w-auto">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center border border-white/10">
                      <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">
                        Assigned
                      </span>
                      <p className="text-xl font-black mt-0.5">{portalLeads.length}</p>
                    </div>

                    <div className="bg-emerald-500/20 backdrop-blur-sm rounded-xl p-3 text-center border border-emerald-500/30">
                      <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider block">
                        Won (Converted)
                      </span>
                      <p className="text-xl font-black text-emerald-300 mt-0.5">
                        {portalLeads.filter((l) => l.status === "CONVERTED").length}
                      </p>
                    </div>

                    <div className="bg-blue-500/20 backdrop-blur-sm rounded-xl p-3 text-center border border-blue-500/30">
                      <span className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block">
                        In Follow-up
                      </span>
                      <p className="text-xl font-black text-blue-300 mt-0.5">
                        {portalLeads.filter((l) => l.status !== "CONVERTED" && l.status !== "LOST").length}
                      </p>
                    </div>

                    <div className="bg-rose-500/20 backdrop-blur-sm rounded-xl p-3 text-center border border-rose-500/30">
                      <span className="text-[10px] font-bold text-rose-300 uppercase tracking-wider block">
                        Lost
                      </span>
                      <p className="text-xl font-black text-rose-300 mt-0.5">
                        {portalLeads.filter((l) => l.status === "LOST").length}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Selected Rep Leads Table with Follow-up update triggers */}
            <Card>
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {portalRepName}'s Pipeline ({portalLeads.length} Leads)
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click "Update Follow-up" on any customer to record discussion notes, deal value, or mark as Won / Lost.
                  </p>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-hover table-striped align-middle mb-0 text-xs">
                  <thead className="table-light border-bottom text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Customer / Firm</th>
                      <th className="px-4 py-3">Phone Number</th>
                      <th className="px-4 py-3">Territory & PIN</th>
                      <th className="px-4 py-3">Requirement</th>
                      <th className="px-4 py-3">Current Stage</th>
                      <th className="px-4 py-3 text-end">Deal Value (₹)</th>
                      <th className="px-4 py-3">Next Follow-up</th>
                      <th className="px-4 py-3">Latest Notes</th>
                      <th className="px-4 py-3 text-end">Follow-up Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {portalLeads.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-slate-400 text-xs">
                          No leads currently assigned to {portalRepName}.
                        </td>
                      </tr>
                    ) : (
                      portalLeads
                        .slice((portalPage - 1) * portalPageSize, portalPage * portalPageSize)
                        .map((lead) => {
                        const cleanDigits = (lead.phone || "").replace(/\D/g, "");
                        const waLink = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(
                          `Namaste ${lead.customerName || ""} ji! 🙏 Main ${portalRepName}, RN Valves & Faucets se baat kar raha hoon. Aapki requirement ke baare me baat karni thi.`
                        )}`;

                        return (
                          <tr
                            key={lead._id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                          >
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {lead.customerName}
                              </div>
                              {lead.businessName && (
                                <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                  <Building className="w-3 h-3 text-slate-400" />
                                  {lead.businessName}
                                </p>
                              )}
                              <span className="text-[10px] text-slate-400 font-mono">
                                {lead.leadNumber}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-mono text-slate-700 dark:text-slate-300">
                              {lead.phone}
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-medium text-slate-800 dark:text-slate-200">
                                {lead.city || lead.state || "India"}
                              </div>
                              {lead.pincode && (
                                <p className="text-[10px] text-slate-400 font-mono">
                                  PIN: {lead.pincode}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                              {lead.productCategory || "Wholesale Dealership"}
                            </td>
                            <td className="px-6 py-4">
                              <Badge
                                variant={
                                  lead.status === "CONVERTED"
                                    ? "success"
                                    : lead.status === "LOST"
                                    ? "danger"
                                    : lead.status === "QUOTATION_SENT" || lead.status === "NEGOTIATION"
                                    ? "purple"
                                    : lead.status === "CONTACTED"
                                    ? "warning"
                                    : "info"
                                }
                                size="xs"
                              >
                                {lead.status === "CONVERTED" ? "🎉 WON" : lead.status}
                              </Badge>
                              {lead.lossReason && (
                                <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1 font-medium">
                                  Reason: {lead.lossReason}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right font-bold text-slate-900 dark:text-white">
                              {lead.estimatedValue ? `₹${Number(lead.estimatedValue).toLocaleString("en-IN")}` : "—"}
                            </td>
                            <td className="px-6 py-4 text-slate-500">
                              {lead.followupDate ? new Date(lead.followupDate).toLocaleDateString() : "—"}
                            </td>
                            <td className="px-6 py-4 max-w-xs text-slate-600 dark:text-slate-400 truncate">
                              {lead.internalNotes && lead.internalNotes.length > 0
                                ? lead.internalNotes[lead.internalNotes.length - 1]
                                : "No notes yet"}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => openFollowupModal(lead)}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1 shadow-sm transition-colors"
                                  title="Update Stage, Status & Notes"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span>Update Follow-up</span>
                                </button>
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold rounded-xl text-xs inline-flex items-center gap-1 transition-colors"
                                  title="Open WhatsApp Chat directly"
                                >
                                  <PhoneCall className="w-3 h-3 text-emerald-600" />
                                  <span>WhatsApp</span>
                                </a>
                                <Link
                                  href={`/inbox?phone=${encodeURIComponent(lead.phone || "")}`}
                                  className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl transition-colors"
                                  title="Open CRM Inbox"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                totalItems={portalLeads.length}
                currentPage={portalPage}
                pageSize={portalPageSize}
                pageSizeOptions={[10, 25, 50]}
                onPageChange={(p) => setPortalPage(p)}
                onPageSizeChange={(sz) => {
                  setPortalPageSize(sz);
                  setPortalPage(1);
                }}
              />
            </Card>
          </div>
        )}

        {/* VIEW: E-COMMERCE DEPARTMENT PANEL (Kanika & Tammana) */}
        {activeTab === "ecommerce" && (
          <div className="space-y-5">
            {/* 1. E-Commerce KPI Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
              <Card hover className="cursor-pointer" onClick={() => setEcommStatusFilter("ALL")}>
                <CardContent className="p-4 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Shared Numbers
                    </span>
                    <ShoppingBag className="w-4 h-4 text-[#1091d0]" />
                  </div>
                  <div className="mt-2">
                    <p className="text-2xl font-black text-slate-900 dark:text-white">
                      {ecommerceSummary.totalLeads}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      🏠 {ecommerceSummary.personalUseCount} Personal • 📦 {ecommerceSummary.websiteOrderCount} Order
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card hover className="cursor-pointer" onClick={() => setEcommStatusFilter("NEW")}>
                <CardContent className="p-4 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                      New (Shared)
                    </span>
                    <Clock className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="mt-2">
                    <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                      {ecommerceSummary.newCount}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Awaiting E-Comm status</p>
                  </div>
                </CardContent>
              </Card>

              <Card hover className="cursor-pointer" onClick={() => setEcommStatusFilter("CONTACTED")}>
                <CardContent className="p-4 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                      Contacted
                    </span>
                    <PhoneCall className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="mt-2">
                    <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
                      {ecommerceSummary.contactedCount + ecommerceSummary.inProgressCount}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Spoke / Assisting buyer</p>
                  </div>
                </CardContent>
              </Card>

              <Card hover className="cursor-pointer" onClick={() => setEcommStatusFilter("CONVERTED")}>
                <CardContent className="p-4 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                      Orders Placed
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="mt-2">
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                      {ecommerceSummary.convertedCount}
                    </p>
                    <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                      Online Orders Won
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card hover className="cursor-pointer" onClick={() => setEcommStatusFilter("LOST")}>
                <CardContent className="p-4 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                      Not Interested
                    </span>
                    <XCircle className="w-4 h-4 text-rose-500" />
                  </div>
                  <div className="mt-2">
                    <p className="text-2xl font-black text-rose-600 dark:text-rose-400">
                      {ecommerceSummary.lostCount}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Closed / Unreachable</p>
                  </div>
                </CardContent>
              </Card>

              <Card hover>
                <CardContent className="p-4 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Order Value
                    </span>
                    <IndianRupee className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="mt-2">
                    <p className="text-xl font-black text-slate-900 dark:text-white">
                      ₹{(ecommerceSummary.totalValue || 0).toLocaleString("en-IN")}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">E-Commerce Revenue</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* 2. Kanika & Tammana E-Commerce Team Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ecommerceExecutives.map((exec) => {
                const isSelectedExec = ecommRepFilter === exec.name;
                return (
                  <div
                    key={exec.name}
                    className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 sm:p-5 shadow-sm transition-all ${
                      isSelectedExec
                        ? "border-[#1091d0] ring-2 ring-[#DCEBFF] dark:ring-rn-900/50"
                        : "border-slate-200/85 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#DCEBFF] dark:bg-rn-900/50 text-[#1091d0] dark:text-rn-300 flex items-center justify-center font-black text-base shrink-0">
                          {exec.name.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                              {exec.name}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800">
                              E-Commerce Dept
                            </span>
                          </div>
                          <p className="text-xs font-mono text-slate-500 mt-0.5">
                            📞 {exec.mobile}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEcommRepFilter(isSelectedExec ? "ALL" : exec.name)
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                            isSelectedExec
                              ? "bg-[#1091d0] text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                          }`}
                        >
                          {isSelectedExec ? "Showing Assigned" : "Filter"}
                        </button>
                        <Link
                          href={`/rep-portal?rep=${encodeURIComponent(exec.name)}`}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#DCEBFF] dark:bg-rn-900/50 text-slate-900 dark:text-white hover:opacity-90 flex items-center gap-1"
                        >
                          <span>Rep Panel</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2 mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 text-center">
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block">Total</span>
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {exec.leadsCount || 0}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-blue-500 font-semibold block">New</span>
                        <span className="text-sm font-black text-blue-600">
                          {exec.newCount || 0}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-amber-500 font-semibold block">Active</span>
                        <span className="text-sm font-black text-amber-600">
                          {(exec.contactedCount || 0) + (exec.inProgressCount || 0)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-emerald-600 font-semibold block">Won</span>
                        <span className="text-sm font-black text-emerald-600">
                          {exec.convertedCount || 0}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block">Value</span>
                        <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                          ₹{(exec.totalEstimatedValue || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3. Filter Toolbar + Customer Status Table */}
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900">
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { id: "ALL", label: `All Status (${ecommerceLeads.length})` },
                    { id: "NEW", label: `New / Shared (${ecommerceSummary.newCount})` },
                    { id: "CONTACTED", label: `Contacted (${ecommerceSummary.contactedCount})` },
                    { id: "IN_PROGRESS", label: `Assisting (${ecommerceSummary.inProgressCount})` },
                    { id: "CONVERTED", label: `Order Placed (${ecommerceSummary.convertedCount})` },
                    { id: "LOST", label: `Closed (${ecommerceSummary.lostCount})` },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setEcommStatusFilter(st.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs transition-all ${
                        ecommStatusFilter === st.id
                          ? "bg-[#DCEBFF] dark:bg-rn-900/60 text-slate-900 dark:text-white font-semibold"
                          : "bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={ecommTypeFilter}
                    onChange={(e) => setEcommTypeFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    <option value="ALL">All Types (Personal + Order)</option>
                    <option value="PERSONAL_USE">🏠 Personal Use</option>
                    <option value="WEBSITE_ORDER">📦 Website Order Enquiry</option>
                  </select>

                  <Button
                    variant="secondary"
                    size="xs"
                    icon={FileSpreadsheet}
                    onClick={exportEcommerceExcel}
                  >
                    Export Excel ({filteredEcommerceLeads.length})
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 dark:bg-slate-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                      <th className="py-3 px-4">Customer & WhatsApp</th>
                      <th className="py-3 px-4">Inquiry Type</th>
                      <th className="py-3 px-4">E-Commerce Executive</th>
                      <th className="py-3 px-4">Current Status</th>
                      <th className="py-3 px-4">Order Value / Latest Remark</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {filteredEcommerceLeads.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No E-Commerce enquiries match your current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredEcommerceLeads
                        .slice((ecommPage - 1) * ecommPageSize, ecommPage * ecommPageSize)
                        .map((lead) => {
                          const latestNote =
                            (lead.internalNotes || []).slice(-1)[0] ||
                            lead.requirementDescription ||
                            "Shared Kanika & Tammana E-Commerce numbers";
                          const cleanDigits = (lead.phone || "").replace(/\D/g, "");

                          const statusBadgeMap = {
                            NEW: { label: "Number Shared (New)", variant: "info" },
                            CONTACTED: { label: "Contacted Customer", variant: "warning" },
                            INTERESTED: { label: "Interested in Buying", variant: "purple" },
                            QUOTATION_SENT: { label: "Product Link Shared", variant: "purple" },
                            NEGOTIATION: { label: "Assisting Order", variant: "info" },
                            CONVERTED: { label: "Order Placed (Won)", variant: "success" },
                            LOST: { label: "Not Interested", variant: "danger" },
                          };
                          const stInfo = statusBadgeMap[lead.status] || statusBadgeMap.NEW;

                          return (
                            <tr
                              key={lead._id || lead.phone}
                              className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3.5 px-4">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {lead.customerName || "Online Shopper"}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                  {lead.phone}
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5">
                                  {lead.leadNumber} •{" "}
                                  {lead.createdAt
                                    ? new Date(lead.createdAt).toLocaleDateString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      })
                                    : ""}
                                </div>
                              </td>

                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                    lead.businessType === "Website Order"
                                      ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70"
                                      : "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200/70"
                                  }`}
                                >
                                  {lead.businessType === "Website Order"
                                    ? "📦 Website Order"
                                    : "🏠 Personal Use"}
                                </span>
                              </td>

                              <td className="py-3.5 px-4">
                                <select
                                  value={lead.assignedEmployeeName || "Kanika E-commerce"}
                                  disabled={reassigningId === lead._id}
                                  onChange={(e) => {
                                    const nextName = e.target.value;
                                    const targetEx = ecommerceExecutives.find(
                                      (ex) => ex.name === nextName
                                    );
                                    handleReassignLead(
                                      lead._id,
                                      nextName,
                                      targetEx?.mobile || "+91 93156 03920"
                                    );
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                                >
                                  {(ecommerceExecutives.length > 0
                                    ? ecommerceExecutives
                                    : [
                                        { name: "Kanika E-commerce", mobile: "+91 93156 03920" },
                                        { name: "Tammana E-commerce", mobile: "+91 96253 14298" },
                                      ]
                                  ).map((ex) => (
                                    <option key={ex.name} value={ex.name}>
                                      {ex.name}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td className="py-3.5 px-4">
                                <Badge variant={stInfo.variant} size="sm">
                                  {stInfo.label}
                                </Badge>
                                {lead.lossReason && lead.status === "LOST" && (
                                  <div className="text-[10px] text-rose-500 mt-1">
                                    {lead.lossReason}
                                  </div>
                                )}
                              </td>

                              <td className="py-3.5 px-4 max-w-xs">
                                {Number(lead.estimatedValue) > 0 && (
                                  <div className="font-bold text-emerald-600 dark:text-emerald-400 mb-0.5">
                                    ₹{Number(lead.estimatedValue).toLocaleString("en-IN")}
                                  </div>
                                )}
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                                  {latestNote}
                                </p>
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openFollowupModal(lead)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#DCEBFF] dark:bg-rn-900/60 text-slate-900 dark:text-white font-semibold text-[11px] hover:opacity-90 transition-opacity"
                                  >
                                    Update Status
                                  </button>
                                  <Link
                                    href={`/inbox?phone=${encodeURIComponent(lead.phone || "")}`}
                                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    title="View CRM Chat"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </Link>
                                  <a
                                    href={`https://wa.me/${cleanDigits}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                    title="Open WhatsApp"
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                  </a>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                totalItems={filteredEcommerceLeads.length}
                currentPage={ecommPage}
                pageSize={ecommPageSize}
                pageSizeOptions={[10, 25, 50]}
                onPageChange={(p) => setEcommPage(p)}
                onPageSizeChange={(sz) => {
                  setEcommPageSize(sz);
                  setEcommPage(1);
                }}
              />
            </Card>
          </div>
        )}

        {/* Lead Follow-up & Progress Update Modal */}
        <LeadFollowupModal
          isOpen={isFollowupModalOpen}
          onClose={() => {
            setIsFollowupModalOpen(false);
            setFollowupModalLead(null);
          }}
          lead={followupModalLead}
          onSuccess={fetchData}
        />

        {/* Manage Agent Assignment Modal */}
        <ManageAssignmentModal
          isOpen={isManageModalOpen}
          onClose={() => {
            setIsManageModalOpen(false);
            setManageModalTarget(null);
          }}
          target={manageModalTarget}
          executives={[...executives, ...ecommerceExecutives]}
          onSuccess={fetchData}
        />

        {/* Re-engage Dropped Inquiry Modal */}
        <ReengageModal
          isOpen={isReengageModalOpen}
          onClose={() => {
            setIsReengageModalOpen(false);
            setReengageModalTarget(null);
          }}
          target={reengageModalTarget}
          onSuccess={fetchData}
        />
      </main>
    </div>
  );
}

export default function LeadDistributionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center h-screen bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-500">
          Loading Lead Distribution...
        </div>
      }
    >
      <LeadDistributionInner />
    </Suspense>
  );
}
