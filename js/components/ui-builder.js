// js/components/ui-builder.js - HTML generators
import { esc, getPath, ic } from '../core/utils.js';
import { state } from '../core/state.js';

/* Announcement body field */
export function announcementBodyField(id, label, value) {
  return '<div class="field">' +
    '<label style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
      '<span>' + label + '</span>' +
      '<span class="md-toolbar" data-md-target="' + id + '" style="display:flex;gap:4px">' +
        '<button type="button" class="mini" data-action="md-insert" data-md-kind="bold" title="Bold">B</button>' +
        '<button type="button" class="mini" data-action="md-insert" data-md-kind="italic" title="Italic"><em>I</em></button>' +
        '<button type="button" class="mini" data-action="md-insert" data-md-kind="link" title="Link">' + ic('link') + '</button>' +
        '<button type="button" class="mini" data-action="md-insert" data-md-kind="ul" title="Bulleted list">' + ic('list') + '</button>' +
        '<button type="button" class="mini" data-action="md-insert" data-md-kind="ol" title="Numbered list">' + ic('list-numbers') + '</button>' +
      '</span>' +
    '</label>' +
    '<textarea class="inp" id="' + id + '" name="' + id + '" rows="6" placeholder="Write the announcement...">' + esc(value || '') + '</textarea>' +
    '<div class="help" style="font-size:11px;color:var(--mut2)">**bold** · *italic* · [link](https://…) · - bullet · 1. numbered</div>' +
  '</div>';
}

export const brandLogo = (lg) => '<img class="orit-brand-logo ' + (lg ? 'orit-brand-logo--large' : '') + '" src="./asetes/orit_production_transparent.svg" alt="ORIT Production">';

export function card(title, body, actions = '', sub = '') {
    return '<section class="card"><header class="card-h"><div><h3>' + title + '</h3>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="card-actions">' + actions + '</div></header><div class="card-b">' + body + '</div></section>';
}

export function badge(s) {
    const m = { pending: 'warn', confirmed: 'ok', cancelled: 'danger', completed: 'info', published: 'ok', draft: 'mut', archived: 'mut', new: 'info', resolved: 'ok', active: 'ok', revoked: 'danger', free: 'ok', email: 'warn', login: 'info', classroom: 'ok', online: 'info', approved: 'ok', rejected: 'danger', Blocked: 'danger', Expired: 'warn', Active: 'ok' };
    return '<span class="badge ' + (m[s] || 'mut') + '">' + esc(s) + '</span>';
}

export function _ordBadge(s) {
    const m = { pending: 'warn', confirmed: 'info', shipped: 'gold', delivered: 'ok', cancelled: 'danger' };
    return '<span class="badge ' + (m[s] || 'mut') + '">' + esc(s || '—') + '</span>';
}

export function fieldInput(f, val) {
    const v = val ?? '';
    if (f.t === 'textarea') return '<textarea class="inp" name="' + f.k + '" rows="' + (f.rows || 4) + '" placeholder="' + esc(f.ph || '') + '">' + esc(v) + '</textarea>';
    if (f.t === 'select') return '<select class="inp" name="' + f.k + '">' + (typeof f.o === 'function' ? f.o() : f.o || []).map(o => '<option value="' + esc(o.v) + '" ' + (String(o.v) === String(v) ? 'selected' : '') + '>' + esc(o.l) + '</option>').join('') + '</select>';
    if (f.t === 'toggle') return '<label class="switch"><input type="checkbox" name="' + f.k + '" ' + (v ? 'checked' : '') + '><span></span></label>';
    if (f.t === 'media') return '<div class="media-input"><img class="media-prev" src="' + esc(v || '') + '" style="' + (v ? '' : 'display:none') + '"><input class="inp" name="' + f.k + '" id="mi_' + f.k + '" value="' + esc(v) + '" readonly placeholder="Choose from Media Library"><button type="button" class="btn sm" data-action="pick-media" data-target="mi_' + f.k + '">' + ic('image') + 'Pick</button></div>';
    if (f.t === 'color') return '<input class="inp" type="color" name="' + f.k + '" value="' + esc(v || '#C18D51') + '" style="height:42px;padding:5px">';
    if (f.t === 'range') return '<input class="inp" type="range" min="0" max="90" name="' + f.k + '" value="' + esc(v) + '">';
    return '<input class="inp" type="' + (f.t || 'text') + '" name="' + f.k + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '" ' + (f.req ? 'required' : '') + '>';
}

export function settingsForm(path, fields, saveLabel, twoCol) {
    const cur = getPath(state, path) || {};
    const body = fields.map(f => '<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>' + f.l + '</span>' + (f.t === 'toggle' ? '<label class="switch"><input type="checkbox" name="' + f.k + '" ' + (cur[f.k] ? 'checked' : '') + '><span></span></label>' : '') + '</label>' + (f.t === 'toggle' ? '<div class="help">' + (f.help || '') + '</div>' : fieldInput(f, cur[f.k])) + (f.help && f.t !== 'toggle' ? '<div class="help">' + f.help + '</div>' : '') + '</div>').join('');
    return '<form data-form="settings" data-path="' + path + '">' + (twoCol ? '<div class="frm-row">' + body + '</div>' : body) + '<button class="btn primary" type="submit">' + ic('check') + (saveLabel || 'Save Changes') + '</button></form>';
}

/* --- The missing galleryManager function --- */
export function galleryManager(path, imgs) {
    const arr = imgs || [];
    const chips = arr.length
        ? arr.map((u, i) => '<span class="chip" style="padding:0;overflow:hidden"><img src="' + esc(u) + '" style="width:56px;height:40px;object-fit:cover;border-radius:999px 0 0 999px;flex:none"><span style="padding:0 8px;font-size:10px">IMG ' + (i + 1) + '</span><button type="button" class="mini" style="border:0" title="Move up" data-action="gallery-up" data-path="' + path + '" data-idx="' + i + '">' + ic('up') + '</button><button type="button" class="mini" style="border:0" title="Move down" data-action="gallery-down" data-path="' + path + '" data-idx="' + i + '">' + ic('down') + '</button><button type="button" class="mini danger" style="border:0" data-action="gallery-del" data-path="' + path + '" data-idx="' + i + '">' + ic('x') + '</button></span>').join('')
        : '<span style="color:var(--mut2);font-size:12px">No images yet.</span>';
    return '<div class="chips" style="margin-bottom:12px">' + chips + '</div><button type="button" class="btn sm" style="margin-right:12px" data-action="gallery-add" data-path="' + path + '">' + ic('plus') + 'Add Photo</button>';
}