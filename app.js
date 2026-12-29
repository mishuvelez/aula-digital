const $=id=>document.getElementById(id), modal=$('modal'), panel=$('panel')
const db=supabase.createClient('https://gngvhpiwenocpvanbxhk.supabase.co','sb_publishable_tH1FYfhCo9BBW1gT4E4CrA_melF64PR')
let me,courses,orders,filter='Todos'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(label,action,style='')=>`<button type="button" class="${style}" data-action="${action}">${esc(label)}</button>`
const field=(name,label,type='text',value='')=>`<label>${label}<input required name="${name}" type="${type}" value="${esc(value)}" ${type==='password'?'minlength="8"':type==='number'?'min=".01" step=".01"':type==='file'?'accept="video/mp4,video/webm"':''}></label>`
const form=(fields,action,text)=>`<form data-action="${action}">${fields}<button class="primary">${text}</button></form>`
function show(title,html){
 panel.innerHTML='<h2>'+esc(title)+'</h2>'+html
 $('message').textContent=''
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
$('close').onclick=()=>modal.close()
modal.onclose=()=>panel.replaceChildren()
async function query(p){const {error,data}=await p;if(error)throw error;return data}
async function load(){
 const {session}=await query(db.auth.getSession())
 me=session?await query(db.from('students').select().eq('id',session.user.id).maybeSingle()):null
 courses=await query(db.from('courses').select().order('id'))
 orders=me?await query(db.from('orders').select().eq('student',me.id)):[]
 $('nav').innerHTML=me?(me.admin?btn('Administrar','admin','primary'):'')+btn('Mis cursos','mine')+btn('Salir','out'):btn('Iniciar sesión','login')+btn('Crear cuenta','signup','primary')
 render()
}
function cover(id){
 const icons=['<path d="M107 39h82q18 0 18 18v39q0 17-18 17h-39l-26 19 3-19h-20q-18 0-18-17V57q0-18 18-18Z"/><path fill="#ff986f" d="M148 97Q98 64 133 59q9 0 15 10 7-10 16-10 34 6-16 38Z"/>','<path d="M92 58h40l65-30v91l-65-30H92z"/><path fill="#9974ff" d="M107 89h23l12 35h-22z"/><path d="M212 74h25m-27-19 18-13m-18 51 18 13"/>','<rect x="101" y="25" width="98" height="109" rx="12"/><path d="M118 55l8 7 14-17m7 11h34m-63 31 8 7 14-17m7 11h34m-63 23h63"/>','<path d="M90 115V84h26v31zm45 0V57h26v58zm45 0V29h26v86z"/><path d="M77 119h145"/>']
 const i=(id-1)%4
 return `<svg viewBox="0 0 300 158" aria-hidden="true" style="background:${['#b6a4ff','#ffa984','#cafa85','#85d7f4'][i]}"><circle cx="150" cy="79" r="66" fill="#fff" opacity=".25"/><g transform="rotate(-9 150 79)" stroke="#21194c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="#fffdf2">${icons[i]}</g></svg>`
}
const price=c=>'$'+Number(c.price).toFixed(2)
function render(){
 const all=courses.filter(c=>c.published&&(!window.location.search.includes("vista=lanzamientos")||!c.payment.trim()))
 $('filters').innerHTML=['Todos',...new Set(all.map(c=>c.category))].map(x=>btn(x,'filter',filter===x?'active':'')).join('')
 $('grid').innerHTML=all.filter(c=>(filter==='Todos'||c.category===filter)&&c.title.toLowerCase().includes($('search').value.trim().toLowerCase())).map(c=>`<article>${cover(c.id)}<div><small>${esc(c.category)}</small><h3>${esc(c.title)}</h3>${!c.payment.trim()?'<span class="launchNote">Próximamente</span>':''}<p>${esc(c.description)}</p><span class="row"><b>${price(c)}</b>${btn('Ver curso →','course '+c.id)}</span></div></article>`).join('')||'No hay cursos para esta búsqueda.'
}
$('search').oninput=render
function auth(reg){
 show(reg?'Crear cuenta':'Iniciar sesión',form(field('email','Correo electrónico','email')+field('password','Contraseña · mínimo 8 caracteres','password'),reg?'register':'enter',reg?'Registrarme':'Entrar')+btn(reg?'Ya tengo cuenta':'Crear cuenta',reg?'login':'signup'))
}
async function classroom(id){
 const lessons=await query(db.from('lessons').select().eq('course',id).order('id'))
 const c=courses.find(x=>x.id===id)
 show(c?.title||'Aula', '<div id="player"></div>'+lessons.map((l,i)=>btn((i+1)+'. '+l.title,'play '+l.id)).join(''))
 if(!lessons.length)return $('player').textContent='Todavía no hay clases.'
 actions.play=async key=>{
 const l=lessons.find(x=>x.id===key)
 const file=await query(db.storage.from('classes').createSignedUrl(l.path,7200))
 $('player').innerHTML=`<video controls playsinline src="${esc(file.signedUrl)}"></video><h3>${esc(l.title)}</h3><b>Resumen</b><p>${esc(l.summary)}</p>`
 }
 await actions.play(lessons[0].id)
}
async function admin(){
 await load()
 if(!me?.admin)return
 const users=await query(db.from('students').select())
 const pending=await query(db.from('orders').select().eq('paid',false))
 show('Administración',btn('Nuevo curso','edit 0','primary')+courses.map(c=>'<p>'+esc(c.title)+(c.published?'':' · Borrador')+'</p>'+btn('Editar','edit '+c.id)+btn('Añadir clase','add '+c.id)+btn('Ver clases','room '+c.id)).join('')+'<h3>Alumnos</h3>'+users.filter(u=>!u.admin).map(u=>'<p>'+esc(u.email)+btn(u.approved?'Suspender':'Aprobar',(u.approved?'block ':'approve ')+u.id)+'</p>').join('')+'<h3>Pagos pendientes</h3><p>Verifica el ingreso en tu banco antes de confirmar.</p>'+pending.map(o=>'<hr>'+esc(users.find(u=>u.id===o.student)?.email)+' · '+esc(courses.find(c=>c.id===o.course)?.title)+'<p>Referencia '+esc(o.reference)+'</p>'+btn('Confirmar pago','pay '+o.id)+btn('Rechazar','reject '+o.id)).join(''))
}
async function approve(id,approved){await query(db.from('students').update({approved}).eq('id',id));await admin()}
const actions={
 filter:(_,d,t)=>{filter=t.textContent;render()},
 signup:()=>auth(true),login:()=>auth(false),
 register:async(_,d)=>{await query(db.auth.signUp({...d,options:{emailRedirectTo:location.origin+location.pathname}}));show('Revisa tu correo','Confirma tu dirección con el enlace recibido. Después el administrador aprobará tu cuenta.')},
 enter:async(_,d)=>{await query(db.auth.signInWithPassword(d));await load();actions.mine()},
 out:async()=>{await query(db.auth.signOut());location.reload()},
 mine:()=>show('Mis cursos',!me?.approved?'Tu cuenta está pendiente de aprobación.':orders.map(o=>'<p>'+esc(courses.find(c=>c.id===o.course)?.title||'Curso adquirido')+(o.paid?btn('Entrar al aula','room '+o.course):' · Pago en revisión')+'</p>').join('')||'Elige tu primer curso en el catálogo.'),
 course:id=>{
 const c=courses.find(x=>x.id===id),o=orders.find(x=>x.course===id)
 if(o?.paid&&me.approved)return classroom(id)
 show(c.title,'<p>'+esc(c.description)+'</p><b>'+price(c)+' USD</b><p>Incluye clases grabadas y resúmenes.</p>'+(!c.payment?'Próximamente · Inscripciones cerradas':!me?btn('Ingresar para comprar','login','primary')+btn('Crear cuenta','signup'):!me.approved?'Tu cuenta está pendiente de aprobación.':o?'Pago en revisión.':'<p>'+esc(c.payment)+'</p>'+form(field('reference','Referencia de pago'),'order '+id,'Enviar para verificación')))
 },
 order:async(course,d)=>{await query(db.from('orders').insert({course,...d}));await load();actions.mine()},
 room:classroom,admin,approve:id=>approve(id,true),block:id=>approve(id,false),
 pay:async id=>{if(confirm('¿Comprobaste el pago y deseas habilitar el curso?')){await query(db.from('orders').update({paid:true}).eq('id',id));await admin()}},
 reject:async id=>{if(confirm('¿Descartar la referencia para que el alumno pueda reenviarla?')){await query(db.from('orders').delete().eq('id',id).eq('paid',false));await admin()}},
 edit:id=>{
 const c=courses.find(x=>x.id===id)||{}
 show('Curso',form(field('title','Título','text',c.title)+field('category','Categoría','text',c.category)+field('description','Descripción','text',c.description)+field('price','Precio en USD','number',c.price)+`<label>Instrucciones de pago públicas · dejar vacío para cerrar ventas<textarea name="payment">${esc(c.payment)}</textarea></label><label><span><input type="checkbox" name="published" ${c.published?'checked':''}> Visible en catálogo</span></label>`,'save '+id,'Guardar')+btn('Volver','admin'))
 },
 save:async(id,d)=>{
 d.published=!!d.published;d.payment=d.payment.trim()
 if(d.payment&&(!id||!(await query(db.from('lessons').select('id').eq('course',id).limit(1))).length))throw Error('Guarda primero sin instrucciones de pago y añade una clase.')
 await query(id?db.from('courses').update(d).eq('id',id):db.from('courses').insert(d));await admin()
 },
 add:id=>show('Nueva clase',form(field('title','Título')+'<label>Resumen<textarea name="summary" required></textarea></label>'+field('file','Video MP4 o WebM · hasta 50 MB','file'),'upload '+id,'Subir clase')),
 upload:async(course,{title,summary,file})=>{
 if(!summary.trim()||file.size>50000000)throw Error('Revisa el resumen y el tamaño del video.')
 const path=course+'/'+crypto.randomUUID()+(file.type==='video/mp4'?'.mp4':'.webm')
 await query(db.storage.from('classes').upload(path,file))
 await query(db.from('lessons').insert({course,title,summary,path}));await admin()
 }
}
async function run(t,d){
 const [a,k]=t.dataset.action.split(' ')
 const b=t.tagName==='FORM'?t.querySelector('button'):t
 b.disabled=true;$('message').textContent=''
 try{await actions[a](k&&/^\d+$/.test(k)?Number(k):k,d,t)}
 catch(e){if(!modal.open)show('No se pudo completar','');$('message').textContent=e.message}
 finally{b.disabled=false}
}
document.onclick=e=>{const t=e.target.closest('button[data-action]');if(t)run(t)}
document.onsubmit=e=>{e.preventDefault();run(e.target,Object.fromEntries(new FormData(e.target)))}
load().catch(e=>$('grid').textContent='No se pudo cargar el catálogo. '+e.message)


