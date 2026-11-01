import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, policyMin, policyStrong, genStrong, meterUpdate } from '../core/utils.js';
import { card, fieldInput, settingsForm } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';
import { openModal, closeModal } from '../components/modal.js';

// --- Password Change Modal & Forms ---
export function changePassFormHtml() {
    return '<form data-form="change-pass">'+
    '<div class="field"><label>Current Password</label><div class="media-input"><input class="inp" type="password" id="cpCur" name="cur" required placeholder="••••••••" autocomplete="current-password"><button type="button" class="btn sm" data-action="peek" data-target="cpCur" title="Show / hide">'+ic('eye')+'</button></div></div>'+
    '<div class="field"><label>New Password</label><div class="media-input"><input class="inp" type="password" id="npNew" name="np" required placeholder="Min. '+policyMin()+' characters" autocomplete="new-password"><button type="button" class="btn sm" data-action="gen-pass" data-target="npNew" title="Generate strong password">'+ic('shuffle')+'</button><button type="button" class="btn sm" data-action="peek" data-target="npNew" title="Show / hide">'+ic('eye')+'</button></div><div class="prog" style="margin-top:8px"><div style="width:0%;background:var(--danger)"></div></div><div class="help" id="npHint" style="margin-top:4px">Use 12+ characters with upper, lower, numbers & symbols.</div></div>'+
    '<div class="field"><label>Confirm New Password</label><div class="media-input"><input class="inp" type="password" id="cpConf" name="cp" required placeholder="Repeat new password" autocomplete="new-password"><button type="button" class="btn sm" data-action="peek" data-target="cpConf" title="Show / hide">'+ic('eye')+'</button></div></div>'+
    '<div class="login-err" id="cpErr"></div>'+
    '<button class="btn primary" type="submit">'+ic('lock')+'Update Password</button></form>';
}

export function openChangePass(forced) {
    openModal('<div class="modal-h"><h3>Change Password</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b">'+(forced?'<div class="note warnnote">Your administrator requires a password change before continuing.</div>':'<div class="note gold">Self-service change for <b>'+esc(state.auth?state.auth.email:'')+'</b>. Policy: '+esc(state.settings.security.policy)+'.</div>')+changePassFormHtml()+'</div>');
}

export function resetPassModal(u) {
    openModal('<div class="modal-h"><h3>Reset Password: '+esc(u.name)+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="reset-pass" data-id="'+u.id+'">'+
    '<div class="note gold">Super Admin reset for <b>'+esc(u.email)+'</b>. Optionally force a change at next login.</div>'+
    '<div class="field"><label>New Password</label><div class="media-input"><input class="inp" name="np" id="rpNew" required placeholder="Min. '+policyMin()+' characters" autocomplete="new-password"><button type="button" class="btn sm" data-action="gen-pass" data-target="rpNew" title="Generate strong password">'+ic('shuffle')+'</button><button type="button" class="btn sm" data-action="peek" data-target="rpNew" title="Show / hide">'+ic('eye')+'</button></div><div class="prog" style="margin-top:8px"><div style="width:0%;background:var(--danger)"></div></div><div class="help" id="npHint" style="margin-top:4px">Use 12+ characters with upper, lower, numbers & symbols.</div></div>'+
    '<div class="field"><label style="display:flex;justify-content:space-between;align-items:center"><span>Force change on next login</span><label class="switch"><input type="checkbox" name="force" checked><span></span></label></label></div>'+
    '<div class="modal-f" style="margin:14px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('key')+'Reset Password</button></div></form></div>');
}

// --- Users Page ---
PAGES['users'] = () => '<div class="grid">'+
card('Admin Users', entityToolbar('adminUsers')+'<div data-entity-list="adminUsers">'+entityList('adminUsers')+'</div>')+
'</div>'+
'<div class="grid g2" style="margin-top:18px">'+
card('Password Change Methods','<div class="feed"><div class="fi"><div class="fic">'+ic('lock')+'</div><div><b>Self-service change:</b> current password + new password + confirm, live strength meter, policy enforced.</div></div><div class="fi"><div class="fic">'+ic('key')+'</div><div><b>Super Admin reset:</b> press the key icon on any admin row to set a new password (optionally temporary).</div></div><div class="fi"><div class="fic">'+ic('shuffle')+'</div><div><b>Strong generator:</b> one click creates a 12+ character password with upper, lower, numbers & symbols.</div></div><div class="fi"><div class="fic">'+ic('bell')+'</div><div><b>Force change on next login:</b> flagged admins are blocked into the change-password dialog right after signing in.</div></div><div class="fi"><div class="fic">'+ic('eye')+'</div><div><b>Peek toggles:</b> show / hide any password field while typing.</div></div></div>')+
'</div>';