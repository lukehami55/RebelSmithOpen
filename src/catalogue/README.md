# Catalogue descriptors

One array per file, read by `tools/catalogue`. They document the kits; the game never imports them.

```
{
  id:'solar.roofArray',            // unique; the instanced kind when the entry is one kind
  kinds:['solar.panel', ...],      // instanced kinds the entry covers (may be empty)
  family:'Rooftops',               // shelf in the catalogue
  name:'Rooftop solar array',      // plain words
  what:'One sentence.',
  evidence:['Aerial photo: dark blue-black rectangles on a roof', 'Map: power=generator'],
  source:['src/gen/rooftop/plan-solar.js:12'],
  isNew:true,                      // added by this round
  options:[                        // every trait the generator REALLY varies, or that the piece really supports
    {key:'rows', label:'Rows', type:'range', min:1, max:40, step:1, unit:'', default:4, set:'observed', note:''},
    {key:'frame', label:'Frame colour', type:'color', default:'#222222', choices:[{value:'#222222',label:'Black'}], set:'region'},
    {key:'form', label:'Form', type:'choice', default:'flat', choices:[{value:'flat',label:'Flat roof, tilted'}], set:'map'},
    {key:'lit', label:'Lit at night', type:'toggle', default:false, set:'fixed'},
  ],
  fixed:['Panel size 1.05 x 2.0 m'], // what cannot change today
  preview(o) {return {instances:[{kind,x,y,z,yaw,scale:[1,1,1],variant:0,extra:0,tint:[r,g,b]}], meshes:[MeshPacket]};},
}
```

`set` says who decides the value in the game: `observed` (photo, infrared, LiDAR, elevation), `map` (tags and outlines), `region`,
`seeded` (a stable random pick), `context` (from neighbours), `manual` (the piece supports it, no planner sets it yet).
`preview(options)` is pure and worker-safe: it must build the same thing the game would, through the kit's own plan or assemble
functions where possible, on flat ground at y 0 around the origin. Never invent an option that `preview` ignores.
