
let fotosBase64 = [];
let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = document.getElementById('btnInstall');
  btn.style.display = 'inline-block';
  btn.onclick = async () => {
    btn.style.display = 'none';
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
  };
});

function $(id){ return document.getElementById(id); }

function previewImgs(files){
  const cont = $('preview');
  cont.innerHTML = '';
  fotosBase64 = [];
  const readers = [];
  Array.from(files).forEach(file => {
    const reader = new FileReader();
    readers.push(new Promise(res => {
      reader.onload = () => {
        const src = reader.result;
        fotosBase64.push(src);
        const img = new Image();
        img.src = src;
        img.className = 'photo';
        cont.appendChild(img);
        res();
      };
    }));
    reader.readAsDataURL(file);
  });
  return Promise.all(readers);
}

$('fotos').addEventListener('change', (e) => {
  previewImgs(e.target.files);
});
$('btnClearFotos').addEventListener('click', () => {
  $('fotos').value = '';
  fotosBase64 = [];
  $('preview').innerHTML = '';
});

$('btnNuevo').addEventListener('click', () => {
  ['cliente','telefono','placas','modelo','anio','vin','km','fecha','notas'].forEach(id => $(id).value = '');
  document.querySelectorAll('.chk').forEach(c => c.checked = false);
  $('fotos').value = ''; fotosBase64 = []; $('preview').innerHTML = '';
});

$('btnGuardar').addEventListener('click', () => {
  const data = {
    cliente: $('cliente').value,
    telefono: $('telefono').value,
    placas: $('placas').value,
    modelo: $('modelo').value,
    anio: $('anio').value,
    vin: $('vin').value,
    km: $('km').value,
    fecha: $('fecha').value,
    checks: Array.from(document.querySelectorAll('.chk')).filter(c=>c.checked).map(c=>c.value),
    notas: $('notas').value,
    fotos: fotosBase64,
    ts: Date.now()
  };
  const id = `${data.placas || 'SINPLACAS'}-${data.ts}`;
  const all = JSON.parse(localStorage.getItem('registros') || '{}');
  all[id] = data;
  localStorage.setItem('registros', JSON.stringify(all));
  renderLista();
  alert('Registro guardado ✅');
});

function renderLista(){
  const all = JSON.parse(localStorage.getItem('registros') || '{}');
  const lista = $('lista');
  lista.innerHTML = '';
  const keys = Object.keys(all).sort((a,b)=> all[b].ts - all[a].ts);
  if(keys.length === 0){ lista.innerHTML = '<p class="small">Aún no hay registros.</p>'; return; }
  keys.forEach(k => {
    const r = all[k];
    const div = document.createElement('div');
    div.className = 'list-item';
    const left = document.createElement('div');
    left.innerHTML = `<strong>${r.placas || 'SIN PLACAS'}</strong><br>
      <span class="small">${r.modelo || ''} • ${r.anio || ''} • ${new Date(r.ts).toLocaleString()}</span>`;
    const right = document.createElement('div');
    const btnVer = document.createElement('button'); btnVer.className='ghost'; btnVer.textContent='Ver';
    const btnDel = document.createElement('button'); btnDel.className='ghost'; btnDel.textContent='Borrar';
    const btnShare = document.createElement('button'); btnShare.className='primary'; btnShare.textContent='Compartir';
    right.appendChild(btnVer); right.appendChild(btnShare); right.appendChild(btnDel);
    right.style.display='flex'; right.style.gap='8px';
    btnVer.onclick = () => loadRecord(r);
    btnDel.onclick = () => {
      if(confirm('¿Borrar este registro?')){
        delete all[k];
        localStorage.setItem('registros', JSON.stringify(all));
        renderLista();
      }
    };
    btnShare.onclick = async () => {
      const jsonStr = JSON.stringify(r, null, 2);
      const blob = new Blob([jsonStr], {type:'application/json'});
      const file = new File([blob], `${r.placas || 'registro'}.json`, {type:'application/json'});
      if (navigator.canShare && navigator.canShare({files:[file]})){
        await navigator.share({ files:[file], title:'Registro Taller', text:'Registro del vehículo' });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = file.name; a.click();
        setTimeout(()=>URL.revokeObjectURL(url), 1000);
      }
    };
    div.appendChild(left); div.appendChild(right);
    lista.appendChild(div);
  });
}
function loadRecord(r){
  $('cliente').value = r.cliente || '';
  $('telefono').value = r.telefono || '';
  $('placas').value = r.placas || '';
  $('modelo').value = r.modelo || '';
  $('anio').value = r.anio || '';
  $('vin').value = r.vin || '';
  $('km').value = r.km || '';
  $('fecha').value = r.fecha || '';
  $('notas').value = r.notas || '';
  document.querySelectorAll('.chk').forEach(c => c.checked = r.checks?.includes(c.value));
  fotosBase64 = r.fotos || [];
  const cont = $('preview'); cont.innerHTML='';
  fotosBase64.forEach(src => {
    const img = new Image(); img.src = src; img.className='photo'; cont.appendChild(img);
  });
  window.scrollTo({top:0, behavior:'smooth'});
}

$('btnExportAll').addEventListener('click', () => {
  const all = localStorage.getItem('registros') || '{}';
  const blob = new Blob([all], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'registros_taller.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
});

$('btnImport').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async () => {
  const file = $('importFile').files[0];
  if(!file) return;
  const text = await file.text();
  try{
    const imported = JSON.parse(text);
    localStorage.setItem('registros', JSON.stringify(imported));
    renderLista();
    alert('Importado ✅');
  }catch(e){
    alert('Archivo inválido');
  }
});

window.addEventListener('load', renderLista);
