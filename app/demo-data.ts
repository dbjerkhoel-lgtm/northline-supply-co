export type Category="Safety & PPE"|"Fasteners & Hardware"|"Packaging Supplies"|"Facility Maintenance"|"Tools & Accessories"|"Industrial Consumables";
export type Packaging={piecesPerBox:number;boxesPerPallet:number;piecesPerPallet:number};
export type Product={id:string;sku:string;name:string;category:Category;description:string;unit:"Each"|"Box"|"Case"|"Pack"|"Pallet";price:number;cost:number;availability:string;reorder:number;supplierId:string;storage:string;featured:boolean;status:"Published"|"Hidden"|"Archived";image:string;packaging:Packaging};
export type Location={id:string;warehouse:"Warehouse A"|"Warehouse B";zone:string;label:string;active:boolean;type:string;purpose:"Dedicated"|"General";assignedSku?:string;packaging?:"Each"|"Box"|"Case"|"Pack"|"Pallet";floorPositions:number;stackHeight:number;palletCapacity:number;operationalMin:number;maxQuantity:number;replenishment:string;route:string;locationKind:"Storage"|"Work"|"Trailer"};
export type InventoryBucket={sku:string;locationId:string;onHand:number;reserved:number;held:number;picked:number;inTransit:number;lastMovement:string};
export type Balance=InventoryBucket;
export type MovementAction="RECEIPT"|"PUTAWAY"|"FULL_LP_MOVE"|"PARTIAL_LP_MOVE"|"LP_CREATED"|"TRANSFER"|"PICK"|"ADJUSTMENT"|"RETURN"|"HOLD"|"RELEASE"|"CYCLE_COUNT"|"TRAILER_LOAD"|"TRAILER_DISPATCH"|"TRAILER_RECEIPT"|"TRAILER_CHECK_IN"|"TRAILER_RELEASE"|"ROUTE_PICK"|"ROUTE_DROP"|"ROUTE_RETURN"|"AUTHORIZED_OVERRIDE";
export type Movement={id:string;at:string;actor:string;sku:string;source:string;destination:string;quantity:number;unit:string;reason:string;reference:string;beforeSource:number;afterSource:number;beforeDestination:number;afterDestination:number;action:MovementAction;lpId?:string;token?:string;relatedRecord?:string};
export type LicensePlateStatus="Available"|"Held"|"Loaded"|"In transit"|"Received"|"Depleted";
export type LicensePlateEvent={transactionId:string;at:string;actor:string;action:MovementAction;source:string;destination:string;quantity:number;reason:string;reference:string};
export type LicensePlate={id:string;sku:string;originalQty:number;currentQty:number;packaging:"Each"|"Box"|"Case"|"Pack"|"Pallet";locationId:string;status:LicensePlateStatus;physicalState:string;sourceShipment:string;originReference:string;parentLpId?:string;createdAt:string;history:LicensePlateEvent[]};
export type TrailerHistoryEvent={at:string;actor:string;action:"CHECK_IN"|"MOVE"|"RELEASE";source:string;destination:string;status:string;dwellSeconds?:number;note:string};
export type Trailer={id:string;label:string;origin:"Warehouse A"|"Warehouse B";destination:"Warehouse A"|"Warehouse B";locationId:string;yardLocationId:string;shipmentRef:string;status:"Available"|"Checked in"|"At dock"|"Unloading"|"Loaded"|"In transit"|"Part received"|"Received";lpIds:string[];dispatchedAt?:string;receivedLpIds:string[];dockId?:string;arrivedAt?:string;checkedInBy?:string;releasedAt?:string;releasedBy?:string;nextDestination?:string;lastDwellSeconds?:number;history:TrailerHistoryEvent[]};
export type Dock={id:string;warehouse:"Warehouse A"|"Warehouse B";label:string;status:"Available"|"Occupied";trailerId?:string;lastChangedAt:string};
export type OrderStatus="Quote requested"|"Accepted"|"Allocated"|"Picking"|"Picked"|"Packed"|"Ready for dispatch"|"Dispatched"|"Shortage";
export type Order={id:string;customerId:string;customerName:string;email:string;createdAt:string;status:OrderStatus;lines:{sku:string;name:string;qty:number;unit:string;price:number;reserved:number;picked:number;salesQty?:number;salesUnit?:string}[];total:number;tracking:{at:string;label:string}[];packageId?:string;allocationPosted?:boolean};
export type PurchaseOrder={id:string;supplierId:string;status:"Open"|"Part received"|"Received"|"Draft";expectedAt:string;lines:{sku:string;expected:number;received:number;damaged:number}[];postedReceipts:string[];approved:boolean};
export type Task={id:string;type:string;title:string;status:"Open"|"In progress"|"Complete"|"Exception";priority:"Low"|"Normal"|"High"|"Critical";assignee:string;due:string;related:string;sku?:string;source?:string;destination?:string;qty?:number;lpId?:string;completedAt?:string};
export type ExceptionHistory={at:string;actor:string;action:string;note:string};
export type ExceptionItem={id:string;type:string;severity:"Low"|"Medium"|"High"|"Critical";status:"Open"|"Investigating"|"Escalated"|"Waiting on Supply"|"Resolved";owner:string;sku?:string;location?:string;relatedRecord?:string;nextAction?:string;notes:string;resolution?:string;resolvedAt?:string;createdAt?:string;history?:ExceptionHistory[]};
export type Audit={id:string;at:string;actor:string;area:string;action:string;record:string;detail:string};
export type TeamMember={id:string;name:string;role:"Owner"|"Warehouse Manager"|"Inventory Controller"|"Receiver"|"Picker/Packer"|"Viewer";status:"Active"|"Invited";permissions:Record<string,string[]>};
export type CycleCount={id:string;locationId:string;sku:string;expected:number;counted?:number;variance?:number;status:"Open"|"Recount"|"Pending approval"|"Approved"|"Resolved";assignee:string};
export type MaterialRoute={id:string;name:string;warehouse:"Warehouse A"|"Warehouse B";status:"Active"|"Paused";custodyLocation:string;stops:string[]};
export type ReplenishmentOrderStatus="Open"|"Assigned"|"Picking"|"In custody"|"Blocked"|"Completed"|"Cancelled";
export type ReplenishmentOrder={id:string;kind:"Standard"|"Hot Call";status:ReplenishmentOrderStatus;sku:string;sourceLocation:string;destinationLocation:string;requestedQty:number;pickedQty:number;droppedQty:number;routeId:string;priority:"Normal"|"High"|"Critical";createdAt:string;dueAt:string;requestedBy:string;assignedTo:string;reason:string;pickedBy?:string;pickedAt?:string;droppedBy?:string;droppedAt?:string;authorizedOverride?:{by:string;at:string;reason:string};cancelledBy?:string;cancelledAt?:string;cancellationReason?:string;completedAt?:string};
export type ConsumptionWindow={startHour:number;endHour:number;ratePcsPerHour:number};
export type MaterialPlan={id:string;sku:string;warehouse:"Warehouse A"|"Warehouse B";locationId:string;windows:ConsumptionWindow[];updatedAt:string;updatedBy:string;note?:string};
export type SupplierShipmentStatus="Planned"|"Scheduled"|"Preparing"|"Shipped"|"In transit"|"Arrived"|"Part received"|"Received"|"Delayed"|"Cancelled";
export type SupplierShipmentEvent={at:string;actor:string;status:SupplierShipmentStatus;note:string;previousEta?:string;nextEta?:string};
export type SupplierShipment={id:string;supplierId:string;origin:string;destination:"Warehouse A"|"Warehouse B";destinationLocation:string;status:SupplierShipmentStatus;scheduledAt:string;eta:string;arrivedAt?:string;receivedAt?:string;updatedAt:string;updatedBy:string;lines:{sku:string;quantity:number;receivedQty:number;lpIds:string[]}[];events:SupplierShipmentEvent[]};
export type CostSettings={standardFreight:number;expeditedFreight:number;downtimePerHour:number;detentionPerHour:number;storagePerPalletDay:number;damagePercent:number;roTargetMinutes:number;liveUnloadTargetMinutes:number;updatedAt:string;updatedBy:string};
export type CostEvent={id:string;category:"Standard freight"|"Expedited freight"|"Downtime"|"Damage"|"Detention"|"Write-off"|"Overflow"|"Other";record:string;description:string;amount:number;basis:"Actual recorded"|"Estimated exposure";at:string;actor:string};
export type DowntimeEvent={id:string;area:string;startAt:string;endAt?:string;reason:string;sku?:string;roId?:string;shipmentId?:string;reportedBy:string;costBasis:"Actual recorded"|"Estimated exposure";costOverride?:number};
export type ShiftPassdown={id:string;shift:string;createdAt:string;createdBy:string;status:"Draft"|"Reviewed";notes:string;followUpOwner:string;priority:"Normal"|"High"|"Critical";nextAction:string;attachmentName?:string;resolvedRecordIds:string[]};

const categorySeeds:Record<Category,{code:string;unit:Product["unit"];supplier:string;storage:string;items:string[]}>= {
 "Safety & PPE":{code:"PPE",unit:"Case",supplier:"SUP-01",storage:"Dry, ambient",items:["Nitrile Work Gloves — M","Nitrile Work Gloves — L","ANSI Safety Glasses","High-Visibility Vest — M","High-Visibility Vest — L","Foam Earplug Dispenser","N95 Dust Mask Pack","Hard Hat — White","Hard Hat — Yellow","Cut-Resistant Gloves","Face Shield Assembly","First Aid Refill Kit"]},
 "Fasteners & Hardware":{code:"FST",unit:"Box",supplier:"SUP-02",storage:"Dry, ambient",items:["Hex Bolt 1/4 × 2 in","Hex Bolt 3/8 × 3 in","Zinc Flat Washer 1/4 in","Zinc Lock Nut 3/8 in","Deck Screw #10 × 3 in","Concrete Anchor 3/8 in","Machine Screw #8 × 1 in","Hose Clamp 1–2 in","Cotter Pin Assortment","Cable Tie 8 in — Black","Threaded Rod 3/8 × 36 in","Wall Anchor Kit"]},
 "Packaging Supplies":{code:"PKG",unit:"Pack",supplier:"SUP-03",storage:"Dry; keep cartons flat",items:["Corrugated Carton 12 × 10 × 8","Corrugated Carton 18 × 14 × 12","Reinforced Carton 24 × 18 × 18","Kraft Packing Paper","Bubble Cushion Roll","Stretch Wrap 18 in","Clear Carton Tape 2 in","Filament Tape 1 in","Shipping Label 4 × 6","Packing Slip Envelope","Poly Mailer 12 × 15","Edge Protector 36 in"]},
 "Facility Maintenance":{code:"FAC",unit:"Case",supplier:"SUP-04",storage:"Ambient; chemicals segregated",items:["Industrial Hand Cleaner","Absorbent Shop Towel","Neutral Floor Cleaner","Heavy-Duty Degreaser","Trash Liner 33 gal","Trash Liner 55 gal","Microfiber Cloth Pack","Push Broom 24 in","Wet Mop Head","Safety Cone 28 in","LED Utility Bulb","Spill Absorbent Granules"]},
 "Tools & Accessories":{code:"TLS",unit:"Each",supplier:"SUP-05",storage:"Secure tool storage",items:["Tape Measure 25 ft","Utility Knife","Replacement Blade Pack","Combination Wrench Set","Magnetic Bit Set","Dead Blow Hammer","Locking Pliers 10 in","Adjustable Wrench 12 in","Step Drill Bit Set","Inspection Flashlight","Caulk Gun","Digital Multimeter"]},
 "Industrial Consumables":{code:"CON",unit:"Case",supplier:"SUP-06",storage:"Ambient; segregate aerosols",items:["Penetrating Lubricant","White Lithium Grease","Silicone Sealant — Clear","Blue Threadlocker","Anti-Seize Compound","Electrical Contact Cleaner","Cutting Fluid","Shop Marking Paint — Yellow","Duct Tape — Silver","Abrasive Disc 4.5 in","Wire Wheel 3 in","Disposable Shop Rag"]},
};

export const suppliers=[
 {id:"SUP-01",name:"Granite Ridge Safety",lead:5,terms:"Net 30"},{id:"SUP-02",name:"TrueSpan Hardware",lead:7,terms:"Net 30"},{id:"SUP-03",name:"Packline Materials",lead:4,terms:"Net 15"},{id:"SUP-04",name:"Civic Facility Supply",lead:6,terms:"Net 30"},{id:"SUP-05",name:"Westmark Tool Group",lead:9,terms:"Net 45"},{id:"SUP-06",name:"Meridian Industrial",lead:8,terms:"Net 30"},{id:"SUP-07",name:"North Coast Paper",lead:5,terms:"Net 30"},
];

export const products:Product[]=Object.entries(categorySeeds).flatMap(([category,seed],ci)=>seed.items.map((name,i)=>({
 id:`prod-${seed.code.toLowerCase()}-${String(i+1).padStart(2,"0")}`,sku:`NL-${seed.code}-${String(i+1).padStart(3,"0")}`,name,category:category as Category,
 description:`Commercial-grade ${name.toLowerCase()} selected for dependable day-to-day shop, field, and facility use.`,unit:seed.unit,
 price:Number((8.4+ci*4.25+i*2.15).toFixed(2)),cost:Number((5.1+ci*2.7+i*1.28).toFixed(2)),availability:"In stock",reorder:12+(i%4)*6,supplierId:seed.supplier,storage:seed.storage,featured:i<1,status:"Published",image:`${seed.code}-${(i%4)+1}`,
 packaging:{piecesPerBox:seed.unit==="Each"?1:12+(i%4)*6,boxesPerPallet:24+(i%3)*12,piecesPerPallet:(seed.unit==="Each"?1:12+(i%4)*6)*(24+(i%3)*12)}
})));

const piecesPerUnit=(product:Product)=>product.unit==="Each"?1:product.unit==="Pallet"?product.packaging.piecesPerPallet:product.packaging.piecesPerBox;
const toPieces=(sku:string,units:number)=>units*piecesPerUnit(products.find(product=>product.sku===sku)!);

for(const product of products) product.reorder=toPieces(product.sku,product.reorder);

const loc=(id:string,warehouse:Location["warehouse"],zone:string,label:string,type:string,active=true,purpose:Location["purpose"]="Dedicated",assignedSku?:string):Location=>{const product=products.find(p=>p.sku===assignedSku);const factor=product?piecesPerUnit(product):1;return {id,warehouse,zone,label,type,active,purpose,assignedSku,packaging:purpose==="Dedicated"?product?.unit:undefined,floorPositions:type==="Bulk"?6:type==="Trailer"?12:2,stackHeight:type==="Bulk"?3:type==="Trailer"?1:2,palletCapacity:type==="Bulk"?18:type==="Trailer"?12:4,operationalMin:purpose==="Dedicated"?12*factor:0,maxQuantity:purpose==="Dedicated"?(type==="Bulk"?864:type==="Pick face"?48:192)*factor:type==="Bulk"?24000:type==="Trailer"?16000:12000,replenishment:purpose==="Dedicated"?"Min/max from reserve":"By task or route",route:warehouse==="Warehouse A"?"A-PRIMARY":"B-SATELLITE",locationKind:type==="Trailer"?"Trailer":["Receiving","Hold","Staging","Packing","Dispatch","Route custody"].includes(type)?"Work":"Storage"};};
export const locations:Location[]=[
 loc("A-RECV-01","Warehouse A","Receiving Dock","Receiving lane 1","Receiving",true,"General"),loc("A-HOLD-01","Warehouse A","Quality Hold","Quality hold cage","Hold",true,"General"),
 ...["A","B","C"].flatMap((a,ai)=>[1,2,3].flatMap(r=>[1,2].map(l=>loc(`A-${a}${String(r).padStart(2,"0")}-R${String(r).padStart(2,"0")}-L0${l}`,"Warehouse A",`Aisle ${a}`,`Aisle ${a} · Bay ${r} · Level ${l}`,ai===2?"Reserve":"Pick face",true,"Dedicated",products[(ai*6+(r-1)*2+l-1)%products.length].sku)))),
 loc("A-BULK-01","Warehouse A","Bulk Storage","Bulk pallet row 1","Bulk",true,"General"),loc("A-PICK-01","Warehouse A","Picking Area","Pick consolidation","Staging",true,"General"),loc("A-PACK-01","Warehouse A","Packing","Packing lane 1","Packing",true,"General"),loc("A-DISP-01","Warehouse A","Dispatch","Dispatch lane 1","Dispatch",true,"General"),
 loc("A-CUST-01","Warehouse A","Mobile Route","Route A custody cart","Route custody",true,"General"),
 loc("B-RECV-01","Warehouse B","Receiving","Receiving lane 1","Receiving",true,"General"),loc("B-STOR-01","Warehouse B","Storage","Storage row 1","Reserve",true,"General"),loc("B-STOR-02","Warehouse B","Storage","Storage row 2","Reserve",true,"General"),loc("B-STOR-03","Warehouse B","Storage","Storage row 3","Reserve",true,"General"),loc("B-DISP-01","Warehouse B","Dispatch","Dispatch lane 1","Dispatch",true,"General"),loc("B-INACTIVE-01","Warehouse B","Storage","Retired overflow cage","Reserve",false,"General"),
 loc("B-CUST-01","Warehouse B","Mobile Route","Route B custody cart","Route custody",true,"General"),
 loc("TRL-4407","Warehouse A","Mobile Inventory","Interwarehouse trailer 4407","Trailer",true,"General"),loc("TRL-4412","Warehouse B","Mobile Inventory","Regional trailer 4412","Trailer",true,"General"),
];

export const customers=["Caldera Mechanical","Oak & Wire Fabrication","Crestline Property Care","North Bay Repair","Tandem Buildworks","Fieldstone Maintenance","Redwood Mill Services","Atlas Commercial Interiors","Summit Pump & Valve","Harborline Contractors"].map((name,i)=>({id:`CUS-${101+i}`,name,email:`orders@${name.toLowerCase().replace(/[^a-z]+/g,"")}.example.test`,terms:i%3===0?"Net 30":"Quote"}));

const stamp=(h:number,m=0)=>`2026-10-09T${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:00.000Z`;
export const initialBalances:Balance[]=products.flatMap((p,i)=>{
 const primary=i<18?locations[2+i].id:i%2===0?"A-BULK-01":"B-STOR-0"+((i%3)+1);const qty=toPieces(p.sku,8+(i*7)%64);const rows=[{sku:p.sku,locationId:primary,onHand:qty,reserved:i%5===0?Math.min(toPieces(p.sku,4),qty):0,held:i%17===0?toPieces(p.sku,2):0,picked:0,inTransit:0,lastMovement:stamp(7+(i%9),i%60)}];
 if(i%6===0)rows.push({sku:p.sku,locationId:"B-STOR-0"+((i%3)+1),onHand:toPieces(p.sku,18+(i%22)),reserved:0,held:0,picked:0,inTransit:0,lastMovement:stamp(6+(i%8),15)});return rows;
});

export const initialMovements:Movement[]=products.slice(0,24).map((p,i)=>({id:`MV-26${String(780-i).padStart(4,"0")}`,at:stamp(7+(i%10),i*2),actor:i%3===0?"Maya Chen":"Jorge Ruiz",sku:p.sku,source:i%4===0?"A-RECV-01":"A-B01-R01-L01",destination:i%4===0?initialBalances.find(b=>b.sku===p.sku)!.locationId:"A-PICK-01",quantity:toPieces(p.sku,2+(i%8)),unit:"pcs",reason:i%4===0?"Putaway":"Pick",reference:i%4===0?`PO-260${31+i%3}`:`SO-26${120+i}`,beforeSource:toPieces(p.sku,30),afterSource:toPieces(p.sku,25),beforeDestination:toPieces(p.sku,12),afterDestination:toPieces(p.sku,17),action:i%4===0?"PUTAWAY":"PICK",relatedRecord:i%4===0?`PO-260${31+i%3}`:`SO-26${120+i}`}));

const lpSeed=(id:string,sku:string,qty:number,locationId:string,sourceShipment:string,status:LicensePlateStatus="Available"):LicensePlate=>({id,sku,originalQty:toPieces(sku,qty),currentQty:toPieces(sku,qty),packaging:products.find(p=>p.sku===sku)?.unit??"Case",locationId,status,physicalState:status==="In transit"?"On trailer":"Stored",sourceShipment,originReference:sourceShipment,createdAt:stamp(6,30),history:[]});
const pkgBucket=initialBalances.find(b=>b.sku==="NL-PKG-007")!;
export const initialLicensePlates:LicensePlate[]=[
 lpSeed("LP-A-260901","NL-PKG-007",4,pkgBucket.locationId,"PO-26037"),
 lpSeed("LP-A-260902","NL-PKG-007",3,pkgBucket.locationId,"PO-26037"),
 lpSeed("LP-A-260903","NL-PPE-002",6,initialBalances.find(b=>b.sku==="NL-PPE-002")!.locationId,"PO-26041"),
 lpSeed("LP-A-260904","NL-FST-005",8,initialBalances.find(b=>b.sku==="NL-FST-005")!.locationId,"PO-26035"),
 lpSeed("LP-A-260905","NL-CON-001",5,initialBalances.find(b=>b.sku==="NL-CON-001")!.locationId,"PO-26034"),
 lpSeed("LP-B-260412","NL-PKG-004",4,"TRL-4407","SH-260118","In transit"),
 lpSeed("LP-B-260413","NL-PPE-003",3,"TRL-4407","SH-260118","In transit"),
];

export const initialTrailers:Trailer[]=[
 {id:"TR-4407",label:"Trailer 4407",origin:"Warehouse B",destination:"Warehouse A",locationId:"TRL-4407",yardLocationId:"IN-TRANSIT:Warehouse A",shipmentRef:"SH-260118",status:"In transit",lpIds:["LP-B-260412","LP-B-260413"],dispatchedAt:stamp(8,40),receivedLpIds:[],history:[{at:stamp(8,40),actor:"Rina Patel",action:"MOVE",source:"B-DISP-01",destination:"IN-TRANSIT:Warehouse A",status:"In transit",note:"Dispatched with 2 LPs attached to the manifest."}]},
 {id:"TR-4412",label:"Trailer 4412",origin:"Warehouse A",destination:"Warehouse B",locationId:"TRL-4412",yardLocationId:"A-DISP-01",shipmentRef:"SH-260119",status:"Available",lpIds:[],receivedLpIds:[],history:[]},
];

export const initialDocks:Dock[]=[
 {id:"A-DOCK-01",warehouse:"Warehouse A",label:"Dock 1 · Inbound",status:"Available",lastChangedAt:stamp(7,0)},
 {id:"A-DOCK-02",warehouse:"Warehouse A",label:"Dock 2 · Flex",status:"Available",lastChangedAt:stamp(7,0)},
 {id:"A-DOCK-03",warehouse:"Warehouse A",label:"Dock 3 · Outbound",status:"Available",lastChangedAt:stamp(7,0)},
 {id:"B-DOCK-01",warehouse:"Warehouse B",label:"Satellite Dock",status:"Available",lastChangedAt:stamp(7,0)},
];

initialBalances.push(
 {sku:"NL-PKG-004",locationId:"TRL-4407",onHand:0,reserved:0,held:0,picked:0,inTransit:toPieces("NL-PKG-004",4),lastMovement:stamp(8,40)},
 {sku:"NL-PPE-003",locationId:"TRL-4407",onHand:0,reserved:0,held:0,picked:0,inTransit:toPieces("NL-PPE-003",3),lastMovement:stamp(8,40)},
 {sku:"NL-PPE-001",locationId:"A-BULK-01",onHand:toPieces("NL-PPE-001",32),reserved:0,held:0,picked:0,inTransit:0,lastMovement:stamp(8,48)},
);
initialMovements.unshift(
 {id:"MV-260819",at:stamp(8,40),actor:"Rina Patel",sku:"NL-PKG-004",source:"TRL-4407",destination:"IN-TRANSIT:Warehouse A",quantity:toPieces("NL-PKG-004",4),unit:"pcs",reason:"Interwarehouse trailer dispatch",reference:"SH-260118",beforeSource:toPieces("NL-PKG-004",4),afterSource:0,beforeDestination:0,afterDestination:toPieces("NL-PKG-004",4),action:"TRAILER_DISPATCH",lpId:"LP-B-260412",token:"seed-dispatch:TR-4407:LP-B-260412",relatedRecord:"TR-4407"},
 {id:"MV-260820",at:stamp(8,40),actor:"Rina Patel",sku:"NL-PPE-003",source:"TRL-4407",destination:"IN-TRANSIT:Warehouse A",quantity:toPieces("NL-PPE-003",3),unit:"pcs",reason:"Interwarehouse trailer dispatch",reference:"SH-260118",beforeSource:toPieces("NL-PPE-003",3),afterSource:0,beforeDestination:0,afterDestination:toPieces("NL-PPE-003",3),action:"TRAILER_DISPATCH",lpId:"LP-B-260413",token:"seed-dispatch:TR-4407:LP-B-260413",relatedRecord:"TR-4407"},
);

export const initialRoutes:MaterialRoute[]=[
 {id:"A-PRIMARY",name:"Warehouse A primary milk run",warehouse:"Warehouse A",status:"Active",custodyLocation:"A-CUST-01",stops:["A-A01-R01-L01","A-A01-R01-L02","A-A02-R02-L01","A-A02-R02-L02","A-PACK-01"]},
 {id:"B-SATELLITE",name:"Warehouse B satellite route",warehouse:"Warehouse B",status:"Active",custodyLocation:"B-CUST-01",stops:["B-STOR-01","B-STOR-02","B-STOR-03","B-DISP-01"]},
];

export const initialReplenishmentOrders:ReplenishmentOrder[]=[
 {id:"RO-26018",kind:"Standard",status:"Assigned",sku:"NL-PPE-001",sourceLocation:"A-BULK-01",destinationLocation:"A-A01-R01-L01",requestedQty:120,pickedQty:0,droppedQty:0,routeId:"A-PRIMARY",priority:"High",createdAt:stamp(8,35),dueAt:"10:30",requestedBy:"Min/Max engine",assignedTo:"Theo Grant",reason:"Pick face is at operational minimum"},
 {id:"RO-26019",kind:"Hot Call",status:"Open",sku:"NL-PKG-007",sourceLocation:"A-BULK-01",destinationLocation:"A-PACK-01",requestedQty:48,pickedQty:0,droppedQty:0,routeId:"A-PRIMARY",priority:"Critical",createdAt:stamp(9,5),dueAt:"09:35",requestedBy:"Nia Cole",assignedTo:"Unassigned",reason:"Packing lane needs tape for SO-26125"},
 {id:"RO-26017",kind:"Standard",status:"Cancelled",sku:"NL-FST-005",sourceLocation:"A-BULK-01",destinationLocation:"A-A02-R02-L01",requestedQty:72,pickedQty:0,droppedQty:0,routeId:"A-PRIMARY",priority:"Normal",createdAt:"2026-10-08T13:10:00.000Z",dueAt:"2026-10-08 16:00",requestedBy:"Min/Max engine",assignedTo:"Theo Grant",reason:"Pick face replenishment request",cancelledBy:"Rina Patel",cancelledAt:"2026-10-08T13:28:00.000Z",cancellationReason:"Count confirmed sufficient stock before pick"},
 {id:"RO-26016",kind:"Standard",status:"In custody",sku:"NL-PPE-002",sourceLocation:initialBalances.find((row)=>row.sku==="NL-PPE-002")!.locationId,destinationLocation:"A-PACK-01",requestedQty:120,pickedQty:60,droppedQty:36,routeId:"A-PRIMARY",priority:"High",createdAt:"2026-10-08T10:05:00.000Z",dueAt:"2026-10-08 12:00",requestedBy:"Min/Max engine",assignedTo:"Nia Cole",reason:"Morning consumption replenishment",pickedBy:"Nia Cole",pickedAt:"2026-10-08T10:22:00.000Z",droppedBy:"Nia Cole",droppedAt:"2026-10-08T10:41:00.000Z"},
 {id:"RO-26015",kind:"Standard",status:"Completed",sku:"NL-PKG-007",sourceLocation:pkgBucket.locationId,destinationLocation:"A-PACK-01",requestedQty:48,pickedQty:48,droppedQty:48,routeId:"A-PRIMARY",priority:"Normal",createdAt:"2026-10-08T08:05:00.000Z",dueAt:"2026-10-08 10:00",requestedBy:"Min/Max engine",assignedTo:"Nia Cole",reason:"Packing lane below operational minimum",pickedBy:"Nia Cole",pickedAt:"2026-10-08T08:24:00.000Z",droppedBy:"Nia Cole",droppedAt:"2026-10-08T08:38:00.000Z",completedAt:"2026-10-08T08:38:00.000Z"},
 {id:"RO-26014",kind:"Hot Call",status:"Blocked",sku:"NL-CON-001",sourceLocation:"A-BULK-01",destinationLocation:"A-C01-R01-L01",requestedQty:24,pickedQty:0,droppedQty:0,routeId:"A-PRIMARY",priority:"Critical",createdAt:"2026-10-08T07:40:00.000Z",dueAt:"2026-10-08 08:00",requestedBy:"Jorge Ruiz",assignedTo:"Nia Cole",reason:"Production cell requested urgent consumables"},
];

// Connected historical RO and count-correction activity. These transactions are reflected in the
// current buckets below so the monitors, route history, Reset Demo, and conservation checks agree.
const ensureSeedBucket=(sku:string,locationId:string)=>{let bucket=initialBalances.find((row)=>row.sku===sku&&row.locationId===locationId);if(!bucket){bucket={sku,locationId,onHand:0,reserved:0,held:0,picked:0,inTransit:0,lastMovement:"2026-10-08T00:00:00.000Z"};initialBalances.push(bucket);}return bucket;};
const pkgSource=ensureSeedBucket("NL-PKG-007",pkgBucket.locationId),pkgPacking=ensureSeedBucket("NL-PKG-007","A-PACK-01"),pkgCustody=ensureSeedBucket("NL-PKG-007","A-CUST-01");
const pkgSourceBefore=pkgSource.onHand;pkgSource.onHand-=48;pkgSource.lastMovement="2026-10-08T08:24:00.000Z";pkgCustody.onHand+=48;pkgCustody.picked+=48;pkgCustody.lastMovement="2026-10-08T08:24:00.000Z";
initialMovements.unshift({id:"MV-260814",at:"2026-10-08T08:24:00.000Z",actor:"Nia Cole",sku:"NL-PKG-007",source:pkgBucket.locationId,destination:"A-CUST-01",quantity:48,unit:"pcs",reason:"Standard route pick",reference:"RO-26015",beforeSource:pkgSourceBefore,afterSource:pkgSource.onHand,beforeDestination:0,afterDestination:48,action:"ROUTE_PICK",token:"seed-ro-pick:RO-26015",relatedRecord:"RO-26015"});
pkgCustody.onHand-=48;pkgCustody.picked-=48;pkgPacking.onHand+=48;pkgCustody.lastMovement=pkgPacking.lastMovement="2026-10-08T08:38:00.000Z";
initialMovements.unshift({id:"MV-260815",at:"2026-10-08T08:38:00.000Z",actor:"Nia Cole",sku:"NL-PKG-007",source:"A-CUST-01",destination:"A-PACK-01",quantity:48,unit:"pcs",reason:"Standard route drop",reference:"RO-26015",beforeSource:48,afterSource:0,beforeDestination:pkgPacking.onHand-48,afterDestination:pkgPacking.onHand,action:"ROUTE_DROP",token:"seed-ro-drop:RO-26015",relatedRecord:"RO-26015"});
const ppeSourceLocation=initialBalances.find((row)=>row.sku==="NL-PPE-002")!.locationId,ppeSource=ensureSeedBucket("NL-PPE-002",ppeSourceLocation),ppeCustody=ensureSeedBucket("NL-PPE-002","A-CUST-01"),ppeDestination=ensureSeedBucket("NL-PPE-002","A-PACK-01"),ppeSourceBefore=ppeSource.onHand,ppeCustodyBefore=ppeCustody.onHand;
ppeSource.onHand-=60;ppeCustody.onHand+=60;ppeCustody.picked+=60;ppeSource.lastMovement=ppeCustody.lastMovement="2026-10-08T10:22:00.000Z";
initialMovements.unshift({id:"MV-260816",at:"2026-10-08T10:22:00.000Z",actor:"Nia Cole",sku:"NL-PPE-002",source:ppeSourceLocation,destination:"A-CUST-01",quantity:60,unit:"pcs",reason:"Standard route pick",reference:"RO-26016",beforeSource:ppeSourceBefore,afterSource:ppeSource.onHand,beforeDestination:ppeCustodyBefore,afterDestination:ppeCustody.onHand,action:"ROUTE_PICK",token:"seed-ro-pick:RO-26016",relatedRecord:"RO-26016"});
const ppeDestinationBefore=ppeDestination.onHand;ppeCustody.onHand-=36;ppeCustody.picked-=36;ppeDestination.onHand+=36;ppeCustody.lastMovement=ppeDestination.lastMovement="2026-10-08T10:41:00.000Z";
initialMovements.unshift({id:"MV-260817",at:"2026-10-08T10:41:00.000Z",actor:"Nia Cole",sku:"NL-PPE-002",source:"A-CUST-01",destination:"A-PACK-01",quantity:36,unit:"pcs",reason:"Partial Standard route drop",reference:"RO-26016",beforeSource:ppeCustodyBefore+60,afterSource:ppeCustody.onHand,beforeDestination:ppeDestinationBefore,afterDestination:ppeDestination.onHand,action:"ROUTE_DROP",token:"seed-ro-drop:RO-26016",relatedRecord:"RO-26016"});
const adjustedBucket=ensureSeedBucket("NL-FST-005",initialBalances.find((row)=>row.sku==="NL-FST-005")!.locationId),adjustmentBefore=adjustedBucket.onHand;adjustedBucket.onHand-=4;adjustedBucket.lastMovement="2026-10-09T08:15:00.000Z";
initialMovements.unshift({id:"MV-260818",at:"2026-10-09T08:15:00.000Z",actor:"Avery Moss",sku:"NL-FST-005",source:adjustedBucket.locationId,destination:adjustedBucket.locationId,quantity:4,unit:"pcs",reason:"Approved recount: four pieces not physically present",reference:"CC-117",beforeSource:adjustmentBefore,afterSource:adjustedBucket.onHand,beforeDestination:adjustmentBefore,afterDestination:adjustedBucket.onHand,action:"ADJUSTMENT",token:"seed-adjust:CC-117",relatedRecord:"CC-117"});

export const initialOrders:Order[]=Array.from({length:12},(_,i)=>{
 const c=customers[i%customers.length],p1=products[(i*5)%products.length],p2=products[(i*5+7)%products.length];
 const status:OrderStatus=i<2?"Picking":i<4?"Allocated":i<6?"Accepted":i<8?"Ready for dispatch":i<10?"Dispatched":"Quote requested";
 const q1=3+i%4,q2=2+i%3,pieces1=toPieces(p1.sku,q1),pieces2=toPieces(p2.sku,q2);
 return {id:`SO-26${132-i}`,customerId:c.id,customerName:c.name,email:c.email,createdAt:stamp(8+(i%8),i*3),status,lines:[{sku:p1.sku,name:p1.name,qty:pieces1,unit:"pcs",price:p1.price,reserved:["Allocated","Picking"].includes(status)?pieces1:0,picked:status==="Picking"?Math.min(piecesPerUnit(p1),pieces1):0,salesQty:q1,salesUnit:p1.unit},{sku:p2.sku,name:p2.name,qty:pieces2,unit:"pcs",price:p2.price,reserved:0,picked:0,salesQty:q2,salesUnit:p2.unit}],total:Number((q1*p1.price+q2*p2.price).toFixed(2)),tracking:[{at:stamp(8+(i%8),i*3),label:"Order received"}],allocationPosted:["Allocated","Picking"].includes(status)};
});

export const initialPOs:PurchaseOrder[]=[
 {id:"PO-26042",supplierId:"SUP-03",status:"Open",expectedAt:"2026-10-09",lines:[{sku:"NL-PKG-007",expected:48,received:0,damaged:0},{sku:"NL-PKG-009",expected:60,received:0,damaged:0}],postedReceipts:[],approved:true},
 {id:"PO-26041",supplierId:"SUP-01",status:"Part received",expectedAt:"2026-10-08",lines:[{sku:"NL-PPE-002",expected:36,received:20,damaged:1},{sku:"NL-PPE-003",expected:24,received:24,damaged:0}],postedReceipts:["PO-26041-1"],approved:true},
 {id:"PO-26040",supplierId:"SUP-06",status:"Open",expectedAt:"2026-10-11",lines:[{sku:"NL-CON-001",expected:24,received:0,damaged:0}],postedReceipts:[],approved:true},
 {id:"PO-26043",supplierId:"SUP-02",status:"Draft",expectedAt:"2026-10-18",lines:[{sku:"NL-FST-005",expected:40,received:0,damaged:0}],postedReceipts:[],approved:false},
];

export const initialTasks:Task[]=[
 {id:"TSK-401",type:"Receive PO",title:"Receive Packline delivery",status:"Open",priority:"High",assignee:"Maya Chen",due:"09:30",related:"PO-26042"},
 {id:"TSK-402",type:"Putaway",title:"Put away glove receipt",status:"Open",priority:"Normal",assignee:"Jorge Ruiz",due:"10:15",related:"PO-26041",sku:"NL-PPE-002",source:"A-RECV-01",destination:"A-A01-R01-L01",qty:20},
 {id:"TSK-403",type:"Pick order",title:"Pick Caldera order",status:"In progress",priority:"High",assignee:"Nia Cole",due:"11:00",related:"SO-26132"},
 {id:"TSK-404",type:"Pick order",title:"Pick Oak & Wire order",status:"Open",priority:"Normal",assignee:"Theo Grant",due:"11:30",related:"SO-26131"},
 {id:"TSK-405",type:"Cycle count",title:"Count aisle B pick face",status:"Open",priority:"Normal",assignee:"Avery Moss",due:"13:00",related:"CC-118"},
 {id:"TSK-406",type:"Investigate shortage",title:"Investigate missing tape",status:"Exception",priority:"Critical",assignee:"Rina Patel",due:"09:00",related:"EX-209"},
 {id:"TSK-407",type:"Replenish",title:"Standard route: replenish glove pick face",status:"Open",priority:"High",assignee:"Theo Grant",due:"10:30",related:"RO-26018",sku:"NL-PPE-001",source:"A-BULK-01",destination:"A-A01-R01-L01",qty:24},
 {id:"TSK-409",type:"Hot Call",title:"Urgent tape to packing lane",status:"Open",priority:"Critical",assignee:"Unassigned",due:"ASAP",related:"RO-26019",sku:"NL-PKG-007",source:"A-BULK-01",destination:"A-PACK-01",qty:4},
 {id:"TSK-408",type:"Pack order",title:"Pack Atlas Interiors",status:"Open",priority:"Normal",assignee:"Nia Cole",due:"14:00",related:"SO-26125"},
];

export const initialExceptions:ExceptionItem[]=[
 {id:"EX-210",type:"Route drop blocked",severity:"High",status:"Investigating",owner:"Rina Patel",sku:"NL-CON-001",location:"A-C01-R01-L01",relatedRecord:"RO-26014",nextAction:"Verify dedicated location compatibility before authorizing route work",notes:"Destination configuration did not match the urgent material request.",history:[{at:"2026-10-08T07:46:00.000Z",actor:"Nia Cole",action:"Route exception reported",note:"RO held before material left source; no inventory transaction posted."}]},
 {id:"EX-209",type:"Short pick",severity:"Critical",status:"Investigating",owner:"Rina Patel",sku:"NL-PKG-007",location:"A-B02-R02-L01",notes:"Two cases missing during pick. Verify adjacent bay and receiving."},
 {id:"EX-208",type:"Receiving discrepancy",severity:"Medium",status:"Open",owner:"Maya Chen",sku:"NL-PPE-002",location:"A-HOLD-01",notes:"One case damaged on PO-26041 and moved to hold."},
 {id:"EX-207",type:"Cycle count variance",severity:"High",status:"Open",owner:"Avery Moss",sku:adjustedBucket.sku,location:adjustedBucket.locationId,relatedRecord:"CC-117",notes:"Prior count differed by four pieces. Recount required."},
 {id:"EX-206",type:"Low stock",severity:"Medium",status:"Open",owner:"Rina Patel",sku:"NL-CON-001",location:"A-C01-R01-L01",notes:"Available quantity below reorder threshold; open PO due in two days."},
];

const countFace = locations.find((location) => location.id === "A-B01-R01-L01")!;
const countBucket = initialBalances.find((bucket) => bucket.locationId === countFace.id && bucket.sku === countFace.assignedSku)!;
export const initialCounts:CycleCount[]=[
 {id:"CC-118",locationId:countBucket.locationId,sku:countBucket.sku,expected:countBucket.onHand,status:"Open",assignee:"Avery Moss"},
 // MV-260818 has already posted the prior variance. The recount verifies the remaining pieces.
 {id:"CC-117",locationId:adjustedBucket.locationId,sku:adjustedBucket.sku,expected:adjustedBucket.onHand,variance:adjustedBucket.onHand-adjustmentBefore,status:"Recount",assignee:"Theo Grant"},
];

export const team:TeamMember[]=[
 {id:"TM-01",name:"Elena North",role:"Owner",status:"Active",permissions:{All:["View","Create","Edit","Approve","Dispatch","Manage access"]}},
 {id:"TM-02",name:"Rina Patel",role:"Warehouse Manager",status:"Active",permissions:{Inventory:["View","Edit","Adjust"],Operations:["View","Edit","Dispatch"],Purchasing:["View","Create","Approve"],Reports:["View"],Financial:["View"],Team:["View"]}},
 {id:"TM-03",name:"Avery Moss",role:"Inventory Controller",status:"Active",permissions:{Inventory:["View","Edit","Adjust","Approve counts"],Operations:["View","Edit"],Reports:["View"],Purchasing:["View","Create"]}},
 {id:"TM-04",name:"Maya Chen",role:"Receiver",status:"Active",permissions:{Inventory:["View","Edit"],Receiving:["View","Edit"],Operations:["View"]}},
 {id:"TM-05",name:"Nia Cole",role:"Picker/Packer",status:"Active",permissions:{Inventory:["View"],Fulfillment:["View","Edit"],Operations:["View"]}},
 {id:"TM-06",name:"Theo Grant",role:"Picker/Packer",status:"Active",permissions:{Inventory:["View"],Fulfillment:["View","Edit"],Operations:["View"]}},
 {id:"TM-07",name:"Sam Lee",role:"Viewer",status:"Active",permissions:{Inventory:["View"],Operations:["View"],Reports:["View"]}},
];

export const initialAudit:Audit[]=[
 {id:"AUD-315",at:"2026-10-09T08:15:00.000Z",actor:"Avery Moss",area:"Inventory control",action:"Approved physical-count adjustment",record:"CC-117",detail:"NL-FST-005 corrected by -4 pcs; original movement history retained."},
 {id:"AUD-314",at:"2026-10-08T13:28:00.000Z",actor:"Rina Patel",area:"Replenishment",action:"Cancelled unpicked RO",record:"RO-26017",detail:"Count confirmed sufficient stock before pick; no inventory moved."},
 {id:"AUD-313",at:"2026-10-08T10:41:00.000Z",actor:"Nia Cole",area:"Replenishment",action:"Confirmed partial route drop",record:"RO-26016",detail:"36 of 60 picked pcs dropped; 24 pcs remain in route custody."},
 {id:"AUD-312",at:"2026-10-08T08:38:00.000Z",actor:"Nia Cole",area:"Replenishment",action:"Completed route order",record:"RO-26015",detail:"48 pcs picked and dropped with authoritative bucket transfers."},
 {id:"AUD-311",at:"2026-10-08T07:46:00.000Z",actor:"Nia Cole",area:"Replenishment",action:"Blocked route order",record:"RO-26014",detail:"Destination compatibility exception recorded before inventory moved."},
 {id:"AUD-310",at:stamp(9,12),actor:"Nia Cole",area:"Fulfillment",action:"Confirmed pick quantity",record:"SO-26132",detail:"Picked 1 case from A-A01-R01-L01."},
 {id:"AUD-309",at:stamp(8,54),actor:"Rina Patel",area:"Orders",action:"Allocated customer order",record:"SO-26132",detail:"Reserved available stock and generated pick work."},
 {id:"AUD-308",at:stamp(8,31),actor:"Maya Chen",area:"Receiving",action:"Posted partial receipt",record:"PO-26041",detail:"Received 44 cases; 1 case moved to quality hold."},
];

export const initialMaterialPlans:MaterialPlan[]=[
 {id:"PLAN-A-PKG-007",sku:"NL-PKG-007",warehouse:"Warehouse A",locationId:"A-PACK-01",windows:[{startHour:6,endHour:18,ratePcsPerHour:18}],updatedAt:stamp(8,45),updatedBy:"Rina Patel",note:"Packing lane weekday demand"},
 {id:"PLAN-A-PPE-001",sku:"NL-PPE-001",warehouse:"Warehouse A",locationId:"A-A01-R01-L01",windows:[{startHour:6,endHour:14,ratePcsPerHour:24},{startHour:14,endHour:22,ratePcsPerHour:12}],updatedAt:stamp(8,40),updatedBy:"Rina Patel",note:"Two-shift glove consumption"},
 {id:"PLAN-A-CON-001",sku:"NL-CON-001",warehouse:"Warehouse A",locationId:"A-C01-R01-L01",windows:[{startHour:7,endHour:17,ratePcsPerHour:6}],updatedAt:stamp(8,30),updatedBy:"Avery Moss"},
 {id:"PLAN-B-PKG-004",sku:"NL-PKG-004",warehouse:"Warehouse B",locationId:"B-STOR-01",windows:[{startHour:8,endHour:16,ratePcsPerHour:9}],updatedAt:stamp(8,25),updatedBy:"Avery Moss"},
 {id:"PLAN-A-FST-005",sku:"NL-FST-005",warehouse:"Warehouse A",locationId:"A-A02-R02-L01",windows:[],updatedAt:stamp(8,20),updatedBy:"Rina Patel",note:"Consumption rate awaiting production confirmation"},
];

export const initialSupplierShipments:SupplierShipment[]=[
 {id:"SH-SUP-26051",supplierId:"SUP-03",origin:"Packline Materials · Reno, NV",destination:"Warehouse A",destinationLocation:"A-RECV-01",status:"In transit",scheduledAt:"2026-10-09T05:30:00.000Z",eta:"2026-10-09T13:15:00.000Z",updatedAt:"2026-10-09T08:50:00.000Z",updatedBy:"Maya Chen",lines:[{sku:"NL-PKG-007",quantity:144,receivedQty:0,lpIds:[]}],events:[{at:"2026-10-09T08:50:00.000Z",actor:"Maya Chen",status:"In transit",note:"Supplier confirmed departure; ETA is schedule-based, not GPS."}]},
 {id:"SH-SUP-26050",supplierId:"SUP-06",origin:"Meridian Industrial · Stockton, CA",destination:"Warehouse A",destinationLocation:"A-RECV-01",status:"Delayed",scheduledAt:"2026-10-09T04:00:00.000Z",eta:"2026-10-09T18:30:00.000Z",updatedAt:"2026-10-09T08:20:00.000Z",updatedBy:"Rina Patel",lines:[{sku:"NL-CON-001",quantity:72,receivedQty:0,lpIds:[]}],events:[{at:"2026-10-09T08:20:00.000Z",actor:"Rina Patel",status:"Delayed",note:"Carrier appointment moved from 12:00 to 18:30.",previousEta:"2026-10-09T12:00:00.000Z",nextEta:"2026-10-09T18:30:00.000Z"}]},
 {id:"SH-SUP-26049",supplierId:"SUP-01",origin:"Granite Ridge Safety · Sacramento, CA",destination:"Warehouse A",destinationLocation:"A-RECV-01",status:"Part received",scheduledAt:"2026-10-09T06:00:00.000Z",eta:"2026-10-09T08:00:00.000Z",arrivedAt:"2026-10-09T07:56:00.000Z",updatedAt:"2026-10-09T08:31:00.000Z",updatedBy:"Maya Chen",lines:[{sku:"NL-PPE-001",quantity:240,receivedQty:120,lpIds:[]}],events:[{at:"2026-10-09T08:31:00.000Z",actor:"Maya Chen",status:"Part received",note:"120 pcs posted through receiving; 120 pcs remain expected."}]},
 {id:"SH-SUP-26048",supplierId:"SUP-02",origin:"TrueSpan Hardware · Fresno, CA",destination:"Warehouse B",destinationLocation:"B-RECV-01",status:"Scheduled",scheduledAt:"2026-10-10T06:00:00.000Z",eta:"2026-10-10T11:00:00.000Z",updatedAt:"2026-10-09T07:40:00.000Z",updatedBy:"Elena North",lines:[{sku:"NL-FST-005",quantity:180,receivedQty:0,lpIds:[]}],events:[{at:"2026-10-09T07:40:00.000Z",actor:"Elena North",status:"Scheduled",note:"Supplier appointment confirmed."}]},
];

export const initialCostSettings:CostSettings={standardFreight:425,expeditedFreight:1180,downtimePerHour:2850,detentionPerHour:95,storagePerPalletDay:18,damagePercent:35,roTargetMinutes:30,liveUnloadTargetMinutes:45,updatedAt:stamp(8,0),updatedBy:"Elena North"};
export const initialCostEvents:CostEvent[]=[
 {id:"COST-26031",category:"Expedited freight",record:"SH-SUP-26050",description:"Potential same-day recovery freight if delayed consumables miss coverage.",amount:1180,basis:"Estimated exposure",at:"2026-10-09T08:25:00.000Z",actor:"Rina Patel"},
 {id:"COST-26030",category:"Damage",record:"PO-26041",description:"Recorded receiving damage at fictional material cost.",amount:164.40,basis:"Actual recorded",at:"2026-10-09T08:31:00.000Z",actor:"Maya Chen"},
 {id:"COST-26029",category:"Detention",record:"TR-4407",description:"Potential dock detention beyond the live-unload target.",amount:95,basis:"Estimated exposure",at:"2026-10-09T08:40:00.000Z",actor:"Rina Patel"},
];

export const initialDowntimeEvents:DowntimeEvent[]=[
 {id:"DOWN-26012",area:"Packing lane 1",startAt:"2026-10-08T14:10:00.000Z",endAt:"2026-10-08T14:42:00.000Z",reason:"Carton tape unavailable at point of use",sku:"NL-PKG-007",roId:"RO-26015",reportedBy:"Rina Patel",costBasis:"Actual recorded"},
 {id:"DOWN-26013",area:"Cell C",startAt:"2026-10-09T08:55:00.000Z",reason:"Material exposure under investigation; event is estimated until production stop is confirmed",sku:"NL-CON-001",roId:"RO-26014",shipmentId:"SH-SUP-26050",reportedBy:"Rina Patel",costBasis:"Estimated exposure"},
];

export const initialShiftPassdowns:ShiftPassdown[]=[
 {id:"PASS-26009-B",shift:"Day → Swing",createdAt:"2026-10-09T08:58:00.000Z",createdBy:"Rina Patel",status:"Draft",notes:"Watch delayed Meridian shipment and clear the blocked Cell C Hot Call before 10:00.",followUpOwner:"Avery Moss",priority:"Critical",nextAction:"Confirm destination compatibility, then update SH-SUP-26050 ETA.",resolvedRecordIds:[]},
 {id:"PASS-26008-A",shift:"Swing → Day",createdAt:"2026-10-08T21:45:00.000Z",createdBy:"Avery Moss",status:"Reviewed",notes:"Cycle-count variance retained for first-shift recount.",followUpOwner:"Theo Grant",priority:"High",nextAction:`Recount ${adjustedBucket.locationId} before replenishment release.`,resolvedRecordIds:["RO-26015"]},
];
