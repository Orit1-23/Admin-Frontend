// js/core/utils.js - Shared helpers
import { state } from './state.js'; // Required for log() and notify()
import { render } from './router.js';

export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function getOptimizedImageUrl(src, width = 800, quality = 85) {
    if (!src || typeof src !== 'string') return src;
    if (!src.includes('media.oritproduction.com') || src.includes('/cdn-cgi/image/')) return src;
    const cleanPath = src.replace('https://media.oritproduction.com/', '').replace(/^\/+/, '');
    return `https://media.oritproduction.com/cdn-cgi/image/width=${width},quality=${quality},format=auto/${cleanPath}`;
}
export const sanitizeHeadingHtml=raw=>{
    const ALLOWED=new Set(['br','b','strong','i','em','u','small','mark','sub','sup']);
    return esc(raw).replace(/&lt;(\/?)([a-zA-Z][a-zA-Z0-9]*)(\/?)&gt;/g,(full,slash,tag,selfClose)=>{
        return ALLOWED.has(tag.toLowerCase())?'<'+slash+tag.toLowerCase()+selfClose+'>':full;
    });
};
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const getPath=(o,p)=>{try{return p.split('.').reduce((a,k)=>a==null?undefined:a[k],o);}catch(e){return undefined;}};
export const setPath=(o,p,v)=>{const ks=p.split('.');let t=o;for(let i=0;i<ks.length-1;i++){if(t[ks[i]]==null)return;t=t[ks[i]];}t[ks[ks.length-1]]=v;};
export const sameId=(value,id)=>String(value)===String(id);

// --- ICONS ---
export const PH={
    grid:'ph-squares-four',home:'ph-house',book:'ph-book-open',image:'ph-image',briefcase:'ph-briefcase',
    cap:'ph-graduation-cap',cart:'ph-shopping-bag',key:'ph-key',download:'ph-download-simple',
    mail:'ph-envelope-simple',folder:'ph-folder',bell:'ph-bell',chart:'ph-chart-bar',settings:'ph-gear',
    users:'ph-users',logout:'ph-sign-out',plus:'ph-plus',edit:'ph-pencil-simple',trash:'ph-trash',
    eye:'ph-eye',eyeoff:'ph-eye-slash',up:'ph-caret-up',down:'ph-caret-down',search:'ph-magnifying-glass',
    upload:'ph-upload-simple',x:'ph-x',check:'ph-check',star:'ph-star',file:'ph-file',calendar:'ph-calendar-blank',
    clock:'ph-clock',link:'ph-link',user:'ph-user',chev:'ph-caret-right',lock:'ph-lock-key',shuffle:'ph-shuffle',
    shield:'ph-shield-check',student:'ph-student',mega:'ph-megaphone',video:'ph-video-camera',
    filepdf:'ph-file-pdf',filedoc:'ph-file-doc',play:'ph-play-circle',backpack:'ph-backpack',
    youtube:'ph-youtube-logo',external:'ph-arrow-square-out',google:'ph-google-logo',
    send:'ph-paper-plane-tilt',wand:'ph-magic-wand',reset:'ph-arrow-counter-clockwise'
};
export const ic = n => '<i class="ph ' + (PH[n] || 'ph-circle') + '"></i>';

// --- FORMATTERS ---
export function announcementStatus(a) {
  if (!a) return 'draft';
  if (a.published === false) return 'draft';
  const src = a.publishAt || a.published_at || a.date;
  if (!src) return 'published';
  const t = new Date(src).getTime();
  if (!isFinite(t) || t <= Date.now()) return 'published';
  return 'scheduled';
}

export function needsAdminAttention(x) {
    if (!x) return false;
    const thread = Array.isArray(x.thread) ? x.thread : [];
    if (thread.length === 0) return x.status !== 'resolved';
    const last = thread[thread.length - 1];
    return last.from === 'student';
}

export function debounce(fn, wait = 250) {
    let t;
    return function(...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
    };
}

export const ROLE_LABELS={
  super_admin:'Super Admin', content_manager:'Content Manager', booking_manager:'Booking Manager',
  academy_manager:'Academy Manager', viewer:'Viewer', admin:'Admin (legacy)', editor:'Editor (legacy)',
  student:'Student', user:'User'
};
export const roleLabel=r=>ROLE_LABELS[r]||r||'·';
export const money=n=>Number(n||0).toLocaleString()+' ETB';
export const fdate=d=>d?new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'·';
export const fdt=d=>new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
export function formatBookingTime(value) {
    const time = String(value || '');
    const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(time);
    if (!match) return time || '·';
    const hour = Number(match[1]);
    const period = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${time.slice(0, 5)} (${hour12}:${match[2]} ${period})`;
}
export const ago=d=>{const s=(Date.now()-new Date(d))/1e3;if(s<60)return'just now';if(s<3600)return Math.floor(s/60)+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago';};

// Debounced filter render
export const debouncedFilterRender = (() => {
    let timer;
    return (mapKey, key, value, attrName) => {
        window[mapKey] = Object.assign({}, window[mapKey] || {});
        window[mapKey][key] = value;
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (typeof render === 'function') render();
            setTimeout(() => {
                const el = document.querySelector(`[data-${attrName}="${key}"]`);
                if (el && el.tagName === 'INPUT') {
                    el.focus();
                    el.setSelectionRange(el.value.length, el.value.length);
                }
            }, 0);
        }, 300);
    };
})();

export function expInfo(s){
    if(!s||!s.expires)return{html:'<span class="badge mut">no limit</span>',days:null};
    const days=Math.floor((new Date(String(s.expires).slice(0,10)+'T23:59:59')-Date.now())/864e5);
    if(days<0)return{html:'<span class="badge danger">expired '+Math.abs(days)+'d ago</span>',days:days};
    if(days<=7)return{html:'<span class="badge warn">'+days+'d left</span>',days:days};
    return{html:'<span class="badge ok">'+fdate(s.expires)+'</span>',days:days};
}

export function parseYouTube(input){
    if(!input)return '';
    const s=String(input).trim();
    const srcM=s.match(/src\s*=\s*["']([^"']+)["']/i);
    const url=srcM?srcM[1]:s;
    const patterns=[
        /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/watch\?[^"'\s]*v=([a-zA-Z0-9_-]{11})/,
        /youtu\.be\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
        /^([a-zA-Z0-9_-]{11})$/
    ];
    for(const p of patterns){const m=url.match(p);if(m)return m[1];}
    return '';
}

export const ytThumb=id=>'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
export const ytEmbed=id=>'<iframe src="https://www.youtube.com/embed/'+id+'?autoplay=1&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';

// --- UI HELPERS ---
export function toast(msg,type='ok'){
    const t=document.createElement('div');t.className='toast '+type;
    t.innerHTML=ic(type==='ok'?'check':'bell')+'<span>'+esc(msg)+'</span>';
    $('#toasts').appendChild(t);setTimeout(()=>t.remove(),3200);
}

export function log(a,type){
    if (!state || !state.activity) return;
    state.activity.unshift({id:uid(),admin:state.auth?state.auth.name:'System',action:a,type,at:new Date().toISOString()});
    state.activity=state.activity.slice(0,200);
}

export function notify(type,msg){
    if (!state || !state.notifications) return;
    state.notifications.unshift({id:uid(),type,msg,read:false,at:new Date().toISOString()});
}

export function dl(name,content,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();}
export function csv(rows){return rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');}

export const brandLogo=(lg)=>'<img class="orit-brand-logo '+(lg?'orit-brand-logo--large':'')+'" src="./asetes/orit_production_transparent.svg" alt="ORIT Production">';
export const PH_OPTS=[
'ph-heart','ph-user-focus','ph-package','ph-confetti','ph-video-camera','ph-aperture',
'ph-sparkle','ph-handshake','ph-camera','ph-film-strip','ph-monitor','ph-paint-brush',
'ph-images','ph-image','ph-camera-rotate','ph-film-slate','ph-projector-screen',
'ph-calendar-heart','ph-calendar-check','ph-calendar-star','ph-calendar',
'ph-champagne','ph-cake','ph-flower-lotus','ph-crown','ph-diamond','ph-ring',
'ph-lightbulb','ph-lightning','ph-magic-wand','ph-palette','ph-brush',
'ph-sliders-horizontal','ph-crop','ph-mask-happy','ph-eyes',
'ph-users','ph-users-three','ph-hand-heart','ph-star','ph-medal',
'ph-buildings','ph-house-line','ph-storefront','ph-briefcase',
'ph-sun-horizon','ph-moon-stars','ph-sun','ph-sun-dim',
'ph-faders','ph-microphone-stage','ph-speaker-hifi','ph-music-notes',
'ph-map-pin','ph-globe','ph-airplane','ph-truck','ph-car',
'ph-check-circle','ph-seal-check','ph-certificate','ph-trophy',
'ph-rocket-launch','ph-fire','ph-flame','ph-gift','ph-shopping-bag',
'ph-tag','ph-receipt','ph-phone','ph-envelope-simple','ph-chat-circle-dots',
'ph-clock','ph-timer','ph-hourglass','ph-book-open','ph-graduation-cap','ph-target'
].map(v=>({v:v,l:v.replace('ph-','')}));

// --- Password Utilities (missing from earlier) ---
export const passScore = pw => { 
    let s = 0; 
    if (pw.length >= 8) s++; 
    if (pw.length >= 12) s++; 
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++; 
    if (/\d/.test(pw)) s++; 
    if (/[^A-Za-z0-9]/.test(pw)) s++; 
    return Math.min(5, s); 
};

export const policyMin = () => String((state.settings && state.settings.security && state.settings.security.policy) || '').indexOf('12') > -1 ? 12 : 8;
export const policyStrong = () => String((state.settings && state.settings.security && state.settings.security.policy) || '').indexOf('Strong') > -1;

export function genStrong() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', a = 'abcdefghijkmnopqrstuvwxyz', d = '23456789', s = '!@#$%&*';
    const pick = (str, n) => Array.from({ length: n }, () => str[Math.floor(Math.random() * str.length)]).join('');
    return (pick(A, 3) + pick(a, 4) + pick(d, 3) + pick(s, 2)).split('').sort(() => Math.random() - 0.5).join('');
}

export function meterUpdate(sel) {
    const el = $(sel); if (!el) return;
    const scope = el.closest('form') || el.parentElement || document;
    const m = scope.querySelector('.prog > div');
    const sc = passScore(el.value);
    if (m) { m.style.width = el.value ? Math.max(15, sc * 20) + '%' : '0%'; m.style.background = sc >= 4 ? 'var(--ok)' : sc >= 3 ? 'var(--warn)' : 'var(--danger)'; }
    const h = scope.querySelector('#npHint');
    if (h) h.textContent = el.value ? ('Strength: ' + ['', 'Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'][sc]) : 'Use 12+ characters with upper, lower, numbers & symbols.';
}