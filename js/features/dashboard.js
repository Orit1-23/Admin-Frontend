// js/features/dashboard.js - PAGES['dashboard']
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, money, ago, fdate, roleLabel } from '../core/utils.js';
import { card, badge } from '../components/ui-builder.js';


PAGES['dashboard']=()=>{
const b=state.bookings,r=state.academy.registrations,q=state.contact.inquiries;
const today=new Date().toDateString();
const bT=b.filter(x=>new Date(x.at).toDateString()===today).length,bM=b.filter(x=>Date.now()-new Date(x.at)<30*864e5).length;
const rT=r.filter(x=>new Date(x.at).toDateString()===today).length,rM=r.filter(x=>Date.now()-new Date(x.at)<30*864e5).length;
const rev=b.filter(x=>x.status!=='cancelled').reduce((s,x)=>s+ +x.total,0)+r.filter(x=>x.status!=='rejected').reduce((s,x)=>s+ +x.total,0);
const traffic=Array.isArray(state.traffic)?state.traffic:Array(12).fill(0);
const trafficLabels=Array.isArray(state.trafficLabels)?state.trafficLabels:[];
const chartValues=traffic.map(value=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0);
const max=Math.max(1,...chartValues);
const chartPoints=chartValues.map((value,index)=>{
const x=((index+.5)/Math.max(1,chartValues.length))*1200;
const y=220-(value/max)*160;
return {x,y,value,month:trafficLabels[index]||'—'};
});
const linePath=chartPoints.reduce((path,point,index)=>{
if(index===0)return 'M '+point.x+' '+point.y;
const previous=chartPoints[index-1],midpoint=(previous.x+point.x)/2;
return path+' C '+midpoint+' '+previous.y+' '+midpoint+' '+point.y+' '+point.x+' '+point.y;
},'');
const areaPath=chartPoints.length?linePath+' L '+chartPoints[chartPoints.length-1].x+' 220 L '+chartPoints[0].x+' 220 Z':'';
const gridLines=[60,100,140,180,220].map(y=>'<line x1="0" y1="'+y+'" x2="1200" y2="'+y+'"></line>').join('');
const lineDots=chartPoints.map(point=>'<circle cx="'+point.x+'" cy="'+point.y+'" r="5"><title>'+esc(point.month+' — '+point.value+' bookings')+'</title></circle>').join('');
return '<div class="grid g4">'+
'<div class="card stat"><span class="lbl">Booking Inquiries</span><span class="val">'+b.length+'</span><span class="row">Today <b>'+bT+'</b> · Month <b>'+bM+'</b> · Pending <b style="color:var(--warn)">'+b.filter(x=>x.status==='pending').length+'</b></span></div>'+
'<div class="card stat"><span class="lbl">Academy Registrations</span><span class="val">'+r.length+'</span><span class="row">Today <b>'+rT+'</b> · Month <b>'+rM+'</b> · Pending <b style="color:var(--warn)">'+r.filter(x=>x.status==='pending').length+'</b></span></div>'+
'<div class="card stat"><span class="lbl">Contact Inquiries</span><span class="val">'+q.length+'</span><span class="row">New <b>'+q.filter(x=>x.status==='new').length+'</b> · Pending <b>'+q.filter(x=>x.status==='pending').length+'</b> · Resolved <b style="color:var(--ok)">'+q.filter(x=>x.status==='resolved').length+'</b></span></div>'+
'<div class="card stat"><span class="lbl">Revenue Snapshot</span><span class="val">'+rev.toLocaleString()+'</span><span class="row">ETB · Bookings + Academy (all time)</span></div></div>'+
'<div class="grid g2" style="margin-top:18px">'+
card('Booking Inquiries by Month','<div class="chart chart-combo" role="img" aria-label="Monthly number of booking inquiries over the last 12 months, shown as bars and a smoothed trend line"><svg class="chart-line" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bookingTrendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#8bd5ff" stop-opacity=".18"></stop><stop offset="100%" stop-color="#8bd5ff" stop-opacity="0"></stop></linearGradient></defs><g class="chart-grid">'+gridLines+'</g><path class="chart-area" d="'+areaPath+'"></path><path class="chart-trend-line" d="'+linePath+'"></path><g class="chart-points">'+lineDots+'</g></svg>'+chartPoints.map((point)=>{
const {month,value:v}=point;
const height=v?Math.max(8,Math.round(v/max*84)):2;
const title=month+' — '+v+' booking'+(v===1?'':'s');
return '<div class="bar" style="height:'+height+'%" title="'+esc(title)+'" aria-label="'+esc(title)+'"><span class="chart-value">'+v+'</span><i>'+esc(month)+'</i></div>';
}).join('')+'</div><div class="chart-legend"><span><i class="legend-bar"></i> Monthly bookings</span><span><i class="legend-line"></i> Trend</span><span class="chart-period">Last 12 months</span></div>')+
(state.auth && state.auth.role === 'viewer' ? '' : card('Quick Actions','<div class="grid g2" style="gap:10px">'+
    '<button class="btn" data-action="entity-new" data-entity="coreServices">'+ic('plus')+'Add Service</button>'+
    '<button class="btn" data-action="entity-new" data-entity="packages">'+ic('plus')+'Add Package</button>'+
    '<button class="btn" data-action="entity-new" data-entity="courses">'+ic('plus')+'Add New Course</button>'+
    '<button class="btn" data-action="entity-new" data-entity="projects">'+ic('plus')+'Add Portfolio Project</button>'+
    '<a class="btn" href="#/services/inbox">'+ic('briefcase')+'Review Pending Bookings</a>'+
    '<a class="btn" href="#/academy/enrollment">'+ic('student')+'Review Enrollment Requests</a>'+
    '<a class="btn" href="#/contact/inbox">'+ic('mail')+'Open Inquiry Inbox</a>'+
'</div>'))+
'</div>'+
'<div class="grid g3" style="margin-top:18px">'+
card('Recent Activity','<div class="feed">'+state.activity.slice(0,7).map(a=>'<div class="fi"><div class="fic">'+esc((a.type||'x')[0].toUpperCase())+'</div><div><div>'+esc(a.admin)+' <b>'+esc(a.action)+'</b></div><div class="t">'+ago(a.at)+'</div></div></div>').join('')+'</div>')+
card('Latest Submissions','<div class="feed">'+[...state.bookings.slice(0,2).map(x=>({t:'Booking '+x.ref+' · '+x.client,s:badge(x.status),at:x.at})),...state.academy.registrations.slice(0,2).map(x=>({t:'Registration '+x.ref+' · '+x.student,s:badge(x.status),at:x.at})),...state.contact.inquiries.slice(0,2).map(x=>({t:'Inquiry · '+x.subject,s:badge(x.status),at:x.at}))].sort((a,b)=>new Date(b.at)-new Date(a.at)).map(x=>'<div class="fi"><div class="fic">'+ic('clock')+'</div><div style="flex:1;min-width:0"><div>'+esc(x.t)+'</div><div class="t">'+ago(x.at)+'</div></div>'+x.s+'</div>').join('')+'</div>')+
'<div class="grid" style="gap:18px">'+
card('System Health','<div class="kv"><dt>Storage Used</dt><dd><div class="prog" style="margin:5px 0"><div style="width:'+Math.min(100,Math.round(new Blob([JSON.stringify(state)]).size/5e6*100))+'%"></div></div>'+Math.round(new Blob([JSON.stringify(state)]).size/1024)+' KB of ~5 MB</dd><dt>Backup Status</dt><dd>'+(state.settings.backup.auto?'<span class="badge ok">auto · '+esc(state.settings.backup.schedule)+'</span>':'<span class="badge warn">manual only</span>')+' <span style="color:var(--mut2)">last: '+fdate(state.settings.backup.lastBackup)+'</span></dd><dt>Media Files</dt><dd>'+state.media.length+' files</dd></div>')+
card('Admin Profile','<div class="kv"><dt>Name</dt><dd><b>'+esc(state.auth?state.auth.name:'')+'</b></dd><dt>Email</dt><dd>'+esc(state.auth?state.auth.email:'')+'</dd><dt>Role</dt><dd><span class="badge gold">'+esc(roleLabel(state.auth?state.auth.role:''))+'</span></dd></div><div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-action="self-pass">'+ic('lock')+'Change Password</button><button class="btn dark" data-action="logout">'+ic('logout')+'Logout</button></div>')+
'</div></div>';
};
