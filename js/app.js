const $=id=>document.getElementById(id), modal=$('modal'), panel=$('panel')
const db=supabase.createClient('https://gngvhpiwenocpvanbxhk.supabase.co','sb_publishable_tH1FYfhCo9BBW1gT4E4CrA_melF64PR')
let me,courses,orders,filter='Todos'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(label,action,style='')=>`<button type="button" class="${style}" data-action="${action}">${esc(label)}</button>`
const field=(name,label,type='text',value='')=>`<label>${label}<input required name="${name}" type="${type}" value="${esc(value)}" ${type==='password'?'minlength="8"':type==='number'?'min=".01" step=".01"':type==='file'?'accept="video/mp4,video/webm"':''}></label>`
const form=(fields,action,text)=>`<form data-action="${action}">${fields}<button class="primary">${text}</button></form>`
function show(title,html){
 modal.classList.remove('wide','account','service-info')
 panel.innerHTML='<h2>'+esc(title)+'</h2>'+html
 $('message').textContent=''
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
$('close').onclick=()=>modal.close()
modal.onclose=()=>{panel.querySelector('video')?.pause();panel.replaceChildren()}
async function query(p){const {error,data}=await p;if(error)throw error;return data}
const catalog = db.storage.from('catalogo')
const imageURL = path => catalog.getPublicUrl(path).data.publicUrl
let services = []
const originalCopy=new Map(Object.entries({"Cómo podemos impulsar tu marca con sesiones y asesorías online o presenciales":"Diagnóstico, estrategia de marketing y acompañamiento para tu negocio.","Asesorías individuales de 60 minutos para revisar tu marca y comunicación":"Sesiones personalizadas para resolver dudas y tomar mejores decisiones de marketing.","Identidad de marca, dirección creativa, logotipo y manual de marca":"Identidad visual, diseño de logotipo, dirección creativa y manual de marca.","Gestión de redes sociales, estrategia digital, calendario y optimización de perfiles":"Estrategia digital, planificación de contenidos y gestión de tus redes sociales."}))
const serviceCopy=s=>originalCopy.get(s.description)??s.description
function serviceCards(container,rows){
 container.innerHTML=rows.map((s,i)=>`<div class="offer"><button type="button"><img loading="lazy" src="${esc(imageURL(s.image_path))}" alt=""><strong>${String(i+1).padStart(2,'0')}. ${esc(s.title)}</strong></button><p>${esc(serviceCopy(s))}</p><button type="button" class="more">${s.id===2?'Agenda tu asesoría':'Conocer más'} ↗</button></div>`).join('')||'Próximamente habrá nuevos servicios.'
 Array.from(container.children).forEach((card,i)=>{
  const s=rows[i],contact='https://wa.me/593983550314?text='+encodeURIComponent('Hola, me interesa '+s.title+'. ¿Podemos conversar?')
  card.querySelectorAll('button').forEach(b=>b.onclick=()=>{
   show(s.title,`<p>${esc(serviceCopy(s))}</p><img style="width:100%;max-height:50vh;object-fit:contain" alt="${esc(s.title)}" src="${esc(imageURL(s.image_path))}"><a class="cta" href="${esc(contact)}">${s.id===2?'Agendar asesoría':'Consultar por WhatsApp'} ↗</a>`)
   modal.classList.add('service-info')
  })
 })
}
async function serviceGallery(){
 const gallery=document.querySelector('.gallery')
 const cards=$('serviceCards')
 if(!gallery&&!cards)return
 try{
  const rows=await query(db.from('services').select().eq('published',true).order('id'))
  if(cards)return serviceCards(cards,rows)
  gallery.innerHTML=rows.map(s=>`<button type="button"><img src="${esc(imageURL(s.image_path))}" alt="${esc(s.description)}"><span>${esc(s.title)} ↗</span></button>`).join('') || 'Próximamente habrá nuevos servicios.'
  setupGallery()
 } catch {(gallery||cards).textContent='No se pudieron cargar los servicios. Actualiza la página para reintentar.'}
}
function imageInput(required=false){
 return '<label>Imagen del catálogo · JPG, PNG o WebP, máximo 5 MB<input type="file" accept="image/png,image/jpeg,image/webp" name="cover" '+(required?'required':'')+'></label>'
}
async function uploadCover(folder,file){
 if(!me?.admin)throw Error('Acceso restringido.')
 const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]
 if(!ext||!file.size||file.size>5242880)throw Error('Selecciona una imagen JPG, PNG o WebP de hasta 5 MB.')
 const image=new Image()
 image.src=URL.createObjectURL(file)
 try{await image.decode()}catch{throw Error('No se puede leer la imagen.')}finally{URL.revokeObjectURL(image.src)}
 const path=folder+'/'+crypto.randomUUID()+'.'+ext
 await query(catalog.upload(path,file,{contentType:file.type,upsert:false}))
 return path
}
serviceGallery()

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
 const image=courses.find(c=>c.id===id)?.image_path
 if(image){
  const style=image==='cursos.png' && id<=4?'cover-'+id:'custom-image'
  return '<figure class="photo '+style+'" style="--catalog-cover:url('+esc(imageURL(image))+')" aria-hidden="true"></figure>'
 }
 const icon=['messages-square','megaphone','presentation','chart-no-axes-combined'][(id-1)%4]
 return `<figure class="photo cover-${id}" aria-hidden="true"><span>AD / ${String(id).padStart(2,'0')}</span><i data-lucide="${icon}"></i></figure>`
}
const tracks={
1:['Crea un calendario de publicaciones','Define tu audiencia','Describe una persona, su problema y la pregunta que haría antes de comprar.','Elige formatos','Combina una demostración, un consejo y una respuesta a una pregunta frecuente.','Planifica y revisa','Asigna una fecha, un canal y una acción medible a cada publicación.'],
2:['Compara el rendimiento de dos anuncios','Objetivo de campaña','Define una conversión y el presupuesto máximo que pagarías por conseguirla.','Prueba de anuncios','Compara dos anuncios cambiando una sola variable. Usa el mismo periodo de prueba.','Costo por resultado','Divide el gasto entre las conversiones. Si no hubo conversiones, revisa la oferta antes de invertir más.'],
3:['Diseña un plan de marketing de 90 días','Diagnóstico','Anota cuál es tu canal más efectivo y qué obstáculo limita las ventas.','Objetivo y canales','Fija una meta cuantificable y asigna un responsable a cada canal.','Seguimiento','Compara cada mes las cifras reales con la meta y decide qué acción ajustar.'],
4:['Prepara un informe de datos de clientes','Calidad de datos','Detecta registros duplicados, fechas inválidas y valores faltantes.','Segmentación','Agrupa las compras por canal y compara el importe medio por pedido.','Interpretación','Resume un hallazgo, una limitación de los datos y una decisión que puedas probar.']
}
function worksheet(id){
 const t=tracks[id]
 const lines=['MISHEL VELEZ     /     GUÍA PRÁCTICA',t[0],'Nombre _____________________    Fecha ___________',...([1,3,5].map((n,i)=>[i+1+'. '+t[n],t[n+1],'Mi respuesta','_________________________________________________________','_________________________________________________________'].join('\n'))),'Próxima acción _______________________    Fecha ___________']
 const blob=new Blob(['\ufeff'+lines.join('\r\n\r\n')],{type:'text/plain;charset=utf-8'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='mishel-velez-guia-'+id+'.txt';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function guide(id){
 const t=tracks[id]
 return t?`<div class="program"><div><small>Proyecto práctico</small><h2>${t[0]}</h2>${btn('Descargar guía de trabajo ↓','worksheet '+id)}</div><div><h3>Temario orientativo</h3>${[1,3,5].map((n,i)=>`<details ${i===0?'open':''}><summary>0${i+1} &nbsp; ${t[n]}</summary><p>${t[n+1]}</p></details>`).join('')}</div></div>`:''
}
if($('resources'))$('resources').innerHTML='<h2>Material de práctica</h2>'+[1,2,3].map(id=>btn(tracks[id][0]+' ↓','worksheet '+id)).join('')
function render(){

 if($('detail')){
 const id=Number(new URLSearchParams(location.search).get('id'))
 const c=courses.find(x=>x.id===id&&x.published)
 if(!c||!c.published){document.querySelector('meta[name=robots]').content='noindex,follow';$('detail').textContent='Este curso no está disponible.';return}
 document.title=c.title+' | Curso online con Mishel Velez'
 const url='https://mishuvelez.github.io/aula-digital/html/curso.html?id='+c.id
 const canonical=document.createElement('link')
 canonical.rel='canonical'
 canonical.href=url
 const social=document.createElement('meta')
 social.setAttribute('property','og:url')
 social.content=url
 const desc=c.description||document.querySelector('meta[name=description]').content
 document.querySelector('meta[name=description]').content=desc
 document.querySelector('meta[property="og:description"]').content=desc
 document.querySelector('meta[property="og:title"]').content=document.title
 const data=document.createElement('script')
 data.type='application/ld+json'
 data.textContent=JSON.stringify({'@context':'https://schema.org','@type':'Course',name:c.title,description:desc,url,inLanguage:'es',provider:{'@type':'Person',name:'Mishel Velez',url:'https://mishuvelez.github.io/aula-digital/'}})
 document.head.append(canonical,social,data)
 const paid=me?.approved&&orders.some(x=>x.course===id&&x.paid)
 $('detail').innerHTML=`<article>${cover(id)}<div><small>${esc(c.category)}</small><h1>${esc(c.title)}</h1><p>${esc(c.description)}</p><p>Clases grabadas con un resumen por lección.</p><b>${price(c)} USD</b><div class="next">${paid||c.payment?btn(paid?'Entrar al aula':'Matricularme','course '+id):'<span class="launchNote">Próximamente · Inscripciones cerradas</span>'}</div></div></article>${guide(id)}`
 return
 }
 if(!$('grid'))return

 const all=courses.filter(c=>c.published&&(document.body.dataset.page!=='lanzamientos'||!c.payment.trim()))
 $('filters').innerHTML=['Todos',...new Set(all.map(c=>c.category))].map(x=>btn(x,'filter',filter===x?'active':'')).join('')
 $('grid').innerHTML=all.filter(c=>(filter==='Todos'||c.category===filter)&&c.title.toLowerCase().includes($('search').value.trim().toLowerCase())).map(c=>`<article><small>${esc(c.category)}</small>${cover(c.id)}<div><h3>${esc(c.title)}</h3>${!c.payment.trim()?'<span class="launchNote">Próximamente</span>':''}<p>${esc(c.description)}</p><span class="row"><b>${price(c)}</b><a class="cardlink" href="curso.html?id=${c.id}">Ver curso →</a></span></div></article>`).join('')||'No hay cursos para esta búsqueda.'
 window.lucide?.createIcons()
}
if($('search'))$('search').oninput=render
function auth(reg){
 show(reg?'Crear cuenta':'Iniciar sesión',`
  <p class="guide">${reg?'Te enviaremos un enlace para confirmar tu correo.':'Accede a tus cursos y continúa aprendiendo.'}</p>
  <form novalidate data-action="${reg?'register':'enter'}">
   <label>Correo electrónico<input type="email" name="email" autocomplete="username" placeholder="tu@correo.com" required></label>
   <label for="accountKey">Contraseña</label>
   <div class="passbox"><input required id="accountKey" type="password" name="password" autocomplete="${reg?'new':'current'}-password" ${reg?'minlength="8"':''}><button type="button" id="reveal">Mostrar</button></div>
   ${reg?'<small>Mínimo 8 caracteres</small>':''}
   <button class="primary" type="submit">${reg?'Crear cuenta':'Entrar'}</button>
  </form>
  <div class="switcher">${reg?'¿Ya tienes cuenta?':'¿Aún no tienes cuenta?'} ${btn(reg?'Iniciar sesión':'Crear cuenta',reg?'login':'signup')}</div>`)
 modal.classList.add('account')
 const key=$('accountKey'),email=panel.querySelector('input')
 $('reveal').onclick=()=>{
  key.type=key.type==='password'?'text':'password'
  $('reveal').textContent=key.type==='password'?'Mostrar':'Ocultar'
 }
 panel.querySelector('form').onsubmit=e=>{
  const invalid=!email.validity.valid?email:!key.value||(reg&&key.value.length<8)?key:null
  if(!invalid)return
  e.preventDefault()
  e.stopPropagation()
  $('message').textContent=invalid===email?'Escribe un correo electrónico válido.':reg?'Usa al menos 8 caracteres.':'Escribe tu contraseña.'
  invalid.focus()
 }
 email.focus()
}
async function classroom(id){
 const student=me.id
 const lessons=await query(db.from('lessons').select().eq('course',id).order('id'))
 const c=courses.find(x=>x.id===id)
 if(!lessons.length)return show(c?.title||'Aula','Todavía no hay clases disponibles.')
 const saved=await query(db.from('student_progress').select().eq('student',student).in('lesson',lessons.map(l=>l.id)))
 const state=new Map(saved.map(p=>[p.lesson,p]))
 show(c?.title||'Aula','<div class="classroom"><div id="player"></div><aside><h3>Contenido del curso</h3><div id="courseProgress"></div><div id="lessonList"></div><p id="saveState" role="status"></p></aside></div>')
 modal.classList.add('wide')
 const holder=$('player')
 let current,queue=Promise.resolve(),generation=0
 function updateList(){
  const n=lessons.filter(l=>state.get(l.id)?.completed).length
  $('courseProgress').innerHTML=`<progress max="${lessons.length}" value="${n}"></progress> ${n} de ${lessons.length} completadas`
  $('lessonList').innerHTML=lessons.map((l,i)=>btn((state.get(l.id)?.completed?'✓ ':i+1+'. ')+l.title,'play '+l.id,current===l.id?'active':'')).join('')
 }
 actions.play=async key=>{
  const ticket=++generation
  const l=lessons.find(x=>x.id===key)
  const yt=/^youtube:([A-Za-z0-9_-]{11})$/.exec(l.path)
  const file=yt?null:await query(db.storage.from('classes').createSignedUrl(l.path,7200))
  if(!holder.isConnected||ticket!==generation)return
  holder.querySelector('video')?.pause()
  current=key
  const next=lessons[lessons.indexOf(l)+1]
  holder.innerHTML=(yt?`<iframe title="${esc(l.title)}" style="width:100%;aspect-ratio:16/9;border:0" src="https://www.youtube-nocookie.com/embed/${yt[1]}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`:`<video controls playsinline src="${esc(file.signedUrl)}"></video>`)+`<h3>${esc(l.title)}</h3><b>Resumen</b><p>${esc(l.summary)}</p><button id="toggleDone"></button>${next?btn('Siguiente clase →','play '+next.id,'primary'):''}`
  const video=holder.querySelector('video'),done=$('toggleDone'),notice=$('saveState')
  let finished=!!state.get(key)?.completed,last=state.get(key)?.seconds||0
  function paint(){done.textContent=finished?'Marcar como pendiente':'Marcar como completada';updateList()}
  function save(){
   last=Math.floor(video?.currentTime||0)
   const item={student,lesson:key,seconds:last,completed:finished}
   state.set(key,item)
   queue=queue.then(()=>query(db.from('student_progress').upsert(item,{onConflict:'student,lesson'}))).then(()=>notice.textContent='Progreso guardado').catch(()=>notice.textContent='No se pudo guardar el progreso. Revisa tu conexión.')
  }
  if(video){
  video.onloadedmetadata=()=>{if(!finished&&last>0&&last<video.duration)video.currentTime=last}
  video.ontimeupdate=()=>{if(Math.abs(video.currentTime-last)>=12)save()}
  video.onpause=()=>{if(video.readyState)save()}
  video.onended=()=>{finished=true;save();if(done.isConnected)paint()}
  }
  done.onclick=()=>{finished=!finished;save();paint()}
  paint()
 }
 await actions.play((lessons.find(l=>!state.get(l.id)?.completed)||lessons[0]).id)
}
async function admin(){
 await load()
 if(!me?.admin)return
 services=await query(db.from('services').select().order('id'))
 const users=await query(db.from('students').select())
 const purchases=await query(db.from('orders').select())
 const pending=purchases.filter(p=>!p.paid)
 const totals=[['Cursos publicados',courses.filter(c=>c.published).length],['Alumnos',users.filter(u=>!u.admin).length],['Matrículas pagadas',purchases.length-pending.length],['Pagos por revisar',pending.length]]
 const counters='<div class="metrics">'+totals.map(([label,n])=>`<div><b>${n}</b>${label}</div>`).join('')+'</div>'
 show('Administración',counters+btn('Gestión del menú','manageMenu','primary')+btn('Cambiar contraseña','changeKey')+btn('Nuevo curso','edit 0','primary')+courses.map(c=>'<p>'+esc(c.title)+(c.published?'':' · Borrador')+'</p>'+btn('Editar','edit '+c.id)+btn('Subir a Supabase','add '+c.id)+btn('Enlazar YouTube','youtube '+c.id)+btn('Ver clases','room '+c.id)).join('')+'<h3>Servicios</h3>'+btn('Nuevo servicio','service 0','primary')+services.map(s=>'<p>'+esc(s.title)+(s.published?'':' · Borrador')+'</p>'+btn('Editar servicio','service '+s.id)).join('')+'<h3>Alumnos</h3>'+users.filter(u=>!u.admin).map(u=>'<p>'+esc(u.email)+btn(u.approved?'Suspender':'Aprobar',(u.approved?'block ':'approve ')+u.id)+'</p>').join('')+'<h3>Pagos pendientes</h3><p>Verifica el ingreso en tu banco antes de confirmar.</p>'+pending.map(o=>'<hr>'+esc(users.find(u=>u.id===o.student)?.email)+' · '+esc(courses.find(c=>c.id===o.course)?.title)+'<p>Referencia '+esc(o.reference)+'</p>'+btn('Confirmar pago','pay '+o.id)+btn('Rechazar','reject '+o.id)).join(''))
 modal.classList.add('wide')
}
async function approve(id,approved){await query(db.from('students').update({approved}).eq('id',id));await admin()}
const actions={worksheet,
 changeKey:()=>show('Cambiar contraseña',form('<label>Contraseña actual<input name="current" type="password" autocomplete="current-password" required></label><label>Nueva contraseña · mínimo 12 caracteres<input name="next" type="password" autocomplete="new-password" minlength="12" required></label><label>Repite la nueva contraseña<input name="repeat" type="password" autocomplete="new-password" minlength="12" required></label>','saveKey','Guardar contraseña')+btn('Volver','admin')),
 saveKey:async(_,d)=>{
  if(!me?.admin||!me.email)throw Error('Inicia sesión nuevamente.')
  if(d.next!==d.repeat)throw Error('Las contraseñas nuevas no coinciden.')
  if(d.current===d.next||d.next.length<12)throw Error('Usa una contraseña distinta de al menos 12 caracteres.')
  const check=await db.auth.signInWithPassword({email:me.email,password:d.current})
  if(check.error||check.data.user?.id!==me.id)throw Error('No se pudo confirmar tu contraseña actual.')
  await query(db.auth.updateUser({password:d.next}))
  show('Contraseña actualizada',btn('Volver a administración','admin'))
 },
 service:id=>{
  const s=services.find(s=>s.id===id)||{}
  const preview=s.image_path?'<img style="max-height:170px;max-width:100%" src="'+esc(imageURL(s.image_path))+'" alt="Imagen actual">':''
  show(id?'Editar servicio':'Nuevo servicio',form(field('title','Título','text',s.title)+field('description','Descripción del servicio','text',serviceCopy(s))+preview+imageInput(!id)+'<label><span><input type="checkbox" name="published" '+(s.published?'checked':'')+'> Visible en servicios e inicio</span></label>','saveService '+id,'Guardar')+btn('Volver','admin'))
 },
 saveService:async(id,d)=>{
  if(!me?.admin)throw Error('Acceso restringido.')
  const data={title:d.title.trim(),description:d.description.trim(),published:!!d.published}
  if(!data.title||data.title.length>120||!data.description||data.description.length>500)throw Error('Revisa el título (máximo 120 caracteres) y la descripción (máximo 500).')
  if(!id||d.cover?.size)data.image_path=await uploadCover('servicios',d.cover)
  await query(id?db.from('services').update(data).eq('id',id):db.from('services').insert(data))
  await serviceGallery()
  await admin()
 },
 filter:(_,d,t)=>{filter=t.textContent;render()},
 signup:()=>auth(true),login:()=>auth(false),
 register:async(_,d)=>{await query(db.auth.signUp({...d,options:{emailRedirectTo:location.origin+location.pathname}}));show('Revisa tu correo','Confirma tu dirección con el enlace recibido. Después el administrador aprobará tu cuenta.')},
 enter:async(_,d)=>{await query(db.auth.signInWithPassword(d));await load();actions.mine()},
 out:async()=>{await query(db.auth.signOut());location.reload()},
 mine:()=>show('Mis cursos',!me?.approved?'Tu cuenta está pendiente de aprobación.':orders.map(o=>'<p>'+esc(courses.find(c=>c.id===o.course)?.title||'Curso adquirido')+(o.paid?btn('Entrar al aula','room '+o.course):' · Pago en revisión')+'</p>').join('')||'Elige tu primer curso en el catálogo.'),
 course:id=>{
 const c=courses.find(x=>x.id===id),o=orders.find(x=>x.course===id)
 if(o?.paid&&me.approved)return classroom(id)
 show(c.title,'<p>'+esc(c.description)+'</p><b>'+price(c)+' USD</b>'+'<p>Incluye clases grabadas y resúmenes.</p>'+(!c.payment?'Próximamente · Inscripciones cerradas':!me?btn('Ingresar para comprar','login','primary')+btn('Crear cuenta','signup'):!me.approved?'Tu cuenta está pendiente de aprobación.':o?'Pago en revisión.':'<p>'+esc(c.payment)+'</p>'+form(field('reference','Referencia de pago'),'order '+id,'Enviar para verificación')))
 },
 order:async(course,d)=>{await query(db.from('orders').insert({course,...d}));await load();actions.mine()},
 room:classroom,admin,approve:id=>approve(id,true),block:id=>approve(id,false),
 pay:async id=>{if(confirm('¿Comprobaste el pago y deseas habilitar el curso?')){await query(db.from('orders').update({paid:true}).eq('id',id));await admin()}},
 reject:async id=>{if(confirm('¿Descartar la referencia para que el alumno pueda reenviarla?')){await query(db.from('orders').delete().eq('id',id).eq('paid',false));await admin()}},
 edit:id=>{
 const c=courses.find(x=>x.id===id)||{}
 show('Curso',form(field('title','Título','text',c.title)+field('category','Categoría','text',c.category)+field('description','Descripción','text',c.description)+field('price','Precio en USD','number',c.price)+imageInput(!c.image_path)+`<label>Instrucciones de pago públicas · dejar vacío para cerrar ventas<textarea name="payment">${esc(c.payment)}</textarea></label><label><span><input type="checkbox" name="published" ${c.published?'checked':''}> Visible en catálogo</span></label>`,'save '+id,'Guardar')+btn('Volver','admin'))
 },
 save:async(id,d)=>{
 d.published=!!d.published;d.payment=d.payment.trim()
 if(d.payment&&(!id||!(await query(db.from('lessons').select('id').eq('course',id).limit(1))).length))throw Error('Guarda primero sin instrucciones de pago y añade una clase.')
 const file=d.cover;delete d.cover
 if(file?.size||!courses.find(c=>c.id===id)?.image_path)d.image_path=await uploadCover('cursos',file)
 await query(id?db.from('courses').update(d).eq('id',id):db.from('courses').insert(d));await admin()
 },
 youtube:id=>show('Clase desde YouTube','<p>El enlace podrá compartirse fuera del aula. Para clases privadas usa Supabase.</p>'+form(field('title','Título')+'<label>Resumen<textarea name="summary" required></textarea></label>'+field('url','URL de YouTube','url'),'linkLesson '+id,'Guardar clase')),
 linkLesson:async(course,{title,summary,url})=>{
  if(!me?.admin||!summary.trim()||!title.trim())throw Error('Comprueba el título y el resumen.')
  const u=new URL(url)
  const key=u.hostname==='youtu.be'?u.pathname.slice(1):['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)?(u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)?.[1]):null
  if(u.protocol!=='https:'||!key||!/^[-\w]{11}$/.test(key))throw Error('Enlace de YouTube no válido.')
  await query(db.from('lessons').insert({course,title:title.trim(),summary:summary.trim(),path:'youtube:'+key}));await admin()
 },
 add:id=>show('Nueva clase',form(field('title','Título')+'<label>Resumen<textarea name="summary" required></textarea></label>'+field('file','Video MP4 o WebM · hasta 50 MB','file'),'upload '+id,'Subir clase')),
 upload:async(course,{title,summary,file})=>{
 if(!me?.admin||!title.trim()||!summary.trim()||!file.size||!['video/mp4','video/webm'].includes(file.type)||file.size>50000000)throw Error('Revisa el resumen y el tamaño del video.')
 const path=course+'/'+crypto.randomUUID()+(file.type==='video/mp4'?'.mp4':'.webm')
 await query(db.storage.from('classes').upload(path,file))
 await query(db.from('lessons').insert({course,title,summary,path}));await admin()
 }
}
async function run(t,d){
 const [a,k]=t.dataset.action.split(' ')
 const b=t.tagName==='FORM'?t.querySelector('button.primary'):t
 b.disabled=true;$('message').textContent=''
 try{await actions[a](k&&/^\d+$/.test(k)?Number(k):k,d,t)}
 catch(e){if(!modal.open)show('No se pudo completar','');$('message').textContent=a==='enter'?(e.code==='email_not_confirmed'?'Confirma tu correo antes de entrar.':'No pudimos iniciar sesión. Revisa tu correo y contraseña e inténtalo de nuevo.'):e.message}
 finally{b.disabled=false}
}
document.onclick=e=>{const t=e.target.closest('button[data-action]');if(t)run(t)}
document.onsubmit=e=>{e.preventDefault();run(e.target,Object.fromEntries(new FormData(e.target)))}
load().catch(e=>{const target=$('grid')||$('detail')||$('nav');target.textContent='No se pudo cargar la información. '+e.message})




// Menú administrable y páginas de contenido.
;(()=>{
 const base=new URL('../',document.currentScript.src)
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('css/menu.css',base).href;document.head.append(sheet)
 const table=()=>db.from('site_menu')
 const landing=$('customPage')
 const pathFor=r=>r.slug?'html/pagina.html?p='+encodeURIComponent(r.slug):r.target
 const cleanLink=value=>{
  if(!value.trim())throw Error('Escribe un enlace.')
  const u=new URL(value.trim(),base)
  if(!['https:',base.protocol].includes(u.protocol)||u.username||u.password||!['http:','https:'].includes(u.protocol))throw Error('Usa una dirección HTTPS válida.')
  return u.href
 }
 const linkOf=r=>cleanLink(pathFor(r))
 const homeUrl=new URL('index.html',base).href
 const active=r=>{
  const u=new URL(linkOf(r))
  return u.origin===location.origin&&(r.slug?!!landing&&new URLSearchParams(location.search).get('p')===r.slug:
    u.pathname===location.pathname||u.href===homeUrl&&location.pathname===base.pathname||
    document.body.dataset.page==='curso'&&r.target==='html/cursos.html')
 }
 function page(rows){
  if(!landing)return
  const r=rows.find(x=>x.slug&&x.slug===new URLSearchParams(location.search).get('p'))
  if(!r){
   landing.innerHTML='<h1>Página no disponible</h1><a href="../">Volver al inicio</a>'
   document.querySelector('meta[name=robots]').content='noindex'
   return
  }
  const url=linkOf(r),title=r.seo_title||r.heading+' | Mishel Velez',description=r.seo_description||r.body.slice(0,160)||r.heading
  document.title=title
  for(const [key,val] of Object.entries({'name=description':description,'property="og:title"':title,'property="og:description"':description,'property="og:url"':url,'property="og:image"':r.photo?imageURL(r.photo):new URL('png/retrato.png',base).href})){
   document.querySelector('meta['+key+']').content=val
  }
  document.querySelector('link[rel=canonical]').href=url
  document.querySelector('meta[name=robots]').content='index,follow,max-image-preview:large'
  landing.innerHTML='<div class="crumb"><a href="../">Inicio</a> / '+esc(r.label)+'</div><h1>'+esc(r.heading)+'</h1>'+
   (r.photo?'<img src="'+esc(imageURL(r.photo))+'" alt="'+esc(r.alt_text||r.heading)+'">':'')+
   '<p>'+esc(r.body)+'</p>'+(r.cta&&r.cta_url?'<a class="cta" href="'+esc(cleanLink(r.cta_url))+'">'+esc(r.cta)+' ↗</a>':'')
 }
 let publicRows=[],lastMenu=''
 const children=(list,id)=>list.filter(x=>x.parent===id)
 function paint(rows){
  publicRows=rows.filter(x=>x.visible&&(!x.parent||rows.some(p=>p.id===x.parent&&p.visible)))
  let key=JSON.stringify(publicRows)
  if(key===lastMenu)return
  const link=r=>'<a href="'+esc(linkOf(r))+'"'+(active(r)?' aria-current="page"':'')+'>'+esc(r.label)+'</a>'
  const html=children(publicRows,null).map(r=>{
   const sub=children(publicRows,r.id)
   return sub.length?'<div class="navGroup">'+link(r)+'<button type="button" aria-label="Submenú de '+esc(r.label)+'" aria-expanded="false">⌄</button><div hidden>'+sub.map(link).join('')+'</div></div>':link(r)
  }).join('')
  if(html)$('links').innerHTML=html
  page(publicRows)
  lastMenu=key
 }
 function closeSub(){
  document.querySelectorAll('#links .navGroup button').forEach(b=>{b.setAttribute('aria-expanded','false');b.nextElementSibling.hidden=true})
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('#links .navGroup button'),open=b?.nextElementSibling.hidden
  closeSub()
  if(open){b.setAttribute('aria-expanded','true');b.nextElementSibling.hidden=false}
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSub()})
 const ordered=()=>table().select().order('position').order('id')
 async function refresh(){try{paint(await query(ordered().eq('visible',true)))}catch{if(landing&&!lastMenu)landing.textContent='No se pudo cargar la página. Inténtalo de nuevo.'}}
 refresh()
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 window.addEventListener('focus',refresh)
 setInterval(()=>{if(!document.hidden)refresh()},60000)
 let items=[]
 const find=id=>items.find(x=>x.id===id)
 const tools=(name,action)=>btn(name,action,'menuTool')
 const parentOpts=(id,current)=>'<option value="">Menú principal</option>'+children(items,null).filter(x=>x.id!==id).map(x=>'<option value="'+x.id+'" '+(x.id===current?'selected':'')+'>Dentro de '+esc(x.label)+'</option>').join('')
 async function manage(){
  if(!me?.admin)return
  items=await query(ordered())
  paint(items)
  function row(r){
   const kids=children(items,r.id),group=children(items,r.parent),idx=group.indexOf(r)
   return '<div class="menuRow '+(r.parent?'childRow':'')+'" draggable="true" data-row="'+r.id+'"><div><b>⠿ &nbsp;'+esc(r.label)+'</b><br><small>'+
    (!r.visible?'Oculta':r.parent&&!find(r.parent)?.visible?'Grupo oculto':'Visible')+' · '+(r.slug?'Página':'Enlace')+'</small></div><div>'+
    (idx?tools('↑','menuUp '+r.id):'')+(idx<group.length-1?tools('↓','menuDown '+r.id):'')+
    tools('Editar','menuEdit '+r.id)+(r.id===1?'':tools(r.visible?'Ocultar':'Mostrar','menuToggle '+r.id)+(!kids.length?tools('Eliminar','menuDelete '+r.id):''))+'</div></div>'+kids.map(row).join('')
  }
  show('Gestión del menú','<div class="menuTools">'+btn('Nuevo enlace','menuEdit 0','primary')+btn('Nueva página','menuPage')+btn('Volver','admin')+'</div><p>Arrastra o usa las flechas para ordenar dentro de un nivel. Para crear un submenú, elige «Dentro de» al editar. Mueve los elementos hijos antes de eliminar un grupo.</p><div id="menuRows">'+children(items,null).map(row).join('')+'</div>')
  modal.classList.add('wide')
  let drag
  for(const el of $('menuRows').children){
   el.ondragstart=e=>{drag=Number(el.dataset.row);e.dataTransfer.setData('text/plain',String(drag))}
   el.ondragover=e=>{if(find(drag)?.parent===find(Number(el.dataset.row)).parent)e.preventDefault()}
   el.ondrop=e=>{e.preventDefault();move(drag,Number(el.dataset.row)).catch(err=>$('message').textContent=err.message)}
   el.ondragend=()=>{drag=null}
  }
 }
 async function move(id,dest){
  const a=find(id),b=find(dest)
  if(!a||!b||a===b||a.parent!==b.parent)return
  const group=children(items,a.parent),dir=group.indexOf(a)<group.indexOf(b)?1:-1
  const peer=group[group.indexOf(b)+dir]
  const position=peer?(peer.position+b.position)/2:b.position+10*dir
  await update(id,{position})
 }
 function step(id,dir){
  const a=find(id),group=children(items,a.parent)
  return move(id,group[group.indexOf(a)+dir]?.id)
 }
 async function update(id,d){
  await query(table().update(d).eq('id',id).select('id').single())
  await manage()
 }
 function edit(id,createPage=false){
  const r=find(id)||{},custom=createPage||!!r.slug
  const input=(key,label,max,required=false)=>'<label>'+label+'<input '+(required?'required':'')+' maxlength="'+max+'" name="'+key+'" value="'+esc(r[key])+'"></label>'
  const selectParent=id===1||id&&children(items,id).length?'':'<label>Ubicación<select name="parent">'+parentOpts(id,r.parent)+'</select></label>'
  const options=[['index.html','Inicio'],['html/servicios.html','Servicios'],['html/cursos.html','Cursos'],['html/lanzamientos.html','Próximos lanzamientos'],['html/clases.html','Recursos']]
  const source=options.some(([url])=>r.target===url)?r.target:''
  const target=id===1?'':'<label>Destino<select name="preset" id="menuPreset"><option value="">Enlace personalizado</option>'+options.map(([url,label])=>'<option value="'+url+'" '+(source===url?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label id="menuAddress">URL completa o ruta desde la raíz del sitio<input name="target" maxlength="1500" placeholder="https://…" value="'+esc(source?'':r.target)+'"></label>'
  const body=custom?input('slug','Dirección corta (ej. taller-digital)',75,true)+input('heading','Título de la página',130,true)+
   '<label>Contenido<textarea name="body" rows="7" required maxlength="20000">'+esc(r.body)+'</textarea></label>'+
   (r.photo?'<img style="max-width:180px" src="'+esc(imageURL(r.photo))+'" alt=""><label><span><input type="checkbox" name="removePhoto"> Retirar imagen</span></label>':'')+imageInput()+input('alt_text','Descripción de la imagen',180)+input('cta','Texto del botón',60)+input('cta_url','Destino del botón',1500)+input('seo_title','Título SEO',100)+input('seo_description','Descripción SEO',250):target
  show((id?'Editar ':'Crear ')+(custom?'página':'enlace'),form('<div id="menuFields">'+input('label','Nombre en el menú',55,true)+selectParent+body+(id===1?'':'<label><span><input type="checkbox" name="visible" '+(r.visible?'checked':'')+'> Publicar en el menú</span></label>')+'</div>','saveMenu '+id,'Guardar')+btn('Cancelar','manageMenu'))
  if($('menuPreset')){
   const select=$('menuPreset')
   select.onchange=()=>{$('menuAddress').hidden=!!select.value;$('menuAddress').style.display=select.value?'none':'grid'}
   select.onchange()
  }
 }
 async function save(id,d){
  if(!me?.admin)return
  const data={label:d.label.trim(),parent:Number(d.parent)||null,visible:id===1||!!d.visible}
  if(!data.label)throw Error('Escribe el nombre de la pestaña.')
  if(!id||find(id).parent!==data.parent)data.position=Math.max(0,...items.map(x=>x.position))+10
  if('slug' in d){
   for(const k of ['slug','heading','body','alt_text','cta','cta_url','seo_title','seo_description'])data[k]=d[k].trim()
   data.slug=data.slug.toLowerCase()
   if(!/^[a-z0-9][a-z0-9-]{0,74}$/.test(data.slug)||items.some(x=>x.slug===data.slug&&x.id!==id))throw Error('Usa una dirección única con letras sin tildes, números y guiones.')
   if(!data.heading||!data.body)throw Error('Completa el título y contenido.')
   if(!!data.cta!==!!data.cta_url)throw Error('Completa el texto y destino del botón o deja ambos vacíos.')
   if(data.cta_url)cleanLink(data.cta_url)
   if(d.removePhoto)data.photo=''
   if(d.cover?.size)data.photo=await uploadCover('servicios',d.cover)
  }else{
   data.target=id===1?'index.html':d.preset||d.target.trim()
   cleanLink(data.target)
  }
  if(id)return update(id,data)
  await query(table().insert(data))
  await manage()
 }
 Object.assign(actions,{manageMenu:manage,menuEdit:id=>edit(id),menuPage:()=>edit(0,true),saveMenu:save,
  menuToggle:id=>update(id,{visible:!find(id).visible}),menuUp:id=>step(id,-1),menuDown:id=>step(id,1),
  menuDelete:async id=>{
   const r=find(id)
   if(id===1||!r||children(items,id).length)return
   if(confirm(r.slug?'¿Eliminar definitivamente la página «'+r.label+'» con todo su contenido?':'¿Retirar «'+r.label+'» del menú? La página original seguirá disponible.')){
    await query(table().delete().eq('id',id).select('id').single())
    await manage()
   }
  }
 })
})()

