// js/core/auth.js - Role check, password helpers, login screen, change/reset password modals
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { state } from './state.js';
import { $, brandLogo, esc, ic } from './utils.js';
import { openModal } from '../components/modal.js';
import { isAdminRole } from './roles.js';

function navAllowedForCurrentRole(navItem) {
    const role = state.auth?.role;
    if (!isAdminRole(role)) return false;
    if (role === 'super_admin') return true;
    if (!Array.isArray(navItem.roles)) return true;
    return navItem.roles.includes(role);
}
const encPw=pw=>{try{return btoa(unescape(encodeURIComponent(pw)));}catch(e){return btoa(pw);}};
const decPw=h=>{try{return decodeURIComponent(escape(atob(h||'')));}catch(e){try{return atob(h||'');}catch(e2){return '';}}};
function passScore(pw){let s=0;if(pw.length>=8)s++;if(pw.length>=12)s++;if(/[a-z]/.test(pw)&&/[A-Z]/.test(pw))s++;if(/\d/.test(pw))s++;if(/[^A-Za-z0-9]/.test(pw))s++;return Math.min(5,s);}
function meterUpdate(sel){
const el=$(sel);if(!el)return;
const scope=el.closest('form')||el.parentElement||document;
const m=scope.querySelector('.prog > div');
const sc=passScore(el.value);
if(m){m.style.width=el.value?Math.max(15,sc*20)+'%':'0%';m.style.background=sc>=4?'var(--ok)':sc>=3?'var(--warn)':'var(--danger)';}
const h=scope.querySelector('#npHint');
if(h)h.textContent=el.value?('Strength: '+['','Very weak','Weak','Fair','Strong','Very strong'][sc]):'Use 12+ characters with upper, lower, numbers & symbols.';
}
export function genStrong(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ',a='abcdefghijkmnopqrstuvwxyz',d='23456789',s='!@#$%&*';const pick=(str,n)=>Array.from({length:n},()=>str[Math.floor(Math.random()*str.length)]).join('');return (pick(A,3)+pick(a,4)+pick(d,3)+pick(s,2)).split('').sort(()=>Math.random()-.5).join('');}
function policyMin(){return String((state.settings&&state.settings.security&&state.settings.security.policy)||'').indexOf('12')>-1?12:8;}
function policyStrong(){return String((state.settings&&state.settings.security&&state.settings.security.policy)||'').indexOf('Strong')>-1;}
function changePassFormHtml(){
return '<form data-form="change-pass">'+
'<div class="field"><label>Current Password</label><div class="media-input"><input class="inp" type="password" id="cpCur" name="cur" required placeholder="••••••••" autocomplete="current-password"><button type="button" class="btn sm" data-action="peek" data-target="cpCur" title="Show / hide">'+ic('eye')+'</button></div></div>'+
'<div class="field"><label>New Password</label><div class="media-input"><input class="inp" type="password" id="npNew" name="np" required placeholder="Min. '+policyMin()+' characters" autocomplete="new-password"><button type="button" class="btn sm" data-action="gen-pass" data-target="npNew" title="Generate strong password">'+ic('shuffle')+'</button><button type="button" class="btn sm" data-action="peek" data-target="npNew" title="Show / hide">'+ic('eye')+'</button></div><div class="prog" style="margin-top:8px"><div style="width:0%;background:var(--danger)"></div></div><div class="help" id="npHint" style="margin-top:4px">Use 12+ characters with upper, lower, numbers & symbols.</div></div>'+
'<div class="field"><label>Confirm New Password</label><div class="media-input"><input class="inp" type="password" id="cpConf" name="cp" required placeholder="Repeat new password" autocomplete="new-password"><button type="button" class="btn sm" data-action="peek" data-target="cpConf" title="Show / hide">'+ic('eye')+'</button></div></div>'+
'<div class="login-err" id="cpErr"></div>'+
'<button class="btn primary" type="submit">'+ic('lock')+'Update Password</button></form>';
}
function openChangePass(forced) {
  openModal('<div class="modal-h"><h3>Change Password</h3><div class="card-actions">' + 
    (forced ? '' : '<button class="mini" data-action="modal-close">'+ic('x')+'</button>') + 
  '</div></div><div class="modal-b">' + 
    (forced ? '<div class="note warnnote">Your administrator requires a password change before continuing.</div>' : '<div class="note gold">Self-service change for <b>'+esc(state.auth?state.auth.email:'')+'</b>. Policy: '+esc(state.settings.security.policy)+'.</div>') + 
    changePassFormHtml() + 
  '</div>');
}
function resetPassModal(u){
openModal('<div class="modal-h"><h3>Reset Password: '+esc(u.name)+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="reset-pass" data-id="'+u.id+'">'+
'<div class="note gold">Super Admin reset for <b>'+esc(u.email)+'</b>. Optionally force a change at next login.</div>'+
'<div class="field"><label>New Password</label><div class="media-input"><input class="inp" name="np" id="rpNew" required placeholder="Min. '+policyMin()+' characters" autocomplete="new-password"><button type="button" class="btn sm" data-action="gen-pass" data-target="rpNew" title="Generate strong password">'+ic('shuffle')+'</button><button type="button" class="btn sm" data-action="peek" data-target="rpNew" title="Show / hide">'+ic('eye')+'</button></div><div class="prog" style="margin-top:8px"><div style="width:0%;background:var(--danger)"></div></div><div class="help" id="npHint" style="margin-top:4px">Use 12+ characters with upper, lower, numbers & symbols.</div></div>'+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center"><span>Force change on next login</span><label class="switch"><input type="checkbox" name="force" checked><span></span></label></label></div>'+
'<div class="modal-f" style="margin:14px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('key')+'Reset Password</button></div></form></div>');
}
function renderLogin(){
$('#loginWrap').innerHTML='<div class="login-card"><div style="text-align:center;margin-bottom:22px">'+brandLogo(true)+'<h1 style="margin-top:10px">Welcome Back</h1><p class="wel">Login to manage the studio: content, bookings & courses.</p></div>'+
'<form data-form="login">'+
'<div class="l-inp"><i class="ph ph-user"></i><input name="email" type="email" required placeholder="Username or Email"></div>'+
'<div class="l-inp"><i class="ph ph-lock-key"></i><input name="password" id="pwInp" type="password" required placeholder="Password"><button type="button" class="eye" data-action="toggle-pw"><i class="ph ph-eye-slash" id="pwIcon"></i></button></div>'+
'<div class="l-row"><label><input type="checkbox" checked> Remember me</label><span data-action="signup" style="cursor:pointer">Forgot password?</span></div>'+
'<div class="login-err" id="loginErr"></div>'+
'<button class="login-btn" type="submit">Sign In</button>'+
'</form>'+
'<p class="l-foot">Don\'t have an account? <b data-action="signup">Register</b></p>'
}
