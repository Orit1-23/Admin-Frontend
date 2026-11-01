import { PAGES } from '../core/pages.js';
import { state, save } from '../core/state.js';
import { esc, ic, sameId, fdate, expInfo, parseYouTube, ytThumb, money, PH_OPTS, announcementStatus } from '../core/utils.js';
import { card, badge, fieldInput, settingsForm, announcementBodyField } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';
import { openModal, closeModal } from '../components/modal.js';
import { $ } from '../core/utils.js';
// js/features/academy.js - PAGES['academy/*'] - courses, lessons, videos, documents, students, enrollment, registrations, announcements
// (split from the original Admin-Frontend/js/script.js - logic unchanged)

export function vfDetectUpdate(val){
const box=$('#vfDetect');if(!box)return;
const id=parseYouTube(val);
if(id){box.innerHTML='<img src="'+ytThumb(id)+'" alt=""><div><span class="badge ok">Detected ✓</span> <b style="font-size:12px">YouTube ID: '+id+'</b><div class="help" style="font-size:11px;color:var(--mut2)">Students see this thumbnail on the ORIT player poster.</div></div>';box.dataset.vid=id;}
else if(val&&val.trim()&&/\.(mp4|webm|ogg)(\?|$)/i.test(val.trim())){box.innerHTML='<div><span class="badge info">Direct video link</span><div class="help" style="font-size:11px;color:var(--mut2)">Plays with the native stream inside the player shell.</div></div>';box.dataset.vid='';}
else if(val&&val.trim()){box.innerHTML='<div><span class="badge danger">Not a valid YouTube embed / link</span><div class="help" style="font-size:11px;color:var(--mut2)">Use YouTube Share, then Embed, or a watch / youtu.be link.</div></div>';box.dataset.vid='';}
else{box.innerHTML='<div class="help" style="font-size:11px;color:var(--mut2)">Paste the embed code from your YouTube channel (Share, Embed) or a watch / short link. Detection is live.</div>';box.dataset.vid='';}
}
export function openVideoForm(v){
v=v||null;
const src=v&&v.source?v.source:'yt-embed';
const tV=v?esc(v.title||''):'';
const tA=v?esc(v.titleAm||''):'';
const dV=v?esc(v.desc||''):'';
const dA=v?esc(v.descAm||''):'';
const duration=v?esc(v.duration||''):'';
openModal('<div class="modal-h"><h3>'+(v?'Edit Video':'Add Video')+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="video-save" data-id="'+(v?v.id:'')+'">'+
'<details class="hero-acc"><summary class="hero-acc-h"><span>Video Title</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Title (English)</label><input class="inp" name="title" required value="'+tV+'" placeholder="e.g. M1 Welcome & Setup"></div><div class="field"><label>Title (Amharic / አማርኛ)</label><input class="inp" name="titleAm" value="'+tA+'"></div></div></details>'+
'<div class="field"><label>Status</label><select class="inp" name="status"><option value="published" '+(v&&v.status==='published'?'selected':'')+'>Published</option><option value="draft" '+(v&&v.status==='draft'?'selected':'')+'>Draft</option></select></div>'+
'<div class="frm-row">'+
  ((!v && state.academy.pendingCourseId)
    ? '<input type="hidden" name="course" value="'+esc(state.academy.pendingCourseId)+'"><div class="field"><label>Course</label><input class="inp" value="'+esc(((state.academy.courses||[]).find(c=>sameId(c.id,state.academy.pendingCourseId))||{}).name||'')+'" disabled></div>'
    : '<div class="field"><label>Select Course Category</label><select class="inp" name="course">'+seCourseOpts().map(o=>'<option value="'+esc(o.v)+'" '+(v&&sameId(v.course,o.v)?'selected':'')+'>'+esc(o.l)+'</option>').join('')+'</select></div>')+
  '<div class="field"><label>Lesson (optional — leave blank for course-level)</label><select class="inp" name="lesson">'+
    '<option value="">— None (course-level) —</option>'+
    lessonsOfCourse(v?v.course:(state.academy.pendingCourseId||'')).map(o=>'<option value="'+esc(o.id)+'" '+(v&&sameId(v.lesson,o.id)?'selected':'')+'>'+esc(o.title)+'</option>').join('')+
  '</select><div class="help">If set, this video appears inside that lesson. If left blank, it appears under "General" for the course.</div></div>'+
'</div>'+
'<div class="field"><label>Video Duration</label><input class="inp" name="duration" value="'+duration+'" placeholder="e.g. 12:34 or 1:02:34"><div class="help">Enter the video’s runtime as shown on YouTube or in your video file.</div></div>'+
'<details class="hero-acc"><summary class="hero-acc-h"><span>Video Description</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Description (English)</label><textarea class="inp" name="desc" rows="2" placeholder="What will students learn?">'+dV+'</textarea></div><div class="field"><label>Description (Amharic / አማርኛ)</label><textarea class="inp" name="descAm" rows="2">'+dA+'</textarea></div></div></details>'+
'<div class="field"><label>Video Source</label><select class="inp" name="source"><option value="yt-embed" '+(src==='yt-embed'?'selected':'')+'>YouTube Embed Code</option><option value="yt-link" '+(src==='yt-link'?'selected':'')+'>YouTube Link</option><option value="direct" '+(src==='direct'?'selected':'')+'>Direct Link (MP4)</option></select></div>'+
'<div class="field"><label>YouTube Embed Code / Link</label><textarea class="inp" name="embed" id="vfEmbed" rows="3" placeholder="<iframe src=&quot;https://www.youtube.com/embed/VIDEO_ID&quot; …></iframe>  ·  or https://youtu.be/VIDEO_ID">'+esc(v?v.embed:'')+'</textarea></div>'+
'<div class="field"><label>Live Detection</label><div class="vf-detect" id="vfDetect"></div></div>'+
'<div class="modal-f" style="margin:6px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('check')+'Save & Publish</button></div></form></div>',true);
vfDetectUpdate(v?v.embed:'');
}
export function openPlayer(v){
const cn=(state.academy.courses.find(cc=>sameId(cc.id,v.course))||{}).name||'Student Environment';
const ln=(state.studentEnv.lessons.find(l=>sameId(l.id,v.lesson))||{}).title||'';
openModal('<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><span class="micro">ORIT Player, student preview</span><div style="margin-left:auto"></div><button class="mini" data-action="modal-close">'+ic('x')+'</button></div>'+
'<div class="player-shell"><div class="player-bar"><span class="wm">O</span><div class="pt"><b>'+esc(v.title)+'</b><span>'+esc(cn)+(ln?' · '+esc(ln):'')+'</span></div>'+(v.videoId?'<span class="badge danger yt">'+ic('youtube')+' YouTube</span>':'<span class="badge info yt">'+ic('link')+' Direct</span>')+'</div>'+
'<div class="player-stage" id="playerStage"></div>'+
'<div class="player-note">Clean embed: related videos, share & external-link buttons are disabled. The gear keeps only the Quality setting.</div></div>',true);
// Mount the shared player into the stage container.
const stage=document.getElementById('playerStage');
if(!stage)return;
if(v.videoId&&window.OritPlayer){
window.OritPlayer.mount(stage,v.videoId,{autoplay:true,mute:true});
}else if(v.embed){
stage.innerHTML='<video controls playsinline autoplay style="position:absolute;inset:0;width:100%;height:100%;border-radius:20px;background:#000" src="'+esc(v.embed)+'"></video>';
}
}
let docFileData=null;
export const getDocFileData=()=>docFileData;
export const setDocFileData=data=>{docFileData=data;};
export function openDocForm(v){
v=v||null;
docFileData=(v&&v.fileUrl&&v.source==='upload')?{url:v.fileUrl,name:v.fileName||v.file||'',size:''}:null;
const src=v&&v.source?v.source:'upload';
const upMode=src==='upload';
openModal('<div class="modal-h"><h3>'+(v?'Edit Document':'Upload Document')+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="doc-save" data-id="'+(v?v.id:'')+'">'+
'<div class="field"><label>Document Title</label><input class="inp" name="title" required value="'+esc(v?v.title:'')+'" placeholder="e.g. Course Workbook (PDF)"></div>'+
'<div class="frm-row">'+
  ((!v && state.academy.pendingCourseId)
    ? '<input type="hidden" name="course" value="'+esc(state.academy.pendingCourseId)+'"><div class="field"><label>Course</label><input class="inp" value="'+esc(((state.academy.courses||[]).find(c=>sameId(c.id,state.academy.pendingCourseId))||{}).name||'')+'" disabled></div>'
    : '<div class="field"><label>Select Course Category</label><select class="inp" name="course">'+seCourseOpts().map(o=>'<option value="'+esc(o.v)+'" '+(v&&sameId(v.course,o.v)?'selected':'')+'>'+esc(o.l)+'</option>').join('')+'</select></div>')+
  '<div class="field"><label>Lesson (optional — leave blank for course-level)</label><select class="inp" name="lesson">'+
    '<option value="">— None (course-level) —</option>'+
    lessonsOfCourse(v?v.course:(state.academy.pendingCourseId||'')).map(o=>'<option value="'+esc(o.id)+'" '+(v&&sameId(v.lesson,o.id)?'selected':'')+'>'+esc(o.title)+'</option>').join('')+
  '</select><div class="help">If set, this document appears inside that lesson. If left blank, it appears under "General" for the course.</div></div>'+
'</div>'+
'<div class="field"><label>Document Description</label><textarea class="inp" name="desc" rows="2" placeholder="What is inside?">'+esc(v?v.desc:'')+'</textarea></div>'+
'<div class="field"><label>File Source</label><select class="inp" name="docsource"><option value="upload" '+(upMode?'selected':'')+'>Upload File (PDF / DOC / ZIP)</option><option value="link" '+(!upMode?'selected':'')+'>Paste File Link</option></select></div>'+
'<div class="field" id="docUploadBox" style="'+(upMode?'':'display:none')+'"><label>Upload File</label><div class="doc-drop" data-action="doc-browse">'+ic('upload')+'<div style="font-weight:700;font-size:12px;margin-top:4px">Click to choose a file</div><div class="help" id="docFileLabel" style="margin-top:2px">'+(v&&upMode&&v.fileName?('Current: '+esc(v.fileName)):'PDF, DOC, ZIP, stored with the document')+'</div></div><input type="file" id="docFile" accept=".pdf,.doc,.docx,.zip,.rar,.txt" style="display:none"></div>'+
'<div class="field" id="docLinkBox" style="'+(upMode?'display:none':'')+'"><label>File Link (URL)</label><input class="inp" name="link" value="'+esc(v&&!upMode?v.fileUrl:'')+'" placeholder="https://…/workbook.pdf"></div>'+
'<div class="field"><label>Status</label><select class="inp" name="status"><option value="published" '+(v&&v.status==='published'?'selected':'')+'>Published</option><option value="draft" '+(v&&v.status==='draft'?'selected':'')+'>Draft</option></select></div>'+
'<div class="modal-f" style="margin:6px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('check')+'Save & Publish</button></div></form></div>',true);
}
export function resolveDocUrl(d){
if(!d||!d.fileUrl)return null;
if(String(d.fileUrl).indexOf('data:')===0)return d.fileUrl;
if(String(d.fileUrl).indexOf('blob:')===0)return d.fileUrl;
if(/^https?:\/\//i.test(d.fileUrl))return d.fileUrl;
return null;
}
export function courseCatFormHtml(item){
const v=item?esc(item.name||''):'';
const va=item?esc(item.nameAm||''):'';
return '<form data-form="entity" data-entity="courseCats" data-id="'+(item?item.id:'')+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Category Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Name (English)</label><input class="inp" name="name" value="'+v+'" required></div><div class="field"><label>Name (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+va+'"></div></div></details><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function courseFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const catO=()=>state.academy.categories.map(c=>({v:c.id,l:c.name}));
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
return '<form data-form="entity" data-entity="courses" data-id="'+(item?item.id:'')+'">'+
ha('Course Name',{k:'name',l:'Name (English)'},{k:'nameAm',l:'Name (Amharic / አማርኛ)'})+
hf({k:'cat',l:'Category',t:'select',o:catO},item?item.cat:'')+
hf({k:'img',l:'Course Image',t:'media'},item?item.img:'')+
ha('Badge (Popular, Premium, New…)',{k:'badges',l:'Badge (English)'},{k:'badgesAm',l:'Badge (Amharic / አማርኛ)'})+
ha('Level',{k:'level',l:'Level (English)',ph:'Beginner / Advanced'},{k:'levelAm',l:'Level (Amharic / አማርኛ)'})+
ha('Description',{k:'desc',l:'Description (English)',t:'textarea'},{k:'descAm',l:'Description (Amharic / አማርኛ)',t:'textarea'})+
ha('Time Duration',{k:'duration',l:'Duration (English)',ph:'4 Weeks'},{k:'durationAm',l:'Duration (Amharic / አማርኛ)'})+
hf({k:'fileType',l:'Course File Type (File or Link)',t:'select',o:[{v:'File',l:'File'},{v:'Link',l:'Link'}]},item?item.fileType:'')+
hf({k:'file',l:'Course File / Link URL',ph:'course.zip or https://…'},item?item.file:'')+
ha('Price (Classroom)',{k:'priceClass',l:'Price (English)',t:'number'},{k:'priceClassAm',l:'Price Label (Amharic / አማርኛ)'})+
ha('Price (Online)',{k:'priceOnline',l:'Price (English)',t:'number'},{k:'priceOnlineAm',l:'Price Label (Amharic / አማርኛ)'})+
ha('Curriculum Outline (one per line)',{k:'curriculum',l:'Curriculum (English)',t:'textarea'},{k:'curriculumAm',l:'Curriculum (Amharic / አማርኛ)',t:'textarea'})+
hf({k:'instructor',l:'Instructor',t:'select',o:()=>state.about.team.map(t=>({v:t.id,l:t.name}))},item?item.instructor:'')+
hf({k:'maxSeats',l:'Max Seats (Classroom)',t:'number'},item?item.maxSeats:'')+
hf({k:'status',l:'Visibility',t:'select',o:[{v:'published',l:'Published'},{v:'draft',l:'Draft'},{v:'archived',l:'Archived'}]},item?item.status:'')+
ha('SEO Title',{k:'seoTitle',l:'SEO Title (English)'},{k:'seoTitleAm',l:'SEO Title (Amharic / አማርኛ)'})+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function lessonFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const courseO=()=>state.academy.courses.map(c=>({v:c.id,l:c.name}));
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
return '<form data-form="entity" data-entity="seLessons" data-id="'+(item?item.id:'')+'">'+
ha('Lesson Title',{k:'title',l:'Title (English)'},{k:'titleAm',l:'Title (Amharic / አማርኛ)'})+
((!item && state.academy.pendingCourseId)
  ? '<input type="hidden" name="course" value="'+esc(state.academy.pendingCourseId)+'"><div class="field"><label>Course</label><input class="inp" value="'+esc(((state.academy.courses||[]).find(c=>sameId(c.id,state.academy.pendingCourseId))||{}).name||'')+'" disabled></div>'
  : hf({k:'course',l:'Select Course Category',t:'select',o:courseO},item?item.course:''))+
hf({k:'fileType',l:'Lesson File Type (File or Link)',t:'select',o:[{v:'File',l:'File'},{v:'Link',l:'Link'}]},item?item.fileType:'')+
hf({k:'file',l:'Lesson File / Link URL'},item?item.file:'')+
ha('Lesson Description',{k:'desc',l:'Description (English)',t:'textarea'},{k:'descAm',l:'Description (Amharic / አማርኛ)',t:'textarea'})+
hf({k:'status',l:'Visibility',t:'select',o:[{v:'published',l:'Published'},{v:'draft',l:'Draft'}]},item?item.status:'')+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function seStudentFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
return '<form data-form="entity" data-entity="seStudents" data-id="'+(item?item.id:'')+'">'+
ha('Student Name',{k:'name',l:'Name (English)'},{k:'nameAm',l:'Name (Amharic / አማርኛ)'})+
hf({k:'sid',l:'Student ID',ph:'OP-000'},item?item.sid:'')+
hf({k:'email',l:'Email',t:'email'},item?item.email:'')+
hf({k:'phone',l:'Phone Number'},item?item.phone:'')+
hf({k:'mode',l:'Learning Mode',t:'select',o:[{v:'classroom',l:'Classroom'},{v:'online',l:'Online'}]},item?item.mode:'classroom')+
'<div class="field"><label>Enrolled Courses</label><div class="ms-box">'+
(
  state.academy.courses.length
  ? state.academy.courses.map(c=>{
      const currentArr = item && item.courses ? String(item.courses).split(',').map(s=>s.trim()) : [];
      const isChecked = currentArr.includes(String(c.id));
      return '<label class="ms-item"><input type="checkbox" name="course_pick" value="'+c.id+'"'+(isChecked?' checked':'')+'><span>'+esc(c.name)+'</span></label>';
    }).join('')
  : '<div class="ms-empty">No courses exist yet. Create a course first.</div>'
)+
'</div></div>'+
hf({k:'expires',l:'Access Expiring Time (Date)',t:'date'},item?item.expires:'')+
hf({k:'status',l:'Status',t:'select',o:[{v:'Active',l:'Active'},{v:'Blocked',l:'Blocked'},{v:'Expired',l:'Expired'}]},item?item.status:'')+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function seRequestFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const courseO=()=>state.academy.courses.map(c=>({v:c.id,l:c.name}));
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
return '<form data-form="entity" data-entity="seRequests" data-id="'+(item?item.id:'')+'">'+
ha('Student Name',{k:'student',l:'Name (English)'},{k:'studentAm',l:'Name (Amharic / አማርኛ)'})+
hf({k:'sid',l:'Student ID'},item?item.sid:'')+
hf({k:'phone',l:'Phone Number'},item?item.phone:'')+
hf({k:'email',l:'Email',t:'email'},item?item.email:'')+
hf({k:'course',l:'Requested Course',t:'select',o:courseO},item?item.course:'')+
hf({k:'payLink',l:'Payment Screenshot Link',ph:'https://… or media URL'},item?item.payLink:'')+
hf({k:'status',l:'Status',t:'select',o:[{v:'pending',l:'Pending'},{v:'approved',l:'Approved'},{v:'rejected',l:'Rejected'}]},item?item.status:'')+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function seAnnouncementFormHtml(item){
  const v = k => item ? esc(item[k]||'') : '';
  const hf = (f,val) => '<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
  const ha = (t,e,a) => '<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';

  // Default publish-at: item value if editing, otherwise "now" (local, no Z)
  const nowLocal = (() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  })();
  let publishAtLocal = nowLocal;
  if (item) {
    const src = item.publishAt || (item.date ? item.date + 'T09:00' : '') || item.published_at;
    if (src) {
      const d = new Date(src);
      if (!isNaN(d.getTime())) {
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        publishAtLocal = d.toISOString().slice(0, 16);
      }
    }
  }

  return '<form data-form="entity" data-entity="seAnnouncements" data-id="'+(item?item.id:'')+'">'+
    ha('Announcement Title',{k:'title',l:'Title (English)'},{k:'titleAm',l:'Title (Amharic / አማርኛ)'})+
    hf({k:'type',l:'Type',t:'select',def:'update',o:[{v:'update',l:'Update (shows in Latest Updates)'},{v:'notice',l:'Notice (shows in Important Notices)'}]},item?item.type:'')+
    announcementBodyField('body', 'Announcement Body (English, supports markdown)', item?item.body:'')+
    '<div class="field">'+
      '<label>Publish At</label>'+
      '<input class="inp" type="datetime-local" name="publishAt" id="annPublishAt" value="'+esc(publishAtLocal)+'">'+
      '<div class="help" style="font-size:11px;color:var(--mut2)">Set to now for immediate publishing. Set to a future date to schedule the announcement — students will not see it until this time passes.</div>'+
    '</div>'+
    '<div class="field" id="annStatusField">'+
      '<label>Computed Status</label>'+
      '<div id="annStatusBadge" class="help" style="font-size:12px">…</div>'+
    '</div>'+
    '<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Publish Announcement</span><label class="switch"><input type="checkbox" name="published" '+(item?(item.published!==false?'checked':''):'checked')+'><span></span></label></label><div class="help">If off, the announcement is saved as a draft and never visible to students — regardless of the publish-at time.</div></div>'+
    '<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div>'+
  '</form>';
}

/* Live status badge — updates as admin changes publishAt / published */
export function refreshAnnouncementStatus() {
  const badge = document.getElementById('annStatusBadge');
  const at = document.getElementById('annPublishAt');
  const pub = document.querySelector('form[data-entity="seAnnouncements"] input[name="published"]');
  if (!badge || !at || !pub) return;

  if (!pub.checked) {
    badge.innerHTML = '<span class="badge mut">Draft</span> <span style="color:var(--mut2);font-size:11px">· never visible to students</span>';
    return;
  }
  const t = new Date(at.value).getTime();
  if (!isFinite(t)) {
    badge.innerHTML = '<span class="badge warn">Invalid date</span>';
    return;
  }
  const diff = t - Date.now();
  if (diff <= 0) {
    badge.innerHTML = '<span class="badge ok">Published</span> <span style="color:var(--mut2);font-size:11px">· visible now</span>';
  } else {
    const minutes = Math.floor(diff / 60000);
    const label = minutes < 60 ? minutes + ' minute' + (minutes === 1 ? '' : 's')
                : minutes < 1440 ? Math.floor(minutes / 60) + ' hour' + (Math.floor(minutes / 60) === 1 ? '' : 's')
                : Math.floor(minutes / 1440) + ' day' + (Math.floor(minutes / 1440) === 1 ? '' : 's');
    badge.innerHTML = '<span class="badge warn">Scheduled</span> <span style="color:var(--mut2);font-size:11px">· publishes in ' + label + '</span>';
  }
}
/* ============================================================
   ANNOUNCEMENTS — markdown renderer (safe, no HTML input)
   Supports: **bold** · *italic* · _italic_ · [text](url)
             - bullet · 1. numbered · blank line → new <p>
   Everything is HTML-escaped first. Then a tiny subset of
   markdown is applied. Admin cannot inject raw HTML.
   ============================================================ */
export function renderAnnouncementMd(raw) {
  if (raw == null) return '';
  const src = String(raw).replace(/\r\n/g, '\n');

  const escapeHtml2 = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const inline = text => {
    let out = text;
    // [label](url) — URL must be http(s), mailto, or root-relative
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
      if (!/^(https?:\/\/|mailto:|\/)/i.test(url)) return m;
      return '<a href="' + url.replace(/"/g, '&quot;') + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    out = out.replace(/_([^_]+)_/g, '<em>$1</em>');
    return out;
  };

  const lines = src.split('\n');
  const blocks = [];
  let list = null;
  const flushList = () => {
    if (!list) return;
    blocks.push('<' + list.type + '>' + list.items.map(it => '<li>' + it + '</li>').join('') + '</' + list.type + '>');
    list = null;
  };

  for (const rawLine of lines) {
    const line = escapeHtml2(rawLine);
    const trimmed = line.trim();
    if (!trimmed) { flushList(); continue; }

    const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      if (!list || list.type !== 'ul') { flushList(); list = { type: 'ul', items: [] }; }
      list.items.push(inline(bulletMatch[1]));
      continue;
    }

    const orderMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderMatch) {
      if (!list || list.type !== 'ol') { flushList(); list = { type: 'ol', items: [] }; }
      list.items.push(inline(orderMatch[1]));
      continue;
    }

    flushList();
    blocks.push('<p>' + inline(trimmed) + '</p>');
  }
  flushList();
  return blocks.join('');
}

PAGES['academy/courses']=()=>{
  const cid = state.academy.selectedCourseId;
  return cid ? renderCourseDetail(cid) : renderCourseCatalog();
};

function renderCourseCatalog(){
  const published = (state.academy.courses||[]).filter(c=>c.status==='published').length;
  const draftOrArchived = (state.academy.courses||[]).length - published;
  return '<div class="grid g2" style="margin-bottom:18px">'+
    card('Course Categories',entityToolbar('courseCats')+entityList('courseCats'))+
    card('Catalog Notes','<div class="note gold">Open a course to manage its lessons, videos, and documents. Use the folder icon on any course row to enter.</div><div class="kv"><dt>Published</dt><dd>'+published+' courses</dd><dt>Draft / Archived</dt><dd>'+draftOrArchived+'</dd></div>')+
    '</div>'+
    entityToolbar('courses')+
    entityList('courses');
}

function renderCourseDetail(cid){
  const course = (state.academy.courses||[]).find(c=>sameId(c.id,cid));
  if(!course){
    return '<div class="toolbar" style="margin-bottom:14px"><button class="btn sm" data-action="course-back">'+ic('chev')+' Back to Catalog</button></div>'+
      card('Course not found','<div class="empty"><div class="big">Course not found</div>This course may have been deleted. Go back to the catalog and pick another one.</div>');
  }
  const tab = state.academy.courseTab || 'lessons';
  const cat = (state.academy.categories||[]).find(c=>sameId(c.id,course.cat));
  const lessons   = (state.studentEnv.lessons||[]).filter(l=>sameId(l.course,cid));
  const videos    = (state.studentEnv.videos||[]).filter(v=>sameId(v.course,cid));
  const documents = (state.studentEnv.documents||[]).filter(d=>sameId(d.course,cid));

  const header =
    '<div class="toolbar" style="margin-bottom:14px">'+
      '<button class="btn sm" data-action="course-back">'+ic('chev')+' Back to Catalog</button>'+
    '</div>'+
    '<div class="card" style="margin-bottom:18px"><div class="card-b">'+
      '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">'+
        (course.img?'<img class="thumb" style="width:110px;height:82px;border-radius:14px" src="'+esc(course.img)+'" alt="">':'')+
        '<div style="flex:1;min-width:0">'+
          '<h2 style="font-family:var(--fd);font-size:22px;font-weight:800;color:#fff;margin-bottom:6px">'+esc(course.name||'Untitled course')+'</h2>'+
          '<div class="micro">'+esc((cat&&cat.name)||course.cat||'')+' · '+esc(course.duration||'—')+' · '+esc(course.level||'')+'</div>'+
        '</div>'+
        '<div>'+badge(course.status||'draft')+'</div>'+
      '</div>'+
    '</div></div>';

  const tabBtn = (k,l,cnt)=>'<button class="btn sm '+((tab===k)?'primary':'')+'" data-action="course-tab" data-tab="'+k+'">'+esc(l)+' <span class="micro" style="margin-left:6px;opacity:.7">'+cnt+'</span></button>';
  const tabsBar = '<div class="toolbar" style="margin-bottom:14px">'+
    tabBtn('lessons','Lessons',lessons.length)+
    tabBtn('videos','Videos',videos.length)+
    tabBtn('documents','Documents',documents.length)+
    '</div>';

  let content='';
  if(tab==='lessons')      content = renderCourseLessons(cid);
  else if(tab==='videos')  content = renderCourseVideos(cid);
  else                     content = renderCourseDocuments(cid);

  return header + tabsBar + content;
}

function renderCourseLessons(cid){
  const scoped = (state.studentEnv.lessons||[]).filter(l=>sameId(l.course,cid));
  const q = (window.__q&&window.__q.seLessons)||'';
  const toolbar = '<div class="toolbar">'+
    '<input class="inp" data-search="seLessons" placeholder="Search lessons…" value="'+esc(q)+'" oninput="window.__search(this)">'+
    '<div class="spacer"></div>'+
    '<button class="btn primary" data-action="entity-new" data-entity="seLessons" data-course="'+esc(String(cid))+'">'+ic('plus')+'Add Lesson</button>'+
    '</div>';
  if(!scoped.length){
    return toolbar + card('Lessons in this course','<div class="empty"><div class="big">No lessons yet</div>This course has no lessons. Click "Add Lesson" to create the first one.</div>');
  }
  return toolbar + entityList('seLessons', l => sameId(l.course, cid));
}

function renderCourseVideos(cid){
  const scoped = (state.studentEnv.videos||[]).filter(v=>sameId(v.course,cid));
  const q = (window.__vf&&window.__vf.q)||'';
  const filtered = q ? scoped.filter(v=>(v.title||'').toLowerCase().includes(q.toLowerCase())) : scoped;
  const toolbar = '<div class="toolbar">'+
    '<input class="inp" placeholder="Search videos…" value="'+esc(q)+'" data-vfilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn primary" data-action="video-new" data-course="'+esc(String(cid))+'">'+ic('plus')+'Add Video</button>'+
    '</div>';
  if(!filtered.length){
    return toolbar + card('Videos in this course','<div class="empty"><div class="big">No videos yet</div>This course has no videos. Click "Add Video" to upload one.</div>');
  }
  const lessonName = id => {
    if(!id) return '<span class="badge mut">General</span>';
    const l = (state.studentEnv.lessons||[]).find(x=>sameId(x.id,id));
    return l ? esc(l.title) : '<span class="badge warn">missing lesson</span>';
  };
  const rows = filtered.map(v=>'<tr>'+
    '<td>'+(v.videoId?'<img class="thumb" src="'+esc(v.thumb||ytThumb(v.videoId))+'" alt="">':'<span class="mini">'+ic('video')+'</span>')+'</td>'+
    '<td><b>'+esc(v.title)+'</b><div class="video-desc" title="'+esc(v.desc||'')+'">'+esc(v.desc||'')+'</div></td>'+
    '<td>'+lessonName(v.lesson)+'</td>'+
    '<td>'+esc(v.duration||'—')+'</td>'+
    '<td>'+(v.videoId?'<span class="badge danger">'+ic('youtube')+' YouTube</span>':'<span class="badge info">'+ic('link')+' Direct</span>')+'</td>'+
    '<td>'+badge(v.status)+'</td>'+
    '<td><div class="row-actions">'+
      '<button class="btn sm" data-action="video-play" data-id="'+v.id+'" title="Preview in student player">'+ic('play')+'Player</button>'+
      '<button class="mini" data-action="video-edit" data-id="'+v.id+'" title="Edit">'+ic('edit')+'</button>'+
      '<button class="mini" data-action="video-pub" data-id="'+v.id+'" title="Publish / draft">'+ic('eye')+'</button>'+
      '<button class="mini danger" data-action="video-del" data-id="'+v.id+'" title="Delete">'+ic('trash')+'</button>'+
    '</div></td></tr>').join('');
  return toolbar + '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr>'+
    '<th>Preview</th><th>Title</th><th>Lesson</th><th>Duration</th><th>Source</th><th>Status</th><th style="text-align:right">Actions</th>'+
    '</tr></thead><tbody>'+rows+'</tbody></table></div></div>';
}

function renderCourseDocuments(cid){
  const allDocs = state.studentEnv.documents||[];
  const scoped = allDocs.filter(d=>sameId(d.course,cid));
  const q = (window.__df&&window.__df.q)||'';
  const filtered = q ? scoped.filter(d=>(d.title||'').toLowerCase().includes(q.toLowerCase())) : scoped;
  const toolbar = '<div class="toolbar">'+
    '<input class="inp" placeholder="Search documents…" value="'+esc(q)+'" data-dfilter="q">'+
    '<div class="spacer"></div>'+
    '<button class="btn primary" data-action="doc-new" data-course="'+esc(String(cid))+'">'+ic('upload')+'Upload Document</button>'+
    '</div>';
  if(!filtered.length){
    return toolbar + card('Documents in this course','<div class="empty"><div class="big">No documents yet</div>This course has no documents. Click "Upload Document" to add one.</div>');
  }
  const lessonName = id => {
    if(!id) return '<span class="badge mut">General</span>';
    const l = (state.studentEnv.lessons||[]).find(x=>sameId(x.id,id));
    return l ? esc(l.title) : '<span class="badge warn">missing lesson</span>';
  };
  const rows = filtered.map(d=>
    '<tr>'+
      '<td><b>'+esc(d.title)+'</b><div class="t" style="color:var(--mut2)">'+esc(d.fileName||d.file||'')+'</div></td>'+
      '<td>'+lessonName(d.lesson)+'</td>'+
      '<td>'+(d.source==='link'?'<span class="badge info">'+ic('link')+' Link</span>':'<span class="badge ok">'+ic('upload')+' Upload</span>')+'</td>'+
      '<td>'+badge(d.status)+'</td>'+
      '<td><div class="row-actions">'+
        (d.fileUrl?'<button class="mini" title="Open / preview" data-action="doc-open" data-id="'+d.id+'">'+ic('external')+'</button>':'')+
        '<button class="mini" data-action="doc-edit" data-id="'+d.id+'" title="Edit">'+ic('edit')+'</button>'+
        '<button class="mini" data-action="doc-pub" data-id="'+d.id+'" title="Toggle publish / draft">'+ic('eye')+'</button>'+
        '<button class="mini danger" data-action="doc-del" data-id="'+d.id+'" title="Delete">'+ic('trash')+'</button>'+
      '</div></td></tr>'
  ).join('');
  return toolbar + '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr>'+
    '<th>Document</th><th>Lesson</th><th>Source</th><th>Status</th><th style="text-align:right">Actions</th>'+
    '</tr></thead><tbody>'+rows+'</tbody></table></div></div>';
}
PAGES['academy/lessons']=()=>'<div class="note">Lessons: select course category, file type (File / Link), description, save & publish, edit, delete.</div>'+entityToolbar('seLessons')+entityList('seLessons');
PAGES['academy/videos']=()=>{
const q=(window.__vf&&window.__vf.q)||'';
const list=state.studentEnv.videos.filter(v=>!q||(v.title||'').toLowerCase().includes(q.toLowerCase()));
const cname=id=>esc((state.academy.courses.find(c=>sameId(c.id,id))||{}).name||'·');
const lname=id=>esc((state.studentEnv.lessons.find(l=>sameId(l.id,id))||{}).title||'·');
return '<div class="note">'+ic('video')+' Videos: add from your YouTube channel via embed code or link (or direct MP4). Students watch inside the clean ORIT player.</div>'+
'<div class="toolbar"><input class="inp" placeholder="Search videos…" value="'+esc(q)+'" data-vfilter="q"><div class="spacer"></div><button class="btn primary" data-action="video-new">'+ic('plus')+'Add Video</button></div>'+
'<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Preview</th><th>Title</th><th>Course</th><th>Lesson</th><th>Duration</th><th>Source</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead><tbody>'+
(list.map(v=>'<tr><td>'+(v.videoId?'<img class="thumb" src="'+esc(v.thumb||ytThumb(v.videoId))+'" alt="">':'<span class="mini">'+ic('video')+'</span>')+'</td><td><b>'+esc(v.title)+'</b><div class="video-desc" title="'+esc(v.desc||'')+'">'+esc(v.desc||'')+'</div></td><td>'+cname(v.course)+'</td><td>'+lname(v.lesson)+'</td><td>'+esc(v.duration||'—')+'</td><td>'+(v.videoId?'<span class="badge danger">'+ic('youtube')+' YouTube</span>':'<span class="badge info">'+ic('link')+' Direct</span>')+'</td><td>'+badge(v.status)+'</td><td><div class="row-actions"><button class="btn sm" data-action="video-play" data-id="'+v.id+'" title="Preview in student player">'+ic('play')+'Player</button><button class="mini" data-action="video-edit" data-id="'+v.id+'" title="Edit">'+ic('edit')+'</button><button class="mini" data-action="video-pub" data-id="'+v.id+'" title="Publish / draft">'+ic('eye')+'</button><button class="mini danger" data-action="video-del" data-id="'+v.id+'" title="Delete">'+ic('trash')+'</button></div></td></tr>').join('')||'<tr><td colspan="8"><div class="empty">No videos yet. Add your first YouTube embed.</div></td></tr>')+
'</tbody></table></div></div>';
};

PAGES['academy/students']=()=>{
const active = state.studentEnv.students.filter(s => s.status === 'Active');
const blocked = state.studentEnv.students.filter(s => s.status === 'Blocked');
const expired = state.studentEnv.students.filter(s => s.status === 'Expired');

const daysPerCourse = state.settings?.academy?.access?.daysPerCourse || 30;

const row=(s)=>{const ei=expInfo(s);return '<div class="fi"><div class="fic">'+ic('student')+'</div><div style="flex:1;min-width:0"><b>'+esc(s.name)+'</b> <span class="micro">'+esc(s.sid||'')+'</span><div class="t">'+esc(s.email||'')+' · '+esc(s.courses||'')+'</div><div style="margin-top:4px">Expiring: '+ei.html+'</div></div><button class="btn sm" data-action="stu-status" data-id="'+s.id+'" data-status="Active">'+ic('up')+'Restore</button><button class="mini danger" data-action="stu-del" data-id="'+s.id+'">'+ic('trash')+'</button></div>';};

return '<div class="note">Students list with action buttons: details (incl. expiring time), edit / extend, block / expire, restore, delete. Blocked &amp; expired students are listed below.</div>'+

'<div class="card" style="margin-bottom:18px"><div class="card-h"><h3>'+ic('clock')+'Default Learning Period</h3><div class="card-actions"><span class="micro">Days per course × enrolled courses</span></div></div><div class="card-b">'+
'<form data-form="settings" data-path="settings.academy.access">'+
'<div class="field"><label>Days Per Course</label>'+
'<input class="inp" type="number" name="daysPerCourse" min="1" max="3650" value="'+daysPerCourse+'">'+
'<div class="help">When you approve a new student, create one manually, or restore an expired one, their access will be set to <b>today + (courses × this number)</b>. If a student adds a new course later, the time extends by that many days per new course. You can always override per student in the Edit form.</div></div>'+
'<div class="note gold" style="margin-top:8px;font-size:12px">Examples: 1 course = <b>'+(1*daysPerCourse)+' days</b> · 2 courses = <b>'+(2*daysPerCourse)+' days</b> · 3 courses = <b>'+(3*daysPerCourse)+' days</b></div>'+
'<button class="btn primary" type="submit" style="margin-top:12px">'+ic('check')+'Save Default</button>'+
'</form></div></div>'+

entityToolbar('seStudents')+entityList('seStudents', s => s.status === 'Active')+
'<div class="grid g2" style="margin-top:18px">'+
card('Removed / Blocked Students','<div class="feed">'+blocked.map(row).join('')||'<div class="empty">No blocked students.</div>'+'</div>')+
card('Expired Students','<div class="feed">'+expired.map(row).join('')||'<div class="empty">No expired students.</div>'+'</div>')+
'</div>';
};
PAGES['academy/enrollment']=()=>{
const st=window.__erf||{status:'pending'};
let list=state.studentEnv.enrollmentRequests.filter(r=>st.status==='all'||r.status===st.status);
return '<div class="note">Enrollment requests from students: review details & payment screenshot, then approve or reject.</div>'+
'<div class="toolbar"><div class="tabs" style="margin:0"><a href="#" class="'+(st.status==='pending'?'active':'')+'" data-action="er-filter" data-status="pending">Pending ('+state.studentEnv.enrollmentRequests.filter(r=>r.status==='pending').length+')</a><a href="#" class="'+(st.status==='approved'?'active':'')+'" data-action="er-filter" data-status="approved">Approved</a><a href="#" class="'+(st.status==='rejected'?'active':'')+'" data-action="er-filter" data-status="rejected">Rejected</a><a href="#" class="'+(st.status==='all'?'active':'')+'" data-action="er-filter" data-status="all">All</a></div><div class="spacer"></div><button class="btn primary" data-action="entity-new" data-entity="seRequests">'+ic('plus')+'Add Request</button></div>'+
'<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Student</th><th>ID</th><th>Phone / Email</th><th>Requested Course</th><th>Payment</th><th>Status</th><th></th></tr></thead><tbody>'+
(list.map(r=>'<tr><td><b>'+esc(r.student)+'</b></td><td>'+esc(r.sid||'·')+'</td><td>'+esc(r.phone||'·')+'<div class="t" style="color:var(--mut2)">'+esc(r.email||'')+'</div></td><td>'+esc((state.academy.courses.find(c=>c.name===r.course)||state.academy.courses.find(c=>sameId(c.id,r.course))||{}).name||r.course)+'</td><td>'+(r.payLink?'<a class="badge info" href="'+esc(r.payLink)+'" target="_blank" rel="noopener">'+ic('link')+' screenshot</a>':'<span class="badge mut">none</span>')+'</td><td>'+badge(r.status)+'</td><td><div class="row-actions"><button class="btn sm" data-action="er-detail" data-id="'+r.id+'">'+ic('eye')+'Details</button>'+(r.status==='pending'?'<button class="btn sm primary" data-action="er-status" data-id="'+r.id+'" data-status="approved">'+ic('check')+'Approve</button><button class="btn sm danger" data-action="er-status" data-id="'+r.id+'" data-status="rejected">'+ic('x')+'Reject</button>':'')+'</div></td></tr>').join('')||'<tr><td colspan="7"><div class="empty">No requests in this view.</div></td></tr>')+
'</tbody></table></div></div>';
};
PAGES['academy/registrations']=()=>{
const st=Object.assign({mode:'all',status:'all',q:'',sort:'newest'}, window.__rf||{});
let list=state.academy.registrations.filter(r=>(st.mode==='all'||r.mode===st.mode)&&(st.status==='all'||r.status===st.status)&&(!st.q||[r.student,r.ref,r.email,r.phone].join(' ').toLowerCase().includes(st.q.toLowerCase())));
if(st.sort==='newest')list.sort((a,b)=>new Date(b.at)-new Date(a.at));
if(st.sort==='oldest')list.sort((a,b)=>new Date(a.at)-new Date(b.at));
if(st.sort==='total')list.sort((a,b)=>(+b.total)-(+a.total));
if(st.sort==='name')list.sort((a,b)=>String(a.student).localeCompare(String(b.student)));
if(st.sort==='status')list.sort((a,b)=>String(a.status).localeCompare(String(b.status)));
return '<div class="toolbar">'+
'<select class="inp" data-rfilter="mode"><option value="all">Classroom + Online</option><option value="classroom" '+(st.mode==='classroom'?'selected':'')+'>Classroom</option><option value="online" '+(st.mode==='online'?'selected':'')+'>Online</option></select>'+
'<select class="inp" data-rfilter="status"><option value="all">All Statuses</option>'+['pending','approved','rejected'].map(s=>'<option value="'+s+'" '+(st.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select>'+
'<select class="inp" data-rfilter="sort"><option value="newest" '+(st.sort==='newest'?'selected':'')+'>Sort: Newest first</option><option value="oldest" '+(st.sort==='oldest'?'selected':'')+'>Sort: Oldest first</option><option value="total" '+(st.sort==='total'?'selected':'')+'>Sort: Total (high to low)</option><option value="name" '+(st.sort==='name'?'selected':'')+'>Sort: Name (A to Z)</option><option value="status" '+(st.sort==='status'?'selected':'')+'>Sort: Status</option></select>'+
'<input class="inp" placeholder="Search student…" value="'+esc(st.q)+'" data-rfilter="q">'+
'<button class="btn sm" data-action="rf-clear">'+ic('x')+'Clear</button>'+
'<div class="spacer"></div><button class="btn" data-action="export-regs" data-scope="filtered">'+ic('download')+'Export CSV</button></div>'+ 
'<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th><input type="checkbox" data-action="sel-all" data-kind="reg"></th><th>Ref</th><th>Student</th><th>Phone</th><th>Age / Gender</th><th>Mode</th><th>Courses</th><th>Total</th><th>Payment</th><th>Status</th><th>Notes</th><th>Received</th><th></th></tr></thead><tbody>'+ 
(list.map(r=>'<tr><td><input type="checkbox" class="rowchk" data-kind="reg" data-id="'+r.id+'"></td><td><b>'+esc(r.ref||'·')+'</b></td><td><b>'+esc(r.student||'·')+'</b><div class="t" style="color:var(--mut2)">'+esc(r.email||'')+'</div></td><td>'+esc(r.phone||'·')+'</td><td>'+esc(r.age||'·')+' / '+esc(r.gender||'·')+'</td><td>'+badge(r.mode||'·')+'</td><td style="max-width:200px">'+(Array.isArray(r.courses)?r.courses.map(esc).join(', '):esc(r.courses||'·'))+'</td><td><b>'+money(r.total)+'</b></td><td>'+(r.proof?'<span class="badge gold">proof uploaded</span>':'<span class="badge mut">·</span>')+'</td><td>'+badge(r.status)+'</td><td style="max-width:220px"><span class="video-desc" title="'+esc(r.notes||'')+'">'+esc(r.notes||'·')+'</span></td><td class="t" style="color:var(--mut2)">'+fdate(r.at)+'</td><td><button class="btn sm" data-action="reg-detail" data-id="'+r.id+'">'+ic('eye')+'Review</button></td></tr>').join('')||'<tr><td colspan="13"><div class="empty">No registrations match.</div></td></tr>')+
'</tbody></table></div></div>'+
'<div class="toolbar" style="margin-top:12px"><button class="btn sm" data-action="bulk-reg" data-status="approved">'+ic('check')+'Approve</button><button class="btn sm danger" data-action="bulk-reg" data-status="rejected">'+ic('x')+'Reject</button><button class="btn sm" data-action="bulk-reg" data-status="__clear">'+ic('reset')+'Clear selection</button><button class="btn sm danger" data-action="bulk-reg" data-status="__del">'+ic('trash')+'Delete</button></div>';
};
PAGES['academy/regform']=()=>'<div class="grid g2">'+card('Student Detail Fields','<div class="note">Core enrollment details are always required. Optional fields can be enabled or disabled here.</div>'+state.academy.regForm.fields.map((f,i)=>new Set(['fullName','email','phone']).has(f.k)?'<div style="display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--hair)"><div style="flex:1;min-width:0"><b>'+esc(f.label)+'</b></div><span class="micro" style="color:var(--gold)">System required</span></div>':'<div style="display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--hair)"><div style="flex:1;min-width:0"><b>'+esc(f.label)+'</b></div><span class="micro">Enabled</span><label class="switch"><input type="checkbox" data-bind="academy.regForm.fields.'+i+'.enabled" '+(f.enabled?'checked':'')+'><span></span></label><span class="micro">Required</span><label class="switch"><input type="checkbox" data-bind="academy.regForm.fields.'+i+'.required" '+(f.required?'checked':'')+'><span></span></label></div>').join('')+settingsForm('academy.regForm',[{k:'paymentInstructions',l:'Payment Instructions Text',t:'textarea'},{k:'successMessage',l:'Success Message',t:'textarea'}]))+
card('Online Payment Accounts & Flows','<div class="note">These bank accounts appear in the blue payment box of the online enrollment flow.</div>'+state.academy.regForm.paymentAccounts.map((p,i)=>'<div style="display:grid;grid-template-columns:1fr 1.4fr auto;gap:8px;margin-bottom:8px;align-items:start"><details class="hero-acc" style="margin-bottom:0"><summary class="hero-acc-h"><span>Bank Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Bank Name (English)</label><input class="inp" value="'+esc(p.bank)+'" data-bind="academy.regForm.paymentAccounts.'+i+'.bank"></div><div class="field"><label>Bank Name (Amharic / አማርኛ)</label><input class="inp" value="'+esc(p.bankAm||'')+'" data-bind="academy.regForm.paymentAccounts.'+i+'.bankAm"></div></div></details><input class="inp" value="'+esc(p.number)+'" data-bind="academy.regForm.paymentAccounts.'+i+'.number"><button class="mini danger" data-action="pay-del" data-idx="'+i+'">'+ic('trash')+'</button></div>').join('')+'<button class="btn sm" data-action="pay-add">'+ic('plus')+'Add Bank Account</button> <button class="btn sm primary" data-action="pay-save">'+ic('check')+'Save Payment Accounts</button><div class="sec-title">Flow Rules</div><div class="kv"><dt>Auto-calculate Total</dt><dd><span class="badge ok">always on</span></dd><dt>Classroom Flow</dt><dd>Selected course + total bill box, submit, success + receipt download</dd><dt>Online Flow</dt><dd>Payment details + screenshot upload, submit, success + invoice</dd></div>')+'</div>';
PAGES['academy/announcements']=()=>'<div class="note">Announcements: title, body, date, publish button (eye icon toggles publish).</div>'+entityToolbar('seAnnouncements')+entityList('seAnnouncements');
