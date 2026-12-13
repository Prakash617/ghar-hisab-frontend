"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { housesApi, roomsApi } from "@/lib/api";
import { useTranslation } from "@/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  DoorOpen,
  Home,
  Building2,
  AlertCircle,
  ArrowRight,
  Search,
  MapPin,
  Phone,
  Pencil,
  Trash2,
  Loader2,
  AlertTriangle,
  Send,
  ClipboardList,
  X,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { toast } from "@/components/ui/toast";
import { BatchReminderModal } from "@/components/notices/batch-reminder-modal";

export default function HousesPage() {
  const { t, locale } = useTranslation();
  const queryClient = useQueryClient();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingHouse, setEditingHouse] = useState<any>(null);
  const [deletingHouse, setDeletingHouse] = useState<any>(null);
  const [statusConfirmHouse, setStatusConfirmHouse] = useState<any>(null);
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [batchHouseId, setBatchHouseId] = useState<string>("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    contact_number: "",
  });

  const { data: houses, isLoading } = useQuery({
    queryKey: ["houses"],
    queryFn: () => housesApi.list(),
  });

  const { data: rooms } = useQuery({
    queryKey: ["rooms"],
    queryFn: () => roomsApi.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => housesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["houses"] });
      setIsAddOpen(false);
      setFormData({ name: "", address: "", contact_number: "" });
      toast.success(locale === "ne" ? "घर सफलतापूर्वक थपियो।" : "House added successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || (locale === "ne" ? "घर थप्न असफल।" : "Failed to create house."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => housesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["houses"] });
      setEditingHouse(null);
      setFormData({ name: "", address: "", contact_number: "" });
      toast.success(locale === "ne" ? "घर अद्यावधिक भयो।" : "House updated successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || (locale === "ne" ? "घर अद्यावधिक गर्न असफल।" : "Failed to update house."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => housesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["houses"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      setDeletingHouse(null);
      toast.success(locale === "ne" ? "घर मेटाइयो।" : "House deleted.");
    },
    onError: (err: any) => {
      toast.error(err?.message || (locale === "ne" ? "घर मेटाउन असफल।" : "Failed to delete house."));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: number) => housesApi.toggleStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["houses"] });
      setStatusConfirmHouse(null);
      toast.success(locale === "ne" ? "घरको स्थिति अद्यावधिक भयो।" : "House status updated.");
    },
    onError: (err: any) => {
      toast.error(err?.message || (locale === "ne" ? "स्थिति परिवर्तन गर्न असफल।" : "Failed to toggle status."));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error(locale === "ne" ? "घरको नाम आवश्यक छ।" : "House name is required.");
      return;
    }
    if (editingHouse) {
      updateMutation.mutate({ id: editingHouse.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const openEdit = (house: any) => {
    setEditingHouse(house);
    setFormData({
      name: house.name || "",
      address: house.address || "",
      contact_number: house.contact_number || "",
    });
  };

  // Compute accurate per-house room counts (prefer live rooms list, fallback to house serializer fields)
  const roomStatsByHouse = useMemo(() => {
    const map = new Map<number, { total: number; occupied: number; vacant: number }>();
    if (Array.isArray(rooms)) {
      for (const r of rooms) {
        const hid = Number(r.house);
        if (!hid) continue;
        const curr = map.get(hid) || { total: 0, occupied: 0, vacant: 0 };
        curr.total += 1;
        if (r.is_occupied) curr.occupied += 1;
        else curr.vacant += 1;
        map.set(hid, curr);
      }
    }
    return map;
  }, [rooms]);

  const enrichedHouses = useMemo(() => {
    return (houses || []).map((house: any) => {
      const stats = roomStatsByHouse.get(Number(house.id));
      const roomCount = stats ? stats.total : Number(house.rooms_count ?? house.room_count ?? 0);
      const occupiedCount = stats ? stats.occupied : Number(house.occupied_count ?? 0);
      const vacantCount = stats ? stats.vacant : Number(house.vacant_count ?? Math.max(0, roomCount - occupiedCount));
      const occupancyPct = roomCount > 0 ? Math.round((occupiedCount / roomCount) * 100) : 0;
      return {
        ...house,
        _roomCount: roomCount,
        _occupiedCount: occupiedCount,
        _vacantCount: vacantCount,
        _occupancyPct: occupancyPct,
      };
    });
  }, [houses, roomStatsByHouse]);

  const activeCount = enrichedHouses.filter((h: any) => Boolean(h.is_active)).length;
  const inactiveCount = enrichedHouses.length - activeCount;

  const filteredHouses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedHouses.filter((house: any) => {
      const matchesSearch =
        !q ||
        (house.name || "").toLowerCase().includes(q) ||
        (house.address || "").toLowerCase().includes(q) ||
        (house.contact_number || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
          ? Boolean(house.is_active)
          : !house.is_active;

      return matchesSearch && matchesStatus;
    });
  }, [enrichedHouses, search, statusFilter]);

  const totalHouses = enrichedHouses.length;
  const totalRooms = enrichedHouses.reduce((acc: number, h: any) => acc + h._roomCount, 0);
  const occupiedRooms = enrichedHouses.reduce((acc: number, h: any) => acc + h._occupiedCount, 0);
  const vacantRooms = enrichedHouses.reduce((acc: number, h: any) => acc + h._vacantCount, 0);
  const portfolioOccupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const hasFilters = Boolean(search.trim()) || statusFilter !== "all";

  return (
    <section className="space-y-5 sm:space-y-6 pb-8">
      {/* Executive Portfolio Header */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800/70 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {locale === "ne" ? "सम्पत्ति पोर्टफोलियो" : "Property Portfolio"}
              </span>
              {totalRooms > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {portfolioOccupancyPct}% {locale === "ne" ? "ओगटिएको" : "Occupied"}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
              {t("houses.title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {t("houses.subtitle")}
            </p>
          </div>

          {/* Responsive Action Bar */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setFormData({ name: "", address: "", contact_number: "" });
                setIsAddOpen(true);
              }}
              className="col-span-2 sm:col-span-1 sm:order-last inline-flex min-h-11 sm:min-h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white shadow-sm shadow-sky-600/20 hover:bg-sky-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 transition-all motion-reduce:transition-none cursor-pointer touch-manipulation"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("houses.addHouse")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBatchHouseId("");
                setIsBatchOpen(true);
              }}
              className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/40 px-3.5 text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 transition-all motion-reduce:transition-none cursor-pointer touch-manipulation"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("batchNotice.buttonLabel")}</span>
            </button>
            <Link
              href="/bulk-billing"
              className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 transition-all motion-reduce:transition-none shadow-2xs touch-manipulation"
            >
              <ClipboardList className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span className="truncate">{t("nav.bulkBilling")}</span>
            </Link>
          </div>
        </div>

        {/* KPI Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 p-3 sm:p-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-2xs shrink-0">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 leading-none tabular-nums">
                {totalHouses}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 font-medium truncate mt-1">
                {t("houses.totalHouses")}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/60 p-3 sm:p-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100/90 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 shrink-0">
              <DoorOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-xl font-bold text-sky-950 dark:text-sky-100 leading-none tabular-nums">
                {totalRooms}
              </div>
              <div className="text-xs text-sky-700 dark:text-sky-300 font-medium truncate mt-1">
                {t("rooms.title")}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 p-3 sm:p-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/90 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 shrink-0">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400 ring-4 ring-emerald-500/20" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-xl font-bold text-emerald-950 dark:text-emerald-100 leading-none tabular-nums">
                {occupiedRooms}
              </div>
              <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium truncate mt-1">
                {t("roomDetail.occupied")}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 p-3 sm:p-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100/90 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 shrink-0">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400 ring-4 ring-amber-500/20" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-xl font-bold text-amber-950 dark:text-amber-100 leading-none tabular-nums">
                {vacantRooms}
              </div>
              <div className="text-xs text-amber-700 dark:text-amber-300 font-medium truncate mt-1">
                {t("roomDetail.vacant")}
              </div>
            </div>
          </div>
        </div>

        {/* Overall Portfolio Occupancy Progress */}
        {totalRooms > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">
                {locale === "ne" ? "समग्र कोठा ओगटिएको दर" : "Overall Occupancy Rate"}
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {occupiedRooms} / {totalRooms} ({portfolioOccupancyPct}%)
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              role="progressbar"
              aria-valuenow={portfolioOccupancyPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={locale === "ne" ? "समग्र कोठा ओगटिएको दर" : "Overall occupancy rate"}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${portfolioOccupancyPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Search & Segmented Status Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder={t("houses.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t("houses.searchPlaceholder")}
            className="min-h-11 sm:min-h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-10 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-2xs transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={locale === "ne" ? "खोज खाली गर्नुहोस्" : "Clear search"}
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Segmented Status Tabs */}
        <div
          role="tablist"
          aria-label={locale === "ne" ? "घरको स्थिति फिल्टर" : "Filter houses by status"}
          className="grid grid-cols-3 sm:inline-flex items-center rounded-xl border border-slate-200/90 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 p-1 gap-1 shadow-2xs"
        >
          {(
            [
              { id: "all", label: t("common.all"), count: totalHouses },
              { id: "active", label: t("houses.active"), count: activeCount },
              { id: "inactive", label: t("houses.inactive"), count: inactiveCount },
            ] as const
          ).map((tab) => {
            const selected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex min-h-9 sm:min-h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all motion-reduce:transition-none cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  selected
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums ${
                    selected
                      ? "bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300"
                      : "bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Houses Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading
          ? [...Array(6)].map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="space-y-2">
                      <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3.5 w-24 rounded bg-slate-100 dark:bg-slate-800/70" />
                    </div>
                  </div>
                  <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800" />
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
            ))
          : filteredHouses.map((house: any) => (
              <article
                key={house.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs transition-all duration-200 hover:border-sky-300 dark:hover:border-sky-700 hover:shadow-md flex flex-col justify-between"
              >
                {/* Top Status Accent Strip */}
                <div
                  className={`h-1 w-full ${
                    house.is_active
                      ? "bg-gradient-to-r from-sky-500 via-cyan-500 to-emerald-500"
                      : "bg-slate-300 dark:bg-slate-700"
                  }`}
                />

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                  {/* Card Top: Property Identity & Status Toggle */}
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <Link
                          href={`/rooms?house_id=${house.id}`}
                          aria-label={house.name}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            house.is_active
                              ? "bg-sky-50 dark:bg-sky-950/50 border-sky-200/80 dark:border-sky-800/70 text-sky-600 dark:text-sky-400 group-hover:bg-sky-100 dark:group-hover:bg-sky-900/60"
                              : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          <Building2 className="h-5 w-5" aria-hidden="true" />
                        </Link>
                        <div className="min-w-0 pt-0.5">
                          <Link
                            href={`/rooms?house_id=${house.id}`}
                            className="block focus-visible:outline-none focus-visible:underline"
                          >
                            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors truncate">
                              {house.name}
                            </h2>
                          </Link>
                          {house.address ? (
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                              <span className="truncate">{house.address}</span>
                            </div>
                          ) : (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {house._roomCount === 0
                                ? locale === "ne"
                                  ? "अझै कोठा थपिएको छैन"
                                  : "No rooms added yet"
                                : `${house._occupiedCount}/${house._roomCount} ${
                                    locale === "ne" ? "कोठा ओगटिएको" : "rooms occupied"
                                  }`}
                            </p>
                          )}
                          {house.contact_number && (
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                              <span className="tabular-nums">{house.contact_number}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setStatusConfirmHouse(house)}
                        aria-pressed={Boolean(house.is_active)}
                        className={`inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer touch-manipulation ${
                          house.is_active
                            ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}
                        title={locale === "ne" ? "स्थिति परिवर्तन गर्न क्लिक गर्नुहोस्" : "Click to toggle status"}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            house.is_active ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                          aria-hidden="true"
                        />
                        {house.is_active ? t("houses.active") : t("houses.inactive")}
                      </button>
                    </div>

                    {/* Per-House Occupancy Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span className="text-slate-500 dark:text-slate-400">
                          {locale === "ne" ? "ओगटिएको अवस्था" : "Occupancy"}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                          {house._occupancyPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${
                            house._occupancyPct >= 80
                              ? "bg-emerald-500"
                              : house._occupancyPct >= 40
                              ? "bg-sky-500"
                              : "bg-amber-500"
                          }`}
                          style={{ width: `${house._occupancyPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Room Counts Metric Grid */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 px-2 py-2.5">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate">
                          {t("rooms.title")}
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                          {house._roomCount}
                        </p>
                      </div>
                      <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50 px-2 py-2.5">
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium truncate">
                          {t("roomDetail.occupied")}
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-emerald-800 dark:text-emerald-200 tabular-nums">
                          {house._occupiedCount}
                        </p>
                      </div>
                      <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/50 px-2 py-2.5">
                        <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium truncate">
                          {t("roomDetail.vacant")}
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-amber-800 dark:text-amber-200 tabular-nums">
                          {house._vacantCount}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/rooms?house_id=${house.id}`}
                        className="inline-flex min-h-11 sm:min-h-9 items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3 font-semibold text-white shadow-2xs active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 transition-all motion-reduce:transition-none touch-manipulation"
                      >
                        <span className="truncate">{t("houses.viewRooms")}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                          aria-hidden="true"
                        />
                      </Link>
                      <Link
                        href={`/bulk-billing?house_id=${house.id}`}
                        className="inline-flex min-h-11 sm:min-h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/90 dark:border-emerald-800/70 px-3 font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-all motion-reduce:transition-none touch-manipulation"
                      >
                        <ClipboardList className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t("nav.bulkBilling")}</span>
                      </Link>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBatchHouseId(String(house.id));
                          setIsBatchOpen(true);
                        }}
                        className="inline-flex min-h-10 sm:min-h-8 items-center justify-center gap-1.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 transition-all motion-reduce:transition-none cursor-pointer touch-manipulation"
                        aria-label={t("batchNotice.buttonLabel")}
                        title={t("batchNotice.buttonLabel")}
                      >
                        <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{locale === "ne" ? "सूचना" : "Notify"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(house)}
                        className="inline-flex min-h-10 sm:min-h-8 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 transition-all motion-reduce:transition-none cursor-pointer touch-manipulation"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t("common.edit")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingHouse(house)}
                        className="inline-flex min-h-10 sm:min-h-8 items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 px-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all motion-reduce:transition-none cursor-pointer touch-manipulation"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t("common.delete")}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}

        {!isLoading && filteredHouses.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 sm:p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
              <Home className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100">
              {hasFilters
                ? locale === "ne"
                  ? "फिल्टरसँग मिल्ने घर भेटिएन"
                  : "No matching houses found"
                : t("houses.noHouses")}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {hasFilters
                ? locale === "ne"
                  ? "अर्को शब्द खोज्नुहोस् वा फिल्टर रिसेट गर्नुहोस्।"
                  : "Try adjusting your search query or clearing the status filter."
                : t("houses.noHousesDesc")}
            </p>
            <div className="mt-4 flex justify-center">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  {locale === "ne" ? "फिल्टर हटाउनुहोस्" : "Clear Filters"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setFormData({ name: "", address: "", contact_number: "" });
                    setIsAddOpen(true);
                  }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-sky-700 shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {t("houses.addHouse")}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add House Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("houses.addHouse")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("houses.houseName")} *
              </Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Sunrise Villa"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("houses.address")}
              </Label>
              <Input
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="e.g. Kathmandu, Baneshwor"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("houses.contactNumber")}
              </Label>
              <Input
                value={formData.contact_number}
                onChange={(e) =>
                  setFormData({ ...formData, contact_number: e.target.value })
                }
                placeholder="e.g. 9800000000"
                className="mt-1"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="flex-1 bg-sky-600 hover:bg-sky-700 text-white"
              >
                {createMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {t("common.loading")}
                  </span>
                ) : (
                  t("common.save")
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                className="flex-1"
              >
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit House Dialog */}
      <Dialog open={!!editingHouse} onOpenChange={() => setEditingHouse(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("houses.editHouse")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("houses.houseName")} *
              </Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("houses.address")}
              </Label>
              <Input
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("houses.contactNumber")}
              </Label>
              <Input
                value={formData.contact_number}
                onChange={(e) =>
                  setFormData({ ...formData, contact_number: e.target.value })
                }
                className="mt-1"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="flex-1 bg-sky-600 hover:bg-sky-700 text-white"
              >
                {updateMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {t("common.loading")}
                  </span>
                ) : (
                  t("common.save")
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingHouse(null)}
                className="flex-1"
              >
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingHouse} onOpenChange={() => setDeletingHouse(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
              </div>
              <div>
                <DialogTitle>{t("houses.deleteHouse")}</DialogTitle>
                <p className="text-xs text-slate-500 mt-1">{deletingHouse?.name}</p>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t("houses.confirmDelete")}
            </p>
            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => deletingHouse && deleteMutation.mutate(deletingHouse.id)}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white"
              >
                {deleteMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {t("common.loading")}
                  </span>
                ) : (
                  t("common.delete")
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletingHouse(null)}
                className="flex-1"
              >
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Status Toggle Confirmation Dialog */}
      <Dialog open={!!statusConfirmHouse} onOpenChange={() => setStatusConfirmHouse(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-950 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              </div>
              <div>
                <DialogTitle>
                  {locale === "ne" ? "स्थिति परिवर्तन पुष्टि गर्नुहोस्" : "Confirm Status Change"}
                </DialogTitle>
                <p className="text-xs text-slate-500 mt-1">{statusConfirmHouse?.name}</p>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {locale === "ne"
                ? `के तपाईं "${statusConfirmHouse?.name}" को स्थिति ${
                    statusConfirmHouse?.is_active ? "निष्क्रिय" : "सक्रिय"
                  } मा परिवर्तन गर्न निश्चित हुनुहुन्छ?`
                : `Are you sure you want to change the status of "${statusConfirmHouse?.name}" to ${
                    statusConfirmHouse?.is_active ? "Inactive" : "Active"
                  }?`}
            </p>
            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                disabled={toggleMutation.isPending}
                onClick={() => statusConfirmHouse && toggleMutation.mutate(statusConfirmHouse.id)}
                className="flex-1 bg-sky-600 hover:bg-sky-700 text-white"
              >
                {toggleMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {t("common.loading")}
                  </span>
                ) : (
                  t("common.save")
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatusConfirmHouse(null)}
                className="flex-1"
              >
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <BatchReminderModal
        open={isBatchOpen}
        onOpenChange={setIsBatchOpen}
        initialHouseId={batchHouseId}
      />
    </section>
  );
}
