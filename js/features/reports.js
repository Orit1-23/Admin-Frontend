// js/features/reports.js - PAGES['reports']
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, money, ago, needsAdminAttention } from '../core/utils.js';
import { card } from '../components/ui-builder.js';

function reportDateBounds(rf, now = new Date()) {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    let dateFrom = null, dateTo = null;
    switch (rf.range) {
        case 'thisMonth': dateFrom = startOfMonth; break;
        case 'lastMonth': dateFrom = startOfLastMonth; dateTo = startOfMonth; break;
        case 'last3': dateFrom = new Date(now.getTime() - 90 * 864e5); break;
        case 'last6': dateFrom = new Date(now.getTime() - 180 * 864e5); break;
        case 'thisYear': dateFrom = new Date(now.getFullYear(), 0, 1); break;
        case 'custom':
            dateFrom = rf.from ? new Date(rf.from) : null;
            dateTo = rf.to ? new Date(new Date(rf.to).getTime() + 864e5) : null;
            break;
    }
    return { dateFrom, dateTo };
}

export function filterBookingsForReport(bookings, rf = window.__rpt || {}) {
    const { dateFrom, dateTo } = reportDateBounds(rf);
    return (Array.isArray(bookings) ? bookings : []).filter(booking => {
        if (!booking.at) return !dateFrom && !dateTo;
        const date = new Date(booking.at).getTime();
        return (!dateFrom || date >= dateFrom.getTime()) && (!dateTo || date < dateTo.getTime());
    });
}

export function renderReportsContent(){
/* ============================================================
   1. DATE RANGE FILTER
   ============================================================ */
const rf = Object.assign({ range: 'all', from: '', to: '' }, window.__rpt || {});
window.__rpt = rf;

const now = new Date();
const { dateFrom, dateTo } = reportDateBounds(rf, now);

const inRange = (dateStr) => {
    if (!dateStr) return !dateFrom && !dateTo;
    const d = new Date(dateStr).getTime();
    if (dateFrom && d < dateFrom.getTime()) return false;
    if (dateTo   && d >= dateTo.getTime())  return false;
    return true;
};

/* ============================================================
   2. FILTERED SOURCE DATA
   ============================================================ */
const allBookings = state.bookings || [];
const allRegs     = state.academy.registrations || [];
const allInq      = state.contact.inquiries || [];

const b    = filterBookingsForReport(allBookings, rf);
const regs = allRegs.filter(x => inRange(x.at));
const inq  = allInq.filter(x => inRange(x.at));

const students  = state.studentEnv.students   || [];
const media     = state.media                 || [];
const courses   = state.academy.courses       || [];
const videos    = state.studentEnv.videos     || [];
const documents = state.studentEnv.documents  || [];
const lessons   = state.studentEnv.lessons    || [];

/* ============================================================
   3. BOOKING REVENUE
   ============================================================ */
const confirmed      = b.filter(x => x.status === 'confirmed' || x.status === 'completed');
const totalRevenue   = confirmed.reduce((s,x) => s + (+x.total || 0), 0);
const pendingRevenue = b.filter(x => x.status === 'pending').reduce((s,x) => s + (+x.total || 0), 0);
const thisMonthKey   = now.toISOString().slice(0, 7);
const monthRevenue   = confirmed
    .filter(x => (x.at || '').startsWith(thisMonthKey))
    .reduce((s,x) => s + (+x.total || 0), 0);

/* ============================================================
   4. ACADEMY REVENUE
   ============================================================ */
const regsConfirmed    = regs.filter(x => x.status === 'approved');
const academyRevenue   = regsConfirmed.reduce((s,x) => s + (+x.total || 0), 0);
const academyPending   = regs.filter(x => x.status === 'pending').reduce((s,x) => s + (+x.total || 0), 0);
const academyThisMonth = regsConfirmed
    .filter(x => (x.at || '').startsWith(thisMonthKey))
    .reduce((s,x) => s + (+x.total || 0), 0);
const combinedRevenue  = totalRevenue + academyRevenue;
const combinedPending  = pendingRevenue + academyPending;

/* ============================================================
   5. BREAKDOWN CHARTS
   ============================================================ */
// Package name resolver (falls back to raw string if unknown)
const pkgName = (id) => {
    const pkg = (state.services.packages || []).find(p =>
        String(p._backendId) === String(id) || String(p.id) === String(id)
    );
    return pkg?.name || ('Package #' + id);
};

const byPkg = {};
b.forEach(x => {
    let label = 'No package';
    const svc = (x.services && x.services[0]) || '';
    const m = String(svc).match(/^Package #(\d+)$/);
    if (m) label = pkgName(m[1]);
    else if (svc) label = svc;
    if (x.total) byPkg[label] = (byPkg[label] || 0) + (+x.total || 0);
});

const byEvent = {};
b.forEach(x => {
    const key = x.event || 'Unspecified';
    byEvent[key] = (byEvent[key] || 0) + (+x.total || 0);
});

/* ============================================================
   6. INQUIRY STATS
   ============================================================ */
const inqByStatus = {
    new:      inq.filter(x => x.status === 'new').length,
    pending:  inq.filter(x => x.status === 'pending').length,
    resolved: inq.filter(x => x.status === 'resolved').length,
};
const inqByType = {
    inquiry: inq.filter(x => x.type === 'inquiry').length,
    report:  inq.filter(x => x.type === 'report').length,
};
const needsReply = inq.filter(needsAdminAttention).length;

/* ============================================================
   7. MEDIA SIZE
   ============================================================ */
const totalMediaKB = media.reduce((s,m) => {
    const kb = parseInt(String(m.size || '0').replace(/[^0-9]/g,'')) || 0;
    return s + kb;
}, 0);

/* ============================================================
   8. TOP COURSES (source of truth = students list)
   ============================================================ */
const courseCounts = {};
students.forEach(s => {
    if (s.status !== 'Active') return;
    String(s.courses || '')
        .split(',')
        .map(x => x.trim())
        .filter(Boolean)
        .forEach(id => {
            const n = parseInt(id, 10);
            if (Number.isNaN(n)) return;
            courseCounts[n] = (courseCounts[n] || 0) + 1;
        });
});
const topCourses = Object.entries(courseCounts)
    .map(([id, count]) => ({
        id: Number(id),
        count,
        name: (courses.find(c => String(c.id) === String(id)) || {}).name || ('#' + id),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

/* ============================================================
   9. HELPERS
   ============================================================ */
const stat = (label, value, sub) =>
    '<div class="card stat">' +
        '<span class="lbl">' + esc(label) + '</span>' +
        '<span class="val">' + esc(String(value)) + '</span>' +
        (sub ? '<span class="row">' + sub + '</span>' : '') +
    '</div>';

const barRow = (key, value, max) => {
    const pct = max > 0 ? Math.round(value / max * 100) : 0;
    return '<div class="hbar">' +
        '<span>' + esc(key) + '</span>' +
        '<div class="track"><div class="fill" style="width:' + pct + '%"></div></div>' +
        '<b>' + money(value) + '</b>' +
    '</div>';
};

/* ============================================================
   10. RENDER
   ============================================================ */
return (
    /* ---- Date range bar ---- */
    '<div class="toolbar" style="margin-bottom:14px">' +
        '<span class="micro" style="margin-right:6px">Period:</span>' +
        '<select class="inp" data-rptfilter="range" style="width:auto">' +
            '<option value="all"       ' + (rf.range === 'all'       ? 'selected' : '') + '>All time</option>' +
            '<option value="thisMonth" ' + (rf.range === 'thisMonth' ? 'selected' : '') + '>This month</option>' +
            '<option value="lastMonth" ' + (rf.range === 'lastMonth' ? 'selected' : '') + '>Last month</option>' +
            '<option value="last3"     ' + (rf.range === 'last3'     ? 'selected' : '') + '>Last 3 months</option>' +
            '<option value="last6"     ' + (rf.range === 'last6'     ? 'selected' : '') + '>Last 6 months</option>' +
            '<option value="thisYear"  ' + (rf.range === 'thisYear'  ? 'selected' : '') + '>This year</option>' +
            '<option value="custom"    ' + (rf.range === 'custom'    ? 'selected' : '') + '>Custom…</option>' +
        '</select>' +
        (rf.range === 'custom'
            ? '<input class="inp" type="date" value="' + esc(rf.from) + '" data-rptfilter="from" style="width:auto">' +
              '<span style="color:var(--mut2);font-size:12px">to</span>' +
              '<input class="inp" type="date" value="' + esc(rf.to)   + '" data-rptfilter="to"   style="width:auto">'
            : '') +
        '<div class="spacer"></div>' +
        '<span class="micro">' + b.length + ' bookings · ' + regs.length + ' registrations · ' + inq.length + ' inquiries</span>' +
    '</div>' +

    /* ---- Export toolbar ---- */
    '<div class="toolbar">' +
        '<button class="btn" data-action="export-bookings">' + ic('download') + 'Bookings CSV</button>' +
        '<button class="btn" data-action="export-regs">'     + ic('download') + 'Academy CSV</button>' +
        '<button class="btn" data-action="export-inq">'      + ic('download') + 'Inquiries CSV</button>' +
        '<div class="spacer"></div>' +
        '<button class="btn" data-action="backup-now" title="Exports admin panel settings only — NOT your Supabase database">' + ic('download') + 'Admin Settings Backup</button>' +
    '</div>' +

    /* ---- Top stats ---- */
    '<div class="grid g4">' +
        stat('Bookings', b.length,
            'Pending <b style="color:var(--warn)">' + b.filter(x => x.status === 'pending').length + '</b> · Confirmed: ' + confirmed.length) +
        stat('Academy', regs.length,
            'Pending <b style="color:var(--warn)">' + regs.filter(x => x.status === 'pending').length + '</b> · Confirmed: ' + regsConfirmed.length) +
        stat('Confirmed Revenue', combinedRevenue.toLocaleString() + ' ETB',
            'Bookings: ' + totalRevenue.toLocaleString() + ' · Academy: ' + academyRevenue.toLocaleString()) +
        stat('Pending Revenue', combinedPending.toLocaleString() + ' ETB',
            'Bookings: ' + pendingRevenue.toLocaleString() + ' · Academy: ' + academyPending.toLocaleString()) +
    '</div>' +

    /* ---- Revenue breakdown ---- */
    '<div class="grid g2" style="margin-top:18px">' +
        card('Revenue by Event Type',
            Object.keys(byEvent).length === 0
                ? '<div class="empty">No bookings in this period.</div>'
                : (() => {
                    const max = Math.max(...Object.values(byEvent), 1);
                    return Object.entries(byEvent)
                        .sort((a, b) => b[1] - a[1])
                        .map(([k, v]) => barRow(k, v, max))
                        .join('');
                })()
        ) +
        card('Revenue by Package',
            Object.keys(byPkg).length === 0
                ? '<div class="empty">No package sales in this period.</div>'
                : (() => {
                    const max = Math.max(...Object.values(byPkg), 1);
                    return Object.entries(byPkg)
                        .sort((a, b) => b[1] - a[1])
                        .map(([k, v]) => barRow(k, v, max))
                        .join('');
                })()
        ) +
    '</div>' +

    /* ---- Academy + Inquiries ---- */
    '<div class="grid g2" style="margin-top:18px">' +
        card('Academy Summary',
            '<div class="kv">' +
                '<dt>Students</dt><dd><b style="color:var(--ok)">' +
                    students.filter(s => s.status === 'Active').length + ' active</b> · ' +
                    students.filter(s => s.status === 'Blocked').length + ' blocked · ' +
                    students.filter(s => s.status === 'Expired').length + ' expired</dd>' +
                '<dt>Enrollments</dt><dd>' + regs.length + ' total · <b style="color:var(--warn)">' +
                    regs.filter(r => r.status === 'pending').length + ' pending</b></dd>' +
                '<dt>Academy Revenue</dt><dd><b>' + money(academyRevenue) + '</b> confirmed · ' +
                    money(academyThisMonth) + ' this month</dd>' +
                '<dt>Content</dt><dd>' + videos.length + ' videos · ' + documents.length +
                    ' documents · ' + lessons.length + ' lessons</dd>' +
                '<dt>Media</dt><dd>' + media.length + ' files · ' + totalMediaKB.toLocaleString() + ' KB</dd>' +
            '</div>'
        ) +
        card('Inquiries & Support',
            '<div class="kv">' +
                '<dt>By Status</dt><dd><b>' + inqByStatus.new + '</b> new · ' +
                    inqByStatus.pending + ' pending · <b style="color:var(--ok)">' +
                    inqByStatus.resolved + '</b> resolved</dd>' +
                '<dt>By Type</dt><dd>' + inqByType.inquiry + ' inquiries · ' +
                    inqByType.report + ' reports</dd>' +
                '<dt>Needs Reply</dt><dd>' + (needsReply > 0
                    ? '<b style="color:var(--danger)">' + needsReply + '</b> awaiting response'
                    : '<span style="color:var(--ok)">All caught up</span>') + '</dd>' +
                '<dt>Pending Revenue</dt><dd>' + money(pendingRevenue + academyPending) + '</dd>' +
            '</div>'
        ) +
    '</div>' +

    /* ---- Bottom row: Top Courses + Activity ---- */
    (topCourses.length || state.activity.length
        ? '<div class="grid g2 reports-bottom" style="margin-top:18px;align-items:start">' +
            (topCourses.length
                ? card('Top Courses by Enrollment',
                    '<div class="feed">' +
                        topCourses.map((c, i) =>
                            '<div class="fi"><div class="fic">' + (i + 1) + '</div>' +
                                '<div style="flex:1;min-width:0">' +
                                    '<b>' + esc(c.name) + '</b>' +
                                    '<div class="t">' + c.count + ' active student' + (c.count === 1 ? '' : 's') + '</div>' +
                                '</div>' +
                            '</div>'
                        ).join('') +
                    '</div>'
                  )
                : ''
            ) +
            card('Recent Activity',
                '<div class="feed reports-activity-feed">' +
                    (state.activity.slice(0, 10).map(a =>
                        '<div class="fi"><div class="fic">' + esc((a.type || 'x')[0].toUpperCase()) + '</div>' +
                            '<div style="flex:1;min-width:0">' +
                                '<div>' + esc(a.admin) + ' <b>' + esc(a.action) + '</b></div>' +
                                '<div class="t">' + ago(a.at) + '</div>' +
                            '</div>' +
                        '</div>'
                    ).join('') || '<div class="empty">No activity yet.</div>') +
                '</div>'
            ) +
        '</div>'
        : ''
    )
);
}

PAGES['reports']=()=>'<div id="reports-content">'+renderReportsContent()+'</div>';
