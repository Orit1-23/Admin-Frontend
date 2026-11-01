// js/features/services.js - PAGES['services/*'] + service/package forms + booking PDF
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, money, fdate, formatBookingTime, ago, PH_OPTS } from '../core/utils.js';
import { card, badge, fieldInput, settingsForm } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';

export function buildBookingPdf(booking){
    const escPdf = s => String(s == null ? '' : s).replace(/[^\x20-\x7E]/g,'-').replace(/([()\\])/g,'\\$1');
    const money = n => Number(n||0).toLocaleString() + ' ETB';
    const fdate = d => d ? new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '·';
    const fdt   = d => d ? new Date(d).toLocaleString('en-GB') : '·';

    const lines = [];
    let y = 720;
    const push = (size, txt, align) => {
        const x = align === 'right' ? 490 : (align === 'center' ? 150 : 60);
        lines.push(`BT /F1 ${size} Tf ${x} ${y} Td (${escPdf(txt)}) Tj ET`);
        y -= size + 8;
    };
    const rule = () => { lines.push(`0.85 0.85 0.85 RG 60 ${y+4} m 540 ${y+4} l S`); y -= 8; };

    // Header
    push(24, 'ORIT PRODUCTION', 'center');
    push(12, 'Booking Receipt', 'center');
    y -= 10; rule();

    // Identifiers
    push(11, `Booking Ref: ${booking.ref || '·'}`);
    push(11, `Received: ${fdt(booking.at)}`);
    push(11, `Status: ${String(booking.status||'').toUpperCase()}`);
    y -= 6; rule();

    // Client block
    push(12, 'Client');
    push(10, `Name: ${booking.client || '·'}`);
    push(10, `Phone: ${booking.phone || '·'}`);
    push(10, `Email: ${booking.email || '·'}`);
    push(10, `Address: ${booking.address || '·'}`);
    y -= 6; rule();

    // Event block
    push(12, 'Event');
    push(10, `Event Type: ${booking.event || '·'}`);
    push(10, `Occasion Date: ${fdate(booking.date)}`);
    push(10, `Time: ${formatBookingTime(booking.time)}`);
    push(10, `Services: ${Array.isArray(booking.services) ? booking.services.join(', ') : (booking.services||'·')}`);
    if(booking.notes) push(10, `Notes: ${String(booking.notes).slice(0,120)}`);
    y -= 6; rule();

    // Totals
    push(14, `Total: ${money(booking.total)}`, 'right');
    y -= 20;

    // Footer
    push(9, 'This is a system-generated receipt. No signature required.');
    push(9, 'ORIT PRODUCTION · 0912066616 · hello@oritproduction.com');

    const stream = lines.join('\n');
    const objs = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objs[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objs[5] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (let i = 1; i <= 5; i++) { offsets[i] = pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
    const xref = pdf.length;
    pdf += `xref\n0 6\n0000000000 65535 f \n`;
    for (let i = 1; i <= 5; i++) pdf += String(offsets[i]).padStart(10,'0') + ' 00000 n \n';
    pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return pdf;
}
export function eventTypeFormHtml(item){
const v=item?esc(item.name||''):'';
const va=item?esc(item.nameAm||''):'';
return '<form data-form="entity" data-entity="eventTypes" data-id="'+(item?item.id:'')+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Event Type Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Name (English)</label><input class="inp" name="name" value="'+v+'" required></div><div class="field"><label>Name (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+va+'"></div></div></details><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function coreServiceFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
return '<form data-form="entity" data-entity="coreServices" data-id="'+(item?item.id:'')+'">'+
'<div class="field"><label>Service Cover Image (optional)</label>'+fieldInput({k:'img',t:'media'},item?item.img:'')+'<div class="help">If set, this image replaces the icon on the client services page.</div></div>'+
'<div class="field"><label>Phosphor Icon (shown when no image)</label>'+fieldInput({k:'icon',t:'select',o:PH_OPTS},item?item.icon:'')+'</div><details class="hero-acc"><summary class="hero-acc-h"><span>Service Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Name (English)</label><input class="inp" name="name" value="'+v('name')+'" required></div><div class="field"><label>Name (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+v('nameAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Short Description</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Short Description (English)</label><input class="inp" name="short" value="'+v('short')+'"></div><div class="field"><label>Short Description (Amharic / አማርኛ)</label><input class="inp" name="shortAm" value="'+v('shortAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Price Label</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Price Label (English)</label><input class="inp" name="price" value="'+v('price')+'" placeholder="From 5,000 ETB / Custom"></div><div class="field"><label>Price Label (Amharic / አማርኛ)</label><input class="inp" name="priceAm" value="'+v('priceAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Feature List (one per line)</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Features (English)</label><textarea class="inp" name="features" rows="4">'+v('features')+'</textarea></div><div class="field"><label>Features (Amharic / አማርኛ)</label><textarea class="inp" name="featuresAm" rows="4">'+v('featuresAm')+'</textarea></div></div></details><div class="field"><label>Estimated Duration</label><input class="inp" name="estimatedDuration" value="'+v('estimatedDuration')+'" placeholder="e.g. 2 hours, 3 days"></div><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function packageTypeFormHtml(item){
const v=item?esc(item.name||''):'';
const va=item?esc(item.nameAm||''):'';
return '<form data-form="entity" data-entity="packageTypes" data-id="'+(item?item.id:'')+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Name (English)</label><input class="inp" name="name" value="'+v+'" required></div><div class="field"><label>Name (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+va+'"></div></div></details><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function packageFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const typeOpts=state.services.packageTypes.map(t=>({v:t.id,l:t.name}));
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
return '<form data-form="entity" data-entity="packages" data-id="'+(item?item.id:'')+'">'+
ha('Package Name',{k:'name',l:'Name (English)'},{k:'nameAm',l:'Name (Amharic / አማርኛ)'})+
hf({k:'type',l:'Package Type',t:'select',o:typeOpts},item?item.type:'')+
ha('Description',{k:'desc',l:'Description (English)',t:'textarea'},{k:'descAm',l:'Description (Amharic / አማርኛ)',t:'textarea'})+
ha('Price (ETB, blank = Custom)',{k:'price',l:'Price (English)',t:'number'},{k:'priceAm',l:'Price Label (Amharic / አማርኛ)'})+
ha('Duration',{k:'duration',l:'Duration (English)'},{k:'durationAm',l:'Duration (Amharic / አማርኛ)'})+
ha('Feature Bullets (one per line)',{k:'features',l:'Features (English)',t:'textarea'},{k:'featuresAm',l:'Features (Amharic / አማርኛ)',t:'textarea'})+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Show "POPULAR" Badge</span><label class="switch"><input type="checkbox" name="popular" '+(item&&item.popular?'checked':'')+'><span></span></label></label></div>'+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Published</span><label class="switch"><input type="checkbox" name="visible" '+(item?(item.visible!==false?'checked':''):'checked')+'><span></span></label></label></div>'+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
PAGES['services/page']=()=>{
const cur=state.services.page;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,cur[e.k])+hf(a,cur[a.k])+'</div></details>';
const form='<form data-form="settings" data-path="services.page">'+
ha('Button Label',{k:'bookNowTopLabel',l:'Button Label (English)'},{k:'bookNowTopLabelAm',l:'Button Label (Amharic / አማርኛ)'})+
ha('Page Header',{k:'header',l:'Header (English)'},{k:'headerAm',l:'Header (Amharic / አማርኛ)'})+
ha('Intro Text',{k:'intro',l:'Intro (English)',t:'textarea'},{k:'introAm',l:'Intro (Amharic / አማርኛ)',t:'textarea'})+
ha('Packages Section Heading',{k:'packagesHeading',l:'Heading (English)'},{k:'packagesHeadingAm',l:'Heading (Amharic / አማርኛ)'})+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
return card('Global Page Settings',form);
};
PAGES['services/events']=()=>entityToolbar('eventTypes')+entityList('eventTypes')+'<div class="note" style="margin-top:14px">This list auto-populates the Event Type dropdown in the client booking modal.</div>';
PAGES['services/core']=()=>entityToolbar('coreServices')+entityList('coreServices');
PAGES['services/ptypes']=()=>entityToolbar('packageTypes')+entityList('packageTypes');
PAGES['services/packages']=()=>entityToolbar('packages')+entityList('packages')+'<div class="note" style="margin-top:14px">Client shows Basic / Premium (POPULAR badge, scaled card) / Enterprise exactly as configured here.</div>';
PAGES['services/form']=()=>{
const cur=state.services.form;
const systemRequired=new Set(['fullName','date']);
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,cur[e.k])+hf(a,cur[a.k])+'</div></details>';
const form='<form data-form="settings" data-path="services.form">'+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Allow Multiple Services</span><label class="switch"><input type="checkbox" name="allowMulti" '+(cur.allowMulti?'checked':'')+'><span></span></label></label></div>'+
ha('Submit Button Text',{k:'submitText',l:'Text (English)'},{k:'submitTextAm',l:'Text (Amharic / አማርኛ)'})+
ha('Success Title',{k:'successTitle',l:'Title (English)'},{k:'successTitleAm',l:'Title (Amharic / አማርኛ)'})+
ha('Success Message',{k:'successMessage',l:'Message (English)',t:'textarea'},{k:'successMessageAm',l:'Message (Amharic / አማርኛ)',t:'textarea'})+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
return '<div class="grid g2">'+card('Booking Modal Fields','<div class="note">Core booking details are always required. Optional fields can be enabled or disabled here.</div>'+state.services.form.fields.map((f,i)=>systemRequired.has(f.k)?'<div style="display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--hair)"><div style="flex:1;min-width:0"><b>'+esc(f.label)+'</b></div><span class="micro" style="color:var(--gold)">System required</span></div>':'<div style="display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--hair)"><div style="flex:1;min-width:0"><b>'+esc(f.label)+'</b></div><span class="micro">Enabled</span><label class="switch"><input type="checkbox" data-bind="services.form.fields.'+i+'.enabled" '+(f.enabled?'checked':'')+'><span></span></label><span class="micro">Required</span><label class="switch"><input type="checkbox" data-bind="services.form.fields.'+i+'.required" '+(f.required?'checked':'')+'><span></span></label></div>').join('')+form)+'</div>';
};
PAGES['services/inbox']=()=>{
const st=Object.assign({status:'all',q:'',event:'all'},window.__bf||{});
let list=state.bookings.filter(b=>(st.status==='all'||b.status===st.status)&&(st.event==='all'||b.event===st.event)&&(!st.q||((b.client||'')+(b.ref||'')+(b.event||'')).toLowerCase().includes(st.q.toLowerCase())));
return '<div class="toolbar"><select class="inp" data-bfilter="status"><option value="all">All Statuses</option>'+['pending','confirmed','cancelled','completed'].map(s=>'<option '+(st.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select><input class="inp" placeholder="Search client / ref…" value="'+esc(st.q)+'" data-bfilter="q"><select class="inp" data-bfilter="event"><option value="all">All Events</option>'+state.services.eventTypes.map(e=>'<option '+(st.event===e.name?'selected':'')+'>'+esc(e.name)+'</option>').join('')+'</select><div class="spacer"></div><button class="btn" data-action="export-bookings">'+ic('download')+'Export CSV</button></div>'+
'<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th><input type="checkbox" data-action="sel-all" data-kind="booking"></th><th>Ref</th><th>Client</th><th>Event</th><th>Occasion</th><th>Time</th><th>Services</th><th>Total</th><th>Status</th><th>Received</th><th></th></tr></thead><tbody>'+
(list.map(b=>'<tr><td><input type="checkbox" class="rowchk" data-kind="booking" data-id="'+b.id+'"></td><td><b>'+esc(b.ref)+'</b></td><td>'+esc(b.client)+'<div class="t" style="color:var(--mut2)">'+esc(b.phone)+'</div></td><td>'+esc(b.event)+'</td><td>'+fdate(b.date)+'</td><td>'+esc(formatBookingTime(b.time))+'</td><td style="max-width:180px">'+b.services.map(esc).join(', ')+'</td><td><b>'+money(b.total)+'</b></td><td>'+badge(b.status)+'</td><td class="t" style="color:var(--mut2)">'+ago(b.at)+'</td><td><button class="btn sm" data-action="booking-detail" data-id="'+b.id+'">'+ic('eye')+'View</button></td></tr>').join('')||'<tr><td colspan="11"><div class="empty">No bookings match the filter.</div></td></tr>')+
'</tbody></table></div></div>'+
'<div class="toolbar" style="margin-top:12px"><button class="btn sm" data-action="bulk-booking" data-status="confirmed">'+ic('check')+'Confirm</button><button class="btn sm" data-action="bulk-booking" data-status="cancelled">'+ic('x')+'Cancel</button><button class="btn sm danger" data-action="bulk-booking" data-status="__del">'+ic('trash')+'Delete</button></div>';
};
