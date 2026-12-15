"use client";

import { use, useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { roomsApi, paymentsApi, tenantsApi, tenantDocumentsApi, emailApi, smsApi, tenantPortalApi } from "@/lib/api";
import { useTranslation } from "@/i18n/provider";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatCurrency, formatDateTime, getMediaUrl } from "@/lib/utils";
import { ReceiptHistoryPanel } from "@/components/payments/receipt-history-panel";
import { ShareCardDialog } from "@/components/payments/share-card-dialog";
import { SendBillDialog } from "@/components/payments/send-bill-dialog";
import { MoveOutModal } from "@/components/rooms/move-out-modal";
import {
  deliverImageToMessagingApp,
  formatMessagingPhone,
  renderPendingNoticeCanvasBlob,
} from "@/lib/share-bill";
import { getTodayNepaliDate } from "@/lib/nepaliDate";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Send,
  FileText,
  Eye,
  Banknote,
  Mail,
  MessageSquare,
  AlertTriangle,
  AlertCircle,
  CreditCard,
  Pencil,
  Trash2,
  CheckCircle,
  Loader2,
  Calculator,
  RotateCcw,
  ExternalLink,
  Download,
  User,
  Phone,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  QrCode,
  Share2,
  LogOut,
  Camera,
  Copy,
  Link2,
  RefreshCw,
  X,
  MessageCircle,
  UserPlus,
  DoorOpen,
} from "lucide-react";

function TenantPortalLinkBox({
  portalToken,
  portalUrl,
  tenantName,
  tenantPhone,
  houseName,
  roomNumber,
  isRegenerating,
  onCopy,
  onRegenerate,
  t,
  compact = false,
}: {
  portalToken?: string | null;
  portalUrl: string;
  tenantName?: string;
  tenantPhone?: string | null;
  houseName?: string;
  roomNumber?: string | number;
  isRegenerating: boolean;
  onCopy: () => void;
  onRegenerate: () => void;
  t: (key: string) => string;
  compact?: boolean;
}) {
  if (!portalToken) return null;

  const portalMessage = `${tenantName ? `Namaste ${tenantName},\n` : ""}Ghar Hisaab - ${houseName || "Room"} #${roomNumber ?? ""}\nView your monthly bills, meter proof, receipts & payment QR:\n${portalUrl}`;
  const encodedMessage = encodeURIComponent(portalMessage);
  const digits = formatMessagingPhone(tenantPhone);
  const whatsappUrl = digits
    ? `https://wa.me/${digits}?text=${encodedMessage}`
    : `https://wa.me/?text=${encodedMessage}`;
  const viberUrl = digits
    ? `viber://chat?number=%2B${digits}`
    : `viber://forward?text=${encodedMessage}`;

  return (
    <div
      className={
        compact
          ? "mt-3 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/30"
          : "mb-5 rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>{t("portal.sectionTitle")}</span>
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-indigo-700/90 dark:text-indigo-300/80">
            {t("portal.subtitle")}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onCopy}
          className="h-8 border-indigo-200 bg-white text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950"
        >
          <Copy className="mr-1 h-3.5 w-3.5" />
          {t("portal.copyLink")}
        </Button>

        <a
          href={`/portal/${portalToken}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1 rounded-md border border-indigo-200 bg-white px-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {t("portal.openLink")}
        </a>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
        >
          <Share2 className="h-3.5 w-3.5" />
          {t("portal.shareWhatsApp")}
        </a>

        <a
          href={viberUrl}
          onClick={() => {
            if (digits && typeof navigator !== "undefined" && navigator.clipboard) {
              navigator.clipboard.writeText(portalMessage).catch(() => {});
              toast.success(t("portal.linkCopied"));
            }
          }}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/60 dark:text-violet-300 dark:hover:bg-violet-900/60"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Viber
        </a>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={isRegenerating}
          onClick={onRegenerate}
          className="h-8 px-2.5 text-xs font-medium text-slate-600 hover:bg-white/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
        >
          <RefreshCw className={`mr-1 h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
          {t("portal.regenerateLink")}
        </Button>
      </div>
    </div>
  );
}

const QUICK_ACTION_PILL_BASE =
  "group inline-flex items-center whitespace-nowrap rounded-full border font-semibold backdrop-blur-md shadow-xs transition-all duration-200 cursor-pointer hover:-translate-y-px hover:shadow-md active:translate-y-0 active:scale-[0.98] active:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 disabled:active:scale-100";

const QUICK_ACTION_PILL_SIZE = {
  mobile: "min-h-10 gap-1.5 px-3.5 py-2 text-xs",
  desktop: "gap-2 px-4 py-2.5 text-sm",
} as const;

const QUICK_ACTION_PILL_TONE = {
  sky: "border-sky-200/90 bg-sky-50/85 text-sky-700 shadow-sky-900/5 hover:border-sky-300/90 hover:bg-sky-100/90 hover:text-sky-800 hover:shadow-sky-900/10 focus-visible:ring-sky-500/45 dark:border-sky-800/80 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:border-sky-700 dark:hover:bg-sky-900/70 dark:hover:text-sky-200 dark:focus-visible:ring-sky-400/50",
  emerald:
    "border-emerald-200/90 bg-emerald-50/85 text-emerald-700 shadow-emerald-900/5 hover:border-emerald-300/90 hover:bg-emerald-100/90 hover:text-emerald-800 hover:shadow-emerald-900/10 focus-visible:ring-emerald-500/45 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-900/70 dark:hover:text-emerald-200 dark:focus-visible:ring-emerald-400/50 disabled:hover:border-emerald-200/90 disabled:hover:bg-emerald-50/85 disabled:hover:text-emerald-700 dark:disabled:hover:border-emerald-800/80 dark:disabled:hover:bg-emerald-950/60 dark:disabled:hover:text-emerald-300",
  violet:
    "border-violet-200/90 bg-violet-50/85 text-violet-700 shadow-violet-900/5 hover:border-violet-300/90 hover:bg-violet-100/90 hover:text-violet-800 hover:shadow-violet-900/10 focus-visible:ring-violet-500/45 dark:border-violet-800/80 dark:bg-violet-950/60 dark:text-violet-300 dark:hover:border-violet-700 dark:hover:bg-violet-900/70 dark:hover:text-violet-200 dark:focus-visible:ring-violet-400/50",
} as const;

export default function RoomDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const roomId = parseInt(id);
  const { t, locale } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const hasAutoOpenedAssignRef = useRef(false);

  // Navigation & Display State
  const [showTenantProfile, setShowTenantProfile] = useState(false);
  const [viewingBill, setViewingBill] = useState<any>(null);
  const [sharingBill, setSharingBill] = useState<any>(null);
  const [sendingBill, setSendingBill] = useState<any>(null);
  const [isSendingPendingMessaging, setIsSendingPendingMessaging] = useState(false);
  const [previewMeterPhoto, setPreviewMeterPhoto] = useState<{ url: string; title: string } | null>(null);
  const [billMeterPhoto, setBillMeterPhoto] = useState<File | null>(null);
  const [billMeterPhotoPreview, setBillMeterPhotoPreview] = useState("");
  const [isMoveOutOpen, setIsMoveOutOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"bills" | "receipts" | "tenant" | "docs">("bills");
  const [expandedBillId, setExpandedBillId] = useState<number | null>(null);

  // 1) Record Payment Modal State (defaults to today's Nepali BS date)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: "",
    payment_received_date: getTodayNepaliDate(),
    remarks: "",
  });

  // 2) Add Bill Modal State
  const [isAddBillOpen, setIsAddBillOpen] = useState(false);
  const [addBillForm, setAddBillForm] = useState({
    billing_month: "",
    current_units: "",
    remarks: "",
    is_meter_reset: false,
    meter_reset_reason: "",
    previous_units: "",
    old_meter_reading: "",
    additional_units: "0",
    has_extra_cost: false,
    extra_charges: [] as { label: string; amount: string }[],
  });

  // 3) Send Pending Bills Modal State
  const [isPendingEmailModalOpen, setIsPendingEmailModalOpen] = useState(false);
  const [pendingEmailLang, setPendingEmailLang] = useState<"en" | "ne">("en");
  const [pendingEmailSubject, setPendingEmailSubject] = useState("");
  const [pendingEmailMessage, setPendingEmailMessage] = useState("");

  // 4) Room Email History Modal State
  const [isEmailHistoryOpen, setIsEmailHistoryOpen] = useState(false);

  // 5) Edit Tenant Modal State
  const [isTenantModalOpen, setIsTenantModalOpen] = useState(false);
  const [tenantForm, setTenantForm] = useState({
    name: "",
    contact: "",
    email: "",
    client_code: "",
    move_in_date: new Date().toISOString().slice(0, 10),
    rent_price: "0",
    electricity_price_per_unit: "15",
    water_price: "200",
    waste_price: "0",
    internet_price: "0",
    initial_unit: 0,
    opening_balance: "0",
    security_deposit: "0",
  });

  // Edit / Delete Bill States
  const [editingBill, setEditingBill] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    billing_month: "",
    previous_units: "",
    current_units: "",
    electricity: "",
    rent: "",
    water: "",
    waste: "",
    internet: "",
    extra_charges: [] as { label: string; amount: string }[],
    status: "Unpaid" as "Paid" | "Unpaid" | "Partially Paid",
    total_paid: "0",
    payment_received_date: "",
    remarks: "",
    is_meter_reset: false,
    meter_reset_reason: "",
    old_meter_reading: "",
    additional_units: "0",
  });
  const [deletingBill, setDeletingBill] = useState<any>(null);

  // Document Modal State
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docName, setDocName] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docUploadProgress, setDocUploadProgress] = useState<number>(0);
  const [previewDoc, setPreviewDoc] = useState<{ url: string; name: string } | null>(null);

  // Queries
  const { data, isLoading } = useQuery({
    queryKey: ["room", roomId],
    queryFn: () => roomsApi.getDetail(roomId),
  });

  const { data: pendingPreview, isLoading: isLoadingPendingPreview } = useQuery({
    queryKey: ["pending-preview", roomId],
    queryFn: () => emailApi.getPendingBillPreview(roomId),
    enabled: isPendingEmailModalOpen,
  });

  const { data: roomEmails, isLoading: isLoadingEmails } = useQuery({
    queryKey: ["room-emails", roomId],
    queryFn: () => emailApi.getHistory(roomId),
    enabled: isEmailHistoryOpen,
  });

  const tenant = data?.tenant;
  const room = data?.room;
  const payments = data?.payments?.items || [];
  const totalPages = data?.payments?.total_pages || 1;
  const currentPage = data?.payments?.page || 1;
  const totalAmountToReceive = data?.total_amount_to_receive || "0";
  const unpaidCount = data?.unpaid_count || 0;
  const paidCount = data?.paid_bills_count || 0;
  const partialCount = data?.partial_bills_count || 0;
  const openingBalance = data?.opening_balance || "0";
  const openingBalancePaid = data?.opening_balance_paid || "0";
  const openingBalanceRemaining = data?.opening_balance_remaining || "0";
  const totalUnapplied = data?.total_unapplied || "0";
  const documents = data?.documents || [];
  const latestReceipt = data?.latest_receipt;
  const recentReceipts = data?.recent_receipts || [];
  const pastTenants: any[] = data?.past_tenants || [];
  const nextPreviousUnits: number = data?.next_previous_units ?? (payments[0]?.current_units ?? tenant?.initial_unit ?? 0);
  const totalPaidAll = data?.total_collected != null
    ? parseFloat(data.total_collected) || 0
    : payments.reduce((acc: number, p: any) => acc + (parseFloat(p.total_paid) || 0), 0);

  // Nepali today date (BS Bikram Sambat)
  const todayNepaliDate = data?.today_nepali_date || data?.current_billing_month || getTodayNepaliDate();

  // Synchronize payment received date with today's Nepali date when room data is loaded
  useEffect(() => {
    if (todayNepaliDate) {
      setPaymentData((prev) => {
        if (!prev.payment_received_date || prev.payment_received_date.startsWith("2026") || prev.payment_received_date.startsWith("2025")) {
          return { ...prev, payment_received_date: todayNepaliDate };
        }
        return prev;
      });
    }
  }, [todayNepaliDate]);

  // Auto-open Assign Tenant modal once when redirected after room creation (?assign=1)
  useEffect(() => {
    if (
      !isLoading &&
      data &&
      !tenant &&
      searchParams.get("assign") === "1" &&
      !hasAutoOpenedAssignRef.current
    ) {
      hasAutoOpenedAssignRef.current = true;
      openTenantModal();
      router.replace(`/rooms/${roomId}`, { scroll: false });
    }
  }, [isLoading, data, tenant, searchParams, roomId, router]);

  // Open Record Lump-Sum Payment Modal with today's Nepali date
  const openPaymentModal = () => {
    setPaymentData({
      amount: "",
      payment_received_date: todayNepaliDate,
      remarks: "",
    });
    setIsPaymentOpen(true);
  };

  // Synchronize pending preview text when loaded or language changed
  useEffect(() => {
    if (pendingPreview) {
      if (pendingEmailLang === "ne") {
        setPendingEmailSubject(pendingPreview.subject_nepali || pendingPreview.subject || "");
        setPendingEmailMessage(pendingPreview.message_nepali || pendingPreview.message || "");
      } else {
        setPendingEmailSubject(pendingPreview.subject || "");
        setPendingEmailMessage(pendingPreview.message || "");
      }
    }
  }, [pendingPreview, pendingEmailLang]);

  // Open Edit Tenant Modal
  const openTenantModal = () => {
    if (tenant) {
      setTenantForm({
        name: tenant.name || tenant.full_name || "",
        contact: tenant.contact || tenant.phone_number || "",
        email: tenant.email || "",
        client_code: tenant.client_code || "",
        move_in_date: tenant.move_in_date || tenant.moveInDate || new Date().toISOString().slice(0, 10),
        rent_price: String(tenant.rent_price || 0),
        electricity_price_per_unit: String(tenant.electricity_price_per_unit || tenant.electricityPricePerUnit || 15),
        water_price: String(tenant.water_price || 0),
        waste_price: String(tenant.waste_price || 0),
        internet_price: String(tenant.internet_price || 0),
        initial_unit: tenant.initial_unit || 0,
        opening_balance: String(tenant.opening_balance || 0),
        security_deposit: String(tenant.security_deposit || 0),
      });
    } else {
      setTenantForm({
        name: "",
        contact: "",
        email: "",
        client_code: "",
        move_in_date: new Date().toISOString().slice(0, 10),
        rent_price: "0",
        electricity_price_per_unit: "15",
        water_price: "0",
        waste_price: "0",
        internet_price: "0",
        initial_unit: nextPreviousUnits || 0,
        opening_balance: "0",
        security_deposit: "0",
      });
    }
    setIsTenantModalOpen(true);
  };

  const clearBillMeterPhoto = () => {
    if (billMeterPhotoPreview) {
      URL.revokeObjectURL(billMeterPhotoPreview);
    }
    setBillMeterPhoto(null);
    setBillMeterPhotoPreview("");
  };

  const handleBillMeterPhotoChange = (file: File | null) => {
    if (billMeterPhotoPreview) {
      URL.revokeObjectURL(billMeterPhotoPreview);
    }
    if (!file) {
      setBillMeterPhoto(null);
      setBillMeterPhotoPreview("");
      return;
    }
    setBillMeterPhoto(file);
    setBillMeterPhotoPreview(URL.createObjectURL(file));
  };

  // Open Add Bill Modal with defaults
  const openAddBillModal = (isReset = false) => {
    clearBillMeterPhoto();
    setAddBillForm({
      billing_month: todayNepaliDate || new Date().toISOString().slice(0, 7),
      current_units: "",
      remarks: "",
      is_meter_reset: isReset,
      meter_reset_reason: isReset ? "Meter damaged/replaced in the middle of season" : "",
      previous_units: isReset ? "0" : String(nextPreviousUnits),
      old_meter_reading: isReset ? String(nextPreviousUnits) : "",
      additional_units: "0",
      has_extra_cost: false,
      extra_charges: [],
    });
    setIsAddBillOpen(true);
  };

  // Mutations
  const recordPaymentMutation = useMutation({
    mutationFn: (d: any) => paymentsApi.recordPayment(roomId, d),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      setIsPaymentOpen(false);
      setPaymentData({
        amount: "",
        payment_received_date: todayNepaliDate,
        remarks: "",
      });
      toast.success(res?.message || "Payment recorded and allocated successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to record payment.");
    },
  });

  const regeneratePortalTokenMutation = useMutation({
    mutationFn: (tenantId: number) => tenantPortalApi.regenerateToken(tenantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      toast.success(t("portal.regenerated"));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to regenerate portal link.");
    },
  });

  const getTenantPortalUrl = (portalToken?: string | null) => {
    if (!portalToken) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}/portal/${portalToken}`;
    }
    return `/portal/${portalToken}`;
  };

  const copyTenantPortalLink = async (portalToken?: string | null) => {
    const url = getTenantPortalUrl(portalToken);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("portal.copied"));
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const createBillMutation = useMutation({
    mutationFn: (bData: any) => {
      const validExtraCharges = bData.has_extra_cost
        ? (bData.extra_charges || [])
            .map((item: { label: string; amount: string }) => ({
              label: item.label?.trim() || "Additional Cost",
              amount: parseFloat(item.amount) || 0,
            }))
            .filter((item: { label: string; amount: number }) => item.amount > 0)
        : [];
      const extraChargeTotal = validExtraCharges.reduce(
        (sum: number, item: { amount: number }) => sum + item.amount,
        0
      );
      const extraChargeLabel = validExtraCharges.map((i: { label: string }) => i.label).join(", ").slice(0, 100);
      const previousUnitsVal = bData.is_meter_reset ? (parseInt(bData.previous_units) || 0) : nextPreviousUnits;
      const oldMeterReadingVal = bData.is_meter_reset && bData.old_meter_reading ? parseInt(bData.old_meter_reading) : null;
      const newMeterStartVal = bData.is_meter_reset ? (parseInt(bData.previous_units) || 0) : null;
      const additionalUnitsVal = bData.is_meter_reset ? (parseInt(bData.additional_units) || 0) : 0;

      if (billMeterPhoto) {
        const fd = new FormData();
        fd.append("room", String(roomId));
        fd.append("billing_month", bData.billing_month);
        fd.append("current_units", String(parseInt(bData.current_units)));
        fd.append("previous_units", String(previousUnitsVal));
        fd.append("remarks", bData.remarks || "");
        fd.append("is_meter_reset", String(Boolean(bData.is_meter_reset)));
        fd.append("meter_reset_reason", bData.is_meter_reset ? (bData.meter_reset_reason || "") : "");
        if (oldMeterReadingVal !== null) {
          fd.append("old_meter_reading", String(oldMeterReadingVal));
        }
        if (newMeterStartVal !== null) {
          fd.append("new_meter_start_reading", String(newMeterStartVal));
        }
        fd.append("additional_units", String(additionalUnitsVal));
        fd.append("extra_charges", JSON.stringify(validExtraCharges));
        fd.append("extra_charge", String(extraChargeTotal));
        fd.append("extra_charge_label", extraChargeLabel);
        fd.append("meter_photo", billMeterPhoto);
        return paymentsApi.create(fd);
      }

      return paymentsApi.create({
        room: roomId,
        billing_month: bData.billing_month,
        current_units: parseInt(bData.current_units),
        previous_units: previousUnitsVal,
        remarks: bData.remarks || "",
        is_meter_reset: Boolean(bData.is_meter_reset),
        meter_reset_reason: bData.is_meter_reset ? (bData.meter_reset_reason || "") : "",
        old_meter_reading: oldMeterReadingVal,
        new_meter_start_reading: newMeterStartVal,
        additional_units: additionalUnitsVal,
        extra_charges: validExtraCharges,
        extra_charge: extraChargeTotal,
        extra_charge_label: extraChargeLabel,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      clearBillMeterPhoto();
      setIsAddBillOpen(false);
      toast.success("New bill created successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to create bill.");
    },
  });

  const sendPendingMutation = useMutation({
    mutationFn: (payload: { subject: string; custom_message: string }) =>
      emailApi.sendPendingBills(roomId, payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      queryClient.invalidateQueries({ queryKey: ["room-emails", roomId] });
      setIsPendingEmailModalOpen(false);
      toast.success(res?.message || "Pending bills notice sent successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to send pending bill email.");
    },
  });

  const sendSingleBillMutation = useMutation({
    mutationFn: (paymentId: number) => paymentsApi.sendEmail(paymentId),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      queryClient.invalidateQueries({ queryKey: ["room-emails", roomId] });
      setSendingBill(null);
      toast.success(res?.message || "Bill invoice sent successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to send bill email.");
    },
  });

  const handleSendPendingMessaging = async (channel: "whatsapp" | "viber") => {
    setIsSendingPendingMessaging(true);
    try {
      const unpaidList = payments.filter((p: any) => p.status !== "Paid");
      const portalUrl = getTenantPortalUrl(tenant?.portal_token);
      const blob = await renderPendingNoticeCanvasBlob({
        tenantName: tenant?.full_name || tenant?.name || undefined,
        roomLabel: room?.room_name || (room?.room_number ? `Room ${room.room_number}` : undefined),
        houseLabel: room?.house_name || undefined,
        unpaidBills: unpaidList,
        openingDue: Number(openingBalanceRemaining || 0),
        totalPending: Number(totalAmountToReceive || 0),
        qrUrl: pendingPreview?.payment_qr_url ? getMediaUrl(pendingPreview.payment_qr_url) : null,
      });

      const summary = [
        pendingEmailMessage || `GharHisab Pending Bills Notice (${formatCurrency(totalAmountToReceive)})`,
        portalUrl ? `\nView online bill & QR: ${portalUrl}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const result = await deliverImageToMessagingApp({
        channel,
        blob,
        filename: `pending-bills-${room?.room_number || roomId}.png`,
        summary,
        phone: tenant?.contact,
        title: pendingEmailSubject || "Pending Bills Notice",
      });

      if (result === "native_share") {
        toast.success(t("sendBill.sentViaNative"));
      } else if (result === "clipboard_and_link") {
        toast.success(t("sendBill.imageCopiedOpened"));
      } else if (result === "download_and_link") {
        toast.success(t("sendBill.imageDownloadedOpened"));
      }
    } finally {
      setIsSendingPendingMessaging(false);
    }
  };

  const sendPendingSmsMutation = useMutation({
    mutationFn: () => smsApi.sendPendingBills(roomId),
    onSuccess: (res: any) => {
      toast.success(res?.message || "Pending bills SMS sent successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to send SMS.");
    },
  });

  const sendSingleBillSmsMutation = useMutation({
    mutationFn: (paymentId: number) => smsApi.sendBill(paymentId),
    onSuccess: (res: any) => {
      toast.success(res?.message || "Bill SMS sent successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to send bill SMS.");
    },
  });

  const saveTenantMutation = useMutation({
    mutationFn: (tData: any) => {
      const payload = {
        name: tData.name,
        contact: tData.contact,
        email: tData.email || null,
        client_code: tData.client_code || null,
        move_in_date: tData.move_in_date,
        rent_price: parseFloat(tData.rent_price) || 0,
        electricity_price_per_unit: parseFloat(tData.electricity_price_per_unit) || 15,
        water_price: parseFloat(tData.water_price) || 0,
        waste_price: parseFloat(tData.waste_price) || 0,
        internet_price: parseFloat(tData.internet_price) || 0,
        initial_unit: parseInt(String(tData.initial_unit)) || 0,
        opening_balance: parseFloat(tData.opening_balance) || 0,
        security_deposit: parseFloat(tData.security_deposit) || 0,
        room: roomId,
      };
      if (tenant?.id) {
        return tenantsApi.update(tenant.id, payload);
      }
      return tenantsApi.create(payload);
    },
    onSuccess: () => {
      const wasNewTenant = !tenant?.id;
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      queryClient.invalidateQueries({ queryKey: ["room"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      queryClient.invalidateQueries({ queryKey: ["houses"] });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["batch-reminders-preview"] });
      queryClient.invalidateQueries({ queryKey: ["pending-preview", roomId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setIsTenantModalOpen(false);
      if (wasNewTenant) {
        setShowTenantProfile(true);
      }
      toast.success(
        wasNewTenant
          ? locale === "ne"
            ? "भाडावाल सफलतापूर्वक थपियो! अब बिल र भुक्तानी ट्र्याक गर्न सक्नुहुन्छ।"
            : "Tenant assigned! You can now view their details and start billing."
          : locale === "ne"
          ? "भाडावालको विवरण सफलतापूर्वक अद्यावधिक भयो।"
          : "Tenant information saved successfully!"
      );
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save tenant information.");
    },
  });

  const updateBillMutation = useMutation({
    mutationFn: (d: any) => paymentsApi.update(d.id, d.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      setEditingBill(null);
      toast.success("Bill details updated successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update bill.");
    },
  });

  const deleteBillMutation = useMutation({
    mutationFn: (billId: number) => paymentsApi.delete(billId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      setDeletingBill(null);
      toast.success("Bill deleted successfully.");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete bill.");
    },
  });

  const deleteEmailMutation = useMutation({
    mutationFn: (emailId: number) => emailApi.deleteHistory(emailId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room-emails", roomId] });
      toast.success("Email history deleted.");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete email history.");
    },
  });

  const uploadDocMutation = useMutation({
    mutationFn: async () => {
      if (!docFile || !tenant?.id) return;
      setDocUploadProgress(0);
      const fd = new FormData();
      fd.append("tenant", String(tenant.id));
      fd.append("document", docFile);
      if (docName) fd.append("name", docName);
      return tenantDocumentsApi.upload(fd, (pct) => setDocUploadProgress(pct));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      setIsDocModalOpen(false);
      setDocName("");
      setDocFile(null);
      setDocUploadProgress(0);
      toast.success("Document uploaded successfully.");
    },
    onError: (err: any) => {
      setDocUploadProgress(0);
      toast.error(err?.message || "Failed to upload document.");
    },
  });

  const deleteDocMutation = useMutation({
    mutationFn: (docId: number) => tenantDocumentsApi.delete(docId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      toast.success("Document deleted.");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete document.");
    },
  });

  // Handlers
  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordPaymentMutation.mutate({
      amount: parseFloat(paymentData.amount),
      payment_received_date: paymentData.payment_received_date,
      remarks: paymentData.remarks,
    });
  };

  const handleEditBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBill) return;
    const validExtraCharges = (editForm.extra_charges || [])
      .map((item) => ({
        label: item.label?.trim() || "Additional Cost",
        amount: parseFloat(item.amount) || 0,
      }))
      .filter((item) => item.amount > 0);
    const extraChargeTotal = validExtraCharges.reduce((sum, item) => sum + item.amount, 0);
    updateBillMutation.mutate({
      id: editingBill.id,
      data: {
        billing_month: editForm.billing_month,
        previous_units: parseInt(editForm.previous_units) || 0,
        current_units: parseInt(editForm.current_units) || 0,
        electricity: parseFloat(editForm.electricity) || 0,
        rent: parseFloat(editForm.rent) || 0,
        water: parseFloat(editForm.water) || 0,
        waste: parseFloat(editForm.waste) || 0,
        internet: parseFloat(editForm.internet) || 0,
        extra_charges: validExtraCharges,
        extra_charge: extraChargeTotal,
        extra_charge_label: validExtraCharges.map((i) => i.label).join(", ").slice(0, 100),
        status: editForm.status,
        total_paid: parseFloat(editForm.total_paid) || 0,
        payment_received_date: editForm.payment_received_date || null,
        remarks: editForm.remarks || "",
        is_meter_reset: Boolean(editForm.is_meter_reset),
        meter_reset_reason: editForm.is_meter_reset ? (editForm.meter_reset_reason || "") : "",
        old_meter_reading: editForm.is_meter_reset && editForm.old_meter_reading ? parseInt(editForm.old_meter_reading) : null,
        additional_units: editForm.is_meter_reset ? (parseInt(editForm.additional_units) || 0) : 0,
      },
    });
  };

  const openEditBill = (bill: any) => {
    setEditingBill(bill);
    setEditForm({
      billing_month: bill.billing_month || "",
      previous_units: String(bill.previous_units ?? 0),
      current_units: String(bill.current_units ?? 0),
      electricity: String(bill.electricity ?? 0),
      rent: String(bill.rent ?? 0),
      water: String(bill.water ?? 0),
      waste: String(bill.waste ?? 0),
      internet: String(bill.internet ?? 0),
      extra_charges:
        Array.isArray(bill.extra_charges) && bill.extra_charges.length > 0
          ? bill.extra_charges.map((item: any) => ({
              label: item.label || "",
              amount: String(item.amount ?? ""),
            }))
          : Number(bill.extra_charge) > 0
          ? [{ label: bill.extra_charge_label || "", amount: String(bill.extra_charge) }]
          : [],
      status: (bill.status as "Paid" | "Unpaid" | "Partially Paid") || "Unpaid",
      total_paid: String(bill.total_paid ?? 0),
      payment_received_date: bill.payment_received_date || "",
      remarks: bill.remarks || "",
      is_meter_reset: Boolean(bill.is_meter_reset),
      meter_reset_reason: bill.meter_reset_reason || "",
      old_meter_reading: bill.old_meter_reading != null ? String(bill.old_meter_reading) : "",
      additional_units: String(bill.additional_units ?? 0),
    });
    setViewingBill(null);
  };

  const handleQuickStatusChange = (bill: any, newStatus: "Paid" | "Unpaid" | "Partially Paid") => {
    const payload: any = { status: newStatus };
    if (newStatus === "Paid") {
      payload.total_paid = bill.total;
      if (!bill.payment_received_date) {
        payload.payment_received_date = todayNepaliDate;
      }
    } else if (newStatus === "Unpaid") {
      payload.total_paid = 0;
    }
    updateBillMutation.mutate({
      id: bill.id,
      data: payload,
    });
  };

  const [statusConfirm, setStatusConfirm] = useState<{
    isOpen: boolean;
    bill: any;
    newStatus: "Paid" | "Unpaid" | "Partially Paid";
  }>({
    isOpen: false,
    bill: null,
    newStatus: "Paid",
  });

  const promptStatusChange = (bill: any, newStatus: "Paid" | "Unpaid" | "Partially Paid") => {
    if (bill.status === newStatus) return;
    setStatusConfirm({
      isOpen: true,
      bill,
      newStatus,
    });
  };

  const confirmStatusChange = () => {
    if (!statusConfirm.bill) return;
    const { bill, newStatus } = statusConfirm;
    handleQuickStatusChange(bill, newStatus);
    if (viewingBill && viewingBill.id === bill.id) {
      setViewingBill({ ...viewingBill, status: newStatus });
    }
    setStatusConfirm({ isOpen: false, bill: null, newStatus: "Paid" });
  };

  const [roomStatusConfirmOpen, setRoomStatusConfirmOpen] = useState(false);

  const toggleRoomStatusMutation = useMutation({
    mutationFn: () => roomsApi.toggleStatus(roomId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room", roomId] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      setRoomStatusConfirmOpen(false);
      toast.success(locale === "ne" ? "कोठाको स्थिति अद्यावधिक भयो।" : "Room status updated.");
    },
    onError: (err: any) => {
      toast.error(err?.message || (locale === "ne" ? "स्थिति परिवर्तन गर्न असफल।" : "Failed to toggle status."));
    },
  });

  // Add Bill calculations
  const parsedCurrentUnits = parseInt(addBillForm.current_units);
  const effectivePreviousUnits = addBillForm.is_meter_reset
    ? (parseInt(addBillForm.previous_units) || 0)
    : nextPreviousUnits;
  const newMeterUnits = !isNaN(parsedCurrentUnits) ? Math.max(0, parsedCurrentUnits - effectivePreviousUnits) : 0;
  const additionalOldUnits = addBillForm.is_meter_reset ? (parseInt(addBillForm.additional_units) || 0) : 0;
  const unitsUsed = newMeterUnits + additionalOldUnits;
  const electricityRate = parseFloat(tenant?.electricity_price_per_unit || tenant?.electricityPricePerUnit || "15");
  const estimatedElectricity = unitsUsed * electricityRate;
  const estimatedRent = parseFloat(tenant?.rent_price || "0");
  const estimatedWater = parseFloat(tenant?.water_price || "0");
  const estimatedWaste = parseFloat(tenant?.waste_price || "0");
  const estimatedInternet = parseFloat(tenant?.internet_price || "0");
  const estimatedExtraCharges = addBillForm.has_extra_cost
    ? addBillForm.extra_charges.filter((item) => (parseFloat(item.amount) || 0) > 0)
    : [];
  const estimatedExtraCharge = estimatedExtraCharges.reduce(
    (sum, item) => sum + (parseFloat(item.amount) || 0),
    0
  );
  const estimatedTotal = estimatedElectricity + estimatedRent + estimatedWater + estimatedWaste + estimatedInternet + estimatedExtraCharge;
  const isUnitValid = addBillForm.is_meter_reset
    ? (!isNaN(parsedCurrentUnits) && parsedCurrentUnits >= effectivePreviousUnits)
    : (!isNaN(parsedCurrentUnits) && parsedCurrentUnits > nextPreviousUnits);

  if (isLoading) {
    return (
      <section className="space-y-6">
        <div className="h-8 bg-slate-200 rounded w-48 animate-pulse"></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="stat-card animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-24 mb-2"></div>
              <div className="h-6 bg-slate-200 rounded w-32"></div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link href="/houses" className="mb-1 inline-flex min-h-9 items-center text-sm font-medium text-slate-500 hover:text-slate-800">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            {t("roomDetail.backToHouses")}
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {room?.room_name || `${t("rooms.room")} ${room?.room_number}`}
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                room?.is_occupied ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${room?.is_occupied ? "bg-emerald-600" : "bg-slate-500"}`}></span>
              {room?.is_occupied ? t("roomDetail.occupied") : t("roomDetail.vacant")}
            </span>
            <button
              type="button"
              onClick={() => setRoomStatusConfirmOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border transition-all ${
                room?.is_active
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                  : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
              }`}
              title={locale === "ne" ? "कोठाको स्थिति परिवर्तन गर्न क्लिक गर्नुहोस्" : "Click to toggle room active status"}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${room?.is_active ? "bg-emerald-500" : "bg-slate-400"}`}></span>
              {room?.is_active ? t("houses.active") : t("houses.inactive")}
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {tenant ? t("roomDetail.tenantSubtitle") : t("roomDetail.noTenantSubtitle")}
          </p>
        </div>

        {/* Desktop Tenant Actions */}
        <div className="hidden sm:flex items-center gap-2">
          {tenant ? (
            <>
              <button
                onClick={openTenantModal}
                className="btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold shadow-sm"
              >
                <Pencil className="h-4 w-4" />
                {t("roomDetail.editTenant")}
              </button>
              <button
                onClick={() => setShowTenantProfile(!showTenantProfile)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-4 w-4" />
                {showTenantProfile ? t("roomDetail.hideTenantProfile") : t("roomDetail.viewTenantProfile")}
              </button>
              <button
                type="button"
                onClick={() => setIsMoveOutOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                {t("moveOut.buttonLabel")}
              </button>
            </>
          ) : (
            <button
              onClick={openTenantModal}
              className="btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold shadow-sm"
            >
              <Plus className="h-4 w-4" />
              {t("roomDetail.assignTenant")}
            </button>
          )}
        </div>
      </div>

      {/* Vacant Room Setup Hero (shown on both mobile & desktop when no active tenant) */}
      {!tenant && (
        <div className="rounded-2xl border border-sky-200/90 bg-gradient-to-br from-sky-50 via-white to-indigo-50/70 p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-sm shadow-sky-200">
                <UserPlus className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  <DoorOpen className="h-3.5 w-3.5" />
                  {locale === "ne" ? "कोठा खाली छ" : "Room is Vacant"}
                </span>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  {locale === "ne"
                    ? "नयाँ भाडावाल थप्नुहोस् र दरहरू सेट गर्नुहोस्"
                    : "Assign a tenant to activate this room"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                  {locale === "ne"
                    ? "भाडावालको नाम, फोन नम्बर, मासिक भाडा, बिजुली/पानी दर र सुरुवाती मिटर युनिट राखेपछि मासिक बिलिङ र भुक्तानी ट्र्याक गर्न सुरु गर्न सक्नुहुन्छ।"
                    : "Add the tenant's contact details, monthly rent, utility rates, and starting meter reading to begin billing and payment tracking."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openTenantModal}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-sky-200 transition-all hover:bg-sky-700 active:scale-[0.98] cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              {t("roomDetail.assignTenant")}
            </button>
          </div>

          {/* Smooth 3-step guide */}
          <div className="mt-5 grid gap-2.5 sm:grid-cols-3 border-t border-sky-200/60 pt-4">
            <div className="flex items-center gap-2.5 rounded-xl bg-white/90 border border-sky-200/80 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">1</span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {locale === "ne" ? "भाडावाल र दर सेट गर्नुहोस्" : "Assign Tenant & Rates"}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {locale === "ne" ? "अहिले गर्नुपर्ने कदम" : "Current step"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white/60 border border-slate-200/70 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">2</span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">
                  {locale === "ne" ? "मासिक बिल बनाउनुहोस्" : "Create Monthly Bills"}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {locale === "ne" ? "मिटर युनिट र भाडा स्वतः हिसाब" : "Auto-calculated from rates"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white/60 border border-slate-200/70 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">3</span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">
                  {locale === "ne" ? "भुक्तानी र रसिद ट्र्याक गर्नुहोस्" : "Track Payments & Receipts"}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {locale === "ne" ? "WhatsApp/SMS बिल पठाउनुहोस्" : "Share bills via WhatsApp/SMS"}
                </p>
              </div>
            </div>
          </div>

          {/* Past tenants archive when room became vacant after a move-out */}
          {pastTenants.length > 0 && (
            <div className="mt-4 border-t border-sky-200/60 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                {t("moveOut.pastTenants")} ({pastTenants.length})
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pastTenants.map((pt: any) => (
                  <div
                    key={pt.id}
                    className="rounded-xl border border-slate-200/90 bg-white/90 px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{pt.full_name || pt.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{pt.phone_number || pt.contact || "-"}</p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-600 shrink-0">
                      {t("moveOut.movedOutOn")}: {pt.moved_out_date || "-"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mobile Segmented Tab Controls (md:hidden) */}
      {(tenant || payments.length > 0 || recentReceipts.length > 0) && (
      <div className="md:hidden">
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-100 p-1 text-[11px] font-semibold text-slate-600 shadow-inner">
          <button
            type="button"
            onClick={() => setMobileTab("bills")}
            className={`min-h-11 flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 transition-all cursor-pointer ${
              mobileTab === "bills"
                ? "bg-white text-slate-900 shadow-sm font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-sky-600" />
            <span className="truncate">{t("roomDetail.tabBills")}</span>
            {unpaidCount > 0 && (
              <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 shrink-0">
                {unpaidCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileTab("receipts")}
            className={`min-h-11 flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 transition-all cursor-pointer ${
              mobileTab === "receipts"
                ? "bg-white text-slate-900 shadow-sm font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Banknote className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="truncate">{t("roomDetail.tabReceipts")}</span>
            {recentReceipts.length > 0 && (
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0">
                {recentReceipts.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileTab("tenant")}
            className={`min-h-11 flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 transition-all cursor-pointer ${
              mobileTab === "tenant"
                ? "bg-white text-slate-900 shadow-sm font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <User className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="truncate">{t("roomDetail.tabTenant")}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab("docs")}
            className={`min-h-11 flex items-center justify-center gap-1 rounded-xl px-1.5 py-2 transition-all cursor-pointer ${
              mobileTab === "docs"
                ? "bg-white text-slate-900 shadow-sm font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-sky-600" />
            <span className="truncate">{t("roomDetail.tabDocs")}</span>
            {documents.length > 0 && (
              <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 shrink-0">
                {documents.length}
              </span>
            )}
          </button>
        </div>
      </div>
      )}

      {/* Mobile Content Container (md:hidden) */}
      {(tenant || payments.length > 0 || recentReceipts.length > 0) && (
      <div className="md:hidden space-y-4">
        {mobileTab === "bills" && (
          <div className="space-y-3.5 pb-16">
            {/* Secondary Quick Action Pills (Primary Add Bill & Record Payment live in the bottom dock) */}
            <div className="flex flex-wrap items-center gap-2">
              {unpaidCount > 0 && (
                <button
                  type="button"
                  onClick={() => setIsPendingEmailModalOpen(true)}
                  className={cn(QUICK_ACTION_PILL_BASE, QUICK_ACTION_PILL_SIZE.mobile, QUICK_ACTION_PILL_TONE.sky)}
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>{t("roomDetail.sendBillsNotice")}</span>
                </button>
              )}
              {unpaidCount > 0 && (
                <button
                  type="button"
                  onClick={() => sendPendingSmsMutation.mutate()}
                  disabled={sendPendingSmsMutation.isPending || !tenant?.contact}
                  title={!tenant?.contact ? (locale === "ne" ? "भाडावालको फोन नम्बर छैन" : "Tenant phone number is required") : undefined}
                  className={cn(QUICK_ACTION_PILL_BASE, QUICK_ACTION_PILL_SIZE.mobile, QUICK_ACTION_PILL_TONE.emerald)}
                >
                  {sendPendingSmsMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-enabled:group-hover:scale-110" />
                  )}
                  <span>{sendPendingSmsMutation.isPending ? t("roomDetail.sendingSms") : t("roomDetail.sendSmsNotice")}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEmailHistoryOpen(true)}
                className={cn(QUICK_ACTION_PILL_BASE, QUICK_ACTION_PILL_SIZE.mobile, QUICK_ACTION_PILL_TONE.violet)}
              >
                <FileText className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span>{t("roomDetail.sentEmailsHistory")}</span>
              </button>
            </div>

            {/* Total Amount to Receive Card */}
            <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 via-orange-50/40 to-amber-50 p-4 shadow-xs">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
                  {locale === "ne" ? "प्राप्त गर्नुपर्ने कुल रकम" : "Total to receive"}
                </p>
                <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-rose-700 tabular-nums whitespace-nowrap">
                  {formatCurrency(totalAmountToReceive)}
                </p>
              </div>

              {(unpaidCount > 0 || partialCount > 0) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
                    {unpaidCount} {t("dashboard.unpaid")}
                  </span>
                  {partialCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                      {partialCount} {t("dashboard.partiallyPaid")}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-rose-200/70 pt-2.5 text-xs text-slate-600">
                <span>
                  {t("roomDetail.totalCollected")}:{" "}
                  <strong className="text-emerald-700 font-bold tabular-nums whitespace-nowrap">
                    {formatCurrency(totalPaidAll)}
                  </strong>
                </span>
                {unpaidCount > 0 && (
                  <button
                    onClick={() => setIsPendingEmailModalOpen(true)}
                    className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap font-bold text-rose-700 underline hover:text-rose-800"
                  >
                    {locale === "ne" ? "बाँकी बिलहरू" : "View pending"}
                  </button>
                )}
              </div>
            </div>

            {/* Opening Balance Warning if exists */}
            {tenant && parseFloat(openingBalance) > 0 && parseFloat(openingBalanceRemaining) > 0 && (
              <div className="rounded-xl border-l-4 border-red-500 bg-red-50 p-3 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div className="text-xs">
                    <h4 className="font-bold text-red-900">{t("roomDetail.prevBalanceDue")}</h4>
                    <p className="mt-0.5 text-red-800">
                      <strong className="tabular-nums">{formatCurrency(openingBalanceRemaining)}</strong> {t("roomDetail.prevBalanceOwedBefore")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Unapplied balance */}
            {parseFloat(totalUnapplied) > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <div className="rounded-full bg-amber-100 p-1.5 text-amber-600 shrink-0">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-amber-900">Unapplied balance</p>
                    <p className="mt-0.5 text-amber-700 tabular-nums">
                      {formatCurrency(totalUnapplied)} from receipts is yet to be allocated.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Latest receipt quick preview */}
            {latestReceipt && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 p-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-indigo-900">
                      {t("payments.receiptNumber")} #{latestReceipt.id}
                    </span>
                    <p className="text-xs text-indigo-700 mt-0.5 tabular-nums">
                      {formatCurrency(latestReceipt.amount)} · {latestReceipt.received_date}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileTab("receipts")}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-bold text-indigo-700 shadow-2xs hover:bg-indigo-50"
                  >
                    {t("payments.showMoreAllocations")} ({recentReceipts.length})
                  </button>
                </div>
              </div>
            )}

            {/* Streamlined Mobile Billing Cards */}
            <div className="space-y-3">
              {payments.map((payment: any) => {
                const unitDiff = (Number(payment.current_units) - Number(payment.previous_units)) + (Number(payment.additional_units) || 0);
                const isExpanded = expandedBillId === payment.id;
                const dueAmount = Math.max(0, Number(payment.total) - Number(payment.total_paid));

                return (
                  <article key={payment.id} className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition hover:border-slate-300">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-display text-base font-bold text-slate-900">{payment.billing_month}</h3>
                          {payment.meter_photo && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewMeterPhoto({
                                  url: getMediaUrl(payment.meter_photo),
                                  title: `${payment.billing_month} — ${t("meterPhoto.modalTitle")}`,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 border border-sky-200 hover:bg-sky-200 transition cursor-pointer"
                            >
                              <Camera className="h-2.5 w-2.5 text-sky-600" />
                              {t("meterPhoto.viewProof")}
                            </button>
                          )}
                          {payment.is_meter_reset && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-300">
                              <RotateCcw className="h-2.5 w-2.5 text-amber-600" />
                              {t("roomDetail.meterReset")}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {payment.previous_units} → {payment.current_units} ({unitDiff} {t("roomDetail.units")})
                          {payment.is_meter_reset && Number(payment.additional_units) > 0 && ` (+${payment.additional_units})`}
                        </p>
                      </div>

                      {/* Quick status dropdown */}
                      <div className="shrink-0 text-right">
                        <select
                          value={payment.status}
                          disabled={updateBillMutation.isPending}
                          onChange={(e) => promptStatusChange(payment, e.target.value as any)}
                          aria-label="Payment status"
                          className={`min-h-9 rounded-full px-3 py-1 text-xs font-bold border cursor-pointer transition shadow-2xs ${
                            payment.status === "Paid"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : payment.status === "Partially Paid"
                              ? "bg-amber-50 text-amber-700 border-amber-300"
                              : "bg-red-50 text-red-700 border-red-300"
                          }`}
                        >
                          <option value="Paid">✓ {t("dashboard.paid")}</option>
                          <option value="Partially Paid">⏳ {t("dashboard.partiallyPaid")}</option>
                          <option value="Unpaid">✕ {t("dashboard.unpaid")}</option>
                        </select>
                      </div>
                    </div>

                    {/* Meter reset detail note if reset */}
                    {payment.is_meter_reset && (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/70 p-2 text-xs text-amber-900">
                        <div className="flex items-center gap-1 font-semibold text-amber-800">
                          <RotateCcw className="h-3 w-3 text-amber-600" />
                          <span>{t("roomDetail.meterDamagedReset")}</span>
                        </div>
                        {payment.meter_reset_reason && (
                          <p className="mt-0.5 text-amber-700 text-[11px]">{payment.meter_reset_reason}</p>
                        )}
                        {payment.old_meter_reading != null && (
                          <p className="mt-0.5 text-amber-700 text-[11px]">{t("roomDetail.damagedMeterFinal")}: {payment.old_meter_reading}</p>
                        )}
                      </div>
                    )}

                    {/* Core Amounts Row */}
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                      <div>
                        <p className="text-[11px] font-semibold uppercase text-slate-600">{t("dashboard.billed")}</p>
                        <p className="mt-0.5 font-display font-bold text-slate-900">Rs. {payment.total}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase text-emerald-700">{t("roomDetail.paidCol")}</p>
                        <p className="mt-0.5 font-display font-bold text-emerald-700">Rs. {payment.total_paid}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase text-rose-600">{t("roomDetail.dueCol")}</p>
                        <p className={`mt-0.5 font-display font-bold ${dueAmount > 0 ? "text-rose-700" : "text-slate-500"}`}>
                          Rs. {dueAmount}
                        </p>
                      </div>
                    </div>

                    {/* Collapsible Utility Breakdown */}
                    {isExpanded && (
                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg bg-sky-50/70 p-2">
                            <span className="text-[11px] font-semibold uppercase text-sky-700">{t("dashboard.electricity")}</span>
                            <p className="font-bold text-sky-800">Rs. {payment.electricity}</p>
                          </div>
                          <div className="rounded-lg bg-orange-50/70 p-2">
                            <span className="text-[11px] font-semibold uppercase text-orange-700">{t("roomDetail.rentCol")}</span>
                            <p className="font-bold text-orange-800">Rs. {payment.rent}</p>
                          </div>
                          <div className="rounded-lg bg-cyan-50/70 p-2">
                            <span className="text-[11px] font-semibold uppercase text-cyan-700">{t("roomDetail.waterCol")}</span>
                            <p className="font-bold text-cyan-800">Rs. {payment.water}</p>
                          </div>
                          <div className="rounded-lg bg-purple-50/70 p-2">
                            <span className="text-[11px] font-semibold uppercase text-purple-700">{t("dashboard.internet")}</span>
                            <p className="font-bold text-purple-800">Rs. {payment.internet}</p>
                          </div>
                          {Array.isArray(payment.extra_charges) && payment.extra_charges.length > 0 ? (
                            payment.extra_charges.map((item: any, idx: number) => (
                              <div key={idx} className="rounded-lg bg-amber-50/70 p-2">
                                <span className="text-[11px] font-semibold uppercase text-amber-700">{item.label || t("roomDetail.extraCost")}</span>
                                <p className="font-bold text-amber-800">Rs. {item.amount}</p>
                              </div>
                            ))
                          ) : (
                            Number(payment.extra_charge) > 0 && (
                              <div className="rounded-lg bg-amber-50/70 p-2">
                                <span className="text-[11px] font-semibold uppercase text-amber-700">{payment.extra_charge_label || t("roomDetail.extraCost")}</span>
                                <p className="font-bold text-amber-800">Rs. {payment.extra_charge}</p>
                              </div>
                            )
                          )}
                        </div>
                        {payment.waste > 0 && (
                          <p className="text-xs text-slate-600">{t("roomDetail.wasteCol")}: Rs. {payment.waste}</p>
                        )}
                        {payment.payment_received_date && (
                          <p className="text-xs text-slate-600">{t("roomDetail.paymentDate")}: {payment.payment_received_date}</p>
                        )}
                        {payment.remarks && (
                          <p className="text-xs text-slate-600">{t("roomDetail.remarks")}: {payment.remarks}</p>
                        )}
                      </div>
                    )}

                    {/* Toggle Details & Actions Row */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedBillId(isExpanded ? null : payment.id)}
                        className="inline-flex min-h-10 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-4 w-4" />
                            {t("roomDetail.hideBreakdown")}
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-4 w-4" />
                            {t("roomDetail.showBreakdown")}
                          </>
                        )}
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setViewingBill(payment)}
                          className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100 active:scale-95 transition cursor-pointer"
                          title={t("common.view")}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{t("common.view")}</span>
                        </button>
                        <button
                          onClick={() => setSharingBill(payment)}
                          className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 active:scale-95 transition cursor-pointer"
                          title={t("shareCard.share")}
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          <span>{t("shareCard.share")}</span>
                        </button>
                        <button
                          onClick={() => openEditBill(payment)}
                          className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 active:scale-95 transition cursor-pointer"
                          title={t("common.edit")}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{t("common.edit")}</span>
                        </button>
                        <button
                          onClick={() => setSendingBill(payment)}
                          disabled={sendSingleBillMutation.isPending}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 disabled:opacity-40 active:scale-95 transition cursor-pointer"
                          title={t("roomDetail.sendBillAction")}
                        >
                          <Send className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => sendSingleBillSmsMutation.mutate(payment.id)}
                          disabled={payment.status === "Paid" || sendSingleBillSmsMutation.isPending || !tenant?.contact}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 active:scale-95 transition cursor-pointer"
                          title={t("roomDetail.sendSmsAction")}
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeletingBill(payment)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 active:scale-95 transition cursor-pointer"
                          title={t("common.delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

              {payments.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center">
                  <FileText className="mx-auto h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">{t("roomDetail.noBillingHistory")}</p>
                  <button
                    onClick={() => openAddBillModal(false)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t("roomDetail.addNewBill")}
                  </button>
                </div>
              )}

              {/* Mobile pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-slate-500">{t("roomDetail.page")} {currentPage} {t("roomDetail.of")} {totalPages}</span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        className={`h-8 w-8 rounded-lg text-xs font-semibold ${
                          page === currentPage
                            ? "bg-slate-900 text-white"
                            : "border border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {mobileTab === "tenant" && (
          <div className="space-y-4">
            {/* Opening Balance Warning if exists */}
            {tenant && parseFloat(openingBalance) > 0 && parseFloat(openingBalanceRemaining) > 0 && (
              <div className="rounded-xl border-l-4 border-red-500 bg-red-50 p-3.5 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div className="text-xs">
                    <h3 className="font-bold text-red-900">{t("roomDetail.prevBalanceDue")}</h3>
                    <p className="mt-0.5 text-red-800">
                      <strong className="tabular-nums">{formatCurrency(openingBalanceRemaining)}</strong> {t("roomDetail.prevBalanceOwedBefore")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tenant Profile Card */}
            {tenant ? (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">{tenant.name || tenant.full_name}</h2>
                    <p className="text-xs text-slate-500">{tenant.client_code ? `Code: ${tenant.client_code}` : t("roomDetail.tenantProfile")}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setIsMoveOutOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      {t("moveOut.buttonLabel")}
                    </button>
                    <button
                      onClick={openTenantModal}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {t("roomDetail.editTenant")}
                    </button>
                  </div>
                </div>

                {/* Direct Contact Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  {tenant.contact || tenant.phone_number ? (
                    <a
                      href={`tel:${tenant.contact || tenant.phone_number}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition"
                    >
                      <Phone className="h-4 w-4 text-emerald-600" />
                      <span>{t("roomDetail.call")} ({tenant.contact || tenant.phone_number})</span>
                    </a>
                  ) : (
                    <div className="rounded-xl bg-slate-50 p-2 text-center text-xs text-slate-400">
                      No phone
                    </div>
                  )}

                  {tenant.email ? (
                    <a
                      href={`mailto:${tenant.email}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-50 px-3 py-2.5 text-xs font-bold text-sky-800 border border-sky-200 hover:bg-sky-100 transition truncate"
                    >
                      <Mail className="h-4 w-4 text-sky-600 shrink-0" />
                      <span className="truncate">{t("roomDetail.email")}</span>
                    </a>
                  ) : (
                    <div className="rounded-xl bg-slate-50 p-2 text-center text-xs text-slate-400">
                      No email
                    </div>
                  )}
                </div>

                {/* Rates & Lease Details */}
                <div className="space-y-2.5 border-t border-slate-100 pt-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600">{t("roomDetail.leaseDetails")}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <span className="text-[11px] font-semibold uppercase text-slate-600">{t("roomDetail.monthlyRent")}</span>
                      <p className="mt-0.5 font-bold text-emerald-700">Rs. {tenant.rent_price || 0}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <span className="text-[11px] font-semibold uppercase text-slate-600">{t("roomDetail.electricity")}</span>
                      <p className="mt-0.5 font-bold text-amber-700">Rs. {tenant.electricity_price_per_unit || tenant.electricityPricePerUnit || 0}/unit</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <span className="text-[11px] font-semibold uppercase text-slate-600">{t("roomDetail.waterWasteInternet")}</span>
                      <p className="mt-0.5 font-bold text-cyan-700">
                        Rs. {(parseFloat(tenant.water_price || "0") + parseFloat(tenant.waste_price || "0") + parseFloat(tenant.internet_price || "0"))}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <span className="text-[11px] font-semibold uppercase text-slate-600">{t("roomDetail.moveInDate")}</span>
                      <p className="mt-0.5 font-semibold text-slate-900">{tenant.move_in_date || tenant.moveInDate || "-"}</p>
                    </div>
                  </div>
                  {parseFloat(openingBalance) > 0 && (
                    <div className="rounded-lg bg-rose-50 p-2.5 text-xs">
                      <span className="text-[11px] font-semibold uppercase text-rose-600">{t("roomDetail.openingBalance")}</span>
                      <p className="font-bold text-rose-700">Rs. {openingBalance}</p>
                    </div>
                  )}
                  {parseFloat(tenant.security_deposit || "0") > 0 && (
                    <div className="rounded-lg bg-emerald-50 p-2.5 text-xs">
                      <span className="text-[11px] font-semibold uppercase text-emerald-700">{t("moveOut.securityDeposit")}</span>
                      <p className="font-bold text-emerald-800">{formatCurrency(tenant.security_deposit)}</p>
                    </div>
                  )}
                </div>
                <TenantPortalLinkBox
                  portalToken={tenant.portal_token}
                  portalUrl={getTenantPortalUrl(tenant.portal_token)}
                  tenantName={tenant.full_name || tenant.name}
                  tenantPhone={tenant.contact}
                  houseName={room?.house_name}
                  roomNumber={room?.room_number}
                  isRegenerating={regeneratePortalTokenMutation.isPending}
                  onCopy={() => copyTenantPortalLink(tenant.portal_token)}
                  onRegenerate={() => regeneratePortalTokenMutation.mutate(tenant.id)}
                  t={t}
                  compact
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center">
                <User className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-2 text-sm font-bold text-slate-900">{t("roomDetail.noTenantSubtitle")}</h3>
                <p className="mt-1 text-xs text-slate-500">{t("roomDetail.noTenantAssigned")}</p>
                <button
                  onClick={openTenantModal}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  {t("roomDetail.assignTenant")}
                </button>
              </div>
            )}

            {/* Room Details Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <CreditCard className="h-4 w-4 text-sky-600" />
                <h3 className="font-display text-sm font-bold text-slate-900">{t("roomDetail.roomSummary")}</h3>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-[11px] font-semibold uppercase text-slate-600">{t("roomDetail.house")}</span>
                  <p className="mt-0.5 font-bold text-slate-900">{room?.house_name || "-"}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-[11px] font-semibold uppercase text-slate-600">{t("roomDetail.roomNumber")}</span>
                  <p className="mt-0.5 font-bold text-slate-900">{room?.room_number}</p>
                </div>
              </div>
            </div>

            {pastTenants.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <h3 className="font-display text-sm font-bold text-slate-900 mb-2">{t("moveOut.pastTenants")}</h3>
                <div className="space-y-2">
                  {pastTenants.map((pt: any) => (
                    <div key={pt.id} className="rounded-lg bg-slate-50 p-2.5 text-xs flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-800">{pt.full_name || pt.name}</p>
                        <p className="text-[11px] text-slate-500">{pt.phone_number || pt.contact || "-"}</p>
                      </div>
                      <span className="text-[11px] font-medium text-slate-600">
                        {t("moveOut.movedOutOn")}: {pt.moved_out_date || "-"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {mobileTab === "receipts" && (
          <div className="space-y-3.5 pb-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {t("payments.receiveHistoryTitle")}
                </h3>
                <p className="text-xs text-slate-600">
                  {recentReceipts.length} {t("payments.totalReceipts").toLowerCase()} ·{" "}
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(totalPaidAll)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={openPaymentModal}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-bold text-white shadow-xs hover:bg-sky-700 active:scale-95 transition cursor-pointer"
              >
                <Banknote className="h-4 w-4" />
                {t("roomDetail.recordPayment")}
              </button>
            </div>

            <ReceiptHistoryPanel
              receipts={recentReceipts}
              showRoomInfo={false}
              tenantPhone={tenant?.contact || null}
              onChanged={() => queryClient.invalidateQueries({ queryKey: ["room", roomId] })}
            />
          </div>
        )}

        {mobileTab === "docs" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">{t("roomDetail.tenantDocuments")}</h3>
                <p className="text-xs text-slate-500">{t("roomDetail.uploadDocsDesc")}</p>
              </div>
              {tenant && (
                <button
                  onClick={() => setIsDocModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t("roomDetail.upload")}
                </button>
              )}
            </div>

            {documents.length > 0 ? (
              <ul className="space-y-2.5">
                {documents.map((doc: any) => {
                  const docUrl = getMediaUrl(doc.document);
                  return (
                    <li key={doc.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs flex items-center justify-between">
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-slate-900 truncate">{doc.name || t("roomDetail.documents")}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : "-"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {docUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewDoc({ url: docUrl, name: doc.name || "Document" })}
                            className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{t("common.view")}</span>
                          </button>
                        )}
                        {docUrl && (
                          <a
                            href={docUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-md bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteDocMutation.mutate(doc.id)}
                          className="inline-flex items-center justify-center rounded-md bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center">
                <FolderOpen className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-900">{t("roomDetail.noDocumentsUploaded")}</p>
                <p className="text-xs text-slate-500 mt-1">{t("roomDetail.uploadDocsDesc")}</p>
                {tenant && (
                  <button
                    onClick={() => setIsDocModalOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t("roomDetail.upload")}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Desktop View (hidden md:block) */}
      {(tenant || payments.length > 0 || recentReceipts.length > 0) && (
      <div className="hidden md:block space-y-6">
      {/* Opening Balance Warning */}
      {tenant && parseFloat(openingBalance) > 0 && parseFloat(openingBalanceRemaining) > 0 && (
        <div className="rounded-xl border-l-4 border-red-500 bg-red-50 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-red-600" />
            <div>
              <h3 className="text-sm font-bold text-red-900">{t("roomDetail.prevBalanceDue")}</h3>
              <p className="mt-1 text-sm text-red-800">
                <strong>Rs. {openingBalanceRemaining}</strong> {t("roomDetail.prevBalanceOwedBefore")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tenant Profile Card */}
      {tenant && showTenantProfile && (
        <div className="card animate-scale-in p-4 sm:p-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">{t("roomDetail.tenantProfile")}</h2>
              <p className="mt-1 text-sm text-slate-500">{t("roomDetail.tenantProfileDesc")}</p>
            </div>
            <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-600"></span>{t("houses.active")}
              </span>
              <button
                onClick={() => setIsMoveOutOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />{t("moveOut.buttonLabel")}
              </button>
              <button
                onClick={openTenantModal}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-4 w-4" />{t("roomDetail.editTenant")}
              </button>
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              { label: t("roomDetail.clientCode"), value: tenant.client_code || "-", border: "border-sky-500" },
              { label: t("roomDetail.name"), value: tenant.name || tenant.full_name, border: "border-sky-400" },
              { label: t("roomDetail.contact"), value: tenant.contact || tenant.phone_number, border: "border-slate-400" },
              { label: t("roomDetail.email"), value: tenant.email || "-", border: "border-slate-400" },
              { label: t("roomDetail.moveInDate"), value: tenant.move_in_date || tenant.moveInDate || "-", border: "border-violet-500" },
              { label: t("roomDetail.monthlyRent"), value: `Rs. ${tenant.rent_price || 0}`, border: "border-emerald-500", color: "text-emerald-600" },
              { label: t("roomDetail.electricity"), value: `Rs. ${tenant.electricity_price_per_unit || tenant.electricityPricePerUnit || 0}/unit`, border: "border-amber-500", color: "text-orange-600" },
              { label: t("roomDetail.waterWasteInternet"), value: `Rs. ${tenant.water_price || 0} + ${tenant.waste_price || 0} + ${tenant.internet_price || 0}`, border: "border-cyan-500", color: "text-cyan-600" },
              { label: t("roomDetail.openingBalance"), value: `Rs. ${openingBalance}`, border: "border-rose-500", color: parseFloat(openingBalance) > 0 ? "text-red-600" : "text-slate-600" },
              { label: t("moveOut.securityDeposit"), value: formatCurrency(tenant.security_deposit || 0), border: "border-teal-500", color: parseFloat(tenant.security_deposit || "0") > 0 ? "text-emerald-700" : "text-slate-600" },
            ].map((item) => (
              <div key={item.label} className={`border-l-4 ${item.border} pl-4`}>
                <p className="section-header">{item.label}</p>
                <p className={`mt-1 font-display text-base font-bold text-slate-900 ${item.color || ""}`}>{item.value}</p>
              </div>
            ))}
          </div>
          <TenantPortalLinkBox
            portalToken={tenant.portal_token}
            portalUrl={getTenantPortalUrl(tenant.portal_token)}
            tenantName={tenant.full_name || tenant.name}
            tenantPhone={tenant.contact}
            houseName={room?.house_name}
            roomNumber={room?.room_number}
            isRegenerating={regeneratePortalTokenMutation.isPending}
            onCopy={() => copyTenantPortalLink(tenant.portal_token)}
            onRegenerate={() => regeneratePortalTokenMutation.mutate(tenant.id)}
            t={t}
          />
          {pastTenants.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t("moveOut.pastTenants")}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {pastTenants.map((pt: any) => (
                  <div key={pt.id} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-800">{pt.full_name || pt.name}</p>
                      <p className="text-[11px] text-slate-500">{pt.phone_number || pt.contact || "-"}</p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-600">
                      {t("moveOut.movedOutOn")}: {pt.moved_out_date || "-"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Billing Summary Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-card p-3">
          <p className="section-header">{t("roomDetail.totalPending")}</p>
          <p className="mt-1 font-display text-lg font-bold text-rose-700 tabular-nums whitespace-nowrap">{formatCurrency(totalAmountToReceive)}</p>
        </div>
        <div className="stat-card p-3">
          <p className="section-header">{t("dashboard.unpaid")}</p>
          <p className="mt-1 font-display text-lg font-bold text-red-700 tabular-nums">{unpaidCount}</p>
        </div>
        <div className="stat-card p-3">
          <p className="section-header">{t("dashboard.partiallyPaid")}</p>
          <p className="mt-1 font-display text-lg font-bold text-amber-700 tabular-nums">{partialCount}</p>
        </div>
        <div className="stat-card p-3">
          <p className="section-header">{t("roomDetail.totalCollected")}</p>
          <p className="mt-1 font-display text-lg font-bold text-emerald-700 tabular-nums whitespace-nowrap">
            {formatCurrency(totalPaidAll)}
          </p>
        </div>
      </div>

      {/* Total Amount to Receive Banner */}
      <div className="rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 via-orange-50/50 to-amber-50 p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
              {locale === "ne" ? "प्राप्त गर्नुपर्ने कुल रकम" : "Total amount to be received"}
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-rose-700 tabular-nums whitespace-nowrap">{formatCurrency(totalAmountToReceive)}</p>
            <p className="mt-1 text-sm text-slate-600">
              {locale === "ne"
                ? `${unpaidCount} बाँकी बिलहरूको रकम उठाउन बाँकी छ`
                : `${unpaidCount} pending bill${unpaidCount !== 1 ? "s" : ""} need collection`}
            </p>
            {parseFloat(openingBalance) > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                {locale === "ne" ? "यसमा अघिल्लो बाँकी बक्यौता रकम पनि समावेश छ।" : "Includes previous balance due."}
              </p>
            )}
          </div>
          {unpaidCount > 0 && (
            <button
              onClick={() => setIsPendingEmailModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50"
            >
              <Eye className="h-4 w-4" />
              {locale === "ne" ? "बाँकी बिलहरू हेर्नुहोस्" : "View pending bills"}
            </button>
          )}
        </div>
      </div>

      {/* Unapplied Balance */}
      {parseFloat(totalUnapplied) > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-amber-100 p-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">Unapplied balance</p>
              <p className="mt-1 text-sm text-amber-700">
                Rs. {totalUnapplied} from payment receipts is yet to be allocated to bills.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Payment Receive History Section */}
      {recentReceipts.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {t("payments.receiveHistoryTitle")} ({recentReceipts.length})
              </h2>
              <p className="text-xs text-slate-600">{t("payments.receiveHistorySubtitle")}</p>
            </div>
            <Link
              href="/payments"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 hover:underline"
            >
              {t("payments.receiveHistoryTab")} →
            </Link>
          </div>
          <ReceiptHistoryPanel
            receipts={recentReceipts}
            showRoomInfo={false}
            tenantPhone={tenant?.contact || null}
            onChanged={() => queryClient.invalidateQueries({ queryKey: ["room", roomId] })}
          />
        </div>
      )}

      {/* Billing History Section */}
      <div className="card p-4 sm:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">{t("roomDetail.billingHistory")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {tenant ? t("roomDetail.tenantSubtitle") : t("roomDetail.noTenantSubtitle")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={openPaymentModal}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Banknote className="h-4 w-4" />
              1) {t("roomDetail.recordPayment")}
            </button>
            <button
              onClick={() => openAddBillModal(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              2) {t("roomDetail.addNewBill")}
            </button>
            {unpaidCount > 0 && (
              <button
                type="button"
                onClick={() => setIsPendingEmailModalOpen(true)}
                className={cn(QUICK_ACTION_PILL_BASE, QUICK_ACTION_PILL_SIZE.desktop, QUICK_ACTION_PILL_TONE.sky)}
              >
                <Mail className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span>3) {t("roomDetail.sendBillsNotice")}</span>
              </button>
            )}
            {unpaidCount > 0 && (
              <button
                type="button"
                onClick={() => sendPendingSmsMutation.mutate()}
                disabled={sendPendingSmsMutation.isPending || !tenant?.contact}
                title={!tenant?.contact ? (locale === "ne" ? "भाडावालको फोन नम्बर छैन" : "Tenant phone number is required") : undefined}
                className={cn(QUICK_ACTION_PILL_BASE, QUICK_ACTION_PILL_SIZE.desktop, QUICK_ACTION_PILL_TONE.emerald)}
              >
                {sendPendingSmsMutation.isPending ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <MessageSquare className="h-4 w-4 shrink-0 transition-transform duration-200 group-enabled:group-hover:scale-110" />
                )}
                <span>{sendPendingSmsMutation.isPending ? t("roomDetail.sendingSms") : t("roomDetail.sendSmsNotice")}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsEmailHistoryOpen(true)}
              className={cn(QUICK_ACTION_PILL_BASE, QUICK_ACTION_PILL_SIZE.desktop, QUICK_ACTION_PILL_TONE.violet)}
            >
              <FileText className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span>{t("roomDetail.sentEmailsHistory")}</span>
            </button>
          </div>
        </div>

        {/* Desktop billing table */}
        <div className="-mx-4 w-auto overflow-x-auto px-4 sm:mx-0 sm:w-full sm:px-0">
          <table className="w-full min-w-[980px] text-left text-xs sm:text-sm">
            <thead className="border-b-2 border-slate-200 bg-slate-50">
              <tr>
                <th className="section-header px-4 py-4 text-left">{t("roomDetail.date")}</th>
                <th className="section-header px-4 py-4 text-left">{t("roomDetail.month")}</th>
                <th className="section-header px-4 py-4 text-left">{t("roomDetail.units")}</th>
                <th className="section-header px-4 py-4 text-right">{t("dashboard.electricity")}</th>
                <th className="section-header px-4 py-4 text-right">{t("roomDetail.rentCol")}</th>
                <th className="section-header px-4 py-4 text-right">{t("roomDetail.waterCol")}</th>
                <th className="section-header px-4 py-4 text-right">{t("roomDetail.wasteCol")}</th>
                <th className="section-header px-4 py-4 text-right">{t("dashboard.internet")}</th>
                {payments.some((p: any) => Number(p.extra_charge) > 0) && (
                  <th className="section-header px-4 py-4 text-right">{t("roomDetail.extraCost")}</th>
                )}
                <th className="section-header px-4 py-4 text-right font-bold">{t("dashboard.billed")}</th>
                <th className="section-header px-4 py-4 text-right">{t("roomDetail.paidCol")}</th>
                <th className="section-header px-4 py-4 text-center">{t("roomDetail.statusCol")}</th>
                <th className="section-header px-4 py-4 text-center">{t("roomDetail.actionsCol")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {payments.map((payment: any) => {
                const unitDiff = (Number(payment.current_units) - Number(payment.previous_units)) + (Number(payment.additional_units) || 0);
                return (
                  <tr key={payment.id} className="bg-white transition-colors hover:bg-slate-50">
                    <td className="px-4 py-4 font-medium text-slate-900">
                      {new Date(payment.created_at).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-700">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{payment.billing_month}</span>
                        {payment.meter_photo && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewMeterPhoto({
                                url: getMediaUrl(payment.meter_photo),
                                title: `${payment.billing_month} — ${t("meterPhoto.modalTitle")}`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 border border-sky-200 hover:bg-sky-200 transition cursor-pointer"
                            title={t("meterPhoto.viewProof")}
                          >
                            <Camera className="h-2.5 w-2.5 text-sky-600" />
                            {t("meterPhoto.viewProof")}
                          </button>
                        )}
                        {payment.is_meter_reset && (
                          <span
                            className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-300"
                            title={payment.meter_reset_reason || "Meter Reset / Replaced"}
                          >
                            <RotateCcw className="h-2.5 w-2.5 text-amber-600" />
                            {t("roomDetail.meterResetBadge")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-slate-900">
                          {payment.previous_units} → {payment.current_units} = {unitDiff}
                        </span>
                        {payment.is_meter_reset && (
                          <span className="text-[11px] text-amber-700 font-medium">
                            {Number(payment.additional_units) > 0 ? `(+${payment.additional_units} old units)` : "(meter changed)"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-slate-900">Rs. {payment.electricity}</td>
                    <td className="px-4 py-4 text-right font-semibold text-slate-900">Rs. {payment.rent}</td>
                    <td className="px-4 py-4 text-right text-slate-900">Rs. {payment.water}</td>
                    <td className="px-4 py-4 text-right text-slate-900">Rs. {payment.waste}</td>
                    <td className="px-4 py-4 text-right text-slate-900">Rs. {payment.internet}</td>
                    {payments.some((p: any) => Number(p.extra_charge) > 0) && (
                      <td className="px-4 py-4 text-right text-amber-700">
                        {Number(payment.extra_charge) > 0 ? (
                          <div className="flex flex-col items-end">
                            <span className="font-semibold">Rs. {payment.extra_charge}</span>
                            {Array.isArray(payment.extra_charges) && payment.extra_charges.length > 0 ? (
                              <span className="text-[11px] text-slate-500">
                                {payment.extra_charges.map((i: any) => `${i.label || t("roomDetail.extraCost")}: ${i.amount}`).join(", ")}
                              </span>
                            ) : (
                              payment.extra_charge_label && (
                                <span className="text-[11px] text-slate-500">{payment.extra_charge_label}</span>
                              )
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-4 text-right text-lg font-bold text-slate-900">Rs. {payment.total}</td>
                    <td className="px-4 py-4 text-right font-semibold text-emerald-600">Rs. {payment.total_paid}</td>
                    <td className="px-4 py-4 text-center">
                      <select
                        value={payment.status}
                        disabled={updateBillMutation.isPending}
                        onChange={(e) => promptStatusChange(payment, e.target.value as any)}
                        aria-label="Payment status"
                        className={`rounded-full px-2.5 py-1 text-xs font-bold border cursor-pointer transition shadow-xs ${
                          payment.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                            : payment.status === "Partially Paid"
                            ? "bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100"
                            : "bg-red-50 text-red-700 border-red-300 hover:bg-red-100"
                        }`}
                      >
                        <option value="Paid">✓ {t("dashboard.paid")}</option>
                        <option value="Partially Paid">⏳ {t("dashboard.partiallyPaid")}</option>
                        <option value="Unpaid">✕ {t("dashboard.unpaid")}</option>
                      </select>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex flex-col justify-center gap-1 sm:flex-row">
                        <button onClick={() => setViewingBill(payment)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50">
                          <Eye className="h-3.5 w-3.5" />{t("common.view")}
                        </button>
                        <button onClick={() => setSharingBill(payment)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">
                          <Share2 className="h-3.5 w-3.5" />{t("shareCard.share")}
                        </button>
                        <button onClick={() => openEditBill(payment)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50">
                          <Pencil className="h-3.5 w-3.5" />{t("common.edit")}
                        </button>
                        <button onClick={() => setSendingBill(payment)} disabled={sendSingleBillMutation.isPending} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-50">
                          <Send className="h-3.5 w-3.5" />{t("roomDetail.sendBillAction")}
                        </button>
                        <button onClick={() => sendSingleBillSmsMutation.mutate(payment.id)} disabled={payment.status === "Paid" || sendSingleBillSmsMutation.isPending || !tenant?.contact} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
                          <MessageSquare className="h-3.5 w-3.5" />{t("roomDetail.sendSmsAction")}
                        </button>
                        <button onClick={() => setDeletingBill(payment)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
                          <Trash2 className="h-3.5 w-3.5" />{t("common.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-4 py-6 text-center text-sm text-slate-500">{t("roomDetail.noBillingHistory")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <nav className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-slate-500">{t("roomDetail.page")} {currentPage} {t("roomDetail.of")} {totalPages}</span>
            <div className="inline-flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button key={page} className={`px-3 py-2 text-sm ${page === currentPage ? "border border-slate-300 bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-500 hover:bg-slate-100"}`}>
                  {page}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>

      {/* Room Summary + Documents Grid */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="card p-4 sm:p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100">
              <CreditCard className="h-5 w-5 text-sky-600" />
            </div>
            <h2 className="font-display text-xl font-bold text-gray-900">{t("roomDetail.roomSummary")}</h2>
          </div>
          <div className="space-y-4">
            <div className="border-l-4 border-purple-500 pl-4">
              <p className="section-header">{t("roomDetail.house")}</p>
              <p className="mt-1 font-display text-lg font-bold text-gray-900">{room?.house_name || "-"}</p>
            </div>
            <div className="border-l-4 border-blue-500 pl-4">
              <p className="section-header">{t("roomDetail.roomNumber")}</p>
              <p className="mt-1 font-display text-lg font-bold text-gray-900">{room?.room_number}</p>
            </div>
            <div className={`border-l-4 ${room?.is_occupied ? "border-emerald-500" : "border-gray-400"} pl-4`}>
              <p className="section-header">{t("common.status")}</p>
              <div className="mt-2">
                {room?.is_occupied ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-bold text-emerald-700">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-600"></span>{t("roomDetail.occupied")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600"></span>{t("roomDetail.vacant")}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="card p-4 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100">
                <FileText className="h-5 w-5 text-orange-600" />
              </div>
              <h2 className="font-display text-xl font-bold text-gray-900">{t("roomDetail.tenantDocuments")}</h2>
            </div>
            {tenant && (
              <button
                onClick={() => setIsDocModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />{t("roomDetail.upload")}
              </button>
            )}
          </div>
          {documents.length > 0 ? (
            <ul className="space-y-3">
              {documents.map((doc: any) => {
                const docUrl = getMediaUrl(doc.document);
                return (
                  <li key={doc.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 transition hover:bg-slate-100">
                    <div>
                      <p className="font-semibold text-slate-900">{doc.name || t("roomDetail.documents")}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {t("roomDetail.uploaded")}: {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : "-"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {docUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc({ url: docUrl, name: doc.name || "Document" })}
                          className="inline-flex items-center gap-1.5 rounded-md bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-200 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />{t("common.view")}
                        </button>
                      )}
                      {docUrl && (
                        <a
                          href={docUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center rounded-md bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                          title={t("roomDetail.openInNewTab")}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteDocMutation.mutate(doc.id)}
                        className="inline-flex items-center justify-center rounded-md bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                        title={t("roomDetail.deleteDocument")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="mt-3 text-sm font-semibold text-slate-900">{t("roomDetail.noDocumentsUploaded")}</p>
              <p className="text-xs text-slate-500">{t("roomDetail.uploadDocsDesc")}</p>
            </div>
          )}
        </div>
      </div>
      </div>
      )}

      {/* 1) Record Payment Modal (Simple) */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent className="max-w-md rounded-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("roomDetail.recordPaymentTitle")}</DialogTitle>
            <p className="text-xs text-slate-500">
              {parseFloat(totalAmountToReceive) > 0
                ? `${t("roomDetail.totalPending")}: ${formatCurrency(totalAmountToReceive)} · `
                : ""}
              {t("roomDetail.autoApplyOldestShort")}
            </p>
          </DialogHeader>

          <form onSubmit={handlePaymentSubmit} className="space-y-4 pt-1">
            <div>
              <Label htmlFor="pay-amount">{t("roomDetail.amountSimple")}</Label>
              <Input
                id="pay-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="1"
                autoFocus
                value={paymentData.amount}
                onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                required
                placeholder="0"
                className="mt-1.5 h-11 text-base font-bold"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parseFloat(totalAmountToReceive) > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPaymentData({
                        ...paymentData,
                        amount: String(Number(parseFloat(totalAmountToReceive).toFixed(2))),
                      })
                    }
                    className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 hover:bg-sky-100"
                  >
                    {t("roomDetail.fullDue")} ({formatCurrency(totalAmountToReceive)})
                  </button>
                )}
                {[5000, 10000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setPaymentData({ ...paymentData, amount: String(amt) })}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Rs. {amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="pay-date">{t("roomDetail.dateBS")}</Label>
                {paymentData.payment_received_date !== todayNepaliDate && (
                  <button
                    type="button"
                    onClick={() => setPaymentData({ ...paymentData, payment_received_date: todayNepaliDate })}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 hover:underline"
                  >
                    {t("roomDetail.todayShort")} ({todayNepaliDate})
                  </button>
                )}
              </div>
              <Input
                id="pay-date"
                type="text"
                value={paymentData.payment_received_date}
                onChange={(e) => setPaymentData({ ...paymentData, payment_received_date: e.target.value })}
                required
                placeholder="YYYY-MM-DD"
                className="mt-1.5 font-semibold"
              />
            </div>

            <div>
              <Label htmlFor="pay-remarks">{t("roomDetail.noteOptional")}</Label>
              <Input
                id="pay-remarks"
                value={paymentData.remarks}
                onChange={(e) => setPaymentData({ ...paymentData, remarks: e.target.value })}
                placeholder={t("roomDetail.notePlaceholder")}
                className="mt-1.5"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsPaymentOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={recordPaymentMutation.isPending || !paymentData.amount}>
                {recordPaymentMutation.isPending ? t("roomDetail.recording") : t("roomDetail.recordPayment")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2) Add New Monthly Bill Modal (Simple) */}
      <Dialog open={isAddBillOpen} onOpenChange={setIsAddBillOpen}>
        <DialogContent className="max-w-md rounded-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("roomDetail.addBillTitle")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!isUnitValid) return;
              createBillMutation.mutate(addBillForm);
            }}
            className="space-y-4 pt-1"
          >
            {/* Primary reading */}
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="bill-curr-units">
                  {addBillForm.is_meter_reset
                    ? t("roomDetail.currentReadingNewMeter")
                    : t("roomDetail.currentUnits")}
                </Label>
                <span className="text-xs text-slate-500">
                  {t("roomDetail.previousUnits")}: <strong>{effectivePreviousUnits}</strong>
                </span>
              </div>
              <Input
                id="bill-curr-units"
                type="number"
                inputMode="numeric"
                min={effectivePreviousUnits}
                autoFocus
                value={addBillForm.current_units}
                onChange={(e) => setAddBillForm({ ...addBillForm, current_units: e.target.value })}
                required
                placeholder={`> ${effectivePreviousUnits}`}
                className="mt-1.5 h-11 text-base font-bold"
              />
              {!isUnitValid && addBillForm.current_units && (
                <p className="mt-1 text-xs text-rose-500 font-medium">
                  {addBillForm.is_meter_reset
                    ? `Must be >= ${effectivePreviousUnits}`
                    : `Must be > ${nextPreviousUnits}`}
                </p>
              )}
            </div>

            {/* Compact Date & Previous Units */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="bill-month">{t("roomDetail.dateBS")}</Label>
                  {addBillForm.billing_month !== todayNepaliDate && (
                    <button
                      type="button"
                      onClick={() => setAddBillForm({ ...addBillForm, billing_month: todayNepaliDate })}
                      className="text-[11px] font-semibold text-sky-500 hover:underline"
                    >
                      {t("roomDetail.todayShort")}
                    </button>
                  )}
                </div>
                <Input
                  id="bill-month"
                  value={addBillForm.billing_month}
                  onChange={(e) => setAddBillForm({ ...addBillForm, billing_month: e.target.value })}
                  required
                  placeholder="YYYY-MM-DD"
                  className="mt-1.5 font-semibold"
                />
              </div>

              <div>
                <Label>{t("roomDetail.previousUnits")}</Label>
                <Input
                  value={effectivePreviousUnits}
                  readOnly
                  disabled
                  className="mt-1.5 font-semibold opacity-75 cursor-not-allowed"
                />
              </div>
            </div>

            {/* Compact Live Estimate + Expandable Breakdown */}
            <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 px-3.5 py-2.5">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <Calculator className="h-4 w-4 text-sky-500" />
                  <span className="font-semibold">{t("roomDetail.estimatedBillCalc")}</span>
                  <span className="text-xs text-slate-400">
                    ({unitsUsed} u)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                    Rs. {estimatedTotal.toFixed(2)}
                  </span>
                  <span className="text-[11px] text-sky-500 underline">{t("roomDetail.breakdown")}</span>
                </div>
              </summary>
              <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1.5 text-xs">
                <div>
                  <span className="text-slate-500">{t("roomDetail.rentCol")}:</span>{" "}
                  <span className="font-semibold">Rs. {estimatedRent}</span>
                </div>
                <div>
                  <span className="text-slate-500">{t("dashboard.electricity")}:</span>{" "}
                  <span className="font-semibold text-sky-600 dark:text-sky-400">
                    Rs. {estimatedElectricity.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">{t("roomDetail.waterCol")}:</span>{" "}
                  <span className="font-semibold">Rs. {estimatedWater}</span>
                </div>
                <div>
                  <span className="text-slate-500">{t("roomDetail.wasteCol")}:</span>{" "}
                  <span className="font-semibold">Rs. {estimatedWaste}</span>
                </div>
                <div>
                  <span className="text-slate-500">{t("dashboard.internet")}:</span>{" "}
                  <span className="font-semibold">Rs. {estimatedInternet}</span>
                </div>
                <div>
                  <span className="text-slate-500">{t("roomDetail.unitsUsed")}:</span>{" "}
                  <span className="font-semibold">{unitsUsed}</span>
                </div>
                {estimatedExtraCharges.map((item, idx) => (
                  <div key={idx} className="col-span-2 text-amber-600 dark:text-amber-400 font-medium">
                    + {item.label?.trim() || t("roomDetail.extraCost")}: Rs. {(parseFloat(item.amount) || 0).toFixed(2)}
                  </div>
                ))}
              </div>
            </details>

            {/* Optional Toggles (Compact 1-line triggers) */}
            <div className="space-y-2">
              {/* Meter Reset Toggle */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
                <label className="flex items-center justify-between cursor-pointer text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <RotateCcw className="h-3.5 w-3.5 text-amber-500" />
                    {t("roomDetail.meterReset")}
                  </span>
                  <input
                    type="checkbox"
                    checked={addBillForm.is_meter_reset}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setAddBillForm({
                        ...addBillForm,
                        is_meter_reset: checked,
                        previous_units: checked ? "0" : String(nextPreviousUnits),
                        old_meter_reading: checked ? String(nextPreviousUnits) : "",
                        additional_units: "0",
                        meter_reset_reason: checked
                          ? addBillForm.meter_reset_reason || "Meter damaged and replaced with new meter"
                          : "",
                      });
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-amber-600 cursor-pointer"
                  />
                </label>

                {addBillForm.is_meter_reset && (
                  <div className="mt-3 space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-2.5 text-xs">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <Label className="text-xs">{t("roomDetail.newMeterStart")}</Label>
                        <Input
                          type="number"
                          min="0"
                          value={addBillForm.previous_units}
                          onChange={(e) => setAddBillForm({ ...addBillForm, previous_units: e.target.value })}
                          className="mt-1"
                          required
                        />
                      </div>
                      <div>
                        <Label className="text-xs">{t("roomDetail.oldMeterReading")}</Label>
                        <Input
                          type="number"
                          min={nextPreviousUnits}
                          value={addBillForm.old_meter_reading}
                          onChange={(e) => {
                            const oldVal = e.target.value;
                            const oldNum = parseInt(oldVal);
                            const addUnits = !isNaN(oldNum) && oldNum >= nextPreviousUnits ? oldNum - nextPreviousUnits : 0;
                            setAddBillForm({
                              ...addBillForm,
                              old_meter_reading: oldVal,
                              additional_units: String(addUnits),
                            });
                          }}
                          placeholder={String(nextPreviousUnits)}
                          className="mt-1"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <Label className="text-xs">{t("roomDetail.additionalUnits")}</Label>
                        <Input
                          type="number"
                          min="0"
                          value={addBillForm.additional_units}
                          onChange={(e) => setAddBillForm({ ...addBillForm, additional_units: e.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">{t("roomDetail.reasonForMeterReset")}</Label>
                        <Input
                          value={addBillForm.meter_reset_reason}
                          onChange={(e) => setAddBillForm({ ...addBillForm, meter_reset_reason: e.target.value })}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Extra Cost Toggle */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
                <label className="flex items-center justify-between cursor-pointer text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <Plus className="h-3.5 w-3.5 text-sky-500" />
                    {t("roomDetail.extraCost")}
                  </span>
                  <input
                    type="checkbox"
                    checked={addBillForm.has_extra_cost}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setAddBillForm({
                        ...addBillForm,
                        has_extra_cost: checked,
                        extra_charges: checked
                          ? addBillForm.extra_charges.length > 0
                            ? addBillForm.extra_charges
                            : [{ label: "", amount: "" }]
                          : [],
                      });
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600 cursor-pointer"
                  />
                </label>

                {addBillForm.has_extra_cost && (
                  <div className="mt-3 space-y-2 border-t border-slate-200 dark:border-slate-800 pt-2.5">
                    {addBillForm.extra_charges.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_110px_auto] gap-2 items-center">
                        <Input
                          value={item.label}
                          onChange={(e) => {
                            const updated = [...addBillForm.extra_charges];
                            updated[idx] = { ...updated[idx], label: e.target.value };
                            setAddBillForm({ ...addBillForm, extra_charges: updated });
                          }}
                          placeholder={t("roomDetail.extraCostLabelPlaceholder")}
                        />
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.amount}
                          onChange={(e) => {
                            const updated = [...addBillForm.extra_charges];
                            updated[idx] = { ...updated[idx], amount: e.target.value };
                            setAddBillForm({ ...addBillForm, extra_charges: updated });
                          }}
                          placeholder="0"
                          required
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            const updated = addBillForm.extra_charges.filter((_, i) => i !== idx);
                            setAddBillForm({
                              ...addBillForm,
                              has_extra_cost: updated.length > 0,
                              extra_charges: updated,
                            });
                          }}
                          className="text-slate-400 hover:text-rose-600 h-9 w-9"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setAddBillForm({
                          ...addBillForm,
                          extra_charges: [...addBillForm.extra_charges, { label: "", amount: "" }],
                        })
                      }
                      className="w-full border-dashed"
                    >
                      <Plus className="mr-1.5 h-3.5 w-3.5" />
                      {t("roomDetail.addAnotherCost")}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="bill-remarks">{t("roomDetail.noteOptional")}</Label>
              <Input
                id="bill-remarks"
                value={addBillForm.remarks}
                onChange={(e) => setAddBillForm({ ...addBillForm, remarks: e.target.value })}
                placeholder={t("roomDetail.remarksOptional")}
                className="mt-1.5"
              />
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {t("meterPhoto.label")}
                  </Label>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t("meterPhoto.hint")}
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-700 shadow-xs transition hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-950 dark:text-sky-300 dark:hover:bg-sky-950/60">
                  <Camera className="h-3.5 w-3.5" />
                  <span>{billMeterPhoto ? t("meterPhoto.change") : t("meterPhoto.attach")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleBillMeterPhotoChange(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              {billMeterPhotoPreview && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={billMeterPhotoPreview}
                    alt={t("meterPhoto.label")}
                    className="h-14 w-14 rounded-md object-cover border border-slate-200 dark:border-slate-800"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      {billMeterPhoto?.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {billMeterPhoto ? `${Math.max(1, Math.round(billMeterPhoto.size / 1024))} KB` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearBillMeterPhoto}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    {t("meterPhoto.remove")}
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Button type="button" variant="outline" onClick={() => setIsAddBillOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={createBillMutation.isPending || !isUnitValid}>
                {createBillMutation.isPending ? t("roomDetail.creating") : t("roomDetail.createBill")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3) Send Pending Bills Modal (Full Django Template Parity) */}
      <Dialog open={isPendingEmailModalOpen} onOpenChange={setIsPendingEmailModalOpen}>
        <DialogContent className="max-w-3xl rounded-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("roomDetail.sendPendingNoticeTitle")}</DialogTitle>
            <p className="text-xs text-slate-500">
              {t("roomDetail.sendPendingNoticeDesc")}
            </p>
          </DialogHeader>

          {isLoadingPendingPreview ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Metric Highlights */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="font-semibold uppercase text-slate-500">{t("roomDetail.tenant")}</p>
                  <p className="mt-1 font-bold text-slate-900 text-sm">{pendingPreview?.tenant?.name || tenant?.name}</p>
                  <p className="text-slate-500 truncate">{pendingPreview?.tenant?.email || tenant?.email || (locale === "ne" ? "इमेल छैन" : "No email")}</p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="font-semibold uppercase text-amber-700">{t("roomDetail.pendingBills")}</p>
                  <p className="mt-1 font-extrabold text-amber-900 text-base">{pendingPreview?.pending_count || 0}</p>
                  <p className="text-amber-600">{t("roomDetail.unpaidPartialBills")}</p>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                  <p className="font-semibold uppercase text-rose-700">{t("roomDetail.currentPending")}</p>
                  <p className="mt-1 font-extrabold text-rose-900 text-base tabular-nums">{formatCurrency(pendingPreview?.current_pending_amount || 0)}</p>
                  <p className="text-rose-600">{t("roomDetail.fromBillRows")}</p>
                </div>
                <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3">
                  <p className="font-semibold uppercase text-emerald-700">{t("roomDetail.totalPayableNow")}</p>
                  <p className="mt-1 font-extrabold text-emerald-900 text-lg tabular-nums">{formatCurrency(pendingPreview?.total_amount_to_be_paid || 0)}</p>
                  <p className="text-emerald-700 font-medium">{t("roomDetail.currentPlusPreviousDue")}</p>
                </div>
              </div>

              {/* Simple Calculation Explanation Box */}
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs space-y-2">
                <p className="font-bold uppercase tracking-wide text-amber-900">
                  {t("roomDetail.howTotalCalculated")}
                </p>
                <div className="flex justify-between items-center text-slate-700">
                  <span>{t("roomDetail.step1Pending")}</span>
                  <span className="font-bold text-rose-700 tabular-nums">{formatCurrency(pendingPreview?.current_pending_amount || 0)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span>{t("roomDetail.step2PreviousDue")}</span>
                  <span className="font-bold text-rose-700 tabular-nums">{formatCurrency(pendingPreview?.previous_due || 0)}</span>
                </div>
                <div className="border-t border-amber-300 pt-1.5 flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-900">{t("roomDetail.totalPayableStep")}</span>
                  <span className="font-extrabold text-emerald-800 text-base tabular-nums">{formatCurrency(pendingPreview?.total_amount_to_be_paid || 0)}</span>
                </div>
              </div>

              {pendingPreview?.payment_qr_url && (
                <div className="flex items-center gap-3 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900">
                  <img
                    src={getMediaUrl(pendingPreview.payment_qr_url)}
                    alt="Payment QR"
                    className="h-12 w-12 shrink-0 rounded-md border border-sky-200 bg-white object-contain p-0.5"
                  />
                  <div className="flex items-center gap-1.5 font-medium">
                    <QrCode className="h-4 w-4 shrink-0 text-sky-600" />
                    <span>{t("roomDetail.paymentQrAttached")}</span>
                  </div>
                </div>
              )}

              {/* Included Rooms Table */}
              {pendingPreview?.room_summaries && pendingPreview.room_summaries.length > 0 && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3">
                  <p className="text-xs font-semibold text-blue-900 mb-2">{t("roomDetail.roomsIncluded")}</p>
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-blue-200 text-blue-800">
                        <th className="py-1">{t("rooms.room")}</th>
                        <th className="py-1">{t("roomDetail.house")}</th>
                        <th className="py-1 text-center">{t("roomDetail.pendingBillsCol")}</th>
                        <th className="py-1 text-right">{t("roomDetail.dueCol")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingPreview.room_summaries.map((rs: any) => (
                        <tr key={rs.room_id} className="border-b border-blue-100">
                          <td className="py-1 font-semibold text-slate-800">{rs.room_name}</td>
                          <td className="py-1 text-slate-600">{rs.house_name}</td>
                          <td className="py-1 text-center text-slate-700">{rs.count}</td>
                          <td className="py-1 text-right font-bold text-rose-700">Rs. {rs.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Language Switcher */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-700">{t("roomDetail.messageLanguage")}</p>
                  <p className="text-[11px] text-slate-500">{t("roomDetail.switchUpdatesDefault")}</p>
                </div>
                <div className="inline-flex rounded-md border border-slate-300 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setPendingEmailLang("en")}
                    className={`px-3 py-1 text-xs font-semibold rounded ${pendingEmailLang === "en" ? "bg-sky-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingEmailLang("ne")}
                    className={`px-3 py-1 text-xs font-semibold rounded ${pendingEmailLang === "ne" ? "bg-sky-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                  >
                    नेपाली
                  </button>
                </div>
              </div>

              {/* Email Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendPendingMutation.mutate({
                    subject: pendingEmailSubject,
                    custom_message: pendingEmailMessage,
                  });
                }}
                className="space-y-3"
              >
                <div>
                  <Label>{t("roomDetail.emailSubject")}</Label>
                  <Input
                    value={pendingEmailSubject}
                    onChange={(e) => setPendingEmailSubject(e.target.value)}
                    required
                    className="mt-1 text-sm font-medium"
                  />
                </div>
                <div>
                  <Label>{locale === "ne" ? "इमेल सन्देश" : "Email Message"}</Label>
                  <textarea
                    rows={10}
                    value={pendingEmailMessage}
                    onChange={(e) => setPendingEmailMessage(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="sticky bottom-0 bg-white z-10 pt-3 border-t border-slate-100 flex flex-wrap justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsPendingEmailModalOpen(false)}>
                    {t("common.cancel")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleSendPendingMessaging("whatsapp")}
                    disabled={isSendingPendingMessaging}
                    className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                  >
                    <Share2 className="h-4 w-4 mr-1.5" />
                    {t("sendBill.sendNoticeWhatsApp")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleSendPendingMessaging("viber")}
                    disabled={isSendingPendingMessaging}
                    className="border-violet-300 text-violet-700 hover:bg-violet-50"
                  >
                    <MessageCircle className="h-4 w-4 mr-1.5" />
                    {t("sendBill.sendNoticeViber")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => sendPendingSmsMutation.mutate()}
                    disabled={sendPendingSmsMutation.isPending || !tenant?.contact}
                    className="border-sky-300 text-sky-700 hover:bg-sky-50"
                  >
                    <MessageSquare className="h-4 w-4 mr-1.5" />
                    {sendPendingSmsMutation.isPending ? t("roomDetail.sendingSms") : t("roomDetail.sendSmsNotice")}
                  </Button>
                  <Button
                    type="submit"
                    disabled={sendPendingMutation.isPending || !tenant?.email}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Mail className="h-4 w-4 mr-1.5" />
                    {sendPendingMutation.isPending ? t("roomDetail.sendingNotice") : `${t("roomDetail.sendNotice")} (${t("sendBill.defaultBadge")})`}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 4) Room Email History Modal */}
      <Dialog open={isEmailHistoryOpen} onOpenChange={setIsEmailHistoryOpen}>
        <DialogContent className="max-w-3xl rounded-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>{t("roomDetail.emailHistoryForRoom")} {room?.room_name || `Room ${room?.room_number}`}</DialogTitle>
                <p className="text-xs text-slate-500">{t("roomDetail.emailHistoryDesc")}</p>
              </div>
              <Link
                href="/emails"
                className="text-xs font-semibold text-sky-600 hover:underline"
              >
                {t("roomDetail.viewAllEmails")}
              </Link>
            </div>
          </DialogHeader>

          {isLoadingEmails ? (
            <div className="py-10 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400 mx-auto" />
            </div>
          ) : (
            <div className="space-y-3">
              {((roomEmails?.items || roomEmails) as any[])?.length > 0 ? (
                <>
                  {/* Mobile Email List */}
                  <div className="space-y-2.5 sm:hidden">
                    {((roomEmails?.items || roomEmails) as any[]).map((email: any) => (
                      <div key={email.id} className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${email.email_type === "pending" ? "bg-amber-100 text-amber-800" : "bg-sky-100 text-sky-800"}`}>
                              {email.email_type === "pending" ? (locale === "ne" ? "बाँकी सूचना" : "Pending notice") : (locale === "ne" ? "मासिक बिल" : "Single bill")}
                            </span>
                            <p className="mt-1 font-semibold text-slate-900 line-clamp-2">{email.subject}</p>
                          </div>
                          <button
                            onClick={() => deleteEmailMutation.mutate(email.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title={t("emails.deleteLog")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2 flex flex-col gap-0.5 border-t border-slate-200/60 pt-1.5 text-xs text-slate-600">
                          <span className="truncate">To: {email.recipient_name} ({email.recipient_email})</span>
                          <span>{formatDateTime(email.sent_at)}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase font-semibold">
                        <tr>
                          <th className="px-3 py-2">{t("emails.sentAt")}</th>
                          <th className="px-3 py-2">{t("emails.type")}</th>
                          <th className="px-3 py-2">{t("emails.recipient")}</th>
                          <th className="px-3 py-2">{t("emails.subject")}</th>
                          <th className="px-3 py-2 text-right">{t("common.action")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {((roomEmails?.items || roomEmails) as any[]).map((email: any) => (
                          <tr key={email.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5 text-slate-600">{formatDateTime(email.sent_at)}</td>
                            <td className="px-3 py-2.5">
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${email.email_type === "pending" ? "bg-amber-100 text-amber-800" : "bg-sky-100 text-sky-800"}`}>
                                {email.email_type === "pending" ? (locale === "ne" ? "बाँकी सूचना" : "Pending notice") : (locale === "ne" ? "मासिक बिल" : "Single bill")}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-slate-700">
                              <span className="font-semibold">{email.recipient_name}</span>
                              <br />
                              <span className="text-xs text-slate-600">{email.recipient_email}</span>
                            </td>
                            <td className="px-3 py-2.5 max-w-xs truncate font-medium text-slate-800">{email.subject}</td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                onClick={() => deleteEmailMutation.mutate(email.id)}
                                className="rounded p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                title={t("emails.deleteLog")}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center text-sm text-slate-500">
                  <Mail className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  {t("roomDetail.noSentEmailsRoom")}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 5) Edit Tenant Modal (Full 12 Fields) */}
      <Dialog open={isTenantModalOpen} onOpenChange={setIsTenantModalOpen}>
        <DialogContent className="max-w-xl rounded-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tenant ? t("roomDetail.editTenantTitle") : t("roomDetail.assignTenantTitle")}</DialogTitle>
            <p className="text-xs text-slate-500">{tenant ? t("roomDetail.tenantSubtitle") : t("roomDetail.noTenantSubtitle")}</p>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTenantMutation.mutate(tenantForm);
            }}
            className="space-y-4"
          >
            {/* Section 1: Personal info */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t("roomDetail.personalInformation")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>{t("roomDetail.fullName")}</Label>
                  <Input
                    value={tenantForm.name}
                    onChange={(e) => setTenantForm({ ...tenantForm, name: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.contactNumber")}</Label>
                  <Input
                    value={tenantForm.contact}
                    onChange={(e) => setTenantForm({ ...tenantForm, contact: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.emailOptional")}</Label>
                  <Input
                    type="email"
                    value={tenantForm.email}
                    onChange={(e) => setTenantForm({ ...tenantForm, email: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.clientCodeOptional")}</Label>
                  <Input
                    value={tenantForm.client_code}
                    onChange={(e) => setTenantForm({ ...tenantForm, client_code: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Lease details */}
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t("roomDetail.leaseDetails")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>{t("roomDetail.moveInDate")} *</Label>
                  <Input
                    type="date"
                    value={tenantForm.move_in_date}
                    onChange={(e) => setTenantForm({ ...tenantForm, move_in_date: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.openingBalanceField")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tenantForm.opening_balance}
                    onChange={(e) => setTenantForm({ ...tenantForm, opening_balance: e.target.value })}
                    className="mt-1"
                  />
                  <p className="mt-1 text-xs text-slate-600">{t("roomDetail.owedBeforeFirst")}</p>
                </div>
                <div>
                  <Label>{t("moveOut.securityDeposit")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tenantForm.security_deposit}
                    onChange={(e) => setTenantForm({ ...tenantForm, security_deposit: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Service Charges & Initial meter */}
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t("roomDetail.serviceChargesRates")}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <Label>{t("roomDetail.rentPrice")} *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tenantForm.rent_price}
                    onChange={(e) => setTenantForm({ ...tenantForm, rent_price: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.electricityPricePerUnit")} *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tenantForm.electricity_price_per_unit}
                    onChange={(e) => setTenantForm({ ...tenantForm, electricity_price_per_unit: e.target.value })}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.waterPrice")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tenantForm.water_price}
                    onChange={(e) => setTenantForm({ ...tenantForm, water_price: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.wastePrice")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tenantForm.waste_price}
                    onChange={(e) => setTenantForm({ ...tenantForm, waste_price: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.internetPrice")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={tenantForm.internet_price}
                    onChange={(e) => setTenantForm({ ...tenantForm, internet_price: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>{t("roomDetail.initialUnit")}</Label>
                  <Input
                    type="number"
                    value={tenantForm.initial_unit}
                    onChange={(e) => setTenantForm({ ...tenantForm, initial_unit: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsTenantModalOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={saveTenantMutation.isPending}>
                {saveTenantMutation.isPending ? t("common.saving") : t("common.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Bill Modal */}
      <Dialog open={!!viewingBill} onOpenChange={() => setViewingBill(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>{t("roomDetail.billDetails")} - {viewingBill?.billing_month}</DialogTitle>
          </DialogHeader>
          {viewingBill && (
            <div className="space-y-3">
              {viewingBill.is_meter_reset && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-sm text-amber-950">
                    <RotateCcw className="h-4 w-4 text-amber-600" />
                    <span>{t("roomDetail.meterResetNoticeTitle")}</span>
                  </div>
                  <p className="mt-1 text-amber-800">
                    {t("roomDetail.meterResetNoticeDesc")}
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 font-medium">
                    {viewingBill.old_meter_reading != null && (
                      <div className="rounded-lg bg-white p-2 border border-amber-200">
                        <span className="block text-[11px] text-amber-700">{t("roomDetail.damagedMeterFinal")}</span>
                        <span className="font-bold text-slate-900">{viewingBill.old_meter_reading}</span>
                      </div>
                    )}
                    <div className="rounded-lg bg-white p-2 border border-amber-200">
                      <span className="block text-[11px] text-amber-700">{t("roomDetail.newMeterStart")}</span>
                      <span className="font-bold text-slate-900">{viewingBill.previous_units}</span>
                    </div>
                    <div className="rounded-lg bg-white p-2 border border-amber-200">
                      <span className="block text-[11px] text-amber-700">{t("roomDetail.newMeterCurrent")}</span>
                      <span className="font-bold text-slate-900">{viewingBill.current_units}</span>
                    </div>
                    {Number(viewingBill.additional_units) > 0 && (
                      <div className="rounded-lg bg-white p-2 border border-amber-200">
                        <span className="block text-[11px] text-amber-700">{t("roomDetail.oldMeterUnits")}</span>
                        <span className="font-bold text-slate-900">+{viewingBill.additional_units}</span>
                      </div>
                    )}
                  </div>
                  {viewingBill.meter_reset_reason && (
                    <p className="mt-2 text-amber-800">
                      <strong>{t("roomDetail.reasonRemarks")}</strong> {viewingBill.meter_reset_reason}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">{t("roomDetail.units")}</p>
                  <p className="font-semibold">
                    {viewingBill.previous_units} → {viewingBill.current_units}
                    {viewingBill.is_meter_reset && Number(viewingBill.additional_units) > 0
                      ? ` (+${viewingBill.additional_units} ${t("roomDetail.oldMeterUnits")}) = ${(Number(viewingBill.current_units) - Number(viewingBill.previous_units)) + Number(viewingBill.additional_units)} ${t("roomDetail.units")}`
                      : ` = ${Number(viewingBill.current_units) - Number(viewingBill.previous_units)} ${t("roomDetail.units")}`}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">{t("common.status")}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <select
                      value={viewingBill.status}
                      disabled={updateBillMutation.isPending}
                      onChange={(e) => {
                        const newStat = e.target.value as "Paid" | "Unpaid" | "Partially Paid";
                        promptStatusChange(viewingBill, newStat);
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold border cursor-pointer ${
                        viewingBill.status === "Paid"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                          : viewingBill.status === "Partially Paid"
                          ? "bg-amber-50 text-amber-700 border-amber-300"
                          : "bg-red-50 text-red-700 border-red-300"
                      }`}
                    >
                      <option value="Paid">✓ {t("dashboard.paid")}</option>
                      <option value="Partially Paid">⏳ {t("dashboard.partiallyPaid")}</option>
                      <option value="Unpaid">✕ {t("dashboard.unpaid")}</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-lg bg-sky-50 p-3">
                  <p className="text-xs uppercase text-sky-700">{t("dashboard.electricity")}</p>
                  <p className="font-bold text-sky-700">Rs. {viewingBill.electricity}</p>
                </div>
                <div className="rounded-lg bg-orange-50 p-3">
                  <p className="text-xs uppercase text-orange-700">{t("roomDetail.rentCol")}</p>
                  <p className="font-bold text-orange-700">Rs. {viewingBill.rent}</p>
                </div>
                <div className="rounded-lg bg-cyan-50 p-3">
                  <p className="text-xs uppercase text-cyan-700">{t("roomDetail.waterCol")}</p>
                  <p className="font-bold text-cyan-700">Rs. {viewingBill.water}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">{t("roomDetail.wasteCol")}</p>
                  <p className="font-bold">Rs. {viewingBill.waste}</p>
                </div>
                <div className="rounded-lg bg-purple-50 p-3">
                  <p className="text-xs uppercase text-purple-700">{t("dashboard.internet")}</p>
                  <p className="font-bold text-purple-700">Rs. {viewingBill.internet}</p>
                </div>
                {Array.isArray(viewingBill.extra_charges) && viewingBill.extra_charges.length > 0 ? (
                  viewingBill.extra_charges.map((item: any, idx: number) => (
                    <div key={idx} className="rounded-lg bg-amber-50 p-3">
                      <p className="text-xs uppercase text-amber-700">{item.label || t("roomDetail.extraCost")}</p>
                      <p className="font-bold text-amber-700">Rs. {item.amount}</p>
                    </div>
                  ))
                ) : (
                  Number(viewingBill.extra_charge) > 0 && (
                    <div className="rounded-lg bg-amber-50 p-3">
                      <p className="text-xs uppercase text-amber-700">{viewingBill.extra_charge_label || t("roomDetail.extraCost")}</p>
                      <p className="font-bold text-amber-700">Rs. {viewingBill.extra_charge}</p>
                    </div>
                  )
                )}
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">{t("roomDetail.paymentDate")}</p>
                  <p className="font-semibold">{viewingBill.payment_received_date || "-"}</p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <span className="text-sm font-semibold text-slate-700">{t("dashboard.billed")}</span>
                <span className="text-lg font-bold text-slate-900">Rs. {viewingBill.total}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <span className="text-sm font-semibold text-emerald-700">{t("roomDetail.paidCol")}</span>
                <span className="text-lg font-bold text-emerald-700">Rs. {viewingBill.total_paid}</span>
              </div>
              {viewingBill.remarks && (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs uppercase text-slate-500">{t("roomDetail.remarks")}</p>
                  <p className="text-sm">{viewingBill.remarks}</p>
                </div>
              )}
              {viewingBill.meter_photo && (
                <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 p-3 dark:border-sky-900/50 dark:bg-sky-950/30">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-200">
                      <Camera className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                      {t("meterPhoto.modalTitle")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewMeterPhoto({
                          url: getMediaUrl(viewingBill.meter_photo),
                          title: `${viewingBill.billing_month} — ${t("meterPhoto.modalTitle")}`,
                        })
                      }
                      className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-300 cursor-pointer"
                    >
                      {t("meterPhoto.viewProof")}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewMeterPhoto({
                        url: getMediaUrl(viewingBill.meter_photo),
                        title: `${viewingBill.billing_month} — ${t("meterPhoto.modalTitle")}`,
                      })
                    }
                    className="block w-full overflow-hidden rounded-lg border border-sky-200 bg-white dark:border-sky-800 dark:bg-slate-900 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getMediaUrl(viewingBill.meter_photo)}
                      alt={t("meterPhoto.modalTitle")}
                      className="max-h-48 w-full object-contain"
                    />
                  </button>
                </div>
              )}
              <div className="sticky bottom-0 bg-white z-10 pt-3 border-t border-slate-100 flex gap-2">
                <Button variant="outline" onClick={() => { openEditBill(viewingBill); }} className="flex-1">
                  <Pencil className="mr-2 h-4 w-4" />{t("roomDetail.editBill")}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSendingBill(viewingBill);
                    setViewingBill(null);
                  }}
                  disabled={sendSingleBillMutation.isPending}
                  className="flex-1"
                >
                  <Send className="mr-2 h-4 w-4" />{t("roomDetail.sendBillAction")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Bill Modal */}
      <Dialog open={!!editingBill} onOpenChange={() => setEditingBill(null)}>
        <DialogContent className="max-w-xl rounded-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("roomDetail.editBillTitle")} - {editingBill?.billing_month}</DialogTitle>
            <p className="text-xs text-slate-500">
              {t("roomDetail.editBillDesc")}
            </p>
          </DialogHeader>
          <form onSubmit={handleEditBillSubmit} className="space-y-4">
            {/* Meter Reset / Damage Toggle */}
            <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 shadow-2xs">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-start gap-2.5">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <span className="text-sm font-bold text-amber-950">{t("roomDetail.meterDamagedToggle")}</span>
                    <p className="text-xs text-amber-700">
                      {t("roomDetail.meterDamagedToggleDesc")}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={editForm.is_meter_reset}
                  onChange={(e) => setEditForm({ ...editForm, is_meter_reset: e.target.checked })}
                  className="h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500 cursor-pointer ml-2"
                />
              </label>

              {editForm.is_meter_reset && (
                <div className="mt-3 space-y-3 border-t border-amber-200 pt-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <Label className="text-amber-950 font-semibold">{t("roomDetail.damagedMeterFinalOptional")}</Label>
                      <Input
                        type="number"
                        value={editForm.old_meter_reading}
                        onChange={(e) => setEditForm({ ...editForm, old_meter_reading: e.target.value })}
                        placeholder="Final reading"
                        className="mt-1 bg-white border-amber-300"
                      />
                    </div>
                    <div>
                      <Label className="text-amber-950 font-semibold">{t("roomDetail.additionalUnitsDamaged")}</Label>
                      <Input
                        type="number"
                        value={editForm.additional_units}
                        onChange={(e) => setEditForm({ ...editForm, additional_units: e.target.value })}
                        className="mt-1 bg-white border-amber-300"
                      />
                    </div>
                    <div>
                      <Label className="text-amber-950 font-semibold">{t("roomDetail.reasonForMeterReset")}</Label>
                      <Input
                        value={editForm.meter_reset_reason}
                        onChange={(e) => setEditForm({ ...editForm, meter_reset_reason: e.target.value })}
                        placeholder="e.g. Meter damaged"
                        className="mt-1 bg-white border-amber-300"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Section 1: Month and units */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t("roomDetail.billingAndUnits")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>{t("roomDetail.billingMonth")} *</Label>
                  <Input value={editForm.billing_month} onChange={(e) => setEditForm({ ...editForm, billing_month: e.target.value })} required className="mt-1" />
                </div>
                <div>
                  <Label>{editForm.is_meter_reset ? t("roomDetail.newMeterStart") : t("roomDetail.previousElectricityUnits")}</Label>
                  <Input type="number" value={editForm.previous_units} onChange={(e) => setEditForm({ ...editForm, previous_units: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>{editForm.is_meter_reset ? t("roomDetail.newMeterCurrent") : t("roomDetail.currentElectricityUnits")}</Label>
                  <Input type="number" value={editForm.current_units} onChange={(e) => setEditForm({ ...editForm, current_units: e.target.value })} className="mt-1" />
                </div>
              </div>
            </div>

            {/* Section 2: Component Breakdown */}
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t("roomDetail.costBreakdown")}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <Label>{t("dashboard.electricity")} (Rs.)</Label>
                  <Input type="number" step="0.01" value={editForm.electricity} onChange={(e) => setEditForm({ ...editForm, electricity: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>{t("roomDetail.rentCol")} (Rs.)</Label>
                  <Input type="number" step="0.01" value={editForm.rent} onChange={(e) => setEditForm({ ...editForm, rent: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>{t("roomDetail.waterCol")} (Rs.)</Label>
                  <Input type="number" step="0.01" value={editForm.water} onChange={(e) => setEditForm({ ...editForm, water: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>{t("roomDetail.wasteCol")} (Rs.)</Label>
                  <Input type="number" step="0.01" value={editForm.waste} onChange={(e) => setEditForm({ ...editForm, waste: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>{t("dashboard.internet")} (Rs.)</Label>
                  <Input type="number" step="0.01" value={editForm.internet} onChange={(e) => setEditForm({ ...editForm, internet: e.target.value })} className="mt-1" />
                </div>
                <div className="rounded-lg bg-slate-50 p-2 border border-slate-200 flex flex-col justify-center">
                  <span className="text-[11px] font-semibold text-slate-500">{t("roomDetail.calculatedTotal")}</span>
                  <span className="font-display text-sm font-bold text-slate-900">
                    Rs. {(
                      (parseFloat(editForm.electricity) || 0) +
                      (parseFloat(editForm.rent) || 0) +
                      (parseFloat(editForm.water) || 0) +
                      (parseFloat(editForm.waste) || 0) +
                      (parseFloat(editForm.internet) || 0) +
                      editForm.extra_charges.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
                    ).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Extra Custom Costs in Edit Modal */}
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">{t("roomDetail.extraCost")}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setEditForm({
                        ...editForm,
                        extra_charges: [...editForm.extra_charges, { label: "", amount: "" }],
                      })
                    }
                    className="h-7 text-xs"
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    {t("roomDetail.addAnotherCost")}
                  </Button>
                </div>
                {editForm.extra_charges.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_120px_auto] gap-2 items-center">
                    <Input
                      value={item.label}
                      onChange={(e) => {
                        const updated = [...editForm.extra_charges];
                        updated[idx] = { ...updated[idx], label: e.target.value };
                        setEditForm({ ...editForm, extra_charges: updated });
                      }}
                      placeholder={t("roomDetail.extraCostLabelPlaceholder")}
                      className="bg-white h-8 text-xs"
                    />
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.amount}
                      onChange={(e) => {
                        const updated = [...editForm.extra_charges];
                        updated[idx] = { ...updated[idx], amount: e.target.value };
                        setEditForm({ ...editForm, extra_charges: updated });
                      }}
                      placeholder="0.00"
                      className="bg-white h-8 text-xs"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditForm({
                          ...editForm,
                          extra_charges: editForm.extra_charges.filter((_, i) => i !== idx),
                        });
                      }}
                      className="h-8 w-8 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: Payment Status & Settlement */}
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t("roomDetail.paymentStatusSettlement")}</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("common.status")} *</Label>
                  <select
                    value={editForm.status}
                    onChange={(e) => {
                      const newStatus = e.target.value as "Paid" | "Unpaid" | "Partially Paid";
                      const currentTotal = (
                        (parseFloat(editForm.electricity) || 0) +
                        (parseFloat(editForm.rent) || 0) +
                        (parseFloat(editForm.water) || 0) +
                        (parseFloat(editForm.waste) || 0) +
                        (parseFloat(editForm.internet) || 0) +
                        editForm.extra_charges.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
                      );
                      if (newStatus === "Paid") {
                        setEditForm({
                          ...editForm,
                          status: newStatus,
                          total_paid: String(currentTotal || editingBill?.total || 0),
                          payment_received_date: editForm.payment_received_date || new Date().toISOString().slice(0, 10),
                        });
                      } else if (newStatus === "Unpaid") {
                        setEditForm({
                          ...editForm,
                          status: newStatus,
                          total_paid: "0",
                        });
                      } else {
                        setEditForm({ ...editForm, status: newStatus });
                      }
                    }}
                    className={`mt-1 flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 ${
                      editForm.status === "Paid"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold"
                        : editForm.status === "Partially Paid"
                        ? "bg-amber-50 text-amber-800 border-amber-300 font-semibold"
                        : "bg-red-50 text-red-800 border-red-300 font-semibold"
                    }`}
                  >
                    <option value="Unpaid">{t("dashboard.unpaid")}</option>
                    <option value="Partially Paid">{t("dashboard.partiallyPaid")}</option>
                    <option value="Paid">{t("dashboard.paid")}</option>
                  </select>
                </div>

                <div>
                  <Label>{t("roomDetail.paidAmount")}</Label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Input
                      type="number"
                      step="0.01"
                      value={editForm.total_paid}
                      onChange={(e) => setEditForm({ ...editForm, total_paid: e.target.value })}
                      placeholder="0"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const currentTotal = (
                          (parseFloat(editForm.electricity) || 0) +
                          (parseFloat(editForm.rent) || 0) +
                          (parseFloat(editForm.water) || 0) +
                          (parseFloat(editForm.waste) || 0) +
                          (parseFloat(editForm.internet) || 0) +
                          editForm.extra_charges.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
                        );
                        setEditForm({
                          ...editForm,
                          status: "Paid",
                          total_paid: String(currentTotal || editingBill?.total || 0),
                          payment_received_date: editForm.payment_received_date || todayNepaliDate,
                        });
                      }}
                      className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      title="Set full amount paid"
                    >
                      {t("roomDetail.full")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditForm({
                          ...editForm,
                          status: "Unpaid",
                          total_paid: "0",
                        });
                      }}
                      className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                      title="Set 0 / unpaid"
                    >
                      {t("roomDetail.clear")}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label>{t("roomDetail.paymentReceivedDateBS")}</Label>
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, payment_received_date: todayNepaliDate })}
                      className="text-[11px] font-semibold text-sky-600 hover:text-sky-700 hover:underline"
                    >
                      {t("roomDetail.resetToToday")} ({todayNepaliDate})
                    </button>
                  </div>
                  <Input
                    type="text"
                    value={editForm.payment_received_date}
                    onChange={(e) => setEditForm({ ...editForm, payment_received_date: e.target.value })}
                    placeholder="YYYY-MM-DD (e.g. 2083-05-21)"
                    className="mt-1"
                  />
                  <p className="mt-1 text-xs text-slate-600">{t("roomDetail.autoFilledNepaliDate")}</p>
                </div>

                <div>
                  <Label>{t("roomDetail.remarksReceipt")}</Label>
                  <Input
                    value={editForm.remarks}
                    onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
                    placeholder="Optional remarks (e.g. Cash, eSewa)"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white z-10 pt-3 border-t border-slate-100 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingBill(null)}>{t("common.cancel")}</Button>
              <Button type="submit" disabled={updateBillMutation.isPending}>
                {updateBillMutation.isPending ? t("common.saving") : t("roomDetail.saveChanges")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Bill Modal */}
      <Dialog open={!!deletingBill} onOpenChange={() => setDeletingBill(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>{t("roomDetail.deleteBillTitle")}</DialogTitle>
            <p className="text-sm text-slate-600">
              {locale === "ne"
                ? `के तपाईं "${deletingBill?.billing_month}" को बिल मेटाउन निश्चित हुनुहुन्छ? यो कार्य फिर्ता गर्न सकिँदैन।`
                : `Are you sure you want to delete the bill for "${deletingBill?.billing_month}"? This action cannot be undone.`}
            </p>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-4">
            <Button type="button" variant="outline" onClick={() => setDeletingBill(null)}>{t("common.cancel")}</Button>
            <Button variant="destructive" onClick={() => deletingBill && deleteBillMutation.mutate(deletingBill.id)} disabled={deleteBillMutation.isPending}>
              {deleteBillMutation.isPending ? t("common.deleting") : t("common.delete")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload Document Modal */}
      <Dialog open={isDocModalOpen} onOpenChange={setIsDocModalOpen}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>{t("roomDetail.uploadDocTitle")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              uploadDocMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <Label>{t("roomDetail.docNameLabel")}</Label>
              <Input
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="e.g. Citizenship, Agreement"
                className="mt-1"
              />
            </div>
            <div>
              <Label>{t("roomDetail.selectFile")}</Label>
              <Input
                type="file"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                required
                disabled={uploadDocMutation.isPending}
                className="mt-1"
              />
            </div>
            {uploadDocMutation.isPending && (
              <div className="space-y-1.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-sky-900">
                  <span>
                    {docUploadProgress >= 100
                      ? locale === "ne"
                        ? "Cloudinary मा सेभ हुँदैछ..."
                        : "Saving to Cloudinary..."
                      : t("roomDetail.uploading")}
                  </span>
                  <span className="tabular-nums font-bold">{docUploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-sky-200/80">
                  <div
                    className="h-full rounded-full bg-sky-600 transition-all duration-200 ease-out"
                    style={{ width: `${docUploadProgress}%` }}
                  />
                </div>
              </div>
            )}
            <div className="sticky bottom-0 bg-white z-10 pt-3 border-t border-slate-100 flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={uploadDocMutation.isPending} onClick={() => setIsDocModalOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={uploadDocMutation.isPending || !docFile}>
                {uploadDocMutation.isPending
                  ? `${t("roomDetail.uploading")} (${docUploadProgress}%)`
                  : t("roomDetail.uploadDocument")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Document Preview Modal */}
      <Dialog open={!!previewDoc} onOpenChange={() => setPreviewDoc(null)}>
        <DialogContent className="max-w-3xl rounded-xl p-4 sm:p-6">
          <DialogHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 pr-8 sm:pr-0">
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900">
                {previewDoc?.name || t("roomDetail.documentPreview")}
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-0.5">{t("roomDetail.tenantDocViewer")}</p>
            </div>
            {previewDoc && (
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  download
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  title={t("roomDetail.download")}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t("roomDetail.download")}</span>
                </a>
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                  title={t("roomDetail.openInNewTab")}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{t("roomDetail.fullSize")}</span>
                </a>
              </div>
            )}
          </DialogHeader>
          <div className="mt-4 flex items-center justify-center min-h-[300px] max-h-[75vh] overflow-auto bg-slate-100/60 rounded-xl p-2">
            {previewDoc && (() => {
              const lowerUrl = previewDoc.url.toLowerCase();
              const lowerName = (previewDoc.name || "").toLowerCase();
              const isPdf = Boolean(lowerUrl.match(/\.pdf(\?.*)?$/) || lowerName.endsWith(".pdf"));
              const isImage =
                !isPdf &&
                Boolean(
                  lowerUrl.match(/\.(jpeg|jpg|png|webp|gif|svg|avif)(\?.*)?$/) ||
                    lowerUrl.includes("/image/upload/")
                );
              if (isImage) {
                return (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.name}
                    className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-xs"
                  />
                );
              }
              if (isPdf) {
                return (
                  <iframe
                    src={previewDoc.url}
                    className="w-full h-[70vh] rounded-lg border border-slate-200"
                    title={previewDoc.name}
                  />
                );
              }
              return (
                <div className="text-center p-8">
                  <FileText className="h-16 w-16 text-slate-400 mx-auto mb-3" />
                  <p className="font-semibold text-slate-800">{previewDoc.name}</p>
                  <p className="text-xs text-slate-500 mt-1 mb-4">
                    {t("roomDetail.cannotPreviewBrowser")}
                  </p>
                  <a
                    href={previewDoc.url}
                    download
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                  >
                    <Download className="h-4 w-4" /> {t("roomDetail.downloadFile")}
                  </a>
                </div>
              );
            })()}
          </div>
        </DialogContent>
      </Dialog>

      {/* Bill Status Confirmation Dialog */}
      <Dialog
        open={statusConfirm.isOpen}
        onOpenChange={(open) => !open && setStatusConfirm({ isOpen: false, bill: null, newStatus: "Paid" })}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <DialogTitle>{t("roomDetail.confirmStatusTitle")}</DialogTitle>
                <p className="text-xs text-slate-500 mt-1">
                  {statusConfirm.bill?.month_display || statusConfirm.bill?.month || statusConfirm.bill?.year_month}
                </p>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <p className="text-sm text-slate-600">
              {locale === "ne"
                ? `के तपाईं यो बिलको स्थिति "${statusConfirm.bill?.status}" बाट "${statusConfirm.newStatus}" मा परिवर्तन गर्न निश्चित हुनुहुन्छ?`
                : `Are you sure you want to change this bill's status from "${statusConfirm.bill?.status}" to "${statusConfirm.newStatus}"?`}
            </p>

            {statusConfirm.newStatus === "Paid" && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                <p className="font-semibold">{t("roomDetail.confirmPaidNote")}</p>
                <p className="mt-1">
                  {locale === "ne"
                    ? `कुल रकम: रु ${statusConfirm.bill?.total || statusConfirm.bill?.total_amount || 0}`
                    : `Total amount: Rs. ${statusConfirm.bill?.total || statusConfirm.bill?.total_amount || 0}`}
                </p>
              </div>
            )}

            {statusConfirm.newStatus === "Unpaid" && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                <p className="font-semibold">{t("roomDetail.confirmUnpaidNote")}</p>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                disabled={updateBillMutation.isPending}
                onClick={confirmStatusChange}
                className="flex-1 bg-sky-500 hover:bg-sky-600 text-white"
              >
                {updateBillMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("common.loading")}
                  </span>
                ) : (
                  t("roomDetail.confirmChange")
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatusConfirm({ isOpen: false, bill: null, newStatus: "Paid" })}
                className="flex-1"
              >
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Room Status Confirmation Dialog */}
      <Dialog open={roomStatusConfirmOpen} onOpenChange={setRoomStatusConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <DialogTitle>{t("roomDetail.confirmRoomStatusTitle")}</DialogTitle>
                <p className="text-xs text-slate-500 mt-1">
                  {room?.room_name || `${t("rooms.room")} ${room?.room_number}`}
                </p>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <p className="text-sm text-slate-600">
              {locale === "ne"
                ? `के तपाईं यो कोठाको स्थिति "${room?.is_active ? "सक्रिय" : "निष्क्रिय"}" बाट "${room?.is_active ? "निष्क्रिय" : "सक्रिय"}" मा परिवर्तन गर्न निश्चित हुनुहुन्छ?`
                : `Are you sure you want to change this room's status from "${room?.is_active ? "Active" : "Inactive"}" to "${room?.is_active ? "Inactive" : "Active"}"?`}
            </p>
            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                disabled={toggleRoomStatusMutation.isPending}
                onClick={() => toggleRoomStatusMutation.mutate()}
                className="flex-1 bg-sky-500 hover:bg-sky-600 text-white"
              >
                {toggleRoomStatusMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("common.loading")}
                  </span>
                ) : (
                  t("roomDetail.confirmChange")
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoomStatusConfirmOpen(false)}
                className="flex-1"
              >
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ShareCardDialog
        open={!!sharingBill}
        onOpenChange={(open) => !open && setSharingBill(null)}
        mode="bill"
        bill={sharingBill}
        roomLabel={room?.room_number ? String(room.room_number) : undefined}
        houseLabel={room?.house_name || undefined}
        tenantName={tenant?.full_name || tenant?.name || undefined}
        tenantPhone={tenant?.contact || null}
        portalUrl={getTenantPortalUrl(tenant?.portal_token)}
      />

      <SendBillDialog
        open={!!sendingBill}
        onOpenChange={(open) => !open && setSendingBill(null)}
        bill={sendingBill}
        roomLabel={room?.room_number ? String(room.room_number) : undefined}
        houseLabel={room?.house_name || undefined}
        tenantName={tenant?.full_name || tenant?.name || undefined}
        tenantEmail={tenant?.email || null}
        tenantPhone={tenant?.contact || null}
        portalUrl={getTenantPortalUrl(tenant?.portal_token)}
        isSendingEmail={sendSingleBillMutation.isPending}
        onSendEmail={(paymentId) => sendSingleBillMutation.mutate(paymentId)}
      />

      <MoveOutModal
        open={isMoveOutOpen}
        onOpenChange={setIsMoveOutOpen}
        roomId={roomId}
        tenant={tenant || null}
        todayNepaliDate={todayNepaliDate}
        nextPreviousUnits={nextPreviousUnits}
        onCompleted={() => {
          setShowTenantProfile(false);
          queryClient.invalidateQueries({ queryKey: ["room", roomId] });
          queryClient.invalidateQueries({ queryKey: ["rooms"] });
          queryClient.invalidateQueries({ queryKey: ["houses"] });
          queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          queryClient.invalidateQueries({ queryKey: ["payments"] });
          queryClient.invalidateQueries({ queryKey: ["receipts"] });
        }}
      />

      <Dialog open={!!previewMeterPhoto} onOpenChange={(open) => !open && setPreviewMeterPhoto(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Camera className="h-4 w-4 text-sky-600" />
              <span>{previewMeterPhoto?.title || t("meterPhoto.modalTitle")}</span>
            </DialogTitle>
          </DialogHeader>
          {previewMeterPhoto && (
            <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-950/5 dark:border-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewMeterPhoto.url}
                alt={previewMeterPhoto.title}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Mobile Thumb-Zone Quick Action Dock */}
      {tenant &&
        mobileTab === "bills" &&
        !isAddBillOpen &&
        !isPaymentOpen &&
        !viewingBill &&
        !sharingBill &&
        !sendingBill &&
        !previewMeterPhoto &&
        !isMoveOutOpen &&
        !editingBill &&
        !isTenantModalOpen &&
        !isPendingEmailModalOpen && (
          <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 px-3.5 md:hidden pointer-events-none">
            <div className="pointer-events-auto mx-auto grid max-w-lg grid-cols-2 gap-2 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 backdrop-blur-xl shadow-lg ring-1 ring-black/5">
              <button
                type="button"
                onClick={() => openAddBillModal(false)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 active:scale-[0.98] transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span className="truncate">{t("roomDetail.addNewBill")}</span>
              </button>
              <button
                type="button"
                onClick={openPaymentModal}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-bold text-white shadow-xs hover:bg-sky-700 active:scale-[0.98] transition cursor-pointer"
              >
                <Banknote className="h-4 w-4" />
                <span className="truncate">{t("roomDetail.recordPayment")}</span>
              </button>
            </div>
          </div>
        )}
    </section>
  );
}
