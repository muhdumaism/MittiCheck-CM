"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import type { BookingStatus, PaymentStatus } from "@prisma/client";
import { ArrowDown, ArrowUp, ArrowUpDown, Bookmark, ChevronLeft, ChevronRight, Download, PackageCheck, Search, UserX, X, ClipboardList } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, ErrorBox } from "@/components/ui/states";
import { StatusBadge } from "@/components/booking/status";
import { BookingDetailPanel } from "@/components/admin/booking-detail-panel";
import { useErrorText } from "@/components/use-action-error";
import type { BookingDetail } from "@/lib/queries/booking-detail";
import { BOOKING_STATUSES, PAYMENT_STATUSES, PAGE_SIZES, filtersToQuery, type BookingFilters, type SortKey } from "@/lib/queries/admin-bookings";
import { formatPhone } from "@/lib/phone";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { bulkStatusAction, deleteViewAction, saveViewAction } from "./actions";

interface Row {
  id: string;
  code: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  farmer: string;
  phone: string;
  village: string;
  test: string;
  testHi: string;
  lab: string;
  date: string;
  time: string;
}

export function BookingsTable({
  rows,
  total,
  filters,
  labs,
  tests,
  views,
  detail,
  detailError,
  openId,
}: {
  rows: Row[];
  total: number;
  filters: BookingFilters;
  labs: { id: string; name: string }[];
  tests: { id: string; name: string; nameHi: string }[];
  views: { id: string; name: string; query: string }[];
  detail: BookingDetail | null;
  detailError: "forbidden" | "notFound" | null;
  openId?: string;
}) {
  const t = useTranslations();
  const ta = useTranslations("admin.bookings");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const errText = useErrorText();
  const [q, setQ] = useState(filters.q);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [viewName, setViewName] = useState("");
  const [savingView, setSavingView] = useState(false);

  const currentQuery = filtersToQuery(filters);
  const pages = Math.max(1, Math.ceil(total / filters.size));

  const push = (patch: Partial<BookingFilters>, keepOpen = false) => {
    const next = { ...filters, page: 1, ...patch };
    const qs = filtersToQuery(next);
    const open = keepOpen && openId ? `${qs ? "&" : ""}open=${openId}` : "";
    start(() => router.push(`${pathname}?${qs}${open}`, { scroll: false }));
  };

  // Debounced search.
  useEffect(() => {
    if (q === filters.q) return;
    const id = setTimeout(() => push({ q }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => setSelected(new Set()), [currentQuery]);

  const openRow = (id: string) => start(() => router.push(`${pathname}?${currentQuery}${currentQuery ? "&" : ""}open=${id}`, { scroll: false }));
  const closeDrawer = () => start(() => router.push(`${pathname}?${currentQuery}`, { scroll: false }));

  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someChecked = rows.some((r) => selected.has(r.id));
  const selectedRows = useMemo(() => rows.filter((r) => selected.has(r.id)), [rows, selected]);
  const canBulk = selectedRows.length > 0 && selectedRows.every((r) => r.status === "BOOKED");

  const bulk = (to: "SAMPLE_COLLECTED" | "NO_SHOW") =>
    start(async () => {
      const res = await bulkStatusAction([...selected], to);
      if (!res.ok) {
        toast.error(errText(res.error));
        return;
      }
      if (res.data.failed) toast.warning(ta("bulkPartial", { done: res.data.done, failed: res.data.failed }));
      else toast.success(ta("bulkDone", { count: res.data.done }));
      setSelected(new Set());
      router.refresh();
    });

  const SortHeader = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => {
    const active = filters.sort === k;
    const Icon = !active ? ArrowUpDown : filters.dir === "asc" ? ArrowUp : ArrowDown;
    return (
      <th scope="col" aria-sort={active ? (filters.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("px-3 py-2.5 text-left", className)}>
        <button type="button" onClick={() => push({ sort: k, dir: active && filters.dir === "desc" ? "asc" : "desc" })} className="inline-flex min-h-8 items-center gap-1 font-semibold uppercase tracking-wide hover:text-ink">
          {children}
          <Icon className={cn("size-3.5", !active && "opacity-50")} aria-hidden />
        </button>
      </th>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Saved views */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-2">{ta("views")}</span>
        <button type="button" onClick={() => start(() => router.push(pathname))} className={cn("inline-flex h-9 items-center rounded-full border px-3 text-sm font-semibold", !currentQuery ? "border-primary bg-primary-tint text-primary-ink" : "border-border bg-surface text-ink-2 hover:text-ink")}>
          {ta("allBookings")}
        </button>
        {views.map((v) => (
          <span key={v.id} className={cn("inline-flex h-9 items-center rounded-full border pl-3 text-sm font-semibold", v.query === currentQuery ? "border-primary bg-primary-tint text-primary-ink" : "border-border bg-surface text-ink-2")}>
            <button type="button" onClick={() => start(() => router.push(`${pathname}?${v.query}`))} className="hover:text-ink">
              {v.name}
            </button>
            <button
              type="button"
              aria-label={ta("deleteView", { name: v.name })}
              className="ml-1 inline-flex size-9 items-center justify-center rounded-full hover:text-low"
              onClick={() =>
                start(async () => {
                  await deleteViewAction(v.id);
                  router.refresh();
                })
              }
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        {savingView ? (
          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const res = await saveViewAction(viewName, currentQuery);
                if (!res.ok) toast.error(errText(res.error));
                else {
                  toast.success(ta("viewSaved"));
                  setSavingView(false);
                  setViewName("");
                  router.refresh();
                }
              });
            }}
          >
            <label htmlFor="view-name" className="sr-only">
              {ta("viewName")}
            </label>
            <Input id="view-name" autoFocus value={viewName} onChange={(e) => setViewName(e.target.value)} placeholder={ta("viewName")} className="h-9 w-40 text-sm" maxLength={40} />
            <Button size="sm" type="submit" className="h-9">
              {t("common.save")}
            </Button>
            <Button size="sm" variant="ghost" type="button" className="h-9" onClick={() => setSavingView(false)}>
              {t("common.cancel")}
            </Button>
          </form>
        ) : (
          currentQuery && (
            <Button size="sm" variant="ghost" className="h-9" onClick={() => setSavingView(true)}>
              <Bookmark aria-hidden /> {ta("saveView")}
            </Button>
          )
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-2 rounded-[10px] border border-border bg-surface p-3 md:grid-cols-4 xl:grid-cols-8">
        <div className="relative col-span-2 xl:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
          <label htmlFor="bk-q" className="sr-only">
            {t("common.search")}
          </label>
          <Input id="bk-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={ta("searchPlaceholder")} className="h-10 pl-9 text-sm" />
        </div>
        <FilterSelect id="bk-status" label={ta("status")} value={filters.status} onChange={(v) => push({ status: v as BookingStatus })}>
          <option value="">{ta("anyStatus")}</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)}
            </option>
          ))}
        </FilterSelect>
        {labs.length > 0 && (
          <FilterSelect id="bk-lab" label={ta("lab")} value={filters.labId} onChange={(v) => push({ labId: v })}>
            <option value="">{ta("anyLab")}</option>
            {labs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </FilterSelect>
        )}
        <FilterSelect id="bk-test" label={ta("test")} value={filters.testTypeId} onChange={(v) => push({ testTypeId: v })}>
          <option value="">{ta("anyTest")}</option>
          {tests.map((x) => (
            <option key={x.id} value={x.id}>
              {locale === "hi" ? x.nameHi : x.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect id="bk-pay" label={ta("payment")} value={filters.payment} onChange={(v) => push({ payment: v as PaymentStatus })}>
          <option value="">{ta("anyPayment")}</option>
          {PAYMENT_STATUSES.map((p) => (
            <option key={p} value={p}>
              {t(`payment.${p}`)}
            </option>
          ))}
        </FilterSelect>
        <div>
          <label htmlFor="bk-from" className="sr-only">
            {ta("from")}
          </label>
          <Input id="bk-from" type="date" value={filters.from} onChange={(e) => push({ from: e.target.value })} className="h-10 text-sm" title={ta("from")} />
        </div>
        <div>
          <label htmlFor="bk-to" className="sr-only">
            {ta("to")}
          </label>
          <Input id="bk-to" type="date" value={filters.to} onChange={(e) => push({ to: e.target.value })} className="h-10 text-sm" title={ta("to")} />
        </div>
      </div>

      {/* Bulk bar + export */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          {selected.size > 0 ? (
            <>
              <span className="text-sm font-semibold text-ink">{ta("selected", { count: selected.size })}</span>
              <Button size="sm" variant="secondary" disabled={!canBulk || pending} onClick={() => bulk("SAMPLE_COLLECTED")}>
                <PackageCheck aria-hidden /> {ta("bulkCollected")}
              </Button>
              <Button size="sm" variant="danger-outline" disabled={!canBulk || pending} onClick={() => bulk("NO_SHOW")}>
                <UserX aria-hidden /> {ta("bulkNoShow")}
              </Button>
              {!canBulk && <span className="text-xs text-ink-2">{ta("bulkOnlyBooked")}</span>}
            </>
          ) : (
            <span className="text-sm text-ink-2">{ta("showing", { from: total === 0 ? 0 : (filters.page - 1) * filters.size + 1, to: Math.min(total, filters.page * filters.size), total })}</span>
          )}
        </div>
        <a href={`/api/admin/bookings/export?${currentQuery}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <Download aria-hidden /> {ta("exportCsv")}
        </a>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title={ta("empty")} body={ta("emptyBody")} action={currentQuery ? <Button variant="secondary" onClick={() => router.push(pathname)}>{ta("clearFilters")}</Button> : undefined} />
      ) : (
        <div className={cn("relative min-w-0 overflow-x-auto rounded-[10px] border border-border bg-surface transition-opacity", pending && "opacity-60")}>
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <caption className="sr-only">{ta("title")}</caption>
            <thead className="border-b border-border bg-sunken text-xs text-ink-2">
              <tr>
                <th scope="col" className="w-10 px-3 py-2.5">
                  <Checkbox
                    aria-label={ta("selectAll")}
                    checked={allChecked ? true : someChecked ? "indeterminate" : false}
                    onCheckedChange={(c) => setSelected(c ? new Set(rows.map((r) => r.id)) : new Set())}
                  />
                </th>
                <SortHeader k="code">{ta("code")}</SortHeader>
                <SortHeader k="date">{ta("slot")}</SortHeader>
                <SortHeader k="farmer">{ta("farmer")}</SortHeader>
                <th scope="col" className="px-3 py-2.5 text-left font-semibold uppercase tracking-wide">{ta("test")}</th>
                {labs.length > 0 && <th scope="col" className="px-3 py-2.5 text-left font-semibold uppercase tracking-wide">{ta("lab")}</th>}
                <SortHeader k="status">{ta("status")}</SortHeader>
                <th scope="col" className="px-3 py-2.5 text-left font-semibold uppercase tracking-wide">{ta("payment")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id} className={cn("cursor-pointer transition-colors hover:bg-sunken/60", selected.has(r.id) && "bg-primary-tint/50", openId === r.id && "bg-primary-tint")} onClick={() => openRow(r.id)}>
                  <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      aria-label={ta("selectRow", { code: r.code })}
                      checked={selected.has(r.id)}
                      onCheckedChange={(c) =>
                        setSelected((s) => {
                          const n = new Set(s);
                          if (c) n.add(r.id);
                          else n.delete(r.id);
                          return n;
                        })
                      }
                    />
                  </td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={(e) => (e.stopPropagation(), openRow(r.id))} className="tnum whitespace-nowrap font-semibold text-ink underline-offset-4 hover:underline">
                      {r.code}
                    </button>
                  </td>
                  <td className="tnum whitespace-nowrap px-3 py-2 text-ink">
                    {formatDate(r.date, locale, { day: "numeric", month: "short" })} · {formatTime(r.time, locale)}
                  </td>
                  <td className="px-3 py-2">
                    <span className="block font-semibold text-ink">{r.farmer || "—"}</span>
                    <span className="tnum block text-xs text-ink-2">
                      {formatPhone(r.phone)} · {r.village}
                    </span>
                  </td>
                  <td className="max-w-48 truncate px-3 py-2 text-ink-2">{locale === "hi" ? r.testHi : r.test}</td>
                  {labs.length > 0 && <td className="px-3 py-2 font-semibold text-ink-2">{r.lab}</td>}
                  <td className="px-3 py-2">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-2">{t(`payment.${r.paymentStatus}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <nav aria-label={ta("pagination")} className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor="bk-size" className="text-sm text-ink-2">
            {ta("perPage")}
          </label>
          <Select id="bk-size" value={String(filters.size)} onChange={(e) => push({ size: Number(e.target.value) })} className="h-10 w-20 text-sm">
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button size="icon-sm" variant="secondary" disabled={filters.page <= 1} onClick={() => push({ page: filters.page - 1 })} aria-label={t("common.previous")}>
            <ChevronLeft aria-hidden />
          </Button>
          <span className="tnum text-sm text-ink-2">{t("common.page", { page: filters.page, total: pages })}</span>
          <Button size="icon-sm" variant="secondary" disabled={filters.page >= pages} onClick={() => push({ page: filters.page + 1 })} aria-label={t("common.next")}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </nav>

      <Dialog open={!!openId} onOpenChange={(o) => !o && closeDrawer()}>
        {openId && (
          <DialogContent variant="drawer" title={detail?.code ?? ta("detail")} description={detail ? `${detail.farmer.name} · ${detail.lab.name}` : undefined}>
            {detail ? (
              <BookingDetailPanel detail={detail} />
            ) : (
              <ErrorBox title={detailError === "forbidden" ? t("errors.forbidden") : t("errors.booking.NOT_FOUND")} body={detailError === "forbidden" ? ta("otherLab") : undefined} />
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function FilterSelect({ id, label, value, onChange, children }: { id: string; label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 text-sm">
        {children}
      </Select>
    </div>
  );
}
