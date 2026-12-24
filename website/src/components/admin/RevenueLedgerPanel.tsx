'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  Calendar,
  Download,
  RefreshCw,
  Search,
  IndianRupee,
  ArrowUpDown,
  MessageCircle,
  Filter,
} from 'lucide-react';

interface LedgerRow {
  id: string;
  source: 'payments' | 'subscriptions';
  orderId: string;
  paymentId: string;
  entityId: string;
  entityName: string;
  entityType: 'business' | 'professional' | string;
  phone: string;
  email: string;
  planId: string;
  planName: string;
  amount: number;
  gateway: string;
  status: string;
  isRenewal: boolean;
  startDate: string;
  expiresAt: string;
  refundId: string;
  refundType: string;
  partialRefundAmount: number;
  failureReason: string;
  partnerCode: string;
  createdAtMs: number;
  createdDateStr: string;
}

type DateFilterMode = 'all' | 'today' | 'month' | 'year' | 'specific_date' | 'specific_month' | 'specific_year' | 'custom';
type SortMode = 'newest' | 'expiry_soonest' | 'expiry_latest' | 'expired_first';

function toMs(ts: any): number {
  if (!ts) return 0;
  if (typeof ts?.toMillis === 'function') return ts.toMillis();
  if (typeof ts?.seconds === 'number') return ts.seconds * 1000;
  const parsed = new Date(ts).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function toISTDateStr(ms: number): string {
  if (!ms) return '';
  const ist = new Date(ms + 5.5 * 60 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getISTTodayDateStr(): string {
  return toISTDateStr(Date.now());
}

function getDaysRemaining(expiresAt?: string): number | null {
  if (!expiresAt) return null;
  const trimmed = expiresAt.trim();
  const expMs = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T23:59:59+05:30`).getTime()
    : new Date(trimmed).getTime();
  if (!Number.isFinite(expMs)) return null;
  return Math.ceil((expMs - Date.now()) / (1000 * 60 * 60 * 24));
}

export default function RevenueLedgerPanel() {
  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('paid');
  const [fetchLimit, setFetchLimit] = useState(50);
  const [gatewayFilter, setGatewayFilter] = useState('all');
  const [dateMode, setDateMode] = useState<DateFilterMode>('all');
  const [specificDate, setSpecificDate] = useState(() => getISTTodayDateStr());
  const [specificMonth, setSpecificMonth] = useState(() => getISTTodayDateStr().slice(0, 7)); // YYYY-MM
  const [specificYear, setSpecificYear] = useState(() => getISTTodayDateStr().slice(0, 4));
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [visibleCount, setVisibleCount] = useState(30);

  const fetchLedger = async (maxRows = fetchLimit) => {
    setLoading(true);
    try {
      const [paySnap, subSnap] = await Promise.all([
        getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(maxRows))),
        getDocs(query(collection(db, 'subscriptions'), orderBy('createdAt', 'desc'), limit(maxRows))),
      ]);

      const merged = new Map<string, LedgerRow>();

      // 1. Authoritative Cashfree payments collection first
      paySnap.docs.forEach((d) => {
        const p: any = d.data();
        const ms = toMs(p.verifiedAt || p.createdAt);
        const createdDateStr = toISTDateStr(ms);
        const orderKey = String(p.orderId || d.id);
        merged.set(orderKey, {
          id: d.id,
          source: 'payments',
          orderId: orderKey,
          paymentId: String(p.paymentId || ''),
          entityId: String(p.businessId || p.professionalId || ''),
          entityName: String(p.businessName || 'Listing'),
          entityType: p.targetType || (p.professionalId ? 'professional' : 'business'),
          phone: String(p.phone || ''),
          email: String(p.email || ''),
          planId: String(p.planId || ''),
          planName: String(p.planName || p.planId || 'Paid Plan'),
          amount: Number(p.amount || 0),
          gateway: String(p.gateway || 'cashfree'),
          status: String(p.status || 'created').toLowerCase(),
          isRenewal: Boolean(p.isRenewal),
          startDate: createdDateStr,
          expiresAt: String(p.expiresAt || ''),
          refundId: String(p.refundId || ''),
          refundType: String(p.refundType || ''),
          partialRefundAmount: Number(p.partialRefundAmount || 0),
          failureReason: String(p.failureReason || ''),
          partnerCode: String(p.partnerCode || ''),
          createdAtMs: ms,
          createdDateStr,
        });
      });

      // 2. Merge subscriptions (enriches Cashfree orders with startDate/expiresAt/isRenewal & adds Manual Admin Grants)
      subSnap.docs.forEach((d) => {
        const s: any = d.data();
        const ms = toMs(s.createdAt) || (s.startDate ? new Date(s.startDate).getTime() : 0);
        const createdDateStr = s.startDate || toISTDateStr(ms);
        const orderKey = String(s.orderId || d.id);
        const existing = merged.get(orderKey);
        const isManual =
          orderKey === 'ADMIN_MANUAL' ||
          String(s.paymentId || '').startsWith('admin_grant_') ||
          String(s.gateway || '').toLowerCase() === 'manual';

        if (existing && !isManual) {
          merged.set(orderKey, {
            ...existing,
            startDate: s.startDate || existing.startDate,
            expiresAt: s.expiresAt || existing.expiresAt,
            isRenewal: Boolean(s.isRenewal || existing.isRenewal),
            partnerCode: s.partnerCode || existing.partnerCode,
            planName: s.planName || existing.planName,
            entityName: s.entityName || existing.entityName,
            status: existing.status === 'refunded' ? 'refunded' : (s.status || existing.status).toLowerCase(),
          });
        } else {
          merged.set(isManual ? d.id : orderKey, {
            id: d.id,
            source: 'subscriptions',
            orderId: orderKey,
            paymentId: String(s.transactionId || s.paymentId || d.id),
            entityId: String(s.entityId || ''),
            entityName: String(s.entityName || 'Listing'),
            entityType: String(s.entityType || 'business'),
            phone: String(s.customerPhone || s.userPhone || ''),
            email: String(s.userEmail || ''),
            planId: String(s.planId || ''),
            planName: String(s.planName || s.planId || 'Subscription'),
            amount: Number(s.amount || 0),
            gateway: isManual ? 'manual_admin' : String(s.gateway || 'cashfree'),
            status: String(s.status || 'active').toLowerCase(),
            isRenewal: Boolean(s.isRenewal),
            startDate: String(s.startDate || createdDateStr),
            expiresAt: String(s.expiresAt || ''),
            refundId: String(s.refundId || ''),
            refundType: String(s.refundType || ''),
            partialRefundAmount: Number(s.partialRefundAmount || 0),
            failureReason: '',
            partnerCode: String(s.partnerCode || ''),
            createdAtMs: ms,
            createdDateStr,
          });
        }
      });

      setRows(Array.from(merged.values()).sort((a, b) => b.createdAtMs - a.createdAtMs));
    } catch (err) {
      console.error('Failed to load revenue ledger:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const baseFilteredRows = useMemo(() => {
    const todayStr = getISTTodayDateStr();
    const thisMonthStr = todayStr.slice(0, 7);
    const thisYearStr = todayStr.slice(0, 4);
    const qLower = search.trim().toLowerCase();

    return rows.filter((r) => {
      // Date filter
      if (dateMode === 'today' && r.createdDateStr !== todayStr) return false;
      if (dateMode === 'month' && !r.createdDateStr.startsWith(thisMonthStr)) return false;
      if (dateMode === 'year' && !r.createdDateStr.startsWith(thisYearStr)) return false;
      if (dateMode === 'specific_date' && specificDate && r.createdDateStr !== specificDate) return false;
      if (dateMode === 'specific_month' && specificMonth && !r.createdDateStr.startsWith(specificMonth)) return false;
      if (dateMode === 'specific_year' && specificYear && !r.createdDateStr.startsWith(specificYear)) return false;
      if (dateMode === 'custom') {
        if (customFrom && r.createdDateStr < customFrom) return false;
        if (customTo && r.createdDateStr > customTo) return false;
      }

      // Gateway / source filter
      if (gatewayFilter === 'cashfree' && (r.gateway === 'manual_admin' || r.gateway === 'google_play')) return false;
      if (gatewayFilter === 'google_play' && r.gateway !== 'google_play') return false;
      if (gatewayFilter === 'manual' && r.gateway !== 'manual_admin') return false;

      // Search
      if (qLower) {
        const hay = `${r.entityName} ${r.orderId} ${r.paymentId} ${r.phone} ${r.email} ${r.partnerCode} ${r.planName}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [rows, dateMode, specificDate, specificMonth, specificYear, customFrom, customTo, gatewayFilter, search]);

  const filteredRows = useMemo(() => {
    const list = baseFilteredRows.filter((r) => {
      const daysLeft = getDaysRemaining(r.expiresAt);
      const isExpired = (r.status === 'active' || r.status === 'paid') && daysLeft !== null && daysLeft < 0;
      if (statusFilter === 'paid' && !(r.status === 'paid' || r.status === 'active')) return false;
      if (statusFilter === 'failed' && r.status !== 'failed') return false;
      if (statusFilter === 'dropped' && r.status !== 'dropped' && r.status !== 'user_dropped') return false;
      if (statusFilter === 'created' && r.status !== 'created') return false;
      if (statusFilter === 'refunded' && r.status !== 'refunded' && r.refundType !== 'PARTIAL') return false;
      if (statusFilter === 'expired' && !isExpired) return false;
      if (statusFilter === 'expiring_7' && !(daysLeft !== null && daysLeft >= 0 && daysLeft <= 7)) return false;
      if (statusFilter === 'expiring_30' && !(daysLeft !== null && daysLeft >= 0 && daysLeft <= 30)) return false;
      return true;
    });

    // Sorting
    return [...list].sort((a, b) => {
      if (sortMode === 'expiry_soonest') {
        const aExp = a.expiresAt || '9999-12-31';
        const bExp = b.expiresAt || '9999-12-31';
        return aExp.localeCompare(bExp);
      }
      if (sortMode === 'expiry_latest') {
        const aExp = a.expiresAt || '0000-01-01';
        const bExp = b.expiresAt || '0000-01-01';
        return bExp.localeCompare(aExp);
      }
      if (sortMode === 'expired_first') {
        const aDays = getDaysRemaining(a.expiresAt) ?? 99999;
        const bDays = getDaysRemaining(b.expiresAt) ?? 99999;
        return aDays - bDays;
      }
      return b.createdAtMs - a.createdAtMs;
    });
  }, [baseFilteredRows, statusFilter, sortMode]);

  const metrics = useMemo(() => {
    let cashfreeGross = 0;
    let googlePlayGross = 0;
    let manualGross = 0;
    let refundedTotal = 0;
    let paidCount = 0;
    let renewalCount = 0;
    let failedCount = 0;

    // Compute KPIs across all statuses within active date/gateway/search filters
    baseFilteredRows.forEach((r) => {
      const amt = Number(r.amount) || 0;
      const partialRef = Number(r.partialRefundAmount) || 0;
      if (r.status === 'paid' || r.status === 'active') {
        paidCount += 1;
        if (r.isRenewal) renewalCount += 1;
        const netAmt = Math.max(0, amt - partialRef);
        if (r.gateway === 'manual_admin') manualGross += netAmt;
        else if (r.gateway === 'google_play') googlePlayGross += netAmt;
        else cashfreeGross += netAmt;
        if (partialRef > 0) refundedTotal += partialRef;
      } else if (r.status === 'refunded') {
        refundedTotal += amt;
      } else if (r.status === 'failed' || r.status === 'dropped' || r.status === 'user_dropped') {
        failedCount += 1;
      }
    });

    return {
      cashfreeGross,
      googlePlayGross,
      manualGross,
      refundedTotal,
      netRevenue: cashfreeGross + googlePlayGross + manualGross,
      paidCount,
      renewalCount,
      newCount: Math.max(0, paidCount - renewalCount),
      failedCount,
    };
  }, [baseFilteredRows]);

  const handleExportExcel = () => {
    const istToday = getISTTodayDateStr();
    const periodLabel =
      dateMode === 'today'
        ? `Today_${istToday}`
        : dateMode === 'month'
        ? `Month_${istToday.slice(0, 7)}`
        : dateMode === 'year'
        ? `Year_${istToday.slice(0, 4)}`
        : dateMode === 'specific_date'
        ? `Date_${specificDate}`
        : dateMode === 'specific_month'
        ? `Month_${specificMonth}`
        : dateMode === 'specific_year'
        ? `Year_${specificYear}`
        : dateMode === 'custom'
        ? `${customFrom || 'Start'}_to_${customTo || 'End'}`
        : 'All_Time';

    const summarySheetData = [
      { Metric: 'Report Generated At', Value: new Date().toLocaleString('en-IN') },
      { Metric: 'Filter Period', Value: periodLabel },
      { Metric: 'Total Matching Records', Value: filteredRows.length },
      { Metric: 'Gross Cashfree Online Revenue (INR)', Value: metrics.cashfreeGross },
      { Metric: 'Google Play In-App Revenue (INR)', Value: metrics.googlePlayGross },
      { Metric: 'Manual / Offline Grants (INR)', Value: metrics.manualGross },
      { Metric: 'Refunded Amount (INR)', Value: metrics.refundedTotal },
      { Metric: 'Net Active Revenue (INR)', Value: metrics.netRevenue },
      { Metric: 'Paid / Active Transactions', Value: metrics.paidCount },
      { Metric: 'New Subscriptions', Value: metrics.newCount },
      { Metric: 'Renewals', Value: metrics.renewalCount },
      { Metric: 'Failed / Dropped Attempts', Value: metrics.failedCount },
    ];

    const txSheetData = filteredRows.map((r, idx) => ({
      '#': idx + 1,
      Date: r.createdDateStr || '-',
      'Order ID': r.orderId,
      'Payment / Txn ID': r.paymentId || '-',
      'Entity Name': r.entityName,
      'Entity Type': r.entityType === 'business' ? 'Business' : 'Professional',
      Phone: r.phone || '-',
      Email: r.email || '-',
      Plan: r.planName,
      'Amount (INR)': r.amount,
      Gateway:
        r.gateway === 'manual_admin'
          ? 'Manual Admin Grant'
          : r.gateway === 'google_play'
          ? 'Google Play Billing'
          : 'Cashfree PG',
      Status: r.status.toUpperCase(),
      Type: r.isRenewal ? 'Renewal' : 'New',
      'Start Date': r.startDate || '-',
      'Expiry Date': r.expiresAt || '-',
      'Partner Code': r.partnerCode || '-',
      'Refund ID': r.refundId || '-',
      'Failure Reason': r.failureReason || '-',
    }));

    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.json_to_sheet(summarySheetData);
    wsSummary['!cols'] = [{ wch: 36 }, { wch: 28 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    const wsTx = XLSX.utils.json_to_sheet(txSheetData);
    wsTx['!cols'] = [
      { wch: 5 },
      { wch: 12 },
      { wch: 26 },
      { wch: 24 },
      { wch: 26 },
      { wch: 14 },
      { wch: 15 },
      { wch: 24 },
      { wch: 30 },
      { wch: 14 },
      { wch: 18 },
      { wch: 12 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 20 },
      { wch: 28 },
    ];
    XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

    XLSX.writeFile(wb, `KurnoolOne_Revenue_${periodLabel}.xlsx`);
  };

  const handleExportCsv = () => {
    const istToday = getISTTodayDateStr();
    const periodLabel =
      dateMode === 'today'
        ? `Today_${istToday}`
        : dateMode === 'month'
        ? `Month_${istToday.slice(0, 7)}`
        : dateMode === 'year'
        ? `Year_${istToday.slice(0, 4)}`
        : dateMode === 'specific_date'
        ? `Date_${specificDate}`
        : dateMode === 'specific_month'
        ? `Month_${specificMonth}`
        : dateMode === 'specific_year'
        ? `Year_${specificYear}`
        : dateMode === 'custom'
        ? `${customFrom || 'Start'}_to_${customTo || 'End'}`
        : 'All_Time';

    const headers = [
      '#',
      'Date',
      'Order ID',
      'Payment / Txn ID',
      'Entity Name',
      'Entity Type',
      'Phone',
      'Email',
      'Plan',
      'Amount (INR)',
      'Gateway',
      'Status',
      'Type',
      'Start Date',
      'Expiry Date',
      'Partner Code',
      'Refund ID',
      'Failure Reason',
    ];

    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '');
      if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvLines = [
      headers.map(escapeCsv).join(','),
      ...filteredRows.map((r, idx) =>
        [
          idx + 1,
          r.createdDateStr || '-',
          r.orderId,
          r.paymentId || '-',
          r.entityName,
          r.entityType === 'business' ? 'Business' : 'Professional',
          r.phone || '-',
          r.email || '-',
          r.planName,
          r.amount,
          r.gateway === 'manual_admin'
            ? 'Manual Admin Grant'
            : r.gateway === 'google_play'
            ? 'Google Play Billing'
            : 'Cashfree PG',
          r.status.toUpperCase(),
          r.isRenewal ? 'Renewal' : 'New',
          r.startDate || '-',
          r.expiresAt || '-',
          r.partnerCode || '-',
          r.refundId || '-',
          r.failureReason || '-',
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KurnoolOne_Revenue_${periodLabel}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Full-Period Revenue Breakdown Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Net Revenue</span>
          <span className="text-2xl font-black text-emerald-400 mt-1 block">
            ₹{metrics.netRevenue.toLocaleString('en-IN')}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            {metrics.paidCount} paid ({metrics.newCount} new • {metrics.renewalCount} ren)
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">Online Gateways</span>
          <span className="text-2xl font-black text-white mt-1 block">
            ₹{(metrics.cashfreeGross + metrics.googlePlayGross).toLocaleString('en-IN')}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Cashfree ₹{metrics.cashfreeGross.toLocaleString('en-IN')} • Play ₹{metrics.googlePlayGross.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Manual Grants</span>
          <span className="text-2xl font-black text-indigo-300 mt-1 block">
            ₹{metrics.manualGross.toLocaleString('en-IN')}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Admin offline / promo</span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider block">Refunded</span>
          <span className="text-2xl font-black text-rose-400 mt-1 block">
            ₹{metrics.refundedTotal.toLocaleString('en-IN')}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Reversed / cancelled</span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 col-span-2 md:col-span-1">
          <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">Failed / Dropped</span>
          <span className="text-2xl font-black text-amber-300 mt-1 block">
            {metrics.failedCount}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Incomplete checkouts</span>
        </div>
      </div>

      {/* Filters & Excel Export Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-400" />
              Payments &amp; Subscriptions Revenue Ledger (Cashfree + Google Play)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Filter by Day, Month, Year or Expiry, and export to Excel (.xlsx) or CSV (.csv)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRows.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-black transition cursor-pointer shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV (.csv)</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredRows.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black transition cursor-pointer shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Export Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => fetchLedger(fetchLimit)}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
              title="Refresh Ledger"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {fetchLimit < 500 && (
              <button
                type="button"
                onClick={() => {
                  setFetchLimit(500);
                  fetchLedger(500);
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
                title="Load up to 500 historical records for full year / Excel export"
              >
                Load Full History
              </button>
            )}
          </div>
        </div>

        {/* Date Period Quick Chips + Pickers */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
            <Calendar className="w-3.5 h-3.5" /> Period:
          </span>
          {(
            [
              ['all', 'All Time'],
              ['today', 'Today'],
              ['month', 'This Month'],
              ['year', 'This Year'],
              ['specific_date', 'By Date'],
              ['specific_month', 'By Month'],
              ['specific_year', 'By Year'],
              ['custom', 'Custom Range'],
            ] as [DateFilterMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setDateMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                dateMode === mode
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}

          {dateMode === 'specific_date' && (
            <input
              type="date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
          )}
          {dateMode === 'specific_month' && (
            <input
              type="month"
              value={specificMonth}
              onChange={(e) => setSpecificMonth(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
          )}
          {dateMode === 'specific_year' && (
            <select
              value={specificYear}
              onChange={(e) => setSpecificYear(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            >
              {[2024, 2025, 2026, 2027, 2028].map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          )}
          {dateMode === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <span className="text-xs text-slate-500">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
          )}
        </div>

        {/* Search + Status + Source + Expiry Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, phone, name..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid / Active</option>
              <option value="expiring_7">Expiring in ≤ 7 Days</option>
              <option value="expiring_30">Expiring in ≤ 30 Days</option>
              <option value="expired">Expired</option>
              <option value="refunded">Refunded</option>
              <option value="failed">Failed</option>
              <option value="dropped">User Dropped</option>
              <option value="created">Pending / Abandoned</option>
            </select>
          </div>

          <select
            value={gatewayFilter}
            onChange={(e) => setGatewayFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none"
          >
            <option value="all">All Payment Sources</option>
            <option value="cashfree">Cashfree Online Only</option>
            <option value="google_play">Google Play In-App Only</option>
            <option value="manual">Manual Admin Grants Only</option>
          </select>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none"
            >
              <option value="newest">Sort: Newest Transactions</option>
              <option value="expiry_soonest">Sort: Expiring Soonest</option>
              <option value="expiry_latest">Sort: Latest Expiry</option>
              <option value="expired_first">Sort: Expired First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-black text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Date &amp; Entity</th>
                <th className="py-3 px-4">Plan &amp; Amount</th>
                <th className="py-3 px-4">Cashfree Order / Txn ID</th>
                <th className="py-3 px-4">Validity &amp; Expiry</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading Cashfree payments &amp; subscriptions ledger...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No matching transactions for the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRows.slice(0, visibleCount).map((r) => {
                  const daysLeft = getDaysRemaining(r.expiresAt);
                  const isExpired = (r.status === 'active' || r.status === 'paid') && daysLeft !== null && daysLeft < 0;
                  const isExpiringSoon = (r.status === 'active' || r.status === 'paid') && daysLeft !== null && daysLeft >= 0 && daysLeft <= 14;
                  const statusBadgeClass =
                    r.status === 'refunded' || r.status === 'failed'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      : isExpired
                      ? 'bg-orange-500/20 text-orange-300 border-orange-500/30'
                      : r.status === 'created' || r.status === 'dropped' || r.status === 'user_dropped'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
                  const cleanPhone10 = r.phone.replace(/\D/g, '').slice(-10);

                  return (
                    <tr key={`${r.source}_${r.id}`} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono text-slate-500 block">{r.createdDateStr || '-'}</span>
                        <span className="font-bold text-white block">{r.entityName}</span>
                        <span className="text-[11px] text-slate-400 font-mono block">
                          {r.entityType === 'business' ? '🏪 Business' : '🛠️ Pro'} • {r.phone || r.email || 'Member'}
                        </span>
                        {r.partnerCode && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 font-mono text-[10px] font-bold">
                            🤝 {r.partnerCode.toUpperCase()}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-black text-emerald-400 text-sm block">₹{r.amount.toLocaleString('en-IN')}</span>
                        {r.partialRefundAmount > 0 && (
                          <span className="text-[10px] font-bold text-amber-400 block">
                            Partial Refund: -₹{r.partialRefundAmount.toLocaleString('en-IN')}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-300 block">{r.planName}</span>
                        <span className="text-[10px] text-slate-500 block">
                          {r.gateway === 'manual_admin' ? 'Manual Grant' : r.gateway === 'google_play' ? 'Google Play' : 'Cashfree PG'} • {r.isRenewal ? 'Renewal' : 'New'}
                        </span>
                        {r.gateway === 'google_play' && (r.status === 'paid' || r.status === 'active') && (
                          <span className="text-[9px] text-sky-400/90 block mt-0.5">
                            Refund via Play Console (RTDN auto-syncs)
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-slate-300 text-[11px] block w-fit">
                          {r.orderId}
                        </span>
                        {r.paymentId && r.paymentId !== r.orderId && (
                          <span className="text-[10px] text-slate-500 font-mono block mt-0.5">Txn: {r.paymentId}</span>
                        )}
                        {r.refundId && (
                          <span className="text-[10px] text-rose-400 font-mono block mt-0.5">Refund: {r.refundId}</span>
                        )}
                        {r.failureReason && (
                          <span className="text-[10px] text-amber-400 block mt-0.5">{r.failureReason}</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-slate-300 block">
                          {r.startDate || '-'} → <span className="font-bold text-white">{r.expiresAt || '-'}</span>
                        </span>
                        {daysLeft !== null && (r.status === 'active' || r.status === 'paid') && (
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              daysLeft < 0
                                ? 'bg-rose-500/20 text-rose-300'
                                : daysLeft <= 14
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft} days left`}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusBadgeClass}`}>
                          ● {isExpired ? 'EXPIRED' : r.status}
                        </span>
                        {r.refundType === 'PARTIAL' && r.status !== 'refunded' && (
                          <span className="block mt-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 w-fit uppercase">
                            Partial Refund
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        {cleanPhone10.length === 10 && (isExpired || isExpiringSoon) && (
                          <a
                            href={`https://wa.me/91${cleanPhone10}?text=${encodeURIComponent(
                              `Hello ${r.entityName}, your Kurnool One ${r.planName} ${
                                isExpired ? `expired on ${r.expiresAt}` : `is expiring on ${r.expiresAt}`
                              }. Renew anytime at https://kurnoolone.com/pricing to keep your verified badge & leads active!`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold transition whitespace-nowrap"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>Remind</span>
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredRows.length > visibleCount && (
          <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/50">
            <span className="text-xs text-slate-400">
              Showing {visibleCount} of {filteredRows.length} matching records
            </span>
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 30)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition cursor-pointer"
            >
              Load More (+30)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
