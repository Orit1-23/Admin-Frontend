// js/core/router.js - NAV structure, PAGES registry, route(), render(), setSidebar(), hashchange
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { state } from './state.js';
import { isAdminRole } from './roles.js';
import { PAGES } from './pages.js';
import { $, esc, ic, ago, roleLabel, needsAdminAttention, brandLogo } from './utils.js';
import { card } from '../components/ui-builder.js';
import { entityList } from '../components/tables.js';
/* =============== NAV =============== */
const __rentalPendingCount = () => (state.shopOrders || []).filter(o =>
  o && o.kind === 'rental' && o.status === 'pending'
).length;

export const NAV=[
{id:'dashboard',label:'Dashboard',icon:'grid',roles:['super_admin','content_manager','booking_manager','academy_manager','viewer']},
{id:'home',label:'Home Editor',icon:'home',roles:['super_admin','content_manager'],children:[{id:'hero',label:'Hero Section'},{id:'hero-slides',label:'Hero Slides'},{id:'themes',label:'Site Themes'},{id:'curated',label:'Curated Work'},{id:'proof',label:'Social Proof'},{id:'about-snippet',label:'About Snippet'},{id:'navbar',label:'Navbar & Menu'}]},
{id:'about',label:'About Editor',icon:'book',roles:['super_admin','content_manager'],children:[{id:'story',label:'Our Story'},{id:'team',label:'Team & Photographers'},{id:'studio',label:'Studio & Gear'},{id:'faq',label:'FAQ Manager'}]},
{id:'portfolio',label:'Portfolio',icon:'image',roles:['super_admin','content_manager'],children:[{id:'categories',label:'Categories'},{id:'projects',label:'Project Library'}]},
{id:'services',label:'Services & Booking',icon:'briefcase',roles:['super_admin','booking_manager'],children:[{id:'page',label:'Page Settings'},{id:'events',label:'Event Types'},{id:'core',label:'Core Services'},{id:'ptypes',label:'Package Types'},{id:'packages',label:'Packages'},{id:'form',label:'Form Builder'},{id:'inbox',label:'Booking Inbox',pill:()=>state.bookings.filter(b=>b.status==='pending').length}]},
{id:'academy',label:'Academy & Students',icon:'cap',roles:['super_admin','academy_manager'],children:[{id:'courses',label:'Course Catalog'},{id:'students',label:'Students & Access'},{id:'enrollment',label:'Enrollment Requests',pill:()=>state.studentEnv.enrollmentRequests.filter(r=>r.status==='pending').length},{id:'registrations',label:'Registrations Inbox',pill:()=>state.academy.registrations.filter(r=>r.status==='pending').length},{id:'regform',label:'Registration Form'},{id:'announcements',label:'Announcements'}]},
{id:'shop',label:'Shop',icon:'cart',roles:['super_admin','booking_manager'],pill:()=>(state.shopOrders||[]).filter(o=>o.status==='pending').length,children:[{id:'soon',label:'Coming Soon Mode'},{id:'products',label:'Product Catalog'},{id:'orders',label:'Order Management',pill:()=>(state.shopOrders||[]).filter(o=>o.status==='pending').length}]},
{id:'rental',label:'Rental',icon:'key',roles:['super_admin','booking_manager'],pill:()=>__rentalPendingCount(),children:[{id:'soon',label:'Coming Soon Mode'},{id:'inventory',label:'Rental Inventory'},{id:'calendar',label:'Booking Calendar',pill:()=>__rentalPendingCount()}]},
{id:'contact',label:'Contact',icon:'mail',roles:['super_admin','booking_manager'],children:[{id:'studio',label:'Studio Details'},{id:'form',label:'Contact Form'},{id:'direct',label:'Direct Contact'},{id:'inbox',label:'Inquiry Inbox',pill:()=>state.contact.inquiries.filter(needsAdminAttention).length}]},
{id:'media',label:'Media Library',icon:'folder',roles:['super_admin','content_manager','booking_manager','academy_manager']},
{id:'notifications',label:'Notifications',icon:'bell',roles:['super_admin','content_manager','booking_manager','academy_manager','viewer'],pill:()=>state.notifications.filter(n=>!n.read).length},
{id:'reports',label:'Reports & Insights',icon:'chart',roles:['super_admin','content_manager','booking_manager','academy_manager']},
{id:'settings',label:'Global Settings',icon:'settings',roles:['super_admin'],children:[{id:'social',label:'Social Links'},{id:'footer',label:'Footer Global'},{id:'security',label:'Security'},{id:'terms',label:'Terms & Service'},{id:'emails',label:'Email Templates'},{id:'backup',label:'Backup & Maintenance'}]},
{id:'users',label:'Users & Roles',icon:'users',roles:['super_admin']}
];
/* =============== RENDER =============== */
export function route(){const h=location.hash.replace(/^#\/?/,'');const parts=h.split('/');return{m:parts[0]||'dashboard',s:parts[1],id:parts[2]};}
export function renderLogin() {
    $('#loginWrap').innerHTML = '<div class="login-card"><div style="text-align:center;margin-bottom:22px">' + brandLogo(true) + '<h1 style="margin-top:10px">Welcome Back</h1><p class="wel">Login to manage the studio: content, bookings & courses.</p></div>' +
    '<form data-form="login">' +
    '<div class="l-inp"><i class="ph ph-user"></i><input name="email" type="email" required placeholder="Username or Email"></div>' +
    '<div class="l-inp"><i class="ph ph-lock-key"></i><input name="password" id="pwInp" type="password" required placeholder="Password"><button type="button" class="eye" data-action="toggle-pw"><i class="ph ph-eye-slash" id="pwIcon"></i></button></div>' +
    '<div class="l-row"><label><input type="checkbox" checked> Remember me</label><span data-action="signup" style="cursor:pointer">Forgot password?</span></div>' +
    '<div class="login-err" id="loginErr"></div>' +
    '<button class="login-btn" type="submit">Sign In</button>' +
    '</form>' +
    '<p class="l-foot">Don\'t have an account? <b data-action="signup">Register</b></p>';
}
export function navAllowedForCurrentRole(navItem) {
    const role = (state.auth && state.auth.role) || 'super_admin';
    if (role === 'super_admin') return true;
    if (!Array.isArray(navItem.roles)) return true;
    return navItem.roles.includes(role);
}

export function render(){
if(!state.auth || !isAdminRole(state.auth.role)){document.body.classList.remove('authed');renderLogin();return;}
document.body.classList.add('authed');$('#loginWrap').innerHTML='';
let{m,s,id}=route();
state.academy = state.academy || {};
state.academy.selectedCourseId = (m === 'academy' && s === 'courses' && id) ? id : null;
let mod=NAV.find(n=>n.id===m);
if(!mod || !navAllowedForCurrentRole(mod)){
    const fallback = NAV.find(n => navAllowedForCurrentRole(n));
    if(fallback){
        m = fallback.id;
        s = fallback.children ? fallback.children[0].id : null;
        history.replaceState(null, '', '#/' + m + (s ? '/' + s : ''));
        mod = fallback;
    }
}
const sub=s||(mod.children?mod.children[0].id:null);
const subLabel=mod.children?((mod.children.find(c=>c.id===sub)||{}).label||''):'';
const key=sub?m+'/'+sub:m;
const pageFn=PAGES[key]||(()=>card('Not found','<div class="empty">This section is coming soon.</div>'));
const unread = (typeof state.notificationUnread === 'number')
    ? state.notificationUnread
    : state.notifications.filter(n => !n.read).length;
const pill=n=>n.pill&&n.pill()?'<span class="pill">'+n.pill()+'</span>':'';
const sidebar='<aside class="sidebar" id="sidebar"><div class="side-brand">'+brandLogo(false)+'<button type="button" class="mini side-close" onclick="setSidebar(false)" aria-label="Close navigation menu" title="Close menu">'+ic('x')+'</button><span class="tag">Admin Control Room</span></div><nav class="side-nav">'+
NAV.filter(n=>navAllowedForCurrentRole(n)).map(n=>{const active=m===n.id;
const isOpen=(window.__navOpen&&n.id in window.__navOpen)?window.__navOpen[n.id]:active;
return '<div class="nav-group '+(isOpen?'open':'')+'">'+(n.children?'<button class="nv '+(active?'on':'')+'" data-action="nav-group" data-mod="'+n.id+'">'+ic(n.icon)+esc(n.label)+pill(n)+'<i class="ph ph-caret-right chev"></i></button><div class="nvs">'+n.children.map(c=>'<a href="#/'+n.id+'/'+c.id+'" class="'+(active&&sub===c.id?'on':'')+'">'+esc(c.label)+(c.pill&&c.pill()?'<span class="pill">'+c.pill()+'</span>':'')+'</a>').join('')+'</div>':'<a class="nv '+(active?'on':'')+'" href="#/'+n.id+'">'+ic(n.icon)+esc(n.label)+pill(n)+'</a>')+'</div>';
}).join('')+'</nav><div class="side-foot"><span class="micro">v7.0 · client theme</span><button class="mini" data-action="logout" title="Logout">'+ic('logout')+'</button></div></aside>';
const overlay='<div id="sideOverlay" data-action="side-close"></div>';
const topbar='<header class="topbar ios-blur"><button type="button" class="icon-btn mob-btn" id="sideMenuToggle" data-action="mob-side" aria-expanded="false" aria-controls="sidebar" title="Open menu">'+ic('grid')+'</button><span class="micro">Admin / '+esc(mod.label)+(subLabel?' / '+esc(subLabel):'')+'</span><div class="top-right"><button class="icon-btn" data-action="dd-notif">'+ic('bell')+(unread?'<span class="dot"></span>':'')+'</button><div class="dropdown" id="ddNotif"><div class="dd-h">Notifications <button class="btn sm" data-action="notif-all-read">Mark all read</button></div>'+state.notifications.slice(0,5).map(n=>'<div class="dd-item '+(n.read?'read':'')+'" data-action="notif-open" data-id="'+n.id+'" data-link="'+esc(n.link||'')+'" style="cursor:pointer"><span class="n-dot"></span><div style="flex:1;min-width:0">'+esc(n.msg)+'<div class="t" style="color:var(--mut2)">'+ago(n.at)+'</div></div>'+(n.read?'':'<button class="mini" title="Mark as read" data-action="notif-read" data-id="'+n.id+'">'+ic('check')+'</button>')+'</div>').join('')+'<div class="dd-item"><a href="#/notifications" style="font-weight:700">Open Notification Center →</a></div></div><div class="profile-chip"><span class="avatar">'+esc((state.auth.name||'O')[0])+'</span><div style="line-height:1.15"><b style="font-size:12.5px">'+esc(state.auth.name)+'</b><div class="micro" style="font-size:8px">'+esc(roleLabel(state.auth.role))+'</div></div><button class="mini" data-action="self-pass" title="Change password">'+ic('lock')+'</button><button class="mini" data-action="logout" title="Logout">'+ic('logout')+'</button></div></div></header>';
const head='<div class="page-head"><div><div class="micro">ORIT PRODUCTION · Control Room</div><h1 class="text-outline">'+esc(mod.label)+'</h1></div><div class="micro" style="text-align:right">'+(subLabel?esc(subLabel)+'<br>':'')+new Date().toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})+'</div></div>';
$('#app').innerHTML=sidebar+overlay+'<div class="main">'+(state.settings.backup.maintenance?'<div class="maint-banner">⚠ MAINTENANCE MODE ON · visitors see: "'+esc(state.settings.backup.maintenanceMsg)+'"</div>':'')+topbar+'<main class="content">'+head+pageFn()+'</main></div>';
}
window.__search=el=>{
    const key=el.dataset.search;
    window.__q=window.__q||{};
    window.__q[key]=el.value;
    const list=document.querySelector('[data-entity-list="'+key+'"]');
    if(list){list.innerHTML=entityList(key);return;}
    render();
    const next=document.querySelector('[data-search="'+key+'"]');
    if(next){next.focus();next.setSelectionRange(next.value.length,next.value.length);}
};
export function setSidebar(open){
    const sidebar=$('#sidebar');
    const overlay=$('#sideOverlay');
    const toggle=$('#sideMenuToggle');
    if(sidebar)sidebar.classList.toggle('mob',open);
    if(overlay)overlay.classList.toggle('open',open);
    if(toggle)toggle.setAttribute('aria-expanded',String(open));
    if(!open)toggle?.focus();
}
window.setSidebar=setSidebar;
window.addEventListener('hashchange',()=>{
    if(window.innerWidth<=980)setSidebar(false);
    window.__navOpen={};
    render();
    
    if (state.auth && state.auth.forceChange) {
        openChangePass(true);
    }
});
if(!location.hash)location.hash='#/dashboard';
