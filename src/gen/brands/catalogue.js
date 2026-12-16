// Public-facing type words only. No business name, brand, logo or company palette
// enters the kit. The first category doubles as the catalogue preview fixture.
const kit=(id,text,categories,fit,material,entry,extra={})=>({
  id,text,categories:categories.split(' '),fit,entry,
  ink:'#f5f3ed',panel:'#404647',wall:[material,'#cdc7bc'],base:['stone','#8b847a'],
  trim:'#535858',accent:'#746e65',roof:'parapet',site:'monument',...extra,
});

export const CATALOGUE=[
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

const byId=new Map(CATALOGUE.map(r=>[r.id,r]));
export const recipeById=id=>byId.get(id) ?? null;

// Overture taxonomy.primary, then more general ancestors. OSM shop and
// amenity values are matched as whole keys, never substrings of names.
const types=new Map();
for (const kit of CATALOGUE) for (const value of kit.categories) types.set(value,kit.id);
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