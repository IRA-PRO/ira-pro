const $=s=>document.querySelector(s),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
let monthOnly=false,leads=[];
const menus={home:['◫','Dashboard'],list:['☷','Pelanggan'],due:['◷','Expired'],import:['⇩','Import Pro'],links:['☰','Lainnya']};
const site='https://surya-ira-surabaya.actualbench66.chatgpt.site/',signal='https://mapira.me/';
let token='',rows=[],route='home',current=null,dirty=false,query='',page=0,busy=false,timer,flash,results=[],areaKey=0,stamp=0;
const fields={id:'Customer ID',name:'Nama sesuai KTP',phone:'No Handphone',email:'Email',reg:'Register Date',exp:'Expired Date',brand:'CPE Brand',model:'Tipe Model CPE',sn:'S/N CPE',imei:'IMEI CPE',address:'Alamat Lengkap',rt:'RT',rw:'RW',kel:'Kelurahan',kec:'Kecamatan',zip:'Kode Pos',city:'Kota',province:'Provinsi',gps:'Latitude, Longitude',landmark:'Patokan Alamat',sales:'Nama Sales',cluster:'Nama Cluster',code:'Kode Cluster',status:'Status',plan:'Informasi Paket',payment:'Pembayaran',checkin:'Date & Time Check In',fuel:'Bensin Rp10.000 diterima tanggal',commission:'Komisi'};
const photos=['KTP','Foto Rumah','Hasil Cek Sinyal','Serah Terima CPE'];
const iso=s=>s?s.slice(4)+s.slice(2,4)+s.slice(0,2):'',fmt=s=>s?s.slice(0,2)+'/'+s.slice(2,4)+'/'+s.slice(4):'—';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format().replaceAll('-','');
const late=(x,t=today())=>x.exp&&iso(x.exp)<=t;
const rp=n=>'Rp'+n.toLocaleString('id-ID');
function warn(m){clearTimeout(flash);$('#toast').hidden=false;$('#toast').textContent=m;flash=setTimeout(()=>$('#toast').hidden=true,5500)}
let frame,shown=0,target=0;
function progress(n,msg){
  clearTimeout(timer);cancelAnimationFrame(frame);$('#meter').hidden=false;
  const bar=$('#bar'),label=$('#percent');
  if(!n){target=shown=0;bar.style.width='0%';label.textContent=msg+' · 0%';return}
  target=Math.max(n,target);
  const start=performance.now(),from=shown;
  function tick(t){
    const f=Math.min(1,Math.max(0,(t-start)/210));
    shown=from+(target-from)*(1-(1-f)**3);
    bar.style.width=shown+'%';
    label.textContent=(f===1?msg:target===100?'Menampilkan':msg)+' · '+Math.floor(shown)+'%';
    if(f<1)frame=requestAnimationFrame(tick);
    else if(target===100)timer=setTimeout(()=>$('#meter').hidden=true,260)
  }
  frame=requestAnimationFrame(tick)
}
async function run(msg,fn){
 if(busy)return;
 busy=true;progress(0,msg);$('#toast').hidden=true;
 try{await fn();progress(100,'Selesai')}
 catch(e){cancelAnimationFrame(frame);$('#meter').hidden=true;warn(e.message)}
 finally{busy=false}
}
async function api(action,params={}){
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API))throw Error('Isi URL Web App di config.js terlebih dahulu.');
 let json;
 try{
 const res=await fetch(API,{method:'POST',credentials:'omit',body:JSON.stringify({...params,action,token}),signal:AbortSignal.timeout(110000)});
 json=await res.json()
 }catch{throw Error('Respons belum diterima. Cek koneksi, URL /exec dan akses Anyone. Muat ulang sebelum mengulang penyimpanan.')}
 if(json.error?.startsWith('Sesi berakhir'))lockScreen();
 if(json.error)throw Error(json.error);
 return json.result
}
function btn(a,label,x='',cls=''){return `<button type="button" class="${cls}" data-a="${a}" data-x="${esc(x)}">${label}</button>`}
function link(url,label){return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`}
function wa(x,t){
 const n=x.phone.replace(/\D/g,'').replace(/^0/,'62').replace(/^8/,'628');
 if(!/^\d{9,15}$/.test(n))return '';
 const msg=late(x,t)?`Halo Bapak/Ibu ${x.name}, kami dari Internet Rakyat ingin mengingatkan bahwa masa aktif layanan dengan Customer ID ${x.id} berakhir pada ${fmt(x.exp)}. Untuk mengaktifkan kembali layanan internet, silakan lakukan pembayaran melalui aplikasi Internet Rakyat. Jika sudah membayar, mohon abaikan pesan ini. Terima kasih. — Bryan, IRA Surabaya`:`Halo Bapak/Ibu ${x.name}, saya Bryan dari Internet Rakyat Surabaya. Ada yang bisa kami bantu terkait layanan Anda?`;
 return link('https://wa.me/'+n+'?text='+encodeURIComponent(msg),late(x,t)?'Ingatkan WA':'WhatsApp')
}
function listHTML(){
 const t=today(),q=query.toLowerCase();
 results=rows.filter(x=>(!monthOnly||iso(x.reg).startsWith(t.slice(0,6)))&&(route!=='due'||late(x,t))&&(!q||[x.name,x.id,x.phone,x.kel].join(' ').toLowerCase().includes(q)));
 const max=Math.max(1,Math.ceil(results.length/25));page=Math.min(max-1,Math.max(0,page));
 return results.slice(page*25,page*25+25).map(x=>`<div class="row"><div class="grow">${esc(x.name)}<span>${esc(x.id)} · ${esc(x.phone)} · ${esc(x.kel)}</span></div><b class="tag ${late(x,t)?'late':''}">${late(x,t)?'Expired':'Berakhir'} ${fmt(x.exp)}</b>${wa(x,t)}${btn('edit','Edit',x.row)}${btn('pdf','PDF',x.row)}</div>`).join('')+(results.length?`<div class="tools">${page?btn('prev','←'):''} ${page+1} / ${max} · ${results.length} pelanggan ${page+1<max?btn('next','→'):''}</div>`:'<p class="muted">Belum ada pelanggan yang cocok.</p>')
}
function dashboard(){
 const t=today(),due=rows.filter(x=>late(x,t)).length,paid=rows.filter(x=>x.fuel).length;
 return `<div class="hero"><small>SURABAYA &nbsp; / &nbsp; TOTAL KOMISI</small><strong>${rp(rows.length*30000)}</strong>Bensin diterima &nbsp; ${rp(paid*10000)}</div><div class="stats">${btn('list','Pelanggan<strong>'+rows.length+'</strong>')}${btn('month','Daftar bulan ini<strong>'+rows.filter(x=>iso(x.reg).startsWith(t.slice(0,6))).length+'</strong>')}${btn('due','Expired<strong>'+due+'</strong>')}</div>`
}
function render(r,html){
 route=r;$('#title').textContent=menus[r]?.[1]||(current?.row?'Edit pelanggan':'Pelanggan baru');
 $('nav').innerHTML=Object.entries(menus).map(([k,[i,n]])=>btn(k,'<b>'+i+'</b>'+n,'',k===r?'active':'')).join('');
 $('#view').innerHTML=html;window.scrollTo(0,0);dirty=false
}
function navigate(r,push=true,data={}){
 if($('#report').childElementCount)$('#report').replaceChildren();
 progress(28,'Menyiapkan menu');
 if(push&&r!==route)history.pushState({r},'','#'+r);
 monthOnly=r==='month';if(monthOnly)r='list';route=r;current=null;query='';page=0;
 if(r!=='import')leads=[];
 if(r==='import')render(r,`<article><h2>Tempel chat WhatsApp</h2><p class="muted">Satu pelanggan per impor. Gunakan satu label dan nilai per baris. Data dari admin Surya juga bisa ditempel di sini.</p><textarea id="chat" rows="13" placeholder="Customer ID: ...&#10;Nama Customer: ...&#10;Phone Number: ..."></textarea><div class="tools">${btn('parse','Isi formulir →','','primary')}${link(site+'?admin=1','Admin Surya')}</div></article><article><h2>Pengajuan Surya</h2><p class="muted">Masuk sebagai pemilik di admin. Buka data admin lalu salin JSON ke kotak di atas. Hanya pengajuan pemasangan yang akan ditampilkan.</p>${link(site+'api?admin=1','Data admin')} ${btn('leads','Baca pengajuan')}<div id="leads"></div></article>`)
 else if(r==='links')render(r,`<article><h2>Layanan IRA</h2>${btn('promo','Ambil promo terbaru')} <output id="promo"></output><div class="tools">${link(signal,'Cek sinyal')}${link(site,'Profil Surya')}${link(site+'?admin=1','Admin Surya')}</div><p>Untuk memindahkan pengajuan, salin data dari admin ke Import Pro. Untuk cek sinyal, salin koordinat dari formulir lalu tempel di MapIRA.</p>${btn('import','Import Pro')} ${btn('logout','Keluar','','danger')}</article>`)
 else if(r==='form')form(data)
 else render(r,(r==='home'?dashboard():'')+`<article><h2>${r==='due'?'Perlu diingatkan':monthOnly?'Pendaftaran bulan ini':'Daftar pelanggan'}</h2><input id="search" placeholder="Cari nama, ID, HP atau kelurahan…"><div id="records">${listHTML()}</div></article>`);
 progress(85,'Menampilkan')
}
function dateValue(s){
 const months='januari februari maret april mei juni juli agustus september oktober november desember'.split(' ');
 const m=s.toLowerCase().match(/^(\d{1,2})[\s./-]+([a-z]+|\d{1,2})[\s./-]+(\d{4})/);
 return m?m[1].padStart(2,'0')+String(Number(m[2])||months.indexOf(m[2])+1).padStart(2,'0')+m[3]:s
}
function parseChat(s){
 let d={},last='';
 const aliases={...Object.fromEntries(Object.entries(fields).map(([k,v])=>[v.toLowerCase(),k])),'nama customer':'name','nama lengkap':'name','nama':'name','no whatsapp':'phone','whatsapp':'phone','phone number':'phone','brand cpe':'brand','sn cpe':'sn','lat & long':'gps','lat long':'gps','rt & rw':'pair','rt/rw':'pair','email aktif':'email'};
 for(const line of s.replace(/[\\*_]/g,m=>m==='_'?m:'').split(/\r?\n/)){
   const m=line.trim().replace(/^\[[^\]]+\]\s*[^:]+:\s*/,'').match(/^([^:]+):\s*(.*)$/);
   if(!m){if(last==='address'&&line.trim())d.address+=' '+line.trim();continue}
   const key=aliases[m[1].trim().toLowerCase()],v=m[2].trim();last=key;
   if(!key)continue;
   if(key==='pair')[d.rt,d.rw]=v.split(/\s*\/\s*/);
   else d[key]=['exp','reg'].includes(key)?dateValue(v):v
 }
 if(!Object.keys(d).length)throw Error('Tidak menemukan label yang sesuai.');
 const postal=d.address?.match(/\b60\d{3}\b/)?.[0];
 if(postal&&d.zip&&postal!==d.zip)d.note='Kode pos alamat '+postal+' berbeda dengan isian '+d.zip+'. Periksa sebelum menyimpan.';
 d.zip=d.zip||postal||'';
 const matches=area.filter(a=>(!d.zip||a[2]===d.zip)&&(!d.kel||a[0].toLowerCase()===d.kel.toLowerCase())&&(!d.kec||a[1].toLowerCase()===d.kec.toLowerCase()));
 if(matches.length===1)[d.kel,d.kec,d.zip]=matches[0];
 else if(d.zip||d.kec||d.kel)d.note=(d.note||'')+' Pilih wilayah melalui Cari wilayah.';
 return {data:d}
}
function form(rec){
 current=rec;
 const d={...rec.data,city:'Surabaya',province:'Jawa Timur',commission:'Rp30.000'};
 const groups={id:'01 · Identitas pelanggan',brand:'02 · Perangkat CPE',address:'03 · Lokasi pemasangan',sales:'04 · Detail penjualan',fuel:'05 · Internal · tidak masuk PDF'};
 let h='';
 for(const [k,label] of Object.entries(fields)){
   if(groups[k])h+=(h?'</div></article>':'')+'<article><h2>'+groups[k]+'</h2><div class="grid">';
   const dt=['reg','exp','fuel'].includes(k),local=['kel','kec','zip'].indexOf(k);
   h+=`<label class="${['address','gps'].includes(k)?'wide':''}">${label} ${['id','name'].includes(k)?'*':''}${local>=0?btn('pick','Cari',local):''}<input name="${k}" value="${esc(d[k])}" maxlength="${dt?8:k==='name'?120:k==='phone'?30:2000}" ${dt?'placeholder="DDMMYYYY" inputmode="numeric" pattern="[0-9]{8}"':k==='gps'?'placeholder="-7.2468,112.7741"':k==='email'?'type="email"':k==='phone'?'type="tel"':''} ${['city','province','commission','kel','kec','zip'].includes(k)?'readonly':''} ${['id','name'].includes(k)?'required':''}></label>`;
   if(k==='zip')h+=`<div class="wide">${btn('pick','Cari wilayah',0)} ${btn('clear','Kosongkan wilayah')}</div>`;
   if(k==='gps')h+=`<div class="wide">${btn('maps','Google Maps ↗')} ${btn('copy','Salin koordinat')} ${link(signal,'Cek sinyal')}</div>`;
 }
 h+='</div></article><article><h2>06 · Foto & dokumen</h2><div class="grid">'+photos.map((n,i)=>`<label>${n} ${rec.files?.[i]?'· tersimpan':''}<input type="file" accept="image/jpeg,image/png,image/webp" id="pic${i}"><img alt="" id="img${i}"></label>`).join('')+'</div>'+(rec.files?.some(Boolean)?btn('preview','Lihat foto tersimpan'):'')+'</article>';
 render('form',`<form id="customer"><div class="tools">${btn('back','← Kembali')}<span>* Wajib diisi · Tanggal DDMMYYYY</span></div><p class="danger">${esc(d.note)}</p>${h}<div class="tools"><button class="primary">Simpan</button>${rec.row?btn('pdf','PDF',rec.row)+btn('delete','Hapus','','danger'):''}</div></form>`)
}
const field=k=>$('#customer').elements.namedItem(k);
function showAreas(){
 const q=$('#lookup').value.toLowerCase().trim();
 $('#matches').innerHTML=area.map((a,i)=>({a,i})).filter(({a})=>a.join(' ').toLowerCase().includes(q)).sort((x,y)=>x.a[areaKey].localeCompare(y.a[areaKey],'id')).map(({a,i})=>btn('select',esc([a[areaKey],...a.filter((v,j)=>j!==areaKey)].join(' · ')),i)).join('')||'Tidak ditemukan';
}
function gps(){
 const s=field('gps').value.trim(),m=s.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
 if(!m||Math.abs(+m[1])>90||Math.abs(+m[2])>180)throw Error('Gunakan format -7.2468,112.7741');
 return m[1]+','+m[2]
}
async function compress(file){
 if(!file)return '';
 const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas');
 let scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height)),out;
 try{
 for(let j=0;j<8;j++){
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high';
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);out=canvas.toDataURL('image/jpeg',.88);
  if(out.length<=1450000&&out.startsWith('data:image/jpeg'))return out;
  scale*=.85
 }
 throw Error('Gagal mengompresi foto. Gunakan gambar lebih kecil.')
 }finally{bitmap.close()}
}
function ref(x){return {row:x.row,key:x.key,rev:x.rev}}
async function save(){
 const data=Object.fromEntries([...new FormData($('#customer'))].map(([k,v])=>[k,v.trim()]));
 if(data.gps)data.gps=gps();
 if((data.kel||data.kec||data.zip)&&!area.some(a=>a[0]===data.kel&&a[1]===data.kec&&a[2]===data.zip))throw Error('Pilih kombinasi wilayah yang benar atau kosongkan wilayah.');
 for(const s of [data.reg,data.exp,data.fuel])if(s){
  const dt=new Date(Date.UTC(+s.slice(4),+s.slice(2,4)-1,+s.slice(0,2)));
  if(isNaN(dt)||dt.toISOString().slice(0,10).replaceAll('-','')!==iso(s))throw Error('Tanggal tidak valid. Contoh 28122026.')
 }
 if(data.reg&&data.exp&&iso(data.exp)<iso(data.reg))throw Error('Expired Date mendahului Register Date.');
 if(rows.some(x=>x.id===data.id.toUpperCase()&&x.row!==current.row))throw Error('ID sudah ada. Gunakan Edit.');
 progress(15,'Data diperiksa');
 const images=[];
 for(let i=0;i<4;i++){images.push(await compress($('#pic'+i).files[0]));progress(25+10*i,'Foto diperiksa '+(i+1)+'/4')}
 const out=await api('save',{...ref(current),data,images});
 rows=[out.index,...rows.filter(x=>x.row!==out.index.row)];
 dirty=false;history.replaceState({r:'list'},'','#list');navigate('list',false);query=out.index.id;$('#search').value=query;$('#records').innerHTML=listHTML();$('#view').insertAdjacentHTML('afterbegin','<p>✓ Data tersimpan</p>')
}
async function pictures(rec){return rec.files.some(Boolean)?api('photos',ref(rec)):['','','','']}
async function pdf(x){
 if(dirty)throw Error('Simpan perubahan sebelum membuat PDF.');
 const rec=current?.row===x.row?current:await api('get',ref(x));
 progress(35,'Data laporan siap');
 const imgs=await pictures(rec),d=rec.data;
 progress(70,'Menyusun laporan');
 $('#report').innerHTML=`<h1>IRA PRO · Laporan pemasangan</h1><h2>${esc(d.name)} · ${esc(d.id)}</h2><div class="grid">${Object.entries(fields).filter(([k])=>!['fuel','commission'].includes(k)).map(([k,v])=>`<div><small>${v}</small>${esc(['reg','exp'].includes(k)?fmt(d[k]):d[k]||'—')}</div>`).join('')}</div><section><h1>IRA PRO · Dokumentasi</h1><div class="grid">${photos.map((n,i)=>`<div>${n}${imgs[i]?'<img src="'+imgs[i]+'">':' —'}</div>`).join('')}</div></section>`;
 await Promise.all([...document.querySelectorAll('#report img')].map(i=>i.decode()));
 progress(100,'Siap dicetak');window.print()
}
window.onafterprint=()=>$('#report').replaceChildren();
function abandon(){return !dirty||confirm('Tinggalkan perubahan yang belum disimpan?')}
async function load(){
 rows=(await api('list')).reverse();stamp=Date.now()
}
async function action(a,x){
 if((menus[a]||['new','edit','back','logout','refresh'].includes(a))&&!abandon())return;
 if(menus[a]||a==='month')return navigate(a);
 if(a==='promo'){
  const item=await api('promo');$('#promo').textContent=item.month+' · '+(item.title||'Belum ada promo');return
 }
 if(a==='leads'){
  let list;
  try{list=JSON.parse($('#chat').value).list}catch{}
  if(!Array.isArray(list))throw Error('Salin JSON lengkap dari Data admin dengan akun pemilik.');
  leads=list.filter(x=>x.kind==='Pemasangan');
  $('#chat').value='';
  $('#leads').innerHTML=leads.map((x,i)=>'<div class="row"><div class="grow">'+esc(x.name)+' · '+esc(x.wa)+'</div>'+btn('lead','Pilih',i)+'</div>').join('')||'Tidak ada pengajuan.';
  return
 }
 if(a==='lead'){
  const item=leads[+x],v=JSON.parse(item.body);
  const rec={data:{name:item.name,phone:item.wa,address:v.address,kel:v.village,kec:v.district,zip:v.postal,email:v.email,plan:v.offer,status:item.status,note:'Periksa wilayah dan masukkan Customer ID setelah registrasi.'}};
  navigate('form',true,rec);dirty=true;return
 }
 if(a==='back'){if(history.state?.from)return history.back();return navigate('list')}
 if(a==='logout'){dirty=false;$('#shell').hidden=true;try{await api('logout')}finally{token='';location.replace(location.pathname)}return}
 if(a==='refresh'){await load();if(!menus[route])history.replaceState({r:'list'},'','#list');return navigate(menus[route]?route:'list',false)}
 if(a==='new'||a==='edit'||a==='parse'){
  const from=route;
  const rec=a==='edit'?await api('get',ref(rows.find(o=>o.row===+x))):a==='parse'?parseChat($('#chat').value):{};
  navigate('form',true,rec);history.replaceState({r:'form',from:from!=='form'},'','#form');dirty=a==='parse';return
 }
 if(a==='delete'&&confirm('Hapus pelanggan ini? Arsip foto tetap di Drive.')){
  await api('delete',ref(current));rows=rows.filter(o=>o.row!==current.row);dirty=false;history.replaceState({r:'list'},'','#list');navigate('list',false)
 }
 if(a==='pdf')return pdf(rows.find(o=>o.row===+x));
 if(a==='prev'||a==='next'){page+=a==='next'?1:-1;$('#records').innerHTML=listHTML();$('#search').scrollIntoView()}
 if(a==='pick'){areaKey=+x;$('#lookup').value='';showAreas();$('#picker').showModal();$('#lookup').focus()}
 if(a==='close')$('#picker').close();
 if(a==='select'||a==='clear'){['kel','kec','zip'].forEach((k,i)=>field(k).value=a==='clear'?'':area[+x][i]);dirty=true;$('#picker').close()}
 if(a==='maps')window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(gps()),'_blank','noopener');
 if(a==='copy'){await navigator.clipboard.writeText(gps());warn('Koordinat disalin')}
 if(a==='preview'){
 const imgs=await pictures(current);
 imgs.forEach((v,i)=>{if(v&&!$('#pic'+i).files.length)$('#img'+i).src=v})
 }
}
document.onclick=e=>{const b=e.target.closest('[data-a]');if(b)run('Memproses',()=>action(b.dataset.a,b.dataset.x))};
document.oninput=e=>{
 const el=e.target;
 if(el.id==='lookup')showAreas();
 if(el.id==='search'){query=el.value;page=0;run('Mencari',()=>$('#records').innerHTML=listHTML())}
 if(el.closest('#customer')||el.id==='chat')dirty=true;
 if(el.type==='file'){const img=$('#img'+el.id.slice(-1));URL.revokeObjectURL(img.src);img.removeAttribute('src');if(el.files[0])img.src=URL.createObjectURL(el.files[0])}
};
let lockTimer,resume=false;
function lockScreen(){
 clearTimeout(lockTimer);resume=true;token='';
 $('#picker').close();$('#report').replaceChildren();$('#shell').hidden=true;$('#gate').hidden=false;
 $('#login output').textContent='Sesi berakhir. Masuk kembali untuk melanjutkan.';
}
document.onsubmit=e=>{
 e.preventDefault();
 if(e.target.matches('#customer'))return run('Menyimpan',async()=>{
 $('#shell').inert=true;try{await save()}finally{$('#shell').inert=false}
 });
 run('Masuk',async()=>{
 token=await api('login',Object.fromEntries(new FormData(e.target)));e.target.pin.value='';
 progress(45,'Sesi terverifikasi');await load();$('#gate').hidden=true;$('#shell').hidden=false;
 clearTimeout(lockTimer);lockTimer=setTimeout(lockScreen,14390000);
 $('#login output').textContent='';
 if(resume&&dirty){resume=false;warn('Periksa kembali lalu simpan.');return}
 resume=false;history.replaceState({r:'home'},'','#home');navigate('home',false)
 })
};
window.onpopstate=e=>{
 if(!token)return;
 if(busy||!abandon()){history.pushState({r:route},'','#'+route);return}
 run('Kembali',()=>navigate((menus[e.state?.r]||e.state?.r==='month')?e.state.r:'list',false))
};
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
setInterval(()=>{if(!busy&&$('#records')&&stamp&&today()!==lastDay){lastDay=today();$('#records').innerHTML=listHTML();if(route==='home')$('.stats').outerHTML=dashboard().split('</div>')[1]+'</div>'}},30000);
let lastDay=today();

if(typeof API==='string' && area.length===153){
  $('#login button').disabled=false;
  progress(100,'Siap');
}
