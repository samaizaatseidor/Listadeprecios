/* Convierte la extracción cruda de SAP for Me (window.__SAP) en los datos compactos del tablero Clientes SAP.
   Misma lógica que tools/sap-clientes/build.py. Se usa en la página al importar. */
(function(root){
function construir(d){
  var C=d.customers;
  var norm=function(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,28)};
  var hn=function(s){return (s===null||s===undefined||s===''||s==='0000-00-00'||s==='1900-01-01')?null:s};
  var seg={},model={},areas={};
  (d.cloudList||[]).concat(d.onpremList||[]).forEach(function(x){
    if(x.internalSalesSegmentationLabel!==undefined&&(d.cloudList||[]).indexOf(x)>=0)seg[x.ID]=x.internalSalesSegmentationLabel;
    if(!(x.ID in model))model[x.ID]=x.businessModel;if(!(x.ID in areas))areas[x.ID]=x.subSolutionAreas});
  (d.cloudList||[]).forEach(function(x){seg[x.ID]=x.internalSalesSegmentationLabel});
  var byname={};Object.keys(C).forEach(function(k){byname[norm(C[k].header&&C[k].header.name)]=C[k].id});
  var cidn=function(n){return byname[norm(n)]};
  var cdet={},odet={};(d.cloudDet||[]).forEach(function(x){cdet[x.contractId]=x});(d.onpremDet||[]).forEach(function(x){odet[x.contractId]=x});
  var ord2init={},ordBy={};
  Object.keys(C).forEach(function(k){var c=C[k];(c.orders||[]).forEach(function(o){ord2init[o.ID]=o.initialOrder;(ordBy[c.id]=ordBy[c.id]||[]).push(o)})});
  var mantCust={};
  (d.maintenance||[]).forEach(function(m){(mantCust[m.CustomerId]=mantCust[m.CustomerId]||[]).push({id:m.ID,pos:m.PosNr,fin:m.MaintenanceEnd,finProx:m.UpcomingOrderMaintenanceEnd,fee:m.Fee,feeProx:m.UpcomingOrderMaintenanceFee,mon:m.Currency,renov:m.RenewalType,soporte:m.SupportModel,po:m.PONumber,estado:m.DatePeriod,ini:ord2init[m.ID]})});
  var renBy={};
  (d.renewalOpps||[]).forEach(function(r){var k=cidn(r.customerName)||('n:'+r.customerName);(renBy[k]=renBy[k]||[]).push({opp:r.opportunityId,orden:r.sapOrderId,areas:r.solutionArea,acv:r.upForRenewalAcv,tipo:r.renewalType,fecha:r.renewalDate,prob:r.renewalProbability,churn:r.churn,estatus:r.renewalStatus,mon:r.currency,q:r.quarter,riesgo:r.riskReasonDescription,cliente:r.customerName})});
  var proxBy={};(d.upcomingRenewals||[]).forEach(function(r){(proxBy[r.CustomerId]=proxBy[r.CustomerId]||[]).push({sap:r.SapID,cms:r.CMSCaseID,tipo:r.RenewalType,fin:r.ContractEndDate})});
  var audBy={};(d.audits||[]).forEach(function(a){audBy[a.customerId]={estatus:a.auditStatus,medicion:a.measurementStatus,lista:a.priceList,vence:a.dueDate,fin:a.completionDate,sap:a.sapContactName}});
  var aiBy={};(d.aiBilling||[]).forEach(function(a){aiBy[a.EndCustomerID]={consumo:a.Consumption,unidades:a.TotalAIUnits,inicio:a.AIStartDate}});
  var cpBy={};(d.cpea||[]).forEach(function(a){cpBy[a.customerId]={usado:a.percentageUsed,total:a.totalCloudCredit,restante:a.remainingCredits,mon:a.currency}});
  var tipoMap={'Cloud':'Cloud','On-Premise':'On-Premise','Cloud / On-Premise':'Mixto'};
  var cust=[];
  Object.keys(C).forEach(function(id){
    var c=C[id],h=c.header||{};id=c.id;
    var tipo=tipoMap[h.customerType]||h.customerType;
    var rows=c.contracts||[],bysap={};
    rows.forEach(function(r){var k=r.SapID||r.InitialOrder;(bysap[k]=bysap[k]||[]).push(r)});
    var detail=function(r){
      var k=[r.SapID||r.InitialOrder||'',r.CMSCaseID||'',r.ContractEnd||''].join('|');
      var cd=(d.contractDetail||{})[k]||{};var comm=(cd.commercial||[{}])[0]||{};
      var mats=(cd.materials||[]).map(function(m){return [m.MaterialId,m.MaterialName,m.Quantity,m.Unit,m.AnnualFee,m.ProductName,m.SubSolutionName,m.DatePeriod]});
      return [comm,mats]};
    var sumFee=function(mats){return mats.filter(function(m){return m[7]==='CURRENT'||m[7]==null}).reduce(function(a,m){return a+(m[4]||0)},0)};
    var cts=[];
    Object.keys(cdet).forEach(function(cid){var x=cdet[cid];if(x.customerId!==id)return;
      var rs=bysap[cid]||[],r=rs[0]||{},dm=rs.length?detail(r):[{},[]],comm=dm[0],mats=dm[1];
      cts.push({k:'Cloud',id:cid,cms:x.cmsCaseId,ini:hn(x.contractStartDate),fin:hn(x.contractEndDate),modelo:x.businessModel,areas:x.subSolutionAreas,renov:r.RenewalType,mon:r.DocumentCurrency,fact:comm.BillingInterval||r.BillingIntervalText,pago:comm.PaymentTerms,opp:r.OpportunityId,po:r.PONumber,contact:r.SAPContactEmail,mats:mats,fee:sumFee(mats),seg:x.internalSalesSegmentationLabel})});
    var ords=ordBy[id]||[],licBy={};
    var lic=(c.licenses||[]).map(function(l){return [l.ID,l.name,l.quantity,l.unit,l.subSolutionName,l.metricId,l.productName,l.orderId]});
    lic.forEach(function(l){var k=ord2init[l[7]];(licBy[k]=licBy[k]||[]).push(l)});
    Object.keys(odet).forEach(function(cid){var x=odet[cid];if(x.customerId!==id)return;
      cts.push({k:'On-Premise',id:cid,ini:hn(x.contractStartDate),fin:hn(x.contractEndDate),modelo:x.businessModel,areas:x.subSolutionAreas,lic:licBy[cid]||[],mant:(mantCust[id]||[]).filter(function(m){return m.ini===cid}),pedidos:ords.filter(function(o){return o.initialOrder===cid}).map(function(o){return o.ID})})});
    var otros=[];
    rows.forEach(function(r){var sid=r.SapID||r.InitialOrder;if(cdet[sid])return;
      var dm=detail(r),comm=dm[0],mats=dm[1];
      otros.push({id:sid,cms:r.CMSCaseID,ini:hn(r.ContractStart),fin:hn(r.ContractEnd),estado:r.DatePeriodHeader,modelo:r.DealModel,renov:r.RenewalType,mon:r.DocumentCurrency,fact:comm.BillingInterval,pago:comm.PaymentTerms,mats:mats,fee:sumFee(mats),sub:r.SubSolutionName})});
    var mt={},tn={};
    (c.consMaterials||[]).forEach(function(m){(mt[m.metricKey]=mt[m.metricKey]||[]).push([m.ID,m.name])});
    (c.consDetails||[]).forEach(function(m){(tn[m.metricKey]=tn[m.metricKey]||[]).push([m.tenantName||m.tenantId,m.consumed])});
    var cons=(c.consumption||[]).map(function(m){return {id:m.ID,nombre:m.name,area:m.solutionAreaName,compr:m.purchased,cons:m.consumed,pct:m.utilizationPercentage,delta:m.consumptionDelta,sobre:m.isOverConsumed,upd:m.lastUpdate,mats:mt[m.ID]||[],tenants:tn[m.ID]||[],hist:(d.history||{})[id+'|'+m.ID]||[]}});
    var priv=(c.privConsumption||[]).map(function(m){return {id:m.ID,nombre:m.name,unidad:m.unitCategory,tipo:m.contractTypeName,medido:m.measured,compr:m.subscribed,pct:m.utilizationPercentage,fecha:m.measurementDate,sobre:m.isOverConsumed,orden:m.orderFormId}});
    var fact=[];
    [[d.billingVB,'VB'],[d.billingProv,'Prov']].forEach(function(p){(p[0]||[]).forEach(function(b){if(b.EndCustomer!==id)return;
      fact.push({orden:b.OrderID,mat:b.MaterialName,qty:b.OrderQuantity,fee:b.MaterialFee,mon:b.Currency,ini:b.BillingStartDate,fin:b.BillingEndDate,prox:b.EstimatedBillingDate,int:b.BillingInterval,estado:b.ActiveInactiveStatus,po:b.PONumber,finc:b.ContractEndDate,tipo:p[1]})})});
    cust.push({id:id,nombre:h.name,tipo:tipo,ciudad:h.city,pais:h.country,seg:seg[id],modelo:model[id],areas:areas[id],contratos:cts,otros:otros,lic:lic,mant:mantCust[id]||[],cons:cons,priv:priv,fact:fact,ren:renBy[id]||[],prox:proxBy[id]||[],aud:audBy[id],ai:aiBy[id],cpea:cpBy[id]})});
  var sinc=[];Object.keys(renBy).forEach(function(k){if(String(k).indexOf('n:')===0)renBy[k].forEach(function(r){sinc.push(r)})});
  return {fecha:d.fecha||new Date().toISOString(),clientes:cust,renSinCliente:sinc};
}
root.construirClientesSap=construir;
if(typeof module!=='undefined')module.exports=construir;
})(typeof window!=='undefined'?window:globalThis);
