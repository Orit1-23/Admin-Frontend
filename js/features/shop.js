// js/features/shop.js - PAGES['shop/*'] - Coming Soon, Products, Orders
// (split from the original Admin-Frontend/js/script.js - logic unchanged)

import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, money, fdt,fdate } from '../core/utils.js';
import { card, badge, fieldInput, settingsForm } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';



export function productFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
const tg=(k,l)=>'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>'+esc(l)+'</span><label class="switch"><input type="checkbox" name="'+k+'" '+(item&&item[k]?'checked':'')+'><span></span></label></label></div>';
return '<form data-form="entity" data-entity="products" data-id="'+(item?item.id:'')+'">'+
ha('Product Name',{k:'name',l:'Name (English)'},{k:'nameAm',l:'Name (Amharic / አማርኛ)'})+
ha('Description',{k:'desc',l:'Description (English)',t:'textarea'},{k:'descAm',l:'Description (Amharic / አማርኛ)',t:'textarea'})+
hf({k:'img',l:'Image',t:'media'},item?item.img:'')+
hf({k:'price',l:'Price',t:'number'},item?item.price:'')+
hf({k:'sale',l:'Sale Price',t:'number'},item?item.sale:'')+
hf({k:'stock',l:'Inventory / Stock',t:'number'},item?item.stock:'')+
hf({k:'variations',l:'Variants — one per line, format  Name: Option1, Option2',t:'textarea',rows:3},item?item.variations:'')+
'<div class="help" style="margin:-8px 0 12px;font-size:11px;color:var(--mut2)">Example: Size: S, M, L<br>Color: Red, Blue</div>'+
tg('digital','Digital Download')+
hf({k:'digitalFile',l:'Digital File (link shown to buyer after purchase)',t:'media'},item?item.digitalFile:'')+
hf({k:'shipping',l:'Shipping Settings'},item?item.shipping:'')+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Visible</span><label class="switch"><input type="checkbox" name="visible" '+(item?(item.visible!==false?'checked':''):'checked')+'><span></span></label></label></div>'+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function renderShopOrdersTable(){
const _orders=Array.isArray(state.shopOrders)?state.shopOrders:[];
const _st=window.__of||{status:'all',q:''};
const _filtered=_orders.filter(o=>(_st.status==='all'||o.status===_st.status)&&(!_st.q||((o.customer?.name||'')+(o.customer?.email||'')+o.id).toLowerCase().includes(_st.q.toLowerCase())));
const _statusBadge=s=>{
    const map={pending:'warn',confirmed:'info',verified:'info',processing:'info',active:'info',shipped:'gold',fulfilled:'ok',delivered:'ok',returned:'ok',completed:'ok',cancelled:'danger',refunded:'danger'};
    return '<span class="badge '+(map[s]||'mut')+'">'+esc(s||'—')+'</span>';
};
const _rows=_filtered.map(o=>{
    const total=Number(o.total)||0;
    const itemCount=Array.isArray(o.items)?o.items.reduce((s,it)=>s+(Number(it.qty)||0),0):0;
    const when=o.createdAt?fdt(o.createdAt):'·';
    return '<tr>'+
        '<td><b>'+esc(o.id||'·')+'</b></td>'+
        '<td>'+esc(o.customer?.name||'·')+'<div class="t" style="color:var(--mut2)">'+esc(o.customer?.email||'')+'</div></td>'+
        '<td>'+esc(String(itemCount))+' item(s)</td>'+
        '<td><b>'+money(total)+'</b></td>'+
        '<td>'+_statusBadge(o.status)+'</td>'+
        '<td class="t" style="color:var(--mut2)">'+when+'</td>'+
        '<td><div class="row-actions"><button class="btn sm" data-action="shop-order-view" data-id="'+esc(o.id)+'">'+ic('eye')+'View</button></div></td>'+
    '</tr>';
}).join('')||'<tr><td colspan="7"><div class="empty">No orders yet. When customers place orders from the shop page, they will appear here.</div></td></tr>';
const toolbar='<div class="toolbar">'+
    '<select class="inp" data-ofilter="status" style="width:auto">'+
        ['all','pending','verified','processing','active','returned','completed','fulfilled','delivered','cancelled','refunded'].map(s=>'<option value="'+s+'" '+(_st.status===s?'selected':'')+'>'+s+'</option>').join('')+
    '</select>'+
    '<input class="inp" placeholder="Search order / customer…" value="'+esc(_st.q)+'" data-ofilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn" data-action="shop-orders-refresh">'+ic('reset')+'Refresh</button>'+
'</div>';
const summary='<div class="grid g4" style="margin-bottom:16px">'+
    '<div class="card stat"><span class="lbl">Total</span><span class="val">'+_orders.length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending Verification</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Revenue</span><span class="val" style="font-size:20px">'+money(_orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(Number(o.total)||0),0))+'</span></div>'+
'</div>';
const table='<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Received</th><th></th></tr></thead><tbody>'+_rows+'</tbody></table></div></div>';
return table;
}

PAGES['shop/orders']=()=>{
const _orders=Array.isArray(state.shopOrders)?state.shopOrders:[];
const summary='<div class="grid g4" style="margin-bottom:16px">'+
    '<div class="card stat"><span class="lbl">Total</span><span class="val">'+_orders.length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Confirmed</span><span class="val">'+_orders.filter(o=>o.status==='confirmed').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Revenue</span><span class="val" style="font-size:20px">'+money(_orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(Number(o.total)||0),0))+'</span></div>'+
'</div>';
const _st=window.__of||{status:'all',q:''};
const toolbar='<div class="toolbar">'+
    '<select class="inp" data-ofilter="status" style="width:auto">'+
        ['all','pending','verified','processing','active','returned','completed','fulfilled','delivered','cancelled','refunded'].map(s=>'<option value="'+s+'" '+(_st.status===s?'selected':'')+'>'+s+'</option>').join('')+
    '</select>'+
    '<input class="inp" placeholder="Search order / customer…" value="'+esc(_st.q)+'" data-ofilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn" data-action="shop-orders-refresh">'+ic('reset')+'Refresh</button>'+
'</div>';
return summary+toolbar+'<div id="shop-orders-table">'+renderShopOrdersTable()+'</div>';
};
PAGES['shop/orders']=()=>{
const _orders=Array.isArray(state.shopOrders)?state.shopOrders:[];
const _st=window.__of||{status:'all',q:''};
const _statusOptions=Array.from(new Set([
    'all','pending','confirmed','verified','processing','fulfilled','shipped','delivered',
    'active','returned','completed','cancelled','refunded',
    ..._orders.map(o=>o.status).filter(Boolean)
]));
const _filtered=_orders.filter(o=>(_st.status==='all'||o.status===_st.status)&&(!_st.q||((o.customer?.name||'')+(o.customer?.email||'')+o.id).toLowerCase().includes(_st.q.toLowerCase())));
const _statusBadge=s=>{
    const map={pending:'warn',confirmed:'info',verified:'info',processing:'info',active:'info',shipped:'gold',fulfilled:'ok',delivered:'ok',returned:'ok',completed:'ok',cancelled:'danger',refunded:'danger'};
    return '<span class="badge '+(map[s]||'mut')+'">'+esc(s||'—')+'</span>';
};
const _rows=_filtered.map(o=>{
    const total=Number(o.total)||0;
    const itemCount=Array.isArray(o.items)?o.items.reduce((s,it)=>s+(Number(it.qty)||0),0):0;
    const when=o.createdAt?fdt(o.createdAt):'·';
    return '<tr>'+
        '<td><b>'+esc(o.id||'·')+'</b></td>'+
        '<td>'+esc(o.customer?.name||'·')+'<div class="t" style="color:var(--mut2)">'+esc(o.customer?.email||'')+'</div></td>'+
        '<td>'+esc(String(itemCount))+' item(s)</td>'+
        '<td><b>'+money(total)+'</b></td>'+
        '<td>'+_statusBadge(o.status)+'</td>'+
        '<td class="t" style="color:var(--mut2)">'+when+'</td>'+
        '<td><div class="row-actions"><button class="btn sm" data-action="shop-order-view" data-id="'+esc(o.id)+'">'+ic('eye')+'View</button></div></td>'+
    '</tr>';
}).join('')||'<tr><td colspan="7"><div class="empty">No orders yet. When customers place orders from the shop page, they will appear here.</div></td></tr>';
const toolbar='<div class="toolbar">'+
    '<select class="inp" data-ofilter="status" style="width:auto">'+
        ['all','pending','verified','processing','active','returned','completed','fulfilled','delivered','cancelled','refunded'].map(s=>'<option value="'+s+'" '+(_st.status===s?'selected':'')+'>'+s+'</option>').join('')+
    '</select>'+
    '<input class="inp" placeholder="Search order / customer…" value="'+esc(_st.q)+'" data-ofilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn" data-action="shop-orders-refresh">'+ic('reset')+'Refresh</button>'+
'</div>';
const summary='<div class="grid g4" style="margin-bottom:16px">'+
    '<div class="card stat"><span class="lbl">Total</span><span class="val">'+_orders.length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Confirmed</span><span class="val">'+_orders.filter(o=>o.status==='confirmed').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Revenue</span><span class="val" style="font-size:20px">'+money(_orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(Number(o.total)||0),0))+'</span></div>'+
'</div>';
const table='<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Received</th><th></th></tr></thead><tbody>'+_rows+'</tbody></table></div></div>';
return summary+toolbar+'<div id="shop-orders-table">'+table+'</div>';
};

PAGES['shop/orders']=()=>{
const _orders=Array.isArray(state.shopOrders)?state.shopOrders:[];
const _st=window.__of||{status:'all',q:''};
const summary='<div class="grid g4" style="margin-bottom:16px">'+
    '<div class="card stat"><span class="lbl">Total</span><span class="val">'+_orders.length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Confirmed</span><span class="val">'+_orders.filter(o=>o.status==='confirmed').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Revenue</span><span class="val" style="font-size:20px">'+money(_orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(Number(o.total)||0),0))+'</span></div>'+
'</div>';
const toolbar='<div class="toolbar">'+
    '<select class="inp" data-ofilter="status" style="width:auto">'+
        ['all','pending','confirmed','verified','processing','fulfilled','shipped','delivered','active','returned','completed','cancelled','refunded'].map(s=>'<option value="'+s+'" '+(_st.status===s?'selected':'')+'>'+s+'</option>').join('')+
    '</select>'+
    '<input class="inp" placeholder="Search order / customer…" value="'+esc(_st.q)+'" data-ofilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn" data-action="shop-orders-refresh">'+ic('reset')+'Refresh</button>'+
'</div>';
return summary+toolbar+'<div id="shop-orders-table">'+renderShopOrdersTable()+'</div>';
};

PAGES['shop/orders']=()=>{
const _orders=Array.isArray(state.shopOrders)?state.shopOrders:[];
const _st=window.__of||{status:'all',q:''};
const summary='<div class="grid g4" style="margin-bottom:16px">'+
    '<div class="card stat"><span class="lbl">Total</span><span class="val">'+_orders.length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Confirmed</span><span class="val">'+_orders.filter(o=>o.status==='confirmed').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Revenue</span><span class="val" style="font-size:20px">'+money(_orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(Number(o.total)||0),0))+'</span></div>'+
'</div>';
const toolbar='<div class="toolbar">'+
    '<select class="inp" data-ofilter="status" style="width:auto">'+
        _statusOptions.map(s=>'<option value="'+esc(s)+'" '+(_st.status===s?'selected':'')+'>'+esc(s)+'</option>').join('')+
    '</select>'+
    '<input class="inp" placeholder="Search order / customer…" value="'+esc(_st.q)+'" data-ofilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn" data-action="shop-orders-refresh">'+ic('reset')+'Refresh</button>'+
'</div>';
return summary+toolbar+'<div id="shop-orders-table">'+renderShopOrdersTable()+'</div>';
};
PAGES['shop/orders']=()=>{
const _orders=Array.isArray(state.shopOrders)?state.shopOrders:[];
const _st=window.__of||{status:'all',q:''};
const _statusOptions=Array.from(new Set([
    'all','pending','confirmed','verified','processing','fulfilled','shipped','delivered',
    'active','returned','completed','cancelled','refunded',
    ..._orders.map(o=>o.status).filter(Boolean)
]));
const _filtered=_orders.filter(o=>(_st.status==='all'||o.status===_st.status)&&(!_st.q||((o.customer?.name||'')+(o.customer?.email||'')+o.id).toLowerCase().includes(_st.q.toLowerCase())));
const _statusBadge=s=>{
    const map={pending:'warn',confirmed:'info',verified:'info',processing:'info',active:'info',shipped:'gold',fulfilled:'ok',delivered:'ok',returned:'ok',completed:'ok',cancelled:'danger',refunded:'danger'};
    return '<span class="badge '+(map[s]||'mut')+'">'+esc(s||'—')+'</span>';
};
const _rows=_filtered.map(o=>{
    const total=Number(o.total)||0;
    const itemCount=Array.isArray(o.items)?o.items.reduce((s,it)=>s+(Number(it.qty)||0),0):0;
    const when=o.createdAt?fdt(o.createdAt):'·';
    return '<tr>'+
        '<td><b>'+esc(o.id||'·')+'</b></td>'+
        '<td>'+esc(o.customer?.name||'·')+'<div class="t" style="color:var(--mut2)">'+esc(o.customer?.email||'')+'</div></td>'+
        '<td>'+esc(String(itemCount))+' item(s)</td>'+
        '<td><b>'+money(total)+'</b></td>'+
        '<td>'+_statusBadge(o.status)+'</td>'+
        '<td class="t" style="color:var(--mut2)">'+when+'</td>'+
        '<td><div class="row-actions"><button class="btn sm" data-action="shop-order-view" data-id="'+esc(o.id)+'">'+ic('eye')+'View</button></div></td>'+
    '</tr>';
}).join('')||'<tr><td colspan="7"><div class="empty">No orders yet. When customers place orders from the shop page, they will appear here.</div></td></tr>';
const toolbar='<div class="toolbar">'+
    '<select class="inp" data-ofilter="status" style="width:auto">'+
        _statusOptions.map(s=>'<option value="'+esc(s)+'" '+(_st.status===s?'selected':'')+'>'+esc(s)+'</option>').join('')+
    '</select>'+
    '<input class="inp" placeholder="Search order / customer…" value="'+esc(_st.q)+'" data-ofilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn" data-action="shop-orders-refresh">'+ic('reset')+'Refresh</button>'+
'</div>';
const summary='<div class="grid g4" style="margin-bottom:16px">'+
    '<div class="card stat"><span class="lbl">Total</span><span class="val">'+_orders.length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Confirmed</span><span class="val">'+_orders.filter(o=>o.status==='confirmed').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Revenue</span><span class="val" style="font-size:20px">'+money(_orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(Number(o.total)||0),0))+'</span></div>'+
'</div>';
const table='<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Received</th><th></th></tr></thead><tbody>'+_rows+'</tbody></table></div></div>';
return summary+toolbar+'<div id="shop-orders-table">'+table+'</div>';
};
PAGES['shop/soon']=()=>{
const cur=state.shop.comingSoon;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,cur[e.k])+hf(a,cur[a.k])+'</div></details>';
const tg=(k,l)=>'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>'+esc(l)+'</span><label class="switch"><input type="checkbox" name="'+k+'" '+(cur[k]?'checked':'')+'><span></span></label></label></div>';
const form='<form data-form="settings" data-path="shop.comingSoon">'+
tg('enabled','Coming Soon Toggle')+
ha('Heading (e.g. Shop Coming Soon)',{k:'title',l:'Heading (English)'},{k:'titleAm',l:'Heading (Amharic / አማርኛ)'})+
ha('Message',{k:'message',l:'Message (English)',t:'textarea'},{k:'messageAm',l:'Message (Amharic / አማርኛ)',t:'textarea'})+
tg('countdown','Countdown Timer')+
hf({k:'countdownTo',l:'Countdown Target Date & Time (used when Countdown Timer is ON)',t:'datetime-local'},cur.countdownTo||'')+
tg('notify','"Notify Me" Email Capture')+
hf({k:'background',l:'Background Image',t:'media'},cur.background)+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
const subs=state.shop.subscribers||[];
const subRows=subs.map((s,i)=>'<tr><td style="width:32px"><input type="checkbox" class="subscriber-rowchk" data-idx="'+i+'" value="'+esc(s.email)+'"></td><td>'+esc(s.email)+'</td><td>'+fdate(s.at)+'</td></tr>').join('')||'<tr><td colspan="3"><div class="empty">No subscribers yet.</div></td></tr>';
const subCard='<div class="toolbar" style="margin-bottom:10px">'+
    '<button class="btn sm" data-action="sub-export-csv" '+(!subs.length?'disabled style="opacity:.4;pointer-events:none"':'')+'>'+ic('download')+'Export CSV</button>'+
    '<button class="btn sm" data-action="sub-email-selected" '+(!subs.length?'disabled style="opacity:.4;pointer-events:none"':'')+'>'+ic('mail')+'Email Selected</button>'+
    '<div class="spacer"></div><span class="micro">'+subs.length+' subscriber(s)</span></div>'+
    '<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:32px"><input type="checkbox" id="subSelectAll" '+(!subs.length?'disabled':'')+'></th><th>Email</th><th>Joined</th></tr></thead><tbody>'+subRows+'</tbody></table></div>';
return '<div class="grid g2" style="align-items:start">'+card('Coming Soon Mode',form)+card('Notify-Me Subscribers',subCard)+'</div>';
};
PAGES['shop/products']=()=>'<div class="note">Pre-build for the future storefront. Products saved here go live when Coming Soon mode is switched off.</div>'+entityToolbar('products')+entityList('products');
PAGES['shop/orders']=()=>{
const _orders=Array.isArray(state.shopOrders)?state.shopOrders:[];
const _st=window.__of||{status:'all',q:''};
const _statusOptions=Array.from(new Set([
    'all','pending','confirmed','verified','processing','fulfilled','shipped','delivered',
    'active','returned','completed','cancelled','refunded',
    ..._orders.map(o=>o.status).filter(Boolean)
]));
const _filtered=_orders.filter(o=>(_st.status==='all'||o.status===_st.status)&&(!_st.q||((o.customer?.name||'')+(o.customer?.email||'')+o.id).toLowerCase().includes(_st.q.toLowerCase())));
const _statusBadge=s=>{
    const map={pending:'warn',confirmed:'info',verified:'info',processing:'info',active:'info',shipped:'gold',fulfilled:'ok',delivered:'ok',returned:'ok',completed:'ok',cancelled:'danger',refunded:'danger'};
    return '<span class="badge '+(map[s]||'mut')+'">'+esc(s||'—')+'</span>';
};
const _rows=_filtered.map(o=>{
    const total=Number(o.total)||0;
    const itemCount=Array.isArray(o.items)?o.items.reduce((s,it)=>s+(Number(it.qty)||0),0):0;
    const when=o.createdAt?fdt(o.createdAt):'·';
    return '<tr>'+
        '<td><b>'+esc(o.id||'·')+'</b></td>'+
        '<td>'+esc(o.customer?.name||'·')+'<div class="t" style="color:var(--mut2)">'+esc(o.customer?.email||'')+'</div></td>'+
        '<td>'+esc(String(itemCount))+' item(s)</td>'+
        '<td><b>'+money(total)+'</b></td>'+
        '<td>'+_statusBadge(o.status)+'</td>'+
        '<td class="t" style="color:var(--mut2)">'+when+'</td>'+
        '<td><div class="row-actions"><button class="btn sm" data-action="shop-order-view" data-id="'+esc(o.id)+'">'+ic('eye')+'View</button></div></td>'+
    '</tr>';
}).join('')||'<tr><td colspan="7"><div class="empty">No orders yet. When customers place orders from the shop page, they will appear here.</div></td></tr>';
const toolbar='<div class="toolbar">'+
    '<select class="inp" data-ofilter="status" style="width:auto">'+
        _statusOptions.map(s=>'<option value="'+esc(s)+'" '+(_st.status===s?'selected':'')+'>'+esc(s)+'</option>').join('')+
    '</select>'+
    '<input class="inp" placeholder="Search order / customer…" value="'+esc(_st.q)+'" data-ofilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn" data-action="shop-orders-refresh">'+ic('reset')+'Refresh</button>'+
'</div>';
const summary='<div class="grid g4" style="margin-bottom:16px">'+
    '<div class="card stat"><span class="lbl">Total</span><span class="val">'+_orders.length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Pending</span><span class="val">'+_orders.filter(o=>o.status==='pending').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Confirmed</span><span class="val">'+_orders.filter(o=>o.status==='confirmed').length+'</span></div>'+
    '<div class="card stat"><span class="lbl">Revenue</span><span class="val" style="font-size:20px">'+money(_orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(Number(o.total)||0),0))+'</span></div>'+
'</div>';
const table='<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Received</th><th></th></tr></thead><tbody>'+_rows+'</tbody></table></div></div>';
return summary+toolbar+'<div id="shop-orders-table">'+table+'</div>';
};
