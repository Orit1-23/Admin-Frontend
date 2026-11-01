// js/events/late-handlers.js - Later add-ons: dblclick row select, backup restore, notif filters, report range, social validation
// (split from the original Admin-Frontend/js/script.js - logic unchanged)

/* ============================================================
   REGISTRATION INBOX — Double-tap to select + row highlight
   ============================================================ */
import { $, $$, esc, debounce, toast, ic } from '../core/utils.js';
import { state, save } from '../core/state.js';
import { render } from '../core/router.js';
import{renderReportsContent} from '../features/reports.js';
import { openModal } from '../components/modal.js';

// Double-click on any row → toggle its checkbox
document.addEventListener('dblclick', e => {
    const tr = e.target.closest('tr');
    if(!tr) return;
    const cb = tr.querySelector('input.rowchk[data-kind="reg"]');
    if(!cb) return;
    // Don't toggle if user double-clicked the checkbox itself (avoid double-flip)
    if(e.target.tagName === 'INPUT') return;
    cb.checked = !cb.checked;
    tr.style.background = cb.checked ? 'rgba(193,141,81,.08)' : '';
});

// Highlight rows when their checkbox is toggled
document.addEventListener('change', e => {
    const t = e.target;

    // ---------- Backup restore ----------
    if (t.id === 'restoreFile') {
    const file = t.files && t.files[0];
    t.value = '';   // reset immediately so the same file can be re-picked
    if (!file) return;

    const reader = new FileReader();
    reader.onload = ev => {
        let parsed;
        try {
            parsed = JSON.parse(ev.target.result);
        } catch (err) {
            toast('Restore failed: file is not valid JSON', 'err');
            return;
        }

        // ---- Validate structure ----
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            toast('Restore failed: top-level must be an object', 'err');
            return;
        }
        if (!parsed._v) {
            toast('Restore failed: missing version marker (_v). File is not an ORIT admin backup.', 'err');
            return;
        }
        if (Number(parsed._v) !== Number(state._v)) {
            if (!confirm('This backup is from schema version ' + parsed._v +
                         ', but the current admin is version ' + state._v + '.\n\n' +
                         'Restoring may cause layout or settings issues. Continue anyway?')) {
                return;
            }
        }

        // ---- Build a preview ----
        const preview = {
            _v: parsed._v,
            auth: parsed.auth ? (parsed.auth.email || 'present') : 'none',
            users: Array.isArray(parsed.users) ? parsed.users.length : 0,
            bookings: Array.isArray(parsed.bookings) ? parsed.bookings.length : 0,
            registrations: Array.isArray(parsed.academy?.registrations) ? parsed.academy.registrations.length : 0,
            students: Array.isArray(parsed.studentEnv?.students) ? parsed.studentEnv.students.length : 0,
            inquiries: Array.isArray(parsed.contact?.inquiries) ? parsed.contact.inquiries.length : 0,
            media: Array.isArray(parsed.media) ? parsed.media.length : 0,
            activity: Array.isArray(parsed.activity) ? parsed.activity.length : 0,
            settingsSections: parsed.settings ? Object.keys(parsed.settings).length : 0,
        };

        const row = (label, val) =>
            '<div class="fi" style="padding:6px 0"><div style="flex:1;min-width:0">'+esc(label)+'</div><b>'+esc(String(val))+'</b></div>';

        openModal(
            '<div class="modal-h"><h3>Confirm Restore</h3>'+
                '<div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div>'+
            '</div>'+
            '<div class="modal-b">'+
                '<div class="note warnnote" style="margin-bottom:14px">'+
                    ic('shield')+' <b>This will OVERWRITE your current admin state.</b> '+ 
                    'Your Supabase database is <b>not</b> affected — only admin panel settings, layout, and local preferences will be replaced.'+
                '</div>'+
                '<div class="sec-title" style="margin-top:0">Backup Contents</div>'+
                '<div class="feed">'+
                    row('Schema version', preview._v)+
                    row('Logged-in user', preview.auth)+
                    row('Admin users', preview.users)+
                    row('Bookings', preview.bookings)+
                    row('Registrations', preview.registrations)+
                    row('Students', preview.students)+
                    row('Inquiries', preview.inquiries)+
                    row('Media files', preview.media)+
                    row('Activity entries', preview.activity)+
                    row('Settings sections', preview.settingsSections)+
                '</div>'+
                '<div class="sec-title">Suggested next step</div>'+
                '<div class="note" style="font-size:12px">'+
                    'Before restoring, download your <b>current</b> admin settings via the button below. '+
                    'That way you can revert if the restore causes problems.'+
                '</div>'+
                '<div class="toolbar" style="margin-top:16px">'+
                    '<button class="btn" data-action="backup-now">'+ic('download')+'Back Up Current First</button>'+
                    '<div class="spacer"></div>'+
                    '<button class="btn" data-action="modal-close">'+ic('x')+'Cancel</button>'+
                    '<button class="btn danger" id="confirmRestoreBtn">'+ic('upload')+'Restore Now</button>'+
                '</div>'+
            '</div>',
            true
        );

        // Wire the confirm button
        setTimeout(() => {
            const btn = document.getElementById('confirmRestoreBtn');
            if (!btn) return;
            btn.onclick = () => {
                try {
                    localStorage.setItem(KEY, JSON.stringify(parsed));
                    toast('Restore complete. Reloading…');
                    setTimeout(() => location.reload(), 800);
                } catch (e) {
                    toast('Restore failed: ' + e.message, 'err');
                }
            };
        }, 30);
    };
    reader.readAsText(file);
    return;
}

    // ---------- Registration row highlighting ----------
    if (t.matches && t.matches('input.rowchk[data-kind="reg"]')) {
        const tr = t.closest('tr');
        if (tr) tr.style.background = t.checked ? 'rgba(193,141,81,.08)' : '';
    }
    // Select-all also updates all row highlights
    if (t.matches && t.matches('input[data-action="sel-all"][data-kind="reg"]')) {
        document.querySelectorAll('.rowchk[data-kind="reg"]').forEach(cb => {
            cb.checked = t.checked;
            const tr = cb.closest('tr');
            if (tr) tr.style.background = t.checked ? 'rgba(193,141,81,.08)' : '';
        });
    }
});
/* ---- Notification filters ---- */
const debouncedNotifSearch = (() => {
    let timer;
    return (v) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            window.__nf = Object.assign({unreadOnly:false, q:''}, window.__nf || {});
            window.__nf.q = v;
            render();
            setTimeout(() => {
                const el = document.querySelector('input[data-nfilter="q"]');
                if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
            }, 0);
        }, 300);
    };
})();

document.addEventListener('input', e => {
    if (e.target.matches && e.target.matches('input[data-nfilter="q"]')) {
        debouncedNotifSearch(e.target.value);
    }
});

// (unreadOnly filter replaced by the notif-filter tabs above)
/* ---- Reports date range ---- */
document.addEventListener('change', e => {
    const t = e.target;
    if (!t.matches || !t.matches('[data-rptfilter]')) return;
    window.__rpt = Object.assign({ range: 'all', from: '', to: '' }, window.__rpt || {});
    window.__rpt[t.dataset.rptfilter] = t.value;
    const content = document.getElementById('reports-content');
    if (content) content.innerHTML = renderReportsContent();
});

/* ---- Social links live validation ---- */
document.addEventListener('input', e => {
    const t = e.target;
    if (!t.matches || !t.matches('input[data-social-input]')) return;

    const key = t.dataset.socialInput;
    const val = t.value;
    const label = t.closest('.field')?.querySelector('label > span:last-child');

    // Reuse the classifier from PAGES['settings/social']
    const platforms = {
        instagram: ['instagram.com'],
        facebook:  ['facebook.com','fb.com'],
        tiktok:    ['tiktok.com'],
        linkedin:  ['linkedin.com'],
        youtube:   ['youtube.com','youtu.be'],
        x:         ['x.com','twitter.com'],
    };
    const hosts = platforms[key] || [];

    let state, msg, color, icon;
    const v = String(val || '').trim();

    if (!v) {
        state = 'empty'; msg = 'Empty — the icon will be hidden on the client site.'; color = 'var(--mut2)'; icon = 'ph-info';
    } else if (v === '#') {
        state = 'ok'; msg = 'Placeholder — icon stays visible but does nothing when clicked.'; color = 'var(--ok)'; icon = 'ph-check-circle';
    } else if (/^https?:\/\//i.test(v)) {
        try {
            const u = new URL(v);
            const host = u.hostname.replace(/^www\./, '');
            const matches = hosts.some(h => host === h || host.endsWith('.' + h));
            if (matches) {
                msg = 'Valid URL — will open in a new tab.'; color = 'var(--ok)'; icon = 'ph-check-circle';
            } else {
                msg = 'Valid URL but does not match ' + key + '. Double-check the domain.'; color = 'var(--warn)'; icon = 'ph-warning';
            }
        } catch {
            msg = 'Could not parse this as a URL.'; color = 'var(--danger)'; icon = 'ph-x-circle';
        }
    } else if (/\./.test(v) && !/\s/.test(v)) {
        msg = 'Missing "https://". Will be auto-prepended on the client site.'; color = 'var(--warn)'; icon = 'ph-warning';
    } else if (/^@[\w.\-]+$/.test(v)) {
        msg = 'Looks like a bare handle. Use the full profile URL.'; color = 'var(--warn)'; icon = 'ph-warning';
    } else {
        msg = 'Not a recognizable URL. Add "https://" and a domain.'; color = 'var(--danger)'; icon = 'ph-x-circle';
    }

    if (label) {
        label.style.color = color;
        label.innerHTML = '<i class="ph ' + icon + '"></i>' + escapeHtmlAdmin(msg);
    }
});

// Tiny helper used above (admin side); avoids pulling in a full escape utility
function escapeHtmlAdmin(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
