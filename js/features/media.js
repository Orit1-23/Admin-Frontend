// js/features/media.js - PAGES['media'] + media folder helpers
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, ago, getOptimizedImageUrl } from '../core/utils.js';
/* ============================================================
   MEDIA FOLDERS — Media Library subfolder helpers
   ============================================================ */
const MEDIA_FOLDERS = [
  { value: 'media',           label: 'General'   },
  { value: 'media/portfolio', label: 'Portfolio' },
  { value: 'media/team',      label: 'Team'      },
  { value: 'media/courses',   label: 'Courses'   },
  { value: 'media/studio',    label: 'Studio'    },
];
const MEDIA_FOLDER_LABELS = MEDIA_FOLDERS.reduce((acc, f) => {
  acc[f.value] = f.label;
  return acc;
}, {});
export function folderLabelFromKey(key) {
  const parts = String(key || '').split('/').filter(Boolean);
  // Legacy/root: media/foo.jpg → parts = ['media','foo.jpg'] → General
  if (parts.length <= 2) return 'General';
  // media/portfolio/foo.jpg → parts = ['media','portfolio','foo.jpg']
  const path = parts.slice(0, parts.length - 1).join('/');
  return MEDIA_FOLDER_LABELS[path] || (parts[1] ? parts[1].charAt(0).toUpperCase() + parts[1].slice(1) : 'General');
}
export function mediaFolderOptionsHtml(selected) {
  return MEDIA_FOLDERS.map(f =>
    '<option value="' + f.value + '"' + (f.value === selected ? ' selected' : '') + '>' + f.label + '</option>'
  ).join('');
}

PAGES['media']=()=>{
const st=window.__mf||{q:'',type:'all',folder:'all',view:'library'};
const folderMatches = m => st.folder==='all' || folderLabelFromKey(m.key) === st.folder;
let list=st.view==='trash'
  ? state.trash
  : state.media.filter(m => folderMatches(m) && (st.type==='all'||m.type===st.type) && (!st.q||(m.name+m.tags).toLowerCase().includes(st.q.toLowerCase())));
return '<div class="toolbar"><div class="tabs" style="margin:0"><a href="#" class="'+(st.view==='library'?'active':'')+'" data-action="media-view" data-view="library">Library</a><a href="#" class="'+(st.view==='trash'?'active':'')+'" data-action="media-view" data-view="trash">Trash ('+state.trash.length+')</a></div><input class="inp" placeholder="Search tags / name…" value="'+esc(st.q)+'" data-mfilter="q"><select class="inp" data-mfilter="type"><option value="all">All types</option><option value="image" '+(st.type==='image'?'selected':'')+'>Images</option><option value="video" '+(st.type==='video'?'selected':'')+'>Video</option><option value="file" '+(st.type==='file'?'selected':'')+'>Files</option></select><select class="inp" data-mfilter="folder"><option value="all">All folders</option>'+MEDIA_FOLDERS.map(f=>'<option value="'+esc(f.label)+'" '+(st.folder===f.label?'selected':'')+'>'+esc(f.label)+'</option>').join('')+'</select><div class="spacer"></div><button class="btn primary" data-action="media-upload">'+ic('upload')+'Upload Files</button></div>'+
(st.view==='library'?'<div class="media-grid">'+(list.map(m=>{
  const folderLabel = folderLabelFromKey(m.key);
  const folderChip = (folderLabel && folderLabel !== 'General') ? '<span class="folder-chip">'+esc(folderLabel)+'</span>' : '';
    const uploadProgress = Math.max(0, Math.min(100, Number(m.uploadProgress) || 0));
    const uploadOverlay = m.uploading
      ? '<div class="media-upload-overlay"><div class="media-upload-progress-head"><span>'+esc(m.uploadStatus || 'Preparing...')+'</span><b>'+uploadProgress+'%</b></div><div class="media-upload-track" role="progressbar" aria-label="Upload progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+uploadProgress+'"><span style="width:'+uploadProgress+'%"></span></div></div>'
      : '';
    return '<div class="media-card'+(m.uploading?' is-uploading':'')+'" data-action="media-detail" data-id="'+m.id+'"><div class="im" style="background-image:url('+esc(getOptimizedImageUrl(m.url,200))+')">'+uploadOverlay+'</div>'+folderChip+'<div class="mc-b"><b>'+esc(m.name)+'</b><span>'+esc(m.size)+' · '+esc(m.tags||'')+'</span></div></div>';
}).join('')||'<div class="empty" style="grid-column:1/-1"><div class="big">Library is empty</div>Upload images, video or files. Every module pulls from here.</div>')+'</div>':
'<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>File</th><th>Deleted</th><th></th></tr></thead><tbody>'+(list.map(m=>'<tr><td>'+esc(m.name)+'</td><td class="t" style="color:var(--mut2)">'+ago(m._trashedAt||m.at)+'</td><td><div class="row-actions"><button class="btn sm" data-action="trash-restore" data-id="'+m.id+'">'+ic('up')+'Restore</button><button class="btn sm danger" data-action="trash-delete" data-id="'+m.id+'">'+ic('trash')+'Delete Forever</button></div></td></tr>').join('')||'<tr><td colspan="3"><div class="empty">Trash is empty.</div></td></tr>')+'</tbody></table></div></div>')+
'<div class="note" style="margin-top:16px">Supported: JPG · PNG · WEBP · SVG · MP4 · PDF. Every module picks media from this library.</div>';
};
