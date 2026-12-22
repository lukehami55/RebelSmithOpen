// Recipes of common chains: proportions, finishes, colours and plain lettering. Data only, no artwork: each is a
// choice among the kit's own pieces (see pieces.js). A recipe applies only where a place record names the business.
//
//   match  against the folded name (names.js): no capitals, marks or small words (the, of, and, at)
//   text   lettering            ink    letter colour       panel  sign cabinet colour (none: letters on the wall)
//   wall   [cladding, colour]   base   [cladding, colour] lower band       trim   coping and canopies
//   roof   'mansard' | 'hip' | 'parapet'      tint   roof or mansard colour
//   entry  'tower' | 'portal' | 'gable' | 'awning' | 'blade' | 'plain'     accent entrance colour    stripes cornice bands
//   entryWidth, entryLift (m) and entryRise (gable slope) are limited by the available wall.
//   visor, pickup   window shade and pickup hood colours. laneCover is width along the queue in m.
//   signHeight and stripeHeight in m.
//   profile  folded shade and fin or timber gable, used only on a standalone entrance
//   awning colour over glazing  site   'pylon' | 'monument' | 'pole'      fuel   canopy colours {fascia, stripe}
//   fit    footprint range (m2) the building recipe suits; outside it only the sign is used
const R=(id,match,o)=>({id,match,...o,food:o.food || o.fit===food || o.fit===kiosk});
const food=[120,900],kiosk=[35,330],box=[1800,40000],small=[60,1600],store=[300,4000];

export const BRANDS=[
  // Burgers and chicken.
  R('culvers',/^culvers?\b/,{text:"Culver's",ink:'#f4f4ef',panel:'#1f4f9c',wall:['eifs','#e1d7c1'],base:['stone','#8f877a'],trim:'#2f5597',roof:'mansard',tint:'#21569c',entryWidth:8.8,entryRise:.39,pickup:'#165296',entry:'gable',accent:'#2f5597',awning:'#34599c',site:'pylon',fit:food,drive:true}),
  R('mcdonalds',/^mc ?donalds?\b/,{text:"McDonald's",ink:'#f6f4ee',wall:['panel','#696563'],base:['stone','#8a8478'],trim:'#3c3b3a',roof:'parapet',entry:'blade',profile:'wing',signHeight:1.02,accent:'#f2b51f',stripes:['#f2b51f'],maxLength:54,visor:'#f5b920',pickup:'#f5b920',site:'pylon',panel2:'#b3202a',fit:food,drive:true}),
  R('innout',/^in n out(?: burger\b|$)/,{text:'IN-N-OUT BURGER',ink:'#be2528',wall:['eifs','#e6e1d2'],base:['brick','#a45f48'],trim:'#b82729',roof:'hip',tint:'#9e4938',entry:'plain',accent:'#bc242a',stripes:['#ba2628'],awning:'#b82729',site:'pylon',panel2:'#f4eed9',fit:food,drive:true}),
  R('burgerking',/^burger king\b/,{text:'Burger King',ink:'#b3331f',wall:['eifs','#cdbfa6'],base:['brick','#7a4f42'],trim:'#5a3a2a',roof:'parapet',entry:'tower',accent:'#70412b',stripes:['#da7823','#923823'],entryLift:.75,pickup:'#923823',site:'pylon',panel:'#efe3cd',fit:food,drive:true}),
  R('wendys',/^wendys?\b/,{text:"Wendy's",ink:'#f4f2ec',wall:['panel','#b9b6ab'],base:['stone','#8a8478'],trim:'#3a3a3c',roof:'parapet',entry:'portal',entryWidth:5.2,entryLift:1.55,pickup:'#b4262c',visor:'#393b3c',accent:'#b4262c',site:'pylon',panel2:'#b4262c',fit:food,drive:true}),
  R('arbys',/^arbys?\b/,{text:"Arby's",ink:'#c12a2f',wall:['eifs','#d5cbb9'],base:['stone','#8f877a'],trim:'#4a3c33',roof:'parapet',entry:'tower',entryLift:1.75,entryWidth:4.6,pickup:'#a6232b',accent:'#a6232b',stripes:['#b3272d'],site:'pylon',panel:'#f1ece1',fit:food,drive:true}),
  R('sonic',/^sonic( drive in)?$|^sonic drive/,{text:'SONIC',ink:'#f3f2ee',panel:'#1f5aa6',wall:['eifs','#d8d2c4'],trim:'#c9283a',roof:'parapet',entry:'tower',accent:'#1f5aa6',stripes:['#d23a3f','#e8c33a'],site:'pylon',fit:food,drive:true}),
  R('dairyqueen',/^(dairy queen|dq)\b/,{text:'DQ Grill & Chill',ink:'#f4f2ec',panel:'#c1272f',wall:['eifs','#cfc2ab'],base:['stone','#8f877a'],trim:'#3a5ea8',roof:'parapet',entry:'tower',accent:'#b52a30',awning:'#b52a30',site:'pylon',fit:food,drive:true}),
  R('jackinthebox',/^jack in (the )?box\b/,{text:'Jack in the Box',ink:'#f3f1ec',panel:'#b9252f',wall:['eifs','#d6cbb7'],trim:'#4a4642',roof:'parapet',entry:'tower',accent:'#b9252f',site:'pylon',fit:food,drive:true}),
  R('whataburger',/^whataburger\b/,{text:'WHATABURGER',ink:'#f3efe7',wall:['eifs','#e0d6c5'],trim:'#d9662a',roof:'hip',tint:'#d9662a',entry:'gable',accent:'#d9662a',stripes:['#d9662a'],site:'pylon',panel2:'#d9662a',fit:food,drive:true}),
  R('fiveguys',/^five guys\b/,{text:'FIVE GUYS',ink:'#c4232b',wall:['brick','#7a4f42'],trim:'#b3262c',roof:'parapet',entry:'awning',accent:'#b3262c',awning:'#b3262c',site:'monument',fit:small}),
  R('whitecastle',/^white castle\b/,{text:'White Castle',ink:'#f3f2ee',panel:'#24539f',wall:['panel','#b4b5b1'],trim:'#24539f',roof:'parapet',entry:'tower',accent:'#e2e0da',site:'pylon',fit:food,drive:true}),
  R('raisingcanes',/^raising canes\b/,{text:"Raising Cane's",ink:'#f3f1ec',panel:'#b3262c',wall:['brick','#7a4f42'],trim:'#b9b6ab',roof:'parapet',entry:'tower',accent:'#8f877a',site:'pylon',fit:food,drive:true}),
  R('chickfila',/^chick fil a\b/,{text:'Chick-fil-A',ink:'#c4232b',wall:['brick','#995e4b'],base:['stone','#8f877a'],trim:'#4a3c33',roof:'parapet',entry:'tower',entryWidth:7.6,entryLift:.88,pickup:'#3c3632',laneCover:7.6,accent:'#e5d6bf',awning:'#4a3c33',site:'monument',panel:'#f1ece1',fit:food,drive:true}),
  R('kfc',/^kfc\b|^kentucky fried/,{text:'KFC',ink:'#f3f2ee',panel:'#b3202a',wall:['panel','#eeeae2'],trim:'#b3202a',roof:'parapet',entry:'blade',profile:'striped',accent:'#b3202a',stripes:['#b3202a'],visor:'#b3202a',pickup:'#bd2032',site:'pylon',fit:food,drive:true}),
  R('popeyes',/^popeyes\b/,{text:'POPEYES',ink:'#f3efe7',panel:'#d9642a',wall:['eifs','#d9c9a8'],trim:'#d9642a',roof:'parapet',entry:'tower',accent:'#b8502c',site:'pylon',fit:food,drive:true}),
  // Tacos, sandwiches, pizza, coffee.
  R('tacobell',/^taco bell\b/,{text:'TACO BELL',ink:'#f2f0f4',wall:['stucco','#ded6cb'],base:['stone','#7d776d'],trim:'#3f3a3d',roof:'parapet',entry:'blade',profile:'fin',pickup:'#674283',visor:'#474141',accent:'#5b2a86',stripes:['#5b2a86'],site:'pylon',panel2:'#5b2a86',fit:food,drive:true}),
  R('tacojohns',/^taco johns\b/,{text:"Taco John's",ink:'#fbf5e4',wall:['eifs','#cda478'],base:['brick','#8e5540'],trim:'#523c30',roof:'parapet',entry:'tower',accent:'#aa2923',stripes:['#cb5428'],site:'pylon',panel2:'#ab271f',fit:food,drive:true}),
  R('chipotle',/^chipotle\b/,{text:'CHIPOTLE',ink:'#f0e9de',wall:['brick','#6c463b'],trim:'#4a2f26',roof:'parapet',entry:'awning',accent:'#7a2e1f',awning:'#5c2a1f',site:'monument',fit:small}),
  R('qdoba',/^qdoba\b/,{text:'QDOBA',ink:'#f0e9de',panel:'#7a2e26',wall:['eifs','#c9c0ae'],trim:'#4a4742',roof:'parapet',entry:'awning',accent:'#7a2e26',awning:'#7a2e26',site:'monument',fit:small}),
  R('subway',/^subway\b/,{text:'SUBWAY',ink:'#f2c230',panel:'#146b3a',wall:['eifs','#cfc5b1'],trim:'#146b3a',roof:'parapet',entry:'awning',accent:'#146b3a',awning:'#126340',signHeight:.74,site:'pylon',fit:small}),
  R('jimmyjohns',/^jimmy johns\b/,{text:"JIMMY JOHN'S",ink:'#f1efe9',panel:'#1c1c1e',wall:['brick','#75564a'],trim:'#1f1f20',roof:'parapet',entry:'awning',accent:'#8f2a26',awning:'#232324',site:'pylon',fit:small}),
  R('panera',/^panera\b/,{text:'Panera Bread',ink:'#f1ece0',panel:'#4f6b34',wall:['eifs','#cbbd9f'],base:['stone','#8f877a'],trim:'#4a3c33',roof:'parapet',entry:'tower',accent:'#6f7f45',awning:'#4f6b34',site:'monument',fit:food}),
  R('pizzahut',/^pizza hut\b/,{text:'Pizza Hut',ink:'#f3f1ec',panel:'#b3202a',wall:['brick','#75564a'],trim:'#b3202a',roof:'mansard',tint:'#a3242a',signHeight:.86,entry:'plain',accent:'#b3202a',site:'pylon',fit:[85,700]}),
  R('dominos',/^dominos\b/,{text:"Domino's",ink:'#f3f3f0',panel:'#1f5f9f',wall:['brick','#995e4c'],trim:'#1f5f9f',roof:'parapet',entry:'awning',signHeight:.75,stripes:['#1f5f9f','#c4232b'],accent:'#c4232b',awning:'#1f5f9f',site:'pylon',fit:small}),
  R('papamurphys',/^papa murphys\b/,{text:"Papa Murphy's",ink:'#f3efe7',panel:'#b3262c',wall:['eifs','#cfc5b1'],trim:'#4a6b34',roof:'parapet',entry:'awning',accent:'#4a6b34',awning:'#b3262c',site:'pylon',fit:small}),
  R('papajohns',/^papa johns\b/,{text:"Papa Johns",ink:'#f3efe7',panel:'#1f6b3a',wall:['eifs','#cfc5b1'],trim:'#b3262c',roof:'parapet',entry:'awning',accent:'#1f6b3a',awning:'#1f6b3a',site:'pylon',fit:small}),
  R('littlecaesars',/^little caesars?\b/,{text:'Little Caesars',ink:'#e8742c',wall:['eifs','#cfc5b1'],trim:'#4a4742',roof:'parapet',entry:'plain',accent:'#d9662a',site:'pylon',fit:small}),
  R('starbucks',/^starbucks\b/,{text:'STARBUCKS',ink:'#f2f2ee',wall:['batten','#5a4f45'],base:['stone','#7d776d'],trim:'#1f1f20',roof:'parapet',entry:'portal',entryWidth:6.8,entryLift:.65,pickup:'#126446',accent:'#1f5a44',awning:'#1f4f3c',site:'monument',panel2:'#1f5a44',fit:[55,710],food:true,drive:true}),
  R('caribou',/^caribou coffee\b/,{text:'Caribou Coffee',ink:'#f1ece2',wall:['batten','#5f4a3a'],base:['stone','#8f877a'],trim:'#4a3a2f',roof:'hip',tint:'#4d4640',entry:'gable',profile:'lodge',accent:'#2f6f86',awning:'#2f5f78',site:'monument',panel2:'#3a5a66',fit:food,drive:true}),
  R('dutchbros',/^dutch bros(?: coffee\b|$)/,{text:'DUTCH BROS',ink:'#f8f6f0',wall:['panel','#3f454b'],base:['stone','#888785'],trim:'#2d3641',roof:'parapet',entry:'blade',profile:'fin',accent:'#1683be',stripes:['#1683be'],site:'monument',panel2:'#215788',fit:kiosk,drive:true}),
  R('scooters',/^scooters coffee\b/,{text:"Scooter's Coffee",ink:'#fcf6ea',wall:['batten','#725241'],base:['stone','#837971'],trim:'#3c3430',roof:'parapet',entry:'blade',accent:'#c72634',awning:'#c72634',site:'monument',panel2:'#b82729',fit:kiosk,drive:true}),
  R('dunkin',/^dunkin\b/,{text:"DUNKIN'",ink:'#e8742c',wall:['eifs','#d8d2c4'],base:['panel','#6a6058'],trim:'#5a4f45',roof:'parapet',entry:'blade',visor:'#ed742a',pickup:'#d63384',accent:'#d63384',stripes:['#e8742c'],awning:'#e8742c',site:'pylon',panel:'#f3f1ec',fit:[55,650],food:true,drive:true}),
  R('timhortons',/^tim hortons\b/,{text:'Tim Hortons',ink:'#f3f1ec',panel:'#b3202a',wall:['brick','#75564a'],trim:'#4a3c33',roof:'parapet',entry:'tower',accent:'#8f2a26',site:'pylon',fit:food,drive:true}),
  R('applebees',/^applebees\b/,{text:"Applebee's",ink:'#f3f1ec',panel:'#8f2a30',wall:['brick','#7a4f42'],base:['stone','#8f877a'],trim:'#2f5a44',roof:'parapet',entry:'tower',accent:'#8f2a30',awning:'#2f5a44',site:'pylon',fit:[300,900]}),
  R('perkins',/^perkins\b/,{text:'Perkins',ink:'#f3f1ec',panel:'#1f5a3c',wall:['brick','#7a4f42'],trim:'#1f5a3c',roof:'mansard',tint:'#2f5a44',entry:'gable',accent:'#1f5a3c',site:'pylon',fit:[300,900]}),
  R('ihop',/^ihop\b/,{text:'IHOP',ink:'#f3f1ec',panel:'#1f5aa6',wall:['eifs','#d8cfbd'],trim:'#1f5aa6',roof:'hip',tint:'#34599c',entry:'gable',accent:'#2f5f9f',awning:'#2f5f9f',site:'pylon',fit:[250,800]}),
  R('dennys',/^dennys\b/,{text:"Denny's",ink:'#b3262c',panel:'#f0c02c',wall:['eifs','#d8cfbd'],trim:'#b3262c',roof:'parapet',entry:'tower',accent:'#c9a23a',site:'pylon',fit:[250,900]}),
  R('olivegarden',/^olive garden\b/,{text:'Olive Garden',ink:'#f1ece0',wall:['stone','#9a8d7b'],trim:'#5a4f45',roof:'hip',tint:'#8c5a44',entry:'gable',accent:'#8f877a',site:'monument',panel2:'#4f5a34',fit:[400,1200]}),
  // Big boxes and grocers.
  R('target',/^(super ?)?target( |$)/,{text:'TARGET',ink:'#f4f2ee',wall:['block','#c2a68e'],base:['block','#a89c88'],trim:'#b9b3a6',roof:'parapet',entry:'portal',entryWidth:17,entryLift:2.1,accent:'#d3b999',stripes:['#c1121f'],site:'pylon',panel2:'#c1121f',fit:box}),
  R('walmart',/^wal ?mart\b/,{text:'Walmart',ink:'#f4f4f0',wall:['tilt','#bab9b4'],base:['block','#7d7a73'],trim:'#8f8b84',roof:'parapet',entry:'portal',entryWidth:24,entryLift:1.05,accent:'#1c5bb5',stripes:['#1c5bb5'],site:'pylon',panel2:'#1c5bb5',fit:box}),
  R('costco',/^costco\b/,{text:'COSTCO WHOLESALE',ink:'#c4232b',wall:['metal','#b9b6ab'],base:['block','#8f8b84'],trim:'#b3202a',roof:'parapet',entry:'portal',accent:'#8f949a',stripes:['#b3202a','#24539f'],site:'monument',fit:box}),
  R('samsclub',/^sams club\b/,{text:"Sam's Club",ink:'#f3f3f0',wall:['tilt','#b7b3a8'],base:['block','#7d7a73'],trim:'#1f5a9f',roof:'parapet',entry:'portal',accent:'#1f4f8f',stripes:['#1f5a9f'],site:'pylon',panel2:'#1f4f8f',fit:box}),
  R('homedepot',/^(the )?home depot\b/,{text:'THE HOME DEPOT',ink:'#f3f1ec',panel:'#e36c1f',wall:['tilt','#c9c0ae'],base:['block','#a89c88'],trim:'#e36c1f',roof:'parapet',entry:'portal',accent:'#c9c0ae',stripes:['#e36c1f'],site:'pylon',fit:box}),
  R('lowes',/^lowes\b/,{text:"LOWE'S",ink:'#f4f3ef',panel:'#1c3f7c',wall:['tilt','#c4bcab'],base:['block','#9f9a92'],trim:'#1c3f7c',roof:'parapet',entry:'gable',accent:'#1c3f7c',stripes:['#1c3f7c'],site:'pylon',fit:box}),
  R('menards',/^menards\b/,{text:'MENARDS',ink:'#f4f2ee',panel:'#1f6b3a',wall:['metal','#c8c2b2'],base:['block','#9f9a92'],trim:'#1f6b3a',roof:'parapet',entry:'portal',accent:'#1f6b3a',stripes:['#1f6b3a','#e8c33a'],site:'pylon',fit:box}),
  R('bestbuy',/^best buy\b/,{text:'BEST BUY',ink:'#1d1d1f',panel:'#f2c81e',wall:['tilt','#a89f92'],base:['block','#7d7a73'],trim:'#1f2f5a',roof:'parapet',entry:'blade',accent:'#1f3f8a',site:'pylon',fit:[1500,9000]}),
  R('kohls',/^kohls\b/,{text:"KOHL'S",ink:'#f3f1ee',wall:['eifs','#cfc5b1'],base:['stone','#8f877a'],trim:'#5a4f45',roof:'parapet',entry:'tower',accent:'#7a3a44',site:'monument',panel2:'#5a2a34',fit:box}),
  R('marshalls',/^marshalls\b/,{text:'Marshalls',ink:'#f3f1ee',panel:'#24479f',wall:['eifs','#cfc5b1'],trim:'#24479f',roof:'parapet',entry:'tower',accent:'#c9bda6',site:'pylon',fit:store}),
  R('tjmaxx',/^tj ?maxx\b|^t j maxx\b/,{text:'T.J.maxx',ink:'#b3202a',wall:['eifs','#cfc5b1'],trim:'#8f877a',roof:'parapet',entry:'tower',accent:'#c9bda6',site:'pylon',fit:store}),
  R('rosss',/^ross( dress for less)?$/,{text:'ROSS',ink:'#1f4f9c',wall:['eifs','#d6cfc1'],trim:'#8f877a',roof:'parapet',entry:'tower',accent:'#cfc5b1',site:'pylon',fit:store}),
  R('petsmart',/^petsmart\b/,{text:'PETSMART',ink:'#1f4f9c',wall:['eifs','#d6cfc1'],trim:'#8f877a',roof:'parapet',entry:'tower',accent:'#cfc5b1',stripes:['#c4232b'],site:'pylon',fit:store}),
  R('petco',/^petco\b/,{text:'petco',ink:'#1f4f9c',wall:['eifs','#d6cfc1'],trim:'#8f877a',roof:'parapet',entry:'tower',accent:'#cfc5b1',site:'pylon',fit:store}),
  R('michaels',/^michaels\b/,{text:'Michaels',ink:'#c4232b',wall:['eifs','#d6cfc1'],trim:'#8f877a',roof:'parapet',entry:'tower',accent:'#cfc5b1',site:'pylon',fit:store}),
  R('hobbylobby',/^hobby lobby\b/,{text:'HOBBY LOBBY',ink:'#e8742c',wall:['eifs','#d6cfc1'],trim:'#8f877a',roof:'parapet',entry:'tower',accent:'#cfc5b1',site:'pylon',fit:box}),
  R('aldi',/^aldi\b/,{text:'ALDI',ink:'#f1efe9',panel:'#1c3f7c',wall:['brick','#75564a'],base:['block','#9f9a92'],trim:'#1c3f7c',roof:'parapet',entry:'tower',accent:'#7f8a94',stripes:['#1c3f7c','#e8742c'],site:'pylon',fit:[900,3500]}),
  R('kroger',/^kroger\b/,{text:'Kroger',ink:'#f3f2ee',panel:'#1c4f9c',wall:['eifs','#cfc5b1'],base:['brick','#7a4f42'],trim:'#1c4f9c',roof:'parapet',entry:'tower',accent:'#a89c88',site:'pylon',fit:box}),
  R('publix',/^publix\b/,{text:'Publix',ink:'#f3f3ef',wall:['stucco','#dcd2bf'],base:['stone','#a3998a'],trim:'#3f7a3a',roof:'parapet',entry:'portal',accent:'#3f7a3a',awning:'#3f7a3a',site:'monument',panel2:'#3f7a3a',fit:box}),
  R('safeway',/^safeway$|^safeway (food|super|store|fuel)/,{text:'SAFEWAY',ink:'#c4232b',wall:['stucco','#d8cdb8'],base:['stone','#a3998a'],trim:'#5a4f45',roof:'parapet',entry:'tower',accent:'#c4ae8f',site:'monument',fit:box}),
  R('albertsons',/^albertsons\b/,{text:'Albertsons',ink:'#f3f3ef',panel:'#1c4f9c',wall:['stucco','#d8cdb8'],trim:'#1c4f9c',roof:'parapet',entry:'tower',accent:'#c4ae8f',site:'pylon',fit:box}),
  R('cub',/^cub( foods)?$|^cub (food|pharm|wine)/,{text:'CUB',ink:'#f3f2ee',panel:'#b3202a',wall:['block','#b9ad98'],base:['brick','#7a4f42'],trim:'#b3202a',roof:'parapet',entry:'tower',accent:'#b3202a',site:'pylon',fit:box}),
  R('hyvee',/^hy vee\b/,{text:'Hy-Vee',ink:'#f3f2ee',panel:'#c1202c',wall:['eifs','#cbbfa8'],base:['brick','#7a4f42'],trim:'#b3202a',roof:'parapet',entry:'tower',accent:'#a89c88',site:'pylon',fit:box}),
  R('wholefoods',/^whole foods\b/,{text:'WHOLE FOODS MARKET',ink:'#f3f2ee',wall:['stone','#9a8d7b'],trim:'#1f4f3a',roof:'parapet',entry:'portal',accent:'#1f4f3a',awning:'#1f4f3a',site:'monument',panel2:'#1f4f3a',fit:box}),
  R('traderjoes',/^trader joes\b/,{text:"TRADER JOE'S",ink:'#c4232b',wall:['stucco','#d8cdb8'],base:['brick','#8a7562'],trim:'#7a2e26',roof:'parapet',entry:'awning',accent:'#b3262c',awning:'#b3262c',site:'monument',fit:store}),
  R('lundsbyerlys',/^lunds( and)? byerlys?\b/,{text:'LUNDS & BYERLYS',ink:'#f1ece0',wall:['brick','#75564a'],base:['stone','#8f877a'],trim:'#3a3a3c',roof:'parapet',entry:'portal',accent:'#5a4f45',awning:'#3f4a34',site:'monument',fit:box}),
  R('meijer',/^meijer\b/,{text:'meijer',ink:'#c4232b',wall:['brick','#8a7562'],trim:'#1c4f9c',roof:'parapet',entry:'portal',accent:'#8f877a',site:'pylon',fit:box}),
  R('heb',/^h e b\b|^heb\b/,{text:'H-E-B',ink:'#f3f1ee',panel:'#c1202c',wall:['stone','#a3998a'],trim:'#5a4f45',roof:'parapet',entry:'tower',accent:'#8f877a',site:'pylon',fit:box}),
  R('wegmans',/^wegmans\b/,{text:'Wegmans',ink:'#f1ece0',wall:['brick','#7a4f42'],trim:'#4a3c33',roof:'parapet',entry:'gable',accent:'#6c463b',site:'monument',fit:box}),
  R('foodlion',/^food lion\b/,{text:'FOOD LION',ink:'#f3f1ee',panel:'#1f4f9c',wall:['block','#c9c0ae'],trim:'#1f4f9c',roof:'parapet',entry:'tower',accent:'#b9ad98',site:'pylon',fit:box}),
  // Pharmacies and small boxes.
  R('cvs',/^cvs\b/,{text:'CVS pharmacy',ink:'#c1202c',wall:['brick','#985b48'],base:['block','#a89c88'],trim:'#8f2a26',roof:'parapet',entry:'portal',entryWidth:8,entryLift:.8,maxLength:58,pickup:'#b41d28',laneCover:5.4,accent:'#e4d7bc',site:'monument',panel:'#f3f1ec',fit:[700,2200],drive:true}),
  R('walgreens',/^walgreens\b/,{text:'Walgreens',ink:'#c1202c',wall:['brick','#ae8468'],base:['block','#a89c88'],trim:'#5a4f45',roof:'parapet',entry:'tower',entryWidth:9,entryLift:1.25,maxLength:58,pickup:'#953734',laneCover:5.8,accent:'#e2d4bf',site:'pylon',panel:'#f4eee5',fit:[700,2200],drive:true}),
  R('riteaid',/^rite aid\b/,{text:'RITE AID',ink:'#f3f2ee',panel:'#1f4f9c',wall:['brick','#8a7562'],trim:'#1f4f9c',roof:'parapet',entry:'tower',accent:'#bdb6a8',site:'pylon',fit:[700,2200],drive:true}),
  R('dollargeneral',/^dollar general\b/,{text:'DOLLAR GENERAL',ink:'#1d1d1f',panel:'#f2d01e',wall:['metal','#dbd1bc'],base:['block','#a89c88'],trim:'#4a4742',roof:'parapet',entry:'plain',visor:'#34312c',signHeight:1.05,accent:'#e8c72a',site:'pylon',fit:[500,1600]}),
  R('dollartree',/^dollar tree\b/,{text:'DOLLAR TREE',ink:'#f3f3ef',panel:'#2f8a45',wall:['block','#c9c0ae'],trim:'#2f8a45',roof:'parapet',entry:'awning',accent:'#2f8a45',awning:'#2f8a45',site:'pylon',fit:[500,2000]}),
  R('familydollar',/^family dollar\b/,{text:'FAMILY DOLLAR',ink:'#f3f1ec',panel:'#c1272f',wall:['metal','#c8c2b2'],trim:'#b3262c',roof:'parapet',entry:'awning',accent:'#e8742c',site:'pylon',fit:[500,1600]}),
  R('ace',/^ace hardware\b/,{text:'ACE Hardware',ink:'#f3f1ec',panel:'#c1202c',wall:['block','#c9c0ae'],trim:'#b3202a',roof:'parapet',entry:'awning',accent:'#b3202a',awning:'#b3202a',site:'pylon',fit:store}),
  R('gamestop',/^gamestop\b/,{text:'GameStop',ink:'#f3f1ec',panel:'#1f1f22',wall:['eifs','#cfc5b1'],trim:'#b3202a',roof:'parapet',entry:'plain',accent:'#b3202a',site:'pylon',fit:small}),
  R('verizon',/^verizon\b/,{text:'verizon',ink:'#1d1d1f',wall:['eifs','#d6cfc1'],trim:'#b3202a',roof:'parapet',entry:'plain',accent:'#b3202a',site:'pylon',fit:small}),
  R('tmobile',/^t mobile\b/,{text:'T-Mobile',ink:'#f3f1ee',panel:'#d01072',wall:['eifs','#d6cfc1'],trim:'#d01072',roof:'parapet',entry:'plain',accent:'#d01072',site:'pylon',fit:small}),
  R('att',/^att\b/,{text:'AT&T',ink:'#1f7fc4',wall:['eifs','#d6cfc1'],trim:'#1f7fc4',roof:'parapet',entry:'plain',accent:'#1f7fc4',site:'pylon',fit:small}),
  R('greatclips',/^great clips\b/,{text:'Great Clips',ink:'#c4232b',wall:['eifs','#cfc5b1'],trim:'#8f877a',roof:'parapet',entry:'plain',accent:'#c4232b',site:'pylon',fit:small}),
  R('batteriesplus',/^batteries plus\b/,{text:'Batteries Plus',ink:'#f2c230',panel:'#1d1d1f',wall:['eifs','#cfc5b1'],trim:'#b3202a',roof:'parapet',entry:'plain',accent:'#b3202a',site:'pylon',fit:small}),
  // Fuel and convenience.
  R('holiday',/^holiday( stationstores?| station| gas)?$|^holiday station/,{text:'Holiday',ink:'#f3f2ee',panel:'#c1202c',wall:['brick','#8a7562'],base:['stone','#8f877a'],trim:'#1f4f9c',roof:'parapet',entry:'tower',accent:'#24539f',site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#1f4f9c',second:'#c1202c'}}),
  R('circlek',/^circle k\b/,{text:'CIRCLE K',ink:'#f3f2ee',panel:'#c1272f',wall:['eifs','#d8d0c2'],base:['stone','#8f877a'],trim:'#c1272f',roof:'parapet',entry:'tower',accent:'#c1272f',stripes:['#e8742c'],site:'pylon',fit:small,fuel:{fascia:'#c1272f',stripe:'#e8742c'}}),
  R('kwiktrip',/^kwik (trip|star)\b/,{text:'KWIK TRIP',ink:'#f3f2ee',panel:'#b3202a',wall:['brick','#75564a'],base:['stone','#8f877a'],trim:'#b3202a',roof:'hip',tint:'#4d4640',entry:'gable',entryWidth:9,entryRise:.32,accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#ad1724',stripe:'#f4efdf',second:'#9c1e23'}}),
  R('caseys',/^caseys\b/,{text:"CASEY'S",ink:'#f3f2ee',panel:'#b3202a',wall:['brick','#8a7562'],base:['stone','#8f877a'],trim:'#b3202a',roof:'hip',tint:'#54504c',entry:'gable',entryWidth:7.5,entryRise:.43,accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#c32a28',stripe:'#f5d08c',second:'#f5eee1'}}),
  R('speedway',/^speedway\b/,{text:'Speedway',ink:'#f3f2ee',panel:'#b3202a',wall:['eifs','#cfc5b1'],base:['stone','#8f877a'],trim:'#b3202a',roof:'parapet',entry:'plain',stripes:['#ca2530','#f29335'],accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#c61d2a',stripe:'#ffffff',second:'#ef922f'}}),
  R('seveneleven',/^7 eleven\b|^7eleven\b/,{text:'7-ELEVEN',ink:'#c4232b',panel:'#f1efe9',wall:['block','#d6cfc1'],trim:'#1f6b3a',roof:'parapet',entry:'plain',accent:'#1f6b3a',stripes:['#ed7722','#23834d','#c4232b'],stripeHeight:.17,site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#cb2b2f',second:'#23834d'}}),
  R('wawa',/^wawa\b/,{text:'Wawa',ink:'#f2c230',panel:'#a3242a',wall:['brick','#8a7562'],base:['stone','#8f877a'],trim:'#7a2e26',roof:'hip',tint:'#6a6158',entry:'gable',accent:'#a3242a',site:'monument',fit:small,fuel:{fascia:'#a3242a',stripe:'#f2c230'}}),
  R('sheetz',/^sheetz\b/,{text:'SHEETZ',ink:'#f3f2ee',panel:'#b3202a',wall:['brick','#7a4f42'],trim:'#b3202a',roof:'parapet',entry:'tower',accent:'#b3202a',awning:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#b3202a',stripe:'#e8c33a'}}),
  R('quiktrip',/^(quiktrip|qt)\b/,{text:'QuikTrip',ink:'#f3f2ee',panel:'#b3202a',wall:['brick','#75564a'],trim:'#b3202a',roof:'parapet',entry:'tower',accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#b3202a',stripe:'#e8e6e0'}}),
  R('racetrac',/^racetrac\b/,{text:'RaceTrac',ink:'#f3f2ee',panel:'#1c4f9c',wall:['brick','#8a7562'],trim:'#b3202a',roof:'parapet',entry:'tower',accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#1c4f9c',stripe:'#b3202a'}}),
  R('bucees',/^buc ees\b/,{text:"BUC-EE'S",ink:'#f2d01e',panel:'#b3202a',wall:['stone','#a3998a'],trim:'#b3202a',roof:'parapet',entry:'portal',accent:'#8f877a',site:'pylon',fit:box,fuel:{fascia:'#b3202a',stripe:'#f2d01e'}}),
  R('cumberland',/^cumberland farms\b/,{text:'Cumberland Farms',ink:'#f3f2ee',panel:'#1f6b3a',wall:['lap','#d9d4c7'],trim:'#1f6b3a',roof:'hip',tint:'#54504c',entry:'gable',accent:'#1f6b3a',site:'pylon',fit:small,fuel:{fascia:'#1f6b3a',stripe:'#1f4f9c'}}),
  R('shell',/^shell\b/,{text:'Shell',ink:'#c4232b',panel:'#f2c81e',wall:['block','#d8d0c2'],trim:'#c4232b',roof:'parapet',entry:'plain',accent:'#f2c81e',stripes:['#f2c81e','#c4232b'],site:'pylon',fit:small,fuel:{fascia:'#f9ca12',stripe:'#d52d20',second:'#faf6e6'}}),
  R('bp',/^bp\b/,{text:'bp',ink:'#f3f3ef',panel:'#1f7a3a',wall:['block','#d8d0c2'],trim:'#1f7a3a',roof:'parapet',entry:'plain',accent:'#1f7a3a',stripes:['#1f7a3a'],site:'pylon',fit:small,fuel:{fascia:'#1f7a3a',stripe:'#f0d02a'}}),
  R('amoco',/^amoco\b/,{text:'AMOCO',ink:'#f3f3ef',panel:'#1c4f9c',wall:['block','#d8d0c2'],trim:'#1c4f9c',roof:'parapet',entry:'plain',accent:'#c4232b',site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#1c4f9c',second:'#c4232b'}}),
  R('exxon',/^exxon\b/,{text:'EXXON',ink:'#c4232b',panel:'#f3f2ee',wall:['block','#d8d0c2'],trim:'#c4232b',roof:'parapet',entry:'plain',accent:'#1f4f9c',stripes:['#c4232b'],site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#c4232b'}}),
  R('mobil',/^mobil\b/,{text:'Mobil',ink:'#1f4f9c',panel:'#f3f2ee',wall:['block','#d8d0c2'],trim:'#1f4f9c',roof:'parapet',entry:'plain',accent:'#1f4f9c',site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#1f4f9c',second:'#c4232b'}}),
  R('chevron',/^chevron\b/,{text:'Chevron',ink:'#f3f3ef',panel:'#1f4f9c',wall:['block','#d8d0c2'],trim:'#1f4f9c',roof:'parapet',entry:'plain',accent:'#c4232b',site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#1f4f9c',second:'#c4232b'}}),
  R('texaco',/^texaco\b/,{text:'TEXACO',ink:'#f3f3ef',panel:'#1d1d1f',wall:['block','#d8d0c2'],trim:'#b3202a',roof:'parapet',entry:'plain',accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#2a2a2c',stripe:'#b3202a'}}),
  R('marathon',/^marathon\b/,{text:'MARATHON',ink:'#f3f3ef',panel:'#1f4f9c',wall:['block','#d8d0c2'],trim:'#c4232b',roof:'parapet',entry:'plain',accent:'#1f4f9c',site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#c4232b',second:'#1f4f9c'}}),
  R('citgo',/^citgo\b/,{text:'CITGO',ink:'#f3f3ef',panel:'#1f3f8a',wall:['block','#d8d0c2'],trim:'#d9502a',roof:'parapet',entry:'plain',accent:'#1f3f8a',site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#1f3f8a',second:'#d9502a'}}),
  R('sunoco',/^sunoco\b/,{text:'SUNOCO',ink:'#f3f3ef',panel:'#1f4f9c',wall:['block','#d8d0c2'],trim:'#f2c81e',roof:'parapet',entry:'plain',accent:'#f2c81e',site:'pylon',fit:small,fuel:{fascia:'#1f4f9c',stripe:'#f2c81e'}}),
  R('valero',/^valero\b/,{text:'VALERO',ink:'#f3f3ef',panel:'#1f7a8a',wall:['block','#d8d0c2'],trim:'#1f7a8a',roof:'parapet',entry:'plain',accent:'#f2c81e',site:'pylon',fit:small,fuel:{fascia:'#1f7a8a',stripe:'#f2c81e'}}),
  R('phillips66',/^phillips 66\b/,{text:'Phillips 66',ink:'#f3f3ef',panel:'#b3202a',wall:['block','#d8d0c2'],trim:'#1d1d1f',roof:'parapet',entry:'plain',accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#b3202a',stripe:'#1d1d1f'}}),
  R('conoco',/^conoco\b/,{text:'conoco',ink:'#f3f3ef',panel:'#b3202a',wall:['block','#d8d0c2'],trim:'#b3202a',roof:'parapet',entry:'plain',accent:'#b3202a',site:'pylon',fit:small,fuel:{fascia:'#b3202a',stripe:'#e8e6e0'}}),
  R('arco',/^arco\b/,{text:'ARCO',ink:'#f3f3ef',panel:'#1f4f9c',wall:['block','#d8d0c2'],trim:'#c4232b',roof:'parapet',entry:'plain',accent:'#1f4f9c',site:'pylon',fit:small,fuel:{fascia:'#1f4f9c',stripe:'#c4232b'}}),
  R('murphy',/^murphy (usa|express)\b/,{text:'MURPHY USA',ink:'#f3f3ef',panel:'#1c3f7c',wall:['panel','#8e9294'],trim:'#c4232b',roof:'parapet',entry:'plain',accent:'#1c3f7c',site:'pylon',fit:[20,400],fuel:{fascia:'#1c3f7c',stripe:'#c4232b'}}),
  R('sinclair',/^sinclair\b/,{text:'SINCLAIR',ink:'#f3f3ef',panel:'#1f7a3a',wall:['block','#d8d0c2'],trim:'#1f7a3a',roof:'parapet',entry:'plain',accent:'#1f7a3a',site:'pylon',fit:small,fuel:{fascia:'#1f7a3a',stripe:'#c4232b'}}),
  R('cenex',/^cenex\b/,{text:'CENEX',ink:'#f3f3ef',panel:'#1f3f8a',wall:['block','#d8d0c2'],trim:'#c4232b',roof:'parapet',entry:'plain',accent:'#1f3f8a',site:'pylon',fit:small,fuel:{fascia:'#1f3f8a',stripe:'#c4232b'}}),
  R('gulf',/^gulf\b/,{text:'Gulf',ink:'#1f3f8a',panel:'#e8742c',wall:['block','#d8d0c2'],trim:'#1f3f8a',roof:'parapet',entry:'plain',accent:'#e8742c',site:'pylon',fit:small,fuel:{fascia:'#e8e6e0',stripe:'#e8742c',second:'#1f3f8a'}}),
  // Motor trade.
  R('autozone',/^auto ?zone\b/,{text:'AutoZone',ink:'#e8742c',wall:['block','#e8e2d7'],trim:'#c1272f',roof:'parapet',entry:'plain',signHeight:1.05,visor:'#b62b25',accent:'#c1272f',stripes:['#ea7927','#db3724'],stripeHeight:.26,site:'pylon',panel:'#f1efe9',fit:[400,1500]}),
  R('oreilly',/^o ?reilly( auto.*)?$/,{text:"O'Reilly AUTO PARTS",ink:'#f3f3ef',panel:'#1f7a3a',wall:['block','#ddd7c6'],trim:'#1f7a3a',roof:'parapet',entry:'plain',signHeight:.98,accent:'#c1272f',stripes:['#1f7a3a','#c1272f'],site:'pylon',fit:[400,1500]}),
  R('advanceauto',/^advance auto parts\b/,{text:'Advance Auto Parts',ink:'#f3f3ef',panel:'#c1272f',wall:['block','#c9c0ae'],trim:'#1d1d1f',roof:'parapet',entry:'plain',accent:'#c1272f',stripes:['#c1272f'],site:'pylon',fit:[400,1500]}),
  R('napa',/^napa( auto.*)?$/,{text:'NAPA AUTO PARTS',ink:'#f2d01e',panel:'#1f3f8a',wall:['block','#c9c0ae'],trim:'#1f3f8a',roof:'parapet',entry:'plain',accent:'#1f3f8a',stripes:['#1f3f8a'],site:'pylon',fit:[250,1800]}),
  R('jiffylube',/^jiffy lube\b/,{text:'jiffy lube',ink:'#b3202a',panel:'#f3f1ec',wall:['block','#cfc5b1'],trim:'#8f2a26',roof:'parapet',entry:'plain',accent:'#8f2a26',stripes:['#b3202a'],site:'pylon',fit:[120,500],bays:3}),
  R('valvoline',/^valvoline\b/,{text:'Valvoline',ink:'#f3f3ef',panel:'#1f4f9c',wall:['block','#cfc5b1'],trim:'#c1272f',roof:'parapet',entry:'plain',accent:'#c1272f',stripes:['#1f4f9c'],site:'pylon',fit:[120,500],bays:3}),
  R('discounttire',/^discount tire\b/,{text:'DISCOUNT TIRE',ink:'#f3f1ec',panel:'#c1272f',wall:['block','#cfc5b1'],trim:'#1d1d1f',roof:'parapet',entry:'tower',accent:'#b9ad98',stripes:['#c1272f'],site:'pylon',fit:[400,1200],bays:5}),
  R('firestone',/^firestone\b/,{text:'Firestone',ink:'#f3f1ec',panel:'#b3202a',wall:['brick','#8a7562'],trim:'#b3202a',roof:'parapet',entry:'tower',accent:'#b3202a',site:'pylon',fit:[400,1200],bays:6}),
  // Banks, post, medical, hotels.
  R('wellsfargo',/^wells fargo\b/,{text:'WELLS FARGO',ink:'#f2c81e',panel:'#a3242a',wall:['brick','#8a7562'],base:['stone','#8f877a'],trim:'#5a4f45',roof:'parapet',entry:'tower',accent:'#8f877a',site:'monument',fit:small}),
  R('chase',/^chase( bank)?$|^jpmorgan chase/,{text:'CHASE',ink:'#f3f3ef',panel:'#1c4f9c',wall:['stone','#a3998a'],trim:'#1f2f4a',roof:'parapet',entry:'tower',accent:'#4a5560',site:'monument',fit:small}),
  R('bofa',/^bank america\b/,{text:'BANK OF AMERICA',ink:'#1c3f7c',wall:['stone','#b3ada2'],trim:'#8f8b84',roof:'parapet',entry:'tower',accent:'#a3998a',stripes:['#b3202a'],site:'monument',fit:small}),
  R('usbank',/^u ?s ?bank\b/,{text:'us bank',ink:'#f3f3ef',panel:'#1c3f7c',wall:['brick','#75564a'],base:['stone','#8f877a'],trim:'#1c3f7c',roof:'parapet',entry:'tower',accent:'#8f877a',site:'monument',fit:small}),
  R('pnc',/^pnc( bank)?\b/,{text:'PNC BANK',ink:'#e8742c',panel:'#2a3f5a',wall:['stone','#a3998a'],trim:'#2a3f5a',roof:'parapet',entry:'tower',accent:'#4a5560',site:'monument',fit:small}),
  R('tdbank',/^td bank\b/,{text:'TD Bank',ink:'#f3f3ef',panel:'#2f7a3a',wall:['brick','#75564a'],trim:'#2f7a3a',roof:'parapet',entry:'tower',accent:'#8f877a',site:'monument',fit:small}),
  R('usps',/^(us|united states|usps).*(postal service|post office)\b|^usps\b|^post office$/,{text:'UNITED STATES POSTAL SERVICE',ink:'#1f3f7c',wall:['brick','#7a4f42'],trim:'#1f3f7c',roof:'parapet',entry:'plain',accent:'#1f3f7c',site:'monument',fit:[150,6000]}),
  R('statefarm',/^state farm\b/,{text:'State Farm',ink:'#c1202c',wall:['brick','#8a7562'],trim:'#8f2a26',roof:'parapet',entry:'plain',accent:'#8f2a26',site:'monument',fit:small}),
  R('hampton',/^hampton (inn|by)\b/,{text:'Hampton Inn',ink:'#f3f3ef',panel:'#1f3f7c',wall:['eifs','#d6cbb7'],base:['stone','#8f877a'],trim:'#5a4f45',roof:'parapet',entry:'portal',accent:'#8f877a',site:'pylon',hotel:true}),
  R('holidayinn',/^holiday inn\b/,{text:'Holiday Inn Express',ink:'#f3f3ef',panel:'#1f4f9c',wall:['eifs','#d6cbb7'],base:['stone','#8f877a'],trim:'#2f6b3a',roof:'parapet',entry:'portal',accent:'#8f877a',site:'pylon',hotel:true}),
  R('marriott',/^(courtyard|fairfield inn|residence inn|springhill|towneplace|marriott)\b/,{text:'',ink:'#f3f3ef',panel:'#3a3f46',wall:['eifs','#cfc5b1'],base:['stone','#8f877a'],trim:'#4a4742',roof:'parapet',entry:'portal',accent:'#8f877a',site:'monument',hotel:true}),
  R('bestwestern',/^best western\b/,{text:'Best Western',ink:'#f3f3ef',panel:'#1f4f8f',wall:['eifs','#d6cbb7'],trim:'#b3202a',roof:'parapet',entry:'portal',accent:'#8f877a',site:'pylon',hotel:true}),
  R('laquinta',/^la quinta\b/,{text:'LA QUINTA',ink:'#f3f3ef',panel:'#1f6b5a',wall:['stucco','#dcd2bf'],trim:'#c9a23a',roof:'parapet',entry:'portal',accent:'#8f877a',site:'pylon',hotel:true}),
  R('motel6',/^motel 6\b/,{text:'Motel 6',ink:'#c1202c',panel:'#f1efe9',wall:['stucco','#dcd2bf'],trim:'#1f4f9c',roof:'parapet',entry:'plain',accent:'#c1202c',stripes:['#c1202c','#1f4f9c'],site:'pylon',hotel:true}),
  R('super8',/^super 8\b/,{text:'Super 8',ink:'#f2c81e',panel:'#a3242a',wall:['stucco','#dcd2bf'],trim:'#7a2e26',roof:'hip',tint:'#7a3f34',entry:'gable',accent:'#a3242a',site:'pylon',hotel:true}),
];

// Fallback finishes. The category label is only used when no name is available.
const kit=(id,label,categories,fit,material,entry,extra={})=>({
  id,label,categories:categories.split(' '),fit,entry,
  ink:'#f5f3ed',panel:'#404647',wall:[material,'#cdc7bc'],base:['stone','#8b847a'],
  trim:'#535858',accent:'#746e65',roof:'parapet',site:'monument',...extra,
});

export const KITS=[
  kit('fast-food','Food','fast_food fast_food_restaurant burger_restaurant hamburger_restaurant chicken_restaurant sandwich_shop drive_in_restaurant', [70,940],'panel','portal',{food:true,drive:true}),
  kit('coffee','Coffee','coffee_shop coffeeshop coffee_stand coffee_tea coffee_and_tea cafe', [24,350],'batten','awning',{food:true,drive:true,awning:'#605b53'}),
  kit('pharmacy','Pharmacy','pharmacy drugstore drug_store chemist', [240,2600],'brick','tower',{drive:true,wall:['brick','#a27e69']}),
  kit('big-box','Store','department_store superstore warehouse_store wholesale_store home_improvement_store hardware_store furniture_store electronics_store doityourself', [1500,60000],'tilt','portal',{site:'pylon'}),
  kit('fuel','Fuel','gas_station fuel fueling_station petrol_station truck_stop service_station', [38,1500],'block','plain',{site:'pole',fuel:{fascia:'#deddd6',stripe:'#535858'}}),
  kit('bank','Bank','bank bank_or_credit_union bank_credit_union credit_union', [120,1600],'stone','portal'),
  kit('discount','Discount','discount_store dollar_store variety_store variety', [280,3000],'metal','plain',{site:'pylon'}),
  kit('parts','Auto Parts','auto_parts auto_parts_store automotive_parts_store car_parts car_accessories', [160,2800],'block','portal',{base:['brick','#886d60']}),
  kit('dining','Dining','restaurant american_restaurant family_restaurant casual_dining diner pizza_restaurant pizzeria steakhouse eatery', [115,1500],'brick','gable',{wall:['brick','#937364'],food:true,awning:'#575d58',roof:'hip',tint:'#635e57'}),
  kit('grocery','Grocery','supermarket grocery grocery_store grocery_stores greengrocer food_market hypermarket', [350,32000],'brick','tower',{wall:['brick','#a88a71'],site:'pylon'}),
  kit('service','Auto Service','tire_shop tire_dealer tire_store tires tyres oil_change oil_change_station oil_change_service', [80,2200],'block','plain',{bays:5}),
  kit('convenience','Food Store','convenience convenience_store minimarket', [45,950],'brick','plain',{wall:['brick','#998174'],awning:'#626456'}),
];

export const CATALOGUE=[...BRANDS,...KITS];
const byId=new Map(CATALOGUE.map(r=>[r.id,r]));
export const recipeById=id=>byId.get(id) ?? null;

// Overture taxonomy.primary, then more general ancestors. OSM shop and
// amenity values are matched as whole keys, never substrings of names.
const types=new Map();
for (const kit of KITS) for (const value of kit.categories) types.set(value,kit.id);
for (const value of ['clinic','doctors','doctor','doctors_office','dentist','dental_clinic','medical_clinic','medical_office','outpatient_care_facility','urgent_care','physicians_office']) types.set(value,'medical');
for (const value of ['office','office_building','business_center','office_park','corporate_office']) types.set(value,'office');
for (const value of ['retail','retail_store','clothing_store','clothes','florist','bakery','hairdresser','hair_salon','barber_shop','beauty_salon','nail_salon','bookstore','books','boutique','laundry','dry_cleaning','liquor_store','hardware','car_repair','car_wash','automotive_repair','car_dealer','shopping_center','shopping_mall']) types.set(value,'retail');

export function commercialType(p) {
  if (!p || /^(atm|parking|vending_machine|charging_station)$/.test(p.category)) return '';
  const direct=types.get(p.amenity) || types.get(p.shop) || types.get(p.category);
  if (direct) return direct;
  if (p.shop && !/^(no|vacant|closed|disused)$/.test(p.shop)) return 'retail';
  for (const key of p.kinds ?? []) if (types.has(key)) return types.get(key);
  return '';
}