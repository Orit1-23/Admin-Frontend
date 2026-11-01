// js/features/settings.js - PAGES['settings/*'] - Security, Social, Footer, Emails, Backup, Terms
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, fdate } from '../core/utils.js';
import { card, fieldInput, settingsForm } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';
import { NAV } from '../core/router.js'; // Needed for the injection at the bottom


PAGES['settings/security']=()=>card('Security Policy',
'<div class="note gold" style="margin-bottom:14px">Policy enforces on both the UI and the server. Super-admin-only.</div>'+
settingsForm('settings.security',[
    {k:'policy',l:'Password Policy',t:'select',o:[{v:'Strong (12+ chars)',l:'Strong — 12+ characters, upper/lower, number, symbol'},{v:'Minimum (8+ chars)',l:'Minimum — 8+ characters'}]},
    {k:'tfa',l:'Two-Factor Authentication',t:'toggle',help:'Not yet enforced on login. Stored for future auth session.'},
    {k:'timeout',l:'Session Timeout (minutes)',t:'number',help:'Stored for future auth session. Not yet enforced.'},
    {k:'failedLimit',l:'Failed Login Attempts Before Lockout',t:'number',help:'Stored for future auth session. Not yet enforced.'},
    {k:'expiry',l:'Password Expiry (days)',t:'number',help:'Stored for future auth session. Not yet enforced.'}
]));
PAGES['settings/social']=()=>{
    const cur = state.settings.social || {};

    /* Platform metadata — used for validation + placeholder text */
    const platforms = [
        { k: 'instagram', l: 'Instagram',   icon: 'ph-instagram-logo', ph: 'https://instagram.com/yourhandle',   host: ['instagram.com'] },
        { k: 'facebook',  l: 'Facebook',    icon: 'ph-facebook-logo',  ph: 'https://facebook.com/yourpage',      host: ['facebook.com','fb.com'] },
        { k: 'tiktok',    l: 'TikTok',      icon: 'ph-tiktok-logo',    ph: 'https://tiktok.com/@yourhandle',     host: ['tiktok.com'] },
        { k: 'linkedin',  l: 'LinkedIn',    icon: 'ph-linkedin-logo',  ph: 'https://linkedin.com/company/yourco',host: ['linkedin.com'] },
        { k: 'youtube',   l: 'YouTube',     icon: 'ph-youtube-logo',   ph: 'https://youtube.com/@yourchannel',   host: ['youtube.com','youtu.be'] },
        { k: 'x',         l: 'X (Twitter)', icon: 'ph-x-logo',         ph: 'https://x.com/yourhandle',           host: ['x.com','twitter.com'] },
    ];

    /* Classify a URL so we can show the right hint */
    function classifyUrl(key, raw) {
        const v = String(raw || '').trim();
        if (!v) return { state: 'empty',   msg: 'Empty — the icon will be hidden on the client site.' };
        if (v === '#') return { state: 'ok', msg: 'Placeholder — icon stays visible but does nothing when clicked.' };

        const hasScheme = /^https?:\/\//i.test(v);
        const looksLikeUrl = /\./.test(v) && !/\s/.test(v);
        const looksLikeHandle = /^@[\w.\-]+$/.test(v);

        if (hasScheme) {
            try {
                const u = new URL(v);
                const host = u.hostname.replace(/^www\./, '');
                const meta = platforms.find(p => p.k === key);
                const matchesPlatform = meta && meta.host.some(h => host === h || host.endsWith('.' + h));
                if (!matchesPlatform) {
                    return { state: 'warn', msg: 'Looks valid but does not match ' + meta.l + '. Double-check the domain.' };
                }
                return { state: 'ok', msg: 'Valid URL — will open in a new tab.' };
            } catch {
                return { state: 'err', msg: 'Could not parse this as a URL.' };
            }
        }

        if (looksLikeUrl) {
            return { state: 'warn', msg: 'Missing "https://". Will be auto-prepended on the client site.' };
        }

        if (looksLikeHandle) {
            return { state: 'warn', msg: 'Looks like a bare handle. Use the full profile URL (e.g. https://' + (platforms.find(p=>p.k===key).host[0]) + '/...).' };
        }

        return { state: 'err', msg: 'Not a recognizable URL. Add "https://" and a domain.' };
    }

    const colorFor = s => s === 'ok' ? 'var(--ok)' : s === 'warn' ? 'var(--warn)' : s === 'err' ? 'var(--danger)' : 'var(--mut2)';
    const iconFor  = s => s === 'ok' ? 'ph-check-circle' : s === 'warn' ? 'ph-warning' : s === 'err' ? 'ph-x-circle' : 'ph-info';

    /* Rows */
    const rows = platforms.map(p => {
        const val = cur[p.k] || '';
        const { state: st, msg } = classifyUrl(p.k, val);
        return '<div class="field">'+
            '<label style="display:flex;align-items:center;gap:8px">'+
                '<i class="ph '+p.icon+'" style="font-size:15px;color:#9ca3af"></i>'+
                '<span>'+p.l+'</span>'+
                '<span style="margin-left:auto;font-size:11px;color:'+colorFor(st)+';display:flex;align-items:center;gap:4px">'+
                    '<i class="ph '+iconFor(st)+'"></i>'+esc(msg)+
                '</span>'+
            '</label>'+
            '<input class="inp" name="'+p.k+'" id="soc_'+p.k+'" value="'+esc(val)+'" placeholder="'+esc(p.ph)+'" data-social-input="'+p.k+'">'+
        '</div>';
    }).join('');

    const form = '<form data-form="settings" data-path="settings.social">'+rows+
        '<div class="note" style="margin-top:6px;font-size:12px">'+
            ic('info')+' <b>Rules:</b> '+
            'Leave blank to hide the icon. Use <b>#</b> to keep it visible but non-clickable. '+
            'URLs missing <b>https://</b> will be auto-corrected on the client site.'+
        '</div>'+
        '<button class="btn primary" type="submit" style="margin-top:14px">'+ic('check')+'Save Social Links</button>'+
    '</form>';

    /* Preview — shows what each icon will do on the client */
    const preview = '<div class="feed">'+
        platforms.map(p => {
            const raw = String(cur[p.k] || '').trim();
            const norm = normalizeSocialUrlAdmin(p.k, raw);
            return '<div class="fi">'+
                '<div class="fic"><i class="ph '+p.icon+'"></i></div>'+
                '<div style="flex:1;min-width:0">'+
                    '<div><b>'+p.l+'</b></div>'+
                    (norm
                        ? '<div class="t" style="color:var(--mut2);word-break:break-all">'+esc(norm)+'</div>'
                        : '<div class="t">Icon hidden on client</div>')+
                '</div>'+
                (norm ? '<span class="badge ok">visible</span>' : '<span class="badge mut">hidden</span>')+
            '</div>';
        }).join('')+
    '</div>';

    return '<div class="grid g2" style="align-items:start">'+
        card('Social Media Links', form)+
        card('Client Preview', preview)+
    '</div>';
};

function normalizeSocialUrlAdmin(key, raw) {
    const v = String(raw || '').trim();
    if (!v) return '';
    if (v === '#') return '#';
    if (/^https?:\/\//i.test(v)) return v;
    if (/\./.test(v) && !/\s/.test(v)) return 'https://' + v;
    return '';
}
PAGES['settings/footer']=()=>{
    const cur = state.settings.footer || {
        copyrightMode:'auto', copyrightCustom:'',
        showBackToTop:false, columns:[],
        blurb:'', blurbAm:''
    };
    const siteName = state.settings.brand?.siteName || 'ORIT PRODUCTION';

    /* ---- Copyright + Back-to-Top form ---- */
    const copyrightForm = '<form data-form="settings" data-path="settings.footer">'+
        '<div class="field"><label>Copyright Mode</label>'+
            '<select class="inp" name="copyrightMode">'+
                '<option value="auto" '+(cur.copyrightMode==='auto'?'selected':'')+'>Auto (from Brand → Site Name)</option>'+
                '<option value="custom" '+(cur.copyrightMode==='custom'?'selected':'')+'>Custom text</option>'+
            '</select>'+
            '<div class="help">Auto uses the site name configured for the site.</div>'+
        '</div>'+
        '<div class="field"><label>Custom Copyright</label>'+
            '<input class="inp" name="copyrightCustom" value="'+esc(cur.copyrightCustom||'')+'" placeholder="© {year} '+esc(siteName)+'. All rights reserved.">'+
            '<div class="help">{year} is replaced with the current year at render time.</div>'+
        '</div>'+
        '<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px">'+
            '<span>Back-to-Top Button</span>'+
            '<label class="switch"><input type="checkbox" name="showBackToTop" '+(cur.showBackToTop?'checked':'')+'><span></span></label>'+
        '</label>'+
            '<div class="help">Adds a floating scroll-to-top button in the corner of the client site.</div>'+
        '</div>'+
        '<button class="btn primary" type="submit">'+ic('check')+'Save</button>'+
    '</form>';

    /* ---- Blurb form ---- */
    const blurbForm = '<form data-form="settings" data-path="settings.footer">'+
        '<div class="field"><label>Brand Blurb (English)</label>'+
            '<textarea class="inp" name="blurb" rows="4" placeholder="A short description of your studio…">'+esc(cur.blurb||'')+'</textarea>'+
        '</div>'+
        '<div class="field"><label>Brand Blurb (Amharic / አማርኛ)</label>'+
            '<textarea class="inp" name="blurbAm" rows="4">'+esc(cur.blurbAm||'')+'</textarea>'+
        '</div>'+
        '<button class="btn primary" type="submit">'+ic('check')+'Save</button>'+
    '</form>';

    /* ---- Columns editor (unchanged logic) ---- */
    const columnBlock = (col, ci) => {
        const c = col || { title:'', links:[] };
        const KNOWN = ['home','about','portfolio','services','academy','shop','contact'];

        let linksArr = c.links;
        if (typeof linksArr === 'string') {
            linksArr = linksArr.split('\n').map(s => s.trim()).filter(Boolean).map(label => ({
                label,
                target: KNOWN.find(t => t.toLowerCase() === label.toLowerCase().replace(/\s+/g,'')) || 'home'
            }));
        } else if (!Array.isArray(linksArr)) {
            linksArr = [];
        }

        const linkRows = linksArr.map((link, li) => {
            const isCustom = KNOWN.indexOf(link.target) === -1;
            return '<div class="footer-link-row" data-ci="'+ci+'" data-li="'+li+'">'+
                '<input class="inp" data-footer="label" data-ci="'+ci+'" data-li="'+li+'" value="'+esc(link.label)+'" placeholder="Label">'+
                '<select class="inp" data-footer="target" data-ci="'+ci+'" data-li="'+li+'">'+
                    ['home','about','portfolio','services','academy','shop','contact']
                        .map(t => '<option value="'+t+'" '+(link.target===t?'selected':'')+'>'+t+'</option>').join('') +
                    '<option value="__custom" '+(isCustom?'selected':'')+'>custom URL</option>'+
                '</select>'+
                (isCustom
                    ? '<input class="inp" data-footer="target" data-ci="'+ci+'" data-li="'+li+'" value="'+esc(link.target)+'" placeholder="https://...">'
                    : '<span></span>')+
                '<button class="mini" data-action="footer-link-up" data-ci="'+ci+'" data-li="'+li+'" title="Move up">'+ic('up')+'</button>'+
                '<button class="mini" data-action="footer-link-down" data-ci="'+ci+'" data-li="'+li+'" title="Move down">'+ic('down')+'</button>'+
                '<button class="mini danger" data-action="footer-link-del" data-ci="'+ci+'" data-li="'+li+'" title="Delete">'+ic('trash')+'</button>'+
            '</div>';
        }).join('');

        return '<div class="footer-col-block">'+
            '<div class="footer-col-head">'+
                '<input class="inp" data-footer="col-title" data-ci="'+ci+'" value="'+esc(col.title)+'" placeholder="Column title">'+
                '<button class="mini" data-action="footer-col-up" data-ci="'+ci+'" title="Move up">'+ic('up')+'</button>'+
                '<button class="mini" data-action="footer-col-down" data-ci="'+ci+'" title="Move down">'+ic('down')+'</button>'+
                '<button class="mini danger" data-action="footer-col-del" data-ci="'+ci+'" title="Delete column">'+ic('trash')+'</button>'+
            '</div>'+
            '<div class="footer-link-list">'+(linkRows || '<div class="help">No links yet.</div>')+'</div>'+
            '<button class="btn sm" data-action="footer-link-add" data-ci="'+ci+'">'+ic('plus')+'Add Link</button>'+
        '</div>';
    };

    return '<div class="grid g2" style="align-items:start">'+
        '<div style="display:flex;flex-direction:column;gap:18px">'+
            card('Copyright', copyrightForm)+
            card('Brand Blurb', blurbForm)+
        '</div>'+
        card('Footer Columns',
            '<div class="note gold">Each column has a title and a list of links. Use "custom URL" for external links — the client opens them in a new tab automatically.</div>'+
            '<div class="footer-cols-wrap">'+
                ((cur.columns || []).map((col, ci) => columnBlock(col, ci)).join('') || '<div class="empty">No columns yet.</div>')+
            '</div>'+
            '<button class="btn primary" data-action="footer-col-add" style="margin-top:14px">'+ic('plus')+'Add Column</button>'+
            '<button class="btn primary" data-action="footer-save" style="margin-top:14px;margin-left:10px">'+ic('check')+'Save Columns</button>'
        )+
    '</div>';
};
PAGES['settings/emails']=()=>entityToolbar('emailTemplates')+entityList('emailTemplates');
PAGES['settings/backup']=()=>{
    const cur = state.settings.backup || {};
    const usedKB = Math.round(new Blob([JSON.stringify(state)]).size / 1024);

    // ---- How long since last backup? ----
    const lastBackupAt = cur.lastBackup ? new Date(cur.lastBackup) : null;
    const daysSince = lastBackupAt
        ? Math.floor((Date.now() - lastBackupAt.getTime()) / 864e5)
        : null;
    const staleColor = daysSince === null ? 'var(--danger)'
                     : daysSince > 30     ? 'var(--danger)'
                     : daysSince > 7      ? 'var(--warn)'
                     : 'var(--ok)';
    const staleLabel = daysSince === null ? 'Never backed up'
                     : daysSince === 0    ? 'Today'
                     : daysSince === 1    ? '1 day ago'
                     : daysSince + ' days ago';

    // ---- Maintenance form ----
    const maintenanceForm = '<form data-form="settings" data-path="settings.backup">'+
        '<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px">'+
            '<span>Maintenance Mode</span>'+
            '<label class="switch"><input type="checkbox" name="maintenance" '+(cur.maintenance?'checked':'')+'><span></span></label>'+
        '</label>'+
            '<div class="help">Shows a maintenance banner at the top of the admin panel. Does not affect the client site.</div>'+
        '</div>'+
        '<div class="field"><label>Maintenance Message</label>'+
            '<textarea class="inp" name="maintenanceMsg" rows="3" placeholder="We are upgrading. Back shortly.">'+esc(cur.maintenanceMsg||'We are upgrading. Back shortly.')+'</textarea>'+
        '</div>'+
        '<button class="btn primary" type="submit">'+ic('check')+'Save Settings</button>'+
    '</form>';

    // ---- Snapshot stats ----
    const counts = {
        bookings:      (state.bookings||[]).length,
        registrations: (state.academy.registrations||[]).length,
        students:      (state.studentEnv.students||[]).length,
        inquiries:     (state.contact.inquiries||[]).length,
        media:         (state.media||[]).length,
        users:         (state.users||[]).length,
    };

    const statRow = (label, value) =>
        '<div class="fi" style="padding:6px 0"><div style="flex:1;min-width:0">'+esc(label)+'</div><b>'+esc(String(value))+'</b></div>';

    const snapshotCard = '<div class="kv" style="margin-top:6px">'+
        '<dt>Last Backup</dt><dd><span class="badge" style="background:'+staleColor+';color:#050A14;font-weight:800">'+esc(staleLabel)+'</span>'+
            (lastBackupAt?' <span style="color:var(--mut2);font-size:11px">· '+fdate(lastBackupAt)+'</span>':'')+
        '</dd>'+
        '<dt>Local State Size</dt><dd>'+usedKB.toLocaleString()+' KB</dd>'+
    '</div>'+
    '<div class="sec-title">Current Data</div>'+
    '<div class="feed">'+
        statRow('Bookings', counts.bookings)+
        statRow('Registrations', counts.registrations)+
        statRow('Students', counts.students)+
        statRow('Inquiries', counts.inquiries)+
        statRow('Media files', counts.media)+
        statRow('Admin users', counts.users)+
    '</div>';

    // ---- Actions ----
    const actionsCard =
        '<div class="note warnnote" style="margin-bottom:12px;font-size:12px">'+
            ic('shield')+' <b>Important:</b> the settings backup only exports admin panel state (page layouts, text overrides, local preferences). '+
            'It does <b>not</b> include your Supabase database. Use <b>Database Snapshot</b> below to export real records.'+
        '</div>'+
        '<div class="sec-title" style="margin-top:0">1. Admin Settings Backup</div>'+
        '<div class="toolbar" style="margin-bottom:14px">'+
            '<button class="btn primary" data-action="backup-now">'+ic('download')+'Download Settings JSON</button>'+
            '<button class="btn" data-action="backup-restore">'+ic('upload')+'Restore Settings from File</button>'+
            '<input type="file" id="restoreFile" accept=".json" style="display:none">'+
        '</div>'+
        '<div class="sec-title">2. Database Snapshot (CSV)</div>'+
        '<div class="note" style="margin-bottom:12px;font-size:12px">'+
            'Exports live records from Supabase as separate CSV files. Use these to back up or migrate data. '+
            'These are <b>not</b> restorable via the file above — they are read-only exports.'+
        '</div>'+
        '<div class="toolbar">'+
            '<button class="btn" data-action="snapshot-bookings">'+ic('download')+'Bookings</button>'+
            '<button class="btn" data-action="snapshot-registrations">'+ic('download')+'Registrations</button>'+
            '<button class="btn" data-action="snapshot-students">'+ic('download')+'Students</button>'+
            '<button class="btn" data-action="snapshot-inquiries">'+ic('download')+'Inquiries</button>'+
            '<button class="btn" data-action="snapshot-users">'+ic('download')+'Admin Users</button>'+
            '<button class="btn primary" data-action="snapshot-all">'+ic('download')+'Download All as ZIP</button>'+
        '</div>';

    return '<div class="grid g2" style="align-items:start">'+
        card('Maintenance Mode', maintenanceForm)+
        card('Data Overview', snapshotCard)+
    '</div>'+
    '<div style="margin-top:18px">'+
        card('Backup & Snapshot Actions', actionsCard)+
    '</div>';
};
/* ============================================================
TERMS & SERVICE ADMIN CONTROLS  (append-only block — do not edit above)
Adds: Global Settings → Terms & Service
Controls the agreement checkbox on the client Booking submit card
and Academy Registration submit card.
============================================================ */
function defaultTerms() {
  return {
    enabled: true,
    requireBooking: true,
    requireRegistration: true,
    checkboxLabel:   'I agree to the Terms & Service of ORIT PRODUCTION.',
    checkboxLabelAm: 'የORIT PRODUCTIONን የአገልግሎት ውል እስማማለሁ።',
    viewLabel:   'View',
    viewLabelAm: 'ይመልከቱ',
    modalTitle:   'Terms of Service',
    modalTitleAm: 'የአገልግሎት ውል',
    closeLabel:   'Close',
    closeLabelAm: 'ዝጋ',
    body:   'By submitting a booking or registration, you confirm that the information provided is accurate.\nPayments made via bank transfer are verified against the uploaded payment screenshot.\nCancellations must be communicated at least 7 days before the scheduled date to receive a full refund of the booking fee.\nORIT PRODUCTION reserves the right to reschedule sessions due to force majeure or weather conditions.\nAll delivered images remain the intellectual property of ORIT PRODUCTION until full payment is completed.',
    bodyAm: 'ቦታ ማስያዝ ወይም ምዝገባ በማስገባት የሰጡት መረጃ ትክክለኛ መሆኑን ያረጋግጣሉ።\nበባንክ የተላለፈ ክፍያ ከተሰቀለው የክፍያ ስክሪንሾት ጋር ይጋገጣል።\nሙሉ ተመላሽ ለማግኘት ቢያንስ ከ7 ቀናት በፊት ማወቅ ያስፈልጋል።\nORIT PRODUCTION በድንገተኛ ሁኔታዎች ወይም በአየር ሁኔታ ምክንያት ቦታዎችን እንደገና የመርሳት መብት አለው።\nሙሉ ክፍያ እስኪጠናቀቅ ድረስ ሁሉም የተላለፉ ምስሎች የORIT PRODUCTION ንብረት ናቸው።',
  };
}

/* merge defaults into state (keeps any saved values) */
state.settings = state.settings || {};
state.settings.terms = Object.assign(defaultTerms(), state.settings.terms || {});

/* inject nav entry under Global Settings (before Backup & Maintenance) */
(function () {
  const st = NAV.find(n => n.id === 'settings');
  if (st && st.children && !st.children.some(c => c.id === 'terms')) {
    const idx = st.children.findIndex(c => c.id === 'backup');
    const entry = { id: 'terms', label: 'Terms & Service' };
    if (idx > -1) st.children.splice(idx, 0, entry); else st.children.push(entry);
  }
})();

/* page renderer */
PAGES['settings/terms'] = () => {
  const T = state.settings.terms;
  const paras = String(T.body || '').split('\n').filter(Boolean)
    .map(p => '<p style="margin:0 0 10px;color:#d1d5db;font-size:13px;line-height:1.7">' + esc(p) + '</p>').join('');
  const preview =
    '<div style="border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);border-radius:16px;padding:18px">' +
      '<label style="display:flex;align-items:center;gap:10px;color:#e5e7eb;font-size:13px;cursor:pointer;opacity:' + (T.enabled ? '1' : '.45') + '">' +
        '<input type="checkbox" ' + (T.enabled ? 'checked' : '') + ' disabled style="width:18px;height:18px;accent-color:#C18D51;flex:none">' +
        '<span>' + esc(T.checkboxLabel) + ' <a href="#" onclick="return false" style="color:#C18D51;text-decoration:underline">' + esc(T.viewLabel) + '</a></span>' +
      '</label>' +
      '<div style="margin-top:16px;border:1px solid rgba(255,255,255,.12);background:rgba(10,16,28,.6);border-radius:16px;padding:20px">' +
        '<h4 style="color:#fff;font-size:16px;margin:0 0 12px;text-align:center">' + esc(T.modalTitle) + '</h4>' + paras +
        '<div style="margin-top:14px;background:#C18D51;color:#050A14;border-radius:12px;padding:10px;text-align:center;font-weight:700;font-size:13px">' + esc(T.closeLabel) + '</div>' +
      '</div>' +
    '</div>';
  return '<div class="grid g2">' +
    card('Agreement Requirements',
      '<div class="note">Master controls for the Terms & Service agreement checkbox shown on the client Booking submit card and Academy Registration submit card.</div>' +
      settingsForm('settings.terms', [
        { k: 'enabled', l: 'Terms & Service Agreement (Master)', t: 'toggle', help: 'Show / hide the agreement checkbox on both submit cards.' },
        { k: 'requireBooking', l: 'Require on Booking Submit Card', t: 'toggle', help: 'Block booking submission until the box is checked.' },
        { k: 'requireRegistration', l: 'Require on Academy Registration Card', t: 'toggle', help: 'Block registration submission until the box is checked.' }
      ], undefined, true)) +
    card('Labels & Content',(()=>{
      const cur=state.settings.terms;
      const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
      const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,cur[e.k])+hf(a,cur[a.k])+'</div></details>';
      return '<form data-form="settings" data-path="settings.terms">'+
      ha('Checkbox Label Text',{k:'checkboxLabel',l:'Label (English)'},{k:'checkboxLabelAm',l:'Label (Amharic / አማርኛ)'})+
      ha('"View" Link Label',{k:'viewLabel',l:'Label (English)'},{k:'viewLabelAm',l:'Label (Amharic / አማርኛ)'})+
      ha('Terms Modal Title',{k:'modalTitle',l:'Title (English)'},{k:'modalTitleAm',l:'Title (Amharic / አማርኛ)'})+
      ha('Close Button Label',{k:'closeLabel',l:'Label (English)'},{k:'closeLabelAm',l:'Label (Amharic / አማርኛ)'})+
      hf({k:'body',   l:'Terms Body — English',  t:'textarea',rows:6},cur.body)+
hf({k:'bodyAm', l:'Terms Body — Amharic / አማርኛ', t:'textarea',rows:6},cur.bodyAm)+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
    })()) +
    '</div>' +
    '<div style="margin-top:18px">' + card('Live Preview (as clients see it)', preview) + '</div>';
};
