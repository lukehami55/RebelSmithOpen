// The look of surfaces (?surface=..., qa): what is laid over the ground's, the walls', the roofs' and the grass's own shaders. look.patch(program, name)
// changes a program's text before it is compiled; look.key tells its programs apart. Nothing is asked for unless the address says so.
export const look={key:'',patch:null};
export const lookKey=()=>look.key;
export const relook=(program,name)=>{look.patch?.(program,name);};
globalThis.rebelLook=look;
