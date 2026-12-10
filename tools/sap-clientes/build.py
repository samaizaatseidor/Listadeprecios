import json,sys,re,collections
src,out=sys.argv[1],sys.argv[2]
d=json.load(open(src));C=d['customers']
def norm(s): return re.sub(r'[^a-z0-9]','',(s or '').lower())[:28]
hn=lambda s:None if s in(None,'','0000-00-00','1900-01-01') else s
seg={x['ID']:x.get('internalSalesSegmentationLabel') for x in d['cloudList']}
model={};areas={}
for x in d['cloudList']+d['onpremList']:
    model.setdefault(x['ID'],x.get('businessModel'));areas.setdefault(x['ID'],x.get('subSolutionAreas'))
byname={norm(c['header']['name']):c['id'] for c in C.values()}
cidn=lambda n:byname.get(norm(n))
cdet={x['contractId']:x for x in d['cloudDet']};odet={x['contractId']:x for x in d['onpremDet']}
# pedidos -> contrato on-prem
ord2init={};ord_by_cust=collections.defaultdict(list)
for c in C.values():
    for o in c['orders'] or []:
        ord2init[o['ID']]=o['initialOrder'];ord_by_cust[c['id']].append(o)
mant_by_init=collections.defaultdict(list);mant_cust=collections.defaultdict(list)
for m in d['maintenance']:
    mm=dict(id=m['ID'],pos=m.get('PosNr'),fin=m.get('MaintenanceEnd'),finProx=m.get('UpcomingOrderMaintenanceEnd'),fee=m.get('Fee'),feeProx=m.get('UpcomingOrderMaintenanceFee'),mon=m.get('Currency'),renov=m.get('RenewalType'),soporte=m.get('SupportModel'),po=m.get('PONumber'),estado=m.get('DatePeriod'),ini=ord2init.get(m['ID']))
    mant_cust[m['CustomerId']].append(mm)
ren_by=collections.defaultdict(list)
for r in d['renewalOpps']:
    ren_by[cidn(r['customerName']) or ('n:'+r['customerName'])].append(dict(opp=r['opportunityId'],orden=r['sapOrderId'],areas=r['solutionArea'],acv=r['upForRenewalAcv'],tipo=r['renewalType'],fecha=r['renewalDate'],prob=r['renewalProbability'],churn=r['churn'],estatus=r['renewalStatus'],mon=r['currency'],q=r['quarter'],riesgo=r.get('riskReasonDescription'),cliente=r['customerName']))
prox_by=collections.defaultdict(list)
for r in d['upcomingRenewals']: prox_by[r['CustomerId']].append(dict(sap=r['SapID'],cms=r['CMSCaseID'],tipo=r['RenewalType'],fin=r['ContractEndDate']))
aud_by={a['customerId']:dict(estatus=a.get('auditStatus'),medicion=a.get('measurementStatus'),lista=a.get('priceList'),vence=a.get('dueDate'),fin=a.get('completionDate'),sap=a.get('sapContactName')) for a in d['audits']}
ai_by={a['EndCustomerID']:dict(consumo=a['Consumption'],unidades=a['TotalAIUnits'],inicio=a['AIStartDate']) for a in d['aiBilling']}
cp_by={a['customerId']:dict(usado=a['percentageUsed'],total=a['totalCloudCredit'],restante=a['remainingCredits'],mon=a['currency']) for a in d['cpea']}
cust=[]
for id,c in C.items():
    h=c['header'];tipo={'Cloud':'Cloud','On-Premise':'On-Premise','Cloud / On-Premise':'Mixto'}.get(h['customerType'],h['customerType'])
    rows=c['contracts'] or [];bysap={}
    for r in rows: bysap.setdefault(r['SapID'] or r['InitialOrder'],[]).append(r)
    def detail(r):
        k='|'.join([r.get('SapID') or r.get('InitialOrder') or '',r.get('CMSCaseID') or '',r.get('ContractEnd') or ''])
        cd=d['contractDetail'].get(k,{});comm=(cd.get('commercial') or [{}])[0]
        mats=[[m['MaterialId'],m['MaterialName'],m.get('Quantity'),m.get('Unit'),m.get('AnnualFee'),m.get('ProductName'),m.get('SubSolutionName'),m.get('DatePeriod')] for m in (cd.get('materials') or [])]
        return comm,mats
    cts=[];used=set()
    for cid_,x in cdet.items():
        if x['customerId']!=id: continue
        rs=bysap.get(cid_,[]);r=rs[0] if rs else {};used.add(cid_)
        comm,mats=detail(r) if r else ({},[])
        cur=[m for m in mats if m[7] in('CURRENT',None)]
        cts.append(dict(k='Cloud',id=cid_,cms=x.get('cmsCaseId'),ini=hn(x.get('contractStartDate')),fin=hn(x.get('contractEndDate')),modelo=x.get('businessModel'),areas=x.get('subSolutionAreas'),
            renov=r.get('RenewalType'),mon=r.get('DocumentCurrency'),fact=comm.get('BillingInterval') or r.get('BillingIntervalText'),pago=comm.get('PaymentTerms'),opp=r.get('OpportunityId'),po=r.get('PONumber'),contact=r.get('SAPContactEmail'),
            mats=mats,fee=sum((m[4] or 0) for m in cur),seg=x.get('internalSalesSegmentationLabel')))
    ords=ord_by_cust.get(id,[]);lic_by_init=collections.defaultdict(list)
    lic=[[l['ID'],l['name'],l.get('quantity'),l.get('unit'),l.get('subSolutionName'),l.get('metricId'),l.get('productName'),l.get('orderId')] for l in (c['licenses'] or [])]
    for l in lic: lic_by_init[ord2init.get(l[7])].append(l)
    for cid_,x in odet.items():
        if x['customerId']!=id: continue
        cts.append(dict(k='On-Premise',id=cid_,ini=hn(x.get('contractStartDate')),fin=hn(x.get('contractEndDate')),modelo=x.get('businessModel'),areas=x.get('subSolutionAreas'),
            lic=lic_by_init.get(cid_,[]),mant=[m for m in mant_cust.get(id,[]) if m['ini']==cid_],pedidos=[o['ID'] for o in ords if o['initialOrder']==cid_]))
    otros=[]
    for r in rows:
        sid=r['SapID'] or r['InitialOrder']
        if sid in cdet: continue
        comm,mats=detail(r);cur=[m for m in mats if m[7] in('CURRENT',None)]
        otros.append(dict(id=sid,cms=r.get('CMSCaseID'),ini=hn(r.get('ContractStart')),fin=hn(r.get('ContractEnd')),estado=r.get('DatePeriodHeader'),modelo=r.get('DealModel'),renov=r.get('RenewalType'),mon=r.get('DocumentCurrency'),fact=comm.get('BillingInterval'),pago=comm.get('PaymentTerms'),mats=mats,fee=sum((m[4] or 0) for m in cur),sub=r.get('SubSolutionName')))
    mt=collections.defaultdict(list)
    for m in (c['consMaterials'] or []): mt[m['metricKey']].append([m['ID'],m['name']])
    tn=collections.defaultdict(list)
    for m in (c['consDetails'] or []): tn[m['metricKey']].append([m.get('tenantName') or m.get('tenantId'),m.get('consumed')])
    cons=[dict(id=m['ID'],nombre=m['name'],area=m.get('solutionAreaName'),compr=m.get('purchased'),cons=m.get('consumed'),pct=m.get('utilizationPercentage'),delta=m.get('consumptionDelta'),sobre=m.get('isOverConsumed'),upd=m.get('lastUpdate'),mats=mt.get(m['ID'],[]),tenants=tn.get(m['ID'],[]),hist=d['history'].get(id+'|'+m['ID'],[])) for m in (c['consumption'] or [])]
    priv=[dict(id=m['ID'],nombre=m['name'],unidad=m.get('unitCategory'),tipo=m.get('contractTypeName'),medido=m.get('measured'),compr=m.get('subscribed'),pct=m.get('utilizationPercentage'),fecha=m.get('measurementDate'),sobre=m.get('isOverConsumed'),orden=m.get('orderFormId')) for m in (c['privConsumption'] or [])]
    fact=[]
    for src_,tp in((d['billingVB'],'VB'),(d['billingProv'],'Prov')):
        for b in src_:
            if b['EndCustomer']==id: fact.append(dict(orden=b['OrderID'],mat=b.get('MaterialName'),qty=b.get('OrderQuantity'),fee=b.get('MaterialFee'),mon=b.get('Currency'),ini=b.get('BillingStartDate'),fin=b.get('BillingEndDate'),prox=b.get('EstimatedBillingDate'),int=b.get('BillingInterval'),estado=b.get('ActiveInactiveStatus'),po=b.get('PONumber'),finc=b.get('ContractEndDate'),tipo=tp))
    cust.append(dict(id=id,nombre=h['name'],tipo=tipo,ciudad=h.get('city'),pais=h.get('country'),seg=seg.get(id),modelo=model.get(id),areas=areas.get(id),contratos=cts,otros=otros,
        lic=lic,mant=mant_cust.get(id,[]),cons=cons,priv=priv,fact=fact,ren=ren_by.get(id,[]),prox=prox_by.get(id,[]),aud=aud_by.get(id),ai=ai_by.get(id),cpea=cp_by.get(id)))
sinc=[r for k,v in ren_by.items() if str(k).startswith('n:') for r in v]
json.dump(dict(fecha=d['fecha'],clientes=cust,renSinCliente=sinc),open(out,'w'),ensure_ascii=False,separators=(',',':'))
n=sum(len(c['contratos']) for c in cust);print('clientes',len(cust),'contratos',n,'cloud',sum(1 for c in cust for x in c['contratos'] if x['k']=='Cloud'),'onprem',sum(1 for c in cust for x in c['contratos'] if x['k']=='On-Premise'),'otros',sum(len(c['otros']) for c in cust),'sinc',len(sinc))
