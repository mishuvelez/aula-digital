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
async function downloadFile(x){
 const blob=await query(db.storage.from('materiales').download(x.path))
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=x.title+'.'+x.path.split('.').pop()
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

let users=[],files=[],lessons=[],events=[],section='',timer
const pages={
 resumen:['Resumen','layout-dashboard','General'],alumnos:['Alumnos','users'],pagos:['Pagos','wallet'],
 cursos:['Cursos','graduation-cap','Academia'],clases:['Clases y videos','play-circle'],documentos:['Documentos','files'],
 servicios:['Servicios','briefcase','Sitio web'],menu:['Menú y páginas','panel-top'],historial:['Historial','history','Sistema'],cuenta:['Mi cuenta','settings']
}
const icon=n=>'<i data-lucide="'+n+'"></i>'
const action=(text,key,style='')=>btn(text,key,style)
const link=(name,key)=>'<a class="action" href="#'+key+'">'+name+'</a>'
const money=x=>Number(x).toLocaleString('es-EC',{style:'currency',currency:'USD'})
const status=(text,ok=true)=>'<span class="status '+(ok?'':'wait')+'">'+text+'</span>'
const courseName=id=>esc(courses.find(c=>c.id===id)?.title||'Curso')
const studentName=id=>esc(users.find(x=>x.id===id)?.email||'Cuenta')
const date=t=>new Date(t).toLocaleString('es-EC',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Guayaquil'})
const row=(title,desc='',end='')=>'<div class="item" data-filter><div><b>'+title+'</b><p>'+desc+'</p></div><div class="actions">'+end+'</div></div>'
const box=(title,html,more='')=>'<div class="box"><div class="bar"><h2>'+title+'</h2>'+more+'</div>'+html+'</div>'
const empty=msg=>'<p>'+msg+'</p>'
const heading=(title,desc='',buttons='')=>'<div class="heading"><div><span class="eyebrow">Mishel Velez</span><h1>'+title+'</h1><p>'+desc+'</p></div><div class="actions">'+buttons+'</div></div>'
const findBox='<input id="searchAdmin" type="search" aria-label="Buscar" placeholder="Buscar en esta sección…">'
const selectCourse=id=>'<label>Curso<select required name="course"><option value="">Selecciona un curso</option>'+courses.map(c=>'<option value="'+c.id+'" '+(c.id===id?'selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label>'
function toast(m){$('notice').textContent=m;$('notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,4600)}
async function all(name,sort='id'){
 const list=[]
 for(let i=0;;i+=500){
  const batch=await query(db.from(name).select().order(sort).range(i,i+499))
  list.push(...batch)
  if(batch.length<500)return list
 }
}
function buildAccess(){
 const root=$('gate').firstElementChild
 const waves=Array.from({length:30},(_,i)=>'<path d="M-30 '+(360+i*6)+' Q130 '+(590+i*6)+' 266 '+(415+i*4)+' T485 '+(280+i*11)+'"/>').join('')
 const top=Array.from({length:16},(_,i)=>'<path d="M'+(68+i*13)+' -30 Q315 '+(24+i*6)+' 450 '+(186-i*7)+'"/>').join('')
 const mark=root.querySelector('img'),state=$('state')
 root.innerHTML='<div class="identity"><svg aria-hidden="true" viewBox="0 0 420 550" preserveAspectRatio="none" fill="none"><g stroke="#e1c893" opacity=".46">'+waves+'</g><g stroke="#d9ebcf" opacity=".19">'+top+'</g></svg></div><div class="sign"><div class="tag">'+icon('shield-check')+' Acceso administrativo</div><h1>Iniciar sesión</h1><a href="../">'+icon('arrow-left')+' Volver al sitio</a></div>'
 root.querySelector('.identity').append(mark)
 root.querySelector('h1').after(state)
 window.lucide?.createIcons()
}
buildAccess()


function gate(msg,login=false){
 me=null;$('workspace').hidden=true;$('gate').hidden=false
 $('view').replaceChildren()
 if(modal.open)modal.close()
 $('state').classList.remove('error');$('state').textContent=msg
 $('gateForm')?.remove()
 $('state').insertAdjacentHTML('afterend',login?'<form id="gateForm" data-action="authenticate"><label>Correo electrónico<span class="control"><i data-lucide="mail"></i><input name="email" placeholder="nombre@correo.com" required type="email" autocomplete="username"></span></label><label for="adminPass">Contraseña<span class="control"><i data-lucide="lock"></i><input id="adminPass" placeholder="Tu contraseña" type="password" required name="password" autocomplete="current-password"><button id="togglePass" type="button" aria-label="Mostrar contraseña" class="reveal"><i data-lucide="eye"></i></button></span></label><button class="primary">Ingresar al panel <i data-lucide="arrow-right"></i></button></form>':'<div id="gateForm">'+btn('Cerrar sesión','out')+'</div>')
 window.lucide?.createIcons()
 if(login)$('togglePass').onclick=()=>{
  const pass=$('adminPass'),hidden=pass.type==='password'
  pass.type=hidden?'text':'password'
  $('togglePass').setAttribute('aria-label',hidden?'Ocultar contraseña':'Mostrar contraseña')
  $('togglePass').innerHTML=icon(hidden?'eye-off':'eye')
  window.lucide?.createIcons()
 }
}
async function admin(){
 const {data:{user}}=await db.auth.getUser()
 if(!user)return gate('Accede al panel de gestión de la academia.',true)
 const profile=await query(db.from('students').select().eq('id',user.id).maybeSingle())
 if(!profile?.admin||!profile.approved)return gate('Esta cuenta no tiene permisos de administración.')
 me=profile
 const result=await Promise.all(['courses','students','orders','lessons','course_files','services'].map(n=>all(n)).concat(query(db.from('admin_events').select().order('id',{ascending:false}).limit(100))))
 if(me?.id!==user.id)return
 ;[courses,users,orders,lessons,files,services,events]=result
 lessons.sort((a,b)=>a.sort_index-b.sort_index||a.id-b.id)
 orders.reverse()
 if(modal.open)modal.close()
 $('gate').hidden=true;$('workspace').hidden=false
 renderAdmin()
}
function drawer(open){document.body.classList.toggle('open',open);$('toggle').setAttribute('aria-expanded',String(open))}
$('toggle').onclick=()=>drawer(true)
$('shade').onclick=()=>drawer(false)
$('side').onclick=()=>drawer(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape')drawer(false)})
window.onhashchange=()=>{if(me?.admin){if(modal.open)modal.close();renderAdmin();window.scrollTo(0,0)}}
function renderAdmin(){
 const key=location.hash.slice(1).split('/')[0]
 section=Object.hasOwn(pages,key)?key:'resumen'
 document.title=pages[section][0]+' · Administración'
 $('where').textContent=pages[section][0]
 $('sections').innerHTML=Object.entries(pages).map(([k,[label,ic,g]])=>(g?'<small>'+g+'</small>':'')+'<a href="#'+k+'" '+(k===section?'aria-current="page"':'')+'>'+icon(ic)+label+'</a>').join('')
 const students=users.filter(u=>!u.admin),pending=orders.filter(o=>!o.paid),paid=orders.filter(o=>o.paid),waiting=students.filter(u=>!u.approved)
 const lessonCount=n=>n+(n===1?' clase':' clases')
 const stats=[['Alumnos',students.length,'users','alumnos',waiting.length+' sin acceso'],['Cursos publicados',courses.filter(c=>c.published).length,'book-open','cursos',lessonCount(lessons.length)],['Matrículas pagadas',paid.length,'graduation-cap','pagos',pending.length+' por revisar'],['Cobros registrados',money(paid.reduce((n,o)=>n+Number(o.confirmed_amount||0),0)),'wallet','pagos',paid.some(o=>o.confirmed_amount==null)?'Excluye pagos sin importe':'Importes confirmados']]
 const material=lessonCount(lessons.length)+' · '+files.length+' documentos'
 const courseRow=c=>row('<div class="cover"><span class="symbol">'+icon('book-open')+'</span>'+esc(c.title)+'</div>',money(c.price)+' · '+lessonCount(lessons.filter(l=>l.course===c.id).length),status(!c.published?'Borrador':c.payment?'En venta':'Próximamente',c.published&&c.payment)+link('Gestionar','clases/'+c.id))
 const evNames={students:'Alumnos',lessons:'Clases',courses:'Cursos',course_files:'Documentos',services:'Servicios',orders:'Pagos',site_menu:'Menú'}
 const logRow=e=>row(evNames[e.entity]+' · '+({INSERT:'Alta',UPDATE:'Actualización',DELETE:'Eliminación'})[e.operation]+' #'+esc(e.record_id),studentName(e.actor),date(e.occurred_at))
 const filterId=Number(location.hash.split('/')[1])
 let html=''
 switch(section){
 case 'resumen':
 html=heading('Resumen general',new Date().toLocaleDateString('es-EC',{dateStyle:'full',timeZone:'America/Guayaquil'}),action('+ Nuevo curso','edit 0','primary'))+
 '<div class="tiles">'+stats.map(([name,n,ic,k,note])=>'<a class="tile" href="#'+k+'"><div class="bar"><span>'+name+'</span>'+icon(ic)+'</div><strong>'+n+'</strong><small>'+note+'</small></a>').join('')+'</div>'+
 '<div class="pair">'+box('Tus cursos',courses.slice(0,5).map(courseRow).join('')||empty('Crea tu primer curso.'),'<a href="#cursos">Ver todos →</a>')+
 box('Por revisar',row('Cuentas sin acceso','Pendientes o suspendidas',link(waiting.length+' →','alumnos'))+row('Referencias de pago','Validación manual',link(pending.length+' →','pagos'))+row('Cursos sin clases',material,link(courses.filter(c=>!lessons.some(l=>l.course===c.id)).length+' →','clases'))+'<div class="bar" style="margin-top:26px"><h2>Accesos rápidos</h2></div><div class="actions">'+link('Subir videos','clases')+link('Documentos','documentos')+link('Editar menú','menu')+'</div>')+'</div>'+
 box('Actividad reciente',events.slice(0,4).map(logRow).join('')||empty('Aquí aparecerán los próximos cambios del equipo.'),'<a href="#historial">Historial →</a>')
 break
 case 'alumnos':
 html=heading('Alumnos','Cuentas con correo confirmado. Las suspendidas también aparecen sin acceso.',findBox)+box('Acceso a la academia',students.sort((a,b)=>Number(a.approved)-Number(b.approved)).map(u=>row(esc(u.email),paid.filter(o=>o.student===u.id).length+' matrículas pagadas',status(u.approved?'Aprobada':'Sin acceso',u.approved)+action(u.approved?'Suspender':'Aprobar',(u.approved?'block ':'approve ')+u.id,u.approved?'':'primary'))).join('')||empty('Todavía no hay alumnos verificados.'))
 break
 case 'pagos':
 html=heading('Pagos','Comprueba el ingreso en el banco antes de habilitar el curso.',findBox)+box('Referencias pendientes',pending.map(o=>row(studentName(o.student),courseName(o.course)+' · '+date(o.created)+'<br>Referencia: '+esc(o.reference),action('Rechazar','reject '+o.id)+action('Revisar pago','pay '+o.id,'primary'))).join('')||empty('No hay referencias pendientes.'))+'<br>'+box('Matrículas confirmadas',paid.map(o=>row(studentName(o.student),courseName(o.course)+' · '+esc(o.reference)+' · '+date(o.confirmed_at||o.created),status(o.confirmed_amount?money(o.confirmed_amount):'Sin importe histórico'))).join('')||empty('Aún no hay pagos confirmados.'))
 break
 case 'cursos':case 'servicios':{
 const isCourse=section==='cursos',source=isCourse?courses:services,cmd=isCourse?'edit ':'service '
 html=heading(pages[section][0],source.length+' registros',action(isCourse?'+ Nuevo curso':'+ Nuevo servicio',cmd+'0','primary'))+
 '<div class="cards">'+source.map(c=>'<div class="card">'+(c.image_path?'<img alt="" src="'+esc(imageURL(c.image_path))+'">':'')+'<div class="bar">'+status(c.published?'Publicado':'Borrador',c.published)+(isCourse?'<b>'+money(c.price)+'</b>':'')+'</div><h2>'+esc(c.title)+'</h2><p>'+esc(isCourse?c.description:serviceCopy(c))+'</p><div class="actions">'+action('Editar',cmd+c.id,'primary')+(isCourse?link('Clases','clases/'+c.id)+link('Material','documentos/'+c.id):'')+'</div></div>').join('')+'</div>'
 break}
 case 'documentos':case 'clases':{
 const docs=section==='documentos',list=docs?files:lessons
 html=heading(pages[section][0],docs?'Archivos privados para alumnos aprobados con matrícula pagada.':'Organiza el contenido de cada curso.',filterId?link('Todos los cursos',section):findBox)
 for(const c of courses.filter(c=>!filterId||c.id===filterId)){
 const rows=list.filter(x=>x.course===c.id)
 html+=box(esc(c.title),rows.map((x,i)=>row((docs?'':(i+1)+'. ')+esc(x.title),docs?date(x.created_at):esc(x.summary),docs?action('Descargar','file '+x.id)+action('Retirar','removeFile '+x.id):action('Ver','preview '+x.id)+action('Editar','lesson '+x.id))).join('')||empty(docs?'Sin documentos.':'Sin clases.'),'<div class="actions">'+(docs?action('+ Documento','doc '+c.id,'primary'):action('YouTube','youtube '+c.id)+action('+ Subir video','add '+c.id,'primary'))+'</div>')+'<br>'
 }
 break}
 case 'menu':html=heading('Menú y páginas','Organiza las pestañas, los submenús y el contenido de las páginas nuevas.')+'<div class="box" id="editorMenu">Cargando menú…</div>';break
 case 'historial':html=heading('Historial','Últimos 100 cambios administrativos registrados. Hora de Ecuador.',findBox+(events.length?btn('Eliminar historial','clearHistory'):''))+box('Actividad del equipo',events.map(logRow).join('')||empty('Aún no hay movimientos.'));break
 case 'cuenta':html=heading('Mi cuenta')+box('Acceso',row(esc(me.email),'Administración',action('Cambiar contraseña','changeKey','primary')));break
 }
 $('view').innerHTML=html
 if(section==='menu')actions.manageMenu().catch(e=>toast(e.message))
 window.lucide?.createIcons()
 if($('searchAdmin'))$('searchAdmin').oninput=e=>document.querySelectorAll('[data-filter]').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim()))
}


async function approve(id,approved){await query(db.from('students').update({approved}).eq('id',id));await admin()}
const actions={
clearHistory:async()=>{
  if(!me?.admin||!events.length)return
  const limit=events[0].id
  const {count,error}=await db.from('admin_events').select('id',{count:'exact',head:true}).lte('id',limit)
  if(error)throw error
  if(!count){await admin();return}
  show('¿Eliminar el historial?', '<p>Se eliminarán permanentemente <strong>'+count+' registros</strong> de actividad del equipo, incluidos los que no aparecen en pantalla o en la búsqueda. También desaparecerán del resumen.</p><p style="margin-top:14px">Se conservarán las cuentas, los cursos, los pagos y los archivos. Esta acción no se puede deshacer.</p>'+form('<label>Escribe ELIMINAR para confirmar<input name="confirmation" required autocomplete="off" pattern="ELIMINAR" placeholder="ELIMINAR"></label>','eraseHistory '+limit,'Eliminar definitivamente')+btn('Cancelar','cancelHistory'))
  const submit=panel.querySelector('button.primary')
  submit.style.background='#91372c'
  panel.querySelector('form').dataset.expected=String(count)
  panel.querySelector('input').focus()
 },
 cancelHistory:()=>modal.close(),
 eraseHistory:async(limit,d,t)=>{
  if(!me?.admin||d.confirmation!=='ELIMINAR'||!Number.isSafeInteger(limit))throw Error('Verifica la confirmación.')
  const removed=await query(db.rpc('clear_admin_history',{through_id:limit,expected_count:Number(t.dataset.expected)}))
  modal.close()
  await admin()
  toast('Historial eliminado · '+removed+' registros')
 },

 authenticate:async(_,d)=>{
  const {error}=await db.auth.signInWithPassword(d)
  if(error){$('state').classList.add('error');$('state').textContent='Verifica tu correo y contraseña.';return}
  await admin()
 },
 sync:async()=>{await admin();toast('Datos actualizados')},
 admin,
 out:async()=>{await query(db.auth.signOut({scope:'local'}));location.replace('../')},
 approve:id=>approve(id,true),block:id=>{if(confirm('¿Suspender el acceso de este alumno?'))return approve(id,false)},
 pay:id=>{
  const o=orders.find(o=>o.id===id)
  show('Confirmar pago','<p>'+studentName(o.student)+' · '+courseName(o.course)+'</p><p>Referencia: '+esc(o.reference)+'</p>'+form(field('amount','Importe recibido en USD','number',courses.find(c=>c.id===o.course).price)+'<label><span><input required type="checkbox"> Comprobé el ingreso en el banco.</span></label>','confirmPay '+id,'Confirmar y habilitar curso'))
 },
 confirmPay:async(id,d)=>{await query(db.from('orders').update({paid:true,confirmed_at:new Date().toISOString(),confirmed_amount:Number(d.amount)}).eq('id',id).eq('paid',false).select('id').single());await admin()},
 doc:course=>show('Subir documento',form(selectCourse(course)+field('title','Nombre del recurso')+'<label>PDF, DOCX, XLSX o PPTX · hasta 20 MB<input type="file" name="doc" required accept=".pdf,.docx,.xlsx,.pptx"></label>','storeFile','Guardar documento')),
 storeFile:async(_,d)=>{
  const f=d.doc,ext=f.name.split('.').pop().toLowerCase()
  if(!['docx','xlsx','pptx','pdf'].includes(ext)||!f.size||f.size>20000000)throw Error('Revisa el formato y el tamaño del archivo.')
  const path=d.course+'/'+crypto.randomUUID()+'.'+ext,bucket=db.storage.from('materiales')
  await query(bucket.upload(path,f))
  try{await query(db.from('course_files').insert({course:Number(d.course),title:d.title.trim(),path}))}catch(e){await bucket.remove([path]);throw e}
  await admin()
 },
 file:id=>downloadFile(files.find(x=>x.id===id)),
 removeFile:async id=>{
  const x=files.find(f=>f.id===id)
  if(!confirm('¿Eliminar el documento «'+x.title+'» de este curso?'))return
  await query(db.from('course_files').delete().eq('id',id).select('id').single())
  const {error}=await db.storage.from('materiales').remove([x.path])
  await admin()
  if(error)toast('Se retiró el acceso, pero el archivo sigue en Storage.')
 },
 lesson:id=>{
  const l=lessons.find(l=>l.id===id)
  show('Editar clase',form(field('title','Título','text',l.title)+'<label>Resumen<textarea required name="summary">'+esc(l.summary)+'</textarea></label><label>Orden · de menor a mayor<input type="number" required min="0" name="sort_index" value="'+l.sort_index+'"></label>','saveLesson '+id,'Guardar cambios'))
 },
 saveLesson:async(id,d)=>{await query(db.from('lessons').update({title:d.title.trim(),summary:d.summary.trim(),sort_index:Number(d.sort_index)}).eq('id',id));await admin()},
 preview:async id=>{
  const l=lessons.find(l=>l.id===id),yt=l.path.startsWith('youtube:')
  const src=yt?'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(l.path.slice(8)):(await query(db.storage.from('classes').createSignedUrl(l.path,3600))).signedUrl
  show(l.title,(yt?'<iframe allowfullscreen title="Clase" src="'+esc(src)+'"></iframe>':'<video controls src="'+esc(src)+'"></video>')+'<p>'+esc(l.summary)+'</p>')
 },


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
  
  await admin()
 },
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
 catch(e){if(modal.open)$('message').textContent=e.message;else toast(e.message)}
 finally{b.disabled=false}
}
document.onclick=e=>{const t=e.target.closest('button[data-action]');if(t)run(t)}
document.onsubmit=e=>{e.preventDefault();run(e.target,Object.fromEntries(new FormData(e.target)))}
;(()=>{
 const base=new URL('../',document.currentScript.src)
 const table=()=>db.from('site_menu')
 const cleanLink=value=>{
  if(!value.trim())throw Error('Escribe un enlace.')
  const u=new URL(value.trim(),base)
  if(!['https:',base.protocol].includes(u.protocol)||u.username||u.password||!['http:','https:'].includes(u.protocol))throw Error('Usa una dirección HTTPS válida.')
  return u.href
 }
 const children=(list,id)=>list.filter(x=>x.parent===id)
 const ordered=()=>table().select().order('position').order('id')
 let items=[]
 const find=id=>items.find(x=>x.id===id)
 const tools=(name,action)=>btn(name,action,'menuTool')
 const parentOpts=(id,current)=>'<option value="">Menú principal</option>'+children(items,null).filter(x=>x.id!==id).map(x=>'<option value="'+x.id+'" '+(x.id===current?'selected':'')+'>Dentro de '+esc(x.label)+'</option>').join('')
 async function manage(){
  if(!me?.admin)return
  items=await query(ordered())
  if(!$('editorMenu'))return; if(modal.open)modal.close()
  function row(r){
   const kids=children(items,r.id),group=children(items,r.parent),idx=group.indexOf(r)
   return '<div class="menuRow '+(r.parent?'childRow':'')+'" draggable="true" data-row="'+r.id+'"><div><b>⠿ &nbsp;'+esc(r.label)+'</b><br><small>'+
    (!r.visible?'Oculta':r.parent&&!find(r.parent)?.visible?'Grupo oculto':'Visible')+' · '+(r.slug?'Página':'Enlace')+'</small></div><div>'+
    (idx?tools('↑','menuUp '+r.id):'')+(idx<group.length-1?tools('↓','menuDown '+r.id):'')+
    tools('Editar','menuEdit '+r.id)+(r.id===1?'':tools(r.visible?'Ocultar':'Mostrar','menuToggle '+r.id)+(!kids.length?tools('Eliminar','menuDelete '+r.id):''))+'</div></div>'+kids.map(row).join('')
  }
  $('editorMenu').innerHTML=('<div class="menuTools">'+btn('Nuevo enlace','menuEdit 0','primary')+btn('Nueva página','menuPage')+'</div><p>Arrastra o usa las flechas para ordenar dentro de un nivel. Para crear un submenú, elige «Dentro de» al editar. Mueve los elementos hijos antes de eliminar un grupo.</p><div id="menuRows">'+children(items,null).map(row).join('')+'</div>')
  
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



db.auth.onAuthStateChange((event,session)=>{
 if(event==='SIGNED_OUT'||(me&&session&&session.user.id!==me.id))gate('Vuelve a iniciar sesión.',true)
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
admin().catch(e=>gate('No se pudo abrir el panel. '+e.message,true))
