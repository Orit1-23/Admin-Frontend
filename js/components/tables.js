import { esc, getPath, sameId, money } from '../core/utils.js';
import { state } from '../core/state.js';
import { badge, fieldInput } from './ui-builder.js';
import { ENTITIES } from '../core/entities.js';

export function entityToolbar(key) {
    const q = (window.__q && window.__q[key]) || '';
    return '<div class="toolbar"><input class="inp" data-search="' + key + '" value="' + esc(q) + '" placeholder="Search…" oninput="window.__search(this)"><div class="spacer"></div><button class="btn primary" data-action="entity-new" data-entity="' + key + '">+ Add ' + esc(ENTITIES[key].singular) + '</button></div>';
}

export function entityList(key, filterFn) {
    const cfg = ENTITIES[key];
    let list = getPath(state, cfg.path) || [];
    if (typeof filterFn === 'function') list = list.filter(filterFn);
    const q = (window.__q && window.__q[key]) || '';
    if (q) list = list.filter(it => JSON.stringify(it).toLowerCase().includes(q.toLowerCase()));
    const rows = list.map(it => {
        const cells = cfg.cols.map(c => {
            const v = it[c.k];
            if (c.r) return '<td>' + c.r(it) + '</td>';
            if (c.img) return '<td><img class="thumb" src="' + esc(v || '') + '" alt=""></td>';
            if (c.badge) return '<td>' + badge(v) + '</td>';
            if (c.money) return '<td><b>' + money(v) + '</b></td>';
            return '<td>' + esc(v ?? '·') + '</td>';
        }).join('');
        let acts = '';
        if (cfg.extraActs) acts += cfg.extraActs(it);
        acts += '<button class="mini" title="Edit" data-action="entity-edit" data-entity="' + key + '" data-id="' + it.id + '">✎</button>';
        if (cfg.tog) acts += '<button class="mini" title="Toggle" data-action="entity-toggle" data-entity="' + key + '" data-id="' + it.id + '">👁</button>';
        acts += '<button class="mini danger" title="Delete" data-action="entity-del" data-entity="' + key + '" data-id="' + it.id + '">🗑</button>';
        return '<tr>' + cells + '<td><div class="row-actions">' + acts + '</div></td></tr>';
    }).join('');
    const head = cfg.cols.map(c => '<th>' + c.l + '</th>').join('') + '<th style="text-align:right">Actions</th>';
    return '<div class="card" data-entity-list="' + key + '"><div class="tbl-wrap"><table class="tbl"><thead><tr>' + head + '</tr></thead><tbody>' + (rows || '<tr><td colspan="10"><div class="empty"><div class="big">Nothing here yet</div>Add the first ' + esc(cfg.singular).toLowerCase() + ' to get started.</div></td></tr>') + '</tbody></table></div></div>';
}

export function entityFormHtml(key, item) {
    const cfg = ENTITIES[key];
    return '<form data-form="entity" data-entity="' + key + '" data-id="' + (item ? item.id : '') + '">' + cfg.fields.map(f => '<div class="field"><label>' + f.l + '</label>' + fieldInput(f, item ? item[f.k] : (f.def ?? '')) + '</div>').join('') + '<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">✕Cancel</button><button class="btn primary" type="button" data-action="modal-save">✓Save</button></div></form>';
}