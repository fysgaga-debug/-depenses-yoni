/* Export local prive des donnees Dauphine vers Notre Maison FYS.
   Cette fonction ne transfere RIEN vers un serveur. */
(function(){
"use strict";
function $(s){return document.querySelector(s)}
function parseKey(k){try{let v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return {error:"Lecture impossible",key:k}}}
async function photos(){
 if(!("indexedDB" in window))return {entries:[],error:"IndexedDB indisponible"};
 return await new Promise(resolve=>{
  let req;
  try{req=indexedDB.open("depenses_yoni_media",1)}catch(e){resolve({entries:[],error:String(e)});return}
  req.onerror=()=>resolve({entries:[],error:"Impossible d'ouvrir la base des photos"});
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("photos"))req.result.createObjectStore("photos")};
  req.onsuccess=()=>{
   const db=req.result;
   if(!db.objectStoreNames.contains("photos")){db.close();resolve({entries:[]});return}
   const tx=db.transaction("photos","readonly"),store=tx.objectStore("photos");
   const q=store.openCursor(),entries=[];
   q.onsuccess=()=>{let c=q.result;if(c){entries.push({key:String(c.key),data:c.value});c.continue()}else{db.close();resolve({entries})}};
   q.onerror=()=>{db.close();resolve({entries,error:"Lecture partielle des photos"})};
  };
 });
}
function stamp(){let d=new Date();return d.toISOString().slice(0,19).replace(/:/g,"-")}
async function backup(){
 const btn=$("#fysBackupBtn"),status=$("#fysBackupStatus");
 btn.disabled=true;status.textContent="Préparation de la sauvegarde…";
 try{
  const keys=["dy_expenses","dd_expenses","dy_recurring","dy_messages","dy_photo_meta"];
  const v={format:"dauphine-fys-backup-v1",createdAt:new Date().toISOString(),origin:location.origin,
   browserKeys:Object.fromEntries(keys.map(k=>[k,parseKey(k)])),
   dailyPhotos:await photos()};
  const real=Array.isArray(v.browserKeys.dy_expenses)?v.browserKeys.dy_expenses:
      Array.isArray(v.browserKeys.dd_expenses)?v.browserKeys.dd_expenses:[];
  let realN=real.filter(e=>e.source!=="demo"&&!String(e.id||"").startsWith("demo")).length;
  if(!realN&&!v.dailyPhotos.entries.length&&!Array.isArray(v.browserKeys.dy_messages)){
    if(!confirm("Aucune depense reelle n'a ete trouvee sur ce navigateur. Telecharger tout de meme la sauvegarde ?")){status.textContent="Sauvegarde annulée";return}
  }
  const blob=new Blob([JSON.stringify(v)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="dauphine-sauvegarde-"+stamp()+".json";document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  status.textContent=realN+" dépense(s) non démo, "+v.dailyPhotos.entries.length+" photo(s) du jour. Fichier téléchargé. À conserver privé.";
 }catch(e){status.textContent="Échec : "+e.message}finally{btn.disabled=false}
}
function add(){
 if($("#fysExportPanel"))return;
 const panel=document.createElement("section");panel.id="fysExportPanel";
 panel.style.cssText="background:#eef6ff;border:2px solid #c5d8f4;border-radius:20px;padding:17px;margin:16px auto;max-width:760px;color:#213e68";
 panel.innerHTML='<div style="font-weight:800;font-size:17px">Transfert vers Notre Maison FYS</div>'+
 '<p style="font-size:13px;margin:7px 0">Sauvegarde les dépenses, tickets, messages et photos stockés sur CET appareil. Aucun envoi automatique. Fais une sauvegarde séparée depuis chaque téléphone.</p>'+
 '<button id="fysBackupBtn" type="button" style="border:0;border-radius:12px;padding:12px 17px;background:#215b95;color:white;font-size:15px;font-weight:700">Télécharger ma sauvegarde</button>'+
 '<div id="fysBackupStatus" style="font-size:12px;margin-top:8px"></div>';
 const main=document.querySelector("main");if(main)main.insertBefore(panel,main.firstChild);else document.body.prepend(panel);
 $("#fysBackupBtn").addEventListener("click",backup);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",add);else add();
})();