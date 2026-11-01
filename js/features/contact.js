import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, ago, needsAdminAttention } from '../core/utils.js';
import { card, badge, fieldInput, settingsForm, galleryManager } from '../components/ui-builder.js';
// js/features/contact.js - PAGES['contact/*'] - Form, Studio, Direct, Inbox
// (split from the original Admin-Frontend/js/script.js - logic unchanged)

PAGES['contact/form']=()=>'<div class="grid g2">'+card('Inquiry Form Fields',state.contact.form.fields.map((f,i)=>'<div style="display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--hair)"><div style="flex:1;min-width:0"><b>'+esc(f.label)+'</b></div><span class="micro">On</span><label class="switch"><input type="checkbox" data-bind="contact.form.fields.'+i+'.enabled" '+(f.enabled?'checked':'')+'><span></span></label><span class="micro">Req</span><label class="switch"><input type="checkbox" data-bind="contact.form.fields.'+i+'.required" '+(f.required?'checked':'')+'><span></span></label></div>').join('')+settingsForm('contact.form',[{k:'layout',l:'Form Layout',t:'select',o:[{v:'split',l:'Split with studio info'},{v:'centered',l:'Centered'}]},{k:'buttonText',l:'Button Text'},{k:'autoResponse',l:'Auto-Response Email',t:'textarea'}]))+'</div>';
PAGES['contact/studio']=()=>'<div class="grid g2">'+card('Address, Map & Photos',settingsForm('contact.studio',[{k:'address',l:'Address',t:'textarea',rows:2},{k:'map',l:'Map Link (URL or iframe embed)',t:'textarea',rows:2,help:'Paste a Google Maps share link, OR a full iframe embed code — the URL is extracted automatically on save.'},{k:'parking',l:'Parking / Access Instructions',t:'textarea'}])+'<div class="sec-title">Studio Photos</div>'+galleryManager('contact.studio.photos',state.contact.studio.photos))+card('Business Hours',state.contact.studio.hours.map((h,i)=>'<div style="display:grid;grid-template-columns:110px 1fr;gap:10px;margin-bottom:9px"><b style="align-self:center;font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:var(--mut)">'+h.d+'</b><input class="inp" value="'+esc(h.h)+'" data-bind="contact.studio.hours.'+i+'.h"></div>').join('')+'<div class="help" style="font-size:11.5px;color:var(--mut2)">Changes save automatically on blur.</div>')+'</div>';
PAGES['contact/direct']=()=>card('Direct Contact Info',settingsForm('contact.direct',[{k:'phone',l:'Phone Number'},{k:'showPhone',l:'Show Phone',t:'toggle'},{k:'email',l:'Email Address'},{k:'showEmail',l:'Show Email',t:'toggle'},{k:'whatsapp',l:'WhatsApp Number',help:'Use international format with country code (e.g. +251912066616). Local format (0912...) is auto-converted to +251.'},{k:'showWhats',l:'Show WhatsApp',t:'toggle'},{k:'telegram',l:'Telegram Username'},{k:'showTele',l:'Show Telegram',t:'toggle'}]));
PAGES['contact/inbox']=()=>{
const st=window.__if||{status:'all',q:'',type:'all'};
let list=state.contact.inquiries.filter(x=>
    (st.status==='all'||x.status===st.status) &&
    (st.type==='all'||x.type===st.type) &&
    (!st.q||(x.name+x.subject+x.email).toLowerCase().includes(st.q.toLowerCase()))
);
const typeBadge = t => t === 'report'
    ? '<span class="badge danger">Report</span>'
    : '<span class="badge info">Inquiry</span>';
return '<div class="toolbar">'+
'<select class="inp" data-ifilter="type"><option value="all">All Types</option><option value="inquiry" '+(st.type==='inquiry'?'selected':'')+'>Inquiries</option><option value="report" '+(st.type==='report'?'selected':'')+'>Problem Reports</option></select>'+
'<select class="inp" data-ifilter="status"><option value="all">All Statuses</option>'+['new','pending','resolved'].map(s=>'<option '+(st.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select>'+
'<input class="inp" placeholder="Search name / subject / email…" value="'+esc(st.q)+'" data-ifilter="q">'+
'<div class="spacer"></div><button class="btn" data-action="export-inq">'+ic('download')+'Export CSV</button></div>'+
'<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Type</th><th>From</th><th>Subject</th><th>Issue / Service</th><th>Status</th><th>Received</th><th></th></tr></thead><tbody>'+
(list.map(x=>{
    const hot = needsAdminAttention(x);
    const dot = hot ? '<span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#f87171;margin-right:8px;box-shadow:0 0 8px rgba(248,113,113,.7)"></span>' : '';
    const hotBadge = hot ? ' <span class="badge danger">needs reply</span>' : '';
    return '<tr'+(hot?' style="background:rgba(248,113,113,.04)"':'')+'><td><button class="star-btn '+(x.starred?'on':'')+'" data-action="inq-star" data-id="'+x.id+'">★</button></td><td>'+typeBadge(x.type)+'</td><td>'+dot+'<span style="'+(x.read?'':'font-weight:800')+'">'+esc(x.name)+'</span><div class="t" style="color:var(--mut2);font-weight:400">'+esc(x.email)+'</div></td><td style="'+(x.read?'':'font-weight:800')+'">'+esc(x.subject)+'</td><td>'+esc(x.issue_type || x.service || '·')+'</td><td>'+badge(x.status)+hotBadge+'</td><td class="t" style="color:var(--mut2)">'+ago(x.at)+'</td><td><button class="btn sm'+(hot?' primary':'')+'" data-action="inq-detail" data-id="'+x.id+'">'+ic('mail')+'Open</button></td></tr>';
}).join('')||'<tr><td colspan="8"><div class="empty">Inbox zero!</div></td></tr>')
};
