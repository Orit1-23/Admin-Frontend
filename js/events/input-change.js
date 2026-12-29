// js/events/input-change.js - change / input / blur handlers
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { $, $$, esc, debounce, toast, getPath, setPath, meterUpdate, debouncedFilterRender } from '../core/utils.js';
import { state, save } from '../core/state.js';
import { render } from '../core/router.js'; // if render is exported from router.js
import { refreshAnnouncementStatus, vfDetectUpdate, setDocFileData } from '../features/academy.js';
import { syncAcademyForm, syncStudioSettings } from '../core/sync.js';
import { renderShopOrdersTable } from '../features/shop.js';

document.addEventListener('change',e=>{
const t=e.target;
if(t.matches('form[data-entity="seAnnouncements"] input[name="published"]')){refreshAnnouncementStatus();return;}
if(t.id==='docFile'){
    const file=t.files&&t.files[0];
    if(!file) return;
    if(file.size > 10*1024*1024){
        toast('File too large — max 10MB. Yours is ' + Math.round(file.size/1024/1024*10)/10 + 'MB.', 'err');
        return;
    }
    const sp=$('#docFileLabel');
    if(sp) sp.textContent = 'Uploading ' + file.name + '…';

    const reader = new FileReader();
    reader.onload = async ev => {
        try {
            const r = await window.API.storage.upload(
                ev.target.result,
                file.name,
                file.type,
                'documents'
            );
            setDocFileData({
                url: r.data.url,
                path: r.data.path,
                name: file.name,
                size: Math.round(file.size/1024) + ' KB',
            });
            if(sp) sp.textContent = file.name + ' (' + Math.round(file.size/1024) + ' KB) uploaded ✓';
            console.log('[upload] ✅ Uploaded:', r.data.url);
        } catch(e) {
            const msg = e && e.message ? e.message : 'Unknown error';
            console.error('[upload] ⚠️', msg);
            let hint = msg;
            if (/size|large|limit/i.test(msg)) hint = 'File is larger than the 10MB limit. Compress or split the file.';
            else if (/network|fetch|connection/i.test(msg)) hint = 'Network error — check your connection and the backend server.';
            else if (/storage|bucket|r2|supabase/i.test(msg)) hint = 'Storage service error: ' + msg;
            toast('Upload failed: ' + hint, 'err');
            if(sp) sp.textContent = 'Upload failed: ' + hint;
        }
    };
    reader.readAsDataURL(file);
    return;
}
if(t.matches('select[name="docsource"]')){
const upMode=t.value==='upload';
const up=$('#docUploadBox'),lk=$('#docLinkBox');
if(up)up.style.display=upMode?'':'none';
if(lk)lk.style.display=upMode?'none':'';
return;
}
if(t.matches('[data-bind]')){
    const p = t.dataset.bind;
    if(t.dataset.val){
        const arr = getPath(state, p);
        if(arr){
            if(t.checked){ if(!arr.includes(t.dataset.val)) arr.push(t.dataset.val); }
            else { const i = arr.indexOf(t.dataset.val); if(i > -1) arr.splice(i, 1); }
        }
    } else {
        let v = t.type === 'checkbox' ? t.checked : t.value;
        if(t.type === 'number') v = +v;
        setPath(state, p, v);
    }

    if(p === 'services.form.allowMulti' || /^services\.form\.fields\.\d+\.(enabled|required)$/.test(p)){
        if(window.API?.siteSettings?.updateServicesForm){
            window.API.siteSettings.updateServicesForm(state.services.form)
                .catch(e=>console.warn('[booking form] sync failed:', e.message));
        }
    }

    if(/^contact\.form\.fields\.\d+\.(enabled|required)$/.test(p)){
        if(window.API?.siteSettings?.updateContactForm){
            window.API.siteSettings.updateContactForm(state.contact.form)
                .catch(e=>toast('Contact form sync failed: '+e.message,'err'));
        }
    }

    if(/^academy\.regForm\.fields\.\d+\.(enabled|required)$/.test(p)){
    syncAcademyForm(true);
}
    if(/^contact\.studio\.hours\.\d+\./.test(p)){
        syncStudioSettings({ errorMessage: 'Studio hours save failed:' });
    }
// Payment account edits are only pushed to the backend when
// the admin clicks the "Save Payment Accounts" button.
/* ---- Footer inline editors ---- */
document.addEventListener('input', e => {
    const t = e.target;
    if (!t.matches('[data-footer]')) return;
    const kind = t.dataset.footer;
    const ci = +t.dataset.ci;
    const li = t.dataset.li;
    const f = state.settings.footer;
    if (!f?.columns?.[ci]) return;

    if (kind === 'col-title') {
        f.columns[ci].title = t.value;
    } else if (kind === 'label') {
        f.columns[ci].links[li].label = t.value;
    } else if (kind === 'target') {
        const v = t.value;
        if (v === '__custom') {
            // leave as-is; user will type in the custom field
        } else {
            f.columns[ci].links[li].target = v;
        }
    }
});

// Save on blur (avoids re-render while typing)
document.addEventListener('blur', e => {
    const t = e.target;
    if (!t.matches('[data-footer]')) return;
    save();
}, true);
    save();
}
if(t.matches('select[data-bfilter]')){
    window.__bf = Object.assign({status:'all', q:'', event:'all'}, window.__bf || {});
    window.__bf[t.dataset.bfilter] = t.value;
    render();
}if(t.matches('select[data-rfilter]')){
    window.__rf = Object.assign({mode:'all', status:'all', q:'', sort:'newest'}, window.__rf || {});
    window.__rf[t.dataset.rfilter] = t.value;
    render();
}
if(t.matches('select[data-ifilter]')){
    window.__if = Object.assign({status:'all', q:'', type:'all'}, window.__if || {});
    window.__if[t.dataset.ifilter] = t.value;
    render();
}
function badge(s){const m={pending:'warn',confirmed:'ok',cancelled:'danger',completed:'info',published:'ok',draft:'mut',archived:'mut',new:'info',resolved:'ok',active:'ok',revoked:'danger',free:'ok',email:'warn',login:'info',classroom:'ok',online:'info',approved:'ok',rejected:'danger',Blocked:'danger',Expired:'warn',Active:'ok'};return '<span class="badge '+(m[s]||'mut')+'">'+esc(s)+'</span>';}
function _ordBadge(s){const m={pending:'warn',confirmed:'info',shipped:'gold',delivered:'ok',cancelled:'danger'};return '<span class="badge '+(m[s]||'mut')+'">'+esc(s||'—')+'</span>';}
if(t.matches('select[data-ofilter]')){
    window.__of=Object.assign({status:'all',q:''},window.__of||{});
    window.__of[t.dataset.ofilter]=t.value;
    const table=document.getElementById('shop-orders-table');
    if(table)table.innerHTML=renderShopOrdersTable();
    else render();
}
if(t.matches('select[data-mfilter]')){
    window.__mf = Object.assign({view:'library', q:'', type:'all', folder:'all'}, window.__mf || {});
    window.__mf[t.dataset.mfilter] = t.value;
    render();
}
if(t.id==='subSelectAll'){
    const checked=t.checked;
    $$('.subscriber-rowchk').forEach(cb=>cb.checked=checked);
}
if(t.id==='rentalSubSelectAll'){
    const checked=t.checked;
    $$('.rental-subscriber-rowchk').forEach(cb=>cb.checked=checked);
}
});

document.addEventListener('input',e=>{
const t=e.target;if(t.tagName!=='INPUT'&&t.tagName!=='TEXTAREA')return;
if(t.matches&&t.matches('input[name="expires"]'))t.dataset.touched='1';
if(t.id==='npNew'||t.id==='rpNew')meterUpdate('#'+t.id);
if(t.id==='vfEmbed')vfDetectUpdate(t.value);
if (t.id === 'annPublishAt') { refreshAnnouncementStatus(); return; }
const map={bfilter:'__bf',rfilter:'__rf',ifilter:'__if',mfilter:'__mf',vfilter:'__vf',dfilter:'__df'};
const filterDefaults={
    bfilter:{status:'all',q:'',event:'all'},
    rfilter:{mode:'all',status:'all',q:'',sort:'newest'},
    ifilter:{status:'all',q:'',type:'all'},
    mfilter:{view:'library',q:'',type:'all',folder:'all'},
    vfilter:{q:''},
    dfilter:{q:''},
};
for(const k in map){
if(t.matches('[data-'+k+']')&&t.tagName==='INPUT'){
    const mapKey = map[k];
    const attrName = k;
    const filterKey = t.dataset[k];
    window[mapKey]=Object.assign({},filterDefaults[k],window[mapKey]||{});
    debouncedFilterRender(mapKey, filterKey, t.value, attrName);
    break;
}
}
});
// Debounced search for registration inbox
const debouncedSearch = debounce((key, value) => {
    window.__rf = Object.assign({mode:'all', status:'all', q:'', sort:'newest'}, window.__rf || {});
    window.__rf[key] = value;
    render();
}, 250);

document.addEventListener('input', e => {
    const t = e.target;
    if(t.matches('input[data-ofilter="q"]')) {
        window.__of = Object.assign({status:'all', q:''}, window.__of || {});
        window.__of.q = t.value;
        clearTimeout(window.__ofTimer);
        window.__ofTimer = setTimeout(() => {
            const table = document.getElementById('shop-orders-table');
            if (table) table.innerHTML = renderShopOrdersTable();
        }, 250);
        return;
    }
    if(t.matches('input[data-rfilter="q"]')) {
        debouncedSearch('q', t.value);
        // Restore focus after render
        setTimeout(() => {
            const el = document.querySelector('input[data-rfilter="q"]');
            if(el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
        }, 0);
    }
});
