// js/core/state.js - Global state: storage KEY, seed data, localStorage load/normalise, save()
import { uid, parseYouTube, ytThumb } from './utils.js';

export const KEY='orit_production_admin_v4';
export const BACKEND = !!window.API; // <-- FIXED: Exported BACKEND

function defaultAuth(){return{
methods:{master:true,google:true,magic:true},
requirements:{registration:true,adminApproval:false,autoCreate:true},
google:{enabled:true,autoCreate:true},
magic:{enabled:true,expiry:30,oneTime:true,limit:5,cooldown:10},
linking:{linkGoogle:true},
security:{attemptLimit:5,rateLimit:true,session:60},
experience:{pageOpen:'open',buttonOrder:'google-magic'},
template:{sender:'ORIT Academy',subject:'Your ORIT Academy login link',button:'Sign In to Academy',expiryMsg:'This link expires in {expiry} minutes and can be used once.',content:'Hi {name},\nTap the button below to sign in to the student portal. If you did not request this, ignore this email.'}
};}
function defaultAuthLogs(){return[];}
const IMG={
bg:'https://image.qwenlm.ai/public_source/07112108-d5f9-430a-9662-b291168790d2/16d3a2b0d-43c7-423a-bdb2-50a9eacb4975.png',
p1:'https://image.qwenlm.ai/public_source/07112108-d5f9-430a-9662-b291168790d2/176560303-ccf0-4281-8f93-f29905a0879a.png',
p2:'https://image.qwenlm.ai/public_source/07112108-d5f9-430a-9662-b291168790d2/16fd4afa4-7528-4419-8688-0757570d7992.png',
p3:'https://image.qwenlm.ai/public_source/07112108-d5f9-430a-9662-b291168790d2/1d861ef75-2bcd-4afb-b983-bbb939622b12.png',
studio:'https://image.qwenlm.ai/public_source/07112108-d5f9-430a-9662-b291168790d2/1280cce8e-0757-4a7d-be8b-f6b8adfe18d1.png',
lead:'https://image.qwenlm.ai/public_source/3c6f2d29-72a6-405b-bdc7-eef76d5642cf/199f3feb5-a756-4fef-aae1-4577c49dada6.png',
grade:'https://image.qwenlm.ai/public_source/3c6f2d29-72a6-405b-bdc7-eef76d5642cf/13e7fb2a6-b67b-4aa5-a67c-91fc56a0b319.png'
};
/* =============== SEED =============== */
function seedStudentEnv(){return{
students:[],
enrollmentRequests:[],
lessons:[],
videos:[],
documents:[],
announcements:[]
};}
function seed(){
const now=Date.now(),H=36e5,D=864e5,iso=t=>new Date(t).toISOString();
return {
_v:19, auth:null,
users:[],
activity:[],
notifications:[],
navbar:{items:[{id:'n1',label:'Home',page:'home'},{id:'n2',label:'About',page:'about'},{id:'n3',label:'Portfolio',page:'portfolio'},{id:'n4',label:'Services',page:'services'},{id:'n5',label:'Academy & Students',page:'academy'},{id:'n6',label:'Rental',page:'shop'}],loginToggle:true,bookNowLabel:'Book Now',bookNowTarget:'services'},
home:{
hero:{outlineWord:'ORIT',solidWord:'PRODUCTION',eyebrow:'',bookNowEnabled:true,bookNowLabel:'Book Now',bookNowLabelAm:'ተመዝገብ',bookNowTarget:'services',viewPortfolioLabel:'View Portfolio',viewPortfolioTarget:'portfolio',showBlobs:true,showScrollIndicator:true,overlay:20},
curated:{title:'Curated Work',subtitle:'Selected highlights from our recent sessions.',projectIds:['p1','p2','p3'],overrides:{},ctaLabel:'View All',ctaTarget:'portfolio',layout:'large-two',fit:'cover',showCaptions:true,showCats:true},
proof:{layout:'carousel',heading:'Trusted by premium brands',headingAm:'በታዋቂ ብራንዶች የታመነ',grayscaleHover:true,logos:[{id:'l1',title:'VOGUE',image:'',category:'portrait'},{id:'l2',title:'HILTON',image:'',category:'commercial'},{id:'l3',title:'NIKE',image:'',category:'commercial'},{id:'l4',title:'ADOBE',image:'',category:'commercial'},{id:'l5',title:'ETHIOPIAN',image:'',category:'portrait'}]},
aboutSnippet:{image:IMG.studio,heading:'The Vision Behind<br>The Lens',bio:'At ORIT PRODUCTION, we believe photography is more than just capturing light. It is about preserving emotion. Led by Orit, our team blends technical precision with raw artistic intuition to create images that speak volumes.',ctaLabel:'Meet the Team',ctaTarget:'about',tiltEffect:true},
footer:{blurb:'Capturing moments that transcend time. We specialize in high-end editorial, wedding, and commercial photography with a minimalist aesthetic.',social:{instagram:'#',facebook:'#',tiktok:'#',linkedin:'#'},navLinks:[{id:'q1',label:'Home',page:'home'},{id:'q2',label:'Portfolio',page:'portfolio'},{id:'q3',label:'Book a Session',page:'services'},{id:'q4',label:'Academy',page:'academy'}],contact:{phone:'0912066616',email:'hello@oritproduction.com',address:'Addis Ababa, Ethiopia'},copyright:'© {year} ORIT PRODUCTION. All rights reserved.',legal:[{id:'lg1',label:'Privacy Policy'},{id:'lg2',label:'Terms of Service'}]}
},
about:{
story:{heading:'Our Story',mission:'Founded in the heart of Addis Ababa, ORIT PRODUCTION began with a simple mission: to elevate African storytelling through world-class imagery. Today, we are a collective of dreamers, technicians, and artists.',tagline:'Light first. Story always.',images:[IMG.studio,IMG.p2],
valueCards:[{id:'v1',icon:'ph-aperture',name:'Precision',desc:'We obsess over the details, from lighting ratios to color grading, ensuring technical perfection in every frame.'},{id:'v2',icon:'ph-sparkle',name:'Artistry',desc:'Beyond the camera settings lies the soul of the image. We direct with empathy and shoot with intuition.'},{id:'v3',icon:'ph-handshake',name:'Connection',desc:'Your comfort is our priority. We build relationships that allow your true self to shine naturally.'}],
milestones:[{id:'m1',year:'2016',title:'Studio founded',desc:'One-camera portrait practice in Bole.'},{id:'m2',year:'2020',title:'Academy launched',desc:'First cohort of 12 students.'},{id:'m3',year:'2024',title:'Film division',desc:'Cinema line for weddings & commercial films.'}]},
team:[
{id:'t1',name:'Orit',role:'Lead Photographer & Founder',photo:IMG.lead,bio:'15 years behind the lens. Weddings, editorial, and the studio visual language.',specialty:'Weddings, Editorial',social:'@oritproduction'},
{id:'t2',name:'Hanna Tesfaye',role:'Portrait Photographer',photo:IMG.p1,bio:'Editorial portraiture with a painterly eye for tone.',specialty:'Portraits, Fashion',social:''},
{id:'t3',name:'Yonas Bekele',role:'Videographer & Colorist',photo:IMG.p2,bio:'Leads the film division and grading suite.',specialty:'Film, Color',social:''}],
studio:{heading:'The Gear',description:'A 240m2 daylight studio in Addis Ababa with cyclorama wall, client lounge and a dedicated grading suite.',photos:[IMG.studio],gearLayout:'grid',
gear:[{id:'g1',name:'Canon R5',cat:'Camera',img:IMG.p1,desc:'Primary body, 45MP stills & 8K video.'},{id:'g2',name:'24-70mm f/2.8',cat:'Lens',img:IMG.p3,desc:'Workhorse zoom for events.'},{id:'g3',name:'Godox 600 Pro',cat:'Lighting',img:IMG.bg,desc:'Studio strobes with softbox kit.'}]}
},
portfolio:{
categories:[{id:'wedding',name:'Weddings',desc:'Timeless storytelling for your special day.',visible:true},{id:'portrait',name:'Portraits',desc:'High-fashion and personal branding shots.',visible:true},{id:'commercial',name:'Commercial',desc:'Elevating your brand visual identity.',visible:true},{id:'video',name:'Video',desc:'Cinematic reels and documentaries.',visible:true}],
projects:[],
grid:{layout:'masonry',perPage:9,defaultFilter:'all'},
detail:{lightboxAutoplay:true,lightboxThumbs:true,lightboxNav:true,bookSimilarLabel:'Book Similar',bookSimilarTarget:'services'}
},
services:{
page:{bookNowTop:true,bookNowTopLabel:'Book Now',bookNowTopLabelAm:'አሁን ይያዙ',bookNowTopTarget:'booking-form',header:'Services & Booking',headerAm:'አገልግሎት እና ቦታ ስያዝ',intro:'Tailored photography solutions for every occasion. Select a service below to begin your booking journey.',introAm:'ለእያንዳንዱ አጋጣሚ የተዘጋጁ የፎቶግራፊ መፍትሄዎች። የማስያዝ ጉዞን ለመጀመር ከታች አገልግሎት ይምረጡ።',packagesHeading:'Curated Packages',packagesHeadingAm:'የተመረጡ ቅሎች',faqHeading:'FAQ',faqHeadingAm:'ተደጋጋሚ ጥያቄዎች'},
eventTypes:[{id:'e1',name:'Wedding'},{id:'e2',name:'Birthday'},{id:'e3',name:'Corporate'},{id:'e4',name:'Other'}],
coreServices:[],
packageTypes:[],
packages:[],
form:{allowMulti:true,submitText:'Confirm Booking',successTitle:'Booking Request Sent!',successMessage:'We will contact you shortly to confirm details.',receipt:'OP-{id} | {client} | {total}',
fields:[{k:'fullName',label:'Full Name',enabled:true,required:true},{k:'phone',label:'Phone',enabled:true,required:true},{k:'email',label:'Email',enabled:true,required:true},{k:'date',label:'Date',enabled:true,required:true},{k:'eventType',label:'Event Type',enabled:true,required:true},{k:'services',label:'Select Services',enabled:true,required:true},{k:'address',label:'Location / Address',enabled:true,required:false},{k:'notes',label:'Notes',enabled:true,required:false},{k:'attachment',label:'Attachment / Reference Image',enabled:true,required:false}],customFields:[]},
faqs:[{id:'f1',q:'How far in advance should I book?',a:'We recommend booking at least 2-3 months in advance for weddings and large events to ensure availability.',cat:'Booking'},{id:'f2',q:'Do you travel for destination shoots?',a:'Absolutely. We love destination work. Travel fees apply depending on the location.',cat:'Travel'}]
},
bookings:[],
academy:{
login:{magicExpiry:30,banner:'Welcome back, students.',instructions:'Enter your email and we will send a magic link that expires in 30 minutes.',emailTemplate:'Subject: Your ORIT Academy login link\nHi {name}, tap below to sign in. The link expires in {expiry} minutes.',loginLabel:'Student Login'},
auth:defaultAuth(),authLogs:defaultAuthLogs(),
page:{header:'Academy',subtitle:'Master the art of visual storytelling.'},
categories:[],
courses:[],
regForm:{multi:true,classNotes:true,onlineNotes:true,paymentInstructions:'Transfer to any account below, then upload the receipt.',successMessage:'Welcome to ORIT Academy. Check your email for details.',receipt:'OPA-{id} | {student} | {total}',
paymentAccounts:[
{id:'pa1',bank:'CBE',number:'10005353536'},
{id:'pa2',bank:'Abyssinia',number:'5464545'},
{id:'pa3',bank:'Awash',number:'3432622778'}],
fields:[{k:'fullName',label:'Full Name',enabled:true,required:true},{k:'age',label:'Age',enabled:true,required:true},{k:'email',label:'Email',enabled:true,required:true},{k:'phone',label:'Phone',enabled:true,required:true},{k:'gender',label:'Gender',enabled:true,required:true},{k:'mode',label:'Learning Mode',enabled:true,required:true}],customFields:[]},
registrations:[],
batches:[],
online:{portal:'internal',unlock:'sequential',progress:true,resources:true},
},
studentEnv:seedStudentEnv(),
shopOrders:[],
shop:{comingSoon:{enabled:true,title:'Shop Coming Soon',message:'We are curating an exclusive selection of presets, prints, and merch.',countdown:false,notify:true,background:IMG.p3},
subscribers:[],
products:[],orders:[]},
rentalSubscribers:[],
rental:{comingSoon:{enabled:true,title:'Rental Coming Soon',message:'Our premium camera and lens rental inventory is being prepared.',countdown:false,countdownTo:'',notify:false,background:IMG.p1},
inventory:[],requests:[]},
contact:{
form:{buttonText:'Send Inquiry',autoResponse:'Thanks for writing. We reply within one business day.',recaptcha:true,layout:'split',
fields:[{k:'name',label:'Name',enabled:true,required:true},{k:'email',label:'Email',enabled:true,required:true},{k:'phone',label:'Phone',enabled:true,required:false},{k:'subject',label:'Subject',enabled:true,required:true},{k:'message',label:'Message',enabled:true,required:true},{k:'service',label:'Service Interest',enabled:true,required:false},{k:'eventDate',label:'Event Date',enabled:true,required:false}],customFields:[]},
calendar:{blocked:['2026-08-20','2026-09-12'],sessionTypes:[{id:'st1',name:'Consultation',len:'30 min'},{id:'st2',name:'Portrait Shoot',len:'90 min'}],slotLen:60,start:'09:00',end:'18:00',syncGoogle:true,syncOutlook:false,notify:true},
studio:{address:'Addis Ababa, Ethiopia',map:'',parking:'Free parking behind the studio; elevator to 4F.',photos:[IMG.studio],hours:[{d:'Monday',h:'9:00 to 18:00'},{d:'Tuesday',h:'9:00 to 18:00'},{d:'Wednesday',h:'9:00 to 18:00'},{d:'Thursday',h:'9:00 to 18:00'},{d:'Friday',h:'9:00 to 18:00'},{d:'Saturday',h:'10:00 to 16:00'},{d:'Sunday',h:'Closed'}]},
direct:{phone:'0912066616',email:'hello@oritproduction.com',whatsapp:'+251912066616',telegram:'@oritproduction',showPhone:true,showEmail:true,showWhats:true,showTele:true},
inquiries:[]
},
media:[],
trash:[],
testimonials:[],
settings:{
brand:{logoLight:'',logoDark:'',favicon:'',siteName:'ORIT PRODUCTION',tagline:'Capturing moments that transcend time.',theme:'signature',primary:'#050A14',secondary:'#f8f9fa',typo:'Helvetica Neue / Satoshi',preloader:true,bgTexture:IMG.bg},
navigation:{loginReg:true,mobileStyle:'drawer'},
seo:{globalTitle:'ORIT PRODUCTION | Premium Photography',globalDesc:'High-end editorial, wedding, and commercial photography with a minimalist aesthetic.',og:IMG.p2,robots:'User-agent: *\nAllow: /',pages:[{id:'sp1',page:'Home',title:'ORIT PRODUCTION | Premium Photography',desc:'High-end editorial, wedding, and commercial photography.',kw:'photography addis',slug:'/'},{id:'sp2',page:'Portfolio',title:'Portfolio · ORIT PRODUCTION',desc:'A collection of our finest visual narratives.',kw:'portfolio',slug:'/portfolio'}]},
social:{instagram:'#',facebook:'#',tiktok:'#',linkedin:'#',youtube:'',x:''},
footer:{copyright:'© {year} ORIT PRODUCTION. All rights reserved.',newsletter:true,backToTop:true,columns:[{id:'fc1',title:'Navigation',links:'Home\nPortfolio\nBook a Session\nAcademy'},{id:'fc2',title:'Company',links:'About\nContact\nShop & Rental'}]},
emails:[{id:'em1',name:'Admin · New Booking',subject:'New booking: {client}',body:'{client} booked {services} on {date}.'},{id:'em2',name:'Customer · Booking Confirmation',subject:'Your date is held, {client}!',body:'We received your booking {ref}. We will confirm within 24h.'},{id:'em3',name:'Academy · Registration Confirmation',subject:'Welcome to the Academy, {student}',body:'Your registration {ref} is confirmed.'},{id:'em4',name:'Payment Receipt',subject:'Receipt {ref}',body:'Total received: {total}. Thank you!'}],
language:{def:'en',dateFormat:'DD/MM/YYYY',currency:'ETB',tz:'Africa/Hawassa'},
backup:{auto:true,schedule:'weekly',maintenance:false,maintenanceMsg:'We are upgrading. Back shortly.',lastBackup:iso(now-2*D)},
security:{tfa:true,policy:'Strong (12+ chars)',timeout:30,failedLimit:5,expiry:90},
notif:{emailBooking:true,emailReg:true,emailInq:true,emailSenv:true,inapp:true,push:false},
logs:{errors:[],
logins:[],
uploads:[]}
},
traffic:Array(12).fill(0),
trafficLabels:[]
};
}
export let state;
try{const raw=localStorage.getItem(KEY);state=raw?JSON.parse(raw):seed();if(!state||state._v!==19)state=seed();}catch(e){state=seed();}
state.mediaTarget = null;
state.galleryTarget = null;
state.mediaImagesOnly = false;
try{
state.services=state.services||{};
state.services.form=state.services.form||{};
state.services.form.fields=state.services.form.fields||[];
state.services.coreServices=Array.isArray(state.services.coreServices)?state.services.coreServices:[];
state.services.eventTypes=Array.isArray(state.services.eventTypes)?state.services.eventTypes:[];
state.portfolio = state.portfolio || {};
state.portfolio.categories = Array.isArray(state.portfolio.categories) ? state.portfolio.categories : [];
state.portfolio.projects   = Array.isArray(state.portfolio.projects)   ? state.portfolio.projects   : [];
state.about = state.about || {};
state.about.story = state.about.story || {};
state.about.story.valueCards = Array.isArray(state.about.story.valueCards) ? state.about.story.valueCards : [];
state.about.story.team       = Array.isArray(state.about.story.team)       ? state.about.story.team       : [];
state.about.studio = state.about.studio || {};
state.about.studio.gear   = Array.isArray(state.about.studio.gear)   ? state.about.studio.gear   : [];
state.about.studio.photos = Array.isArray(state.about.studio.photos) ? state.about.studio.photos : [];
state.services.faqs = Array.isArray(state.services.faqs) ? state.services.faqs : [];
if(!state.services.form.fields.some(f=>f.k==='email')){
const phoneIndex=state.services.form.fields.findIndex(f=>f.k==='phone');
state.services.form.fields.splice(phoneIndex<0?0:phoneIndex+1,0,{k:'email',label:'Email',enabled:true,required:true});
}
if(!state.services.form.fields.some(f=>f.k==='attachment'))state.services.form.fields.push({k:'attachment',label:'Attachment / Reference Image',enabled:true,required:false});
if(!state.services.form.fields.some(f=>f.k==='package')){
const servicesIndex=state.services.form.fields.findIndex(f=>f.k==='services');
state.services.form.fields.splice(servicesIndex<0?state.services.form.fields.length:servicesIndex+1,0,{k:'package',label:'Package',enabled:true,required:false});
}
state.home=state.home||{};
state.home.curated=Object.assign({layout:'large-two',fit:'cover',showCaptions:true,showCats:true,overrides:{},customWorks:[],featuredWorkId:''},state.home.curated||{});
state.home.curated.overrides=state.home.curated.overrides||{};
state.home.curated.customWorks=Array.isArray(state.home.curated.customWorks)?state.home.curated.customWorks:[];
state.home.proof=Object.assign({layout:'carousel',heading:'Trusted by premium brands',headingAm:'በታዋቂ ብራንዶች የታመነ',grayscaleHover:true,logos:[]},state.home.proof||{});
state.home.proof.testimonials=Array.isArray(state.home.proof.testimonials)?state.home.proof.testimonials:[];
state.home.proof.logos=(Array.isArray(state.home.proof.logos)?state.home.proof.logos:[]).map((logo,i)=>({
id:logo.id||uid(),title:logo.title||logo.name||'',image:logo.image||logo.logo||'',category:logo.category||logo.cat||'portrait'
}));
(state.users||[]).forEach(u=>{if(u.forceChange==null)u.forceChange=false;});
state.settings=state.settings||{};
state.settings.security=Object.assign({tfa:true,policy:'Strong (12+ chars)',timeout:30,failedLimit:5,expiry:90},state.settings.security||{});
if(!state.studentEnv)state.studentEnv=seedStudentEnv();
else{
const d=seedStudentEnv();
['students','enrollmentRequests','lessons','videos','documents','announcements'].forEach(k=>{if(!state.studentEnv[k])state.studentEnv[k]=d[k];});
if(!state.studentEnv.documents||!state.studentEnv.documents.length)state.studentEnv.documents=d.documents;
delete state.studentEnv.downloads;
}
(state.studentEnv.students||[]).forEach(s=>{if(s.expires==null)s.expires='2026-12-31';});
(state.studentEnv.videos||[]).forEach(v=>{
if(v.link&&!v.embed)v.embed=v.link;
if(!v.videoId)v.videoId=parseYouTube(v.embed||'');
if(!v.source)v.source=v.videoId?(/iframe/i.test(v.embed||'')?'yt-embed':'yt-link'):'direct';
if(v.videoId&&!v.thumb)v.thumb=ytThumb(v.videoId);
});
(state.studentEnv.documents||[]).forEach(dc=>{
if(dc.fileUrl==null){dc.fileUrl=dc.file||'';dc.fileName=dc.fileName||dc.file||'';dc.source=dc.source||'upload';}
if(dc.downloads==null)dc.downloads=0;
});
state.academy=state.academy||{};
const DA=defaultAuth();
state.academy.auth=state.academy.auth||{};
Object.keys(DA).forEach(k=>{state.academy.auth[k]=Object.assign({},DA[k],state.academy.auth[k]||{});});
if(!state.academy.authLogs||!state.academy.authLogs.length)state.academy.authLogs=defaultAuthLogs();
}catch(e){}
export function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){console.warn('Storage full, kept in memory only', e);}}