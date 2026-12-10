// Extractor SAP for Me · solo lectura · se ejecuta dentro de me.sap.com con la sesión activa.
// Deja el resultado en window.__SAP y el avance en window.__P. Tarda ~5-8 min (188 clientes, 6 llamadas en paralelo).
window.__P={phase:'init',done:0,total:0,err:[],t0:Date.now()};window.__SAP={};
(async()=>{
const E=encodeURIComponent,pad=id=>('0000000000'+id).slice(-10),S=window.__SAP,P=window.__P;
const DROP=new Set(['metricLink','fuzzySearchFilter','PreviewMaterialNames','@odata.etag']);
const clean=r=>{if(Array.isArray(r))return r.map(clean);if(r&&typeof r==='object'){const o={};for(const k in r){if(!DROP.has(k))o[k]=r[k]}return o}return r};
const get=async(p)=>{for(let i=0;i<3;i++){try{const r=await fetch('/backend/odata/'+p,{headers:{Accept:'application/json'}});
  if(r.status===200){const j=await r.json();return j.value!==undefined?clean(j.value):clean(j)}
  if(r.status<500&&r.status!==429){P.err.push([p.slice(0,120),r.status]);return null}}catch(e){}
  await new Promise(s=>setTimeout(s,500*(i+1)))}P.err.push([p.slice(0,120),'fail']);return null};
const pool=async(items,fn,n=6)=>{let i=0;const w=async()=>{while(i<items.length){const k=i++;try{await fn(items[k],k)}catch(e){P.err.push(['pool',String(e).slice(0,80)])}P.done++}};await Promise.all(Array.from({length:n},w))};
// ---- Paso 1: listas generales
P.phase='listas';
S.cloudList=await get('partner/CloudActiveSalesContracts?$orderby=customerName,nbrOfContracts&$skip=0&$top=1000');
S.onpremList=await get('partner/OnPremiseActiveSalesContracts?$orderby=customerName,nbrOfContracts&$skip=0&$top=1000');
S.cloudDet=await get('partner/CloudActiveSalesContractsDetails');
S.onpremDet=await get('partner/OnPremiseActiveSalesContractsDetails');
S.upcomingRenewals=await get('finance/UpcomingCloudRenewals');
S.renewalOpps=await get('partner/RenewalOpportunities?$top=1000');
S.maintenance=await get('finance/ISMaintenances?isPartnerInUrl=true');
S.billingVB=await get('finance/VBContracts?isPartnerInUrl=true');
S.billingProv=await get('finance/ProviderContracts?isPartnerInUrl=true');
S.onpremMaint=await get('finance/OnPremMaintenanceContracts?isPartnerInUrl=true');
S.overusagePublic=await get('partner/CrossCustomerPublicConsumptionOverusageMetrics?$top=1000');
S.overusagePrivate=await get('partner/CrossCustomerPrivateCloudConsumptionOverview?$top=1000');
S.cpea=await get('partner/CustomerCpeaKpiV2');
S.aiBilling=await get('finance/AIPUPMBillingPartner?isPartnerInUrl=true');
S.audits=await get('partner/CustomerUpcomingOnPremiseLicenseAuditsV2');
// ---- Paso 1b: por cliente
const ids=[...new Set([...(S.cloudList||[]),...(S.onpremList||[])].map(x=>x.ID))];
S.customers={};P.phase='clientes';P.total=ids.length;P.done=0;
await pool(ids,async id=>{
 const c={id,erp:pad(id)};const f=E(`erpAccount eq '${c.erp}' and accessType eq 'partner'`);
 c.header=await get(`partner/CustomerDetailsHeader(customerId='${id}')`);
 c.contracts=await get(`finance/ContractsRedesign?isPartnerInUrl=true&$filter=${E(`CustomerId eq '${id}'`)}`);
 c.consumption=await get(`licensecompliance/Consumptions?$orderby=ID&$filter=${f}&$skip=0&$top=500`);
 c.consMaterials=await get(`licensecompliance/ConsumptionMaterials?$orderby=ID&$filter=${f}&$skip=0&$top=1000`);
 c.consDetails=await get(`licensecompliancegevcentraldata/ConsumptionDetails?$filter=${f}`);
 c.licenses=await get(`finance/Licenses?hasCustomerHierarchy=false&isPartnerInUrl=true&language-iso=es-419&$filter=${E(`isOnPremise eq true and erpAccountId eq '${c.erp}'`)}`);
 c.orders=await get(`finance/Orders?hasCustomerHierarchy=false&isPartnerInUrl=true&$filter=${E(`containsOnPremise eq true and erpAccountId eq '${c.erp}'`)}`);
 c.privConsumption=await get(`licensecompliancegevcentraldata/PrivateCloudConsumptions?$filter=${f}`);
 S.customers[id]=c;
});
// ---- Paso 2: detalle de cada contrato
const seen=new Map();
for(const c of Object.values(S.customers))for(const r of (c.contracts||[])){const k=[r.SapID||r.InitialOrder,r.CMSCaseID,r.ContractEnd].join('|');if(!seen.has(k))seen.set(k,{cid:c.id,sapId:r.SapID||r.InitialOrder,cms:r.CMSCaseID,end:r.ContractEnd})}
const cts=[...seen.values()];S.contractDetail={};P.phase='contratos';P.total=cts.length;P.done=0;
const uniq=a=>a?[...new Map(a.map(o=>[JSON.stringify(o),o])).values()]:a;
await pool(cts,async x=>{
 const k=[x.sapId,x.cms,x.end].join('|');
 const comm=await get(`finance/CommercialDetails?sapId=${x.sapId}&isCCFlex=undefined&isPartnerInUrl=true&cmsCaseID=${x.cms}&contractEndDate=${x.end}`);
 const mats=await get(`finance/ContractCurrentMaterialsRedesign?sapID=${x.sapId}&isPartnerInUrl=true&cmsCaseID=${x.cms}&contractEndDate=${x.end}&isCCFlex=`);
 S.contractDetail[k]={cid:x.cid,sapId:x.sapId,cms:x.cms,end:x.end,commercial:uniq(comm),materials:mats};
});
// ---- Paso 2b: histórico mensual (12 meses) por métrica de consumo cloud
const mets=[];for(const c of Object.values(S.customers))for(const m of (c.consumption||[]))mets.push({cid:c.id,erp:c.erp,m:m.ID});
S.history={};P.phase='historial';P.total=mets.length;P.done=0;
await pool(mets,async x=>{
 const f=E(`metricId eq '${x.m}' and scale eq 'M' and datePeriod eq 12 and erpAccount eq '${x.erp}' and accessType eq 'partner'`);
 const h=await get(`licensecompliancegevcentraldata/LicensesCompHistoryCloud?$orderby=reportDate&$filter=${f}`);
 S.history[x.cid+'|'+x.m]=(h||[]).map(r=>[r.reportDate,r.measured,r.licensed]);
});
S.fecha=new Date().toISOString();P.phase='listo';
})();
