// Art of Living Bangalore Ashram, digitised from the official visitor map
// https://bangaloreashram.org/general-guidelines/  (the map itself says "Not to Scale")
// Units: pixels of the map scaled to 1900px wide. WEST is up (-y), NORTH is right (+x).
export const SCALE = 0.6, ORIGIN = [1000, 740];
export const W = (px, py) => [(px - ORIGIN[0]) * SCALE, (py - ORIGIN[1]) * SCALE]; // -> world x,z
export const toPx = (x, z) => [x / SCALE + ORIGIN[0], z / SCALE + ORIGIN[1]];

// kind: public | ashram | walk (narrow, still drivable in game). w = width in world units.
export const ROADS = [
  { name: 'Pipeline Road', kind: 'public', w: 11, pts: [[-250,370],[2150,370]] },
  { name: 'Public Road', kind: 'public', w: 10, pts: [[1773,-150],[1773,1097]] },
  { name: 'Kanakapura Road', kind: 'public', w: 14, pts: [[2150,1097],[1530,1097],[1465,1118],[975,1500]] },
  { name: 'Ashram Kitchen Road', kind: 'public', w: 10, pts: [[975,1500],[440,1500],[440,720],[455,620],[500,510],[560,430],[640,370]] },
  { name: 'Main Avenue', kind: 'ashram', w: 9, concrete: true, pts: [[1630,1086],[1630,733],[1013,733],[768,735]] },
  { name: 'Setu Bridge', kind: 'ashram', w: 9, bridge: true, pts: [[670,737],[330,737]] },
  { name: 'Annapoorna Loop', kind: 'walk', w: 7, pts: [[330,737],[250,737],[250,900],[285,937],[440,937]] },
  { name: 'Aparna Path', kind: 'walk', w: 6, pts: [[250,737],[250,600],[320,495],[414,488],[466,585]] },
  { name: 'Gate 4 Road', kind: 'ashram', w: 9, concrete: true, pts: [[1013,370],[1013,733]] },
  { name: 'Yagnashala Road', kind: 'ashram', w: 7, concrete: true, pts: [[1013,461],[1690,461]] },
  { name: 'Mantap Ring', kind: 'ashram', w: 7, pts: [[440,711],[474,700],[510,590],[600,470],[720,418],[815,408],[910,424],[962,446],[994,469],[1011,502]] },
  { name: 'Kutir Road', kind: 'ashram', w: 7, pts: [[474,700],[512,735],[535,790],[535,1455],[632,1455],[632,1500]] },
  { name: 'Annapoorna Kitchen Lane', kind: 'ashram', w: 7, pts: [[440,711],[422,709],[402,709]] },
  { name: 'Gate 2 Road', kind: 'ashram', w: 6, pts: [[440,1127],[478,1117],[512,1097],[531,1066],[535,1030]] },
  { name: 'Cafe Road', kind: 'ashram', w: 7, pts: [[1385,733],[1320,775],[1297,835],[1297,1046]] },
  { name: 'Saraswati Road', kind: 'ashram', w: 7, pts: [[1297,912],[962,912]] },
  { name: 'Saraswati Hall Road', kind: 'ashram', w: 6, pts: [[1172,912],[1172,957]] },
  { name: 'Pharmacy Road', kind: 'walk', w: 5.5, concrete: true, pts: [[1372,712],[1367,697],[1358,684],[1338,677],[1212,677]] },
  { name: 'Vishala Lane', kind: 'walk', w: 4.8, red: true, pts: [[1304,812],[1264,812],[1246,802],[1240,790],[1240,774]] },
  { name: 'Maitreyi Road', kind: 'ashram', w: 7, pts: [[1172,370],[1172,70]] },
  { name: 'Basava Loop', kind: 'ashram', w: 7, pts: [[1172,325],[1680,325],[1680,188],[1298,188],[1298,240],[1172,240]] },
  { name: 'Basava Cross', kind: 'ashram', w: 7, pts: [[1535,188],[1535,325]] },
  { name: 'Gaushala Road', kind: 'ashram', w: 7, pts: [[497,370],[497,90],[562,90],[562,66]] },
  { name: 'Dome Junction', kind: 'walk', w: 9, concrete: true, pts: [[1630,757],[1630,731]] },
  { name: 'Madhurya Road', kind: 'ashram', w: 6.5, grey: true, pts: [[1297,828],[1470,828],[1600,834],[1630,834]] },
  { name: 'Juice Center Road', kind: 'walk', w: 6.5, mud: true, pts: [[1630,941],[1491,941],[1491,829]] },
  { name: 'Vrindavan Road', kind: 'ashram', w: 7, concrete: true, pts: [[1608,733],[1644,729],[1668,710],[1682,679],[1689,640],[1690,595],[1687,545],[1679,505],[1665,476],[1645,461]] },
  { name: 'Offices Road', kind: 'walk', w: 6.5, concrete: true, pts: [[1680,461],[1712,461],[1727,474],[1727,626]] },
  { name: 'Gate 7 Entry', kind: 'ashram', w: 7, concrete: true, pts: [[1727,515],[1773,515]] },
  { name: 'Parking', kind: 'walk', w: 6.5, concrete: true, pts: [[1630,835],[1742,835],[1742,790],[1630,790]] },
  { name: 'Reception Road', kind: 'walk', w: 6, concrete: true, pts: [[1632,1040],[1648,1012],[1664,982],[1664,946],[1630,946]] },
  { name: 'Christmas Tree Circle', kind: 'walk', w: 6, concrete: true, pts: [[766.0,735.0],[765.5,738.6],[764.1,742.0],[761.9,744.9],[759.0,747.1],[755.6,748.5],[752.0,749.0],[748.4,748.5],[745.0,747.1],[742.1,744.9],[739.9,742.0],[738.5,738.6],[738.0,735.0],[738.5,731.4],[739.9,728.0],[742.1,725.1],[745.0,722.9],[748.4,721.5],[752.0,721.0],[755.6,721.5],[759.0,722.9],[761.9,725.1],[764.1,728.0],[765.5,731.4],[766.0,735.0]] },
  { name: 'Mantap Road', kind: 'ashram', w: 7, concrete: true, pts: [[1006,733],[982,722],[964,700],[952,672],[947,640],[946,600],[938,564],[915,534],[866,520],[817,534],[794,564],[786,600],[788,640],[792,690],[794,733]] },
  { name: 'VDS Road', kind: 'walk', w: 5, red: true, pts: [[1240,733],[1240,776],[1190,776]] },
  { name: 'Divine Hall Road', kind: 'walk', w: 6, concrete: true, pts: [[1372,733],[1372,712]] },
  { name: 'Cottage Road', kind: 'ashram', w: 6, concrete: true, pts: [[800,370],[800,300],[792,262],[768,236],[746,206],[738,172]] },
  { name: 'Radha Kunj Road', kind: 'ashram', w: 7, pts: [[632,370],[632,187],[520,187],[520,160],[497,160]] },
  { name: 'Gate 6 Road', kind: 'ashram', w: 6, concrete: true, pts: [[1433,370],[1433,461]] },
  { name: 'Bus Yard Lane', kind: 'walk', w: 6, pts: [[1491,941],[1491,1016]] }, // inside Gate 5, on the left: the yard where the ashram buses stand
];

// Setu Bridge deck profile (px along x): ramp up, flat over Kitchen Road and Kutir Road, ramp down.
export const BRIDGE = { y: 737, from: 670, upEnd: 560, downStart: 425, to: 330, lift: 5.6, half: 5 };

// White lotus arches over the main avenue after Gate 5 (map y of each)
export const ARCHES = [1003, 984, 965, 928, 909, 890, 871];
// The same arches along the climb from the Information dome toward the Divine Services Hall (map x of each)
export const ARCHES_WEST = [1586, 1562, 1538, 1514, 1490, 1466, 1442, 1418];
// Dense jungle on the left of that climb: [px, py, width px, depth px]
// Steps from the open space at Gate 3 up through the jungle to the Mantap; the first FLIGHT units are the stairs.
export const VM_STEPS = { a: [520,686], b: [783,622], flight: 52, low: -6.2, mid: 3.6, rest: [22, 30], restY: -1.2 };
export const JUNGLE = [1503, 786, 200, 74];
export const JUNGLES = [JUNGLE, [1173,877,34,50], [1118,800,170,9], [1267,799,54,42], [1395,862,182,54],[957,420,92,76],[986,610,36,190],[588,862,72,232],[588,1112,72,254],[1455,905,40,66],[1556,985,34,62],[705,1080,100,150],[745,1290,100,190]]; // the other two line the road between the upper cafe and the Trust Office

// Paved areas kept clear of plants: parking bays and the open space by the chowk. [px, py, width px, depth px]
// Building fronts open straight onto the road: no kerb there. px, py, w, d, side of the road (1 = right on the map, -1 = left, 2 = down, -2 = up, 0 = both)
export const OPEN = [[1318,798,46,44,1],[1290,852,24,48,-1],[1239,918,96,20,2],[1370,700,64,30,0],[1262,684,152,22,2],[1386,824,116,14,-2],[1105,918,86,20,2],[1306,1042,24,26,1],[1288,1042,24,26,-1],[966,918,52,20,2],[966,906,52,20,-2],[1212,775,50,24,0],[1267,816,46,16,2],[1537,461,46,20,-2],[495,636,50,72,0],[490,702,64,52,0],[486,729,40,10,-1],[405,703,24,46,0],[508,766,44,54,-1],[528,930,30,246,-1],[1175,461,17,20,2]];
export const PAVED = [[1684,779,84,11],[1684,801,84,11],[1684,824,84,11],[1684,846,84,11],[1120,774,34,34],[1609,1044,26,24],[1605,1067,24,20],[1612,983,21,80],[1666,954,54,104],[1646,1018,14,24],[1630,712,30,26],[1607,929,30,15],[1716,453,38,30],[1730,466,11,56],[1733,580,5,92],[1667,585,40,7],[1268,725,152,6],[1262,744,24,8],[1210,775,46,31],[1006,752,54,26],[1047,447,60,20],[1086,748.5,106,17],[960,602,17,42],[752,735,18,18],[727,735,34,40],[1034,562,30,16],[1368,703,58,34],[1319,798,30,42],[1277,852,38,52],[1262,930,48,30],[1212,920,30,8],[1105,919,86,8],[1386,819,116,8],[1262,684,152,22],[950,760,52,38],[1297,1049,64,38],[958,912,56,50],[908,912,48,48],[990,862,250,84],[1168,956,36,32],[1267,822,46,14],[1355,743,8,6],[1537,434,46,42],[1458,470.5,340,8],[478,636,40,76],[511,641,54,68],[1175,495,20,58],[494,700,66,44],[484,768,50,56],[528,930,10,246],[560,1368,30,14],[1559,1069,60,29],[484,722,40,22],[408,703,22,40],[551,358,78,12],[543,163,24,17],[543,176,8,14],[922,600,26,8],[590,1368,39,39],[596,168,20,15],[524,130,20,15],[648,203,12,24],[572,164,6,34],[1082,682,6,88],[1240,132,42,38],[607,266,42,46],[1231,897,20,18],[506,1318,34,50],[562,48,90,44],[384,832,22,30],[1500,985,62,68]];
// Fenced yards: px, py, width px, depth px. The Hattishala (elephants) is on the right of the Radha Kunj mantap, the horses are near the Gaushala.
export const YARDS = { elephants: [684,313,66,40], horses: [430,78,66,46] };
// Shakti Kutir: the walled garden [px, py, w, d]; the gate is in the middle of the side towards the climb to Sumeru Mantap. The place is assumed.
export const KUTIR = [570,1292,46,58];
// Two footbridges to the roof garden of Dhyan Mandir, from the ground (a) to the roof (b): opposite the Art of Living Store, and beside the Sumeru Holidays parking.
// `from` is where the paved path to each bridge leaves the road.
export const ROOF_WAYS = [{ from: [1082, 723], a: [1082, 638], b: [1082, 592] }, { from: [1364, 682], a: [1350, 667], b: [1262, 592] }];

export const LAKES = [
  { name: 'Guru Paduka Vanam', blobs: [[1522,585,42],[1492,586,33],[1464,587,22]] },
  { name: 'Radha Kunj Lake', blobs: [[546,228,32],[562,212,22],[543,270,29]] },
];

export const GATES = [
  { name: 'Gate 5 · Main Entrance', at: [1630,1046], ry: 0, w: 14, check: true, left: true }, { name: 'Gate 7', at: [1755,515], ry: 1.5708, w: 10 }, { name: 'Gate 4', at: [1013,392], ry: 0, w: 13 },
  { name: 'Maitreyi Gate', at: [1172,350], ry: 0, w: 11 }, { name: 'Gate 3', back: true, iron: true, at: [463,703], ry: 1.35, w: 10 },
  { name: 'Annapoorna Gate 2', at: [418,937], ry: 1.5708, w: 10 }, { name: 'Gate 2', at: [470,1118], ry: 1.3, w: 9 },
  { name: 'Gate 1', swing: true, at: [632,1478], ry: 0, w: 11 }, { name: 'Aparna Gate', at: [448,552], ry: 1.05, w: 9 },
  { name: 'Radha Kunj Gate', at: [632,350], ry: 0, w: 11 }, { name: 'Gaushala Gate', at: [497,350], ry: 0, w: 11 },
  { name: 'Kitchen Gate', iron: true, back: true, at: [418,709], ry: -1.5708, w: 10 }, // straight across the road from Gate 3, the same kind of gate
  { name: 'Gate 6', at: [1433,392], ry: 0, w: 9 }, // between Yagnashala C and D
];

// style: block (accommodation) | tile (terracotta roof) | green (green roof) | kutir (round, domed) | gazebo
// [name, style, px, py, width px, depth px, height units]
export const BUILDINGS = [
  ['Yagnashala A','block',1222,422,90,32,11],['Yagnashala B','block',1318,422,60,32,11],['Yagnashala C','block',1393,422,60,32,11],['Yagnashala D','block',1473,422,60,32,11],['Vrindavan','block',1657,423,159,32,12],
  ['Basava Accommodation','block',1505,145,370,34,13],
  ['Basava Bungalow 5','tile',1347,290,30,20,5],['Basava Bungalow 4','tile',1388,290,30,20,5],['Basava Bungalow 3','tile',1427,290,30,20,5],['Basava Bungalow 2','tile',1473,290,30,20,5],['Basava Bungalow 1','tile',1575,290,30,20,5],['Basava Hall','tile',1632,285,38,28,6],
  ['Basava Small B','block',1712,207,16,48,8],['Basava Small A','block',1712,280,16,44,8],
  ['Anamika Hall','tile',1242,275,80,26,6],['Tripura Building','block',1240,205,66,36,9],
  ['Shiva Temple Hall','tile',1148,82,20,30,6],['Kapila & Vivaswan Halls','tile',1146,135,24,46,6],
  ['Aparna Accommodation','block',325,420,240,30,14],['Aparna Wing','block',196,560,28,180,14],['Padmini Accommodation','block',150,800,34,150,13],['Therapist Building','block',112,470,80,28,10],
  ['Vishala Express & AOL Store','green',358,666,84,18,5],
  ['Vasuki','block',515,930,20,240,10.8],['Annapoorna Kitchen','block',375,703,44,38,10.8],['Aditi','block',153,925,36,40,9],['Aditya Hall','green',205,925,16,36,5],['Shankara Block','block',60,1005,46,50,9],['Trotakacharya Kutir','block',120,1010,40,34,9],
  ['Central Store','green',250,1060,28,60,6],['Tulasi Hall','green',352,1116,110,24,7],
  ['Saraswati Hall','tile',1105,971,90,30,4.6],['Art of Living Trust Office','tile',1105,929,84,17,5],['Residence','block',1212,932,28,20,6],
  ['Kaveri','tile',680,925,62,46,9],['Badri Vishala','block',668,868,16,36,6],['Maitreyi Hall','tile',1100,331,84,24,6],['Kaivalya','tile',700,828,24,48,6],['Vaibhavi','block',704,782,32,18,5],
  ['Vishala Dormitory','tile',1192,1020,150,26,7],['Vishala Dormitory North','tile',1232,976,82,20,7],['Yogini','block',1297,1085,130,32,13],
  ['VDS Office','block',1208,806,42,30,7],['Art of Living Store','tile',1068,772,56,30,6],['B-Yogi','tile',1156,768,32,26,5],
  ['New Divine Services · Madhurya','tile',1386,799,112,30,6],['Transport Department','tile',1434,992,22,32,5],
  ['Vishala Bistro','tile',1549,1055,29,13,4],
  ['Kashyapa Hall','tile',692,735,28,66,7],
  ['Divine Services Hall','green',1268,708.5,150,28,7],
  ['Juice Center','tile',566,692,14,10,4],
  ['Panchakarma','tile',557,336,38,30,7],['Krishna Hall','tile',686,268,26,18,5],['VDS & Conference Hall','tile',674,235,24,24,5],
  ['Vedabhavanam','tile',570,132,36,14,5],['Sri Pratapa Ganapati','tile',543,163,22,15,7],['Devi Hall','tile',596,168,17,12,5],['Havan Hall','tile',524,130,17,12,5],['Gurukul Offices','tile',648,203,8,22,4],
  ['Gurukul Cottage 1','tile',668,172,26,20,5],['Gurukul Cottage 2','tile',694,156,26,20,5],['Gurukul Cottage 3','tile',722,140,26,20,5],
  ['Gokul 2','block',414,185,18,24,7],['Gokul 1','block',414,214,18,20,7],['Kovilakam','tile',368,214,20,16,5],['Balaji','tile',354,238,20,16,5],['Maharaja','tile',333,258,30,20,6],['Godha Vanam','tile',378,290,32,32,6],['Meera Vanam','tile',378,329,32,32,6],
  ['Sri Sri Publication & Media','block',1744,450,18,84,11],['Sumeru Realty','block',1744,580,18,90,11],
  ['Adishesha','block',512,1155,18,60,7.2],['Vasista','block',511,1246,18,60,10.8],['Shakti Kutir','tile',580,1292,20,42,6.6],['Post Office','tile',572,1435,24,14,4.2],['State Bank of India','block',600,1435,24,14,4.4],['Gargi Hall','green',606,1246,34,34,6],['Mahalakshmi Mantap','green',506,1318,28,40,6],['VVKI','block',588,1476,46,14,5],
  ['Arundhati Offices','block',657,1380,14,170,6],['Permaculture Hut','kutir',455,145,26,26,5],
  ...[['Nandi',778],['Siddhi',823],['Riddhi',862],['Karthik',906],['Ganesh',946]].map(([n,y])=>[n,'kutir',577,y,25,25,5]),
  ...[['Radha',998,585],['Meera',1020,585],['Parvathi',1019,663],['Siva',1052,663],['Gurunanak',1084,663]].map(([n,y,x])=>[n,'kutir',x,y,15,15,3.6]),
  ['Buddha','block',583,1055,14,34,5],['Mahavir','block',583,1092,14,32,5],['Old Shakti Kutir','kutir',553,1410,18,18,4],
];
// Gazebos around Guru Paduka Vanam
export const GAZEBOS = [[1449,522],[1512,497],[1430,655],[1484,676],[1540,692],[1666,558],[1666,612],[1708,491],[1708,509.5],[1708,528],[1708,546.5],[1708,565],[1708,583.5],[1708,602]];

// stop = where a vehicle pulls up. Facts come only from the pages of bangaloreashram.org or the map itself.
export const PLACES = {
  reception: { name: 'Reception', at: [1722,943], stop: [1664,962], fact: 'Every walking distance in the visitor guide is measured from here.' },
  plants: { name: 'Ashram Plants Shop', at: [1577,880], stop: [1630,870], minor: true },
  cafe: { name: 'Vishala Cafe, upper', at: [1271,852], stop: [1297,855], fact: 'A 400 m stroll from Reception.' },
  infocenter: { name: 'Information Center', at: [1602,1012], stop: [1630,1012], r: 7, fact: 'The small round building on the left, just before Vishala Cafe.' },
  gatecafe: { name: 'Vishala Cafe, Gate 5', at: [1598,972], stop: [1630,972], r: 9, fact: 'On the left after Gate 5, just past the round Information Center.' },
  juice: { name: 'Juice Center', at: [1603,922], stop: [1606,941], r: 9, fact: 'The tin-roofed counter facing Vishala Cafe. The road beside it leads to the upper cafe and VDS.' },
  dome: { name: 'Information Dome', at: [1630,711], stop: [1630,748], r: 11, fact: 'The round white desk where the avenue ends. Left for the Mantap, right for Gate 7 and Vrindavan.' },
  gate7: { name: 'Gate 7', at: [1755,515], stop: [1727,515], fact: 'Between Sumeru Realty and Sri Sri Publication & Media, facing Vrindavan.' },
  divine: { name: 'Divine Services Hall', at: [1268,708], stop: [1300,733], fact: 'On the right as the road climbs from Guru Paduka Vanam.' },
  trust: { name: 'Art of Living Trust Office', at: [1105,929], stop: [1105,912], r: 9, fact: 'Saraswati Hall stands just behind it.' },
  secretary: { name: 'Kaveri Office', at: [908,912], stop: [962,912], r: 12, fact: 'Also the Secretary Office. The road ends here, above the amphitheatre, with Vishalakshi Mantap beyond.' },
  saraswati: { name: 'Saraswati Hall', at: [1105,971], stop: [1172,952], r: 9, fact: 'Behind the Art of Living Trust Office, on lower ground.' },
  pharmacy: { name: 'Pharmacy', at: [1312,692], stop: [1312,677], r: 7, fact: 'On the lower floor of the Divine Services Hall, reached from the Sumeru Holidays parking.' },
  maintenance: { name: 'Maintenance Office', at: [1232,692], stop: [1232,677], r: 7, fact: 'Next to the Pharmacy, under the Divine Services Hall.' },
  yogini: { name: 'Yogini', at: [1297,1085], stop: [1297,1044], r: 11, fact: 'A residential building. The road ends here.' },
  kashyapa: { name: 'Kashyapa Hall', at: [692,735], stop: [766,735], r: 16, fact: 'The road ends here. Go round the tree and come back.' },
  chowk: { name: 'The Chowk', at: [1013,733], stop: [1050,733], fact: 'Dhyan Mandir on one side, the Art of Living Store and information desk on the other.' },
  gpv: { name: 'Guru Paduka Vanam', at: [1500,585], stop: [1540,733], r: 30, fact: 'A garden amphitheatre around a lake, 350 m from Reception.' },
  dhyan: { name: 'Dhyan Mandir', at: [1175,560], stop: [1014,562], fact: 'Home of evening satsang: 6:30 to 8 PM, and from 6 PM on Sundays.' },
  vm: { name: 'Vishalakshi Mantap', at: [866,600], stop: [946,612], r: 30, fact: '650 m from Reception. Footwear comes off before you enter.' },
  setu: { name: 'Setu Bridge', at: [480,737], stop: [490,737], r: 16, fact: 'It carries you over Ashram Kitchen Road to Annapoorna.' },
  annapoorna: { name: 'Annapoorna Dining Hall', at: [335,835], stop: [250,830], fact: 'The kitchen serves around 20,000 vegetarian meals a day.' },
  radha: { name: 'Radha Kunj', at: [598,232], stop: [632,235], fact: 'A tiled mantap beside a lake, 1.2 km from Reception.' },
  panchamrut: { name: 'Panchamrut', at: [588,302], stop: [632,305], fact: 'A place to eat near the lake, 900 m from Reception.' },
  gurukul: { name: 'Gurukul', at: [543,163], stop: [522,180], fact: 'Home of the Veda Agama Pathshala and the Sri Pratapa Ganapati temple.' },
  farm: { name: 'Permaculture Farm', at: [455,145], stop: [497,140], minor: true },
  gaushala: { name: 'Sri Sri Gaushala', at: [562,48], stop: [562,80], fact: 'The ashram cow shelter. Please do not feed the animals.' },
  shiva: { name: 'Sri Saamba Parameshwara Temple', at: [1243,75], stop: [1172,95], fact: 'The Shiva temple, on the western side of Pipeline Road.' },
  yoga: { name: 'Sri Sri School of Yoga', at: [1106,212], stop: [1172,215], fact: 'Halls set around a green courtyard, next to Jaimini Hall.' },
  mahalakshmi: { name: 'Mahalakshmi Mantap', at: [506,1318], stop: [535,1318], r: 14, fact: 'On the right as the road climbs from Vasista towards Sumeru Mantap.' },
  panchakarma: { name: 'Panchakarma Wellness Center', at: [557,345], stop: [557,370], r: 12, fact: 'On the right of the main road, a little after Radha Kunj Gate.' },
  kitchen: { name: 'Annapoorna Kitchen', at: [385,703], stop: [424,709], r: 12, fact: 'Straight across the road from Gate 3. Meals for the dining hall are cooked here.' },
  bistro: { name: 'Café Vishala Bistro', at: [1562,1062], stop: [1562,1092], r: 10, fact: 'The cafe outside Gate 5, on the left before the gate. Granite tables under the trees, and a wood-fired pizza oven.' },
  shakti: { name: 'Shakti Kutir', at: [580,1292], stop: [535,1300], r: 9, fact: 'Private. Security lets you in only with an appointment from the Secretary Office.' },
  gate1: { name: 'Gate 1 · Post Office · SBI', at: [588,1438], stop: [588,1455], r: 10, fact: 'At the top of the hill, to the left of Sumeru Mantap.' },
  sumeru: { name: 'Sumeru Mantap', at: [590,1368], stop: [535,1368], fact: 'The very top of the hill. An open mantap among old trees and boulders, reached only by steps.' },
};
