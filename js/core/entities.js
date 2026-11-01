// js/core/entities.js - ENTITIES registry (columns/fields per entity) + option helpers it needs at load time
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import {state} from './state.js';
import {sameId} from './utils.js';
import { esc, ic, money, fdt,fdate } from '../core/utils.js';
import { expInfo } from './utils.js';
import { announcementStatus } from './utils.js';
import { roleLabel } from './utils.js';
import { badge } from '../components/ui-builder.js';

const seCourseOpts=()=>state.academy.courses.map(c=>({v:c.id,l:c.name}));
const seLessonOpts=()=>state.studentEnv.lessons.map(l=>({v:l.id,l:l.title}));
const lessonsOfCourse=cid=>(state.studentEnv.lessons||[]).filter(l=>sameId(l.course,cid));
/* =============== ENTITIES =============== */
const PH_OPTS=[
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
const catOpts=()=>state.academy.categories.map(c=>({v:c.id,l:c.name}));
export const ENTITIES={
navItems:{path:'navbar.items',singular:'Menu Item',
extraActs:it=>{
const arr=state.navbar.items||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="nav-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="nav-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'label',l:'Label'},{k:'labelAm',l:'Amharic Label'},{k:'page',l:'Router Page'}],fields:[{k:'label',l:'Label (English)',req:true},{k:'labelAm',l:'Label (Amharic / አማርኛ)'},{k:'page',l:'Router Page',t:'select',o:[{v:'home',l:'home'},{v:'about',l:'about'},{v:'portfolio',l:'portfolio'},{v:'services',l:'services'},{v:'academy',l:'academy'},{v:'shop',l:'shop'}]}]},
footerLinks:{path:'home.footer.navLinks',singular:'Footer Link',cols:[{k:'label',l:'Label'},{k:'labelAm',l:'Amharic Label'},{k:'page',l:'Page'}],fields:[{k:'label',l:'Label (English)',req:true},{k:'labelAm',l:'Label (Amharic / አማርኛ)'},{k:'page',l:'Router Page',t:'select',o:[{v:'home',l:'home'},{v:'about',l:'about'},{v:'portfolio',l:'portfolio'},{v:'services',l:'services'},{v:'academy',l:'academy'},{v:'shop',l:'shop'},{v:'contact',l:'contact'}]}]},
legalLinks:{path:'home.footer.legal',singular:'Legal Link',ord:true,cols:[{k:'label',l:'Label'},{k:'labelAm',l:'Amharic Label'}],fields:[{k:'label',l:'Label (English)',req:true},{k:'labelAm',l:'Label (Amharic / አማርኛ)'}]},
valueCards:{path:'about.story.valueCards',singular:'Value Card',cols:[{k:'icon',l:'Icon',r:it=>'<i class="ph '+esc(it.icon)+'" style="font-size:20px"></i>'},{k:'name',l:'Value'},{k:'desc',l:'Description'}],fields:[{k:'icon',l:'Phosphor Icon',t:'select',o:PH_OPTS},{k:'name',l:'Title',req:true},{k:'desc',l:'Description',t:'textarea'}]},
milestones:{path:'about.story.milestones',singular:'Milestone',cols:[{k:'year',l:'Year'},{k:'title',l:'Title'},{k:'desc',l:'Description'}],fields:[{k:'year',l:'Year',req:true},{k:'title',l:'Title',req:true},{k:'desc',l:'Description',t:'textarea'}]},
team:{path:'about.team',singular:'Team Member',ord:true,
extraActs:it=>{
const arr=state.about.team||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="team-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="team-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'photo',l:'Photo',img:true},{k:'name',l:'Name'},{k:'role',l:'Role'},{k:'specialty',l:'Specialty'}],fields:[{k:'name',l:'Name',req:true},{k:'role',l:'Role',req:true},{k:'photo',l:'Profile Photo',t:'media'},{k:'bio',l:'Bio',t:'textarea'},{k:'specialty',l:'Specialty Tags'},{k:'social',l:'Social Link'}]},
gear:{path:'about.studio.gear',singular:'Gear Item',
extraActs:it=>{
const arr=(state.about.studio&&state.about.studio.gear)||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="gear-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="gear-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'img',l:'Image',img:true},{k:'name',l:'Equipment'},{k:'cat',l:'Category'},{k:'desc',l:'Description'}],fields:[{k:'name',l:'Equipment Name',req:true},{k:'nameAm',l:'Equipment Name (Amharic)'},{k:'cat',l:'Category',t:'select',o:[{v:'Camera',l:'Camera'},{v:'Lens',l:'Lens'},{v:'Lighting',l:'Lighting'},{v:'Audio',l:'Audio'},{v:'Support',l:'Support'}]},{k:'catAm',l:'Category (Amharic)'},{k:'img',l:'Image',t:'media'},{k:'desc',l:'Description',t:'textarea'},{k:'descAm',l:'Description (Amharic)',t:'textarea'}]},
pcategories:{path:'portfolio.categories',singular:'Category',tog:{k:'visible'},
extraActs:it=>{
const arr=state.portfolio.categories||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="pcategory-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="pcategory-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'name',l:'Category'},{k:'desc',l:'Description'},{k:'visible',l:'Visible',badge:true}],fields:[{k:'name',l:'Filter Label',req:true},{k:'desc',l:'Description',t:'textarea'},{k:'visible',l:'Visible on site',t:'toggle',def:true}]},
projects:{path:'portfolio.projects',singular:'Project',tog:{k:'status',on:'published',off:'draft'},
extraActs:it=>{
const arr=state.portfolio.projects||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="project-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="project-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'cover',l:'Cover',img:true},{k:'title',l:'Title'},{k:'cat',l:'Category',r:it=>esc((state.portfolio.categories.find(c=>c.id===it.cat)||{}).name||it.cat)},{k:'year',l:'Year'},{k:'status',l:'Status',badge:true}],fields:[{k:'title',l:'Project Title',req:true},{k:'year',l:'Year Label',ph:'2026'},{k:'cat',l:'Category',t:'select',o:()=>state.portfolio.categories.map(c=>({v:c.id,l:c.name}))},{k:'cover',l:'Cover Image',t:'media'},{k:'gallery',l:'Gallery (one URL per line)',t:'textarea',rows:3},{k:'story',l:'Project Story',t:'textarea'},{k:'status',l:'Status',t:'select',o:[{v:'published',l:'Published'},{v:'draft',l:'Draft'}]}]},
eventTypes:{path:'services.eventTypes',singular:'Event Type',
extraActs:it=>{
const arr=state.services.eventTypes||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="eventtype-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="eventtype-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'name',l:'Event Type'}],fields:[{k:'name',l:'Event Type Name (English)',req:true},{k:'nameAm',l:'Event Type Name (Amharic)'}]},
coreServices:{path:'services.coreServices',singular:'Service',cols:[{k:'icon',l:'Icon',r:it=>'<i class="ph '+esc(it.icon)+'" style="font-size:20px"></i>'},{k:'name',l:'Service'},{k:'price',l:'Price Label'},{k:'short',l:'Short Description'}],fields:[{k:'name',l:'Service Name',req:true},{k:'icon',l:'Phosphor Icon',t:'select',o:PH_OPTS},{k:'img',l:'Service Cover Image',t:'media'},{k:'short',l:'Short Description'},{k:'price',l:'Price Label',ph:'From 5,000 ETB / Custom'},{k:'features',l:'Feature List (one per line)',t:'textarea'}]},
packageTypes:{path:'services.packageTypes',singular:'Package Type',cols:[{k:'name',l:'Package Type'}],fields:[{k:'name',l:'Name (English)',req:true},{k:'nameAm',l:'Name (Amharic)'}]},
packages:{path:'services.packages',singular:'Package',tog:{k:'visible'},
extraActs:it=>{
const arr=state.services.packages||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="package-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="package-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'name',l:'Package'},{k:'price',l:'Price',r:it=>it.price?'<b>'+money(it.price)+'</b>':'<span class="badge mut">Custom</span>'},{k:'duration',l:'Duration'},{k:'popular',l:'Badge',r:it=>it.popular?'<span class="badge gold">POPULAR</span>':'·'},{k:'visible',l:'Visible',badge:true}],fields:[{k:'name',l:'Package Name',req:true},{k:'type',l:'Package Type',t:'select',o:()=>state.services.packageTypes.map(t=>({v:t.id,l:t.name}))},{k:'desc',l:'Description',t:'textarea'},{k:'price',l:'Price (ETB, blank = Custom)',t:'number'},{k:'duration',l:'Duration',ph:'2 hours / Full day'},{k:'features',l:'Feature Bullets (one per line)',t:'textarea'},{k:'popular',l:'Show "POPULAR" Badge',t:'toggle'},{k:'visible',l:'Published',t:'toggle',def:true}]},
bookingCustomFields:{path:'services.form.customFields',singular:'Custom Field',cols:[{k:'label',l:'Question'},{k:'type',l:'Type'},{k:'required',l:'Required',badge:true}],fields:[{k:'label',l:'Question Label',req:true},{k:'type',l:'Type',t:'select',o:[{v:'text',l:'Text'},{v:'date',l:'Date'},{v:'select',l:'Dropdown'}]},{k:'required',l:'Required',t:'toggle'}]},
faqs:{path:'services.faqs',singular:'FAQ',tog:{k:'visible'},
extraActs:it=>{
const arr=state.services.faqs||[];
const i=arr.findIndex(x=>sameId(x.id,it.id));
return '<button class="mini" title="Move up" data-action="faq-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="faq-down" data-idx="'+i+'">'+ic('down')+'</button>';
},
cols:[{k:'q',l:'Question'},{k:'cat',l:'Category'},{k:'visible',l:'Visible',badge:true,r:it=>it.visible!==false?'published':'draft'}],fields:[{k:'q',l:'Question (English)',req:true},{k:'qAm',l:'Question (Amharic)'},{k:'a',l:'Answer (English)',t:'textarea'},{k:'aAm',l:'Answer (Amharic)',t:'textarea'},{k:'cat',l:'Category (English)'},{k:'catAm',l:'Category (Amharic)'},{k:'visible',l:'Visible on site',t:'toggle',def:true}]},
courseCats:{path:'academy.categories',singular:'Category',cols:[{k:'name',l:'Category'}],fields:[{k:'name',l:'Category Name',req:true}]},
courses:{path:'academy.courses',singular:'Course',tog:{k:'status',on:'published',off:'archived'},extraActs:it=>'<button class="mini" title="Manage content" data-action="course-manage" data-id="'+it.id+'">'+ic('folder')+'</button>',cols:[{k:'img',l:'Image',img:true},{k:'name',l:'Course'},{k:'badges',l:'Badge'},{k:'duration',l:'Duration'},{k:'fileType',l:'Content',r:it=>it.fileType==='File'?'<i class="ph ph-file-pdf"></i> File':'<i class="ph ph-link"></i> Link'},{k:'priceClass',l:'Classroom',money:true},{k:'status',l:'Status',badge:true}],fields:[{k:'name',l:'Course Name',req:true},{k:'cat',l:'Category',t:'select',o:catOpts},{k:'img',l:'Course Image',t:'media'},{k:'badges',l:'Badge (Popular, Premium, New…)'},{k:'level',l:'Level',ph:'Beginner / Advanced'},{k:'desc',l:'Description',t:'textarea'},{k:'duration',l:'Time Duration',ph:'4 Weeks'},{k:'fileType',l:'Course File Type (File or Link)',t:'select',o:[{v:'File',l:'File'},{v:'Link',l:'Link'}]},{k:'file',l:'Course File / Link URL',ph:'course.zip or https://…'},{k:'priceClass',l:'Price (Classroom)',t:'number'},{k:'priceOnline',l:'Price (Online)',t:'number'},{k:'curriculum',l:'Curriculum Outline (one per line)',t:'textarea'},{k:'instructor',l:'Instructor',t:'select',o:()=>state.about.team.map(t=>({v:t.id,l:t.name}))},{k:'maxSeats',l:'Max Seats (Classroom)',t:'number'},{k:'status',l:'Visibility',t:'select',o:[{v:'published',l:'Published'},{v:'draft',l:'Draft'},{v:'archived',l:'Archived'}]},{k:'seoTitle',l:'SEO Title'}]},
regCustomFields:{path:'academy.regForm.customFields',singular:'Custom Field',cols:[{k:'label',l:'Field'},{k:'type',l:'Type'}],fields:[{k:'label',l:'Label',req:true},{k:'type',l:'Type',t:'select',o:[{v:'text',l:'Text'},{v:'number',l:'Number'},{v:'date',l:'Date'}]}]},
workshops:{path:'academy.workshops',singular:'Workshop',tog:{k:'open'},cols:[{k:'title',l:'Workshop'},{k:'when',l:'Date & Time'},{k:'loc',l:'Location'},{k:'price',l:'Price',money:true},{k:'open',l:'Registration',badge:true}],fields:[{k:'title',l:'Workshop Title',req:true},{k:'when',l:'Date & Time'},{k:'instructor',l:'Instructor',t:'select',o:()=>state.about.team.map(t=>({v:t.id,l:t.name}))},{k:'loc',l:'Location / Online Link'},{k:'cap',l:'Capacity',t:'number'},{k:'price',l:'Price',t:'number'},{k:'desc',l:'Description',t:'textarea'},{k:'open',l:'Registration Open',t:'toggle',def:true}]},
batches:{path:'academy.batches',singular:'Batch',cols:[{k:'course',l:'Course',r:it=>esc((state.academy.courses.find(c=>sameId(c.id,it.course))||{}).name||'·')},,{k:'start',l:'Starts',r:it=>fdate(it.start)},{k:'schedule',l:'Schedule'},{k:'seats',l:'Seats'}],fields:[{k:'course',l:'Course',t:'select',o:seCourseOpts},{k:'start',l:'Start Date',t:'date'},{k:'schedule',l:'Schedule',ph:'Mon & Wed 14:00'},{k:'seats',l:'Seats',t:'number'}]},
seStudents:{path:'studentEnv.students',singular:'Student',
extraActs:it=>'<button class="mini" title="Details" data-action="stu-detail" data-id="'+it.id+'">'+ic('user')+'</button>'+(it.status==='Active'?'<button class="mini" title="Block" data-action="stu-status" data-id="'+it.id+'" data-status="Blocked">'+ic('x')+'</button><button class="mini" title="Mark Expired" data-action="stu-status" data-id="'+it.id+'" data-status="Expired">'+ic('clock')+'</button>':'<button class="mini" title="Restore" data-action="stu-status" data-id="'+it.id+'" data-status="Active">'+ic('up')+'</button>'),
cols:[{k:'name',l:'Student'},{k:'sid',l:'ID'},{k:'email',l:'Email'},{k:'phone',l:'Phone'},
      {k:'courses',l:'Courses',r:it=>{
    const ids = String(it.courses||'').split(',').map(s=>s.trim()).filter(Boolean);
    return ids.map(id=>{
        const c = state.academy.courses.find(cc=>String(cc.id)===id);
        return c ? esc(c.name) : '#'+esc(id);
    }).join(', ') || '·';
}},
      {k:'expires',l:'Expiring Time',r:it=>expInfo(it).html},{k:'status',l:'Status',badge:true}],
fields:[{k:'name',l:'Student Name',req:true},{k:'sid',l:'Student ID',ph:'OP-000'},{k:'email',l:'Email',t:'email'},{k:'phone',l:'Phone Number'},{k:'courses',l:'Enrolled Courses'},{k:'expires',l:'Access Expiring Time (Date)',t:'date',help:'Student portal access ends on this date.'},{k:'status',l:'Status',t:'select',o:[{v:'Active',l:'Active'},{v:'Blocked',l:'Blocked'},{v:'Expired',l:'Expired'}]}]},
seRequests:{path:'studentEnv.enrollmentRequests',singular:'Request',cols:[{k:'student',l:'Student'},{k:'sid',l:'ID'},{k:'course',l:'Requested Course'},{k:'status',l:'Status',badge:true}],fields:[{k:'student',l:'Student Name',req:true},{k:'sid',l:'Student ID'},{k:'phone',l:'Phone Number'},{k:'email',l:'Email',t:'email'},{k:'course',l:'Requested Course',t:'select',o:seCourseOpts},{k:'payLink',l:'Payment Screenshot Link',ph:'https://… or media URL'},{k:'status',l:'Status',t:'select',o:[{v:'pending',l:'Pending'},{v:'approved',l:'Approved'},{v:'rejected',l:'Rejected'}]}]},
seLessons:{path:'studentEnv.lessons',singular:'Lesson',
extraActs:it=>{
  const arr=state.studentEnv.lessons||[];
  const i=arr.findIndex(x=>sameId(x.id,it.id));
  return '<button class="mini" title="Move up" data-action="lesson-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="lesson-down" data-idx="'+i+'">'+ic('down')+'</button>';
},tog:{k:'status',on:'published',off:'draft'},cols:[{k:'title',l:'Lesson'},{k:'course',l:'Course',r:it=>esc((state.academy.courses.find(c=>sameId(c.id,it.course))||{}).name||'·')},,{k:'fileType',l:'Type'},{k:'status',l:'Status',badge:true}],fields:[{k:'title',l:'Lesson Title',req:true},{k:'course',l:'Select Course Category',t:'select',o:seCourseOpts},{k:'fileType',l:'Lesson File Type (File or Link)',t:'select',o:[{v:'File',l:'File'},{v:'Link',l:'Link'}]},{k:'file',l:'Lesson File / Link URL'},{k:'desc',l:'Lesson Description',t:'textarea'},{k:'status',l:'Visibility',t:'select',o:[{v:'published',l:'Published'},{v:'draft',l:'Draft'}]}]},
seAnnouncements:{path:'studentEnv.announcements',singular:'Announcement',tog:{k:'published'},cols:[
  {k:'title',l:'Title'},
  {k:'type',l:'Type',r:it=>it.type==='notice'?'<span class="badge warn">Notice</span>':'<span class="badge ok">Update</span>'},
  {k:'publishAt',l:'Status',r:it=>{
    const s = announcementStatus(it);
    if (s === 'draft')     return '<span class="badge mut">Draft</span>';
    if (s === 'scheduled') return '<span class="badge warn">Scheduled · ' + fdt(it.publishAt) + '</span>';
    return '<span class="badge ok">Published · ' + fdt(it.publishAt) + '</span>';
  }}
],fields:[
  {k:'title',l:'Announcement Title',req:true},
  {k:'type',l:'Type',t:'select',def:'update',o:[{v:'update',l:'Update (shows in Latest Updates)'},{v:'notice',l:'Notice (shows in Important Notices)'}]},
  {k:'body',l:'Announcement Body',t:'textarea'},
  {k:'publishAt',l:'Publish At',t:'datetime-local'},
  {k:'published',l:'Publish Announcement',t:'toggle',def:true}
]},
products:{path:'shop.products',singular:'Product',tog:{k:'visible'},cols:[{k:'img',l:'Image',img:true},{k:'name',l:'Product'},{k:'price',l:'Price',money:true},{k:'stock',l:'Stock'},{k:'visible',l:'Visible',badge:true}],fields:[{k:'name',l:'Product Name (English)',req:true},{k:'nameAm',l:'Product Name (Amharic)'},{k:'desc',l:'Description (English)',t:'textarea'},{k:'descAm',l:'Description (Amharic)',t:'textarea'},{k:'img',l:'Image',t:'media'},{k:'price',l:'Price',t:'number'},{k:'sale',l:'Sale Price',t:'number'},{k:'stock',l:'Inventory / Stock',t:'number'},{k:'variations',l:'Variants — one per line, format  Name: Option1, Option2',t:'textarea',rows:3,help:'Example:\nSize: S, M, L\nColor: Red, Blue\nLicense: Personal, Commercial'},{k:'variationsAm',l:'Variants (Amharic) — same format'},{k:'digital',l:'Digital Download',t:'toggle'},{k:'digitalFile',l:'Digital File (link shown to buyer after purchase)',t:'media'},{k:'shipping',l:'Shipping Settings (English)'},{k:'shippingAm',l:'Shipping Settings (Amharic)'},{k:'visible',l:'Visible',t:'toggle',def:true}]},
rentalItems:{path:'rental.inventory',singular:'Rental Item',tog:{k:'visible'},cols:[{k:'img',l:'Image',img:true},{k:'name',l:'Item'},{k:'day',l:'Daily',money:true},{k:'week',l:'Weekly',money:true},{k:'deposit',l:'Deposit',money:true},{k:'availability',l:'Availability',badge:true},{k:'visible',l:'Visible',badge:true}],fields:[{k:'name',l:'Item Name (English)',req:true},{k:'nameAm',l:'Item Name (Amharic)'},{k:'desc',l:'Description (English)',t:'textarea'},{k:'descAm',l:'Description (Amharic)',t:'textarea'},{k:'img',l:'Image',t:'media'},{k:'day',l:'Daily Rate',t:'number'},{k:'week',l:'Weekly Rate',t:'number'},{k:'month',l:'Monthly Rate',t:'number'},{k:'cond',l:'Condition Notes (English)'},{k:'condAm',l:'Condition Notes (Amharic)'},{k:'deposit',l:'Deposit Amount',t:'number'},{k:'availability',l:'Availability',t:'select',def:'available',o:[{v:'available',l:'Available'},{v:'rented',l:'Currently Rented'},{v:'maintenance',l:'Maintenance'},{v:'retired',l:'Retired (hidden from client)'}]},{k:'returnDate',l:'Expected Return Date (only if Currently Rented)',t:'date'},{k:'visible',l:'Visible',t:'toggle',def:true}]},
sessionTypes:{path:'contact.calendar.sessionTypes',singular:'Session Type',cols:[{k:'name',l:'Session Type'},{k:'len',l:'Length'}],fields:[{k:'name',l:'Name',req:true},{k:'len',l:'Length',ph:'60 min'}]},
seoPages:{path:'settings.seo.pages',singular:'Page SEO',cols:[{k:'page',l:'Page'},{k:'title',l:'Title'},{k:'slug',l:'Slug'}],fields:[{k:'page',l:'Page',req:true},{k:'title',l:'Meta Title'},{k:'desc',l:'Meta Description',t:'textarea'},{k:'kw',l:'Keywords'},{k:'slug',l:'Slug'}]},
footerColumns:{path:'settings.footer.columns',singular:'Footer Column',ord:true,cols:[{k:'title',l:'Column'},{k:'links',l:'Links'}],fields:[{k:'title',l:'Column Title',req:true},{k:'links',l:'Links (one per line)',t:'textarea'}]},
emailTemplates:{path:'settings.emails',singular:'Template',cols:[{k:'name',l:'Template'},{k:'subject',l:'Subject'}],fields:[{k:'name',l:'Template Name',req:true},{k:'subject',l:'Subject'},{k:'body',l:'Body',t:'textarea',rows:6}]},
adminUsers:{
  path:'users',
  singular:'Admin',
  extraActs:it=>{
    let s = '<button class="mini" title="Reset password" data-action="user-pass" data-id="'+it.id+'">'+ic('key')+'</button>';
    if(it.status === 'disabled'){
      s += '<button class="mini" title="Enable" data-action="user-enable" data-id="'+it.id+'">'+ic('up')+'</button>';
    } else {
      s += '<button class="mini danger" title="Disable" data-action="user-disable" data-id="'+it.id+'">'+ic('x')+'</button>';
    }
    return s;
  },
  cols:[
    {k:'name',l:'Name'},
    {k:'email',l:'Email'},
    {k:'role',l:'Role',r:it=>'<span class="badge gold">'+esc(roleLabel(it.role))+'</span>'},
    {k:'created_at',l:'Added',r:it=>it.created_at?fdate(it.created_at):'·'},
    {k:'status',l:'Status',r:it=>badge(it.status==='disabled'?'Disabled':'Active')}
  ],
  fields:[
    {k:'name',l:'Full Name',req:true},
    {k:'email',l:'Email',t:'email',req:true},
    {k:'password',l:'Password (blank = keep current)',t:'password'},
    {k:'phone',l:'Phone'},
    {k:'role',l:'Role',t:'select',o:[
      {v:'super_admin',l:'Super Admin'},
      {v:'content_manager',l:'Content Manager'},
      {v:'booking_manager',l:'Booking Manager'},
      {v:'academy_manager',l:'Academy Manager'},
      {v:'viewer',l:'Viewer'}
    ]},
        {k:'status',l:'Status',t:'select',o:[{v:'active',l:'Active'},{v:'disabled',l:'Disabled'}]}
  ]
  }
};
