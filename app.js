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
let playerDemo
modal.onclose=()=>{playerDemo?.destroy();playerDemo=null;panel.replaceChildren()}
function demo(id=1){
 if(id===2||id===3){
 const ad=id===2
 show(ad?'Compara dos anuncios':'Un plan de siete días',`<video id="demoVideo" controls playsinline src="${ad?'anuncios':'plan'}.mp4"></video><h3>Resumen</h3><p>${ad?'Compara el costo de conseguir una reserva con dos anuncios. Divide el gasto de cada anuncio entre sus reservas y contrasta los resultados antes de cambiar el presupuesto.':'Define una meta semanal de consultas. Haz una pregunta a tu audiencia, responde con un video útil y cuenta cuántas personas nuevas escriben.'}</p>`)
 }else
 show('Planifica tu publicación en tres pasos',`<video id="demoVideo" controls playsinline preload="auto" src="redes-demo.mp4"></video><h3>Redes sociales · Resumen</h3><p>Una cafetería busca atraer a estudiantes que necesitan un lugar tranquilo para leer. Aprende a definir a quién hablas, elegir un indicador y cerrar tu publicación con una sola invitación.</p><p><b>Tu turno</b> · Escribe una publicación para tu negocio. ¿Qué acción quieres que realice quien la lea?</p>`)
 const v=$('demoVideo')
 if(window.Plyr)playerDemo=new Plyr(v,{iconUrl:'plyr.svg',storage:{enabled:false},controls:['play-large','play','progress','current-time','duration','fullscreen'],i18n:{play:'Reproducir',pause:'Pausar',enterFullscreen:'Pantalla completa',exitFullscreen:'Salir de pantalla completa',seek:'Avanzar',currentTime:'Tiempo actual',duration:'Duración'}})
 v.play().catch(()=>{})
}
async function query(p){const {error,data}=await p;if(error)throw error;return data}
async function load(){
 const {session}=await query(db.auth.getSession())
 me=session?await query(db.from('students').select().eq('id',session.user.id).maybeSingle()):null
 courses=await query(db.from('courses').select().order('id'))
 orders=me?await query(db.from('orders').select().eq('student',me.id)):[]
 $('nav').innerHTML=me?(me.admin?btn('Administrar','admin','primary'):'')+btn('Mis cursos','mine')+btn('Salir','out'):btn('Iniciar sesión','login')+btn('Crear cuenta','signup','primary')
 render()
}
const price=c=>"$"+Number(c.price).toFixed(2)
function cover(id){
 const icon=['messages-square','megaphone','presentation','chart-no-axes-combined'][(id-1)%4]
 return `<figure class="photo cover-${id}" aria-hidden="true"><span>AD / ${String(id).padStart(2,'0')}</span><i data-lucide="${icon}"></i></figure>`
}
function render(){
 if($('detail')){
 const id=Number(new URLSearchParams(location.search).get('id'))
 const c=courses.find(x=>x.id===id&&x.published)
 if(!c){$('detail').textContent='Este curso no está disponible.';return}
 document.title=c.title+' · Aula Digital'
 const paid=me?.approved&&orders.some(x=>x.course===id&&x.paid)
 $('detail').innerHTML=`<article>${cover(id)}<div><small>${esc(c.category)}</small><h1>${esc(c.title)}</h1><p>${esc(c.description)}</p><p>Clases grabadas con un resumen por lección.</p><b>${price(c)} USD</b><div class="next">${id<=3?btn('Ver clase de prueba','demo '+id,'primary'):''}${paid||c.payment?btn(paid?'Entrar al aula':'Matricularme','course '+id):'<span class="launchNote">Próximamente · Inscripciones cerradas</span>'}</div></div></article>`
 return
 }
 if(!$('grid'))return

 const all=courses.filter(c=>c.published&&(document.body.dataset.page!=='lanzamientos'||!c.payment.trim()))
 $('filters').innerHTML=['Todos',...new Set(all.map(c=>c.category))].map(x=>btn(x,'filter',filter===x?'active':'')).join('')
 $('grid').innerHTML=all.filter(c=>(filter==='Todos'||c.category===filter)&&c.title.toLowerCase().includes($('search').value.trim().toLowerCase())).map(c=>`<article><small>${esc(c.category)}</small>${cover(c.id)}<div><h3>${esc(c.title)}</h3>${!c.payment.trim()?'<span class="launchNote">Próximamente</span>':''}<p>${esc(c.description)}</p><span class="row"><b>${price(c)}</b><a class="cardlink" target="_blank" rel="noopener" href="curso.html?id=${c.id}">Ver curso →</a></span></div></article>`).join('')||'No hay cursos para esta búsqueda.'
 window.lucide?.createIcons()
}
if($('search'))$('search').oninput=render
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
const actions={demo,
 filter:(_,d,t)=>{filter=t.textContent;render()},
 signup:()=>auth(true),login:()=>auth(false),
 register:async(_,d)=>{await query(db.auth.signUp({...d,options:{emailRedirectTo:location.origin+location.pathname}}));show('Revisa tu correo','Confirma tu dirección con el enlace recibido. Después el administrador aprobará tu cuenta.')},
 enter:async(_,d)=>{await query(db.auth.signInWithPassword(d));await load();actions.mine()},
 out:async()=>{await query(db.auth.signOut());location.reload()},
 mine:()=>show('Mis cursos',!me?.approved?'Tu cuenta está pendiente de aprobación.':orders.map(o=>'<p>'+esc(courses.find(c=>c.id===o.course)?.title||'Curso adquirido')+(o.paid?btn('Entrar al aula','room '+o.course):' · Pago en revisión')+'</p>').join('')||'Elige tu primer curso en el catálogo.'),
 course:id=>{
 const c=courses.find(x=>x.id===id),o=orders.find(x=>x.course===id)
 if(o?.paid&&me.approved)return classroom(id)
 show(c.title,'<p>'+esc(c.description)+'</p><b>'+price(c)+' USD</b>'+(id<=3?btn("Ver clase de prueba","demo "+id,"sampleCourse"):"")+'<p>Incluye clases grabadas y resúmenes.</p>'+(!c.payment?'Próximamente · Inscripciones cerradas':!me?btn('Ingresar para comprar','login','primary')+btn('Crear cuenta','signup'):!me.approved?'Tu cuenta está pendiente de aprobación.':o?'Pago en revisión.':'<p>'+esc(c.payment)+'</p>'+form(field('reference','Referencia de pago'),'order '+id,'Enviar para verificación')))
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
load().catch(e=>{const target=$('grid')||$('detail')||$('nav');target.textContent='No se pudo cargar la información. '+e.message})
if(location.hash==='#demo')demo()
