// js/features/rental.js - PAGES['rental/*'] - Coming Soon, Inventory, Booking Calendar
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state, save } from '../core/state.js';
import { esc, ic, money, fdate, uid, toast } from '../core/utils.js';
import { card, badge, fieldInput, settingsForm } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';
import { openModal, closeModal } from '../components/modal.js';
import { render } from '../core/router.js';


export function rentalItemFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
return '<form data-form="entity" data-entity="rentalItems" data-id="'+(item?item.id:'')+'">'+
ha('Item Name',{k:'name',l:'Name (English)'},{k:'nameAm',l:'Name (Amharic / አማርኛ)'})+
ha('Description',{k:'desc',l:'Description (English)',t:'textarea'},{k:'descAm',l:'Description (Amharic / አማርኛ)',t:'textarea'})+
hf({k:'img',l:'Image',t:'media'},item?item.img:'')+
hf({k:'day',l:'Daily Rate',t:'number'},item?item.day:'')+
hf({k:'week',l:'Weekly Rate',t:'number'},item?item.week:'')+
hf({k:'month',l:'Monthly Rate',t:'number'},item?item.month:'')+
ha('Condition Notes',{k:'cond',l:'Condition (English)'},{k:'condAm',l:'Condition (Amharic / አማርኛ)'})+
hf({k:'deposit',l:'Deposit Amount',t:'number'},item?item.deposit:'')+
hf({k:'availability',l:'Availability',t:'select',def:'available',o:[{v:'available',l:'Available'},{v:'rented',l:'Currently Rented'},{v:'maintenance',l:'Maintenance'},{v:'retired',l:'Retired (hidden from client)'}]},item?item.availability:'available')+
hf({k:'returnDate',l:'Expected Return Date (only if Currently Rented)',t:'date'},item?item.returnDate:'')+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Visible</span><label class="switch"><input type="checkbox" name="visible" '+(item?(item.visible!==false?'checked':''):'checked')+'><span></span></label></label></div>'+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
PAGES['rental/soon']=()=>{
const cur=state.rental.comingSoon;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,cur[e.k])+hf(a,cur[a.k])+'</div></details>';
const tg=(k,l)=>'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>'+esc(l)+'</span><label class="switch"><input type="checkbox" name="'+k+'" '+(cur[k]?'checked':'')+'><span></span></label></label></div>';
const form='<form data-form="settings" data-path="rental.comingSoon">'+
tg('enabled','Coming Soon Toggle')+
ha('Heading (e.g. Rental Coming Soon)',{k:'title',l:'Heading (English)'},{k:'titleAm',l:'Heading (Amharic / አማርኛ)'})+
ha('Message',{k:'message',l:'Message (English)',t:'textarea'},{k:'messageAm',l:'Message (Amharic / አማርኛ)',t:'textarea'})+
tg('countdown','Enable Countdown Timer')+
hf({k:'countdownTo',l:'Countdown Target Date & Time (used when Countdown Timer is ON)',t:'datetime-local'},cur.countdownTo||'')+
tg('notify','Enable "Notify Me" Email Capture')+
hf({k:'background',l:'Background Image',t:'media'},cur.background)+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
const subs=state.rentalSubscribers||[];
const subRows=subs.map((s,i)=>'<tr><td style="width:32px"><input type="checkbox" class="rental-subscriber-rowchk" data-idx="'+i+'" value="'+esc(s.email)+'"></td><td>'+esc(s.email)+'</td><td>'+fdate(s.at)+'</td></tr>').join('')||'<tr><td colspan="3"><div class="empty">No subscribers yet.</div></td></tr>';
const subCard='<div class="toolbar" style="margin-bottom:10px">'+
    '<button class="btn sm" data-action="rental-sub-export" '+(!subs.length?'disabled style="opacity:.4;pointer-events:none"':'')+'>'+ic('download')+'Export CSV</button>'+
    '<button class="btn sm" data-action="rental-sub-email" '+(!subs.length?'disabled style="opacity:.4;pointer-events:none"':'')+'>'+ic('mail')+'Email Selected</button>'+
    '<div class="spacer"></div><span class="micro">'+subs.length+' subscriber(s)</span></div>'+
    '<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:32px"><input type="checkbox" id="rentalSubSelectAll" '+(!subs.length?'disabled':'')+'></th><th>Email</th><th>Joined</th></tr></thead><tbody>'+subRows+'</tbody></table></div>';
return '<div class="grid g2" style="align-items:start">'+card('Coming Soon Mode',form)+card('Rental Notify-Me Subscribers',subCard)+'</div>';
};
PAGES['rental/inventory']=()=>entityToolbar('rentalItems')+entityList('rentalItems');
/* ============================================================
   RENTAL BOOKING CALENDAR — Sub-task 3A
   Read-only monthly view + rental list + filters + stats.
   Data sources: state.shopOrders (kind:'rental') + state.rental.inventory.
   ============================================================ */
function __calState() {
  window.__cal = window.__cal || {};
  if (!window.__cal.month) {
    const d = new Date();
    window.__cal.month = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
  }
  if (!window.__cal.filters) {
    window.__cal.filters = { status:'all', itemId:'all', q:'', from:'', to:'' };
  }
  return window.__cal;
}

function __calOrders() {
  const orders = Array.isArray(state.shopOrders) ? state.shopOrders : [];
  return orders.filter(o => o && o.kind === 'rental' && o.rental);
}

function __calTodayISO() { return new Date().toISOString().slice(0,10); }

function __calMonthRange(monthKey) {
  const [y,m] = monthKey.split('-').map(Number);
  return { first: new Date(y, m-1, 1), last: new Date(y, m, 0), y, m };
}

function __calISO(date) {
  return date.getFullYear() + '-' +
    String(date.getMonth()+1).padStart(2,'0') + '-' +
    String(date.getDate()).padStart(2,'0');
}

function __calItemCount() {
  return (Array.isArray(state.rental?.inventory) ? state.rental.inventory : [])
    .filter(i => i.visible !== false && String(i.availability||'available') !== 'retired')
    .length;
}

function __calBuildDayMap(monthKey) {
  const map = {};
  const { first, last } = __calMonthRange(monthKey);
  const totalDays = last.getDate();
  for (let d = 1; d <= totalDays; d++) {
    map[__calISO(new Date(first.getFullYear(), first.getMonth(), d))] = [];
  }
  const activeStatuses = new Set(['verified','active','returned','completed']);
  __calOrders().forEach(o => {
    if (!activeStatuses.has(o.status)) return;
    const s = o.rental.startDate ? new Date(o.rental.startDate) : null;
    const e = o.rental.endDate   ? new Date(o.rental.endDate)   : null;
    if (!s || !e) return;
    for (let t = s.getTime(); t <= e.getTime(); t += 864e5) {
      const key = __calISO(new Date(t));
      if (map[key]) map[key].push(o);
    }
  });
  return map;
}

function __calRentalItems() {
  return (Array.isArray(state.rental?.inventory) ? state.rental.inventory : [])
    .filter(i => i.visible !== false && String(i.availability||'available') !== 'retired');
}

function __calBlocksForDate(iso) {
  const out = [];
  __calRentalItems().forEach(it => {
    if (String(it.availability||'available') === 'maintenance') {
      out.push({ item: it, type: 'maintenance', block: null });
      return;
    }
    const blocks = Array.isArray(it.blockedDates) ? it.blockedDates : [];
            blocks.forEach(b => {
            if (!b || !b.start || !b.end) return;
            if (b.type === 'booking') return;
            if (iso >= b.start && iso <= b.end) {
                out.push({ item: it, type: b.type === 'maintenance' ? 'maintenance' : 'manual', block: b });
            }
        });
  });
  return out;
}

async function __calPersistItems() {
  save();
  if (window.API?.siteSettings?.updateRentalItems) {
    try {
      await window.API.siteSettings.updateRentalItems(state.rental.inventory);
    } catch (e) {
      console.warn('[blocks] save failed:', e.message);
      toast('Saved locally; client sync failed: ' + e.message, 'warn');
    }
  }
}

function __calAddBlock(itemId, start, end, reason) {
  const items = state.rental.inventory || [];
  const it = items.find(x => String(x.id) === String(itemId));
  if (!it) { toast('Item not found', 'warn'); return; }
  if (!it.blockedDates) it.blockedDates = [];
  it.blockedDates.push({
    id: uid(),
    start: String(start),
    end: String(end),
    type: 'manual',
    reason: String(reason || '')
  });
  __calPersistItems();
  toast('Date block added');
}

function __calRemoveBlock(itemId, blockId) {
  const items = state.rental.inventory || [];
  const it = items.find(x => String(x.id) === String(itemId));
  if (!it || !Array.isArray(it.blockedDates)) return;
  it.blockedDates = it.blockedDates.filter(b => String(b.id) !== String(blockId));
  __calPersistItems();
  toast('Date block removed', 'warn');
}


async function __calReconcileBookingBlocks(silent) {
  if (!window.API?.siteSettings?.updateRentalItems) {
    if (!silent) toast('Backend not ready', 'warn');
    return;
  }
  const items = Array.isArray(state.rental?.inventory) ? state.rental.inventory : [];
  const orders = (Array.isArray(state.shopOrders) ? state.shopOrders : [])
    .filter(o => o && o.kind === 'rental' && o.rental && o.rental.itemId);
  const activeStatuses = new Set(['verified', 'active']);
  let changed = false;

  // 1. Ensure every verified/active booking has a matching block
  orders.forEach(o => {
    if (!activeStatuses.has(o.status)) return;
    const item = items.find(x => String(x.id) === String(o.rental.itemId));
    if (!item) return;
    if (!Array.isArray(item.blockedDates)) item.blockedDates = [];
    const blockId = 'order-' + String(o.id);
    const block = {
      id: blockId,
      start: o.rental.startDate,
      end: o.rental.endDate,
      type: 'booking',
      reason: 'Rental order ' + String(o.id)
    };
    const bi = item.blockedDates.findIndex(b => b.id === blockId);
    if (bi > -1) {
      const cur = item.blockedDates[bi];
      if (cur.start !== block.start || cur.end !== block.end || cur.type !== 'booking') {
        item.blockedDates[bi] = block;
        changed = true;
      }
    } else {
      item.blockedDates.push(block);
      changed = true;
    }
    if (o.status === 'active' && item.availability !== 'rented') {
      item.availability = 'rented';
      item.returnDate = o.rental.endDate || '';
      changed = true;
    }
  });

  // 2. Remove blocks for orders that are no longer verified/active
  orders.forEach(o => {
    if (activeStatuses.has(o.status)) return;
    const item = items.find(x => String(x.id) === String(o.rental.itemId));
    if (!item || !Array.isArray(item.blockedDates)) return;
    const blockId = 'order-' + String(o.id);
    const before = item.blockedDates.length;
    item.blockedDates = item.blockedDates.filter(b => b.id !== blockId);
    if (item.blockedDates.length !== before) changed = true;
  });

  if (!changed) {
    if (!silent) toast('Booking blocks already up to date');
    return;
  }
  save();
  try {
    await window.API.siteSettings.updateRentalItems(items);
    console.log('[booking-blocks] ✅ reconciled');
    if (!silent) toast('Booking blocks synced to client');
  } catch (e) {
    console.warn('[booking-blocks] reconcile failed:', e.message);
    if (!silent) toast('Reconcile sync failed: ' + e.message, 'warn');
  }
}

function __calStats() {
  const orders = __calOrders();
  const today = __calTodayISO();
  const thisMonthKey = today.slice(0,7);
  const upcomingCutoff = new Date(Date.now() + 7*864e5).toISOString().slice(0,10);
  const active   = orders.filter(o => o.status === 'active');
  const upcoming = orders.filter(o => o.status === 'verified'
    && o.rental.startDate >= today && o.rental.startDate <= upcomingCutoff);
  const overdue  = orders.filter(o => o.status === 'active'
    && o.rental.endDate && o.rental.endDate < today);
  const monthRev = orders.filter(o =>
      ['verified','active','returned','completed'].includes(o.status)
      && o.rental.startDate && o.rental.startDate.slice(0,7) === thisMonthKey
    ).reduce((s,o) => s + (Number(o.total) || 0), 0);
  return { active, upcoming, overdue, monthRev };
}

function __calRenderStatsRow() {
  const { active, upcoming, overdue, monthRev } = __calStats();
  const overdueStyle = overdue.length ? 'color:var(--danger);font-weight:800' : '';
  return `<div class="grid g4" style="margin-bottom:16px">
    <div class="card stat"><span class="lbl">Active Rentals</span><span class="val">${active.length}</span></div>
    <div class="card stat"><span class="lbl">Upcoming (7 days)</span><span class="val">${upcoming.length}</span></div>
    <div class="card stat"><span class="lbl">Overdue Returns</span><span class="val" style="${overdueStyle}">${overdue.length}</span></div>
    <div class="card stat"><span class="lbl">Revenue This Month</span><span class="val" style="font-size:20px">${money(monthRev)}</span></div>
  </div>`;
}

function __calRenderToolbar() {
  const { month, filters } = __calState();
  const [y,m] = month.split('-').map(Number);
  const monthLabel = new Date(y, m-1, 1).toLocaleDateString('en-GB', { month:'long', year:'numeric' });
  const items = Array.isArray(state.rental?.inventory) ? state.rental.inventory : [];
  return `<div class="toolbar" style="margin-bottom:14px">
    <button class="btn sm" data-action="cal-prev" title="Previous month">${ic('up')}</button>
    <span class="micro" style="min-width:180px;text-align:center;font-size:12px">${esc(monthLabel)}</span>
    <button class="btn sm" data-action="cal-next" title="Next month">${ic('down')}</button>
    <button class="btn sm" data-action="cal-today">Today</button>
    <div class="spacer"></div>
    <select class="inp" data-cal-filter="status" style="width:auto">
      <option value="all">All statuses</option>
      ${['pending','verified','active','returned','completed','cancelled','refunded'].map(s =>
        `<option value="${s}" ${filters.status===s?'selected':''}>${s}</option>`).join('')}
    </select>
    <select class="inp" data-cal-filter="itemId" style="width:auto">
      <option value="all">All items</option>
      ${items.map(i => `<option value="${esc(String(i.id))}" ${String(filters.itemId)===String(i.id)?'selected':''}>${esc(i.name||i.id)}</option>`).join('')}
    </select>
    <input class="inp" type="date" data-cal-filter="from" value="${esc(filters.from)}" style="width:auto" title="From date">
    <input class="inp" type="date" data-cal-filter="to" value="${esc(filters.to)}" style="width:auto" title="To date">
    <input class="inp" placeholder="Search customer / item…" value="${esc(filters.q)}" data-cal-filter="q">
    <button class="btn sm" data-action="cal-clear">Clear</button>
    <button class="btn sm" data-action="cal-refresh">${ic('reset')}Refresh</button>
    <button class="btn sm" data-action="cal-reconcile" title="Push all verified bookings to the client">${ic('check')}Sync to Client</button>
  </div>`;
}

function __calRenderGrid(monthKey) {
  const { first } = __calMonthRange(monthKey);
  const dayMap = __calBuildDayMap(monthKey);
  const totalItems = __calItemCount() || 1;
  const todayISO = __calTodayISO();
  const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const header = weekdays.map(d => `<div class="cal-head">${d}</div>`).join('');
  const startDow = (first.getDay() + 6) % 7;
  const blanks = Array.from({length: startDow}, () => `<div class="cal-cell cal-blank"></div>`).join('');
  const cells = Object.keys(dayMap).sort().map(iso => {
    const bookings = dayMap[iso];
    const count = bookings.length;
    const day = Number(iso.slice(8,10));
    const isToday = iso === todayISO;
    const blocks = __calBlocksForDate(iso);
    let cls = 'cal-cell';
    if (isToday) cls += ' today';
    if (count === 0) cls += ' avail';
    else if (count >= totalItems) cls += ' full';
    else cls += ' partial';
    if (blocks.length) cls += ' has-block';
    const bars = bookings.slice(0,3).map(() => `<span class="cal-bar"></span>`).join('');
    const countLabel = count ? `${count} booking${count>1?'s':''}` : '';
    const blockDot = blocks.length
      ? `<span class="cal-block-dot" title="${blocks.length} block(s)"></span>`
      : '';
    return `<div class="${cls}" data-action="cal-day" data-date="${iso}">
      <div class="cal-day-num">${day}</div>
      ${blockDot}
      ${bars ? `<div class="cal-bars">${bars}</div>` : ''}
      ${countLabel ? `<div class="cal-count">${countLabel}</div>` : ''}
    </div>`;
  }).join('');
  return `<div class="cal-grid">${header}${blanks}${cells}</div>`;
}

function __calRenderList() {
  const { filters } = __calState();
  let list = __calOrders();
  if (filters.status !== 'all') list = list.filter(o => o.status === filters.status);
  if (filters.itemId !== 'all') list = list.filter(o => String(o.rental.itemId) === String(filters.itemId));
  if (filters.q) {
    const q = filters.q.toLowerCase();
    list = list.filter(o =>
      String(o.customer?.name||'').toLowerCase().includes(q) ||
      String(o.rental?.itemName||'').toLowerCase().includes(q)
    );
  }
  if (filters.from) list = list.filter(o => o.rental.startDate >= filters.from);
  if (filters.to)   list = list.filter(o => o.rental.startDate <= filters.to);
  list.sort((a,b) => String(a.rental.startDate||'').localeCompare(String(b.rental.startDate||'')));
  const badgeMap = {pending:'warn',verified:'info',active:'gold',returned:'ok',completed:'ok',cancelled:'danger',refunded:'danger',processing:'gold',fulfilled:'ok',delivered:'ok'};
  const rows = list.map(o => {
    const cls = badgeMap[o.status] || 'mut';
    return `<tr>
      <td><b>${esc(o.rental.itemName||'·')}</b></td>
      <td>${esc(o.customer?.name||'·')}<div class="t" style="color:var(--mut2)">${esc(o.customer?.email||'')}</div></td>
      <td>${esc(o.rental.startDate||'·')}</td>
      <td>${esc(o.rental.endDate||'·')}</td>
      <td>${esc(String(o.rental.days||0))} day(s) · ${esc(o.rental.durationType||'daily')}</td>
      <td><b>${money(Number(o.total)||0)}</b></td>
      <td><span class="badge ${cls}">${esc(o.status||'·')}</span></td>
      <td><button class="btn sm" data-action="shop-order-view" data-id="${esc(o.id)}">${ic('eye')}View</button></td>
    </tr>`;
  }).join('') || `<tr><td colspan="8"><div class="empty">No rental bookings match.</div></td></tr>`;
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr>
    <th>Item</th><th>Customer</th><th>Start</th><th>End</th><th>Duration</th><th>Total</th><th>Status</th><th></th>
  </tr></thead><tbody>${rows}</tbody></table></div>`;
}

function __calOpenDay(iso) {
  const orders = __calOrders().filter(o => {
    if (!o.rental?.startDate || !o.rental?.endDate) return false;
    return iso >= o.rental.startDate && iso <= o.rental.endDate
      && ['verified','active','returned','completed'].includes(o.status);
  });
  const blocks = __calBlocksForDate(iso);
  const rentalItems = __calRentalItems();

  const bookingsHtml = orders.length
    ? orders.map(o => `
        <div class="fi">
          <div class="fic">${ic('key')}</div>
          <div style="flex:1;min-width:0">
            <b>${esc(o.rental.itemName||'')}</b> <span class="badge gold">Booking</span>
            <div class="t">${esc(o.customer?.name||'')} · ${esc(o.customer?.email||'')}</div>
            <div class="t">${esc(o.rental.startDate||'')} → ${esc(o.rental.endDate||'')} · ${esc(String(o.rental.days||0))} day(s)</div>
          </div>
          <button class="btn sm" data-action="shop-order-view" data-id="${esc(o.id)}">${ic('eye')}View</button>
        </div>`).join('')
    : `<div class="empty" style="padding:20px 0">No bookings on this day.</div>`;

  const blocksHtml = blocks.length
    ? blocks.map(({ item, block, type }) => {
        const isMaint = type === 'maintenance';
        return `<div class="fi">
          <div class="fic">${ic(isMaint ? 'shield' : 'x')}</div>
          <div style="flex:1;min-width:0">
            <b>${esc(item.name||item.id)}</b>
            <span class="badge ${isMaint ? 'danger' : 'mut'}">${isMaint ? 'Maintenance' : 'Manual Block'}</span>
            ${block && block.reason ? `<div class="t">Reason: ${esc(block.reason)}</div>` : ''}
            ${block ? `<div class="t">${esc(block.start)} → ${esc(block.end)}</div>` : ''}
          </div>
          ${block ? `<button class="mini danger" title="Remove block" data-action="cal-block-del" data-item="${esc(String(item.id))}" data-block="${esc(String(block.id))}">${ic('trash')}</button>` : ''}
        </div>`;
      }).join('')
    : `<div class="empty" style="padding:20px 0">No manual or maintenance blocks.</div>`;

  const itemOptions = rentalItems.map(it =>
    `<option value="${esc(String(it.id))}">${esc(it.name||it.id)}</option>`).join('');

  const addForm = rentalItems.length
    ? `<div style="border:1px solid rgba(255,255,255,.10);border-radius:14px;padding:14px;background:rgba(255,255,255,.03)">
        <div class="micro" style="margin-bottom:10px">Add Manual Block</div>
        <div class="field"><label>Item</label>
          <select class="inp" id="calBlockItem">${itemOptions}</select>
        </div>
        <div class="frm-row">
          <div class="field"><label>From</label>
            <input class="inp" type="date" id="calBlockStart" value="${esc(iso)}">
          </div>
          <div class="field"><label>To</label>
            <input class="inp" type="date" id="calBlockEnd" value="${esc(iso)}">
          </div>
        </div>
        <div class="field"><label>Reason (optional)</label>
          <input class="inp" id="calBlockReason" placeholder="Maintenance, personal use, holiday…">
        </div>
        <button class="btn primary sm" data-action="cal-block-add">${ic('plus')}Add Block</button>
      </div>`
    : `<div class="empty">No rental items to block.</div>`;

  openModal(
    `<div class="modal-h"><h3>${esc(iso)} — Day Detail</h3>
      <div class="card-actions"><button class="mini" data-action="modal-close">${ic('x')}</button></div>
    </div>
    <div class="modal-b">
      <div class="sec-title" style="margin-top:0">Bookings (${orders.length})</div>
      <div class="feed">${bookingsHtml}</div>

      <div class="sec-title">Blocks (${blocks.length})</div>
      <div class="feed">${blocksHtml}</div>

      <div class="sec-title">Add Manual Block</div>
      ${addForm}
    </div>`
  );
}

let __calCalendarRouteActive = false;
window.addEventListener('hashchange', () => {
  const [module, section] = location.hash.replace(/^#\/?/, '').split('/');
  __calCalendarRouteActive = module === 'rental' && section === 'calendar';
});

PAGES['rental/calendar'] = () => {
  __calState();
  if (!__calCalendarRouteActive) {
    __calCalendarRouteActive = true;
    setTimeout(() => { __calReconcileBookingBlocks(true); }, 400);
  }
  return __calRenderStatsRow()
    + card('Booking Calendar', __calRenderToolbar() + __calRenderGrid(window.__cal.month))
    + '<div style="margin-top:18px">' + card('Rental Bookings', __calRenderList()) + '</div>';
};

// --- Calendar click handler (isolated from the main switch) ---------------
document.addEventListener('click', e => {
  const a = e.target.closest('[data-action]');
  if (!a) return;
  const act = a.dataset.action;
  if (!act || !act.startsWith('cal-')) return;
  const _cal = __calState();
  const [y,m] = _cal.month.split('-').map(Number);
  if (act === 'cal-prev') {
    const d = new Date(y, m-2, 1);
    _cal.month = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
    render(); return;
  }
  if (act === 'cal-next') {
    const d = new Date(y, m, 1);
    _cal.month = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
    render(); return;
  }
  if (act === 'cal-today') {
    const d = new Date();
    _cal.month = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
    render(); return;
  }
  if (act === 'cal-clear') {
    _cal.filters = { status:'all', itemId:'all', q:'', from:'', to:'' };
    render(); return;
  }
  if (act === 'cal-refresh') {
    (async () => {
      try {
        const r = await window.API.shopOrders.list();
        state.shopOrders = r?.data?.orders || [];
        save();
        toast(state.shopOrders.length + ' order(s) loaded');
        await __calReconcileBookingBlocks(true);
        render();
      } catch (err) {
        toast('Refresh failed: ' + (err.message||'unknown'), 'err');
      }
    })();
    return;
  }
  if (act === 'cal-reconcile') {
    a.disabled = true;
    const orig = a.innerHTML;
    a.innerHTML = ic('reset') + 'Syncing…';
    (async () => {
      try {
        const r = await window.API.shopOrders.list();
        state.shopOrders = r?.data?.orders || [];
        save();
        await __calReconcileBookingBlocks(false);
      } catch (err) {
        toast('Sync failed: ' + (err.message||'unknown'), 'err');
      } finally {
        a.disabled = false;
        a.innerHTML = orig;
        render();
      }
    })();
    return;
  }
  if (act === 'cal-day') { __calOpenDay(a.dataset.date); return; }
  if (act === 'cal-block-add') {
    const itemEl = document.getElementById('calBlockItem');
    const startEl = document.getElementById('calBlockStart');
    const endEl = document.getElementById('calBlockEnd');
    const reasonEl = document.getElementById('calBlockReason');
    const itemId = itemEl?.value || '';
    const start = startEl?.value || '';
    const end = endEl?.value || '';
    const reason = reasonEl?.value || '';
    if (!itemId || !start || !end) { toast('Item, start date and end date are required', 'warn'); return; }
    if (end < start) { toast('End date must be on or after start date', 'warn'); return; }
    __calAddBlock(itemId, start, end, reason);
    closeModal();
    render();
    return;
  }
  if (act === 'cal-block-del') {
    __calRemoveBlock(a.dataset.item, a.dataset.block);
    closeModal();
    render();
    return;
  }
});

// --- Calendar filter change handler ---------------------------------------
document.addEventListener('change', e => {
  const t = e.target;
  if (!t.matches || !t.matches('[data-cal-filter]')) return;
  const _cal = __calState();
  _cal.filters[t.dataset.calFilter] = t.value;
  render();
});

// --- Calendar search input (debounced) ------------------------------------
(function(){
  let timer;
  document.addEventListener('input', e => {
    const t = e.target;
    if (!t.matches || !t.matches('input[data-cal-filter="q"]')) return;
    clearTimeout(timer);
    const val = t.value;
    timer = setTimeout(() => {
      const _cal = __calState();
      _cal.filters.q = val;
      render();
      setTimeout(() => {
        const el = document.querySelector('input[data-cal-filter="q"]');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      }, 0);
    }, 300);
  });
})();
