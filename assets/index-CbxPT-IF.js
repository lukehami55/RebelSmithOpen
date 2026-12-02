(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))i(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&i(o)}).observe(document,{childList:!0,subtree:!0});function t(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function i(s){if(s.ep)return;s.ep=!0;const r=t(s);fetch(s.href,r)}})();const vm="modulepreload",xm=function(n,e){return new URL(n,e).href},wu={},_m=function(e,t,i){let s=Promise.resolve();if(t&&t.length>0){let l=function(u){return Promise.all(u.map(f=>Promise.resolve(f).then(d=>({status:"fulfilled",value:d}),d=>({status:"rejected",reason:d}))))};const o=document.getElementsByTagName("link"),c=document.querySelector("meta[property=csp-nonce]"),a=c?.nonce||c?.getAttribute("nonce");s=l(t.map(u=>{if(u=xm(u,i),u in wu)return;wu[u]=!0;const f=u.endsWith(".css"),d=f?'[rel="stylesheet"]':"";if(i)for(let p=o.length-1;p>=0;p--){const v=o[p];if(v.href===u&&(!f||v.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${u}"]${d}`))return;const h=document.createElement("link");if(h.rel=f?"stylesheet":vm,f||(h.as="script"),h.crossOrigin="",h.href=u,a&&h.setAttribute("nonce",a),document.head.appendChild(h),f)return new Promise((p,v)=>{h.addEventListener("load",p),h.addEventListener("error",()=>v(new Error(`Unable to preload CSS for ${u}`)))})}))}function r(o){const c=new Event("vite:preloadError",{cancelable:!0});if(c.payload=o,window.dispatchEvent(c),!c.defaultPrevented)throw o}return s.then(o=>{for(const c of o||[])c.status==="rejected"&&r(c.reason);return e().catch(r)})};const Gl="161",Mm=0,Eu=1,ym=2,Hl=1,bm=2,ii=3,fi=0,tn=1,xt=2,Li=0,cr=1,Au=2,Tu=3,Ru=4,Sm=5,ns=100,wm=101,Em=102,Cu=103,Pu=104,Am=200,Tm=201,Rm=202,Cm=203,nl=204,il=205,Pm=206,Lm=207,Dm=208,Im=209,Um=210,km=211,Nm=212,Fm=213,Om=214,Bm=0,zm=1,Gm=2,oa=3,Hm=4,Vm=5,Wm=6,Xm=7,Vl=0,qm=1,$m=2,Di=0,Ym=1,jm=2,Zm=3,md=4,Km=5,Jm=6,gd=300,dr=301,pr=302,aa=303,sl=304,wa=306,mr=1e3,dn=1001,rl=1002,Ht=1003,Lu=1004,Rr=1005,At=1006,ja=1007,Vn=1008,Ii=1009,Qm=1010,eg=1011,Wl=1012,vd=1013,Pi=1014,Pn=1015,Ui=1016,xd=1017,_d=1018,os=1020,tg=1021,pn=1023,ng=1024,ig=1025,as=1026,gr=1027,sg=1028,Md=1029,rg=1030,yd=1031,bd=1033,Za=33776,Ka=33777,Ja=33778,Qa=33779,Du=35840,Iu=35841,Uu=35842,ku=35843,Sd=36196,Nu=37492,Fu=37496,Ou=37808,Bu=37809,zu=37810,Gu=37811,Hu=37812,Vu=37813,Wu=37814,Xu=37815,qu=37816,$u=37817,Yu=37818,ju=37819,Zu=37820,Ku=37821,ec=36492,Ju=36494,Qu=36495,og=36283,eh=36284,th=36285,nh=36286,wd=3e3,cs=3001,ag=3200,cg=3201,Xl=0,lg=1,Mn="",Tt="srgb",qn="srgb-linear",ql="display-p3",Ea="display-p3-linear",ca="linear",ht="srgb",la="rec709",ua="p3",bs=7680,ih=519,ug=512,hg=513,fg=514,Ed=515,dg=516,pg=517,mg=518,gg=519,ol=35044,al=35048,sh="300 es",cl=1035,ai=2e3,ha=2001;class Sr{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){if(this._listeners===void 0)return!1;const i=this._listeners;return i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){if(this._listeners===void 0)return;const s=this._listeners[e];if(s!==void 0){const r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){if(this._listeners===void 0)return;const i=this._listeners[e.type];if(i!==void 0){e.target=this;const s=i.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}}const qt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let rh=1234567;const Wr=Math.PI/180,Yr=180/Math.PI;function ui(){const n=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(qt[n&255]+qt[n>>8&255]+qt[n>>16&255]+qt[n>>24&255]+"-"+qt[e&255]+qt[e>>8&255]+"-"+qt[e>>16&15|64]+qt[e>>24&255]+"-"+qt[t&63|128]+qt[t>>8&255]+"-"+qt[t>>16&255]+qt[t>>24&255]+qt[i&255]+qt[i>>8&255]+qt[i>>16&255]+qt[i>>24&255]).toLowerCase()}function It(n,e,t){return Math.max(e,Math.min(t,n))}function $l(n,e){return(n%e+e)%e}function vg(n,e,t,i,s){return i+(n-e)*(s-i)/(t-e)}function xg(n,e,t){return n!==e?(t-n)/(e-n):0}function Xr(n,e,t){return(1-t)*n+t*e}function _g(n,e,t,i){return Xr(n,e,1-Math.exp(-t*i))}function Mg(n,e=1){return e-Math.abs($l(n,e*2)-e)}function yg(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*(3-2*n))}function bg(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*n*(n*(n*6-15)+10))}function Sg(n,e){return n+Math.floor(Math.random()*(e-n+1))}function wg(n,e){return n+Math.random()*(e-n)}function Eg(n){return n*(.5-Math.random())}function Ag(n){n!==void 0&&(rh=n);let e=rh+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function Tg(n){return n*Wr}function Rg(n){return n*Yr}function ll(n){return(n&n-1)===0&&n!==0}function Cg(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function fa(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function Pg(n,e,t,i,s){const r=Math.cos,o=Math.sin,c=r(t/2),a=o(t/2),l=r((e+i)/2),u=o((e+i)/2),f=r((e-i)/2),d=o((e-i)/2),h=r((i-e)/2),p=o((i-e)/2);switch(s){case"XYX":n.set(c*u,a*f,a*d,c*l);break;case"YZY":n.set(a*d,c*u,a*f,c*l);break;case"ZXZ":n.set(a*f,a*d,c*u,c*l);break;case"XZX":n.set(c*u,a*p,a*h,c*l);break;case"YXY":n.set(a*h,c*u,a*p,c*l);break;case"ZYZ":n.set(a*p,a*h,c*u,c*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Ln(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function lt(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}const mt={DEG2RAD:Wr,RAD2DEG:Yr,generateUUID:ui,clamp:It,euclideanModulo:$l,mapLinear:vg,inverseLerp:xg,lerp:Xr,damp:_g,pingpong:Mg,smoothstep:yg,smootherstep:bg,randInt:Sg,randFloat:wg,randFloatSpread:Eg,seededRandom:Ag,degToRad:Tg,radToDeg:Rg,isPowerOfTwo:ll,ceilPowerOfTwo:Cg,floorPowerOfTwo:fa,setQuaternionFromProperEuler:Pg,normalize:lt,denormalize:Ln};class De{constructor(e=0,t=0){De.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,i=this.y,s=e.elements;return this.x=s[0]*t+s[3]*i+s[6],this.y=s[1]*t+s[4]*i+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this}clampLength(e,t){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(e,Math.min(t,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const i=this.dot(e)/t;return Math.acos(It(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const i=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*i-o*s+e.x,this.y=r*s+o*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Qe{constructor(e,t,i,s,r,o,c,a,l){Qe.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,o,c,a,l)}set(e,t,i,s,r,o,c,a,l){const u=this.elements;return u[0]=e,u[1]=s,u[2]=c,u[3]=t,u[4]=r,u[5]=a,u[6]=i,u[7]=o,u[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const i=e.elements,s=t.elements,r=this.elements,o=i[0],c=i[3],a=i[6],l=i[1],u=i[4],f=i[7],d=i[2],h=i[5],p=i[8],v=s[0],m=s[3],g=s[6],y=s[1],x=s[4],M=s[7],w=s[2],_=s[5],S=s[8];return r[0]=o*v+c*y+a*w,r[3]=o*m+c*x+a*_,r[6]=o*g+c*M+a*S,r[1]=l*v+u*y+f*w,r[4]=l*m+u*x+f*_,r[7]=l*g+u*M+f*S,r[2]=d*v+h*y+p*w,r[5]=d*m+h*x+p*_,r[8]=d*g+h*M+p*S,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],c=e[5],a=e[6],l=e[7],u=e[8];return t*o*u-t*c*l-i*r*u+i*c*a+s*r*l-s*o*a}invert(){const e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],c=e[5],a=e[6],l=e[7],u=e[8],f=u*o-c*l,d=c*a-u*r,h=l*r-o*a,p=t*f+i*d+s*h;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const v=1/p;return e[0]=f*v,e[1]=(s*l-u*i)*v,e[2]=(c*i-s*o)*v,e[3]=d*v,e[4]=(u*t-s*a)*v,e[5]=(s*r-c*t)*v,e[6]=h*v,e[7]=(i*a-l*t)*v,e[8]=(o*t-i*r)*v,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,s,r,o,c){const a=Math.cos(r),l=Math.sin(r);return this.set(i*a,i*l,-i*(a*o+l*c)+o+e,-s*l,s*a,-s*(-l*o+a*c)+c+t,0,0,1),this}scale(e,t){return this.premultiply(tc.makeScale(e,t)),this}rotate(e){return this.premultiply(tc.makeRotation(-e)),this}translate(e,t){return this.premultiply(tc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,i=e.elements;for(let s=0;s<9;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){const i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const tc=new Qe;function Ad(n){for(let e=n.length-1;e>=0;--e)if(n[e]>=65535)return!0;return!1}const Lg={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};function co(n,e){return new Lg[n](e)}function jr(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function Dg(){const n=jr("canvas");return n.style.display="block",n}const oh={};function ls(n){n in oh||(oh[n]=!0,console.warn(n))}const ah=new Qe().set(.8224621,.177538,0,.0331941,.9668058,0,.0170827,.0723974,.9105199),ch=new Qe().set(1.2249401,-.2249404,0,-.0420569,1.0420571,0,-.0196376,-.0786361,1.0982735),lo={[qn]:{transfer:ca,primaries:la,toReference:n=>n,fromReference:n=>n},[Tt]:{transfer:ht,primaries:la,toReference:n=>n.convertSRGBToLinear(),fromReference:n=>n.convertLinearToSRGB()},[Ea]:{transfer:ca,primaries:ua,toReference:n=>n.applyMatrix3(ch),fromReference:n=>n.applyMatrix3(ah)},[ql]:{transfer:ht,primaries:ua,toReference:n=>n.convertSRGBToLinear().applyMatrix3(ch),fromReference:n=>n.applyMatrix3(ah).convertLinearToSRGB()}},Ig=new Set([qn,Ea]),ut={enabled:!0,_workingColorSpace:qn,get workingColorSpace(){return this._workingColorSpace},set workingColorSpace(n){if(!Ig.has(n))throw new Error(`Unsupported working color space, "${n}".`);this._workingColorSpace=n},convert:function(n,e,t){if(this.enabled===!1||e===t||!e||!t)return n;const i=lo[e].toReference,s=lo[t].fromReference;return s(i(n))},fromWorkingColorSpace:function(n,e){return this.convert(n,this._workingColorSpace,e)},toWorkingColorSpace:function(n,e){return this.convert(n,e,this._workingColorSpace)},getPrimaries:function(n){return lo[n].primaries},getTransfer:function(n){return n===Mn?ca:lo[n].transfer}};function lr(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function nc(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}let Ss;class Td{static getDataURL(e){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let t;if(e instanceof HTMLCanvasElement)t=e;else{Ss===void 0&&(Ss=jr("canvas")),Ss.width=e.width,Ss.height=e.height;const i=Ss.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),t=Ss}return t.width>2048||t.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",e),t.toDataURL("image/jpeg",.6)):t.toDataURL("image/png")}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=jr("canvas");t.width=e.width,t.height=e.height;const i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);const s=i.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=lr(r[o]/255)*255;return i.putImageData(s,0,0),t}else if(e.data){const t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(lr(t[i]/255)*255):t[i]=lr(t[i]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let Ug=0;class Rd{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Ug++}),this.uuid=ui(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,c=s.length;o<c;o++)s[o].isDataTexture?r.push(ic(s[o].image)):r.push(ic(s[o]))}else r=ic(s);i.url=r}return t||(e.images[this.uuid]=i),i}}function ic(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?Td.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let kg=0;class Yt extends Sr{constructor(e=Yt.DEFAULT_IMAGE,t=Yt.DEFAULT_MAPPING,i=dn,s=dn,r=At,o=Vn,c=pn,a=Ii,l=Yt.DEFAULT_ANISOTROPY,u=Mn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:kg++}),this.uuid=ui(),this.name="",this.source=new Rd(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=c,this.internalFormat=null,this.type=a,this.offset=new De(0,0),this.repeat=new De(1,1),this.center=new De(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Qe,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,typeof u=="string"?this.colorSpace=u:(ls("THREE.Texture: Property .encoding has been replaced by .colorSpace."),this.colorSpace=u===cs?Tt:Mn),this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.needsPMREMUpdate=!1}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==gd)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case mr:e.x=e.x-Math.floor(e.x);break;case dn:e.x=e.x<0?0:1;break;case rl:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case mr:e.y=e.y-Math.floor(e.y);break;case dn:e.y=e.y<0?0:1;break;case rl:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}get encoding(){return ls("THREE.Texture: Property .encoding has been replaced by .colorSpace."),this.colorSpace===Tt?cs:wd}set encoding(e){ls("THREE.Texture: Property .encoding has been replaced by .colorSpace."),this.colorSpace=e===cs?Tt:Mn}}Yt.DEFAULT_IMAGE=null;Yt.DEFAULT_MAPPING=gd;Yt.DEFAULT_ANISOTROPY=1;class bt{constructor(e=0,t=0,i=0,s=1){bt.prototype.isVector4=!0,this.x=e,this.y=t,this.z=i,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,s){return this.x=e,this.y=t,this.z=i,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,i=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*i+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*i+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*i+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*i+o[11]*s+o[15]*r,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,s,r;const a=e.elements,l=a[0],u=a[4],f=a[8],d=a[1],h=a[5],p=a[9],v=a[2],m=a[6],g=a[10];if(Math.abs(u-d)<.01&&Math.abs(f-v)<.01&&Math.abs(p-m)<.01){if(Math.abs(u+d)<.1&&Math.abs(f+v)<.1&&Math.abs(p+m)<.1&&Math.abs(l+h+g-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const x=(l+1)/2,M=(h+1)/2,w=(g+1)/2,_=(u+d)/4,S=(f+v)/4,E=(p+m)/4;return x>M&&x>w?x<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(x),s=_/i,r=S/i):M>w?M<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),i=_/s,r=E/s):w<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),i=S/r,s=E/r),this.set(i,s,r,t),this}let y=Math.sqrt((m-p)*(m-p)+(f-v)*(f-v)+(d-u)*(d-u));return Math.abs(y)<.001&&(y=1),this.x=(m-p)/y,this.y=(f-v)/y,this.z=(d-u)/y,this.w=Math.acos((l+h+g-1)/2),this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this.w=Math.max(e.w,Math.min(t.w,this.w)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this.w=Math.max(e,Math.min(t,this.w)),this}clampLength(e,t){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(e,Math.min(t,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class Ng extends Sr{constructor(e=1,t=1,i={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new bt(0,0,e,t),this.scissorTest=!1,this.viewport=new bt(0,0,e,t);const s={width:e,height:t,depth:1};i.encoding!==void 0&&(ls("THREE.WebGLRenderTarget: option.encoding has been replaced by option.colorSpace."),i.colorSpace=i.encoding===cs?Tt:Mn),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:At,depthBuffer:!0,stencilBuffer:!1,depthTexture:null,samples:0},i),this.texture=new Yt(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.flipY=!1,this.texture.generateMipmaps=i.generateMipmaps,this.texture.internalFormat=i.internalFormat,this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}setSize(e,t,i=1){(this.width!==e||this.height!==t||this.depth!==i)&&(this.width=e,this.height=t,this.depth=i,this.texture.image.width=e,this.texture.image.height=t,this.texture.image.depth=i,this.dispose()),this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.texture=e.texture.clone(),this.texture.isRenderTargetTexture=!0;const t=Object.assign({},e.texture.image);return this.texture.source=new Rd(t),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Gi extends Ng{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}}class Cd extends Yt{constructor(e=null,t=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=Ht,this.minFilter=Ht,this.wrapR=dn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Fg extends Yt{constructor(e=null,t=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=Ht,this.minFilter=Ht,this.wrapR=dn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class ps{constructor(e=0,t=0,i=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=s}static slerpFlat(e,t,i,s,r,o,c){let a=i[s+0],l=i[s+1],u=i[s+2],f=i[s+3];const d=r[o+0],h=r[o+1],p=r[o+2],v=r[o+3];if(c===0){e[t+0]=a,e[t+1]=l,e[t+2]=u,e[t+3]=f;return}if(c===1){e[t+0]=d,e[t+1]=h,e[t+2]=p,e[t+3]=v;return}if(f!==v||a!==d||l!==h||u!==p){let m=1-c;const g=a*d+l*h+u*p+f*v,y=g>=0?1:-1,x=1-g*g;if(x>Number.EPSILON){const w=Math.sqrt(x),_=Math.atan2(w,g*y);m=Math.sin(m*_)/w,c=Math.sin(c*_)/w}const M=c*y;if(a=a*m+d*M,l=l*m+h*M,u=u*m+p*M,f=f*m+v*M,m===1-c){const w=1/Math.sqrt(a*a+l*l+u*u+f*f);a*=w,l*=w,u*=w,f*=w}}e[t]=a,e[t+1]=l,e[t+2]=u,e[t+3]=f}static multiplyQuaternionsFlat(e,t,i,s,r,o){const c=i[s],a=i[s+1],l=i[s+2],u=i[s+3],f=r[o],d=r[o+1],h=r[o+2],p=r[o+3];return e[t]=c*p+u*f+a*h-l*d,e[t+1]=a*p+u*d+l*f-c*h,e[t+2]=l*p+u*h+c*d-a*f,e[t+3]=u*p-c*f-a*d-l*h,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,s){return this._x=e,this._y=t,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const i=e._x,s=e._y,r=e._z,o=e._order,c=Math.cos,a=Math.sin,l=c(i/2),u=c(s/2),f=c(r/2),d=a(i/2),h=a(s/2),p=a(r/2);switch(o){case"XYZ":this._x=d*u*f+l*h*p,this._y=l*h*f-d*u*p,this._z=l*u*p+d*h*f,this._w=l*u*f-d*h*p;break;case"YXZ":this._x=d*u*f+l*h*p,this._y=l*h*f-d*u*p,this._z=l*u*p-d*h*f,this._w=l*u*f+d*h*p;break;case"ZXY":this._x=d*u*f-l*h*p,this._y=l*h*f+d*u*p,this._z=l*u*p+d*h*f,this._w=l*u*f-d*h*p;break;case"ZYX":this._x=d*u*f-l*h*p,this._y=l*h*f+d*u*p,this._z=l*u*p-d*h*f,this._w=l*u*f+d*h*p;break;case"YZX":this._x=d*u*f+l*h*p,this._y=l*h*f+d*u*p,this._z=l*u*p-d*h*f,this._w=l*u*f-d*h*p;break;case"XZY":this._x=d*u*f-l*h*p,this._y=l*h*f-d*u*p,this._z=l*u*p+d*h*f,this._w=l*u*f+d*h*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const i=t/2,s=Math.sin(i);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,i=t[0],s=t[4],r=t[8],o=t[1],c=t[5],a=t[9],l=t[2],u=t[6],f=t[10],d=i+c+f;if(d>0){const h=.5/Math.sqrt(d+1);this._w=.25/h,this._x=(u-a)*h,this._y=(r-l)*h,this._z=(o-s)*h}else if(i>c&&i>f){const h=2*Math.sqrt(1+i-c-f);this._w=(u-a)/h,this._x=.25*h,this._y=(s+o)/h,this._z=(r+l)/h}else if(c>f){const h=2*Math.sqrt(1+c-i-f);this._w=(r-l)/h,this._x=(s+o)/h,this._y=.25*h,this._z=(a+u)/h}else{const h=2*Math.sqrt(1+f-i-c);this._w=(o-s)/h,this._x=(r+l)/h,this._y=(a+u)/h,this._z=.25*h}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<Number.EPSILON?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(It(this.dot(e),-1,1)))}rotateTowards(e,t){const i=this.angleTo(e);if(i===0)return this;const s=Math.min(1,t/i);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const i=e._x,s=e._y,r=e._z,o=e._w,c=t._x,a=t._y,l=t._z,u=t._w;return this._x=i*u+o*c+s*l-r*a,this._y=s*u+o*a+r*c-i*l,this._z=r*u+o*l+i*a-s*c,this._w=o*u-i*c-s*a-r*l,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);const i=this._x,s=this._y,r=this._z,o=this._w;let c=o*e._w+i*e._x+s*e._y+r*e._z;if(c<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,c=-c):this.copy(e),c>=1)return this._w=o,this._x=i,this._y=s,this._z=r,this;const a=1-c*c;if(a<=Number.EPSILON){const h=1-t;return this._w=h*o+t*this._w,this._x=h*i+t*this._x,this._y=h*s+t*this._y,this._z=h*r+t*this._z,this.normalize(),this}const l=Math.sqrt(a),u=Math.atan2(l,c),f=Math.sin((1-t)*u)/l,d=Math.sin(t*u)/l;return this._w=o*f+this._w*d,this._x=i*f+this._x*d,this._y=s*f+this._y*d,this._z=r*f+this._z*d,this._onChangeCallback(),this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){const e=Math.random(),t=Math.sqrt(1-e),i=Math.sqrt(e),s=2*Math.PI*Math.random(),r=2*Math.PI*Math.random();return this.set(t*Math.cos(s),i*Math.sin(r),i*Math.cos(r),t*Math.sin(s))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class ${constructor(e=0,t=0,i=0){$.prototype.isVector3=!0,this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(lh.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(lh.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6]*s,this.y=r[1]*t+r[4]*i+r[7]*s,this.z=r[2]*t+r[5]*i+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,i=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*i+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*i+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*i+r[10]*s+r[14])*o,this}applyQuaternion(e){const t=this.x,i=this.y,s=this.z,r=e.x,o=e.y,c=e.z,a=e.w,l=2*(o*s-c*i),u=2*(c*t-r*s),f=2*(r*i-o*t);return this.x=t+a*l+o*f-c*u,this.y=i+a*u+c*l-r*f,this.z=s+a*f+r*u-o*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*i+r[8]*s,this.y=r[1]*t+r[5]*i+r[9]*s,this.z=r[2]*t+r[6]*i+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this}clampLength(e,t){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(e,Math.min(t,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const i=e.x,s=e.y,r=e.z,o=t.x,c=t.y,a=t.z;return this.x=s*a-r*c,this.y=r*o-i*a,this.z=i*c-s*o,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return sc.copy(this).projectOnVector(e),this.sub(sc)}reflect(e){return this.sub(sc.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const i=this.dot(e)/t;return Math.acos(It(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,i=this.y-e.y,s=this.z-e.z;return t*t+i*i+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){const s=Math.sin(t)*e;return this.x=s*Math.sin(i),this.y=Math.cos(t)*e,this.z=s*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=(Math.random()-.5)*2,t=Math.random()*Math.PI*2,i=Math.sqrt(1-e**2);return this.x=i*Math.cos(t),this.y=i*Math.sin(t),this.z=e,this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const sc=new $,lh=new ps;class rn{constructor(e=new $(1/0,1/0,1/0),t=new $(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(wn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(wn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const i=wn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const i=e.geometry;if(i!==void 0){const r=i.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,c=r.count;o<c;o++)e.isMesh===!0?e.getVertexPosition(o,wn):wn.fromBufferAttribute(r,o),wn.applyMatrix4(e.matrixWorld),this.expandByPoint(wn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),uo.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),uo.copy(i.boundingBox)),uo.applyMatrix4(e.matrixWorld),this.union(uo)}const s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return!(e.x<this.min.x||e.x>this.max.x||e.y<this.min.y||e.y>this.max.y||e.z<this.min.z||e.z>this.max.z)}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return!(e.max.x<this.min.x||e.min.x>this.max.x||e.max.y<this.min.y||e.min.y>this.max.y||e.max.z<this.min.z||e.min.z>this.max.z)}intersectsSphere(e){return this.clampPoint(e.center,wn),wn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Cr),ho.subVectors(this.max,Cr),ws.subVectors(e.a,Cr),Es.subVectors(e.b,Cr),As.subVectors(e.c,Cr),vi.subVectors(Es,ws),xi.subVectors(As,Es),Zi.subVectors(ws,As);let t=[0,-vi.z,vi.y,0,-xi.z,xi.y,0,-Zi.z,Zi.y,vi.z,0,-vi.x,xi.z,0,-xi.x,Zi.z,0,-Zi.x,-vi.y,vi.x,0,-xi.y,xi.x,0,-Zi.y,Zi.x,0];return!rc(t,ws,Es,As,ho)||(t=[1,0,0,0,1,0,0,0,1],!rc(t,ws,Es,As,ho))?!1:(fo.crossVectors(vi,xi),t=[fo.x,fo.y,fo.z],rc(t,ws,Es,As,ho))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,wn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(wn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Kn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Kn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Kn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Kn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Kn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Kn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Kn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Kn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Kn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}}const Kn=[new $,new $,new $,new $,new $,new $,new $,new $],wn=new $,uo=new rn,ws=new $,Es=new $,As=new $,vi=new $,xi=new $,Zi=new $,Cr=new $,ho=new $,fo=new $,Ki=new $;function rc(n,e,t,i,s){for(let r=0,o=n.length-3;r<=o;r+=3){Ki.fromArray(n,r);const c=s.x*Math.abs(Ki.x)+s.y*Math.abs(Ki.y)+s.z*Math.abs(Ki.z),a=e.dot(Ki),l=t.dot(Ki),u=i.dot(Ki);if(Math.max(-Math.max(a,l,u),Math.min(a,l,u))>c)return!1}return!0}const Og=new rn,Pr=new $,oc=new $;class ms{constructor(e=new $,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const i=this.center;t!==void 0?i.copy(t):Og.setFromPoints(e).getCenter(i);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,i.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Pr.subVectors(e,this.center);const t=Pr.lengthSq();if(t>this.radius*this.radius){const i=Math.sqrt(t),s=(i-this.radius)*.5;this.center.addScaledVector(Pr,s/i),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(oc.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Pr.copy(e.center).add(oc)),this.expandByPoint(Pr.copy(e.center).sub(oc))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Jn=new $,ac=new $,po=new $,_i=new $,cc=new $,mo=new $,lc=new $;class Bg{constructor(e=new $,t=new $(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Jn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=Jn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Jn.copy(this.origin).addScaledVector(this.direction,t),Jn.distanceToSquared(e))}distanceSqToSegment(e,t,i,s){ac.copy(e).add(t).multiplyScalar(.5),po.copy(t).sub(e).normalize(),_i.copy(this.origin).sub(ac);const r=e.distanceTo(t)*.5,o=-this.direction.dot(po),c=_i.dot(this.direction),a=-_i.dot(po),l=_i.lengthSq(),u=Math.abs(1-o*o);let f,d,h,p;if(u>0)if(f=o*a-c,d=o*c-a,p=r*u,f>=0)if(d>=-p)if(d<=p){const v=1/u;f*=v,d*=v,h=f*(f+o*d+2*c)+d*(o*f+d+2*a)+l}else d=r,f=Math.max(0,-(o*d+c)),h=-f*f+d*(d+2*a)+l;else d=-r,f=Math.max(0,-(o*d+c)),h=-f*f+d*(d+2*a)+l;else d<=-p?(f=Math.max(0,-(-o*r+c)),d=f>0?-r:Math.min(Math.max(-r,-a),r),h=-f*f+d*(d+2*a)+l):d<=p?(f=0,d=Math.min(Math.max(-r,-a),r),h=d*(d+2*a)+l):(f=Math.max(0,-(o*r+c)),d=f>0?r:Math.min(Math.max(-r,-a),r),h=-f*f+d*(d+2*a)+l);else d=o>0?-r:r,f=Math.max(0,-(o*d+c)),h=-f*f+d*(d+2*a)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(ac).addScaledVector(po,d),h}intersectSphere(e,t){Jn.subVectors(e.center,this.origin);const i=Jn.dot(this.direction),s=Jn.dot(Jn)-i*i,r=e.radius*e.radius;if(s>r)return null;const o=Math.sqrt(r-s),c=i-o,a=i+o;return a<0?null:c<0?this.at(a,t):this.at(c,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){const i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,s,r,o,c,a;const l=1/this.direction.x,u=1/this.direction.y,f=1/this.direction.z,d=this.origin;return l>=0?(i=(e.min.x-d.x)*l,s=(e.max.x-d.x)*l):(i=(e.max.x-d.x)*l,s=(e.min.x-d.x)*l),u>=0?(r=(e.min.y-d.y)*u,o=(e.max.y-d.y)*u):(r=(e.max.y-d.y)*u,o=(e.min.y-d.y)*u),i>o||r>s||((r>i||isNaN(i))&&(i=r),(o<s||isNaN(s))&&(s=o),f>=0?(c=(e.min.z-d.z)*f,a=(e.max.z-d.z)*f):(c=(e.max.z-d.z)*f,a=(e.min.z-d.z)*f),i>a||c>s)||((c>i||i!==i)&&(i=c),(a<s||s!==s)&&(s=a),s<0)?null:this.at(i>=0?i:s,t)}intersectsBox(e){return this.intersectBox(e,Jn)!==null}intersectTriangle(e,t,i,s,r){cc.subVectors(t,e),mo.subVectors(i,e),lc.crossVectors(cc,mo);let o=this.direction.dot(lc),c;if(o>0){if(s)return null;c=1}else if(o<0)c=-1,o=-o;else return null;_i.subVectors(this.origin,e);const a=c*this.direction.dot(mo.crossVectors(_i,mo));if(a<0)return null;const l=c*this.direction.dot(cc.cross(_i));if(l<0||a+l>o)return null;const u=-c*_i.dot(lc);return u<0?null:this.at(u/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class ft{constructor(e,t,i,s,r,o,c,a,l,u,f,d,h,p,v,m){ft.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,o,c,a,l,u,f,d,h,p,v,m)}set(e,t,i,s,r,o,c,a,l,u,f,d,h,p,v,m){const g=this.elements;return g[0]=e,g[4]=t,g[8]=i,g[12]=s,g[1]=r,g[5]=o,g[9]=c,g[13]=a,g[2]=l,g[6]=u,g[10]=f,g[14]=d,g[3]=h,g[7]=p,g[11]=v,g[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new ft().fromArray(this.elements)}copy(e){const t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){const t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){const t=this.elements,i=e.elements,s=1/Ts.setFromMatrixColumn(e,0).length(),r=1/Ts.setFromMatrixColumn(e,1).length(),o=1/Ts.setFromMatrixColumn(e,2).length();return t[0]=i[0]*s,t[1]=i[1]*s,t[2]=i[2]*s,t[3]=0,t[4]=i[4]*r,t[5]=i[5]*r,t[6]=i[6]*r,t[7]=0,t[8]=i[8]*o,t[9]=i[9]*o,t[10]=i[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,i=e.x,s=e.y,r=e.z,o=Math.cos(i),c=Math.sin(i),a=Math.cos(s),l=Math.sin(s),u=Math.cos(r),f=Math.sin(r);if(e.order==="XYZ"){const d=o*u,h=o*f,p=c*u,v=c*f;t[0]=a*u,t[4]=-a*f,t[8]=l,t[1]=h+p*l,t[5]=d-v*l,t[9]=-c*a,t[2]=v-d*l,t[6]=p+h*l,t[10]=o*a}else if(e.order==="YXZ"){const d=a*u,h=a*f,p=l*u,v=l*f;t[0]=d+v*c,t[4]=p*c-h,t[8]=o*l,t[1]=o*f,t[5]=o*u,t[9]=-c,t[2]=h*c-p,t[6]=v+d*c,t[10]=o*a}else if(e.order==="ZXY"){const d=a*u,h=a*f,p=l*u,v=l*f;t[0]=d-v*c,t[4]=-o*f,t[8]=p+h*c,t[1]=h+p*c,t[5]=o*u,t[9]=v-d*c,t[2]=-o*l,t[6]=c,t[10]=o*a}else if(e.order==="ZYX"){const d=o*u,h=o*f,p=c*u,v=c*f;t[0]=a*u,t[4]=p*l-h,t[8]=d*l+v,t[1]=a*f,t[5]=v*l+d,t[9]=h*l-p,t[2]=-l,t[6]=c*a,t[10]=o*a}else if(e.order==="YZX"){const d=o*a,h=o*l,p=c*a,v=c*l;t[0]=a*u,t[4]=v-d*f,t[8]=p*f+h,t[1]=f,t[5]=o*u,t[9]=-c*u,t[2]=-l*u,t[6]=h*f+p,t[10]=d-v*f}else if(e.order==="XZY"){const d=o*a,h=o*l,p=c*a,v=c*l;t[0]=a*u,t[4]=-f,t[8]=l*u,t[1]=d*f+v,t[5]=o*u,t[9]=h*f-p,t[2]=p*f-h,t[6]=c*u,t[10]=v*f+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(zg,e,Gg)}lookAt(e,t,i){const s=this.elements;return cn.subVectors(e,t),cn.lengthSq()===0&&(cn.z=1),cn.normalize(),Mi.crossVectors(i,cn),Mi.lengthSq()===0&&(Math.abs(i.z)===1?cn.x+=1e-4:cn.z+=1e-4,cn.normalize(),Mi.crossVectors(i,cn)),Mi.normalize(),go.crossVectors(cn,Mi),s[0]=Mi.x,s[4]=go.x,s[8]=cn.x,s[1]=Mi.y,s[5]=go.y,s[9]=cn.y,s[2]=Mi.z,s[6]=go.z,s[10]=cn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const i=e.elements,s=t.elements,r=this.elements,o=i[0],c=i[4],a=i[8],l=i[12],u=i[1],f=i[5],d=i[9],h=i[13],p=i[2],v=i[6],m=i[10],g=i[14],y=i[3],x=i[7],M=i[11],w=i[15],_=s[0],S=s[4],E=s[8],C=s[12],b=s[1],A=s[5],D=s[9],P=s[13],T=s[2],L=s[6],R=s[10],I=s[14],U=s[3],N=s[7],B=s[11],V=s[15];return r[0]=o*_+c*b+a*T+l*U,r[4]=o*S+c*A+a*L+l*N,r[8]=o*E+c*D+a*R+l*B,r[12]=o*C+c*P+a*I+l*V,r[1]=u*_+f*b+d*T+h*U,r[5]=u*S+f*A+d*L+h*N,r[9]=u*E+f*D+d*R+h*B,r[13]=u*C+f*P+d*I+h*V,r[2]=p*_+v*b+m*T+g*U,r[6]=p*S+v*A+m*L+g*N,r[10]=p*E+v*D+m*R+g*B,r[14]=p*C+v*P+m*I+g*V,r[3]=y*_+x*b+M*T+w*U,r[7]=y*S+x*A+M*L+w*N,r[11]=y*E+x*D+M*R+w*B,r[15]=y*C+x*P+M*I+w*V,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],i=e[4],s=e[8],r=e[12],o=e[1],c=e[5],a=e[9],l=e[13],u=e[2],f=e[6],d=e[10],h=e[14],p=e[3],v=e[7],m=e[11],g=e[15];return p*(+r*a*f-s*l*f-r*c*d+i*l*d+s*c*h-i*a*h)+v*(+t*a*h-t*l*d+r*o*d-s*o*h+s*l*u-r*a*u)+m*(+t*l*f-t*c*h-r*o*f+i*o*h+r*c*u-i*l*u)+g*(-s*c*u-t*a*f+t*c*d+s*o*f-i*o*d+i*a*u)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){const s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=i),this}invert(){const e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],c=e[5],a=e[6],l=e[7],u=e[8],f=e[9],d=e[10],h=e[11],p=e[12],v=e[13],m=e[14],g=e[15],y=f*m*l-v*d*l+v*a*h-c*m*h-f*a*g+c*d*g,x=p*d*l-u*m*l-p*a*h+o*m*h+u*a*g-o*d*g,M=u*v*l-p*f*l+p*c*h-o*v*h-u*c*g+o*f*g,w=p*f*a-u*v*a-p*c*d+o*v*d+u*c*m-o*f*m,_=t*y+i*x+s*M+r*w;if(_===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const S=1/_;return e[0]=y*S,e[1]=(v*d*r-f*m*r-v*s*h+i*m*h+f*s*g-i*d*g)*S,e[2]=(c*m*r-v*a*r+v*s*l-i*m*l-c*s*g+i*a*g)*S,e[3]=(f*a*r-c*d*r-f*s*l+i*d*l+c*s*h-i*a*h)*S,e[4]=x*S,e[5]=(u*m*r-p*d*r+p*s*h-t*m*h-u*s*g+t*d*g)*S,e[6]=(p*a*r-o*m*r-p*s*l+t*m*l+o*s*g-t*a*g)*S,e[7]=(o*d*r-u*a*r+u*s*l-t*d*l-o*s*h+t*a*h)*S,e[8]=M*S,e[9]=(p*f*r-u*v*r-p*i*h+t*v*h+u*i*g-t*f*g)*S,e[10]=(o*v*r-p*c*r+p*i*l-t*v*l-o*i*g+t*c*g)*S,e[11]=(u*c*r-o*f*r-u*i*l+t*f*l+o*i*h-t*c*h)*S,e[12]=w*S,e[13]=(u*v*s-p*f*s+p*i*d-t*v*d-u*i*m+t*f*m)*S,e[14]=(p*c*s-o*v*s-p*i*a+t*v*a+o*i*m-t*c*m)*S,e[15]=(o*f*s-u*c*s+u*i*a-t*f*a-o*i*d+t*c*d)*S,this}scale(e){const t=this.elements,i=e.x,s=e.y,r=e.z;return t[0]*=i,t[4]*=s,t[8]*=r,t[1]*=i,t[5]*=s,t[9]*=r,t[2]*=i,t[6]*=s,t[10]*=r,t[3]*=i,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,s))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const i=Math.cos(t),s=Math.sin(t),r=1-i,o=e.x,c=e.y,a=e.z,l=r*o,u=r*c;return this.set(l*o+i,l*c-s*a,l*a+s*c,0,l*c+s*a,u*c+i,u*a-s*o,0,l*a-s*c,u*a+s*o,r*a*a+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,s,r,o){return this.set(1,i,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,i){const s=this.elements,r=t._x,o=t._y,c=t._z,a=t._w,l=r+r,u=o+o,f=c+c,d=r*l,h=r*u,p=r*f,v=o*u,m=o*f,g=c*f,y=a*l,x=a*u,M=a*f,w=i.x,_=i.y,S=i.z;return s[0]=(1-(v+g))*w,s[1]=(h+M)*w,s[2]=(p-x)*w,s[3]=0,s[4]=(h-M)*_,s[5]=(1-(d+g))*_,s[6]=(m+y)*_,s[7]=0,s[8]=(p+x)*S,s[9]=(m-y)*S,s[10]=(1-(d+v))*S,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,i){const s=this.elements;let r=Ts.set(s[0],s[1],s[2]).length();const o=Ts.set(s[4],s[5],s[6]).length(),c=Ts.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),e.x=s[12],e.y=s[13],e.z=s[14],En.copy(this);const l=1/r,u=1/o,f=1/c;return En.elements[0]*=l,En.elements[1]*=l,En.elements[2]*=l,En.elements[4]*=u,En.elements[5]*=u,En.elements[6]*=u,En.elements[8]*=f,En.elements[9]*=f,En.elements[10]*=f,t.setFromRotationMatrix(En),i.x=r,i.y=o,i.z=c,this}makePerspective(e,t,i,s,r,o,c=ai){const a=this.elements,l=2*r/(t-e),u=2*r/(i-s),f=(t+e)/(t-e),d=(i+s)/(i-s);let h,p;if(c===ai)h=-(o+r)/(o-r),p=-2*o*r/(o-r);else if(c===ha)h=-o/(o-r),p=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+c);return a[0]=l,a[4]=0,a[8]=f,a[12]=0,a[1]=0,a[5]=u,a[9]=d,a[13]=0,a[2]=0,a[6]=0,a[10]=h,a[14]=p,a[3]=0,a[7]=0,a[11]=-1,a[15]=0,this}makeOrthographic(e,t,i,s,r,o,c=ai){const a=this.elements,l=1/(t-e),u=1/(i-s),f=1/(o-r),d=(t+e)*l,h=(i+s)*u;let p,v;if(c===ai)p=(o+r)*f,v=-2*f;else if(c===ha)p=r*f,v=-1*f;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+c);return a[0]=2*l,a[4]=0,a[8]=0,a[12]=-d,a[1]=0,a[5]=2*u,a[9]=0,a[13]=-h,a[2]=0,a[6]=0,a[10]=v,a[14]=-p,a[3]=0,a[7]=0,a[11]=0,a[15]=1,this}equals(e){const t=this.elements,i=e.elements;for(let s=0;s<16;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){const i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}}const Ts=new $,En=new ft,zg=new $(0,0,0),Gg=new $(1,1,1),Mi=new $,go=new $,cn=new $,uh=new ft,hh=new ps;class Aa{constructor(e=0,t=0,i=0,s=Aa.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,s=this._order){return this._x=e,this._y=t,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){const s=e.elements,r=s[0],o=s[4],c=s[8],a=s[1],l=s[5],u=s[9],f=s[2],d=s[6],h=s[10];switch(t){case"XYZ":this._y=Math.asin(It(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,h),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,l),this._z=0);break;case"YXZ":this._x=Math.asin(-It(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(c,h),this._z=Math.atan2(a,l)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(It(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,h),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(a,r));break;case"ZYX":this._y=Math.asin(-It(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,h),this._z=Math.atan2(a,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(It(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(c,h));break;case"XZY":this._z=Math.asin(-It(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,l),this._y=Math.atan2(c,r)):(this._x=Math.atan2(-u,h),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return uh.makeRotationFromQuaternion(e),this.setFromRotationMatrix(uh,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return hh.setFromEuler(this),this.setFromQuaternion(hh,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Aa.DEFAULT_ORDER="XYZ";class Pd{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let Hg=0;const fh=new $,Rs=new ps,Qn=new ft,vo=new $,Lr=new $,Vg=new $,Wg=new ps,dh=new $(1,0,0),ph=new $(0,1,0),mh=new $(0,0,1),Xg={type:"added"},qg={type:"removed"};class Rt extends Sr{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Hg++}),this.uuid=ui(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Rt.DEFAULT_UP.clone();const e=new $,t=new Aa,i=new ps,s=new $(1,1,1);function r(){i.setFromEuler(t,!1)}function o(){t.setFromQuaternion(i,void 0,!1)}t._onChange(r),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ft},normalMatrix:{value:new Qe}}),this.matrix=new ft,this.matrixWorld=new ft,this.matrixAutoUpdate=Rt.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Rt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Pd,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Rs.setFromAxisAngle(e,t),this.quaternion.multiply(Rs),this}rotateOnWorldAxis(e,t){return Rs.setFromAxisAngle(e,t),this.quaternion.premultiply(Rs),this}rotateX(e){return this.rotateOnAxis(dh,e)}rotateY(e){return this.rotateOnAxis(ph,e)}rotateZ(e){return this.rotateOnAxis(mh,e)}translateOnAxis(e,t){return fh.copy(e).applyQuaternion(this.quaternion),this.position.add(fh.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(dh,e)}translateY(e){return this.translateOnAxis(ph,e)}translateZ(e){return this.translateOnAxis(mh,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Qn.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?vo.copy(e):vo.set(e,t,i);const s=this.parent;this.updateWorldMatrix(!0,!1),Lr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Qn.lookAt(Lr,vo,this.up):Qn.lookAt(vo,Lr,this.up),this.quaternion.setFromRotationMatrix(Qn),s&&(Qn.extractRotation(s.matrixWorld),Rs.setFromRotationMatrix(Qn),this.quaternion.premultiply(Rs.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.parent!==null&&e.parent.remove(e),e.parent=this,this.children.push(e),e.dispatchEvent(Xg)):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(qg)),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Qn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Qn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Qn),this.add(e),e.updateWorldMatrix(!1,!0),this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,s=this.children.length;i<s;i++){const o=this.children[i].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Lr,e,Vg),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Lr,Wg,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let i=0,s=t.length;i<s;i++){const r=t[i];(r.matrixWorldAutoUpdate===!0||e===!0)&&r.updateMatrixWorld(e)}}updateWorldMatrix(e,t){const i=this.parent;if(e===!0&&i!==null&&i.matrixWorldAutoUpdate===!0&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix),t===!0){const s=this.children;for(let r=0,o=s.length;r<o;r++){const c=s[r];c.matrixWorldAutoUpdate===!0&&c.updateWorldMatrix(!1,!0)}}}toJSON(e){const t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(c=>({boxInitialized:c.boxInitialized,boxMin:c.box.min.toArray(),boxMax:c.box.max.toArray(),sphereInitialized:c.sphereInitialized,sphereRadius:c.sphere.radius,sphereCenter:c.sphere.center.toArray()})),s.maxGeometryCount=this._maxGeometryCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(e),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(c,a){return c[a.uuid]===void 0&&(c[a.uuid]=a.toJSON(e)),a.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);const c=this.geometry.parameters;if(c!==void 0&&c.shapes!==void 0){const a=c.shapes;if(Array.isArray(a))for(let l=0,u=a.length;l<u;l++){const f=a[l];r(e.shapes,f)}else r(e.shapes,a)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const c=[];for(let a=0,l=this.material.length;a<l;a++)c.push(r(e.materials,this.material[a]));s.material=c}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let c=0;c<this.children.length;c++)s.children.push(this.children[c].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let c=0;c<this.animations.length;c++){const a=this.animations[c];s.animations.push(r(e.animations,a))}}if(t){const c=o(e.geometries),a=o(e.materials),l=o(e.textures),u=o(e.images),f=o(e.shapes),d=o(e.skeletons),h=o(e.animations),p=o(e.nodes);c.length>0&&(i.geometries=c),a.length>0&&(i.materials=a),l.length>0&&(i.textures=l),u.length>0&&(i.images=u),f.length>0&&(i.shapes=f),d.length>0&&(i.skeletons=d),h.length>0&&(i.animations=h),p.length>0&&(i.nodes=p)}return i.object=s,i;function o(c){const a=[];for(const l in c){const u=c[l];delete u.metadata,a.push(u)}return a}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){const s=e.children[i];this.add(s.clone())}return this}}Rt.DEFAULT_UP=new $(0,1,0);Rt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Rt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const An=new $,ei=new $,uc=new $,ti=new $,Cs=new $,Ps=new $,gh=new $,hc=new $,fc=new $,dc=new $;class Gn{constructor(e=new $,t=new $,i=new $){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,s){s.subVectors(i,t),An.subVectors(e,t),s.cross(An);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,i,s,r){An.subVectors(s,t),ei.subVectors(i,t),uc.subVectors(e,t);const o=An.dot(An),c=An.dot(ei),a=An.dot(uc),l=ei.dot(ei),u=ei.dot(uc),f=o*l-c*c;if(f===0)return r.set(0,0,0),null;const d=1/f,h=(l*a-c*u)*d,p=(o*u-c*a)*d;return r.set(1-h-p,p,h)}static containsPoint(e,t,i,s){return this.getBarycoord(e,t,i,s,ti)===null?!1:ti.x>=0&&ti.y>=0&&ti.x+ti.y<=1}static getInterpolation(e,t,i,s,r,o,c,a){return this.getBarycoord(e,t,i,s,ti)===null?(a.x=0,a.y=0,"z"in a&&(a.z=0),"w"in a&&(a.w=0),null):(a.setScalar(0),a.addScaledVector(r,ti.x),a.addScaledVector(o,ti.y),a.addScaledVector(c,ti.z),a)}static isFrontFacing(e,t,i,s){return An.subVectors(i,t),ei.subVectors(e,t),An.cross(ei).dot(s)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,s){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,i,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return An.subVectors(this.c,this.b),ei.subVectors(this.a,this.b),An.cross(ei).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return Gn.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return Gn.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,s,r){return Gn.getInterpolation(e,this.a,this.b,this.c,t,i,s,r)}containsPoint(e){return Gn.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return Gn.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const i=this.a,s=this.b,r=this.c;let o,c;Cs.subVectors(s,i),Ps.subVectors(r,i),hc.subVectors(e,i);const a=Cs.dot(hc),l=Ps.dot(hc);if(a<=0&&l<=0)return t.copy(i);fc.subVectors(e,s);const u=Cs.dot(fc),f=Ps.dot(fc);if(u>=0&&f<=u)return t.copy(s);const d=a*f-u*l;if(d<=0&&a>=0&&u<=0)return o=a/(a-u),t.copy(i).addScaledVector(Cs,o);dc.subVectors(e,r);const h=Cs.dot(dc),p=Ps.dot(dc);if(p>=0&&h<=p)return t.copy(r);const v=h*l-a*p;if(v<=0&&l>=0&&p<=0)return c=l/(l-p),t.copy(i).addScaledVector(Ps,c);const m=u*p-h*f;if(m<=0&&f-u>=0&&h-p>=0)return gh.subVectors(r,s),c=(f-u)/(f-u+(h-p)),t.copy(s).addScaledVector(gh,c);const g=1/(m+v+d);return o=v*g,c=d*g,t.copy(i).addScaledVector(Cs,o).addScaledVector(Ps,c)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}const Ld={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},yi={h:0,s:0,l:0},xo={h:0,s:0,l:0};function pc(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+(e-n)*6*t:t<1/2?e:t<2/3?n+(e-n)*6*(2/3-t):n}class ie{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){const s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Tt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,ut.toWorkingColorSpace(this,t),this}setRGB(e,t,i,s=ut.workingColorSpace){return this.r=e,this.g=t,this.b=i,ut.toWorkingColorSpace(this,s),this}setHSL(e,t,i,s=ut.workingColorSpace){if(e=$l(e,1),t=It(t,0,1),i=It(i,0,1),t===0)this.r=this.g=this.b=i;else{const r=i<=.5?i*(1+t):i+t-i*t,o=2*i-r;this.r=pc(o,r,e+1/3),this.g=pc(o,r,e),this.b=pc(o,r,e-1/3)}return ut.toWorkingColorSpace(this,s),this}setStyle(e,t=Tt){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const o=s[1],c=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Tt){const i=Ld[e.toLowerCase()];return i!==void 0?this.setHex(i,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=lr(e.r),this.g=lr(e.g),this.b=lr(e.b),this}copyLinearToSRGB(e){return this.r=nc(e.r),this.g=nc(e.g),this.b=nc(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Tt){return ut.fromWorkingColorSpace($t.copy(this),e),Math.round(It($t.r*255,0,255))*65536+Math.round(It($t.g*255,0,255))*256+Math.round(It($t.b*255,0,255))}getHexString(e=Tt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=ut.workingColorSpace){ut.fromWorkingColorSpace($t.copy(this),t);const i=$t.r,s=$t.g,r=$t.b,o=Math.max(i,s,r),c=Math.min(i,s,r);let a,l;const u=(c+o)/2;if(c===o)a=0,l=0;else{const f=o-c;switch(l=u<=.5?f/(o+c):f/(2-o-c),o){case i:a=(s-r)/f+(s<r?6:0);break;case s:a=(r-i)/f+2;break;case r:a=(i-s)/f+4;break}a/=6}return e.h=a,e.s=l,e.l=u,e}getRGB(e,t=ut.workingColorSpace){return ut.fromWorkingColorSpace($t.copy(this),t),e.r=$t.r,e.g=$t.g,e.b=$t.b,e}getStyle(e=Tt){ut.fromWorkingColorSpace($t.copy(this),e);const t=$t.r,i=$t.g,s=$t.b;return e!==Tt?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(e,t,i){return this.getHSL(yi),this.setHSL(yi.h+e,yi.s+t,yi.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(yi),e.getHSL(xo);const i=Xr(yi.h,xo.h,t),s=Xr(yi.s,xo.s,t),r=Xr(yi.l,xo.l,t);return this.setHSL(i,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,i=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*i+r[6]*s,this.g=r[1]*t+r[4]*i+r[7]*s,this.b=r[2]*t+r[5]*i+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const $t=new ie;ie.NAMES=Ld;let $g=0;class wr extends Sr{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:$g++}),this.uuid=ui(),this.name="",this.type="Material",this.blending=cr,this.side=fi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=nl,this.blendDst=il,this.blendEquation=ns,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new ie(0,0,0),this.blendAlpha=0,this.depthFunc=oa,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=ih,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=bs,this.stencilZFail=bs,this.stencilZPass=bs,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBuild(){}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const i=e[t];if(i===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[t]=i}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==cr&&(i.blending=this.blending),this.side!==fi&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==nl&&(i.blendSrc=this.blendSrc),this.blendDst!==il&&(i.blendDst=this.blendDst),this.blendEquation!==ns&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==oa&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==ih&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==bs&&(i.stencilFail=this.stencilFail),this.stencilZFail!==bs&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==bs&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){const o=[];for(const c in r){const a=r[c];delete a.metadata,o.push(a)}return o}if(t){const r=s(e.textures),o=s(e.images);r.length>0&&(i.textures=r),o.length>0&&(i.images=o)}return i}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let i=null;if(t!==null){const s=t.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=t[r].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}class Yl extends wr{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new ie(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.combine=Vl,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const ri=Yg();function Yg(){const n=new ArrayBuffer(4),e=new Float32Array(n),t=new Uint32Array(n),i=new Uint32Array(512),s=new Uint32Array(512);for(let a=0;a<256;++a){const l=a-127;l<-27?(i[a]=0,i[a|256]=32768,s[a]=24,s[a|256]=24):l<-14?(i[a]=1024>>-l-14,i[a|256]=1024>>-l-14|32768,s[a]=-l-1,s[a|256]=-l-1):l<=15?(i[a]=l+15<<10,i[a|256]=l+15<<10|32768,s[a]=13,s[a|256]=13):l<128?(i[a]=31744,i[a|256]=64512,s[a]=24,s[a|256]=24):(i[a]=31744,i[a|256]=64512,s[a]=13,s[a|256]=13)}const r=new Uint32Array(2048),o=new Uint32Array(64),c=new Uint32Array(64);for(let a=1;a<1024;++a){let l=a<<13,u=0;for(;(l&8388608)===0;)l<<=1,u-=8388608;l&=-8388609,u+=947912704,r[a]=l|u}for(let a=1024;a<2048;++a)r[a]=939524096+(a-1024<<13);for(let a=1;a<31;++a)o[a]=a<<23;o[31]=1199570944,o[32]=2147483648;for(let a=33;a<63;++a)o[a]=2147483648+(a-32<<23);o[63]=3347054592;for(let a=1;a<64;++a)a!==32&&(c[a]=1024);return{floatView:e,uint32View:t,baseTable:i,shiftTable:s,mantissaTable:r,exponentTable:o,offsetTable:c}}function jg(n){Math.abs(n)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),n=It(n,-65504,65504),ri.floatView[0]=n;const e=ri.uint32View[0],t=e>>23&511;return ri.baseTable[t]+((e&8388607)>>ri.shiftTable[t])}function Zg(n){const e=n>>10;return ri.uint32View[0]=ri.mantissaTable[ri.offsetTable[e]+(n&1023)]+ri.exponentTable[e],ri.floatView[0]}const _o={toHalfFloat:jg,fromHalfFloat:Zg},Ct=new $,Mo=new De;class nt{constructor(e,t,i=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=ol,this._updateRange={offset:0,count:-1},this.updateRanges=[],this.gpuType=Pn,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}get updateRange(){return ls("THREE.BufferAttribute: updateRange() is deprecated and will be removed in r169. Use addUpdateRange() instead."),this._updateRange}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[i+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)Mo.fromBufferAttribute(this,t),Mo.applyMatrix3(e),this.setXY(t,Mo.x,Mo.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.applyMatrix3(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.applyMatrix4(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.applyNormalMatrix(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Ct.fromBufferAttribute(this,t),Ct.transformDirection(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=Ln(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=lt(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Ln(t,this.array)),t}setX(e,t){return this.normalized&&(t=lt(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Ln(t,this.array)),t}setY(e,t){return this.normalized&&(t=lt(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Ln(t,this.array)),t}setZ(e,t){return this.normalized&&(t=lt(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Ln(t,this.array)),t}setW(e,t){return this.normalized&&(t=lt(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=lt(t,this.array),i=lt(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,s){return e*=this.itemSize,this.normalized&&(t=lt(t,this.array),i=lt(i,this.array),s=lt(s,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this}setXYZW(e,t,i,s,r){return e*=this.itemSize,this.normalized&&(t=lt(t,this.array),i=lt(i,this.array),s=lt(s,this.array),r=lt(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==ol&&(e.usage=this.usage),e}}class Kg extends nt{constructor(e,t,i){super(new Int16Array(e),t,i)}}class jl extends nt{constructor(e,t,i){super(new Uint16Array(e),t,i)}}class Dd extends nt{constructor(e,t,i){super(new Uint32Array(e),t,i)}}class Ke extends nt{constructor(e,t,i){super(new Float32Array(e),t,i)}}let Jg=0;const _n=new ft,mc=new Rt,Ls=new $,ln=new rn,Dr=new rn,Bt=new $;class dt extends Sr{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Jg++}),this.uuid=ui(),this.name="",this.type="BufferGeometry",this.index=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Ad(e)?Dd:jl)(e,1):this.index=e,this}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const r=new Qe().getNormalMatrix(e);i.applyNormalMatrix(r),i.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return _n.makeRotationFromQuaternion(e),this.applyMatrix4(_n),this}rotateX(e){return _n.makeRotationX(e),this.applyMatrix4(_n),this}rotateY(e){return _n.makeRotationY(e),this.applyMatrix4(_n),this}rotateZ(e){return _n.makeRotationZ(e),this.applyMatrix4(_n),this}translate(e,t,i){return _n.makeTranslation(e,t,i),this.applyMatrix4(_n),this}scale(e,t,i){return _n.makeScale(e,t,i),this.applyMatrix4(_n),this}lookAt(e){return mc.lookAt(e),mc.updateMatrix(),this.applyMatrix4(mc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ls).negate(),this.translate(Ls.x,Ls.y,Ls.z),this}setFromPoints(e){const t=[];for(let i=0,s=e.length;i<s;i++){const r=e[i];t.push(r.x,r.y,r.z||0)}return this.setAttribute("position",new Ke(t,3)),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new rn);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error('THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box. Alternatively set "mesh.frustumCulled" to "false".',this),this.boundingBox.set(new $(-1/0,-1/0,-1/0),new $(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,s=t.length;i<s;i++){const r=t[i];ln.setFromBufferAttribute(r),this.morphTargetsRelative?(Bt.addVectors(this.boundingBox.min,ln.min),this.boundingBox.expandByPoint(Bt),Bt.addVectors(this.boundingBox.max,ln.max),this.boundingBox.expandByPoint(Bt)):(this.boundingBox.expandByPoint(ln.min),this.boundingBox.expandByPoint(ln.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ms);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error('THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere. Alternatively set "mesh.frustumCulled" to "false".',this),this.boundingSphere.set(new $,1/0);return}if(e){const i=this.boundingSphere.center;if(ln.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){const c=t[r];Dr.setFromBufferAttribute(c),this.morphTargetsRelative?(Bt.addVectors(ln.min,Dr.min),ln.expandByPoint(Bt),Bt.addVectors(ln.max,Dr.max),ln.expandByPoint(Bt)):(ln.expandByPoint(Dr.min),ln.expandByPoint(Dr.max))}ln.getCenter(i);let s=0;for(let r=0,o=e.count;r<o;r++)Bt.fromBufferAttribute(e,r),s=Math.max(s,i.distanceToSquared(Bt));if(t)for(let r=0,o=t.length;r<o;r++){const c=t[r],a=this.morphTargetsRelative;for(let l=0,u=c.count;l<u;l++)Bt.fromBufferAttribute(c,l),a&&(Ls.fromBufferAttribute(e,l),Bt.add(Ls)),s=Math.max(s,i.distanceToSquared(Bt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=e.array,s=t.position.array,r=t.normal.array,o=t.uv.array,c=s.length/3;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new nt(new Float32Array(4*c),4));const a=this.getAttribute("tangent").array,l=[],u=[];for(let b=0;b<c;b++)l[b]=new $,u[b]=new $;const f=new $,d=new $,h=new $,p=new De,v=new De,m=new De,g=new $,y=new $;function x(b,A,D){f.fromArray(s,b*3),d.fromArray(s,A*3),h.fromArray(s,D*3),p.fromArray(o,b*2),v.fromArray(o,A*2),m.fromArray(o,D*2),d.sub(f),h.sub(f),v.sub(p),m.sub(p);const P=1/(v.x*m.y-m.x*v.y);isFinite(P)&&(g.copy(d).multiplyScalar(m.y).addScaledVector(h,-v.y).multiplyScalar(P),y.copy(h).multiplyScalar(v.x).addScaledVector(d,-m.x).multiplyScalar(P),l[b].add(g),l[A].add(g),l[D].add(g),u[b].add(y),u[A].add(y),u[D].add(y))}let M=this.groups;M.length===0&&(M=[{start:0,count:i.length}]);for(let b=0,A=M.length;b<A;++b){const D=M[b],P=D.start,T=D.count;for(let L=P,R=P+T;L<R;L+=3)x(i[L+0],i[L+1],i[L+2])}const w=new $,_=new $,S=new $,E=new $;function C(b){S.fromArray(r,b*3),E.copy(S);const A=l[b];w.copy(A),w.sub(S.multiplyScalar(S.dot(A))).normalize(),_.crossVectors(E,A);const P=_.dot(u[b])<0?-1:1;a[b*4]=w.x,a[b*4+1]=w.y,a[b*4+2]=w.z,a[b*4+3]=P}for(let b=0,A=M.length;b<A;++b){const D=M[b],P=D.start,T=D.count;for(let L=P,R=P+T;L<R;L+=3)C(i[L+0]),C(i[L+1]),C(i[L+2])}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new nt(new Float32Array(t.count*3),3),this.setAttribute("normal",i);else for(let d=0,h=i.count;d<h;d++)i.setXYZ(d,0,0,0);const s=new $,r=new $,o=new $,c=new $,a=new $,l=new $,u=new $,f=new $;if(e)for(let d=0,h=e.count;d<h;d+=3){const p=e.getX(d+0),v=e.getX(d+1),m=e.getX(d+2);s.fromBufferAttribute(t,p),r.fromBufferAttribute(t,v),o.fromBufferAttribute(t,m),u.subVectors(o,r),f.subVectors(s,r),u.cross(f),c.fromBufferAttribute(i,p),a.fromBufferAttribute(i,v),l.fromBufferAttribute(i,m),c.add(u),a.add(u),l.add(u),i.setXYZ(p,c.x,c.y,c.z),i.setXYZ(v,a.x,a.y,a.z),i.setXYZ(m,l.x,l.y,l.z)}else for(let d=0,h=t.count;d<h;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),u.subVectors(o,r),f.subVectors(s,r),u.cross(f),i.setXYZ(d+0,u.x,u.y,u.z),i.setXYZ(d+1,u.x,u.y,u.z),i.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)Bt.fromBufferAttribute(e,t),Bt.normalize(),e.setXYZ(t,Bt.x,Bt.y,Bt.z)}toNonIndexed(){function e(c,a){const l=c.array,u=c.itemSize,f=c.normalized,d=new l.constructor(a.length*u);let h=0,p=0;for(let v=0,m=a.length;v<m;v++){c.isInterleavedBufferAttribute?h=a[v]*c.data.stride+c.offset:h=a[v]*u;for(let g=0;g<u;g++)d[p++]=l[h++]}return new nt(d,u,f)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new dt,i=this.index.array,s=this.attributes;for(const c in s){const a=s[c],l=e(a,i);t.setAttribute(c,l)}const r=this.morphAttributes;for(const c in r){const a=[],l=r[c];for(let u=0,f=l.length;u<f;u++){const d=l[u],h=e(d,i);a.push(h)}t.morphAttributes[c]=a}t.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let c=0,a=o.length;c<a;c++){const l=o[c];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){const e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const a=this.parameters;for(const l in a)a[l]!==void 0&&(e[l]=a[l]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const i=this.attributes;for(const a in i){const l=i[a];e.data.attributes[a]=l.toJSON(e.data)}const s={};let r=!1;for(const a in this.morphAttributes){const l=this.morphAttributes[a],u=[];for(let f=0,d=l.length;f<d;f++){const h=l[f];u.push(h.toJSON(e.data))}u.length>0&&(s[a]=u,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));const c=this.boundingSphere;return c!==null&&(e.data.boundingSphere={center:c.center.toArray(),radius:c.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const i=e.index;i!==null&&this.setIndex(i.clone(t));const s=e.attributes;for(const l in s){const u=s[l];this.setAttribute(l,u.clone(t))}const r=e.morphAttributes;for(const l in r){const u=[],f=r[l];for(let d=0,h=f.length;d<h;d++)u.push(f[d].clone(t));this.morphAttributes[l]=u}this.morphTargetsRelative=e.morphTargetsRelative;const o=e.groups;for(let l=0,u=o.length;l<u;l++){const f=o[l];this.addGroup(f.start,f.count,f.materialIndex)}const c=e.boundingBox;c!==null&&(this.boundingBox=c.clone());const a=e.boundingSphere;return a!==null&&(this.boundingSphere=a.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const vh=new ft,Ji=new Bg,yo=new ms,xh=new $,Ds=new $,Is=new $,Us=new $,gc=new $,bo=new $,So=new De,wo=new De,Eo=new De,_h=new $,Mh=new $,yh=new $,Ao=new $,To=new $;class Wt extends Rt{constructor(e=new dt,t=new Yl){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){const s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const c=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[c]=r}}}}getVertexPosition(e,t){const i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,o=i.morphTargetsRelative;t.fromBufferAttribute(s,e);const c=this.morphTargetInfluences;if(r&&c){bo.set(0,0,0);for(let a=0,l=r.length;a<l;a++){const u=c[a],f=r[a];u!==0&&(gc.fromBufferAttribute(f,e),o?bo.addScaledVector(gc,u):bo.addScaledVector(gc.sub(t),u))}t.add(bo)}return t}raycast(e,t){const i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),yo.copy(i.boundingSphere),yo.applyMatrix4(r),Ji.copy(e.ray).recast(e.near),!(yo.containsPoint(Ji.origin)===!1&&(Ji.intersectSphere(yo,xh)===null||Ji.origin.distanceToSquared(xh)>(e.far-e.near)**2))&&(vh.copy(r).invert(),Ji.copy(e.ray).applyMatrix4(vh),!(i.boundingBox!==null&&Ji.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(e,t,Ji)))}_computeIntersections(e,t,i){let s;const r=this.geometry,o=this.material,c=r.index,a=r.attributes.position,l=r.attributes.uv,u=r.attributes.uv1,f=r.attributes.normal,d=r.groups,h=r.drawRange;if(c!==null)if(Array.isArray(o))for(let p=0,v=d.length;p<v;p++){const m=d[p],g=o[m.materialIndex],y=Math.max(m.start,h.start),x=Math.min(c.count,Math.min(m.start+m.count,h.start+h.count));for(let M=y,w=x;M<w;M+=3){const _=c.getX(M),S=c.getX(M+1),E=c.getX(M+2);s=Ro(this,g,e,i,l,u,f,_,S,E),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{const p=Math.max(0,h.start),v=Math.min(c.count,h.start+h.count);for(let m=p,g=v;m<g;m+=3){const y=c.getX(m),x=c.getX(m+1),M=c.getX(m+2);s=Ro(this,o,e,i,l,u,f,y,x,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}else if(a!==void 0)if(Array.isArray(o))for(let p=0,v=d.length;p<v;p++){const m=d[p],g=o[m.materialIndex],y=Math.max(m.start,h.start),x=Math.min(a.count,Math.min(m.start+m.count,h.start+h.count));for(let M=y,w=x;M<w;M+=3){const _=M,S=M+1,E=M+2;s=Ro(this,g,e,i,l,u,f,_,S,E),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{const p=Math.max(0,h.start),v=Math.min(a.count,h.start+h.count);for(let m=p,g=v;m<g;m+=3){const y=m,x=m+1,M=m+2;s=Ro(this,o,e,i,l,u,f,y,x,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}}}function Qg(n,e,t,i,s,r,o,c){let a;if(e.side===tn?a=i.intersectTriangle(o,r,s,!0,c):a=i.intersectTriangle(s,r,o,e.side===fi,c),a===null)return null;To.copy(c),To.applyMatrix4(n.matrixWorld);const l=t.ray.origin.distanceTo(To);return l<t.near||l>t.far?null:{distance:l,point:To.clone(),object:n}}function Ro(n,e,t,i,s,r,o,c,a,l){n.getVertexPosition(c,Ds),n.getVertexPosition(a,Is),n.getVertexPosition(l,Us);const u=Qg(n,e,t,i,Ds,Is,Us,Ao);if(u){s&&(So.fromBufferAttribute(s,c),wo.fromBufferAttribute(s,a),Eo.fromBufferAttribute(s,l),u.uv=Gn.getInterpolation(Ao,Ds,Is,Us,So,wo,Eo,new De)),r&&(So.fromBufferAttribute(r,c),wo.fromBufferAttribute(r,a),Eo.fromBufferAttribute(r,l),u.uv1=Gn.getInterpolation(Ao,Ds,Is,Us,So,wo,Eo,new De),u.uv2=u.uv1),o&&(_h.fromBufferAttribute(o,c),Mh.fromBufferAttribute(o,a),yh.fromBufferAttribute(o,l),u.normal=Gn.getInterpolation(Ao,Ds,Is,Us,_h,Mh,yh,new $),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));const f={a:c,b:a,c:l,normal:new $,materialIndex:0};Gn.getNormal(Ds,Is,Us,f.normal),u.face=f}return u}class gs extends dt{constructor(e=1,t=1,i=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:s,heightSegments:r,depthSegments:o};const c=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);const a=[],l=[],u=[],f=[];let d=0,h=0;p("z","y","x",-1,-1,i,t,e,o,r,0),p("z","y","x",1,-1,i,t,-e,o,r,1),p("x","z","y",1,1,e,i,t,s,o,2),p("x","z","y",1,-1,e,i,-t,s,o,3),p("x","y","z",1,-1,e,t,i,s,r,4),p("x","y","z",-1,-1,e,t,-i,s,r,5),this.setIndex(a),this.setAttribute("position",new Ke(l,3)),this.setAttribute("normal",new Ke(u,3)),this.setAttribute("uv",new Ke(f,2));function p(v,m,g,y,x,M,w,_,S,E,C){const b=M/S,A=w/E,D=M/2,P=w/2,T=_/2,L=S+1,R=E+1;let I=0,U=0;const N=new $;for(let B=0;B<R;B++){const V=B*A-P;for(let G=0;G<L;G++){const q=G*b-D;N[v]=q*y,N[m]=V*x,N[g]=T,l.push(N.x,N.y,N.z),N[v]=0,N[m]=0,N[g]=_>0?1:-1,u.push(N.x,N.y,N.z),f.push(G/S),f.push(1-B/E),I+=1}}for(let B=0;B<E;B++)for(let V=0;V<S;V++){const G=d+V+L*B,q=d+V+L*(B+1),z=d+(V+1)+L*(B+1),X=d+(V+1)+L*B;a.push(G,q,X),a.push(q,z,X),U+=6}c.addGroup(h,U,C),h+=U,d+=I}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new gs(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}function vr(n){const e={};for(const t in n){e[t]={};for(const i in n[t]){const s=n[t][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=s.clone():Array.isArray(s)?e[t][i]=s.slice():e[t][i]=s}}return e}function Kt(n){const e={};for(let t=0;t<n.length;t++){const i=vr(n[t]);for(const s in i)e[s]=i[s]}return e}function e0(n){const e=[];for(let t=0;t<n.length;t++)e.push(n[t].clone());return e}function Id(n){return n.getRenderTarget()===null?n.outputColorSpace:ut.workingColorSpace}const t0={clone:vr,merge:Kt};var n0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,i0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class di extends wr{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=n0,this.fragmentShader=i0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={derivatives:!1,fragDepth:!1,drawBuffers:!1,shaderTextureLOD:!1,clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=vr(e.uniforms),this.uniformsGroups=e0(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const s in this.uniforms){const o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const i={};for(const s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}}class Ud extends Rt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ft,this.projectionMatrix=new ft,this.projectionMatrixInverse=new ft,this.coordinateSystem=ai}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const bi=new $,bh=new De,Sh=new De;class hn extends Ud{constructor(e=50,t=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=Yr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(Wr*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Yr*2*Math.atan(Math.tan(Wr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){bi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(bi.x,bi.y).multiplyScalar(-e/bi.z),bi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(bi.x,bi.y).multiplyScalar(-e/bi.z)}getViewSize(e,t){return this.getViewBounds(e,bh,Sh),t.subVectors(Sh,bh)}setViewOffset(e,t,i,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(Wr*.5*this.fov)/this.zoom,i=2*t,s=this.aspect*i,r=-.5*s;const o=this.view;if(this.view!==null&&this.view.enabled){const a=o.fullWidth,l=o.fullHeight;r+=o.offsetX*s/a,t-=o.offsetY*i/l,s*=o.width/a,i*=o.height/l}const c=this.filmOffset;c!==0&&(r+=e*c/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-i,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}const ks=-90,Ns=1;class s0 extends Rt{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new hn(ks,Ns,e,t);s.layers=this.layers,this.add(s);const r=new hn(ks,Ns,e,t);r.layers=this.layers,this.add(r);const o=new hn(ks,Ns,e,t);o.layers=this.layers,this.add(o);const c=new hn(ks,Ns,e,t);c.layers=this.layers,this.add(c);const a=new hn(ks,Ns,e,t);a.layers=this.layers,this.add(a);const l=new hn(ks,Ns,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[i,s,r,o,c,a]=t;for(const l of t)this.remove(l);if(e===ai)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),c.up.set(0,1,0),c.lookAt(0,0,1),a.up.set(0,1,0),a.lookAt(0,0,-1);else if(e===ha)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),c.up.set(0,-1,0),c.lookAt(0,0,1),a.up.set(0,-1,0),a.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,o,c,a,l,u]=this.children,f=e.getRenderTarget(),d=e.getActiveCubeFace(),h=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;const v=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,e.setRenderTarget(i,0,s),e.render(t,r),e.setRenderTarget(i,1,s),e.render(t,o),e.setRenderTarget(i,2,s),e.render(t,c),e.setRenderTarget(i,3,s),e.render(t,a),e.setRenderTarget(i,4,s),e.render(t,l),i.texture.generateMipmaps=v,e.setRenderTarget(i,5,s),e.render(t,u),e.setRenderTarget(f,d,h),e.xr.enabled=p,i.texture.needsPMREMUpdate=!0}}class kd extends Yt{constructor(e,t,i,s,r,o,c,a,l,u){e=e!==void 0?e:[],t=t!==void 0?t:dr,super(e,t,i,s,r,o,c,a,l,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class r0 extends Gi{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const i={width:e,height:e,depth:1},s=[i,i,i,i,i,i];t.encoding!==void 0&&(ls("THREE.WebGLCubeRenderTarget: option.encoding has been replaced by option.colorSpace."),t.colorSpace=t.encoding===cs?Tt:Mn),this.texture=new kd(s,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:At}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new gs(5,5,5),r=new di({name:"CubemapFromEquirect",uniforms:vr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:tn,blending:Li});r.uniforms.tEquirect.value=t;const o=new Wt(s,r),c=t.minFilter;return t.minFilter===Vn&&(t.minFilter=At),new s0(1,10,this).update(e,o),t.minFilter=c,o.geometry.dispose(),o.material.dispose(),this}clear(e,t,i,s){const r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,i,s);e.setRenderTarget(r)}}const vc=new $,o0=new $,a0=new Qe;class Ei{constructor(e=new $(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,s){return this.normal.set(e,t,i),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){const s=vc.subVectors(i,t).cross(o0.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const i=e.delta(vc),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const r=-(e.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:t.copy(e.start).addScaledVector(i,r)}intersectsLine(e){const t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const i=t||a0.getNormalMatrix(e),s=this.coplanarPoint(vc).applyMatrix4(e),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Qi=new ms,Co=new $;class Ta{constructor(e=new Ei,t=new Ei,i=new Ei,s=new Ei,r=new Ei,o=new Ei){this.planes=[e,t,i,s,r,o]}set(e,t,i,s,r,o){const c=this.planes;return c[0].copy(e),c[1].copy(t),c[2].copy(i),c[3].copy(s),c[4].copy(r),c[5].copy(o),this}copy(e){const t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=ai){const i=this.planes,s=e.elements,r=s[0],o=s[1],c=s[2],a=s[3],l=s[4],u=s[5],f=s[6],d=s[7],h=s[8],p=s[9],v=s[10],m=s[11],g=s[12],y=s[13],x=s[14],M=s[15];if(i[0].setComponents(a-r,d-l,m-h,M-g).normalize(),i[1].setComponents(a+r,d+l,m+h,M+g).normalize(),i[2].setComponents(a+o,d+u,m+p,M+y).normalize(),i[3].setComponents(a-o,d-u,m-p,M-y).normalize(),i[4].setComponents(a-c,d-f,m-v,M-x).normalize(),t===ai)i[5].setComponents(a+c,d+f,m+v,M+x).normalize();else if(t===ha)i[5].setComponents(c,f,v,x).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Qi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Qi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Qi)}intersectsSprite(e){return Qi.center.set(0,0,0),Qi.radius=.7071067811865476,Qi.applyMatrix4(e.matrixWorld),this.intersectsSphere(Qi)}intersectsSphere(e){const t=this.planes,i=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(e){const t=this.planes;for(let i=0;i<6;i++){const s=t[i];if(Co.x=s.normal.x>0?e.max.x:e.min.x,Co.y=s.normal.y>0?e.max.y:e.min.y,Co.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Co)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function Nd(){let n=null,e=!1,t=null,i=null;function s(r,o){t(r,o),i=n.requestAnimationFrame(s)}return{start:function(){e!==!0&&t!==null&&(i=n.requestAnimationFrame(s),e=!0)},stop:function(){n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){n=r}}}function c0(n,e){const t=e.isWebGL2,i=new WeakMap;function s(l,u){const f=l.array,d=l.usage,h=f.byteLength,p=n.createBuffer();n.bindBuffer(u,p),n.bufferData(u,f,d),l.onUploadCallback();let v;if(f instanceof Float32Array)v=n.FLOAT;else if(f instanceof Uint16Array)if(l.isFloat16BufferAttribute)if(t)v=n.HALF_FLOAT;else throw new Error("THREE.WebGLAttributes: Usage of Float16BufferAttribute requires WebGL2.");else v=n.UNSIGNED_SHORT;else if(f instanceof Int16Array)v=n.SHORT;else if(f instanceof Uint32Array)v=n.UNSIGNED_INT;else if(f instanceof Int32Array)v=n.INT;else if(f instanceof Int8Array)v=n.BYTE;else if(f instanceof Uint8Array)v=n.UNSIGNED_BYTE;else if(f instanceof Uint8ClampedArray)v=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+f);return{buffer:p,type:v,bytesPerElement:f.BYTES_PER_ELEMENT,version:l.version,size:h}}function r(l,u,f){const d=u.array,h=u._updateRange,p=u.updateRanges;if(n.bindBuffer(f,l),h.count===-1&&p.length===0&&n.bufferSubData(f,0,d),p.length!==0){for(let v=0,m=p.length;v<m;v++){const g=p[v];t?n.bufferSubData(f,g.start*d.BYTES_PER_ELEMENT,d,g.start,g.count):n.bufferSubData(f,g.start*d.BYTES_PER_ELEMENT,d.subarray(g.start,g.start+g.count))}u.clearUpdateRanges()}h.count!==-1&&(t?n.bufferSubData(f,h.offset*d.BYTES_PER_ELEMENT,d,h.offset,h.count):n.bufferSubData(f,h.offset*d.BYTES_PER_ELEMENT,d.subarray(h.offset,h.offset+h.count)),h.count=-1),u.onUploadCallback()}function o(l){return l.isInterleavedBufferAttribute&&(l=l.data),i.get(l)}function c(l){l.isInterleavedBufferAttribute&&(l=l.data);const u=i.get(l);u&&(n.deleteBuffer(u.buffer),i.delete(l))}function a(l,u){if(l.isGLBufferAttribute){const d=i.get(l);(!d||d.version<l.version)&&i.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}l.isInterleavedBufferAttribute&&(l=l.data);const f=i.get(l);if(f===void 0)i.set(l,s(l,u));else if(f.version<l.version){if(f.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");r(f.buffer,l,u),f.version=l.version}}return{get:o,remove:c,update:a}}class io extends dt{constructor(e=1,t=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:s};const r=e/2,o=t/2,c=Math.floor(i),a=Math.floor(s),l=c+1,u=a+1,f=e/c,d=t/a,h=[],p=[],v=[],m=[];for(let g=0;g<u;g++){const y=g*d-o;for(let x=0;x<l;x++){const M=x*f-r;p.push(M,-y,0),v.push(0,0,1),m.push(x/c),m.push(1-g/a)}}for(let g=0;g<a;g++)for(let y=0;y<c;y++){const x=y+l*g,M=y+l*(g+1),w=y+1+l*(g+1),_=y+1+l*g;h.push(x,M,_),h.push(M,w,_)}this.setIndex(h),this.setAttribute("position",new Ke(p,3)),this.setAttribute("normal",new Ke(v,3)),this.setAttribute("uv",new Ke(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new io(e.width,e.height,e.widthSegments,e.heightSegments)}}var l0=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,u0=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,h0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,f0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,d0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,p0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,m0=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,g0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,v0=`#ifdef USE_BATCHING
	attribute float batchId;
	uniform highp sampler2D batchingTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,x0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( batchId );
#endif`,_0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,M0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,y0=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,b0=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,S0=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,w0=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,E0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,A0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,T0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,R0=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,C0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,P0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
	varying vec3 vColor;
#endif`,L0=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif`,D0=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
float luminance( const in vec3 rgb ) {
	const vec3 weights = vec3( 0.2126729, 0.7151522, 0.0721750 );
	return dot( weights, rgb );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,I0=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,U0=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,k0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,N0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,F0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,O0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,B0="gl_FragColor = linearToOutputTexel( gl_FragColor );",z0=`
const mat3 LINEAR_SRGB_TO_LINEAR_DISPLAY_P3 = mat3(
	vec3( 0.8224621, 0.177538, 0.0 ),
	vec3( 0.0331941, 0.9668058, 0.0 ),
	vec3( 0.0170827, 0.0723974, 0.9105199 )
);
const mat3 LINEAR_DISPLAY_P3_TO_LINEAR_SRGB = mat3(
	vec3( 1.2249401, - 0.2249404, 0.0 ),
	vec3( - 0.0420569, 1.0420571, 0.0 ),
	vec3( - 0.0196376, - 0.0786361, 1.0982735 )
);
vec4 LinearSRGBToLinearDisplayP3( in vec4 value ) {
	return vec4( value.rgb * LINEAR_SRGB_TO_LINEAR_DISPLAY_P3, value.a );
}
vec4 LinearDisplayP3ToLinearSRGB( in vec4 value ) {
	return vec4( value.rgb * LINEAR_DISPLAY_P3_TO_LINEAR_SRGB, value.a );
}
vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}
vec4 LinearToLinear( in vec4 value ) {
	return value;
}
vec4 LinearTosRGB( in vec4 value ) {
	return sRGBTransferOETF( value );
}`,G0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,H0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,V0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,W0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,X0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,q0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,$0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Y0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,j0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Z0=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,K0=`#ifdef USE_LIGHTMAP
	vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
	vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
	reflectedLight.indirectDiffuse += lightMapIrradiance;
#endif`,J0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Q0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ev=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,tv=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	#if defined ( LEGACY_LIGHTS )
		if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) {
			return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );
		}
		return 1.0;
	#else
		float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
		if ( cutoffDistance > 0.0 ) {
			distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
		}
		return distanceFalloff;
	#endif
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,nv=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,iv=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,sv=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,rv=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ov=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,av=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,cv=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lv=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,uv=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,hv=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,fv=`#if defined( USE_LOGDEPTHBUF ) && defined( USE_LOGDEPTHBUF_EXT )
	gl_FragDepthEXT = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,dv=`#if defined( USE_LOGDEPTHBUF ) && defined( USE_LOGDEPTHBUF_EXT )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,pv=`#ifdef USE_LOGDEPTHBUF
	#ifdef USE_LOGDEPTHBUF_EXT
		varying float vFragDepth;
		varying float vIsPerspective;
	#else
		uniform float logDepthBufFC;
	#endif
#endif`,mv=`#ifdef USE_LOGDEPTHBUF
	#ifdef USE_LOGDEPTHBUF_EXT
		vFragDepth = 1.0 + gl_Position.w;
		vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
	#else
		if ( isPerspectiveMatrix( projectionMatrix ) ) {
			gl_Position.z = log2( max( EPSILON, gl_Position.w + 1.0 ) ) * logDepthBufFC - 1.0;
			gl_Position.z *= gl_Position.w;
		}
	#endif
#endif`,gv=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = vec4( mix( pow( sampledDiffuseColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), sampledDiffuseColor.rgb * 0.0773993808, vec3( lessThanEqual( sampledDiffuseColor.rgb, vec3( 0.04045 ) ) ) ), sampledDiffuseColor.w );
	
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,vv=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,xv=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,_v=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Mv=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,yv=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,bv=`#if defined( USE_MORPHCOLORS ) && defined( MORPHTARGETS_TEXTURE )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Sv=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	#ifdef MORPHTARGETS_TEXTURE
		for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
			if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
		}
	#else
		objectNormal += morphNormal0 * morphTargetInfluences[ 0 ];
		objectNormal += morphNormal1 * morphTargetInfluences[ 1 ];
		objectNormal += morphNormal2 * morphTargetInfluences[ 2 ];
		objectNormal += morphNormal3 * morphTargetInfluences[ 3 ];
	#endif
#endif`,wv=`#ifdef USE_MORPHTARGETS
	uniform float morphTargetBaseInfluence;
	#ifdef MORPHTARGETS_TEXTURE
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
		uniform sampler2DArray morphTargetsTexture;
		uniform ivec2 morphTargetsTextureSize;
		vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
			int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
			int y = texelIndex / morphTargetsTextureSize.x;
			int x = texelIndex - y * morphTargetsTextureSize.x;
			ivec3 morphUV = ivec3( x, y, morphTargetIndex );
			return texelFetch( morphTargetsTexture, morphUV, 0 );
		}
	#else
		#ifndef USE_MORPHNORMALS
			uniform float morphTargetInfluences[ 8 ];
		#else
			uniform float morphTargetInfluences[ 4 ];
		#endif
	#endif
#endif`,Ev=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	#ifdef MORPHTARGETS_TEXTURE
		for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
			if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
		}
	#else
		transformed += morphTarget0 * morphTargetInfluences[ 0 ];
		transformed += morphTarget1 * morphTargetInfluences[ 1 ];
		transformed += morphTarget2 * morphTargetInfluences[ 2 ];
		transformed += morphTarget3 * morphTargetInfluences[ 3 ];
		#ifndef USE_MORPHNORMALS
			transformed += morphTarget4 * morphTargetInfluences[ 4 ];
			transformed += morphTarget5 * morphTargetInfluences[ 5 ];
			transformed += morphTarget6 * morphTargetInfluences[ 6 ];
			transformed += morphTarget7 * morphTargetInfluences[ 7 ];
		#endif
	#endif
#endif`,Av=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Tv=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Rv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Cv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Pv=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Lv=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Dv=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Iv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Uv=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,kv=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Nv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Fv=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;
const vec3 PackFactors = vec3( 256. * 256. * 256., 256. * 256., 256. );
const vec4 UnpackFactors = UnpackDownscale / vec4( PackFactors, 1. );
const float ShiftRight8 = 1. / 256.;
vec4 packDepthToRGBA( const in float v ) {
	vec4 r = vec4( fract( v * PackFactors ), v );
	r.yzw -= r.xyz * ShiftRight8;	return r * PackUpscale;
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors );
}
vec2 packDepthToRG( in highp float v ) {
	return packDepthToRGBA( v ).yx;
}
float unpackRGToDepth( const in highp vec2 v ) {
	return unpackRGBAToDepth( vec4( v.xy, 0.0, 0.0 ) );
}
vec4 pack2HalfToRGBA( vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Ov=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Bv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,zv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Gv=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Hv=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Vv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Wv=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return shadow;
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
		vec3 lightToPosition = shadowCoord.xyz;
		float dp = ( length( lightToPosition ) - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );		dp += shadowBias;
		vec3 bd3D = normalize( lightToPosition );
		#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
			vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
			return (
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
			) * ( 1.0 / 9.0 );
		#else
			return texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
		#endif
	}
#endif`,Xv=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,qv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,$v=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Yv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,jv=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Zv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Kv=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Jv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Qv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,ex=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tx=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 OptimizedCineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,nx=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,ix=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
		vec3 refractedRayExit = position + transmissionRay;
		vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
		vec2 refractionCoords = ndcPos.xy / ndcPos.w;
		refractionCoords += 1.0;
		refractionCoords /= 2.0;
		vec4 transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
		vec3 transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,sx=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,rx=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,ox=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,ax=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const cx=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,lx=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ux=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,hx=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,fx=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,dx=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,px=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,mx=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#endif
}`,gx=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,vx=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,xx=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,_x=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Mx=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,yx=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,bx=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Sx=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,wx=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ex=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ax=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Tx=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Rx=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Cx=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Px=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Lx=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Dx=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Ix=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ux=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,kx=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Nx=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Fx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Ox=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Bx=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,zx=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec2 scale;
	scale.x = length( vec3( modelMatrix[ 0 ].x, modelMatrix[ 0 ].y, modelMatrix[ 0 ].z ) );
	scale.y = length( vec3( modelMatrix[ 1 ].x, modelMatrix[ 1 ].y, modelMatrix[ 1 ].z ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Gx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,$e={alphahash_fragment:l0,alphahash_pars_fragment:u0,alphamap_fragment:h0,alphamap_pars_fragment:f0,alphatest_fragment:d0,alphatest_pars_fragment:p0,aomap_fragment:m0,aomap_pars_fragment:g0,batching_pars_vertex:v0,batching_vertex:x0,begin_vertex:_0,beginnormal_vertex:M0,bsdfs:y0,iridescence_fragment:b0,bumpmap_pars_fragment:S0,clipping_planes_fragment:w0,clipping_planes_pars_fragment:E0,clipping_planes_pars_vertex:A0,clipping_planes_vertex:T0,color_fragment:R0,color_pars_fragment:C0,color_pars_vertex:P0,color_vertex:L0,common:D0,cube_uv_reflection_fragment:I0,defaultnormal_vertex:U0,displacementmap_pars_vertex:k0,displacementmap_vertex:N0,emissivemap_fragment:F0,emissivemap_pars_fragment:O0,colorspace_fragment:B0,colorspace_pars_fragment:z0,envmap_fragment:G0,envmap_common_pars_fragment:H0,envmap_pars_fragment:V0,envmap_pars_vertex:W0,envmap_physical_pars_fragment:nv,envmap_vertex:X0,fog_vertex:q0,fog_pars_vertex:$0,fog_fragment:Y0,fog_pars_fragment:j0,gradientmap_pars_fragment:Z0,lightmap_fragment:K0,lightmap_pars_fragment:J0,lights_lambert_fragment:Q0,lights_lambert_pars_fragment:ev,lights_pars_begin:tv,lights_toon_fragment:iv,lights_toon_pars_fragment:sv,lights_phong_fragment:rv,lights_phong_pars_fragment:ov,lights_physical_fragment:av,lights_physical_pars_fragment:cv,lights_fragment_begin:lv,lights_fragment_maps:uv,lights_fragment_end:hv,logdepthbuf_fragment:fv,logdepthbuf_pars_fragment:dv,logdepthbuf_pars_vertex:pv,logdepthbuf_vertex:mv,map_fragment:gv,map_pars_fragment:vv,map_particle_fragment:xv,map_particle_pars_fragment:_v,metalnessmap_fragment:Mv,metalnessmap_pars_fragment:yv,morphcolor_vertex:bv,morphnormal_vertex:Sv,morphtarget_pars_vertex:wv,morphtarget_vertex:Ev,normal_fragment_begin:Av,normal_fragment_maps:Tv,normal_pars_fragment:Rv,normal_pars_vertex:Cv,normal_vertex:Pv,normalmap_pars_fragment:Lv,clearcoat_normal_fragment_begin:Dv,clearcoat_normal_fragment_maps:Iv,clearcoat_pars_fragment:Uv,iridescence_pars_fragment:kv,opaque_fragment:Nv,packing:Fv,premultiplied_alpha_fragment:Ov,project_vertex:Bv,dithering_fragment:zv,dithering_pars_fragment:Gv,roughnessmap_fragment:Hv,roughnessmap_pars_fragment:Vv,shadowmap_pars_fragment:Wv,shadowmap_pars_vertex:Xv,shadowmap_vertex:qv,shadowmask_pars_fragment:$v,skinbase_vertex:Yv,skinning_pars_vertex:jv,skinning_vertex:Zv,skinnormal_vertex:Kv,specularmap_fragment:Jv,specularmap_pars_fragment:Qv,tonemapping_fragment:ex,tonemapping_pars_fragment:tx,transmission_fragment:nx,transmission_pars_fragment:ix,uv_pars_fragment:sx,uv_pars_vertex:rx,uv_vertex:ox,worldpos_vertex:ax,background_vert:cx,background_frag:lx,backgroundCube_vert:ux,backgroundCube_frag:hx,cube_vert:fx,cube_frag:dx,depth_vert:px,depth_frag:mx,distanceRGBA_vert:gx,distanceRGBA_frag:vx,equirect_vert:xx,equirect_frag:_x,linedashed_vert:Mx,linedashed_frag:yx,meshbasic_vert:bx,meshbasic_frag:Sx,meshlambert_vert:wx,meshlambert_frag:Ex,meshmatcap_vert:Ax,meshmatcap_frag:Tx,meshnormal_vert:Rx,meshnormal_frag:Cx,meshphong_vert:Px,meshphong_frag:Lx,meshphysical_vert:Dx,meshphysical_frag:Ix,meshtoon_vert:Ux,meshtoon_frag:kx,points_vert:Nx,points_frag:Fx,shadow_vert:Ox,shadow_frag:Bx,sprite_vert:zx,sprite_frag:Gx},_e={common:{diffuse:{value:new ie(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Qe},alphaMap:{value:null},alphaMapTransform:{value:new Qe},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Qe}},envmap:{envMap:{value:null},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Qe}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Qe}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Qe},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Qe},normalScale:{value:new De(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Qe},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Qe}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Qe}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Qe}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new ie(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new ie(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Qe},alphaTest:{value:0},uvTransform:{value:new Qe}},sprite:{diffuse:{value:new ie(16777215)},opacity:{value:1},center:{value:new De(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Qe},alphaMap:{value:null},alphaMapTransform:{value:new Qe},alphaTest:{value:0}}},zn={basic:{uniforms:Kt([_e.common,_e.specularmap,_e.envmap,_e.aomap,_e.lightmap,_e.fog]),vertexShader:$e.meshbasic_vert,fragmentShader:$e.meshbasic_frag},lambert:{uniforms:Kt([_e.common,_e.specularmap,_e.envmap,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.fog,_e.lights,{emissive:{value:new ie(0)}}]),vertexShader:$e.meshlambert_vert,fragmentShader:$e.meshlambert_frag},phong:{uniforms:Kt([_e.common,_e.specularmap,_e.envmap,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.fog,_e.lights,{emissive:{value:new ie(0)},specular:{value:new ie(1118481)},shininess:{value:30}}]),vertexShader:$e.meshphong_vert,fragmentShader:$e.meshphong_frag},standard:{uniforms:Kt([_e.common,_e.envmap,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.roughnessmap,_e.metalnessmap,_e.fog,_e.lights,{emissive:{value:new ie(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:$e.meshphysical_vert,fragmentShader:$e.meshphysical_frag},toon:{uniforms:Kt([_e.common,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.gradientmap,_e.fog,_e.lights,{emissive:{value:new ie(0)}}]),vertexShader:$e.meshtoon_vert,fragmentShader:$e.meshtoon_frag},matcap:{uniforms:Kt([_e.common,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.fog,{matcap:{value:null}}]),vertexShader:$e.meshmatcap_vert,fragmentShader:$e.meshmatcap_frag},points:{uniforms:Kt([_e.points,_e.fog]),vertexShader:$e.points_vert,fragmentShader:$e.points_frag},dashed:{uniforms:Kt([_e.common,_e.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:$e.linedashed_vert,fragmentShader:$e.linedashed_frag},depth:{uniforms:Kt([_e.common,_e.displacementmap]),vertexShader:$e.depth_vert,fragmentShader:$e.depth_frag},normal:{uniforms:Kt([_e.common,_e.bumpmap,_e.normalmap,_e.displacementmap,{opacity:{value:1}}]),vertexShader:$e.meshnormal_vert,fragmentShader:$e.meshnormal_frag},sprite:{uniforms:Kt([_e.sprite,_e.fog]),vertexShader:$e.sprite_vert,fragmentShader:$e.sprite_frag},background:{uniforms:{uvTransform:{value:new Qe},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:$e.background_vert,fragmentShader:$e.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1}},vertexShader:$e.backgroundCube_vert,fragmentShader:$e.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:$e.cube_vert,fragmentShader:$e.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:$e.equirect_vert,fragmentShader:$e.equirect_frag},distanceRGBA:{uniforms:Kt([_e.common,_e.displacementmap,{referencePosition:{value:new $},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:$e.distanceRGBA_vert,fragmentShader:$e.distanceRGBA_frag},shadow:{uniforms:Kt([_e.lights,_e.fog,{color:{value:new ie(0)},opacity:{value:1}}]),vertexShader:$e.shadow_vert,fragmentShader:$e.shadow_frag}};zn.physical={uniforms:Kt([zn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Qe},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Qe},clearcoatNormalScale:{value:new De(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Qe},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Qe},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Qe},sheen:{value:0},sheenColor:{value:new ie(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Qe},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Qe},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Qe},transmissionSamplerSize:{value:new De},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Qe},attenuationDistance:{value:0},attenuationColor:{value:new ie(0)},specularColor:{value:new ie(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Qe},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Qe},anisotropyVector:{value:new De},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Qe}}]),vertexShader:$e.meshphysical_vert,fragmentShader:$e.meshphysical_frag};const Po={r:0,b:0,g:0};function Hx(n,e,t,i,s,r,o){const c=new ie(0);let a=r===!0?0:1,l,u,f=null,d=0,h=null;function p(m,g){let y=!1,x=g.isScene===!0?g.background:null;x&&x.isTexture&&(x=(g.backgroundBlurriness>0?t:e).get(x)),x===null?v(c,a):x&&x.isColor&&(v(x,1),y=!0);const M=n.xr.getEnvironmentBlendMode();M==="additive"?i.buffers.color.setClear(0,0,0,1,o):M==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,o),(n.autoClear||y)&&n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil),x&&(x.isCubeTexture||x.mapping===wa)?(u===void 0&&(u=new Wt(new gs(1,1,1),new di({name:"BackgroundCubeMaterial",uniforms:vr(zn.backgroundCube.uniforms),vertexShader:zn.backgroundCube.vertexShader,fragmentShader:zn.backgroundCube.fragmentShader,side:tn,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(w,_,S){this.matrixWorld.copyPosition(S.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(u)),u.material.uniforms.envMap.value=x,u.material.uniforms.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=g.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=g.backgroundIntensity,u.material.toneMapped=ut.getTransfer(x.colorSpace)!==ht,(f!==x||d!==x.version||h!==n.toneMapping)&&(u.material.needsUpdate=!0,f=x,d=x.version,h=n.toneMapping),u.layers.enableAll(),m.unshift(u,u.geometry,u.material,0,0,null)):x&&x.isTexture&&(l===void 0&&(l=new Wt(new io(2,2),new di({name:"BackgroundMaterial",uniforms:vr(zn.background.uniforms),vertexShader:zn.background.vertexShader,fragmentShader:zn.background.fragmentShader,side:fi,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=x,l.material.uniforms.backgroundIntensity.value=g.backgroundIntensity,l.material.toneMapped=ut.getTransfer(x.colorSpace)!==ht,x.matrixAutoUpdate===!0&&x.updateMatrix(),l.material.uniforms.uvTransform.value.copy(x.matrix),(f!==x||d!==x.version||h!==n.toneMapping)&&(l.material.needsUpdate=!0,f=x,d=x.version,h=n.toneMapping),l.layers.enableAll(),m.unshift(l,l.geometry,l.material,0,0,null))}function v(m,g){m.getRGB(Po,Id(n)),i.buffers.color.setClear(Po.r,Po.g,Po.b,g,o)}return{getClearColor:function(){return c},setClearColor:function(m,g=1){c.set(m),a=g,v(c,a)},getClearAlpha:function(){return a},setClearAlpha:function(m){a=m,v(c,a)},render:p}}function Vx(n,e,t,i){const s=n.getParameter(n.MAX_VERTEX_ATTRIBS),r=i.isWebGL2?null:e.get("OES_vertex_array_object"),o=i.isWebGL2||r!==null,c={},a=m(null);let l=a,u=!1;function f(T,L,R,I,U){let N=!1;if(o){const B=v(I,R,L);l!==B&&(l=B,h(l.object)),N=g(T,I,R,U),N&&y(T,I,R,U)}else{const B=L.wireframe===!0;(l.geometry!==I.id||l.program!==R.id||l.wireframe!==B)&&(l.geometry=I.id,l.program=R.id,l.wireframe=B,N=!0)}U!==null&&t.update(U,n.ELEMENT_ARRAY_BUFFER),(N||u)&&(u=!1,E(T,L,R,I),U!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,t.get(U).buffer))}function d(){return i.isWebGL2?n.createVertexArray():r.createVertexArrayOES()}function h(T){return i.isWebGL2?n.bindVertexArray(T):r.bindVertexArrayOES(T)}function p(T){return i.isWebGL2?n.deleteVertexArray(T):r.deleteVertexArrayOES(T)}function v(T,L,R){const I=R.wireframe===!0;let U=c[T.id];U===void 0&&(U={},c[T.id]=U);let N=U[L.id];N===void 0&&(N={},U[L.id]=N);let B=N[I];return B===void 0&&(B=m(d()),N[I]=B),B}function m(T){const L=[],R=[],I=[];for(let U=0;U<s;U++)L[U]=0,R[U]=0,I[U]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:L,enabledAttributes:R,attributeDivisors:I,object:T,attributes:{},index:null}}function g(T,L,R,I){const U=l.attributes,N=L.attributes;let B=0;const V=R.getAttributes();for(const G in V)if(V[G].location>=0){const z=U[G];let X=N[G];if(X===void 0&&(G==="instanceMatrix"&&T.instanceMatrix&&(X=T.instanceMatrix),G==="instanceColor"&&T.instanceColor&&(X=T.instanceColor)),z===void 0||z.attribute!==X||X&&z.data!==X.data)return!0;B++}return l.attributesNum!==B||l.index!==I}function y(T,L,R,I){const U={},N=L.attributes;let B=0;const V=R.getAttributes();for(const G in V)if(V[G].location>=0){let z=N[G];z===void 0&&(G==="instanceMatrix"&&T.instanceMatrix&&(z=T.instanceMatrix),G==="instanceColor"&&T.instanceColor&&(z=T.instanceColor));const X={};X.attribute=z,z&&z.data&&(X.data=z.data),U[G]=X,B++}l.attributes=U,l.attributesNum=B,l.index=I}function x(){const T=l.newAttributes;for(let L=0,R=T.length;L<R;L++)T[L]=0}function M(T){w(T,0)}function w(T,L){const R=l.newAttributes,I=l.enabledAttributes,U=l.attributeDivisors;R[T]=1,I[T]===0&&(n.enableVertexAttribArray(T),I[T]=1),U[T]!==L&&((i.isWebGL2?n:e.get("ANGLE_instanced_arrays"))[i.isWebGL2?"vertexAttribDivisor":"vertexAttribDivisorANGLE"](T,L),U[T]=L)}function _(){const T=l.newAttributes,L=l.enabledAttributes;for(let R=0,I=L.length;R<I;R++)L[R]!==T[R]&&(n.disableVertexAttribArray(R),L[R]=0)}function S(T,L,R,I,U,N,B){B===!0?n.vertexAttribIPointer(T,L,R,U,N):n.vertexAttribPointer(T,L,R,I,U,N)}function E(T,L,R,I){if(i.isWebGL2===!1&&(T.isInstancedMesh||I.isInstancedBufferGeometry)&&e.get("ANGLE_instanced_arrays")===null)return;x();const U=I.attributes,N=R.getAttributes(),B=L.defaultAttributeValues;for(const V in N){const G=N[V];if(G.location>=0){let q=U[V];if(q===void 0&&(V==="instanceMatrix"&&T.instanceMatrix&&(q=T.instanceMatrix),V==="instanceColor"&&T.instanceColor&&(q=T.instanceColor)),q!==void 0){const z=q.normalized,X=q.itemSize,Y=t.get(q);if(Y===void 0)continue;const Z=Y.buffer,te=Y.type,K=Y.bytesPerElement,se=i.isWebGL2===!0&&(te===n.INT||te===n.UNSIGNED_INT||q.gpuType===vd);if(q.isInterleavedBufferAttribute){const oe=q.data,W=oe.stride,Me=q.offset;if(oe.isInstancedInterleavedBuffer){for(let fe=0;fe<G.locationSize;fe++)w(G.location+fe,oe.meshPerAttribute);T.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=oe.meshPerAttribute*oe.count)}else for(let fe=0;fe<G.locationSize;fe++)M(G.location+fe);n.bindBuffer(n.ARRAY_BUFFER,Z);for(let fe=0;fe<G.locationSize;fe++)S(G.location+fe,X/G.locationSize,te,z,W*K,(Me+X/G.locationSize*fe)*K,se)}else{if(q.isInstancedBufferAttribute){for(let oe=0;oe<G.locationSize;oe++)w(G.location+oe,q.meshPerAttribute);T.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=q.meshPerAttribute*q.count)}else for(let oe=0;oe<G.locationSize;oe++)M(G.location+oe);n.bindBuffer(n.ARRAY_BUFFER,Z);for(let oe=0;oe<G.locationSize;oe++)S(G.location+oe,X/G.locationSize,te,z,X*K,X/G.locationSize*oe*K,se)}}else if(B!==void 0){const z=B[V];if(z!==void 0)switch(z.length){case 2:n.vertexAttrib2fv(G.location,z);break;case 3:n.vertexAttrib3fv(G.location,z);break;case 4:n.vertexAttrib4fv(G.location,z);break;default:n.vertexAttrib1fv(G.location,z)}}}}_()}function C(){D();for(const T in c){const L=c[T];for(const R in L){const I=L[R];for(const U in I)p(I[U].object),delete I[U];delete L[R]}delete c[T]}}function b(T){if(c[T.id]===void 0)return;const L=c[T.id];for(const R in L){const I=L[R];for(const U in I)p(I[U].object),delete I[U];delete L[R]}delete c[T.id]}function A(T){for(const L in c){const R=c[L];if(R[T.id]===void 0)continue;const I=R[T.id];for(const U in I)p(I[U].object),delete I[U];delete R[T.id]}}function D(){P(),u=!0,l!==a&&(l=a,h(l.object))}function P(){a.geometry=null,a.program=null,a.wireframe=!1}return{setup:f,reset:D,resetDefaultState:P,dispose:C,releaseStatesOfGeometry:b,releaseStatesOfProgram:A,initAttributes:x,enableAttribute:M,disableUnusedAttributes:_}}function Wx(n,e,t,i){const s=i.isWebGL2;let r;function o(u){r=u}function c(u,f){n.drawArrays(r,u,f),t.update(f,r,1)}function a(u,f,d){if(d===0)return;let h,p;if(s)h=n,p="drawArraysInstanced";else if(h=e.get("ANGLE_instanced_arrays"),p="drawArraysInstancedANGLE",h===null){console.error("THREE.WebGLBufferRenderer: using THREE.InstancedBufferGeometry but hardware does not support extension ANGLE_instanced_arrays.");return}h[p](r,u,f,d),t.update(f,r,d)}function l(u,f,d){if(d===0)return;const h=e.get("WEBGL_multi_draw");if(h===null)for(let p=0;p<d;p++)this.render(u[p],f[p]);else{h.multiDrawArraysWEBGL(r,u,0,f,0,d);let p=0;for(let v=0;v<d;v++)p+=f[v];t.update(p,r,1)}}this.setMode=o,this.render=c,this.renderInstances=a,this.renderMultiDraw=l}function Xx(n,e,t){let i;function s(){if(i!==void 0)return i;if(e.has("EXT_texture_filter_anisotropic")===!0){const S=e.get("EXT_texture_filter_anisotropic");i=n.getParameter(S.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function r(S){if(S==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";S="mediump"}return S==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}const o=typeof WebGL2RenderingContext<"u"&&n.constructor.name==="WebGL2RenderingContext";let c=t.precision!==void 0?t.precision:"highp";const a=r(c);a!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",a,"instead."),c=a);const l=o||e.has("WEBGL_draw_buffers"),u=t.logarithmicDepthBuffer===!0,f=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),d=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=n.getParameter(n.MAX_TEXTURE_SIZE),p=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),v=n.getParameter(n.MAX_VERTEX_ATTRIBS),m=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),g=n.getParameter(n.MAX_VARYING_VECTORS),y=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),x=d>0,M=o||e.has("OES_texture_float"),w=x&&M,_=o?n.getParameter(n.MAX_SAMPLES):0;return{isWebGL2:o,drawBuffers:l,getMaxAnisotropy:s,getMaxPrecision:r,precision:c,logarithmicDepthBuffer:u,maxTextures:f,maxVertexTextures:d,maxTextureSize:h,maxCubemapSize:p,maxAttributes:v,maxVertexUniforms:m,maxVaryings:g,maxFragmentUniforms:y,vertexTextures:x,floatFragmentTextures:M,floatVertexTextures:w,maxSamples:_}}function qx(n){const e=this;let t=null,i=0,s=!1,r=!1;const o=new Ei,c=new Qe,a={value:null,needsUpdate:!1};this.uniform=a,this.numPlanes=0,this.numIntersection=0,this.init=function(f,d){const h=f.length!==0||d||i!==0||s;return s=d,i=f.length,h},this.beginShadows=function(){r=!0,u(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,d){t=u(f,d,0)},this.setState=function(f,d,h){const p=f.clippingPlanes,v=f.clipIntersection,m=f.clipShadows,g=n.get(f);if(!s||p===null||p.length===0||r&&!m)r?u(null):l();else{const y=r?0:i,x=y*4;let M=g.clippingState||null;a.value=M,M=u(p,d,x,h);for(let w=0;w!==x;++w)M[w]=t[w];g.clippingState=M,this.numIntersection=v?this.numPlanes:0,this.numPlanes+=y}};function l(){a.value!==t&&(a.value=t,a.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function u(f,d,h,p){const v=f!==null?f.length:0;let m=null;if(v!==0){if(m=a.value,p!==!0||m===null){const g=h+v*4,y=d.matrixWorldInverse;c.getNormalMatrix(y),(m===null||m.length<g)&&(m=new Float32Array(g));for(let x=0,M=h;x!==v;++x,M+=4)o.copy(f[x]).applyMatrix4(y,c),o.normal.toArray(m,M),m[M+3]=o.constant}a.value=m,a.needsUpdate=!0}return e.numPlanes=v,e.numIntersection=0,m}}function $x(n){let e=new WeakMap;function t(o,c){return c===aa?o.mapping=dr:c===sl&&(o.mapping=pr),o}function i(o){if(o&&o.isTexture){const c=o.mapping;if(c===aa||c===sl)if(e.has(o)){const a=e.get(o).texture;return t(a,o.mapping)}else{const a=o.image;if(a&&a.height>0){const l=new r0(a.height);return l.fromEquirectangularTexture(n,o),e.set(o,l),o.addEventListener("dispose",s),t(l.texture,o.mapping)}else return null}}return o}function s(o){const c=o.target;c.removeEventListener("dispose",s);const a=e.get(c);a!==void 0&&(e.delete(c),a.dispose())}function r(){e=new WeakMap}return{get:i,dispose:r}}class Fd extends Ud{constructor(e=-1,t=1,i=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=i-e,o=i+e,c=s+t,a=s-t;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,c-=u*this.view.offsetY,a=c-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,c,a,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}const er=4,wh=[.125,.215,.35,.446,.526,.582],is=20,xc=new Fd,Eh=new ie;let _c=null,Mc=0,yc=0;const ts=(1+Math.sqrt(5))/2,Fs=1/ts,Ah=[new $(1,1,1),new $(-1,1,1),new $(1,1,-1),new $(-1,1,-1),new $(0,ts,Fs),new $(0,ts,-Fs),new $(Fs,0,ts),new $(-Fs,0,ts),new $(ts,Fs,0),new $(-ts,Fs,0)];class ul{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,i=.1,s=100){_c=this._renderer.getRenderTarget(),Mc=this._renderer.getActiveCubeFace(),yc=this._renderer.getActiveMipmapLevel(),this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(e,i,s,r),t>0&&this._blur(r,0,0,t),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ch(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Rh(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(_c,Mc,yc),e.scissorTest=!1,Lo(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===dr||e.mapping===pr?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),_c=this._renderer.getRenderTarget(),Mc=this._renderer.getActiveCubeFace(),yc=this._renderer.getActiveMipmapLevel();const i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:At,minFilter:At,generateMipmaps:!1,type:Ui,format:pn,colorSpace:qn,depthBuffer:!1},s=Th(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Th(e,t,i);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Yx(r)),this._blurMaterial=jx(r,e,t)}return s}_compileMaterial(e){const t=new Wt(this._lodPlanes[0],e);this._renderer.compile(t,xc)}_sceneToCubeUV(e,t,i,s){const c=new hn(90,1,t,i),a=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],u=this._renderer,f=u.autoClear,d=u.toneMapping;u.getClearColor(Eh),u.toneMapping=Di,u.autoClear=!1;const h=new Yl({name:"PMREM.Background",side:tn,depthWrite:!1,depthTest:!1}),p=new Wt(new gs,h);let v=!1;const m=e.background;m?m.isColor&&(h.color.copy(m),e.background=null,v=!0):(h.color.copy(Eh),v=!0);for(let g=0;g<6;g++){const y=g%3;y===0?(c.up.set(0,a[g],0),c.lookAt(l[g],0,0)):y===1?(c.up.set(0,0,a[g]),c.lookAt(0,l[g],0)):(c.up.set(0,a[g],0),c.lookAt(0,0,l[g]));const x=this._cubeSize;Lo(s,y*x,g>2?x:0,x,x),u.setRenderTarget(s),v&&u.render(p,c),u.render(e,c)}p.geometry.dispose(),p.material.dispose(),u.toneMapping=d,u.autoClear=f,e.background=m}_textureToCubeUV(e,t){const i=this._renderer,s=e.mapping===dr||e.mapping===pr;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ch()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Rh());const r=s?this._cubemapMaterial:this._equirectMaterial,o=new Wt(this._lodPlanes[0],r),c=r.uniforms;c.envMap.value=e;const a=this._cubeSize;Lo(t,0,0,3*a,2*a),i.setRenderTarget(t),i.render(o,xc)}_applyPMREM(e){const t=this._renderer,i=t.autoClear;t.autoClear=!1;for(let s=1;s<this._lodPlanes.length;s++){const r=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),o=Ah[(s-1)%Ah.length];this._blur(e,s-1,s,r,o)}t.autoClear=i}_blur(e,t,i,s,r){const o=this._pingPongRenderTarget;this._halfBlur(e,o,t,i,s,"latitudinal",r),this._halfBlur(o,e,i,i,s,"longitudinal",r)}_halfBlur(e,t,i,s,r,o,c){const a=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,f=new Wt(this._lodPlanes[s],l),d=l.uniforms,h=this._sizeLods[i]-1,p=isFinite(r)?Math.PI/(2*h):2*Math.PI/(2*is-1),v=r/p,m=isFinite(r)?1+Math.floor(u*v):is;m>is&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${is}`);const g=[];let y=0;for(let S=0;S<is;++S){const E=S/v,C=Math.exp(-E*E/2);g.push(C),S===0?y+=C:S<m&&(y+=2*C)}for(let S=0;S<g.length;S++)g[S]=g[S]/y;d.envMap.value=e.texture,d.samples.value=m,d.weights.value=g,d.latitudinal.value=o==="latitudinal",c&&(d.poleAxis.value=c);const{_lodMax:x}=this;d.dTheta.value=p,d.mipInt.value=x-i;const M=this._sizeLods[s],w=3*M*(s>x-er?s-x+er:0),_=4*(this._cubeSize-M);Lo(t,w,_,3*M,2*M),a.setRenderTarget(t),a.render(f,xc)}}function Yx(n){const e=[],t=[],i=[];let s=n;const r=n-er+1+wh.length;for(let o=0;o<r;o++){const c=Math.pow(2,s);t.push(c);let a=1/c;o>n-er?a=wh[o-n+er-1]:o===0&&(a=0),i.push(a);const l=1/(c-2),u=-l,f=1+l,d=[u,u,f,u,f,f,u,u,f,f,u,f],h=6,p=6,v=3,m=2,g=1,y=new Float32Array(v*p*h),x=new Float32Array(m*p*h),M=new Float32Array(g*p*h);for(let _=0;_<h;_++){const S=_%3*2/3-1,E=_>2?0:-1,C=[S,E,0,S+2/3,E,0,S+2/3,E+1,0,S,E,0,S+2/3,E+1,0,S,E+1,0];y.set(C,v*p*_),x.set(d,m*p*_);const b=[_,_,_,_,_,_];M.set(b,g*p*_)}const w=new dt;w.setAttribute("position",new nt(y,v)),w.setAttribute("uv",new nt(x,m)),w.setAttribute("faceIndex",new nt(M,g)),e.push(w),s>er&&s--}return{lodPlanes:e,sizeLods:t,sigmas:i}}function Th(n,e,t){const i=new Gi(n,e,t);return i.texture.mapping=wa,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Lo(n,e,t,i,s){n.viewport.set(e,t,i,s),n.scissor.set(e,t,i,s)}function jx(n,e,t){const i=new Float32Array(is),s=new $(0,1,0);return new di({name:"SphericalGaussianBlur",defines:{n:is,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Zl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Li,depthTest:!1,depthWrite:!1})}function Rh(){return new di({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Zl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Li,depthTest:!1,depthWrite:!1})}function Ch(){return new di({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Zl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Li,depthTest:!1,depthWrite:!1})}function Zl(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Zx(n){let e=new WeakMap,t=null;function i(c){if(c&&c.isTexture){const a=c.mapping,l=a===aa||a===sl,u=a===dr||a===pr;if(l||u)if(c.isRenderTargetTexture&&c.needsPMREMUpdate===!0){c.needsPMREMUpdate=!1;let f=e.get(c);return t===null&&(t=new ul(n)),f=l?t.fromEquirectangular(c,f):t.fromCubemap(c,f),e.set(c,f),f.texture}else{if(e.has(c))return e.get(c).texture;{const f=c.image;if(l&&f&&f.height>0||u&&f&&s(f)){t===null&&(t=new ul(n));const d=l?t.fromEquirectangular(c):t.fromCubemap(c);return e.set(c,d),c.addEventListener("dispose",r),d.texture}else return null}}}return c}function s(c){let a=0;const l=6;for(let u=0;u<l;u++)c[u]!==void 0&&a++;return a===l}function r(c){const a=c.target;a.removeEventListener("dispose",r);const l=e.get(a);l!==void 0&&(e.delete(a),l.dispose())}function o(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:i,dispose:o}}function Kx(n){const e={};function t(i){if(e[i]!==void 0)return e[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return e[i]=s,s}return{has:function(i){return t(i)!==null},init:function(i){i.isWebGL2?(t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance")):(t("WEBGL_depth_texture"),t("OES_texture_float"),t("OES_texture_half_float"),t("OES_texture_half_float_linear"),t("OES_standard_derivatives"),t("OES_element_index_uint"),t("OES_vertex_array_object"),t("ANGLE_instanced_arrays")),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture")},get:function(i){const s=t(i);return s===null&&console.warn("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function Jx(n,e,t,i){const s={},r=new WeakMap;function o(f){const d=f.target;d.index!==null&&e.remove(d.index);for(const p in d.attributes)e.remove(d.attributes[p]);for(const p in d.morphAttributes){const v=d.morphAttributes[p];for(let m=0,g=v.length;m<g;m++)e.remove(v[m])}d.removeEventListener("dispose",o),delete s[d.id];const h=r.get(d);h&&(e.remove(h),r.delete(d)),i.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,t.memory.geometries--}function c(f,d){return s[d.id]===!0||(d.addEventListener("dispose",o),s[d.id]=!0,t.memory.geometries++),d}function a(f){const d=f.attributes;for(const p in d)e.update(d[p],n.ARRAY_BUFFER);const h=f.morphAttributes;for(const p in h){const v=h[p];for(let m=0,g=v.length;m<g;m++)e.update(v[m],n.ARRAY_BUFFER)}}function l(f){const d=[],h=f.index,p=f.attributes.position;let v=0;if(h!==null){const y=h.array;v=h.version;for(let x=0,M=y.length;x<M;x+=3){const w=y[x+0],_=y[x+1],S=y[x+2];d.push(w,_,_,S,S,w)}}else if(p!==void 0){const y=p.array;v=p.version;for(let x=0,M=y.length/3-1;x<M;x+=3){const w=x+0,_=x+1,S=x+2;d.push(w,_,_,S,S,w)}}else return;const m=new(Ad(d)?Dd:jl)(d,1);m.version=v;const g=r.get(f);g&&e.remove(g),r.set(f,m)}function u(f){const d=r.get(f);if(d){const h=f.index;h!==null&&d.version<h.version&&l(f)}else l(f);return r.get(f)}return{get:c,update:a,getWireframeAttribute:u}}function Qx(n,e,t,i){const s=i.isWebGL2;let r;function o(h){r=h}let c,a;function l(h){c=h.type,a=h.bytesPerElement}function u(h,p){n.drawElements(r,p,c,h*a),t.update(p,r,1)}function f(h,p,v){if(v===0)return;let m,g;if(s)m=n,g="drawElementsInstanced";else if(m=e.get("ANGLE_instanced_arrays"),g="drawElementsInstancedANGLE",m===null){console.error("THREE.WebGLIndexedBufferRenderer: using THREE.InstancedBufferGeometry but hardware does not support extension ANGLE_instanced_arrays.");return}m[g](r,p,c,h*a,v),t.update(p,r,v)}function d(h,p,v){if(v===0)return;const m=e.get("WEBGL_multi_draw");if(m===null)for(let g=0;g<v;g++)this.render(h[g]/a,p[g]);else{m.multiDrawElementsWEBGL(r,p,0,c,h,0,v);let g=0;for(let y=0;y<v;y++)g+=p[y];t.update(g,r,1)}}this.setMode=o,this.setIndex=l,this.render=u,this.renderInstances=f,this.renderMultiDraw=d}function e1(n){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,o,c){switch(t.calls++,o){case n.TRIANGLES:t.triangles+=c*(r/3);break;case n.LINES:t.lines+=c*(r/2);break;case n.LINE_STRIP:t.lines+=c*(r-1);break;case n.LINE_LOOP:t.lines+=c*r;break;case n.POINTS:t.points+=c*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:i}}function t1(n,e){return n[0]-e[0]}function n1(n,e){return Math.abs(e[1])-Math.abs(n[1])}function i1(n,e,t){const i={},s=new Float32Array(8),r=new WeakMap,o=new bt,c=[];for(let l=0;l<8;l++)c[l]=[l,0];function a(l,u,f){const d=l.morphTargetInfluences;if(e.isWebGL2===!0){const h=u.morphAttributes.position||u.morphAttributes.normal||u.morphAttributes.color,p=h!==void 0?h.length:0;let v=r.get(u);if(v===void 0||v.count!==p){let T=function(){D.dispose(),r.delete(u),u.removeEventListener("dispose",T)};v!==void 0&&v.texture.dispose();const y=u.morphAttributes.position!==void 0,x=u.morphAttributes.normal!==void 0,M=u.morphAttributes.color!==void 0,w=u.morphAttributes.position||[],_=u.morphAttributes.normal||[],S=u.morphAttributes.color||[];let E=0;y===!0&&(E=1),x===!0&&(E=2),M===!0&&(E=3);let C=u.attributes.position.count*E,b=1;C>e.maxTextureSize&&(b=Math.ceil(C/e.maxTextureSize),C=e.maxTextureSize);const A=new Float32Array(C*b*4*p),D=new Cd(A,C,b,p);D.type=Pn,D.needsUpdate=!0;const P=E*4;for(let L=0;L<p;L++){const R=w[L],I=_[L],U=S[L],N=C*b*4*L;for(let B=0;B<R.count;B++){const V=B*P;y===!0&&(o.fromBufferAttribute(R,B),A[N+V+0]=o.x,A[N+V+1]=o.y,A[N+V+2]=o.z,A[N+V+3]=0),x===!0&&(o.fromBufferAttribute(I,B),A[N+V+4]=o.x,A[N+V+5]=o.y,A[N+V+6]=o.z,A[N+V+7]=0),M===!0&&(o.fromBufferAttribute(U,B),A[N+V+8]=o.x,A[N+V+9]=o.y,A[N+V+10]=o.z,A[N+V+11]=U.itemSize===4?o.w:1)}}v={count:p,texture:D,size:new De(C,b)},r.set(u,v),u.addEventListener("dispose",T)}let m=0;for(let y=0;y<d.length;y++)m+=d[y];const g=u.morphTargetsRelative?1:1-m;f.getUniforms().setValue(n,"morphTargetBaseInfluence",g),f.getUniforms().setValue(n,"morphTargetInfluences",d),f.getUniforms().setValue(n,"morphTargetsTexture",v.texture,t),f.getUniforms().setValue(n,"morphTargetsTextureSize",v.size)}else{const h=d===void 0?0:d.length;let p=i[u.id];if(p===void 0||p.length!==h){p=[];for(let x=0;x<h;x++)p[x]=[x,0];i[u.id]=p}for(let x=0;x<h;x++){const M=p[x];M[0]=x,M[1]=d[x]}p.sort(n1);for(let x=0;x<8;x++)x<h&&p[x][1]?(c[x][0]=p[x][0],c[x][1]=p[x][1]):(c[x][0]=Number.MAX_SAFE_INTEGER,c[x][1]=0);c.sort(t1);const v=u.morphAttributes.position,m=u.morphAttributes.normal;let g=0;for(let x=0;x<8;x++){const M=c[x],w=M[0],_=M[1];w!==Number.MAX_SAFE_INTEGER&&_?(v&&u.getAttribute("morphTarget"+x)!==v[w]&&u.setAttribute("morphTarget"+x,v[w]),m&&u.getAttribute("morphNormal"+x)!==m[w]&&u.setAttribute("morphNormal"+x,m[w]),s[x]=_,g+=_):(v&&u.hasAttribute("morphTarget"+x)===!0&&u.deleteAttribute("morphTarget"+x),m&&u.hasAttribute("morphNormal"+x)===!0&&u.deleteAttribute("morphNormal"+x),s[x]=0)}const y=u.morphTargetsRelative?1:1-g;f.getUniforms().setValue(n,"morphTargetBaseInfluence",y),f.getUniforms().setValue(n,"morphTargetInfluences",s)}}return{update:a}}function s1(n,e,t,i){let s=new WeakMap;function r(a){const l=i.render.frame,u=a.geometry,f=e.get(a,u);if(s.get(f)!==l&&(e.update(f),s.set(f,l)),a.isInstancedMesh&&(a.hasEventListener("dispose",c)===!1&&a.addEventListener("dispose",c),s.get(a)!==l&&(t.update(a.instanceMatrix,n.ARRAY_BUFFER),a.instanceColor!==null&&t.update(a.instanceColor,n.ARRAY_BUFFER),s.set(a,l))),a.isSkinnedMesh){const d=a.skeleton;s.get(d)!==l&&(d.update(),s.set(d,l))}return f}function o(){s=new WeakMap}function c(a){const l=a.target;l.removeEventListener("dispose",c),t.remove(l.instanceMatrix),l.instanceColor!==null&&t.remove(l.instanceColor)}return{update:r,dispose:o}}class Od extends Yt{constructor(e,t,i,s,r,o,c,a,l,u){if(u=u!==void 0?u:as,u!==as&&u!==gr)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&u===as&&(i=Pi),i===void 0&&u===gr&&(i=os),super(null,s,r,o,c,a,u,i,l),this.isDepthTexture=!0,this.image={width:e,height:t},this.magFilter=c!==void 0?c:Ht,this.minFilter=a!==void 0?a:Ht,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}const Bd=new Yt,zd=new Od(1,1);zd.compareFunction=Ed;const Gd=new Cd,Hd=new Fg,Vd=new kd,Ph=[],Lh=[],Dh=new Float32Array(16),Ih=new Float32Array(9),Uh=new Float32Array(4);function Er(n,e,t){const i=n[0];if(i<=0||i>0)return n;const s=e*t;let r=Ph[s];if(r===void 0&&(r=new Float32Array(s),Ph[s]=r),e!==0){i.toArray(r,0);for(let o=1,c=0;o!==e;++o)c+=t,n[o].toArray(r,c)}return r}function Nt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function Ft(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function Ra(n,e){let t=Lh[e];t===void 0&&(t=new Int32Array(e),Lh[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function r1(n,e){const t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function o1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Nt(t,e))return;n.uniform2fv(this.addr,e),Ft(t,e)}}function a1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Nt(t,e))return;n.uniform3fv(this.addr,e),Ft(t,e)}}function c1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Nt(t,e))return;n.uniform4fv(this.addr,e),Ft(t,e)}}function l1(n,e){const t=this.cache,i=e.elements;if(i===void 0){if(Nt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),Ft(t,e)}else{if(Nt(t,i))return;Uh.set(i),n.uniformMatrix2fv(this.addr,!1,Uh),Ft(t,i)}}function u1(n,e){const t=this.cache,i=e.elements;if(i===void 0){if(Nt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),Ft(t,e)}else{if(Nt(t,i))return;Ih.set(i),n.uniformMatrix3fv(this.addr,!1,Ih),Ft(t,i)}}function h1(n,e){const t=this.cache,i=e.elements;if(i===void 0){if(Nt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),Ft(t,e)}else{if(Nt(t,i))return;Dh.set(i),n.uniformMatrix4fv(this.addr,!1,Dh),Ft(t,i)}}function f1(n,e){const t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function d1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Nt(t,e))return;n.uniform2iv(this.addr,e),Ft(t,e)}}function p1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Nt(t,e))return;n.uniform3iv(this.addr,e),Ft(t,e)}}function m1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Nt(t,e))return;n.uniform4iv(this.addr,e),Ft(t,e)}}function g1(n,e){const t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function v1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Nt(t,e))return;n.uniform2uiv(this.addr,e),Ft(t,e)}}function x1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Nt(t,e))return;n.uniform3uiv(this.addr,e),Ft(t,e)}}function _1(n,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Nt(t,e))return;n.uniform4uiv(this.addr,e),Ft(t,e)}}function M1(n,e,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);const r=this.type===n.SAMPLER_2D_SHADOW?zd:Bd;t.setTexture2D(e||r,s)}function y1(n,e,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture3D(e||Hd,s)}function b1(n,e,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTextureCube(e||Vd,s)}function S1(n,e,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture2DArray(e||Gd,s)}function w1(n){switch(n){case 5126:return r1;case 35664:return o1;case 35665:return a1;case 35666:return c1;case 35674:return l1;case 35675:return u1;case 35676:return h1;case 5124:case 35670:return f1;case 35667:case 35671:return d1;case 35668:case 35672:return p1;case 35669:case 35673:return m1;case 5125:return g1;case 36294:return v1;case 36295:return x1;case 36296:return _1;case 35678:case 36198:case 36298:case 36306:case 35682:return M1;case 35679:case 36299:case 36307:return y1;case 35680:case 36300:case 36308:case 36293:return b1;case 36289:case 36303:case 36311:case 36292:return S1}}function E1(n,e){n.uniform1fv(this.addr,e)}function A1(n,e){const t=Er(e,this.size,2);n.uniform2fv(this.addr,t)}function T1(n,e){const t=Er(e,this.size,3);n.uniform3fv(this.addr,t)}function R1(n,e){const t=Er(e,this.size,4);n.uniform4fv(this.addr,t)}function C1(n,e){const t=Er(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function P1(n,e){const t=Er(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function L1(n,e){const t=Er(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function D1(n,e){n.uniform1iv(this.addr,e)}function I1(n,e){n.uniform2iv(this.addr,e)}function U1(n,e){n.uniform3iv(this.addr,e)}function k1(n,e){n.uniform4iv(this.addr,e)}function N1(n,e){n.uniform1uiv(this.addr,e)}function F1(n,e){n.uniform2uiv(this.addr,e)}function O1(n,e){n.uniform3uiv(this.addr,e)}function B1(n,e){n.uniform4uiv(this.addr,e)}function z1(n,e,t){const i=this.cache,s=e.length,r=Ra(t,s);Nt(i,r)||(n.uniform1iv(this.addr,r),Ft(i,r));for(let o=0;o!==s;++o)t.setTexture2D(e[o]||Bd,r[o])}function G1(n,e,t){const i=this.cache,s=e.length,r=Ra(t,s);Nt(i,r)||(n.uniform1iv(this.addr,r),Ft(i,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||Hd,r[o])}function H1(n,e,t){const i=this.cache,s=e.length,r=Ra(t,s);Nt(i,r)||(n.uniform1iv(this.addr,r),Ft(i,r));for(let o=0;o!==s;++o)t.setTextureCube(e[o]||Vd,r[o])}function V1(n,e,t){const i=this.cache,s=e.length,r=Ra(t,s);Nt(i,r)||(n.uniform1iv(this.addr,r),Ft(i,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||Gd,r[o])}function W1(n){switch(n){case 5126:return E1;case 35664:return A1;case 35665:return T1;case 35666:return R1;case 35674:return C1;case 35675:return P1;case 35676:return L1;case 5124:case 35670:return D1;case 35667:case 35671:return I1;case 35668:case 35672:return U1;case 35669:case 35673:return k1;case 5125:return N1;case 36294:return F1;case 36295:return O1;case 36296:return B1;case 35678:case 36198:case 36298:case 36306:case 35682:return z1;case 35679:case 36299:case 36307:return G1;case 35680:case 36300:case 36308:case 36293:return H1;case 36289:case 36303:case 36311:case 36292:return V1}}class X1{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=w1(t.type)}}class q1{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=W1(t.type)}}class $1{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){const s=this.seq;for(let r=0,o=s.length;r!==o;++r){const c=s[r];c.setValue(e,t[c.id],i)}}}const bc=/(\w+)(\])?(\[|\.)?/g;function kh(n,e){n.seq.push(e),n.map[e.id]=e}function Y1(n,e,t){const i=n.name,s=i.length;for(bc.lastIndex=0;;){const r=bc.exec(i),o=bc.lastIndex;let c=r[1];const a=r[2]==="]",l=r[3];if(a&&(c=c|0),l===void 0||l==="["&&o+2===s){kh(t,l===void 0?new X1(c,n,e):new q1(c,n,e));break}else{let f=t.map[c];f===void 0&&(f=new $1(c),kh(t,f)),t=f}}}class Jo{constructor(e,t){this.seq=[],this.map={};const i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){const r=e.getActiveUniform(t,s),o=e.getUniformLocation(t,r.name);Y1(r,o,this)}}setValue(e,t,i,s){const r=this.map[t];r!==void 0&&r.setValue(e,i,s)}setOptional(e,t,i){const s=t[i];s!==void 0&&this.setValue(e,i,s)}static upload(e,t,i,s){for(let r=0,o=t.length;r!==o;++r){const c=t[r],a=i[c.id];a.needsUpdate!==!1&&c.setValue(e,a.value,s)}}static seqWithValue(e,t){const i=[];for(let s=0,r=e.length;s!==r;++s){const o=e[s];o.id in t&&i.push(o)}return i}}function Nh(n,e,t){const i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}const j1=37297;let Z1=0;function K1(n,e){const t=n.split(`
`),i=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){const c=o+1;i.push(`${c===e?">":" "} ${c}: ${t[o]}`)}return i.join(`
`)}function J1(n){const e=ut.getPrimaries(ut.workingColorSpace),t=ut.getPrimaries(n);let i;switch(e===t?i="":e===ua&&t===la?i="LinearDisplayP3ToLinearSRGB":e===la&&t===ua&&(i="LinearSRGBToLinearDisplayP3"),n){case qn:case Ea:return[i,"LinearTransferOETF"];case Tt:case ql:return[i,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space:",n),[i,"LinearTransferOETF"]}}function Fh(n,e,t){const i=n.getShaderParameter(e,n.COMPILE_STATUS),s=n.getShaderInfoLog(e).trim();if(i&&s==="")return"";const r=/ERROR: 0:(\d+)/.exec(s);if(r){const o=parseInt(r[1]);return t.toUpperCase()+`

`+s+`

`+K1(n.getShaderSource(e),o)}else return s}function Q1(n,e){const t=J1(e);return`vec4 ${n}( vec4 value ) { return ${t[0]}( ${t[1]}( value ) ); }`}function e_(n,e){let t;switch(e){case Ym:t="Linear";break;case jm:t="Reinhard";break;case Zm:t="OptimizedCineon";break;case md:t="ACESFilmic";break;case Jm:t="AgX";break;case Km:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}function t_(n){return[n.extensionDerivatives||n.envMapCubeUVHeight||n.bumpMap||n.normalMapTangentSpace||n.clearcoatNormalMap||n.flatShading||n.alphaToCoverage||n.shaderID==="physical"?"#extension GL_OES_standard_derivatives : enable":"",(n.extensionFragDepth||n.logarithmicDepthBuffer)&&n.rendererExtensionFragDepth?"#extension GL_EXT_frag_depth : enable":"",n.extensionDrawBuffers&&n.rendererExtensionDrawBuffers?"#extension GL_EXT_draw_buffers : require":"",(n.extensionShaderTextureLOD||n.envMap||n.transmission)&&n.rendererExtensionShaderTextureLod?"#extension GL_EXT_shader_texture_lod : enable":""].filter(tr).join(`
`)}function n_(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(tr).join(`
`)}function i_(n){const e=[];for(const t in n){const i=n[t];i!==!1&&e.push("#define "+t+" "+i)}return e.join(`
`)}function s_(n,e){const t={},i=n.getProgramParameter(e,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){const r=n.getActiveAttrib(e,s),o=r.name;let c=1;r.type===n.FLOAT_MAT2&&(c=2),r.type===n.FLOAT_MAT3&&(c=3),r.type===n.FLOAT_MAT4&&(c=4),t[o]={type:r.type,location:n.getAttribLocation(e,o),locationSize:c}}return t}function tr(n){return n!==""}function Oh(n,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Bh(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const r_=/^[ \t]*#include +<([\w\d./]+)>/gm;function hl(n){return n.replace(r_,a_)}const o_=new Map([["encodings_fragment","colorspace_fragment"],["encodings_pars_fragment","colorspace_pars_fragment"],["output_fragment","opaque_fragment"]]);function a_(n,e){let t=$e[e];if(t===void 0){const i=o_.get(e);if(i!==void 0)t=$e[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i);else throw new Error("Can not resolve #include <"+e+">")}return hl(t)}const c_=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function zh(n){return n.replace(c_,l_)}function l_(n,e,t,i){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Gh(n){let e=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	`;return n.isWebGL2&&(e+=`precision ${n.precision} sampler3D;
		precision ${n.precision} sampler2DArray;
		precision ${n.precision} sampler2DShadow;
		precision ${n.precision} samplerCubeShadow;
		precision ${n.precision} sampler2DArrayShadow;
		precision ${n.precision} isampler2D;
		precision ${n.precision} isampler3D;
		precision ${n.precision} isamplerCube;
		precision ${n.precision} isampler2DArray;
		precision ${n.precision} usampler2D;
		precision ${n.precision} usampler3D;
		precision ${n.precision} usamplerCube;
		precision ${n.precision} usampler2DArray;
		`),n.precision==="highp"?e+=`
#define HIGH_PRECISION`:n.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function u_(n){let e="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===Hl?e="SHADOWMAP_TYPE_PCF":n.shadowMapType===bm?e="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===ii&&(e="SHADOWMAP_TYPE_VSM"),e}function h_(n){let e="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case dr:case pr:e="ENVMAP_TYPE_CUBE";break;case wa:e="ENVMAP_TYPE_CUBE_UV";break}return e}function f_(n){let e="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case pr:e="ENVMAP_MODE_REFRACTION";break}return e}function d_(n){let e="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case Vl:e="ENVMAP_BLENDING_MULTIPLY";break;case qm:e="ENVMAP_BLENDING_MIX";break;case $m:e="ENVMAP_BLENDING_ADD";break}return e}function p_(n){const e=n.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,i=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:i,maxMip:t}}function m_(n,e,t,i){const s=n.getContext(),r=t.defines;let o=t.vertexShader,c=t.fragmentShader;const a=u_(t),l=h_(t),u=f_(t),f=d_(t),d=p_(t),h=t.isWebGL2?"":t_(t),p=n_(t),v=i_(r),m=s.createProgram();let g,y,x=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v].filter(tr).join(`
`),g.length>0&&(g+=`
`),y=[h,"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v].filter(tr).join(`
`),y.length>0&&(y+=`
`)):(g=[Gh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+u:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors&&t.isWebGL2?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0&&t.isWebGL2?"#define MORPHTARGETS_TEXTURE":"",t.morphTargetsCount>0&&t.isWebGL2?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0&&t.isWebGL2?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+a:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.useLegacyLights?"#define LEGACY_LIGHTS":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.logarithmicDepthBuffer&&t.rendererExtensionFragDepth?"#define USE_LOGDEPTHBUF_EXT":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#if ( defined( USE_MORPHTARGETS ) && ! defined( MORPHTARGETS_TEXTURE ) )","	attribute vec3 morphTarget0;","	attribute vec3 morphTarget1;","	attribute vec3 morphTarget2;","	attribute vec3 morphTarget3;","	#ifdef USE_MORPHNORMALS","		attribute vec3 morphNormal0;","		attribute vec3 morphNormal1;","		attribute vec3 morphNormal2;","		attribute vec3 morphNormal3;","	#else","		attribute vec3 morphTarget4;","		attribute vec3 morphTarget5;","		attribute vec3 morphTarget6;","		attribute vec3 morphTarget7;","	#endif","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(tr).join(`
`),y=[h,Gh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,v,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+u:"",t.envMap?"#define "+f:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+a:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.useLegacyLights?"#define LEGACY_LIGHTS":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.logarithmicDepthBuffer&&t.rendererExtensionFragDepth?"#define USE_LOGDEPTHBUF_EXT":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Di?"#define TONE_MAPPING":"",t.toneMapping!==Di?$e.tonemapping_pars_fragment:"",t.toneMapping!==Di?e_("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",$e.colorspace_pars_fragment,Q1("linearToOutputTexel",t.outputColorSpace),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(tr).join(`
`)),o=hl(o),o=Oh(o,t),o=Bh(o,t),c=hl(c),c=Oh(c,t),c=Bh(c,t),o=zh(o),c=zh(c),t.isWebGL2&&t.isRawShaderMaterial!==!0&&(x=`#version 300 es
`,g=[p,"precision mediump sampler2DArray;","#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,y=["precision mediump sampler2DArray;","#define varying in",t.glslVersion===sh?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===sh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+y);const M=x+g+o,w=x+y+c,_=Nh(s,s.VERTEX_SHADER,M),S=Nh(s,s.FRAGMENT_SHADER,w);s.attachShader(m,_),s.attachShader(m,S),t.index0AttributeName!==void 0?s.bindAttribLocation(m,0,t.index0AttributeName):t.morphTargets===!0&&s.bindAttribLocation(m,0,"position"),s.linkProgram(m);function E(D){if(n.debug.checkShaderErrors){const P=s.getProgramInfoLog(m).trim(),T=s.getShaderInfoLog(_).trim(),L=s.getShaderInfoLog(S).trim();let R=!0,I=!0;if(s.getProgramParameter(m,s.LINK_STATUS)===!1)if(R=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,m,_,S);else{const U=Fh(s,_,"vertex"),N=Fh(s,S,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(m,s.VALIDATE_STATUS)+`

Material Name: `+D.name+`
Material Type: `+D.type+`

Program Info Log: `+P+`
`+U+`
`+N)}else P!==""?console.warn("THREE.WebGLProgram: Program Info Log:",P):(T===""||L==="")&&(I=!1);I&&(D.diagnostics={runnable:R,programLog:P,vertexShader:{log:T,prefix:g},fragmentShader:{log:L,prefix:y}})}s.deleteShader(_),s.deleteShader(S),C=new Jo(s,m),b=s_(s,m)}let C;this.getUniforms=function(){return C===void 0&&E(this),C};let b;this.getAttributes=function(){return b===void 0&&E(this),b};let A=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return A===!1&&(A=s.getProgramParameter(m,j1)),A},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(m),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Z1++,this.cacheKey=e,this.usedTimes=1,this.program=m,this.vertexShader=_,this.fragmentShader=S,this}let g_=0;class v_{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,i=e.fragmentShader,s=this._getShaderStage(t),r=this._getShaderStage(i),o=this._getShaderCacheForMaterial(e);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){const t=this.shaderCache;let i=t.get(e);return i===void 0&&(i=new x_(e),t.set(e,i)),i}}class x_{constructor(e){this.id=g_++,this.code=e,this.usedTimes=0}}function __(n,e,t,i,s,r,o){const c=new Pd,a=new v_,l=new Set,u=[],f=s.isWebGL2,d=s.logarithmicDepthBuffer,h=s.vertexTextures;let p=s.precision;const v={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function m(b){return l.add(b),b===0?"uv":`uv${b}`}function g(b,A,D,P,T){const L=P.fog,R=T.geometry,I=b.isMeshStandardMaterial?P.environment:null,U=(b.isMeshStandardMaterial?t:e).get(b.envMap||I),N=U&&U.mapping===wa?U.image.height:null,B=v[b.type];b.precision!==null&&(p=s.getMaxPrecision(b.precision),p!==b.precision&&console.warn("THREE.WebGLProgram.getParameters:",b.precision,"not supported, using",p,"instead."));const V=R.morphAttributes.position||R.morphAttributes.normal||R.morphAttributes.color,G=V!==void 0?V.length:0;let q=0;R.morphAttributes.position!==void 0&&(q=1),R.morphAttributes.normal!==void 0&&(q=2),R.morphAttributes.color!==void 0&&(q=3);let z,X,Y,Z;if(B){const Ye=zn[B];z=Ye.vertexShader,X=Ye.fragmentShader}else z=b.vertexShader,X=b.fragmentShader,a.update(b),Y=a.getVertexShaderID(b),Z=a.getFragmentShaderID(b);const te=n.getRenderTarget(),K=T.isInstancedMesh===!0,se=T.isBatchedMesh===!0,oe=!!b.map,W=!!b.matcap,Me=!!U,fe=!!b.aoMap,me=!!b.lightMap,ae=!!b.bumpMap,Ie=!!b.normalMap,be=!!b.displacementMap,F=!!b.emissiveMap,k=!!b.metalnessMap,j=!!b.roughnessMap,le=b.anisotropy>0,ue=b.clearcoat>0,re=b.iridescence>0,xe=b.sheen>0,ge=b.transmission>0,we=le&&!!b.anisotropyMap,Ue=ue&&!!b.clearcoatMap,He=ue&&!!b.clearcoatNormalMap,he=ue&&!!b.clearcoatRoughnessMap,ot=re&&!!b.iridescenceMap,Ge=re&&!!b.iridescenceThicknessMap,Be=xe&&!!b.sheenColorMap,Ce=xe&&!!b.sheenRoughnessMap,Ae=!!b.specularMap,Fe=!!b.specularColorMap,st=!!b.specularIntensityMap,at=ge&&!!b.transmissionMap,je=ge&&!!b.thicknessMap,Pe=!!b.gradientMap,H=!!b.alphaMap,de=b.alphaTest>0,pe=!!b.alphaHash,ve=!!b.extensions;let ye=Di;b.toneMapped&&(te===null||te.isXRRenderTarget===!0)&&(ye=n.toneMapping);const Oe={isWebGL2:f,shaderID:B,shaderType:b.type,shaderName:b.name,vertexShader:z,fragmentShader:X,defines:b.defines,customVertexShaderID:Y,customFragmentShaderID:Z,isRawShaderMaterial:b.isRawShaderMaterial===!0,glslVersion:b.glslVersion,precision:p,batching:se,instancing:K,instancingColor:K&&T.instanceColor!==null,supportsVertexTextures:h,outputColorSpace:te===null?n.outputColorSpace:te.isXRRenderTarget===!0?te.texture.colorSpace:qn,alphaToCoverage:!!b.alphaToCoverage,map:oe,matcap:W,envMap:Me,envMapMode:Me&&U.mapping,envMapCubeUVHeight:N,aoMap:fe,lightMap:me,bumpMap:ae,normalMap:Ie,displacementMap:h&&be,emissiveMap:F,normalMapObjectSpace:Ie&&b.normalMapType===lg,normalMapTangentSpace:Ie&&b.normalMapType===Xl,metalnessMap:k,roughnessMap:j,anisotropy:le,anisotropyMap:we,clearcoat:ue,clearcoatMap:Ue,clearcoatNormalMap:He,clearcoatRoughnessMap:he,iridescence:re,iridescenceMap:ot,iridescenceThicknessMap:Ge,sheen:xe,sheenColorMap:Be,sheenRoughnessMap:Ce,specularMap:Ae,specularColorMap:Fe,specularIntensityMap:st,transmission:ge,transmissionMap:at,thicknessMap:je,gradientMap:Pe,opaque:b.transparent===!1&&b.blending===cr&&b.alphaToCoverage===!1,alphaMap:H,alphaTest:de,alphaHash:pe,combine:b.combine,mapUv:oe&&m(b.map.channel),aoMapUv:fe&&m(b.aoMap.channel),lightMapUv:me&&m(b.lightMap.channel),bumpMapUv:ae&&m(b.bumpMap.channel),normalMapUv:Ie&&m(b.normalMap.channel),displacementMapUv:be&&m(b.displacementMap.channel),emissiveMapUv:F&&m(b.emissiveMap.channel),metalnessMapUv:k&&m(b.metalnessMap.channel),roughnessMapUv:j&&m(b.roughnessMap.channel),anisotropyMapUv:we&&m(b.anisotropyMap.channel),clearcoatMapUv:Ue&&m(b.clearcoatMap.channel),clearcoatNormalMapUv:He&&m(b.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:he&&m(b.clearcoatRoughnessMap.channel),iridescenceMapUv:ot&&m(b.iridescenceMap.channel),iridescenceThicknessMapUv:Ge&&m(b.iridescenceThicknessMap.channel),sheenColorMapUv:Be&&m(b.sheenColorMap.channel),sheenRoughnessMapUv:Ce&&m(b.sheenRoughnessMap.channel),specularMapUv:Ae&&m(b.specularMap.channel),specularColorMapUv:Fe&&m(b.specularColorMap.channel),specularIntensityMapUv:st&&m(b.specularIntensityMap.channel),transmissionMapUv:at&&m(b.transmissionMap.channel),thicknessMapUv:je&&m(b.thicknessMap.channel),alphaMapUv:H&&m(b.alphaMap.channel),vertexTangents:!!R.attributes.tangent&&(Ie||le),vertexColors:b.vertexColors,vertexAlphas:b.vertexColors===!0&&!!R.attributes.color&&R.attributes.color.itemSize===4,pointsUvs:T.isPoints===!0&&!!R.attributes.uv&&(oe||H),fog:!!L,useFog:b.fog===!0,fogExp2:!!L&&L.isFogExp2,flatShading:b.flatShading===!0,sizeAttenuation:b.sizeAttenuation===!0,logarithmicDepthBuffer:d,skinning:T.isSkinnedMesh===!0,morphTargets:R.morphAttributes.position!==void 0,morphNormals:R.morphAttributes.normal!==void 0,morphColors:R.morphAttributes.color!==void 0,morphTargetsCount:G,morphTextureStride:q,numDirLights:A.directional.length,numPointLights:A.point.length,numSpotLights:A.spot.length,numSpotLightMaps:A.spotLightMap.length,numRectAreaLights:A.rectArea.length,numHemiLights:A.hemi.length,numDirLightShadows:A.directionalShadowMap.length,numPointLightShadows:A.pointShadowMap.length,numSpotLightShadows:A.spotShadowMap.length,numSpotLightShadowsWithMaps:A.numSpotLightShadowsWithMaps,numLightProbes:A.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:b.dithering,shadowMapEnabled:n.shadowMap.enabled&&D.length>0,shadowMapType:n.shadowMap.type,toneMapping:ye,useLegacyLights:n._useLegacyLights,decodeVideoTexture:oe&&b.map.isVideoTexture===!0&&ut.getTransfer(b.map.colorSpace)===ht,premultipliedAlpha:b.premultipliedAlpha,doubleSided:b.side===xt,flipSided:b.side===tn,useDepthPacking:b.depthPacking>=0,depthPacking:b.depthPacking||0,index0AttributeName:b.index0AttributeName,extensionDerivatives:ve&&b.extensions.derivatives===!0,extensionFragDepth:ve&&b.extensions.fragDepth===!0,extensionDrawBuffers:ve&&b.extensions.drawBuffers===!0,extensionShaderTextureLOD:ve&&b.extensions.shaderTextureLOD===!0,extensionClipCullDistance:ve&&b.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:ve&&b.extensions.multiDraw===!0&&i.has("WEBGL_multi_draw"),rendererExtensionFragDepth:f||i.has("EXT_frag_depth"),rendererExtensionDrawBuffers:f||i.has("WEBGL_draw_buffers"),rendererExtensionShaderTextureLod:f||i.has("EXT_shader_texture_lod"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:b.customProgramCacheKey()};return Oe.vertexUv1s=l.has(1),Oe.vertexUv2s=l.has(2),Oe.vertexUv3s=l.has(3),l.clear(),Oe}function y(b){const A=[];if(b.shaderID?A.push(b.shaderID):(A.push(b.customVertexShaderID),A.push(b.customFragmentShaderID)),b.defines!==void 0)for(const D in b.defines)A.push(D),A.push(b.defines[D]);return b.isRawShaderMaterial===!1&&(x(A,b),M(A,b),A.push(n.outputColorSpace)),A.push(b.customProgramCacheKey),A.join()}function x(b,A){b.push(A.precision),b.push(A.outputColorSpace),b.push(A.envMapMode),b.push(A.envMapCubeUVHeight),b.push(A.mapUv),b.push(A.alphaMapUv),b.push(A.lightMapUv),b.push(A.aoMapUv),b.push(A.bumpMapUv),b.push(A.normalMapUv),b.push(A.displacementMapUv),b.push(A.emissiveMapUv),b.push(A.metalnessMapUv),b.push(A.roughnessMapUv),b.push(A.anisotropyMapUv),b.push(A.clearcoatMapUv),b.push(A.clearcoatNormalMapUv),b.push(A.clearcoatRoughnessMapUv),b.push(A.iridescenceMapUv),b.push(A.iridescenceThicknessMapUv),b.push(A.sheenColorMapUv),b.push(A.sheenRoughnessMapUv),b.push(A.specularMapUv),b.push(A.specularColorMapUv),b.push(A.specularIntensityMapUv),b.push(A.transmissionMapUv),b.push(A.thicknessMapUv),b.push(A.combine),b.push(A.fogExp2),b.push(A.sizeAttenuation),b.push(A.morphTargetsCount),b.push(A.morphAttributeCount),b.push(A.numDirLights),b.push(A.numPointLights),b.push(A.numSpotLights),b.push(A.numSpotLightMaps),b.push(A.numHemiLights),b.push(A.numRectAreaLights),b.push(A.numDirLightShadows),b.push(A.numPointLightShadows),b.push(A.numSpotLightShadows),b.push(A.numSpotLightShadowsWithMaps),b.push(A.numLightProbes),b.push(A.shadowMapType),b.push(A.toneMapping),b.push(A.numClippingPlanes),b.push(A.numClipIntersection),b.push(A.depthPacking)}function M(b,A){c.disableAll(),A.isWebGL2&&c.enable(0),A.supportsVertexTextures&&c.enable(1),A.instancing&&c.enable(2),A.instancingColor&&c.enable(3),A.matcap&&c.enable(4),A.envMap&&c.enable(5),A.normalMapObjectSpace&&c.enable(6),A.normalMapTangentSpace&&c.enable(7),A.clearcoat&&c.enable(8),A.iridescence&&c.enable(9),A.alphaTest&&c.enable(10),A.vertexColors&&c.enable(11),A.vertexAlphas&&c.enable(12),A.vertexUv1s&&c.enable(13),A.vertexUv2s&&c.enable(14),A.vertexUv3s&&c.enable(15),A.vertexTangents&&c.enable(16),A.anisotropy&&c.enable(17),A.alphaHash&&c.enable(18),A.batching&&c.enable(19),b.push(c.mask),c.disableAll(),A.fog&&c.enable(0),A.useFog&&c.enable(1),A.flatShading&&c.enable(2),A.logarithmicDepthBuffer&&c.enable(3),A.skinning&&c.enable(4),A.morphTargets&&c.enable(5),A.morphNormals&&c.enable(6),A.morphColors&&c.enable(7),A.premultipliedAlpha&&c.enable(8),A.shadowMapEnabled&&c.enable(9),A.useLegacyLights&&c.enable(10),A.doubleSided&&c.enable(11),A.flipSided&&c.enable(12),A.useDepthPacking&&c.enable(13),A.dithering&&c.enable(14),A.transmission&&c.enable(15),A.sheen&&c.enable(16),A.opaque&&c.enable(17),A.pointsUvs&&c.enable(18),A.decodeVideoTexture&&c.enable(19),A.alphaToCoverage&&c.enable(20),b.push(c.mask)}function w(b){const A=v[b.type];let D;if(A){const P=zn[A];D=t0.clone(P.uniforms)}else D=b.uniforms;return D}function _(b,A){let D;for(let P=0,T=u.length;P<T;P++){const L=u[P];if(L.cacheKey===A){D=L,++D.usedTimes;break}}return D===void 0&&(D=new m_(n,A,b,r),u.push(D)),D}function S(b){if(--b.usedTimes===0){const A=u.indexOf(b);u[A]=u[u.length-1],u.pop(),b.destroy()}}function E(b){a.remove(b)}function C(){a.dispose()}return{getParameters:g,getProgramCacheKey:y,getUniforms:w,acquireProgram:_,releaseProgram:S,releaseShaderCache:E,programs:u,dispose:C}}function M_(){let n=new WeakMap;function e(r){let o=n.get(r);return o===void 0&&(o={},n.set(r,o)),o}function t(r){n.delete(r)}function i(r,o,c){n.get(r)[o]=c}function s(){n=new WeakMap}return{get:e,remove:t,update:i,dispose:s}}function y_(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.z!==e.z?n.z-e.z:n.id-e.id}function Hh(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function Vh(){const n=[];let e=0;const t=[],i=[],s=[];function r(){e=0,t.length=0,i.length=0,s.length=0}function o(f,d,h,p,v,m){let g=n[e];return g===void 0?(g={id:f.id,object:f,geometry:d,material:h,groupOrder:p,renderOrder:f.renderOrder,z:v,group:m},n[e]=g):(g.id=f.id,g.object=f,g.geometry=d,g.material=h,g.groupOrder=p,g.renderOrder=f.renderOrder,g.z=v,g.group=m),e++,g}function c(f,d,h,p,v,m){const g=o(f,d,h,p,v,m);h.transmission>0?i.push(g):h.transparent===!0?s.push(g):t.push(g)}function a(f,d,h,p,v,m){const g=o(f,d,h,p,v,m);h.transmission>0?i.unshift(g):h.transparent===!0?s.unshift(g):t.unshift(g)}function l(f,d){t.length>1&&t.sort(f||y_),i.length>1&&i.sort(d||Hh),s.length>1&&s.sort(d||Hh)}function u(){for(let f=e,d=n.length;f<d;f++){const h=n[f];if(h.id===null)break;h.id=null,h.object=null,h.geometry=null,h.material=null,h.group=null}}return{opaque:t,transmissive:i,transparent:s,init:r,push:c,unshift:a,finish:u,sort:l}}function b_(){let n=new WeakMap;function e(i,s){const r=n.get(i);let o;return r===void 0?(o=new Vh,n.set(i,[o])):s>=r.length?(o=new Vh,r.push(o)):o=r[s],o}function t(){n=new WeakMap}return{get:e,dispose:t}}function S_(){const n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new $,color:new ie};break;case"SpotLight":t={position:new $,direction:new $,color:new ie,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new $,color:new ie,distance:0,decay:0};break;case"HemisphereLight":t={direction:new $,skyColor:new ie,groundColor:new ie};break;case"RectAreaLight":t={color:new ie,position:new $,halfWidth:new $,halfHeight:new $};break}return n[e.id]=t,t}}}function w_(){const n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new De};break;case"SpotLight":t={shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new De};break;case"PointLight":t={shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new De,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[e.id]=t,t}}}let E_=0;function A_(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function T_(n,e){const t=new S_,i=w_(),s={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let u=0;u<9;u++)s.probe.push(new $);const r=new $,o=new ft,c=new ft;function a(u,f){let d=0,h=0,p=0;for(let D=0;D<9;D++)s.probe[D].set(0,0,0);let v=0,m=0,g=0,y=0,x=0,M=0,w=0,_=0,S=0,E=0,C=0;u.sort(A_);const b=f===!0?Math.PI:1;for(let D=0,P=u.length;D<P;D++){const T=u[D],L=T.color,R=T.intensity,I=T.distance,U=T.shadow&&T.shadow.map?T.shadow.map.texture:null;if(T.isAmbientLight)d+=L.r*R*b,h+=L.g*R*b,p+=L.b*R*b;else if(T.isLightProbe){for(let N=0;N<9;N++)s.probe[N].addScaledVector(T.sh.coefficients[N],R);C++}else if(T.isDirectionalLight){const N=t.get(T);if(N.color.copy(T.color).multiplyScalar(T.intensity*b),T.castShadow){const B=T.shadow,V=i.get(T);V.shadowBias=B.bias,V.shadowNormalBias=B.normalBias,V.shadowRadius=B.radius,V.shadowMapSize=B.mapSize,s.directionalShadow[v]=V,s.directionalShadowMap[v]=U,s.directionalShadowMatrix[v]=T.shadow.matrix,M++}s.directional[v]=N,v++}else if(T.isSpotLight){const N=t.get(T);N.position.setFromMatrixPosition(T.matrixWorld),N.color.copy(L).multiplyScalar(R*b),N.distance=I,N.coneCos=Math.cos(T.angle),N.penumbraCos=Math.cos(T.angle*(1-T.penumbra)),N.decay=T.decay,s.spot[g]=N;const B=T.shadow;if(T.map&&(s.spotLightMap[S]=T.map,S++,B.updateMatrices(T),T.castShadow&&E++),s.spotLightMatrix[g]=B.matrix,T.castShadow){const V=i.get(T);V.shadowBias=B.bias,V.shadowNormalBias=B.normalBias,V.shadowRadius=B.radius,V.shadowMapSize=B.mapSize,s.spotShadow[g]=V,s.spotShadowMap[g]=U,_++}g++}else if(T.isRectAreaLight){const N=t.get(T);N.color.copy(L).multiplyScalar(R),N.halfWidth.set(T.width*.5,0,0),N.halfHeight.set(0,T.height*.5,0),s.rectArea[y]=N,y++}else if(T.isPointLight){const N=t.get(T);if(N.color.copy(T.color).multiplyScalar(T.intensity*b),N.distance=T.distance,N.decay=T.decay,T.castShadow){const B=T.shadow,V=i.get(T);V.shadowBias=B.bias,V.shadowNormalBias=B.normalBias,V.shadowRadius=B.radius,V.shadowMapSize=B.mapSize,V.shadowCameraNear=B.camera.near,V.shadowCameraFar=B.camera.far,s.pointShadow[m]=V,s.pointShadowMap[m]=U,s.pointShadowMatrix[m]=T.shadow.matrix,w++}s.point[m]=N,m++}else if(T.isHemisphereLight){const N=t.get(T);N.skyColor.copy(T.color).multiplyScalar(R*b),N.groundColor.copy(T.groundColor).multiplyScalar(R*b),s.hemi[x]=N,x++}}y>0&&(e.isWebGL2?n.has("OES_texture_float_linear")===!0?(s.rectAreaLTC1=_e.LTC_FLOAT_1,s.rectAreaLTC2=_e.LTC_FLOAT_2):(s.rectAreaLTC1=_e.LTC_HALF_1,s.rectAreaLTC2=_e.LTC_HALF_2):n.has("OES_texture_float_linear")===!0?(s.rectAreaLTC1=_e.LTC_FLOAT_1,s.rectAreaLTC2=_e.LTC_FLOAT_2):n.has("OES_texture_half_float_linear")===!0?(s.rectAreaLTC1=_e.LTC_HALF_1,s.rectAreaLTC2=_e.LTC_HALF_2):console.error("THREE.WebGLRenderer: Unable to use RectAreaLight. Missing WebGL extensions.")),s.ambient[0]=d,s.ambient[1]=h,s.ambient[2]=p;const A=s.hash;(A.directionalLength!==v||A.pointLength!==m||A.spotLength!==g||A.rectAreaLength!==y||A.hemiLength!==x||A.numDirectionalShadows!==M||A.numPointShadows!==w||A.numSpotShadows!==_||A.numSpotMaps!==S||A.numLightProbes!==C)&&(s.directional.length=v,s.spot.length=g,s.rectArea.length=y,s.point.length=m,s.hemi.length=x,s.directionalShadow.length=M,s.directionalShadowMap.length=M,s.pointShadow.length=w,s.pointShadowMap.length=w,s.spotShadow.length=_,s.spotShadowMap.length=_,s.directionalShadowMatrix.length=M,s.pointShadowMatrix.length=w,s.spotLightMatrix.length=_+S-E,s.spotLightMap.length=S,s.numSpotLightShadowsWithMaps=E,s.numLightProbes=C,A.directionalLength=v,A.pointLength=m,A.spotLength=g,A.rectAreaLength=y,A.hemiLength=x,A.numDirectionalShadows=M,A.numPointShadows=w,A.numSpotShadows=_,A.numSpotMaps=S,A.numLightProbes=C,s.version=E_++)}function l(u,f){let d=0,h=0,p=0,v=0,m=0;const g=f.matrixWorldInverse;for(let y=0,x=u.length;y<x;y++){const M=u[y];if(M.isDirectionalLight){const w=s.directional[d];w.direction.setFromMatrixPosition(M.matrixWorld),r.setFromMatrixPosition(M.target.matrixWorld),w.direction.sub(r),w.direction.transformDirection(g),d++}else if(M.isSpotLight){const w=s.spot[p];w.position.setFromMatrixPosition(M.matrixWorld),w.position.applyMatrix4(g),w.direction.setFromMatrixPosition(M.matrixWorld),r.setFromMatrixPosition(M.target.matrixWorld),w.direction.sub(r),w.direction.transformDirection(g),p++}else if(M.isRectAreaLight){const w=s.rectArea[v];w.position.setFromMatrixPosition(M.matrixWorld),w.position.applyMatrix4(g),c.identity(),o.copy(M.matrixWorld),o.premultiply(g),c.extractRotation(o),w.halfWidth.set(M.width*.5,0,0),w.halfHeight.set(0,M.height*.5,0),w.halfWidth.applyMatrix4(c),w.halfHeight.applyMatrix4(c),v++}else if(M.isPointLight){const w=s.point[h];w.position.setFromMatrixPosition(M.matrixWorld),w.position.applyMatrix4(g),h++}else if(M.isHemisphereLight){const w=s.hemi[m];w.direction.setFromMatrixPosition(M.matrixWorld),w.direction.transformDirection(g),m++}}}return{setup:a,setupView:l,state:s}}function Wh(n,e){const t=new T_(n,e),i=[],s=[];function r(){i.length=0,s.length=0}function o(f){i.push(f)}function c(f){s.push(f)}function a(f){t.setup(i,f)}function l(f){t.setupView(i,f)}return{init:r,state:{lightsArray:i,shadowsArray:s,lights:t},setupLights:a,setupLightsView:l,pushLight:o,pushShadow:c}}function R_(n,e){let t=new WeakMap;function i(r,o=0){const c=t.get(r);let a;return c===void 0?(a=new Wh(n,e),t.set(r,[a])):o>=c.length?(a=new Wh(n,e),c.push(a)):a=c[o],a}function s(){t=new WeakMap}return{get:i,dispose:s}}class C_ extends wr{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=ag,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class P_ extends wr{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}const L_=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,D_=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function I_(n,e,t){let i=new Ta;const s=new De,r=new De,o=new bt,c=new C_({depthPacking:cg}),a=new P_,l={},u=t.maxTextureSize,f={[fi]:tn,[tn]:fi,[xt]:xt},d=new di({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new De},radius:{value:4}},vertexShader:L_,fragmentShader:D_}),h=d.clone();h.defines.HORIZONTAL_PASS=1;const p=new dt;p.setAttribute("position",new nt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const v=new Wt(p,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Hl;let g=this.type;this.render=function(_,S,E){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||_.length===0)return;const C=n.getRenderTarget(),b=n.getActiveCubeFace(),A=n.getActiveMipmapLevel(),D=n.state;D.setBlending(Li),D.buffers.color.setClear(1,1,1,1),D.buffers.depth.setTest(!0),D.setScissorTest(!1);const P=g!==ii&&this.type===ii,T=g===ii&&this.type!==ii;for(let L=0,R=_.length;L<R;L++){const I=_[L],U=I.shadow;if(U===void 0){console.warn("THREE.WebGLShadowMap:",I,"has no shadow.");continue}if(U.autoUpdate===!1&&U.needsUpdate===!1)continue;s.copy(U.mapSize);const N=U.getFrameExtents();if(s.multiply(N),r.copy(U.mapSize),(s.x>u||s.y>u)&&(s.x>u&&(r.x=Math.floor(u/N.x),s.x=r.x*N.x,U.mapSize.x=r.x),s.y>u&&(r.y=Math.floor(u/N.y),s.y=r.y*N.y,U.mapSize.y=r.y)),U.map===null||P===!0||T===!0){const V=this.type!==ii?{minFilter:Ht,magFilter:Ht}:{};U.map!==null&&U.map.dispose(),U.map=new Gi(s.x,s.y,V),U.map.texture.name=I.name+".shadowMap",U.camera.updateProjectionMatrix()}n.setRenderTarget(U.map),n.clear();const B=U.getViewportCount();for(let V=0;V<B;V++){const G=U.getViewport(V);o.set(r.x*G.x,r.y*G.y,r.x*G.z,r.y*G.w),D.viewport(o),U.updateMatrices(I,V),i=U.getFrustum(),M(S,E,U.camera,I,this.type)}U.isPointLightShadow!==!0&&this.type===ii&&y(U,E),U.needsUpdate=!1}g=this.type,m.needsUpdate=!1,n.setRenderTarget(C,b,A)};function y(_,S){const E=e.update(v);d.defines.VSM_SAMPLES!==_.blurSamples&&(d.defines.VSM_SAMPLES=_.blurSamples,h.defines.VSM_SAMPLES=_.blurSamples,d.needsUpdate=!0,h.needsUpdate=!0),_.mapPass===null&&(_.mapPass=new Gi(s.x,s.y)),d.uniforms.shadow_pass.value=_.map.texture,d.uniforms.resolution.value=_.mapSize,d.uniforms.radius.value=_.radius,n.setRenderTarget(_.mapPass),n.clear(),n.renderBufferDirect(S,null,E,d,v,null),h.uniforms.shadow_pass.value=_.mapPass.texture,h.uniforms.resolution.value=_.mapSize,h.uniforms.radius.value=_.radius,n.setRenderTarget(_.map),n.clear(),n.renderBufferDirect(S,null,E,h,v,null)}function x(_,S,E,C){let b=null;const A=E.isPointLight===!0?_.customDistanceMaterial:_.customDepthMaterial;if(A!==void 0)b=A;else if(b=E.isPointLight===!0?a:c,n.localClippingEnabled&&S.clipShadows===!0&&Array.isArray(S.clippingPlanes)&&S.clippingPlanes.length!==0||S.displacementMap&&S.displacementScale!==0||S.alphaMap&&S.alphaTest>0||S.map&&S.alphaTest>0){const D=b.uuid,P=S.uuid;let T=l[D];T===void 0&&(T={},l[D]=T);let L=T[P];L===void 0&&(L=b.clone(),T[P]=L,S.addEventListener("dispose",w)),b=L}if(b.visible=S.visible,b.wireframe=S.wireframe,C===ii?b.side=S.shadowSide!==null?S.shadowSide:S.side:b.side=S.shadowSide!==null?S.shadowSide:f[S.side],b.alphaMap=S.alphaMap,b.alphaTest=S.alphaTest,b.map=S.map,b.clipShadows=S.clipShadows,b.clippingPlanes=S.clippingPlanes,b.clipIntersection=S.clipIntersection,b.displacementMap=S.displacementMap,b.displacementScale=S.displacementScale,b.displacementBias=S.displacementBias,b.wireframeLinewidth=S.wireframeLinewidth,b.linewidth=S.linewidth,E.isPointLight===!0&&b.isMeshDistanceMaterial===!0){const D=n.properties.get(b);D.light=E}return b}function M(_,S,E,C,b){if(_.visible===!1)return;if(_.layers.test(S.layers)&&(_.isMesh||_.isLine||_.isPoints)&&(_.castShadow||_.receiveShadow&&b===ii)&&(!_.frustumCulled||i.intersectsObject(_))){_.modelViewMatrix.multiplyMatrices(E.matrixWorldInverse,_.matrixWorld);const P=e.update(_),T=_.material;if(Array.isArray(T)){const L=P.groups;for(let R=0,I=L.length;R<I;R++){const U=L[R],N=T[U.materialIndex];if(N&&N.visible){const B=x(_,N,C,b);_.onBeforeShadow(n,_,S,E,P,B,U),n.renderBufferDirect(E,null,P,B,_,U),_.onAfterShadow(n,_,S,E,P,B,U)}}}else if(T.visible){const L=x(_,T,C,b);_.onBeforeShadow(n,_,S,E,P,L,null),n.renderBufferDirect(E,null,P,L,_,null),_.onAfterShadow(n,_,S,E,P,L,null)}}const D=_.children;for(let P=0,T=D.length;P<T;P++)M(D[P],S,E,C,b)}function w(_){_.target.removeEventListener("dispose",w);for(const E in l){const C=l[E],b=_.target.uuid;b in C&&(C[b].dispose(),delete C[b])}}}function U_(n,e,t){const i=t.isWebGL2;function s(){let H=!1;const de=new bt;let pe=null;const ve=new bt(0,0,0,0);return{setMask:function(ye){pe!==ye&&!H&&(n.colorMask(ye,ye,ye,ye),pe=ye)},setLocked:function(ye){H=ye},setClear:function(ye,Oe,Ye,ct,wt){wt===!0&&(ye*=ct,Oe*=ct,Ye*=ct),de.set(ye,Oe,Ye,ct),ve.equals(de)===!1&&(n.clearColor(ye,Oe,Ye,ct),ve.copy(de))},reset:function(){H=!1,pe=null,ve.set(-1,0,0,0)}}}function r(){let H=!1,de=null,pe=null,ve=null;return{setTest:function(ye){ye?K(n.DEPTH_TEST):se(n.DEPTH_TEST)},setMask:function(ye){de!==ye&&!H&&(n.depthMask(ye),de=ye)},setFunc:function(ye){if(pe!==ye){switch(ye){case Bm:n.depthFunc(n.NEVER);break;case zm:n.depthFunc(n.ALWAYS);break;case Gm:n.depthFunc(n.LESS);break;case oa:n.depthFunc(n.LEQUAL);break;case Hm:n.depthFunc(n.EQUAL);break;case Vm:n.depthFunc(n.GEQUAL);break;case Wm:n.depthFunc(n.GREATER);break;case Xm:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}pe=ye}},setLocked:function(ye){H=ye},setClear:function(ye){ve!==ye&&(n.clearDepth(ye),ve=ye)},reset:function(){H=!1,de=null,pe=null,ve=null}}}function o(){let H=!1,de=null,pe=null,ve=null,ye=null,Oe=null,Ye=null,ct=null,wt=null;return{setTest:function(rt){H||(rt?K(n.STENCIL_TEST):se(n.STENCIL_TEST))},setMask:function(rt){de!==rt&&!H&&(n.stencilMask(rt),de=rt)},setFunc:function(rt,gt,on){(pe!==rt||ve!==gt||ye!==on)&&(n.stencilFunc(rt,gt,on),pe=rt,ve=gt,ye=on)},setOp:function(rt,gt,on){(Oe!==rt||Ye!==gt||ct!==on)&&(n.stencilOp(rt,gt,on),Oe=rt,Ye=gt,ct=on)},setLocked:function(rt){H=rt},setClear:function(rt){wt!==rt&&(n.clearStencil(rt),wt=rt)},reset:function(){H=!1,de=null,pe=null,ve=null,ye=null,Oe=null,Ye=null,ct=null,wt=null}}}const c=new s,a=new r,l=new o,u=new WeakMap,f=new WeakMap;let d={},h={},p=new WeakMap,v=[],m=null,g=!1,y=null,x=null,M=null,w=null,_=null,S=null,E=null,C=new ie(0,0,0),b=0,A=!1,D=null,P=null,T=null,L=null,R=null;const I=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let U=!1,N=0;const B=n.getParameter(n.VERSION);B.indexOf("WebGL")!==-1?(N=parseFloat(/^WebGL (\d)/.exec(B)[1]),U=N>=1):B.indexOf("OpenGL ES")!==-1&&(N=parseFloat(/^OpenGL ES (\d)/.exec(B)[1]),U=N>=2);let V=null,G={};const q=n.getParameter(n.SCISSOR_BOX),z=n.getParameter(n.VIEWPORT),X=new bt().fromArray(q),Y=new bt().fromArray(z);function Z(H,de,pe,ve){const ye=new Uint8Array(4),Oe=n.createTexture();n.bindTexture(H,Oe),n.texParameteri(H,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(H,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let Ye=0;Ye<pe;Ye++)i&&(H===n.TEXTURE_3D||H===n.TEXTURE_2D_ARRAY)?n.texImage3D(de,0,n.RGBA,1,1,ve,0,n.RGBA,n.UNSIGNED_BYTE,ye):n.texImage2D(de+Ye,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,ye);return Oe}const te={};te[n.TEXTURE_2D]=Z(n.TEXTURE_2D,n.TEXTURE_2D,1),te[n.TEXTURE_CUBE_MAP]=Z(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),i&&(te[n.TEXTURE_2D_ARRAY]=Z(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),te[n.TEXTURE_3D]=Z(n.TEXTURE_3D,n.TEXTURE_3D,1,1)),c.setClear(0,0,0,1),a.setClear(1),l.setClear(0),K(n.DEPTH_TEST),a.setFunc(oa),be(!1),F(Eu),K(n.CULL_FACE),ae(Li);function K(H){d[H]!==!0&&(n.enable(H),d[H]=!0)}function se(H){d[H]!==!1&&(n.disable(H),d[H]=!1)}function oe(H,de){return h[H]!==de?(n.bindFramebuffer(H,de),h[H]=de,i&&(H===n.DRAW_FRAMEBUFFER&&(h[n.FRAMEBUFFER]=de),H===n.FRAMEBUFFER&&(h[n.DRAW_FRAMEBUFFER]=de)),!0):!1}function W(H,de){let pe=v,ve=!1;if(H)if(pe=p.get(de),pe===void 0&&(pe=[],p.set(de,pe)),H.isWebGLMultipleRenderTargets){const ye=H.texture;if(pe.length!==ye.length||pe[0]!==n.COLOR_ATTACHMENT0){for(let Oe=0,Ye=ye.length;Oe<Ye;Oe++)pe[Oe]=n.COLOR_ATTACHMENT0+Oe;pe.length=ye.length,ve=!0}}else pe[0]!==n.COLOR_ATTACHMENT0&&(pe[0]=n.COLOR_ATTACHMENT0,ve=!0);else pe[0]!==n.BACK&&(pe[0]=n.BACK,ve=!0);ve&&(t.isWebGL2?n.drawBuffers(pe):e.get("WEBGL_draw_buffers").drawBuffersWEBGL(pe))}function Me(H){return m!==H?(n.useProgram(H),m=H,!0):!1}const fe={[ns]:n.FUNC_ADD,[wm]:n.FUNC_SUBTRACT,[Em]:n.FUNC_REVERSE_SUBTRACT};if(i)fe[Cu]=n.MIN,fe[Pu]=n.MAX;else{const H=e.get("EXT_blend_minmax");H!==null&&(fe[Cu]=H.MIN_EXT,fe[Pu]=H.MAX_EXT)}const me={[Am]:n.ZERO,[Tm]:n.ONE,[Rm]:n.SRC_COLOR,[nl]:n.SRC_ALPHA,[Um]:n.SRC_ALPHA_SATURATE,[Dm]:n.DST_COLOR,[Pm]:n.DST_ALPHA,[Cm]:n.ONE_MINUS_SRC_COLOR,[il]:n.ONE_MINUS_SRC_ALPHA,[Im]:n.ONE_MINUS_DST_COLOR,[Lm]:n.ONE_MINUS_DST_ALPHA,[km]:n.CONSTANT_COLOR,[Nm]:n.ONE_MINUS_CONSTANT_COLOR,[Fm]:n.CONSTANT_ALPHA,[Om]:n.ONE_MINUS_CONSTANT_ALPHA};function ae(H,de,pe,ve,ye,Oe,Ye,ct,wt,rt){if(H===Li){g===!0&&(se(n.BLEND),g=!1);return}if(g===!1&&(K(n.BLEND),g=!0),H!==Sm){if(H!==y||rt!==A){if((x!==ns||_!==ns)&&(n.blendEquation(n.FUNC_ADD),x=ns,_=ns),rt)switch(H){case cr:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Au:n.blendFunc(n.ONE,n.ONE);break;case Tu:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Ru:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",H);break}else switch(H){case cr:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Au:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case Tu:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Ru:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",H);break}M=null,w=null,S=null,E=null,C.set(0,0,0),b=0,y=H,A=rt}return}ye=ye||de,Oe=Oe||pe,Ye=Ye||ve,(de!==x||ye!==_)&&(n.blendEquationSeparate(fe[de],fe[ye]),x=de,_=ye),(pe!==M||ve!==w||Oe!==S||Ye!==E)&&(n.blendFuncSeparate(me[pe],me[ve],me[Oe],me[Ye]),M=pe,w=ve,S=Oe,E=Ye),(ct.equals(C)===!1||wt!==b)&&(n.blendColor(ct.r,ct.g,ct.b,wt),C.copy(ct),b=wt),y=H,A=!1}function Ie(H,de){H.side===xt?se(n.CULL_FACE):K(n.CULL_FACE);let pe=H.side===tn;de&&(pe=!pe),be(pe),H.blending===cr&&H.transparent===!1?ae(Li):ae(H.blending,H.blendEquation,H.blendSrc,H.blendDst,H.blendEquationAlpha,H.blendSrcAlpha,H.blendDstAlpha,H.blendColor,H.blendAlpha,H.premultipliedAlpha),a.setFunc(H.depthFunc),a.setTest(H.depthTest),a.setMask(H.depthWrite),c.setMask(H.colorWrite);const ve=H.stencilWrite;l.setTest(ve),ve&&(l.setMask(H.stencilWriteMask),l.setFunc(H.stencilFunc,H.stencilRef,H.stencilFuncMask),l.setOp(H.stencilFail,H.stencilZFail,H.stencilZPass)),j(H.polygonOffset,H.polygonOffsetFactor,H.polygonOffsetUnits),H.alphaToCoverage===!0?K(n.SAMPLE_ALPHA_TO_COVERAGE):se(n.SAMPLE_ALPHA_TO_COVERAGE)}function be(H){D!==H&&(H?n.frontFace(n.CW):n.frontFace(n.CCW),D=H)}function F(H){H!==Mm?(K(n.CULL_FACE),H!==P&&(H===Eu?n.cullFace(n.BACK):H===ym?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):se(n.CULL_FACE),P=H}function k(H){H!==T&&(U&&n.lineWidth(H),T=H)}function j(H,de,pe){H?(K(n.POLYGON_OFFSET_FILL),(L!==de||R!==pe)&&(n.polygonOffset(de,pe),L=de,R=pe)):se(n.POLYGON_OFFSET_FILL)}function le(H){H?K(n.SCISSOR_TEST):se(n.SCISSOR_TEST)}function ue(H){H===void 0&&(H=n.TEXTURE0+I-1),V!==H&&(n.activeTexture(H),V=H)}function re(H,de,pe){pe===void 0&&(V===null?pe=n.TEXTURE0+I-1:pe=V);let ve=G[pe];ve===void 0&&(ve={type:void 0,texture:void 0},G[pe]=ve),(ve.type!==H||ve.texture!==de)&&(V!==pe&&(n.activeTexture(pe),V=pe),n.bindTexture(H,de||te[H]),ve.type=H,ve.texture=de)}function xe(){const H=G[V];H!==void 0&&H.type!==void 0&&(n.bindTexture(H.type,null),H.type=void 0,H.texture=void 0)}function ge(){try{n.compressedTexImage2D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function we(){try{n.compressedTexImage3D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function Ue(){try{n.texSubImage2D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function He(){try{n.texSubImage3D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function he(){try{n.compressedTexSubImage2D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function ot(){try{n.compressedTexSubImage3D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function Ge(){try{n.texStorage2D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function Be(){try{n.texStorage3D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function Ce(){try{n.texImage2D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function Ae(){try{n.texImage3D.apply(n,arguments)}catch(H){console.error("THREE.WebGLState:",H)}}function Fe(H){X.equals(H)===!1&&(n.scissor(H.x,H.y,H.z,H.w),X.copy(H))}function st(H){Y.equals(H)===!1&&(n.viewport(H.x,H.y,H.z,H.w),Y.copy(H))}function at(H,de){let pe=f.get(de);pe===void 0&&(pe=new WeakMap,f.set(de,pe));let ve=pe.get(H);ve===void 0&&(ve=n.getUniformBlockIndex(de,H.name),pe.set(H,ve))}function je(H,de){const ve=f.get(de).get(H);u.get(de)!==ve&&(n.uniformBlockBinding(de,ve,H.__bindingPointIndex),u.set(de,ve))}function Pe(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),i===!0&&(n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null)),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),d={},V=null,G={},h={},p=new WeakMap,v=[],m=null,g=!1,y=null,x=null,M=null,w=null,_=null,S=null,E=null,C=new ie(0,0,0),b=0,A=!1,D=null,P=null,T=null,L=null,R=null,X.set(0,0,n.canvas.width,n.canvas.height),Y.set(0,0,n.canvas.width,n.canvas.height),c.reset(),a.reset(),l.reset()}return{buffers:{color:c,depth:a,stencil:l},enable:K,disable:se,bindFramebuffer:oe,drawBuffers:W,useProgram:Me,setBlending:ae,setMaterial:Ie,setFlipSided:be,setCullFace:F,setLineWidth:k,setPolygonOffset:j,setScissorTest:le,activeTexture:ue,bindTexture:re,unbindTexture:xe,compressedTexImage2D:ge,compressedTexImage3D:we,texImage2D:Ce,texImage3D:Ae,updateUBOMapping:at,uniformBlockBinding:je,texStorage2D:Ge,texStorage3D:Be,texSubImage2D:Ue,texSubImage3D:He,compressedTexSubImage2D:he,compressedTexSubImage3D:ot,scissor:Fe,viewport:st,reset:Pe}}function k_(n,e,t,i,s,r,o){const c=s.isWebGL2,a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),u=new WeakMap;let f;const d=new WeakMap;let h=!1;try{h=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(F,k){return h?new OffscreenCanvas(F,k):jr("canvas")}function v(F,k,j,le){let ue=1;if((F.width>le||F.height>le)&&(ue=le/Math.max(F.width,F.height)),ue<1||k===!0)if(typeof HTMLImageElement<"u"&&F instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&F instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&F instanceof ImageBitmap){const re=k?fa:Math.floor,xe=re(ue*F.width),ge=re(ue*F.height);f===void 0&&(f=p(xe,ge));const we=j?p(xe,ge):f;return we.width=xe,we.height=ge,we.getContext("2d").drawImage(F,0,0,xe,ge),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+F.width+"x"+F.height+") to ("+xe+"x"+ge+")."),we}else return"data"in F&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+F.width+"x"+F.height+")."),F;return F}function m(F){return ll(F.width)&&ll(F.height)}function g(F){return c?!1:F.wrapS!==dn||F.wrapT!==dn||F.minFilter!==Ht&&F.minFilter!==At}function y(F,k){return F.generateMipmaps&&k&&F.minFilter!==Ht&&F.minFilter!==At}function x(F){n.generateMipmap(F)}function M(F,k,j,le,ue=!1){if(c===!1)return k;if(F!==null){if(n[F]!==void 0)return n[F];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+F+"'")}let re=k;if(k===n.RED&&(j===n.FLOAT&&(re=n.R32F),j===n.HALF_FLOAT&&(re=n.R16F),j===n.UNSIGNED_BYTE&&(re=n.R8)),k===n.RED_INTEGER&&(j===n.UNSIGNED_BYTE&&(re=n.R8UI),j===n.UNSIGNED_SHORT&&(re=n.R16UI),j===n.UNSIGNED_INT&&(re=n.R32UI),j===n.BYTE&&(re=n.R8I),j===n.SHORT&&(re=n.R16I),j===n.INT&&(re=n.R32I)),k===n.RG&&(j===n.FLOAT&&(re=n.RG32F),j===n.HALF_FLOAT&&(re=n.RG16F),j===n.UNSIGNED_BYTE&&(re=n.RG8)),k===n.RGBA){const xe=ue?ca:ut.getTransfer(le);j===n.FLOAT&&(re=n.RGBA32F),j===n.HALF_FLOAT&&(re=n.RGBA16F),j===n.UNSIGNED_BYTE&&(re=xe===ht?n.SRGB8_ALPHA8:n.RGBA8),j===n.UNSIGNED_SHORT_4_4_4_4&&(re=n.RGBA4),j===n.UNSIGNED_SHORT_5_5_5_1&&(re=n.RGB5_A1)}return(re===n.R16F||re===n.R32F||re===n.RG16F||re===n.RG32F||re===n.RGBA16F||re===n.RGBA32F)&&e.get("EXT_color_buffer_float"),re}function w(F,k,j){return y(F,j)===!0||F.isFramebufferTexture&&F.minFilter!==Ht&&F.minFilter!==At?Math.log2(Math.max(k.width,k.height))+1:F.mipmaps!==void 0&&F.mipmaps.length>0?F.mipmaps.length:F.isCompressedTexture&&Array.isArray(F.image)?k.mipmaps.length:1}function _(F){return F===Ht||F===Lu||F===Rr?n.NEAREST:n.LINEAR}function S(F){const k=F.target;k.removeEventListener("dispose",S),C(k),k.isVideoTexture&&u.delete(k)}function E(F){const k=F.target;k.removeEventListener("dispose",E),A(k)}function C(F){const k=i.get(F);if(k.__webglInit===void 0)return;const j=F.source,le=d.get(j);if(le){const ue=le[k.__cacheKey];ue.usedTimes--,ue.usedTimes===0&&b(F),Object.keys(le).length===0&&d.delete(j)}i.remove(F)}function b(F){const k=i.get(F);n.deleteTexture(k.__webglTexture);const j=F.source,le=d.get(j);delete le[k.__cacheKey],o.memory.textures--}function A(F){const k=F.texture,j=i.get(F),le=i.get(k);if(le.__webglTexture!==void 0&&(n.deleteTexture(le.__webglTexture),o.memory.textures--),F.depthTexture&&F.depthTexture.dispose(),F.isWebGLCubeRenderTarget)for(let ue=0;ue<6;ue++){if(Array.isArray(j.__webglFramebuffer[ue]))for(let re=0;re<j.__webglFramebuffer[ue].length;re++)n.deleteFramebuffer(j.__webglFramebuffer[ue][re]);else n.deleteFramebuffer(j.__webglFramebuffer[ue]);j.__webglDepthbuffer&&n.deleteRenderbuffer(j.__webglDepthbuffer[ue])}else{if(Array.isArray(j.__webglFramebuffer))for(let ue=0;ue<j.__webglFramebuffer.length;ue++)n.deleteFramebuffer(j.__webglFramebuffer[ue]);else n.deleteFramebuffer(j.__webglFramebuffer);if(j.__webglDepthbuffer&&n.deleteRenderbuffer(j.__webglDepthbuffer),j.__webglMultisampledFramebuffer&&n.deleteFramebuffer(j.__webglMultisampledFramebuffer),j.__webglColorRenderbuffer)for(let ue=0;ue<j.__webglColorRenderbuffer.length;ue++)j.__webglColorRenderbuffer[ue]&&n.deleteRenderbuffer(j.__webglColorRenderbuffer[ue]);j.__webglDepthRenderbuffer&&n.deleteRenderbuffer(j.__webglDepthRenderbuffer)}if(F.isWebGLMultipleRenderTargets)for(let ue=0,re=k.length;ue<re;ue++){const xe=i.get(k[ue]);xe.__webglTexture&&(n.deleteTexture(xe.__webglTexture),o.memory.textures--),i.remove(k[ue])}i.remove(k),i.remove(F)}let D=0;function P(){D=0}function T(){const F=D;return F>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+F+" texture units while this GPU supports only "+s.maxTextures),D+=1,F}function L(F){const k=[];return k.push(F.wrapS),k.push(F.wrapT),k.push(F.wrapR||0),k.push(F.magFilter),k.push(F.minFilter),k.push(F.anisotropy),k.push(F.internalFormat),k.push(F.format),k.push(F.type),k.push(F.generateMipmaps),k.push(F.premultiplyAlpha),k.push(F.flipY),k.push(F.unpackAlignment),k.push(F.colorSpace),k.join()}function R(F,k){const j=i.get(F);if(F.isVideoTexture&&Ie(F),F.isRenderTargetTexture===!1&&F.version>0&&j.__version!==F.version){const le=F.image;if(le===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(le.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{X(j,F,k);return}}t.bindTexture(n.TEXTURE_2D,j.__webglTexture,n.TEXTURE0+k)}function I(F,k){const j=i.get(F);if(F.version>0&&j.__version!==F.version){X(j,F,k);return}t.bindTexture(n.TEXTURE_2D_ARRAY,j.__webglTexture,n.TEXTURE0+k)}function U(F,k){const j=i.get(F);if(F.version>0&&j.__version!==F.version){X(j,F,k);return}t.bindTexture(n.TEXTURE_3D,j.__webglTexture,n.TEXTURE0+k)}function N(F,k){const j=i.get(F);if(F.version>0&&j.__version!==F.version){Y(j,F,k);return}t.bindTexture(n.TEXTURE_CUBE_MAP,j.__webglTexture,n.TEXTURE0+k)}const B={[mr]:n.REPEAT,[dn]:n.CLAMP_TO_EDGE,[rl]:n.MIRRORED_REPEAT},V={[Ht]:n.NEAREST,[Lu]:n.NEAREST_MIPMAP_NEAREST,[Rr]:n.NEAREST_MIPMAP_LINEAR,[At]:n.LINEAR,[ja]:n.LINEAR_MIPMAP_NEAREST,[Vn]:n.LINEAR_MIPMAP_LINEAR},G={[ug]:n.NEVER,[gg]:n.ALWAYS,[hg]:n.LESS,[Ed]:n.LEQUAL,[fg]:n.EQUAL,[mg]:n.GEQUAL,[dg]:n.GREATER,[pg]:n.NOTEQUAL};function q(F,k,j){if(k.type===Pn&&e.has("OES_texture_float_linear")===!1&&(k.magFilter===At||k.magFilter===ja||k.magFilter===Rr||k.magFilter===Vn||k.minFilter===At||k.minFilter===ja||k.minFilter===Rr||k.minFilter===Vn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),j?(n.texParameteri(F,n.TEXTURE_WRAP_S,B[k.wrapS]),n.texParameteri(F,n.TEXTURE_WRAP_T,B[k.wrapT]),(F===n.TEXTURE_3D||F===n.TEXTURE_2D_ARRAY)&&n.texParameteri(F,n.TEXTURE_WRAP_R,B[k.wrapR]),n.texParameteri(F,n.TEXTURE_MAG_FILTER,V[k.magFilter]),n.texParameteri(F,n.TEXTURE_MIN_FILTER,V[k.minFilter])):(n.texParameteri(F,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(F,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),(F===n.TEXTURE_3D||F===n.TEXTURE_2D_ARRAY)&&n.texParameteri(F,n.TEXTURE_WRAP_R,n.CLAMP_TO_EDGE),(k.wrapS!==dn||k.wrapT!==dn)&&console.warn("THREE.WebGLRenderer: Texture is not power of two. Texture.wrapS and Texture.wrapT should be set to THREE.ClampToEdgeWrapping."),n.texParameteri(F,n.TEXTURE_MAG_FILTER,_(k.magFilter)),n.texParameteri(F,n.TEXTURE_MIN_FILTER,_(k.minFilter)),k.minFilter!==Ht&&k.minFilter!==At&&console.warn("THREE.WebGLRenderer: Texture is not power of two. Texture.minFilter should be set to THREE.NearestFilter or THREE.LinearFilter.")),k.compareFunction&&(n.texParameteri(F,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(F,n.TEXTURE_COMPARE_FUNC,G[k.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){const le=e.get("EXT_texture_filter_anisotropic");if(k.magFilter===Ht||k.minFilter!==Rr&&k.minFilter!==Vn||k.type===Pn&&e.has("OES_texture_float_linear")===!1||c===!1&&k.type===Ui&&e.has("OES_texture_half_float_linear")===!1)return;(k.anisotropy>1||i.get(k).__currentAnisotropy)&&(n.texParameterf(F,le.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(k.anisotropy,s.getMaxAnisotropy())),i.get(k).__currentAnisotropy=k.anisotropy)}}function z(F,k){let j=!1;F.__webglInit===void 0&&(F.__webglInit=!0,k.addEventListener("dispose",S));const le=k.source;let ue=d.get(le);ue===void 0&&(ue={},d.set(le,ue));const re=L(k);if(re!==F.__cacheKey){ue[re]===void 0&&(ue[re]={texture:n.createTexture(),usedTimes:0},o.memory.textures++,j=!0),ue[re].usedTimes++;const xe=ue[F.__cacheKey];xe!==void 0&&(ue[F.__cacheKey].usedTimes--,xe.usedTimes===0&&b(k)),F.__cacheKey=re,F.__webglTexture=ue[re].texture}return j}function X(F,k,j){let le=n.TEXTURE_2D;(k.isDataArrayTexture||k.isCompressedArrayTexture)&&(le=n.TEXTURE_2D_ARRAY),k.isData3DTexture&&(le=n.TEXTURE_3D);const ue=z(F,k),re=k.source;t.bindTexture(le,F.__webglTexture,n.TEXTURE0+j);const xe=i.get(re);if(re.version!==xe.__version||ue===!0){t.activeTexture(n.TEXTURE0+j);const ge=ut.getPrimaries(ut.workingColorSpace),we=k.colorSpace===Mn?null:ut.getPrimaries(k.colorSpace),Ue=k.colorSpace===Mn||ge===we?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,k.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,k.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,k.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ue);const He=g(k)&&m(k.image)===!1;let he=v(k.image,He,!1,s.maxTextureSize);he=be(k,he);const ot=m(he)||c,Ge=r.convert(k.format,k.colorSpace);let Be=r.convert(k.type),Ce=M(k.internalFormat,Ge,Be,k.colorSpace,k.isVideoTexture);q(le,k,ot);let Ae;const Fe=k.mipmaps,st=c&&k.isVideoTexture!==!0&&Ce!==Sd,at=xe.__version===void 0||ue===!0,je=re.dataReady,Pe=w(k,he,ot);if(k.isDepthTexture)Ce=n.DEPTH_COMPONENT,c?k.type===Pn?Ce=n.DEPTH_COMPONENT32F:k.type===Pi?Ce=n.DEPTH_COMPONENT24:k.type===os?Ce=n.DEPTH24_STENCIL8:Ce=n.DEPTH_COMPONENT16:k.type===Pn&&console.error("WebGLRenderer: Floating point depth texture requires WebGL2."),k.format===as&&Ce===n.DEPTH_COMPONENT&&k.type!==Wl&&k.type!==Pi&&(console.warn("THREE.WebGLRenderer: Use UnsignedShortType or UnsignedIntType for DepthFormat DepthTexture."),k.type=Pi,Be=r.convert(k.type)),k.format===gr&&Ce===n.DEPTH_COMPONENT&&(Ce=n.DEPTH_STENCIL,k.type!==os&&(console.warn("THREE.WebGLRenderer: Use UnsignedInt248Type for DepthStencilFormat DepthTexture."),k.type=os,Be=r.convert(k.type))),at&&(st?t.texStorage2D(n.TEXTURE_2D,1,Ce,he.width,he.height):t.texImage2D(n.TEXTURE_2D,0,Ce,he.width,he.height,0,Ge,Be,null));else if(k.isDataTexture)if(Fe.length>0&&ot){st&&at&&t.texStorage2D(n.TEXTURE_2D,Pe,Ce,Fe[0].width,Fe[0].height);for(let H=0,de=Fe.length;H<de;H++)Ae=Fe[H],st?je&&t.texSubImage2D(n.TEXTURE_2D,H,0,0,Ae.width,Ae.height,Ge,Be,Ae.data):t.texImage2D(n.TEXTURE_2D,H,Ce,Ae.width,Ae.height,0,Ge,Be,Ae.data);k.generateMipmaps=!1}else st?(at&&t.texStorage2D(n.TEXTURE_2D,Pe,Ce,he.width,he.height),je&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,he.width,he.height,Ge,Be,he.data)):t.texImage2D(n.TEXTURE_2D,0,Ce,he.width,he.height,0,Ge,Be,he.data);else if(k.isCompressedTexture)if(k.isCompressedArrayTexture){st&&at&&t.texStorage3D(n.TEXTURE_2D_ARRAY,Pe,Ce,Fe[0].width,Fe[0].height,he.depth);for(let H=0,de=Fe.length;H<de;H++)Ae=Fe[H],k.format!==pn?Ge!==null?st?je&&t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,H,0,0,0,Ae.width,Ae.height,he.depth,Ge,Ae.data,0,0):t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,H,Ce,Ae.width,Ae.height,he.depth,0,Ae.data,0,0):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):st?je&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,H,0,0,0,Ae.width,Ae.height,he.depth,Ge,Be,Ae.data):t.texImage3D(n.TEXTURE_2D_ARRAY,H,Ce,Ae.width,Ae.height,he.depth,0,Ge,Be,Ae.data)}else{st&&at&&t.texStorage2D(n.TEXTURE_2D,Pe,Ce,Fe[0].width,Fe[0].height);for(let H=0,de=Fe.length;H<de;H++)Ae=Fe[H],k.format!==pn?Ge!==null?st?je&&t.compressedTexSubImage2D(n.TEXTURE_2D,H,0,0,Ae.width,Ae.height,Ge,Ae.data):t.compressedTexImage2D(n.TEXTURE_2D,H,Ce,Ae.width,Ae.height,0,Ae.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):st?je&&t.texSubImage2D(n.TEXTURE_2D,H,0,0,Ae.width,Ae.height,Ge,Be,Ae.data):t.texImage2D(n.TEXTURE_2D,H,Ce,Ae.width,Ae.height,0,Ge,Be,Ae.data)}else if(k.isDataArrayTexture)st?(at&&t.texStorage3D(n.TEXTURE_2D_ARRAY,Pe,Ce,he.width,he.height,he.depth),je&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,he.width,he.height,he.depth,Ge,Be,he.data)):t.texImage3D(n.TEXTURE_2D_ARRAY,0,Ce,he.width,he.height,he.depth,0,Ge,Be,he.data);else if(k.isData3DTexture)st?(at&&t.texStorage3D(n.TEXTURE_3D,Pe,Ce,he.width,he.height,he.depth),je&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,he.width,he.height,he.depth,Ge,Be,he.data)):t.texImage3D(n.TEXTURE_3D,0,Ce,he.width,he.height,he.depth,0,Ge,Be,he.data);else if(k.isFramebufferTexture){if(at)if(st)t.texStorage2D(n.TEXTURE_2D,Pe,Ce,he.width,he.height);else{let H=he.width,de=he.height;for(let pe=0;pe<Pe;pe++)t.texImage2D(n.TEXTURE_2D,pe,Ce,H,de,0,Ge,Be,null),H>>=1,de>>=1}}else if(Fe.length>0&&ot){st&&at&&t.texStorage2D(n.TEXTURE_2D,Pe,Ce,Fe[0].width,Fe[0].height);for(let H=0,de=Fe.length;H<de;H++)Ae=Fe[H],st?je&&t.texSubImage2D(n.TEXTURE_2D,H,0,0,Ge,Be,Ae):t.texImage2D(n.TEXTURE_2D,H,Ce,Ge,Be,Ae);k.generateMipmaps=!1}else st?(at&&t.texStorage2D(n.TEXTURE_2D,Pe,Ce,he.width,he.height),je&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,Ge,Be,he)):t.texImage2D(n.TEXTURE_2D,0,Ce,Ge,Be,he);y(k,ot)&&x(le),xe.__version=re.version,k.onUpdate&&k.onUpdate(k)}F.__version=k.version}function Y(F,k,j){if(k.image.length!==6)return;const le=z(F,k),ue=k.source;t.bindTexture(n.TEXTURE_CUBE_MAP,F.__webglTexture,n.TEXTURE0+j);const re=i.get(ue);if(ue.version!==re.__version||le===!0){t.activeTexture(n.TEXTURE0+j);const xe=ut.getPrimaries(ut.workingColorSpace),ge=k.colorSpace===Mn?null:ut.getPrimaries(k.colorSpace),we=k.colorSpace===Mn||xe===ge?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,k.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,k.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,k.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,we);const Ue=k.isCompressedTexture||k.image[0].isCompressedTexture,He=k.image[0]&&k.image[0].isDataTexture,he=[];for(let H=0;H<6;H++)!Ue&&!He?he[H]=v(k.image[H],!1,!0,s.maxCubemapSize):he[H]=He?k.image[H].image:k.image[H],he[H]=be(k,he[H]);const ot=he[0],Ge=m(ot)||c,Be=r.convert(k.format,k.colorSpace),Ce=r.convert(k.type),Ae=M(k.internalFormat,Be,Ce,k.colorSpace),Fe=c&&k.isVideoTexture!==!0,st=re.__version===void 0||le===!0,at=ue.dataReady;let je=w(k,ot,Ge);q(n.TEXTURE_CUBE_MAP,k,Ge);let Pe;if(Ue){Fe&&st&&t.texStorage2D(n.TEXTURE_CUBE_MAP,je,Ae,ot.width,ot.height);for(let H=0;H<6;H++){Pe=he[H].mipmaps;for(let de=0;de<Pe.length;de++){const pe=Pe[de];k.format!==pn?Be!==null?Fe?at&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de,0,0,pe.width,pe.height,Be,pe.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de,Ae,pe.width,pe.height,0,pe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Fe?at&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de,0,0,pe.width,pe.height,Be,Ce,pe.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de,Ae,pe.width,pe.height,0,Be,Ce,pe.data)}}}else{Pe=k.mipmaps,Fe&&st&&(Pe.length>0&&je++,t.texStorage2D(n.TEXTURE_CUBE_MAP,je,Ae,he[0].width,he[0].height));for(let H=0;H<6;H++)if(He){Fe?at&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,0,0,0,he[H].width,he[H].height,Be,Ce,he[H].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,0,Ae,he[H].width,he[H].height,0,Be,Ce,he[H].data);for(let de=0;de<Pe.length;de++){const ve=Pe[de].image[H].image;Fe?at&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de+1,0,0,ve.width,ve.height,Be,Ce,ve.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de+1,Ae,ve.width,ve.height,0,Be,Ce,ve.data)}}else{Fe?at&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,0,0,0,Be,Ce,he[H]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,0,Ae,Be,Ce,he[H]);for(let de=0;de<Pe.length;de++){const pe=Pe[de];Fe?at&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de+1,0,0,Be,Ce,pe.image[H]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+H,de+1,Ae,Be,Ce,pe.image[H])}}}y(k,Ge)&&x(n.TEXTURE_CUBE_MAP),re.__version=ue.version,k.onUpdate&&k.onUpdate(k)}F.__version=k.version}function Z(F,k,j,le,ue,re){const xe=r.convert(j.format,j.colorSpace),ge=r.convert(j.type),we=M(j.internalFormat,xe,ge,j.colorSpace);if(!i.get(k).__hasExternalTextures){const He=Math.max(1,k.width>>re),he=Math.max(1,k.height>>re);ue===n.TEXTURE_3D||ue===n.TEXTURE_2D_ARRAY?t.texImage3D(ue,re,we,He,he,k.depth,0,xe,ge,null):t.texImage2D(ue,re,we,He,he,0,xe,ge,null)}t.bindFramebuffer(n.FRAMEBUFFER,F),ae(k)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,le,ue,i.get(j).__webglTexture,0,me(k)):(ue===n.TEXTURE_2D||ue>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&ue<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,le,ue,i.get(j).__webglTexture,re),t.bindFramebuffer(n.FRAMEBUFFER,null)}function te(F,k,j){if(n.bindRenderbuffer(n.RENDERBUFFER,F),k.depthBuffer&&!k.stencilBuffer){let le=c===!0?n.DEPTH_COMPONENT24:n.DEPTH_COMPONENT16;if(j||ae(k)){const ue=k.depthTexture;ue&&ue.isDepthTexture&&(ue.type===Pn?le=n.DEPTH_COMPONENT32F:ue.type===Pi&&(le=n.DEPTH_COMPONENT24));const re=me(k);ae(k)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,re,le,k.width,k.height):n.renderbufferStorageMultisample(n.RENDERBUFFER,re,le,k.width,k.height)}else n.renderbufferStorage(n.RENDERBUFFER,le,k.width,k.height);n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,F)}else if(k.depthBuffer&&k.stencilBuffer){const le=me(k);j&&ae(k)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,le,n.DEPTH24_STENCIL8,k.width,k.height):ae(k)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,le,n.DEPTH24_STENCIL8,k.width,k.height):n.renderbufferStorage(n.RENDERBUFFER,n.DEPTH_STENCIL,k.width,k.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.RENDERBUFFER,F)}else{const le=k.isWebGLMultipleRenderTargets===!0?k.texture:[k.texture];for(let ue=0;ue<le.length;ue++){const re=le[ue],xe=r.convert(re.format,re.colorSpace),ge=r.convert(re.type),we=M(re.internalFormat,xe,ge,re.colorSpace),Ue=me(k);j&&ae(k)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,Ue,we,k.width,k.height):ae(k)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Ue,we,k.width,k.height):n.renderbufferStorage(n.RENDERBUFFER,we,k.width,k.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function K(F,k){if(k&&k.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(n.FRAMEBUFFER,F),!(k.depthTexture&&k.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");(!i.get(k.depthTexture).__webglTexture||k.depthTexture.image.width!==k.width||k.depthTexture.image.height!==k.height)&&(k.depthTexture.image.width=k.width,k.depthTexture.image.height=k.height,k.depthTexture.needsUpdate=!0),R(k.depthTexture,0);const le=i.get(k.depthTexture).__webglTexture,ue=me(k);if(k.depthTexture.format===as)ae(k)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,le,0,ue):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,le,0);else if(k.depthTexture.format===gr)ae(k)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,le,0,ue):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,le,0);else throw new Error("Unknown depthTexture format")}function se(F){const k=i.get(F),j=F.isWebGLCubeRenderTarget===!0;if(F.depthTexture&&!k.__autoAllocateDepthBuffer){if(j)throw new Error("target.depthTexture not supported in Cube render targets");K(k.__webglFramebuffer,F)}else if(j){k.__webglDepthbuffer=[];for(let le=0;le<6;le++)t.bindFramebuffer(n.FRAMEBUFFER,k.__webglFramebuffer[le]),k.__webglDepthbuffer[le]=n.createRenderbuffer(),te(k.__webglDepthbuffer[le],F,!1)}else t.bindFramebuffer(n.FRAMEBUFFER,k.__webglFramebuffer),k.__webglDepthbuffer=n.createRenderbuffer(),te(k.__webglDepthbuffer,F,!1);t.bindFramebuffer(n.FRAMEBUFFER,null)}function oe(F,k,j){const le=i.get(F);k!==void 0&&Z(le.__webglFramebuffer,F,F.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),j!==void 0&&se(F)}function W(F){const k=F.texture,j=i.get(F),le=i.get(k);F.addEventListener("dispose",E),F.isWebGLMultipleRenderTargets!==!0&&(le.__webglTexture===void 0&&(le.__webglTexture=n.createTexture()),le.__version=k.version,o.memory.textures++);const ue=F.isWebGLCubeRenderTarget===!0,re=F.isWebGLMultipleRenderTargets===!0,xe=m(F)||c;if(ue){j.__webglFramebuffer=[];for(let ge=0;ge<6;ge++)if(c&&k.mipmaps&&k.mipmaps.length>0){j.__webglFramebuffer[ge]=[];for(let we=0;we<k.mipmaps.length;we++)j.__webglFramebuffer[ge][we]=n.createFramebuffer()}else j.__webglFramebuffer[ge]=n.createFramebuffer()}else{if(c&&k.mipmaps&&k.mipmaps.length>0){j.__webglFramebuffer=[];for(let ge=0;ge<k.mipmaps.length;ge++)j.__webglFramebuffer[ge]=n.createFramebuffer()}else j.__webglFramebuffer=n.createFramebuffer();if(re)if(s.drawBuffers){const ge=F.texture;for(let we=0,Ue=ge.length;we<Ue;we++){const He=i.get(ge[we]);He.__webglTexture===void 0&&(He.__webglTexture=n.createTexture(),o.memory.textures++)}}else console.warn("THREE.WebGLRenderer: WebGLMultipleRenderTargets can only be used with WebGL2 or WEBGL_draw_buffers extension.");if(c&&F.samples>0&&ae(F)===!1){const ge=re?k:[k];j.__webglMultisampledFramebuffer=n.createFramebuffer(),j.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,j.__webglMultisampledFramebuffer);for(let we=0;we<ge.length;we++){const Ue=ge[we];j.__webglColorRenderbuffer[we]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,j.__webglColorRenderbuffer[we]);const He=r.convert(Ue.format,Ue.colorSpace),he=r.convert(Ue.type),ot=M(Ue.internalFormat,He,he,Ue.colorSpace,F.isXRRenderTarget===!0),Ge=me(F);n.renderbufferStorageMultisample(n.RENDERBUFFER,Ge,ot,F.width,F.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+we,n.RENDERBUFFER,j.__webglColorRenderbuffer[we])}n.bindRenderbuffer(n.RENDERBUFFER,null),F.depthBuffer&&(j.__webglDepthRenderbuffer=n.createRenderbuffer(),te(j.__webglDepthRenderbuffer,F,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(ue){t.bindTexture(n.TEXTURE_CUBE_MAP,le.__webglTexture),q(n.TEXTURE_CUBE_MAP,k,xe);for(let ge=0;ge<6;ge++)if(c&&k.mipmaps&&k.mipmaps.length>0)for(let we=0;we<k.mipmaps.length;we++)Z(j.__webglFramebuffer[ge][we],F,k,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ge,we);else Z(j.__webglFramebuffer[ge],F,k,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0);y(k,xe)&&x(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(re){const ge=F.texture;for(let we=0,Ue=ge.length;we<Ue;we++){const He=ge[we],he=i.get(He);t.bindTexture(n.TEXTURE_2D,he.__webglTexture),q(n.TEXTURE_2D,He,xe),Z(j.__webglFramebuffer,F,He,n.COLOR_ATTACHMENT0+we,n.TEXTURE_2D,0),y(He,xe)&&x(n.TEXTURE_2D)}t.unbindTexture()}else{let ge=n.TEXTURE_2D;if((F.isWebGL3DRenderTarget||F.isWebGLArrayRenderTarget)&&(c?ge=F.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY:console.error("THREE.WebGLTextures: THREE.Data3DTexture and THREE.DataArrayTexture only supported with WebGL2.")),t.bindTexture(ge,le.__webglTexture),q(ge,k,xe),c&&k.mipmaps&&k.mipmaps.length>0)for(let we=0;we<k.mipmaps.length;we++)Z(j.__webglFramebuffer[we],F,k,n.COLOR_ATTACHMENT0,ge,we);else Z(j.__webglFramebuffer,F,k,n.COLOR_ATTACHMENT0,ge,0);y(k,xe)&&x(ge),t.unbindTexture()}F.depthBuffer&&se(F)}function Me(F){const k=m(F)||c,j=F.isWebGLMultipleRenderTargets===!0?F.texture:[F.texture];for(let le=0,ue=j.length;le<ue;le++){const re=j[le];if(y(re,k)){const xe=F.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:n.TEXTURE_2D,ge=i.get(re).__webglTexture;t.bindTexture(xe,ge),x(xe),t.unbindTexture()}}}function fe(F){if(c&&F.samples>0&&ae(F)===!1){const k=F.isWebGLMultipleRenderTargets?F.texture:[F.texture],j=F.width,le=F.height;let ue=n.COLOR_BUFFER_BIT;const re=[],xe=F.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,ge=i.get(F),we=F.isWebGLMultipleRenderTargets===!0;if(we)for(let Ue=0;Ue<k.length;Ue++)t.bindFramebuffer(n.FRAMEBUFFER,ge.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ue,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,ge.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ue,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,ge.__webglMultisampledFramebuffer),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,ge.__webglFramebuffer);for(let Ue=0;Ue<k.length;Ue++){re.push(n.COLOR_ATTACHMENT0+Ue),F.depthBuffer&&re.push(xe);const He=ge.__ignoreDepthValues!==void 0?ge.__ignoreDepthValues:!1;if(He===!1&&(F.depthBuffer&&(ue|=n.DEPTH_BUFFER_BIT),F.stencilBuffer&&(ue|=n.STENCIL_BUFFER_BIT)),we&&n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,ge.__webglColorRenderbuffer[Ue]),He===!0&&(n.invalidateFramebuffer(n.READ_FRAMEBUFFER,[xe]),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[xe])),we){const he=i.get(k[Ue]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,he,0)}n.blitFramebuffer(0,0,j,le,0,0,j,le,ue,n.NEAREST),l&&n.invalidateFramebuffer(n.READ_FRAMEBUFFER,re)}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),we)for(let Ue=0;Ue<k.length;Ue++){t.bindFramebuffer(n.FRAMEBUFFER,ge.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ue,n.RENDERBUFFER,ge.__webglColorRenderbuffer[Ue]);const He=i.get(k[Ue]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,ge.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Ue,n.TEXTURE_2D,He,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,ge.__webglMultisampledFramebuffer)}}function me(F){return Math.min(s.maxSamples,F.samples)}function ae(F){const k=i.get(F);return c&&F.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&k.__useRenderToTexture!==!1}function Ie(F){const k=o.render.frame;u.get(F)!==k&&(u.set(F,k),F.update())}function be(F,k){const j=F.colorSpace,le=F.format,ue=F.type;return F.isCompressedTexture===!0||F.isVideoTexture===!0||F.format===cl||j!==qn&&j!==Mn&&(ut.getTransfer(j)===ht?c===!1?e.has("EXT_sRGB")===!0&&le===pn?(F.format=cl,F.minFilter=At,F.generateMipmaps=!1):k=Td.sRGBToLinear(k):(le!==pn||ue!==Ii)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",j)),k}this.allocateTextureUnit=T,this.resetTextureUnits=P,this.setTexture2D=R,this.setTexture2DArray=I,this.setTexture3D=U,this.setTextureCube=N,this.rebindTextures=oe,this.setupRenderTarget=W,this.updateRenderTargetMipmap=Me,this.updateMultisampleRenderTarget=fe,this.setupDepthRenderbuffer=se,this.setupFrameBufferTexture=Z,this.useMultisampledRTT=ae}function N_(n,e,t){const i=t.isWebGL2;function s(r,o=Mn){let c;const a=ut.getTransfer(o);if(r===Ii)return n.UNSIGNED_BYTE;if(r===xd)return n.UNSIGNED_SHORT_4_4_4_4;if(r===_d)return n.UNSIGNED_SHORT_5_5_5_1;if(r===Qm)return n.BYTE;if(r===eg)return n.SHORT;if(r===Wl)return n.UNSIGNED_SHORT;if(r===vd)return n.INT;if(r===Pi)return n.UNSIGNED_INT;if(r===Pn)return n.FLOAT;if(r===Ui)return i?n.HALF_FLOAT:(c=e.get("OES_texture_half_float"),c!==null?c.HALF_FLOAT_OES:null);if(r===tg)return n.ALPHA;if(r===pn)return n.RGBA;if(r===ng)return n.LUMINANCE;if(r===ig)return n.LUMINANCE_ALPHA;if(r===as)return n.DEPTH_COMPONENT;if(r===gr)return n.DEPTH_STENCIL;if(r===cl)return c=e.get("EXT_sRGB"),c!==null?c.SRGB_ALPHA_EXT:null;if(r===sg)return n.RED;if(r===Md)return n.RED_INTEGER;if(r===rg)return n.RG;if(r===yd)return n.RG_INTEGER;if(r===bd)return n.RGBA_INTEGER;if(r===Za||r===Ka||r===Ja||r===Qa)if(a===ht)if(c=e.get("WEBGL_compressed_texture_s3tc_srgb"),c!==null){if(r===Za)return c.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(r===Ka)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(r===Ja)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(r===Qa)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(c=e.get("WEBGL_compressed_texture_s3tc"),c!==null){if(r===Za)return c.COMPRESSED_RGB_S3TC_DXT1_EXT;if(r===Ka)return c.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(r===Ja)return c.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(r===Qa)return c.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(r===Du||r===Iu||r===Uu||r===ku)if(c=e.get("WEBGL_compressed_texture_pvrtc"),c!==null){if(r===Du)return c.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(r===Iu)return c.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(r===Uu)return c.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(r===ku)return c.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(r===Sd)return c=e.get("WEBGL_compressed_texture_etc1"),c!==null?c.COMPRESSED_RGB_ETC1_WEBGL:null;if(r===Nu||r===Fu)if(c=e.get("WEBGL_compressed_texture_etc"),c!==null){if(r===Nu)return a===ht?c.COMPRESSED_SRGB8_ETC2:c.COMPRESSED_RGB8_ETC2;if(r===Fu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:c.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(r===Ou||r===Bu||r===zu||r===Gu||r===Hu||r===Vu||r===Wu||r===Xu||r===qu||r===$u||r===Yu||r===ju||r===Zu||r===Ku)if(c=e.get("WEBGL_compressed_texture_astc"),c!==null){if(r===Ou)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:c.COMPRESSED_RGBA_ASTC_4x4_KHR;if(r===Bu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:c.COMPRESSED_RGBA_ASTC_5x4_KHR;if(r===zu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:c.COMPRESSED_RGBA_ASTC_5x5_KHR;if(r===Gu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:c.COMPRESSED_RGBA_ASTC_6x5_KHR;if(r===Hu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:c.COMPRESSED_RGBA_ASTC_6x6_KHR;if(r===Vu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:c.COMPRESSED_RGBA_ASTC_8x5_KHR;if(r===Wu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:c.COMPRESSED_RGBA_ASTC_8x6_KHR;if(r===Xu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:c.COMPRESSED_RGBA_ASTC_8x8_KHR;if(r===qu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:c.COMPRESSED_RGBA_ASTC_10x5_KHR;if(r===$u)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:c.COMPRESSED_RGBA_ASTC_10x6_KHR;if(r===Yu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:c.COMPRESSED_RGBA_ASTC_10x8_KHR;if(r===ju)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:c.COMPRESSED_RGBA_ASTC_10x10_KHR;if(r===Zu)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:c.COMPRESSED_RGBA_ASTC_12x10_KHR;if(r===Ku)return a===ht?c.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:c.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(r===ec||r===Ju||r===Qu)if(c=e.get("EXT_texture_compression_bptc"),c!==null){if(r===ec)return a===ht?c.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:c.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(r===Ju)return c.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(r===Qu)return c.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(r===og||r===eh||r===th||r===nh)if(c=e.get("EXT_texture_compression_rgtc"),c!==null){if(r===ec)return c.COMPRESSED_RED_RGTC1_EXT;if(r===eh)return c.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(r===th)return c.COMPRESSED_RED_GREEN_RGTC2_EXT;if(r===nh)return c.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return r===os?i?n.UNSIGNED_INT_24_8:(c=e.get("WEBGL_depth_texture"),c!==null?c.UNSIGNED_INT_24_8_WEBGL:null):n[r]!==void 0?n[r]:null}return{convert:s}}class F_ extends hn{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e}}class Jt extends Rt{constructor(){super(),this.isGroup=!0,this.type="Group"}}const O_={type:"move"};class Sc{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Jt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Jt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new $,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new $),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Jt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new $,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new $),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let s=null,r=null,o=null;const c=this._targetRay,a=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){o=!0;for(const v of e.hand.values()){const m=t.getJointPose(v,i),g=this._getHandJoint(l,v);m!==null&&(g.matrix.fromArray(m.transform.matrix),g.matrix.decompose(g.position,g.rotation,g.scale),g.matrixWorldNeedsUpdate=!0,g.jointRadius=m.radius),g.visible=m!==null}const u=l.joints["index-finger-tip"],f=l.joints["thumb-tip"],d=u.position.distanceTo(f.position),h=.02,p=.005;l.inputState.pinching&&d>h+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&d<=h-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else a!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,i),r!==null&&(a.matrix.fromArray(r.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,r.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(r.linearVelocity)):a.hasLinearVelocity=!1,r.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(r.angularVelocity)):a.hasAngularVelocity=!1));c!==null&&(s=t.getPose(e.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1,this.dispatchEvent(O_)))}return c!==null&&(c.visible=s!==null),a!==null&&(a.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const i=new Jt;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}}const B_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,z_=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepthEXT = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepthEXT = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class G_{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,i){if(this.texture===null){const s=new Yt,r=e.properties.get(s);r.__webglTexture=t.texture,(t.depthNear!=i.depthNear||t.depthFar!=i.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=s}}render(e,t){if(this.texture!==null){if(this.mesh===null){const i=t.cameras[0].viewport,s=new di({extensions:{fragDepth:!0},vertexShader:B_,fragmentShader:z_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:i.z},depthHeight:{value:i.w}}});this.mesh=new Wt(new io(20,20),s)}e.render(this.mesh,t)}}reset(){this.texture=null,this.mesh=null}}class H_ extends Sr{constructor(e,t){super();const i=this;let s=null,r=1,o=null,c="local-floor",a=1,l=null,u=null,f=null,d=null,h=null,p=null;const v=new G_,m=t.getContextAttributes();let g=null,y=null;const x=[],M=[],w=new De;let _=null;const S=new hn;S.layers.enable(1),S.viewport=new bt;const E=new hn;E.layers.enable(2),E.viewport=new bt;const C=[S,E],b=new F_;b.layers.enable(1),b.layers.enable(2);let A=null,D=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(z){let X=x[z];return X===void 0&&(X=new Sc,x[z]=X),X.getTargetRaySpace()},this.getControllerGrip=function(z){let X=x[z];return X===void 0&&(X=new Sc,x[z]=X),X.getGripSpace()},this.getHand=function(z){let X=x[z];return X===void 0&&(X=new Sc,x[z]=X),X.getHandSpace()};function P(z){const X=M.indexOf(z.inputSource);if(X===-1)return;const Y=x[X];Y!==void 0&&(Y.update(z.inputSource,z.frame,l||o),Y.dispatchEvent({type:z.type,data:z.inputSource}))}function T(){s.removeEventListener("select",P),s.removeEventListener("selectstart",P),s.removeEventListener("selectend",P),s.removeEventListener("squeeze",P),s.removeEventListener("squeezestart",P),s.removeEventListener("squeezeend",P),s.removeEventListener("end",T),s.removeEventListener("inputsourceschange",L);for(let z=0;z<x.length;z++){const X=M[z];X!==null&&(M[z]=null,x[z].disconnect(X))}A=null,D=null,v.reset(),e.setRenderTarget(g),h=null,d=null,f=null,s=null,y=null,q.stop(),i.isPresenting=!1,e.setPixelRatio(_),e.setSize(w.width,w.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(z){r=z,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(z){c=z,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(z){l=z},this.getBaseLayer=function(){return d!==null?d:h},this.getBinding=function(){return f},this.getFrame=function(){return p},this.getSession=function(){return s},this.setSession=async function(z){if(s=z,s!==null){if(g=e.getRenderTarget(),s.addEventListener("select",P),s.addEventListener("selectstart",P),s.addEventListener("selectend",P),s.addEventListener("squeeze",P),s.addEventListener("squeezestart",P),s.addEventListener("squeezeend",P),s.addEventListener("end",T),s.addEventListener("inputsourceschange",L),m.xrCompatible!==!0&&await t.makeXRCompatible(),_=e.getPixelRatio(),e.getSize(w),s.renderState.layers===void 0||e.capabilities.isWebGL2===!1){const X={antialias:s.renderState.layers===void 0?m.antialias:!0,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};h=new XRWebGLLayer(s,t,X),s.updateRenderState({baseLayer:h}),e.setPixelRatio(1),e.setSize(h.framebufferWidth,h.framebufferHeight,!1),y=new Gi(h.framebufferWidth,h.framebufferHeight,{format:pn,type:Ii,colorSpace:e.outputColorSpace,stencilBuffer:m.stencil})}else{let X=null,Y=null,Z=null;m.depth&&(Z=m.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,X=m.stencil?gr:as,Y=m.stencil?os:Pi);const te={colorFormat:t.RGBA8,depthFormat:Z,scaleFactor:r};f=new XRWebGLBinding(s,t),d=f.createProjectionLayer(te),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new Gi(d.textureWidth,d.textureHeight,{format:pn,type:Ii,depthTexture:new Od(d.textureWidth,d.textureHeight,Y,void 0,void 0,void 0,void 0,void 0,void 0,X),stencilBuffer:m.stencil,colorSpace:e.outputColorSpace,samples:m.antialias?4:0});const K=e.properties.get(y);K.__ignoreDepthValues=d.ignoreDepthValues}y.isXRRenderTarget=!0,this.setFoveation(a),l=null,o=await s.requestReferenceSpace(c),q.setContext(s),q.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode};function L(z){for(let X=0;X<z.removed.length;X++){const Y=z.removed[X],Z=M.indexOf(Y);Z>=0&&(M[Z]=null,x[Z].disconnect(Y))}for(let X=0;X<z.added.length;X++){const Y=z.added[X];let Z=M.indexOf(Y);if(Z===-1){for(let K=0;K<x.length;K++)if(K>=M.length){M.push(Y),Z=K;break}else if(M[K]===null){M[K]=Y,Z=K;break}if(Z===-1)break}const te=x[Z];te&&te.connect(Y)}}const R=new $,I=new $;function U(z,X,Y){R.setFromMatrixPosition(X.matrixWorld),I.setFromMatrixPosition(Y.matrixWorld);const Z=R.distanceTo(I),te=X.projectionMatrix.elements,K=Y.projectionMatrix.elements,se=te[14]/(te[10]-1),oe=te[14]/(te[10]+1),W=(te[9]+1)/te[5],Me=(te[9]-1)/te[5],fe=(te[8]-1)/te[0],me=(K[8]+1)/K[0],ae=se*fe,Ie=se*me,be=Z/(-fe+me),F=be*-fe;X.matrixWorld.decompose(z.position,z.quaternion,z.scale),z.translateX(F),z.translateZ(be),z.matrixWorld.compose(z.position,z.quaternion,z.scale),z.matrixWorldInverse.copy(z.matrixWorld).invert();const k=se+be,j=oe+be,le=ae-F,ue=Ie+(Z-F),re=W*oe/j*k,xe=Me*oe/j*k;z.projectionMatrix.makePerspective(le,ue,re,xe,k,j),z.projectionMatrixInverse.copy(z.projectionMatrix).invert()}function N(z,X){X===null?z.matrixWorld.copy(z.matrix):z.matrixWorld.multiplyMatrices(X.matrixWorld,z.matrix),z.matrixWorldInverse.copy(z.matrixWorld).invert()}this.updateCamera=function(z){if(s===null)return;v.texture!==null&&(z.near=v.depthNear,z.far=v.depthFar),b.near=E.near=S.near=z.near,b.far=E.far=S.far=z.far,(A!==b.near||D!==b.far)&&(s.updateRenderState({depthNear:b.near,depthFar:b.far}),A=b.near,D=b.far,S.near=A,S.far=D,E.near=A,E.far=D,S.updateProjectionMatrix(),E.updateProjectionMatrix(),z.updateProjectionMatrix());const X=z.parent,Y=b.cameras;N(b,X);for(let Z=0;Z<Y.length;Z++)N(Y[Z],X);Y.length===2?U(b,S,E):b.projectionMatrix.copy(S.projectionMatrix),B(z,b,X)};function B(z,X,Y){Y===null?z.matrix.copy(X.matrixWorld):(z.matrix.copy(Y.matrixWorld),z.matrix.invert(),z.matrix.multiply(X.matrixWorld)),z.matrix.decompose(z.position,z.quaternion,z.scale),z.updateMatrixWorld(!0),z.projectionMatrix.copy(X.projectionMatrix),z.projectionMatrixInverse.copy(X.projectionMatrixInverse),z.isPerspectiveCamera&&(z.fov=Yr*2*Math.atan(1/z.projectionMatrix.elements[5]),z.zoom=1)}this.getCamera=function(){return b},this.getFoveation=function(){if(!(d===null&&h===null))return a},this.setFoveation=function(z){a=z,d!==null&&(d.fixedFoveation=z),h!==null&&h.fixedFoveation!==void 0&&(h.fixedFoveation=z)},this.hasDepthSensing=function(){return v.texture!==null};let V=null;function G(z,X){if(u=X.getViewerPose(l||o),p=X,u!==null){const Y=u.views;h!==null&&(e.setRenderTargetFramebuffer(y,h.framebuffer),e.setRenderTarget(y));let Z=!1;Y.length!==b.cameras.length&&(b.cameras.length=0,Z=!0);for(let K=0;K<Y.length;K++){const se=Y[K];let oe=null;if(h!==null)oe=h.getViewport(se);else{const Me=f.getViewSubImage(d,se);oe=Me.viewport,K===0&&(e.setRenderTargetTextures(y,Me.colorTexture,d.ignoreDepthValues?void 0:Me.depthStencilTexture),e.setRenderTarget(y))}let W=C[K];W===void 0&&(W=new hn,W.layers.enable(K),W.viewport=new bt,C[K]=W),W.matrix.fromArray(se.transform.matrix),W.matrix.decompose(W.position,W.quaternion,W.scale),W.projectionMatrix.fromArray(se.projectionMatrix),W.projectionMatrixInverse.copy(W.projectionMatrix).invert(),W.viewport.set(oe.x,oe.y,oe.width,oe.height),K===0&&(b.matrix.copy(W.matrix),b.matrix.decompose(b.position,b.quaternion,b.scale)),Z===!0&&b.cameras.push(W)}const te=s.enabledFeatures;if(te&&te.includes("depth-sensing")){const K=f.getDepthInformation(Y[0]);K&&K.isValid&&K.texture&&v.init(e,K,s.renderState)}}for(let Y=0;Y<x.length;Y++){const Z=M[Y],te=x[Y];Z!==null&&te!==void 0&&te.update(Z,X,l||o)}v.render(e,b),V&&V(z,X),X.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:X}),p=null}const q=new Nd;q.setAnimationLoop(G),this.setAnimationLoop=function(z){V=z},this.dispose=function(){}}}function V_(n,e){function t(m,g){m.matrixAutoUpdate===!0&&m.updateMatrix(),g.value.copy(m.matrix)}function i(m,g){g.color.getRGB(m.fogColor.value,Id(n)),g.isFog?(m.fogNear.value=g.near,m.fogFar.value=g.far):g.isFogExp2&&(m.fogDensity.value=g.density)}function s(m,g,y,x,M){g.isMeshBasicMaterial||g.isMeshLambertMaterial?r(m,g):g.isMeshToonMaterial?(r(m,g),f(m,g)):g.isMeshPhongMaterial?(r(m,g),u(m,g)):g.isMeshStandardMaterial?(r(m,g),d(m,g),g.isMeshPhysicalMaterial&&h(m,g,M)):g.isMeshMatcapMaterial?(r(m,g),p(m,g)):g.isMeshDepthMaterial?r(m,g):g.isMeshDistanceMaterial?(r(m,g),v(m,g)):g.isMeshNormalMaterial?r(m,g):g.isLineBasicMaterial?(o(m,g),g.isLineDashedMaterial&&c(m,g)):g.isPointsMaterial?a(m,g,y,x):g.isSpriteMaterial?l(m,g):g.isShadowMaterial?(m.color.value.copy(g.color),m.opacity.value=g.opacity):g.isShaderMaterial&&(g.uniformsNeedUpdate=!1)}function r(m,g){m.opacity.value=g.opacity,g.color&&m.diffuse.value.copy(g.color),g.emissive&&m.emissive.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity),g.map&&(m.map.value=g.map,t(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.bumpMap&&(m.bumpMap.value=g.bumpMap,t(g.bumpMap,m.bumpMapTransform),m.bumpScale.value=g.bumpScale,g.side===tn&&(m.bumpScale.value*=-1)),g.normalMap&&(m.normalMap.value=g.normalMap,t(g.normalMap,m.normalMapTransform),m.normalScale.value.copy(g.normalScale),g.side===tn&&m.normalScale.value.negate()),g.displacementMap&&(m.displacementMap.value=g.displacementMap,t(g.displacementMap,m.displacementMapTransform),m.displacementScale.value=g.displacementScale,m.displacementBias.value=g.displacementBias),g.emissiveMap&&(m.emissiveMap.value=g.emissiveMap,t(g.emissiveMap,m.emissiveMapTransform)),g.specularMap&&(m.specularMap.value=g.specularMap,t(g.specularMap,m.specularMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest);const y=e.get(g).envMap;if(y&&(m.envMap.value=y,m.flipEnvMap.value=y.isCubeTexture&&y.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=g.reflectivity,m.ior.value=g.ior,m.refractionRatio.value=g.refractionRatio),g.lightMap){m.lightMap.value=g.lightMap;const x=n._useLegacyLights===!0?Math.PI:1;m.lightMapIntensity.value=g.lightMapIntensity*x,t(g.lightMap,m.lightMapTransform)}g.aoMap&&(m.aoMap.value=g.aoMap,m.aoMapIntensity.value=g.aoMapIntensity,t(g.aoMap,m.aoMapTransform))}function o(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,g.map&&(m.map.value=g.map,t(g.map,m.mapTransform))}function c(m,g){m.dashSize.value=g.dashSize,m.totalSize.value=g.dashSize+g.gapSize,m.scale.value=g.scale}function a(m,g,y,x){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.size.value=g.size*y,m.scale.value=x*.5,g.map&&(m.map.value=g.map,t(g.map,m.uvTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function l(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.rotation.value=g.rotation,g.map&&(m.map.value=g.map,t(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function u(m,g){m.specular.value.copy(g.specular),m.shininess.value=Math.max(g.shininess,1e-4)}function f(m,g){g.gradientMap&&(m.gradientMap.value=g.gradientMap)}function d(m,g){m.metalness.value=g.metalness,g.metalnessMap&&(m.metalnessMap.value=g.metalnessMap,t(g.metalnessMap,m.metalnessMapTransform)),m.roughness.value=g.roughness,g.roughnessMap&&(m.roughnessMap.value=g.roughnessMap,t(g.roughnessMap,m.roughnessMapTransform)),e.get(g).envMap&&(m.envMapIntensity.value=g.envMapIntensity)}function h(m,g,y){m.ior.value=g.ior,g.sheen>0&&(m.sheenColor.value.copy(g.sheenColor).multiplyScalar(g.sheen),m.sheenRoughness.value=g.sheenRoughness,g.sheenColorMap&&(m.sheenColorMap.value=g.sheenColorMap,t(g.sheenColorMap,m.sheenColorMapTransform)),g.sheenRoughnessMap&&(m.sheenRoughnessMap.value=g.sheenRoughnessMap,t(g.sheenRoughnessMap,m.sheenRoughnessMapTransform))),g.clearcoat>0&&(m.clearcoat.value=g.clearcoat,m.clearcoatRoughness.value=g.clearcoatRoughness,g.clearcoatMap&&(m.clearcoatMap.value=g.clearcoatMap,t(g.clearcoatMap,m.clearcoatMapTransform)),g.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=g.clearcoatRoughnessMap,t(g.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),g.clearcoatNormalMap&&(m.clearcoatNormalMap.value=g.clearcoatNormalMap,t(g.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(g.clearcoatNormalScale),g.side===tn&&m.clearcoatNormalScale.value.negate())),g.iridescence>0&&(m.iridescence.value=g.iridescence,m.iridescenceIOR.value=g.iridescenceIOR,m.iridescenceThicknessMinimum.value=g.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=g.iridescenceThicknessRange[1],g.iridescenceMap&&(m.iridescenceMap.value=g.iridescenceMap,t(g.iridescenceMap,m.iridescenceMapTransform)),g.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=g.iridescenceThicknessMap,t(g.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),g.transmission>0&&(m.transmission.value=g.transmission,m.transmissionSamplerMap.value=y.texture,m.transmissionSamplerSize.value.set(y.width,y.height),g.transmissionMap&&(m.transmissionMap.value=g.transmissionMap,t(g.transmissionMap,m.transmissionMapTransform)),m.thickness.value=g.thickness,g.thicknessMap&&(m.thicknessMap.value=g.thicknessMap,t(g.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=g.attenuationDistance,m.attenuationColor.value.copy(g.attenuationColor)),g.anisotropy>0&&(m.anisotropyVector.value.set(g.anisotropy*Math.cos(g.anisotropyRotation),g.anisotropy*Math.sin(g.anisotropyRotation)),g.anisotropyMap&&(m.anisotropyMap.value=g.anisotropyMap,t(g.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=g.specularIntensity,m.specularColor.value.copy(g.specularColor),g.specularColorMap&&(m.specularColorMap.value=g.specularColorMap,t(g.specularColorMap,m.specularColorMapTransform)),g.specularIntensityMap&&(m.specularIntensityMap.value=g.specularIntensityMap,t(g.specularIntensityMap,m.specularIntensityMapTransform))}function p(m,g){g.matcap&&(m.matcap.value=g.matcap)}function v(m,g){const y=e.get(g).light;m.referencePosition.value.setFromMatrixPosition(y.matrixWorld),m.nearDistance.value=y.shadow.camera.near,m.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function W_(n,e,t,i){let s={},r={},o=[];const c=t.isWebGL2?n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS):0;function a(y,x){const M=x.program;i.uniformBlockBinding(y,M)}function l(y,x){let M=s[y.id];M===void 0&&(p(y),M=u(y),s[y.id]=M,y.addEventListener("dispose",m));const w=x.program;i.updateUBOMapping(y,w);const _=e.render.frame;r[y.id]!==_&&(d(y),r[y.id]=_)}function u(y){const x=f();y.__bindingPointIndex=x;const M=n.createBuffer(),w=y.__size,_=y.usage;return n.bindBuffer(n.UNIFORM_BUFFER,M),n.bufferData(n.UNIFORM_BUFFER,w,_),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,x,M),M}function f(){for(let y=0;y<c;y++)if(o.indexOf(y)===-1)return o.push(y),y;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(y){const x=s[y.id],M=y.uniforms,w=y.__cache;n.bindBuffer(n.UNIFORM_BUFFER,x);for(let _=0,S=M.length;_<S;_++){const E=Array.isArray(M[_])?M[_]:[M[_]];for(let C=0,b=E.length;C<b;C++){const A=E[C];if(h(A,_,C,w)===!0){const D=A.__offset,P=Array.isArray(A.value)?A.value:[A.value];let T=0;for(let L=0;L<P.length;L++){const R=P[L],I=v(R);typeof R=="number"||typeof R=="boolean"?(A.__data[0]=R,n.bufferSubData(n.UNIFORM_BUFFER,D+T,A.__data)):R.isMatrix3?(A.__data[0]=R.elements[0],A.__data[1]=R.elements[1],A.__data[2]=R.elements[2],A.__data[3]=0,A.__data[4]=R.elements[3],A.__data[5]=R.elements[4],A.__data[6]=R.elements[5],A.__data[7]=0,A.__data[8]=R.elements[6],A.__data[9]=R.elements[7],A.__data[10]=R.elements[8],A.__data[11]=0):(R.toArray(A.__data,T),T+=I.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,D,A.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function h(y,x,M,w){const _=y.value,S=x+"_"+M;if(w[S]===void 0)return typeof _=="number"||typeof _=="boolean"?w[S]=_:w[S]=_.clone(),!0;{const E=w[S];if(typeof _=="number"||typeof _=="boolean"){if(E!==_)return w[S]=_,!0}else if(E.equals(_)===!1)return E.copy(_),!0}return!1}function p(y){const x=y.uniforms;let M=0;const w=16;for(let S=0,E=x.length;S<E;S++){const C=Array.isArray(x[S])?x[S]:[x[S]];for(let b=0,A=C.length;b<A;b++){const D=C[b],P=Array.isArray(D.value)?D.value:[D.value];for(let T=0,L=P.length;T<L;T++){const R=P[T],I=v(R),U=M%w;U!==0&&w-U<I.boundary&&(M+=w-U),D.__data=new Float32Array(I.storage/Float32Array.BYTES_PER_ELEMENT),D.__offset=M,M+=I.storage}}}const _=M%w;return _>0&&(M+=w-_),y.__size=M,y.__cache={},this}function v(y){const x={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(x.boundary=4,x.storage=4):y.isVector2?(x.boundary=8,x.storage=8):y.isVector3||y.isColor?(x.boundary=16,x.storage=12):y.isVector4?(x.boundary=16,x.storage=16):y.isMatrix3?(x.boundary=48,x.storage=48):y.isMatrix4?(x.boundary=64,x.storage=64):y.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",y),x}function m(y){const x=y.target;x.removeEventListener("dispose",m);const M=o.indexOf(x.__bindingPointIndex);o.splice(M,1),n.deleteBuffer(s[x.id]),delete s[x.id],delete r[x.id]}function g(){for(const y in s)n.deleteBuffer(s[y]);o=[],s={},r={}}return{bind:a,update:l,dispose:g}}class Wd{constructor(e={}){const{canvas:t=Dg(),context:i=null,depth:s=!0,stencil:r=!0,alpha:o=!1,antialias:c=!1,premultipliedAlpha:a=!0,preserveDrawingBuffer:l=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:f=!1}=e;this.isWebGLRenderer=!0;let d;i!==null?d=i.getContextAttributes().alpha:d=o;const h=new Uint32Array(4),p=new Int32Array(4);let v=null,m=null;const g=[],y=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Tt,this._useLegacyLights=!1,this.toneMapping=Di,this.toneMappingExposure=1;const x=this;let M=!1,w=0,_=0,S=null,E=-1,C=null;const b=new bt,A=new bt;let D=null;const P=new ie(0);let T=0,L=t.width,R=t.height,I=1,U=null,N=null;const B=new bt(0,0,L,R),V=new bt(0,0,L,R);let G=!1;const q=new Ta;let z=!1,X=!1,Y=null;const Z=new ft,te=new De,K=new $,se={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};function oe(){return S===null?I:1}let W=i;function Me(O,J){for(let ee=0;ee<O.length;ee++){const ne=O[ee],Q=t.getContext(ne,J);if(Q!==null)return Q}return null}try{const O={alpha:!0,depth:s,stencil:r,antialias:c,premultipliedAlpha:a,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:f};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Gl}`),t.addEventListener("webglcontextlost",Pe,!1),t.addEventListener("webglcontextrestored",H,!1),t.addEventListener("webglcontextcreationerror",de,!1),W===null){const J=["webgl2","webgl","experimental-webgl"];if(x.isWebGL1Renderer===!0&&J.shift(),W=Me(J,O),W===null)throw Me(J)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}typeof WebGLRenderingContext<"u"&&W instanceof WebGLRenderingContext&&console.warn("THREE.WebGLRenderer: WebGL 1 support was deprecated in r153 and will be removed in r163."),W.getShaderPrecisionFormat===void 0&&(W.getShaderPrecisionFormat=function(){return{rangeMin:1,rangeMax:1,precision:1}})}catch(O){throw console.error("THREE.WebGLRenderer: "+O.message),O}let fe,me,ae,Ie,be,F,k,j,le,ue,re,xe,ge,we,Ue,He,he,ot,Ge,Be,Ce,Ae,Fe,st;function at(){fe=new Kx(W),me=new Xx(W,fe,e),fe.init(me),Ae=new N_(W,fe,me),ae=new U_(W,fe,me),Ie=new e1(W),be=new M_,F=new k_(W,fe,ae,be,me,Ae,Ie),k=new $x(x),j=new Zx(x),le=new c0(W,me),Fe=new Vx(W,fe,le,me),ue=new Jx(W,le,Ie,Fe),re=new s1(W,ue,le,Ie),Ge=new i1(W,me,F),He=new qx(be),xe=new __(x,k,j,fe,me,Fe,He),ge=new V_(x,be),we=new b_,Ue=new R_(fe,me),ot=new Hx(x,k,j,ae,re,d,a),he=new I_(x,re,me),st=new W_(W,Ie,me,ae),Be=new Wx(W,fe,Ie,me),Ce=new Qx(W,fe,Ie,me),Ie.programs=xe.programs,x.capabilities=me,x.extensions=fe,x.properties=be,x.renderLists=we,x.shadowMap=he,x.state=ae,x.info=Ie}at();const je=new H_(x,W);this.xr=je,this.getContext=function(){return W},this.getContextAttributes=function(){return W.getContextAttributes()},this.forceContextLoss=function(){const O=fe.get("WEBGL_lose_context");O&&O.loseContext()},this.forceContextRestore=function(){const O=fe.get("WEBGL_lose_context");O&&O.restoreContext()},this.getPixelRatio=function(){return I},this.setPixelRatio=function(O){O!==void 0&&(I=O,this.setSize(L,R,!1))},this.getSize=function(O){return O.set(L,R)},this.setSize=function(O,J,ee=!0){if(je.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}L=O,R=J,t.width=Math.floor(O*I),t.height=Math.floor(J*I),ee===!0&&(t.style.width=O+"px",t.style.height=J+"px"),this.setViewport(0,0,O,J)},this.getDrawingBufferSize=function(O){return O.set(L*I,R*I).floor()},this.setDrawingBufferSize=function(O,J,ee){L=O,R=J,I=ee,t.width=Math.floor(O*ee),t.height=Math.floor(J*ee),this.setViewport(0,0,O,J)},this.getCurrentViewport=function(O){return O.copy(b)},this.getViewport=function(O){return O.copy(B)},this.setViewport=function(O,J,ee,ne){O.isVector4?B.set(O.x,O.y,O.z,O.w):B.set(O,J,ee,ne),ae.viewport(b.copy(B).multiplyScalar(I).floor())},this.getScissor=function(O){return O.copy(V)},this.setScissor=function(O,J,ee,ne){O.isVector4?V.set(O.x,O.y,O.z,O.w):V.set(O,J,ee,ne),ae.scissor(A.copy(V).multiplyScalar(I).floor())},this.getScissorTest=function(){return G},this.setScissorTest=function(O){ae.setScissorTest(G=O)},this.setOpaqueSort=function(O){U=O},this.setTransparentSort=function(O){N=O},this.getClearColor=function(O){return O.copy(ot.getClearColor())},this.setClearColor=function(){ot.setClearColor.apply(ot,arguments)},this.getClearAlpha=function(){return ot.getClearAlpha()},this.setClearAlpha=function(){ot.setClearAlpha.apply(ot,arguments)},this.clear=function(O=!0,J=!0,ee=!0){let ne=0;if(O){let Q=!1;if(S!==null){const Se=S.texture.format;Q=Se===bd||Se===yd||Se===Md}if(Q){const Se=S.texture.type,Le=Se===Ii||Se===Pi||Se===Wl||Se===os||Se===xd||Se===_d,ke=ot.getClearColor(),ze=ot.getClearAlpha(),Ze=ke.r,Xe=ke.g,qe=ke.b;Le?(h[0]=Ze,h[1]=Xe,h[2]=qe,h[3]=ze,W.clearBufferuiv(W.COLOR,0,h)):(p[0]=Ze,p[1]=Xe,p[2]=qe,p[3]=ze,W.clearBufferiv(W.COLOR,0,p))}else ne|=W.COLOR_BUFFER_BIT}J&&(ne|=W.DEPTH_BUFFER_BIT),ee&&(ne|=W.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),W.clear(ne)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",Pe,!1),t.removeEventListener("webglcontextrestored",H,!1),t.removeEventListener("webglcontextcreationerror",de,!1),we.dispose(),Ue.dispose(),be.dispose(),k.dispose(),j.dispose(),re.dispose(),Fe.dispose(),st.dispose(),xe.dispose(),je.dispose(),je.removeEventListener("sessionstart",wt),je.removeEventListener("sessionend",rt),Y&&(Y.dispose(),Y=null),gt.stop()};function Pe(O){O.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),M=!0}function H(){console.log("THREE.WebGLRenderer: Context Restored."),M=!1;const O=Ie.autoReset,J=he.enabled,ee=he.autoUpdate,ne=he.needsUpdate,Q=he.type;at(),Ie.autoReset=O,he.enabled=J,he.autoUpdate=ee,he.needsUpdate=ne,he.type=Q}function de(O){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",O.statusMessage)}function pe(O){const J=O.target;J.removeEventListener("dispose",pe),ve(J)}function ve(O){ye(O),be.remove(O)}function ye(O){const J=be.get(O).programs;J!==void 0&&(J.forEach(function(ee){xe.releaseProgram(ee)}),O.isShaderMaterial&&xe.releaseShaderCache(O))}this.renderBufferDirect=function(O,J,ee,ne,Q,Se){J===null&&(J=se);const Le=Q.isMesh&&Q.matrixWorld.determinant()<0,ke=qi(O,J,ee,ne,Q);ae.setMaterial(ne,Le);let ze=ee.index,Ze=1;if(ne.wireframe===!0){if(ze=ue.getWireframeAttribute(ee),ze===void 0)return;Ze=2}const Xe=ee.drawRange,qe=ee.attributes.position;let Et=Xe.start*Ze,an=(Xe.start+Xe.count)*Ze;Se!==null&&(Et=Math.max(Et,Se.start*Ze),an=Math.min(an,(Se.start+Se.count)*Ze)),ze!==null?(Et=Math.max(Et,0),an=Math.min(an,ze.count)):qe!=null&&(Et=Math.max(Et,0),an=Math.min(an,qe.count));const Ot=an-Et;if(Ot<0||Ot===1/0)return;Fe.setup(Q,ne,ke,ee,ze);let Zn,vt=Be;if(ze!==null&&(Zn=le.get(ze),vt=Ce,vt.setIndex(Zn)),Q.isMesh)ne.wireframe===!0?(ae.setLineWidth(ne.wireframeLinewidth*oe()),vt.setMode(W.LINES)):vt.setMode(W.TRIANGLES);else if(Q.isLine){let Je=ne.linewidth;Je===void 0&&(Je=1),ae.setLineWidth(Je*oe()),Q.isLineSegments?vt.setMode(W.LINES):Q.isLineLoop?vt.setMode(W.LINE_LOOP):vt.setMode(W.LINE_STRIP)}else Q.isPoints?vt.setMode(W.POINTS):Q.isSprite&&vt.setMode(W.TRIANGLES);if(Q.isBatchedMesh)vt.renderMultiDraw(Q._multiDrawStarts,Q._multiDrawCounts,Q._multiDrawCount);else if(Q.isInstancedMesh)vt.renderInstances(Et,Ot,Q.count);else if(ee.isInstancedBufferGeometry){const Je=ee._maxInstanceCount!==void 0?ee._maxInstanceCount:1/0,Xa=Math.min(ee.instanceCount,Je);vt.renderInstances(Et,Ot,Xa)}else vt.render(Et,Ot)};function Oe(O,J,ee){O.transparent===!0&&O.side===xt&&O.forceSinglePass===!1?(O.side=tn,O.needsUpdate=!0,Xi(O,J,ee),O.side=fi,O.needsUpdate=!0,Xi(O,J,ee),O.side=xt):Xi(O,J,ee)}this.compile=function(O,J,ee=null){ee===null&&(ee=O),m=Ue.get(ee),m.init(),y.push(m),ee.traverseVisible(function(Q){Q.isLight&&Q.layers.test(J.layers)&&(m.pushLight(Q),Q.castShadow&&m.pushShadow(Q))}),O!==ee&&O.traverseVisible(function(Q){Q.isLight&&Q.layers.test(J.layers)&&(m.pushLight(Q),Q.castShadow&&m.pushShadow(Q))}),m.setupLights(x._useLegacyLights);const ne=new Set;return O.traverse(function(Q){const Se=Q.material;if(Se)if(Array.isArray(Se))for(let Le=0;Le<Se.length;Le++){const ke=Se[Le];Oe(ke,ee,Q),ne.add(ke)}else Oe(Se,ee,Q),ne.add(Se)}),y.pop(),m=null,ne},this.compileAsync=function(O,J,ee=null){const ne=this.compile(O,J,ee);return new Promise(Q=>{function Se(){if(ne.forEach(function(Le){be.get(Le).currentProgram.isReady()&&ne.delete(Le)}),ne.size===0){Q(O);return}setTimeout(Se,10)}fe.get("KHR_parallel_shader_compile")!==null?Se():setTimeout(Se,10)})};let Ye=null;function ct(O){Ye&&Ye(O)}function wt(){gt.stop()}function rt(){gt.start()}const gt=new Nd;gt.setAnimationLoop(ct),typeof self<"u"&&gt.setContext(self),this.setAnimationLoop=function(O){Ye=O,je.setAnimationLoop(O),O===null?gt.stop():gt.start()},je.addEventListener("sessionstart",wt),je.addEventListener("sessionend",rt),this.render=function(O,J){if(J!==void 0&&J.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(M===!0)return;O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),J.parent===null&&J.matrixWorldAutoUpdate===!0&&J.updateMatrixWorld(),je.enabled===!0&&je.isPresenting===!0&&(je.cameraAutoUpdate===!0&&je.updateCamera(J),J=je.getCamera()),O.isScene===!0&&O.onBeforeRender(x,O,J,S),m=Ue.get(O,y.length),m.init(),y.push(m),Z.multiplyMatrices(J.projectionMatrix,J.matrixWorldInverse),q.setFromProjectionMatrix(Z),X=this.localClippingEnabled,z=He.init(this.clippingPlanes,X),v=we.get(O,g.length),v.init(),g.push(v),on(O,J,0,x.sortObjects),v.finish(),x.sortObjects===!0&&v.sort(U,N),this.info.render.frame++,z===!0&&He.beginShadows();const ee=m.state.shadowsArray;if(he.render(ee,O,J),z===!0&&He.endShadows(),this.info.autoReset===!0&&this.info.reset(),(je.enabled===!1||je.isPresenting===!1||je.hasDepthSensing()===!1)&&ot.render(v,O),m.setupLights(x._useLegacyLights),J.isArrayCamera){const ne=J.cameras;for(let Q=0,Se=ne.length;Q<Se;Q++){const Le=ne[Q];_s(v,O,Le,Le.viewport)}}else _s(v,O,J);S!==null&&(F.updateMultisampleRenderTarget(S),F.updateRenderTargetMipmap(S)),O.isScene===!0&&O.onAfterRender(x,O,J),Fe.resetDefaultState(),E=-1,C=null,y.pop(),y.length>0?m=y[y.length-1]:m=null,g.pop(),g.length>0?v=g[g.length-1]:v=null};function on(O,J,ee,ne){if(O.visible===!1)return;if(O.layers.test(J.layers)){if(O.isGroup)ee=O.renderOrder;else if(O.isLOD)O.autoUpdate===!0&&O.update(J);else if(O.isLight)m.pushLight(O),O.castShadow&&m.pushShadow(O);else if(O.isSprite){if(!O.frustumCulled||q.intersectsSprite(O)){ne&&K.setFromMatrixPosition(O.matrixWorld).applyMatrix4(Z);const Le=re.update(O),ke=O.material;ke.visible&&v.push(O,Le,ke,ee,K.z,null)}}else if((O.isMesh||O.isLine||O.isPoints)&&(!O.frustumCulled||q.intersectsObject(O))){const Le=re.update(O),ke=O.material;if(ne&&(O.boundingSphere!==void 0?(O.boundingSphere===null&&O.computeBoundingSphere(),K.copy(O.boundingSphere.center)):(Le.boundingSphere===null&&Le.computeBoundingSphere(),K.copy(Le.boundingSphere.center)),K.applyMatrix4(O.matrixWorld).applyMatrix4(Z)),Array.isArray(ke)){const ze=Le.groups;for(let Ze=0,Xe=ze.length;Ze<Xe;Ze++){const qe=ze[Ze],Et=ke[qe.materialIndex];Et&&Et.visible&&v.push(O,Le,Et,ee,K.z,qe)}}else ke.visible&&v.push(O,Le,ke,ee,K.z,null)}}const Se=O.children;for(let Le=0,ke=Se.length;Le<ke;Le++)on(Se[Le],J,ee,ne)}function _s(O,J,ee,ne){const Q=O.opaque,Se=O.transmissive,Le=O.transparent;m.setupLightsView(ee),z===!0&&He.setGlobalState(x.clippingPlanes,ee),Se.length>0&&Ms(Q,Se,J,ee),ne&&ae.viewport(b.copy(ne)),Q.length>0&&vn(Q,J,ee),Se.length>0&&vn(Se,J,ee),Le.length>0&&vn(Le,J,ee),ae.buffers.depth.setTest(!0),ae.buffers.depth.setMask(!0),ae.buffers.color.setMask(!0),ae.setPolygonOffset(!1)}function Ms(O,J,ee,ne){if((ee.isScene===!0?ee.overrideMaterial:null)!==null)return;const Se=me.isWebGL2;Y===null&&(Y=new Gi(1,1,{generateMipmaps:!0,type:fe.has("EXT_color_buffer_half_float")?Ui:Ii,minFilter:Vn,samples:Se?4:0})),x.getDrawingBufferSize(te),Se?Y.setSize(te.x,te.y):Y.setSize(fa(te.x),fa(te.y));const Le=x.getRenderTarget();x.setRenderTarget(Y),x.getClearColor(P),T=x.getClearAlpha(),T<1&&x.setClearColor(16777215,.5),x.clear();const ke=x.toneMapping;x.toneMapping=Di,vn(O,ee,ne),F.updateMultisampleRenderTarget(Y),F.updateRenderTargetMipmap(Y);let ze=!1;for(let Ze=0,Xe=J.length;Ze<Xe;Ze++){const qe=J[Ze],Et=qe.object,an=qe.geometry,Ot=qe.material,Zn=qe.group;if(Ot.side===xt&&Et.layers.test(ne.layers)){const vt=Ot.side;Ot.side=tn,Ot.needsUpdate=!0,ys(Et,ee,ne,an,Ot,Zn),Ot.side=vt,Ot.needsUpdate=!0,ze=!0}}ze===!0&&(F.updateMultisampleRenderTarget(Y),F.updateRenderTargetMipmap(Y)),x.setRenderTarget(Le),x.setClearColor(P,T),x.toneMapping=ke}function vn(O,J,ee){const ne=J.isScene===!0?J.overrideMaterial:null;for(let Q=0,Se=O.length;Q<Se;Q++){const Le=O[Q],ke=Le.object,ze=Le.geometry,Ze=ne===null?Le.material:ne,Xe=Le.group;ke.layers.test(ee.layers)&&ys(ke,J,ee,ze,Ze,Xe)}}function ys(O,J,ee,ne,Q,Se){O.onBeforeRender(x,J,ee,ne,Q,Se),O.modelViewMatrix.multiplyMatrices(ee.matrixWorldInverse,O.matrixWorld),O.normalMatrix.getNormalMatrix(O.modelViewMatrix),Q.onBeforeRender(x,J,ee,ne,O,Se),Q.transparent===!0&&Q.side===xt&&Q.forceSinglePass===!1?(Q.side=tn,Q.needsUpdate=!0,x.renderBufferDirect(ee,J,ne,Q,O,Se),Q.side=fi,Q.needsUpdate=!0,x.renderBufferDirect(ee,J,ne,Q,O,Se),Q.side=xt):x.renderBufferDirect(ee,J,ne,Q,O,Se),O.onAfterRender(x,J,ee,ne,Q,Se)}function Xi(O,J,ee){J.isScene!==!0&&(J=se);const ne=be.get(O),Q=m.state.lights,Se=m.state.shadowsArray,Le=Q.state.version,ke=xe.getParameters(O,Q.state,Se,J,ee),ze=xe.getProgramCacheKey(ke);let Ze=ne.programs;ne.environment=O.isMeshStandardMaterial?J.environment:null,ne.fog=J.fog,ne.envMap=(O.isMeshStandardMaterial?j:k).get(O.envMap||ne.environment),Ze===void 0&&(O.addEventListener("dispose",pe),Ze=new Map,ne.programs=Ze);let Xe=Ze.get(ze);if(Xe!==void 0){if(ne.currentProgram===Xe&&ne.lightsStateVersion===Le)return Mt(O,ke),Xe}else ke.uniforms=xe.getUniforms(O),O.onBuild(ee,ke,x),O.onBeforeCompile(ke,x),Xe=xe.acquireProgram(ke,ze),Ze.set(ze,Xe),ne.uniforms=ke.uniforms;const qe=ne.uniforms;return(!O.isShaderMaterial&&!O.isRawShaderMaterial||O.clipping===!0)&&(qe.clippingPlanes=He.uniform),Mt(O,ke),ne.needsLights=$i(O),ne.lightsStateVersion=Le,ne.needsLights&&(qe.ambientLightColor.value=Q.state.ambient,qe.lightProbe.value=Q.state.probe,qe.directionalLights.value=Q.state.directional,qe.directionalLightShadows.value=Q.state.directionalShadow,qe.spotLights.value=Q.state.spot,qe.spotLightShadows.value=Q.state.spotShadow,qe.rectAreaLights.value=Q.state.rectArea,qe.ltc_1.value=Q.state.rectAreaLTC1,qe.ltc_2.value=Q.state.rectAreaLTC2,qe.pointLights.value=Q.state.point,qe.pointLightShadows.value=Q.state.pointShadow,qe.hemisphereLights.value=Q.state.hemi,qe.directionalShadowMap.value=Q.state.directionalShadowMap,qe.directionalShadowMatrix.value=Q.state.directionalShadowMatrix,qe.spotShadowMap.value=Q.state.spotShadowMap,qe.spotLightMatrix.value=Q.state.spotLightMatrix,qe.spotLightMap.value=Q.state.spotLightMap,qe.pointShadowMap.value=Q.state.pointShadowMap,qe.pointShadowMatrix.value=Q.state.pointShadowMatrix),ne.currentProgram=Xe,ne.uniformsList=null,Xe}function ao(O){if(O.uniformsList===null){const J=O.currentProgram.getUniforms();O.uniformsList=Jo.seqWithValue(J.seq,O.uniforms)}return O.uniformsList}function Mt(O,J){const ee=be.get(O);ee.outputColorSpace=J.outputColorSpace,ee.batching=J.batching,ee.instancing=J.instancing,ee.instancingColor=J.instancingColor,ee.skinning=J.skinning,ee.morphTargets=J.morphTargets,ee.morphNormals=J.morphNormals,ee.morphColors=J.morphColors,ee.morphTargetsCount=J.morphTargetsCount,ee.numClippingPlanes=J.numClippingPlanes,ee.numIntersection=J.numClipIntersection,ee.vertexAlphas=J.vertexAlphas,ee.vertexTangents=J.vertexTangents,ee.toneMapping=J.toneMapping}function qi(O,J,ee,ne,Q){J.isScene!==!0&&(J=se),F.resetTextureUnits();const Se=J.fog,Le=ne.isMeshStandardMaterial?J.environment:null,ke=S===null?x.outputColorSpace:S.isXRRenderTarget===!0?S.texture.colorSpace:qn,ze=(ne.isMeshStandardMaterial?j:k).get(ne.envMap||Le),Ze=ne.vertexColors===!0&&!!ee.attributes.color&&ee.attributes.color.itemSize===4,Xe=!!ee.attributes.tangent&&(!!ne.normalMap||ne.anisotropy>0),qe=!!ee.morphAttributes.position,Et=!!ee.morphAttributes.normal,an=!!ee.morphAttributes.color;let Ot=Di;ne.toneMapped&&(S===null||S.isXRRenderTarget===!0)&&(Ot=x.toneMapping);const Zn=ee.morphAttributes.position||ee.morphAttributes.normal||ee.morphAttributes.color,vt=Zn!==void 0?Zn.length:0,Je=be.get(ne),Xa=m.state.lights;if(z===!0&&(X===!0||O!==C)){const xn=O===C&&ne.id===E;He.setState(ne,O,xn)}let yt=!1;ne.version===Je.__version?(Je.needsLights&&Je.lightsStateVersion!==Xa.state.version||Je.outputColorSpace!==ke||Q.isBatchedMesh&&Je.batching===!1||!Q.isBatchedMesh&&Je.batching===!0||Q.isInstancedMesh&&Je.instancing===!1||!Q.isInstancedMesh&&Je.instancing===!0||Q.isSkinnedMesh&&Je.skinning===!1||!Q.isSkinnedMesh&&Je.skinning===!0||Q.isInstancedMesh&&Je.instancingColor===!0&&Q.instanceColor===null||Q.isInstancedMesh&&Je.instancingColor===!1&&Q.instanceColor!==null||Je.envMap!==ze||ne.fog===!0&&Je.fog!==Se||Je.numClippingPlanes!==void 0&&(Je.numClippingPlanes!==He.numPlanes||Je.numIntersection!==He.numIntersection)||Je.vertexAlphas!==Ze||Je.vertexTangents!==Xe||Je.morphTargets!==qe||Je.morphNormals!==Et||Je.morphColors!==an||Je.toneMapping!==Ot||me.isWebGL2===!0&&Je.morphTargetsCount!==vt)&&(yt=!0):(yt=!0,Je.__version=ne.version);let Yi=Je.currentProgram;yt===!0&&(Yi=Xi(ne,J,Q));let bu=!1,Tr=!1,qa=!1;const Xt=Yi.getUniforms(),ji=Je.uniforms;if(ae.useProgram(Yi.program)&&(bu=!0,Tr=!0,qa=!0),ne.id!==E&&(E=ne.id,Tr=!0),bu||C!==O){Xt.setValue(W,"projectionMatrix",O.projectionMatrix),Xt.setValue(W,"viewMatrix",O.matrixWorldInverse);const xn=Xt.map.cameraPosition;xn!==void 0&&xn.setValue(W,K.setFromMatrixPosition(O.matrixWorld)),me.logarithmicDepthBuffer&&Xt.setValue(W,"logDepthBufFC",2/(Math.log(O.far+1)/Math.LN2)),(ne.isMeshPhongMaterial||ne.isMeshToonMaterial||ne.isMeshLambertMaterial||ne.isMeshBasicMaterial||ne.isMeshStandardMaterial||ne.isShaderMaterial)&&Xt.setValue(W,"isOrthographic",O.isOrthographicCamera===!0),C!==O&&(C=O,Tr=!0,qa=!0)}if(Q.isSkinnedMesh){Xt.setOptional(W,Q,"bindMatrix"),Xt.setOptional(W,Q,"bindMatrixInverse");const xn=Q.skeleton;xn&&(me.floatVertexTextures?(xn.boneTexture===null&&xn.computeBoneTexture(),Xt.setValue(W,"boneTexture",xn.boneTexture,F)):console.warn("THREE.WebGLRenderer: SkinnedMesh can only be used with WebGL 2. With WebGL 1 OES_texture_float and vertex textures support is required."))}Q.isBatchedMesh&&(Xt.setOptional(W,Q,"batchingTexture"),Xt.setValue(W,"batchingTexture",Q._matricesTexture,F));const $a=ee.morphAttributes;if(($a.position!==void 0||$a.normal!==void 0||$a.color!==void 0&&me.isWebGL2===!0)&&Ge.update(Q,ee,Yi),(Tr||Je.receiveShadow!==Q.receiveShadow)&&(Je.receiveShadow=Q.receiveShadow,Xt.setValue(W,"receiveShadow",Q.receiveShadow)),ne.isMeshGouraudMaterial&&ne.envMap!==null&&(ji.envMap.value=ze,ji.flipEnvMap.value=ze.isCubeTexture&&ze.isRenderTargetTexture===!1?-1:1),Tr&&(Xt.setValue(W,"toneMappingExposure",x.toneMappingExposure),Je.needsLights&&kn(ji,qa),Se&&ne.fog===!0&&ge.refreshFogUniforms(ji,Se),ge.refreshMaterialUniforms(ji,ne,I,R,Y),Jo.upload(W,ao(Je),ji,F)),ne.isShaderMaterial&&ne.uniformsNeedUpdate===!0&&(Jo.upload(W,ao(Je),ji,F),ne.uniformsNeedUpdate=!1),ne.isSpriteMaterial&&Xt.setValue(W,"center",Q.center),Xt.setValue(W,"modelViewMatrix",Q.modelViewMatrix),Xt.setValue(W,"normalMatrix",Q.normalMatrix),Xt.setValue(W,"modelMatrix",Q.matrixWorld),ne.isShaderMaterial||ne.isRawShaderMaterial){const xn=ne.uniformsGroups;for(let Ya=0,gm=xn.length;Ya<gm;Ya++)if(me.isWebGL2){const Su=xn[Ya];st.update(Su,Yi),st.bind(Su,Yi)}else console.warn("THREE.WebGLRenderer: Uniform Buffer Objects can only be used with WebGL 2.")}return Yi}function kn(O,J){O.ambientLightColor.needsUpdate=J,O.lightProbe.needsUpdate=J,O.directionalLights.needsUpdate=J,O.directionalLightShadows.needsUpdate=J,O.pointLights.needsUpdate=J,O.pointLightShadows.needsUpdate=J,O.spotLights.needsUpdate=J,O.spotLightShadows.needsUpdate=J,O.rectAreaLights.needsUpdate=J,O.hemisphereLights.needsUpdate=J}function $i(O){return O.isMeshLambertMaterial||O.isMeshToonMaterial||O.isMeshPhongMaterial||O.isMeshStandardMaterial||O.isShadowMaterial||O.isShaderMaterial&&O.lights===!0}this.getActiveCubeFace=function(){return w},this.getActiveMipmapLevel=function(){return _},this.getRenderTarget=function(){return S},this.setRenderTargetTextures=function(O,J,ee){be.get(O.texture).__webglTexture=J,be.get(O.depthTexture).__webglTexture=ee;const ne=be.get(O);ne.__hasExternalTextures=!0,ne.__hasExternalTextures&&(ne.__autoAllocateDepthBuffer=ee===void 0,ne.__autoAllocateDepthBuffer||fe.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),ne.__useRenderToTexture=!1))},this.setRenderTargetFramebuffer=function(O,J){const ee=be.get(O);ee.__webglFramebuffer=J,ee.__useDefaultFramebuffer=J===void 0},this.setRenderTarget=function(O,J=0,ee=0){S=O,w=J,_=ee;let ne=!0,Q=null,Se=!1,Le=!1;if(O){const ze=be.get(O);ze.__useDefaultFramebuffer!==void 0?(ae.bindFramebuffer(W.FRAMEBUFFER,null),ne=!1):ze.__webglFramebuffer===void 0?F.setupRenderTarget(O):ze.__hasExternalTextures&&F.rebindTextures(O,be.get(O.texture).__webglTexture,be.get(O.depthTexture).__webglTexture);const Ze=O.texture;(Ze.isData3DTexture||Ze.isDataArrayTexture||Ze.isCompressedArrayTexture)&&(Le=!0);const Xe=be.get(O).__webglFramebuffer;O.isWebGLCubeRenderTarget?(Array.isArray(Xe[J])?Q=Xe[J][ee]:Q=Xe[J],Se=!0):me.isWebGL2&&O.samples>0&&F.useMultisampledRTT(O)===!1?Q=be.get(O).__webglMultisampledFramebuffer:Array.isArray(Xe)?Q=Xe[ee]:Q=Xe,b.copy(O.viewport),A.copy(O.scissor),D=O.scissorTest}else b.copy(B).multiplyScalar(I).floor(),A.copy(V).multiplyScalar(I).floor(),D=G;if(ae.bindFramebuffer(W.FRAMEBUFFER,Q)&&me.drawBuffers&&ne&&ae.drawBuffers(O,Q),ae.viewport(b),ae.scissor(A),ae.setScissorTest(D),Se){const ze=be.get(O.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_CUBE_MAP_POSITIVE_X+J,ze.__webglTexture,ee)}else if(Le){const ze=be.get(O.texture),Ze=J||0;W.framebufferTextureLayer(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,ze.__webglTexture,ee||0,Ze)}E=-1},this.readRenderTargetPixels=function(O,J,ee,ne,Q,Se,Le){if(!(O&&O.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let ke=be.get(O).__webglFramebuffer;if(O.isWebGLCubeRenderTarget&&Le!==void 0&&(ke=ke[Le]),ke){ae.bindFramebuffer(W.FRAMEBUFFER,ke);try{const ze=O.texture,Ze=ze.format,Xe=ze.type;if(Ze!==pn&&Ae.convert(Ze)!==W.getParameter(W.IMPLEMENTATION_COLOR_READ_FORMAT)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}const qe=Xe===Ui&&(fe.has("EXT_color_buffer_half_float")||me.isWebGL2&&fe.has("EXT_color_buffer_float"));if(Xe!==Ii&&Ae.convert(Xe)!==W.getParameter(W.IMPLEMENTATION_COLOR_READ_TYPE)&&!(Xe===Pn&&(me.isWebGL2||fe.has("OES_texture_float")||fe.has("WEBGL_color_buffer_float")))&&!qe){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}J>=0&&J<=O.width-ne&&ee>=0&&ee<=O.height-Q&&W.readPixels(J,ee,ne,Q,Ae.convert(Ze),Ae.convert(Xe),Se)}finally{const ze=S!==null?be.get(S).__webglFramebuffer:null;ae.bindFramebuffer(W.FRAMEBUFFER,ze)}}},this.copyFramebufferToTexture=function(O,J,ee=0){const ne=Math.pow(2,-ee),Q=Math.floor(J.image.width*ne),Se=Math.floor(J.image.height*ne);F.setTexture2D(J,0),W.copyTexSubImage2D(W.TEXTURE_2D,ee,0,0,O.x,O.y,Q,Se),ae.unbindTexture()},this.copyTextureToTexture=function(O,J,ee,ne=0){const Q=J.image.width,Se=J.image.height,Le=Ae.convert(ee.format),ke=Ae.convert(ee.type);F.setTexture2D(ee,0),W.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,ee.flipY),W.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,ee.premultiplyAlpha),W.pixelStorei(W.UNPACK_ALIGNMENT,ee.unpackAlignment),J.isDataTexture?W.texSubImage2D(W.TEXTURE_2D,ne,O.x,O.y,Q,Se,Le,ke,J.image.data):J.isCompressedTexture?W.compressedTexSubImage2D(W.TEXTURE_2D,ne,O.x,O.y,J.mipmaps[0].width,J.mipmaps[0].height,Le,J.mipmaps[0].data):W.texSubImage2D(W.TEXTURE_2D,ne,O.x,O.y,Le,ke,J.image),ne===0&&ee.generateMipmaps&&W.generateMipmap(W.TEXTURE_2D),ae.unbindTexture()},this.copyTextureToTexture3D=function(O,J,ee,ne,Q=0){if(x.isWebGL1Renderer){console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: can only be used with WebGL2.");return}const Se=O.max.x-O.min.x+1,Le=O.max.y-O.min.y+1,ke=O.max.z-O.min.z+1,ze=Ae.convert(ne.format),Ze=Ae.convert(ne.type);let Xe;if(ne.isData3DTexture)F.setTexture3D(ne,0),Xe=W.TEXTURE_3D;else if(ne.isDataArrayTexture||ne.isCompressedArrayTexture)F.setTexture2DArray(ne,0),Xe=W.TEXTURE_2D_ARRAY;else{console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: only supports THREE.DataTexture3D and THREE.DataTexture2DArray.");return}W.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,ne.flipY),W.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,ne.premultiplyAlpha),W.pixelStorei(W.UNPACK_ALIGNMENT,ne.unpackAlignment);const qe=W.getParameter(W.UNPACK_ROW_LENGTH),Et=W.getParameter(W.UNPACK_IMAGE_HEIGHT),an=W.getParameter(W.UNPACK_SKIP_PIXELS),Ot=W.getParameter(W.UNPACK_SKIP_ROWS),Zn=W.getParameter(W.UNPACK_SKIP_IMAGES),vt=ee.isCompressedTexture?ee.mipmaps[Q]:ee.image;W.pixelStorei(W.UNPACK_ROW_LENGTH,vt.width),W.pixelStorei(W.UNPACK_IMAGE_HEIGHT,vt.height),W.pixelStorei(W.UNPACK_SKIP_PIXELS,O.min.x),W.pixelStorei(W.UNPACK_SKIP_ROWS,O.min.y),W.pixelStorei(W.UNPACK_SKIP_IMAGES,O.min.z),ee.isDataTexture||ee.isData3DTexture?W.texSubImage3D(Xe,Q,J.x,J.y,J.z,Se,Le,ke,ze,Ze,vt.data):ee.isCompressedArrayTexture?(console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: untested support for compressed srcTexture."),W.compressedTexSubImage3D(Xe,Q,J.x,J.y,J.z,Se,Le,ke,ze,vt.data)):W.texSubImage3D(Xe,Q,J.x,J.y,J.z,Se,Le,ke,ze,Ze,vt),W.pixelStorei(W.UNPACK_ROW_LENGTH,qe),W.pixelStorei(W.UNPACK_IMAGE_HEIGHT,Et),W.pixelStorei(W.UNPACK_SKIP_PIXELS,an),W.pixelStorei(W.UNPACK_SKIP_ROWS,Ot),W.pixelStorei(W.UNPACK_SKIP_IMAGES,Zn),Q===0&&ne.generateMipmaps&&W.generateMipmap(Xe),ae.unbindTexture()},this.initTexture=function(O){O.isCubeTexture?F.setTextureCube(O,0):O.isData3DTexture?F.setTexture3D(O,0):O.isDataArrayTexture||O.isCompressedArrayTexture?F.setTexture2DArray(O,0):F.setTexture2D(O,0),ae.unbindTexture()},this.resetState=function(){w=0,_=0,S=null,ae.reset(),Fe.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return ai}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=e===ql?"display-p3":"srgb",t.unpackColorSpace=ut.workingColorSpace===Ea?"display-p3":"srgb"}get outputEncoding(){return console.warn("THREE.WebGLRenderer: Property .outputEncoding has been removed. Use .outputColorSpace instead."),this.outputColorSpace===Tt?cs:wd}set outputEncoding(e){console.warn("THREE.WebGLRenderer: Property .outputEncoding has been removed. Use .outputColorSpace instead."),this.outputColorSpace=e===cs?Tt:qn}get useLegacyLights(){return console.warn("THREE.WebGLRenderer: The property .useLegacyLights has been deprecated. Migrate your lighting according to the following guide: https://discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733."),this._useLegacyLights}set useLegacyLights(e){console.warn("THREE.WebGLRenderer: The property .useLegacyLights has been deprecated. Migrate your lighting according to the following guide: https://discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733."),this._useLegacyLights=e}}class X_ extends Wd{}X_.prototype.isWebGL1Renderer=!0;class Kl{constructor(e,t=1,i=1e3){this.isFog=!0,this.name="",this.color=new ie(e),this.near=t,this.far=i}clone(){return new Kl(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class q_ extends Rt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t}}class $_{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=ol,this._updateRange={offset:0,count:-1},this.updateRanges=[],this.version=0,this.uuid=ui()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}get updateRange(){return ls("THREE.InterleavedBuffer: updateRange() is deprecated and will be removed in r169. Use addUpdateRange() instead."),this._updateRange}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,i){e*=this.stride,i*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[i+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=ui()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const t=new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(t,this.stride);return i.setUsage(this.usage),i}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){return e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=ui()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const Zt=new $;class da{constructor(e,t,i,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=i,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,i=this.data.count;t<i;t++)Zt.fromBufferAttribute(this,t),Zt.applyMatrix4(e),this.setXYZ(t,Zt.x,Zt.y,Zt.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Zt.fromBufferAttribute(this,t),Zt.applyNormalMatrix(e),this.setXYZ(t,Zt.x,Zt.y,Zt.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Zt.fromBufferAttribute(this,t),Zt.transformDirection(e),this.setXYZ(t,Zt.x,Zt.y,Zt.z);return this}getComponent(e,t){let i=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(i=Ln(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=lt(i,this.array)),this.data.array[e*this.data.stride+this.offset+t]=i,this}setX(e,t){return this.normalized&&(t=lt(t,this.array)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=lt(t,this.array)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=lt(t,this.array)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=lt(t,this.array)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=Ln(t,this.array)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=Ln(t,this.array)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=Ln(t,this.array)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=Ln(t,this.array)),t}setXY(e,t,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=lt(t,this.array),i=lt(i,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=i,this}setXYZ(e,t,i,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=lt(t,this.array),i=lt(i,this.array),s=lt(s,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=i,this.data.array[e+2]=s,this}setXYZW(e,t,i,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=lt(t,this.array),i=lt(i,this.array),s=lt(s,this.array),r=lt(r,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=i,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let i=0;i<this.count;i++){const s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new nt(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new da(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let i=0;i<this.count;i++){const s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class so extends Yt{constructor(e=null,t=1,i=1,s,r,o,c,a,l=Ht,u=Ht,f,d){super(null,o,c,a,l,u,s,r,f,d),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Zr extends nt{constructor(e,t,i,s=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const Os=new ft,Xh=new ft,Do=[],qh=new rn,Y_=new ft,Ir=new Wt,Ur=new ms;class pa extends Wt{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Zr(new Float32Array(i*16),16),this.instanceColor=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<i;s++)this.setMatrixAt(s,Y_)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new rn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Os),qh.copy(e.boundingBox).applyMatrix4(Os),this.boundingBox.union(qh)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new ms),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,Os),Ur.copy(e.boundingSphere).applyMatrix4(Os),this.boundingSphere.union(Ur)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}raycast(e,t){const i=this.matrixWorld,s=this.count;if(Ir.geometry=this.geometry,Ir.material=this.material,Ir.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ur.copy(this.boundingSphere),Ur.applyMatrix4(i),e.ray.intersectsSphere(Ur)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Os),Xh.multiplyMatrices(i,Os),Ir.matrixWorld=Xh,Ir.raycast(e,Do);for(let o=0,c=Do.length;o<c;o++){const a=Do[o];a.instanceId=r,a.object=this,t.push(a)}Do.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new Zr(new Float32Array(this.instanceMatrix.count*3),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"})}}class jn{constructor(){this.type="Curve",this.arcLengthDivisions=200}getPoint(){return console.warn("THREE.Curve: .getPoint() not implemented."),null}getPointAt(e,t){const i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){const t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){const t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){const e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const t=[];let i,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)i=this.getPoint(o/e),r+=i.distanceTo(s),t.push(r),s=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t){const i=this.getLengths();let s=0;const r=i.length;let o;t?o=t:o=e*i[r-1];let c=0,a=r-1,l;for(;c<=a;)if(s=Math.floor(c+(a-c)/2),l=i[s]-o,l<0)c=s+1;else if(l>0)a=s-1;else{a=s;break}if(s=a,i[s]===o)return s/(r-1);const u=i[s],d=i[s+1]-u,h=(o-u)/d;return(s+h)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);const o=this.getPoint(s),c=this.getPoint(r),a=t||(o.isVector2?new De:new $);return a.copy(c).sub(o).normalize(),a}getTangentAt(e,t){const i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t){const i=new $,s=[],r=[],o=[],c=new $,a=new ft;for(let h=0;h<=e;h++){const p=h/e;s[h]=this.getTangentAt(p,new $)}r[0]=new $,o[0]=new $;let l=Number.MAX_VALUE;const u=Math.abs(s[0].x),f=Math.abs(s[0].y),d=Math.abs(s[0].z);u<=l&&(l=u,i.set(1,0,0)),f<=l&&(l=f,i.set(0,1,0)),d<=l&&i.set(0,0,1),c.crossVectors(s[0],i).normalize(),r[0].crossVectors(s[0],c),o[0].crossVectors(s[0],r[0]);for(let h=1;h<=e;h++){if(r[h]=r[h-1].clone(),o[h]=o[h-1].clone(),c.crossVectors(s[h-1],s[h]),c.length()>Number.EPSILON){c.normalize();const p=Math.acos(It(s[h-1].dot(s[h]),-1,1));r[h].applyMatrix4(a.makeRotationAxis(c,p))}o[h].crossVectors(s[h],r[h])}if(t===!0){let h=Math.acos(It(r[0].dot(r[e]),-1,1));h/=e,s[0].dot(c.crossVectors(r[0],r[e]))>0&&(h=-h);for(let p=1;p<=e;p++)r[p].applyMatrix4(a.makeRotationAxis(s[p],h*p)),o[p].crossVectors(s[p],r[p])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){const e={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}}class Xd extends jn{constructor(e=0,t=0,i=1,s=1,r=0,o=Math.PI*2,c=!1,a=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=i,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=c,this.aRotation=a}getPoint(e,t){const i=t||new De,s=Math.PI*2;let r=this.aEndAngle-this.aStartAngle;const o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);const c=this.aStartAngle+e*r;let a=this.aX+this.xRadius*Math.cos(c),l=this.aY+this.yRadius*Math.sin(c);if(this.aRotation!==0){const u=Math.cos(this.aRotation),f=Math.sin(this.aRotation),d=a-this.aX,h=l-this.aY;a=d*u-h*f+this.aX,l=d*f+h*u+this.aY}return i.set(a,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){const e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}}class j_ extends Xd{constructor(e,t,i,s,r,o){super(e,t,i,i,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}}function Jl(){let n=0,e=0,t=0,i=0;function s(r,o,c,a){n=r,e=c,t=-3*r+3*o-2*c-a,i=2*r-2*o+c+a}return{initCatmullRom:function(r,o,c,a,l){s(o,c,l*(c-r),l*(a-o))},initNonuniformCatmullRom:function(r,o,c,a,l,u,f){let d=(o-r)/l-(c-r)/(l+u)+(c-o)/u,h=(c-o)/u-(a-o)/(u+f)+(a-c)/f;d*=u,h*=u,s(o,c,d,h)},calc:function(r){const o=r*r,c=o*r;return n+e*r+t*o+i*c}}}const Io=new $,wc=new Jl,Ec=new Jl,Ac=new Jl;class Z_ extends jn{constructor(e=[],t=!1,i="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=s}getPoint(e,t=new $){const i=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e;let c=Math.floor(o),a=o-c;this.closed?c+=c>0?0:(Math.floor(Math.abs(c)/r)+1)*r:a===0&&c===r-1&&(c=r-2,a=1);let l,u;this.closed||c>0?l=s[(c-1)%r]:(Io.subVectors(s[0],s[1]).add(s[0]),l=Io);const f=s[c%r],d=s[(c+1)%r];if(this.closed||c+2<r?u=s[(c+2)%r]:(Io.subVectors(s[r-1],s[r-2]).add(s[r-1]),u=Io),this.curveType==="centripetal"||this.curveType==="chordal"){const h=this.curveType==="chordal"?.5:.25;let p=Math.pow(l.distanceToSquared(f),h),v=Math.pow(f.distanceToSquared(d),h),m=Math.pow(d.distanceToSquared(u),h);v<1e-4&&(v=1),p<1e-4&&(p=v),m<1e-4&&(m=v),wc.initNonuniformCatmullRom(l.x,f.x,d.x,u.x,p,v,m),Ec.initNonuniformCatmullRom(l.y,f.y,d.y,u.y,p,v,m),Ac.initNonuniformCatmullRom(l.z,f.z,d.z,u.z,p,v,m)}else this.curveType==="catmullrom"&&(wc.initCatmullRom(l.x,f.x,d.x,u.x,this.tension),Ec.initCatmullRom(l.y,f.y,d.y,u.y,this.tension),Ac.initCatmullRom(l.z,f.z,d.z,u.z,this.tension));return i.set(wc.calc(a),Ec.calc(a),Ac.calc(a)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){const s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){const s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){const s=e.points[t];this.points.push(new $().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}}function $h(n,e,t,i,s){const r=(i-e)*.5,o=(s-t)*.5,c=n*n,a=n*c;return(2*t-2*i+r+o)*a+(-3*t+3*i-2*r-o)*c+r*n+t}function K_(n,e){const t=1-n;return t*t*e}function J_(n,e){return 2*(1-n)*n*e}function Q_(n,e){return n*n*e}function qr(n,e,t,i){return K_(n,e)+J_(n,t)+Q_(n,i)}function eM(n,e){const t=1-n;return t*t*t*e}function tM(n,e){const t=1-n;return 3*t*t*n*e}function nM(n,e){return 3*(1-n)*n*n*e}function iM(n,e){return n*n*n*e}function $r(n,e,t,i,s){return eM(n,e)+tM(n,t)+nM(n,i)+iM(n,s)}class sM extends jn{constructor(e=new De,t=new De,i=new De,s=new De){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=i,this.v3=s}getPoint(e,t=new De){const i=t,s=this.v0,r=this.v1,o=this.v2,c=this.v3;return i.set($r(e,s.x,r.x,o.x,c.x),$r(e,s.y,r.y,o.y,c.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class rM extends jn{constructor(e=new $,t=new $,i=new $,s=new $){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=i,this.v3=s}getPoint(e,t=new $){const i=t,s=this.v0,r=this.v1,o=this.v2,c=this.v3;return i.set($r(e,s.x,r.x,o.x,c.x),$r(e,s.y,r.y,o.y,c.y),$r(e,s.z,r.z,o.z,c.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class oM extends jn{constructor(e=new De,t=new De){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new De){const i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new De){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class qd extends jn{constructor(e=new $,t=new $){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new $){const i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new $){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class aM extends jn{constructor(e=new De,t=new De,i=new De){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new De){const i=t,s=this.v0,r=this.v1,o=this.v2;return i.set(qr(e,s.x,r.x,o.x),qr(e,s.y,r.y,o.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Ca extends jn{constructor(e=new $,t=new $,i=new $){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new $){const i=t,s=this.v0,r=this.v1,o=this.v2;return i.set(qr(e,s.x,r.x,o.x),qr(e,s.y,r.y,o.y),qr(e,s.z,r.z,o.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class cM extends jn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new De){const i=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),c=r-o,a=s[o===0?o:o-1],l=s[o],u=s[o>s.length-2?s.length-1:o+1],f=s[o>s.length-3?s.length-1:o+2];return i.set($h(c,a.x,l.x,u.x,f.x),$h(c,a.y,l.y,u.y,f.y)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){const s=e.points[t];this.points.push(s.clone())}return this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){const s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){const s=e.points[t];this.points.push(new De().fromArray(s))}return this}}var fl=Object.freeze({__proto__:null,ArcCurve:j_,CatmullRomCurve3:Z_,CubicBezierCurve:sM,CubicBezierCurve3:rM,EllipseCurve:Xd,LineCurve:oM,LineCurve3:qd,QuadraticBezierCurve:aM,QuadraticBezierCurve3:Ca,SplineCurve:cM});class lM extends jn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){const e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){const i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new fl[i](t,e))}return this}getPoint(e,t){const i=e*this.getLength(),s=this.getCurveLengths();let r=0;for(;r<s.length;){if(s[r]>=i){const o=s[r]-i,c=this.curves[r],a=c.getLength(),l=a===0?0:1-o/a;return c.getPointAt(l,t)}r++}return null}getLength(){const e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;const e=[];let t=0;for(let i=0,s=this.curves.length;i<s;i++)t+=this.curves[i].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){const t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){const t=[];let i;for(let s=0,r=this.curves;s<r.length;s++){const o=r[s],c=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,a=o.getPoints(c);for(let l=0;l<a.length;l++){const u=a[l];i&&i.equals(u)||(t.push(u),i=u)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){const s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this}toJSON(){const e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,i=this.curves.length;t<i;t++){const s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){const s=e.curves[t];this.curves.push(new fl[s.type]().fromJSON(s))}return this}}class si extends dt{constructor(e=1,t=1,i=1,s=32,r=1,o=!1,c=0,a=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:c,thetaLength:a};const l=this;s=Math.floor(s),r=Math.floor(r);const u=[],f=[],d=[],h=[];let p=0;const v=[],m=i/2;let g=0;y(),o===!1&&(e>0&&x(!0),t>0&&x(!1)),this.setIndex(u),this.setAttribute("position",new Ke(f,3)),this.setAttribute("normal",new Ke(d,3)),this.setAttribute("uv",new Ke(h,2));function y(){const M=new $,w=new $;let _=0;const S=(t-e)/i;for(let E=0;E<=r;E++){const C=[],b=E/r,A=b*(t-e)+e;for(let D=0;D<=s;D++){const P=D/s,T=P*a+c,L=Math.sin(T),R=Math.cos(T);w.x=A*L,w.y=-b*i+m,w.z=A*R,f.push(w.x,w.y,w.z),M.set(L,S,R).normalize(),d.push(M.x,M.y,M.z),h.push(P,1-b),C.push(p++)}v.push(C)}for(let E=0;E<s;E++)for(let C=0;C<r;C++){const b=v[C][E],A=v[C+1][E],D=v[C+1][E+1],P=v[C][E+1];u.push(b,A,P),u.push(A,D,P),_+=6}l.addGroup(g,_,0),g+=_}function x(M){const w=p,_=new De,S=new $;let E=0;const C=M===!0?e:t,b=M===!0?1:-1;for(let D=1;D<=s;D++)f.push(0,m*b,0),d.push(0,b,0),h.push(.5,.5),p++;const A=p;for(let D=0;D<=s;D++){const T=D/s*a+c,L=Math.cos(T),R=Math.sin(T);S.x=C*R,S.y=m*b,S.z=C*L,f.push(S.x,S.y,S.z),d.push(0,b,0),_.x=L*.5+.5,_.y=R*.5*b+.5,h.push(_.x,_.y),p++}for(let D=0;D<s;D++){const P=w+D,T=A+D;M===!0?u.push(T,T+1,P):u.push(T+1,T,P),E+=3}l.addGroup(g,E,M===!0?1:2),g+=E}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new si(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}const uM={triangulate:function(n,e,t=2){const i=e&&e.length,s=i?e[0]*t:n.length;let r=$d(n,0,s,t,!0);const o=[];if(!r||r.next===r.prev)return o;let c,a,l,u,f,d,h;if(i&&(r=mM(n,e,r,t)),n.length>80*t){c=l=n[0],a=u=n[1];for(let p=t;p<s;p+=t)f=n[p],d=n[p+1],f<c&&(c=f),d<a&&(a=d),f>l&&(l=f),d>u&&(u=d);h=Math.max(l-c,u-a),h=h!==0?32767/h:0}return Kr(r,o,t,c,a,h,0),o}};function $d(n,e,t,i,s){let r,o;if(s===AM(n,e,t,i)>0)for(r=e;r<t;r+=i)o=Yh(r,n[r],n[r+1],o);else for(r=t-i;r>=e;r-=i)o=Yh(r,n[r],n[r+1],o);return o&&Pa(o,o.next)&&(Qr(o),o=o.next),o}function fs(n,e){if(!n)return n;e||(e=n);let t=n,i;do if(i=!1,!t.steiner&&(Pa(t,t.next)||_t(t.prev,t,t.next)===0)){if(Qr(t),t=e=t.prev,t===t.next)break;i=!0}else t=t.next;while(i||t!==e);return e}function Kr(n,e,t,i,s,r,o){if(!n)return;!o&&r&&MM(n,i,s,r);let c=n,a,l;for(;n.prev!==n.next;){if(a=n.prev,l=n.next,r?fM(n,i,s,r):hM(n)){e.push(a.i/t|0),e.push(n.i/t|0),e.push(l.i/t|0),Qr(n),n=l.next,c=l.next;continue}if(n=l,n===c){o?o===1?(n=dM(fs(n),e,t),Kr(n,e,t,i,s,r,2)):o===2&&pM(n,e,t,i,s,r):Kr(fs(n),e,t,i,s,r,1);break}}}function hM(n){const e=n.prev,t=n,i=n.next;if(_t(e,t,i)>=0)return!1;const s=e.x,r=t.x,o=i.x,c=e.y,a=t.y,l=i.y,u=s<r?s<o?s:o:r<o?r:o,f=c<a?c<l?c:l:a<l?a:l,d=s>r?s>o?s:o:r>o?r:o,h=c>a?c>l?c:l:a>l?a:l;let p=i.next;for(;p!==e;){if(p.x>=u&&p.x<=d&&p.y>=f&&p.y<=h&&nr(s,c,r,a,o,l,p.x,p.y)&&_t(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function fM(n,e,t,i){const s=n.prev,r=n,o=n.next;if(_t(s,r,o)>=0)return!1;const c=s.x,a=r.x,l=o.x,u=s.y,f=r.y,d=o.y,h=c<a?c<l?c:l:a<l?a:l,p=u<f?u<d?u:d:f<d?f:d,v=c>a?c>l?c:l:a>l?a:l,m=u>f?u>d?u:d:f>d?f:d,g=dl(h,p,e,t,i),y=dl(v,m,e,t,i);let x=n.prevZ,M=n.nextZ;for(;x&&x.z>=g&&M&&M.z<=y;){if(x.x>=h&&x.x<=v&&x.y>=p&&x.y<=m&&x!==s&&x!==o&&nr(c,u,a,f,l,d,x.x,x.y)&&_t(x.prev,x,x.next)>=0||(x=x.prevZ,M.x>=h&&M.x<=v&&M.y>=p&&M.y<=m&&M!==s&&M!==o&&nr(c,u,a,f,l,d,M.x,M.y)&&_t(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;x&&x.z>=g;){if(x.x>=h&&x.x<=v&&x.y>=p&&x.y<=m&&x!==s&&x!==o&&nr(c,u,a,f,l,d,x.x,x.y)&&_t(x.prev,x,x.next)>=0)return!1;x=x.prevZ}for(;M&&M.z<=y;){if(M.x>=h&&M.x<=v&&M.y>=p&&M.y<=m&&M!==s&&M!==o&&nr(c,u,a,f,l,d,M.x,M.y)&&_t(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function dM(n,e,t){let i=n;do{const s=i.prev,r=i.next.next;!Pa(s,r)&&Yd(s,i,i.next,r)&&Jr(s,r)&&Jr(r,s)&&(e.push(s.i/t|0),e.push(i.i/t|0),e.push(r.i/t|0),Qr(i),Qr(i.next),i=n=r),i=i.next}while(i!==n);return fs(i)}function pM(n,e,t,i,s,r){let o=n;do{let c=o.next.next;for(;c!==o.prev;){if(o.i!==c.i&&SM(o,c)){let a=jd(o,c);o=fs(o,o.next),a=fs(a,a.next),Kr(o,e,t,i,s,r,0),Kr(a,e,t,i,s,r,0);return}c=c.next}o=o.next}while(o!==n)}function mM(n,e,t,i){const s=[];let r,o,c,a,l;for(r=0,o=e.length;r<o;r++)c=e[r]*i,a=r<o-1?e[r+1]*i:n.length,l=$d(n,c,a,i,!1),l===l.next&&(l.steiner=!0),s.push(bM(l));for(s.sort(gM),r=0;r<s.length;r++)t=vM(s[r],t);return t}function gM(n,e){return n.x-e.x}function vM(n,e){const t=xM(n,e);if(!t)return e;const i=jd(t,n);return fs(i,i.next),fs(t,t.next)}function xM(n,e){let t=e,i=-1/0,s;const r=n.x,o=n.y;do{if(o<=t.y&&o>=t.next.y&&t.next.y!==t.y){const d=t.x+(o-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(d<=r&&d>i&&(i=d,s=t.x<t.next.x?t:t.next,d===r))return s}t=t.next}while(t!==e);if(!s)return null;const c=s,a=s.x,l=s.y;let u=1/0,f;t=s;do r>=t.x&&t.x>=a&&r!==t.x&&nr(o<l?r:i,o,a,l,o<l?i:r,o,t.x,t.y)&&(f=Math.abs(o-t.y)/(r-t.x),Jr(t,n)&&(f<u||f===u&&(t.x>s.x||t.x===s.x&&_M(s,t)))&&(s=t,u=f)),t=t.next;while(t!==c);return s}function _M(n,e){return _t(n.prev,n,e.prev)<0&&_t(e.next,n,n.next)<0}function MM(n,e,t,i){let s=n;do s.z===0&&(s.z=dl(s.x,s.y,e,t,i)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==n);s.prevZ.nextZ=null,s.prevZ=null,yM(s)}function yM(n){let e,t,i,s,r,o,c,a,l=1;do{for(t=n,n=null,r=null,o=0;t;){for(o++,i=t,c=0,e=0;e<l&&(c++,i=i.nextZ,!!i);e++);for(a=l;c>0||a>0&&i;)c!==0&&(a===0||!i||t.z<=i.z)?(s=t,t=t.nextZ,c--):(s=i,i=i.nextZ,a--),r?r.nextZ=s:n=s,s.prevZ=r,r=s;t=i}r.nextZ=null,l*=2}while(o>1);return n}function dl(n,e,t,i,s){return n=(n-t)*s|0,e=(e-i)*s|0,n=(n|n<<8)&16711935,n=(n|n<<4)&252645135,n=(n|n<<2)&858993459,n=(n|n<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,n|e<<1}function bM(n){let e=n,t=n;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==n);return t}function nr(n,e,t,i,s,r,o,c){return(s-o)*(e-c)>=(n-o)*(r-c)&&(n-o)*(i-c)>=(t-o)*(e-c)&&(t-o)*(r-c)>=(s-o)*(i-c)}function SM(n,e){return n.next.i!==e.i&&n.prev.i!==e.i&&!wM(n,e)&&(Jr(n,e)&&Jr(e,n)&&EM(n,e)&&(_t(n.prev,n,e.prev)||_t(n,e.prev,e))||Pa(n,e)&&_t(n.prev,n,n.next)>0&&_t(e.prev,e,e.next)>0)}function _t(n,e,t){return(e.y-n.y)*(t.x-e.x)-(e.x-n.x)*(t.y-e.y)}function Pa(n,e){return n.x===e.x&&n.y===e.y}function Yd(n,e,t,i){const s=ko(_t(n,e,t)),r=ko(_t(n,e,i)),o=ko(_t(t,i,n)),c=ko(_t(t,i,e));return!!(s!==r&&o!==c||s===0&&Uo(n,t,e)||r===0&&Uo(n,i,e)||o===0&&Uo(t,n,i)||c===0&&Uo(t,e,i))}function Uo(n,e,t){return e.x<=Math.max(n.x,t.x)&&e.x>=Math.min(n.x,t.x)&&e.y<=Math.max(n.y,t.y)&&e.y>=Math.min(n.y,t.y)}function ko(n){return n>0?1:n<0?-1:0}function wM(n,e){let t=n;do{if(t.i!==n.i&&t.next.i!==n.i&&t.i!==e.i&&t.next.i!==e.i&&Yd(t,t.next,n,e))return!0;t=t.next}while(t!==n);return!1}function Jr(n,e){return _t(n.prev,n,n.next)<0?_t(n,e,n.next)>=0&&_t(n,n.prev,e)>=0:_t(n,e,n.prev)<0||_t(n,n.next,e)<0}function EM(n,e){let t=n,i=!1;const s=(n.x+e.x)/2,r=(n.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(i=!i),t=t.next;while(t!==n);return i}function jd(n,e){const t=new pl(n.i,n.x,n.y),i=new pl(e.i,e.x,e.y),s=n.next,r=e.prev;return n.next=e,e.prev=n,t.next=s,s.prev=t,i.next=t,t.prev=i,r.next=i,i.prev=r,i}function Yh(n,e,t,i){const s=new pl(n,e,t);return i?(s.next=i.next,s.prev=i,i.next.prev=s,i.next=s):(s.prev=s,s.next=s),s}function Qr(n){n.next.prev=n.prev,n.prev.next=n.next,n.prevZ&&(n.prevZ.nextZ=n.nextZ),n.nextZ&&(n.nextZ.prevZ=n.prevZ)}function pl(n,e,t){this.i=n,this.x=e,this.y=t,this.prev=null,this.next=null,this.z=0,this.prevZ=null,this.nextZ=null,this.steiner=!1}function AM(n,e,t,i){let s=0;for(let r=e,o=t-i;r<t;r+=i)s+=(n[o]-n[r])*(n[r+1]+n[o+1]),o=r;return s}class Ql{static area(e){const t=e.length;let i=0;for(let s=t-1,r=0;r<t;s=r++)i+=e[s].x*e[r].y-e[r].x*e[s].y;return i*.5}static isClockWise(e){return Ql.area(e)<0}static triangulateShape(e,t){const i=[],s=[],r=[];jh(e),Zh(i,e);let o=e.length;t.forEach(jh);for(let a=0;a<t.length;a++)s.push(o),o+=t[a].length,Zh(i,t[a]);const c=uM.triangulate(i,s);for(let a=0;a<c.length;a+=3)r.push(c.slice(a,a+3));return r}}function jh(n){const e=n.length;e>2&&n[e-1].equals(n[0])&&n.pop()}function Zh(n,e){for(let t=0;t<e.length;t++)n.push(e[t].x),n.push(e[t].y)}class eu extends dt{constructor(e=1,t=32,i=16,s=0,r=Math.PI*2,o=0,c=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:s,phiLength:r,thetaStart:o,thetaLength:c},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));const a=Math.min(o+c,Math.PI);let l=0;const u=[],f=new $,d=new $,h=[],p=[],v=[],m=[];for(let g=0;g<=i;g++){const y=[],x=g/i;let M=0;g===0&&o===0?M=.5/t:g===i&&a===Math.PI&&(M=-.5/t);for(let w=0;w<=t;w++){const _=w/t;f.x=-e*Math.cos(s+_*r)*Math.sin(o+x*c),f.y=e*Math.cos(o+x*c),f.z=e*Math.sin(s+_*r)*Math.sin(o+x*c),p.push(f.x,f.y,f.z),d.copy(f).normalize(),v.push(d.x,d.y,d.z),m.push(_+M,1-x),y.push(l++)}u.push(y)}for(let g=0;g<i;g++)for(let y=0;y<t;y++){const x=u[g][y+1],M=u[g][y],w=u[g+1][y],_=u[g+1][y+1];(g!==0||o>0)&&h.push(x,M,_),(g!==i-1||a<Math.PI)&&h.push(M,w,_)}this.setIndex(h),this.setAttribute("position",new Ke(p,3)),this.setAttribute("normal",new Ke(v,3)),this.setAttribute("uv",new Ke(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new eu(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class tu extends dt{constructor(e=new Ca(new $(-1,-1,0),new $(-1,1,0),new $(1,1,0)),t=64,i=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:i,radialSegments:s,closed:r};const o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;const c=new $,a=new $,l=new De;let u=new $;const f=[],d=[],h=[],p=[];v(),this.setIndex(p),this.setAttribute("position",new Ke(f,3)),this.setAttribute("normal",new Ke(d,3)),this.setAttribute("uv",new Ke(h,2));function v(){for(let x=0;x<t;x++)m(x);m(r===!1?t:0),y(),g()}function m(x){u=e.getPointAt(x/t,u);const M=o.normals[x],w=o.binormals[x];for(let _=0;_<=s;_++){const S=_/s*Math.PI*2,E=Math.sin(S),C=-Math.cos(S);a.x=C*M.x+E*w.x,a.y=C*M.y+E*w.y,a.z=C*M.z+E*w.z,a.normalize(),d.push(a.x,a.y,a.z),c.x=u.x+i*a.x,c.y=u.y+i*a.y,c.z=u.z+i*a.z,f.push(c.x,c.y,c.z)}}function g(){for(let x=1;x<=t;x++)for(let M=1;M<=s;M++){const w=(s+1)*(x-1)+(M-1),_=(s+1)*x+(M-1),S=(s+1)*x+M,E=(s+1)*(x-1)+M;p.push(w,_,E),p.push(_,S,E)}}function y(){for(let x=0;x<=t;x++)for(let M=0;M<=s;M++)l.x=x/t,l.y=M/s,h.push(l.x,l.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new tu(new fl[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}}class Dn extends wr{constructor(e){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.type="MeshStandardMaterial",this.color=new ie(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ie(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Xl,this.normalScale=new De(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Zd extends Dn{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new De(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return It(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new ie(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new ie(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new ie(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class us extends wr{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new ie(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ie(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Xl,this.normalScale=new De(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.combine=Vl,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}const ma={enabled:!1,files:{},add:function(n,e){this.enabled!==!1&&(this.files[n]=e)},get:function(n){if(this.enabled!==!1)return this.files[n]},remove:function(n){delete this.files[n]},clear:function(){this.files={}}};class TM{constructor(e,t,i){const s=this;let r=!1,o=0,c=0,a;const l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this.itemStart=function(u){c++,r===!1&&s.onStart!==void 0&&s.onStart(u,o,c),r=!0},this.itemEnd=function(u){o++,s.onProgress!==void 0&&s.onProgress(u,o,c),o===c&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(u){s.onError!==void 0&&s.onError(u)},this.resolveURL=function(u){return a?a(u):u},this.setURLModifier=function(u){return a=u,this},this.addHandler=function(u,f){return l.push(u,f),this},this.removeHandler=function(u){const f=l.indexOf(u);return f!==-1&&l.splice(f,2),this},this.getHandler=function(u){for(let f=0,d=l.length;f<d;f+=2){const h=l[f],p=l[f+1];if(h.global&&(h.lastIndex=0),h.test(u))return p}return null}}}const RM=new TM;class Ar{constructor(e){this.manager=e!==void 0?e:RM,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){const i=this;return new Promise(function(s,r){i.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}}Ar.DEFAULT_MATERIAL_NAME="__DEFAULT";const ni={};class CM extends Error{constructor(e,t){super(e),this.response=t}}class Kd extends Ar{constructor(e){super(e)}load(e,t,i,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=ma.get(e);if(r!==void 0)return this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0),r;if(ni[e]!==void 0){ni[e].push({onLoad:t,onProgress:i,onError:s});return}ni[e]=[],ni[e].push({onLoad:t,onProgress:i,onError:s});const o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin"}),c=this.mimeType,a=this.responseType;fetch(o).then(l=>{if(l.status===200||l.status===0){if(l.status===0&&console.warn("THREE.FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||l.body===void 0||l.body.getReader===void 0)return l;const u=ni[e],f=l.body.getReader(),d=l.headers.get("Content-Length")||l.headers.get("X-File-Size"),h=d?parseInt(d):0,p=h!==0;let v=0;const m=new ReadableStream({start(g){y();function y(){f.read().then(({done:x,value:M})=>{if(x)g.close();else{v+=M.byteLength;const w=new ProgressEvent("progress",{lengthComputable:p,loaded:v,total:h});for(let _=0,S=u.length;_<S;_++){const E=u[_];E.onProgress&&E.onProgress(w)}g.enqueue(M),y()}})}}});return new Response(m)}else throw new CM(`fetch for "${l.url}" responded with ${l.status}: ${l.statusText}`,l)}).then(l=>{switch(a){case"arraybuffer":return l.arrayBuffer();case"blob":return l.blob();case"document":return l.text().then(u=>new DOMParser().parseFromString(u,c));case"json":return l.json();default:if(c===void 0)return l.text();{const f=/charset="?([^;"\s]*)"?/i.exec(c),d=f&&f[1]?f[1].toLowerCase():void 0,h=new TextDecoder(d);return l.arrayBuffer().then(p=>h.decode(p))}}}).then(l=>{ma.add(e,l);const u=ni[e];delete ni[e];for(let f=0,d=u.length;f<d;f++){const h=u[f];h.onLoad&&h.onLoad(l)}}).catch(l=>{const u=ni[e];if(u===void 0)throw this.manager.itemError(e),l;delete ni[e];for(let f=0,d=u.length;f<d;f++){const h=u[f];h.onError&&h.onError(l)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}}class PM extends Ar{constructor(e){super(e)}load(e,t,i,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=this,o=ma.get(e);if(o!==void 0)return r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0),o;const c=jr("img");function a(){u(),ma.add(e,this),t&&t(this),r.manager.itemEnd(e)}function l(f){u(),s&&s(f),r.manager.itemError(e),r.manager.itemEnd(e)}function u(){c.removeEventListener("load",a,!1),c.removeEventListener("error",l,!1)}return c.addEventListener("load",a,!1),c.addEventListener("error",l,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(c.crossOrigin=this.crossOrigin),r.manager.itemStart(e),c.src=e,c}}class LM extends Ar{constructor(e){super(e)}load(e,t,i,s){const r=this,o=new so,c=new Kd(this.manager);return c.setResponseType("arraybuffer"),c.setRequestHeader(this.requestHeader),c.setPath(this.path),c.setWithCredentials(r.withCredentials),c.load(e,function(a){let l;try{l=r.parse(a)}catch(u){if(s!==void 0)s(u);else{console.error(u);return}}l.image!==void 0?o.image=l.image:l.data!==void 0&&(o.image.width=l.width,o.image.height=l.height,o.image.data=l.data),o.wrapS=l.wrapS!==void 0?l.wrapS:dn,o.wrapT=l.wrapT!==void 0?l.wrapT:dn,o.magFilter=l.magFilter!==void 0?l.magFilter:At,o.minFilter=l.minFilter!==void 0?l.minFilter:At,o.anisotropy=l.anisotropy!==void 0?l.anisotropy:1,l.colorSpace!==void 0?o.colorSpace=l.colorSpace:l.encoding!==void 0&&(o.encoding=l.encoding),l.flipY!==void 0&&(o.flipY=l.flipY),l.format!==void 0&&(o.format=l.format),l.type!==void 0&&(o.type=l.type),l.mipmaps!==void 0&&(o.mipmaps=l.mipmaps,o.minFilter=Vn),l.mipmapCount===1&&(o.minFilter=At),l.generateMipmaps!==void 0&&(o.generateMipmaps=l.generateMipmaps),o.needsUpdate=!0,t&&t(o,l)},i,s),o}}class Jd extends Ar{constructor(e){super(e)}load(e,t,i,s){const r=new Yt,o=new PM(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(c){r.image=c,r.needsUpdate=!0,t!==void 0&&t(r)},i,s),r}}class Qd extends Rt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new ie(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),t}}class DM extends Qd{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Rt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new ie(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}}const Tc=new ft,Kh=new $,Jh=new $;class IM{constructor(e){this.camera=e,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new De(512,512),this.map=null,this.mapPass=null,this.matrix=new ft,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ta,this._frameExtents=new De(1,1),this._viewportCount=1,this._viewports=[new bt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,i=this.matrix;Kh.setFromMatrixPosition(e.matrixWorld),t.position.copy(Kh),Jh.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Jh),t.updateMatrixWorld(),Tc.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Tc),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(Tc)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}class UM extends IM{constructor(){super(new Fd(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class kM extends Qd{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Rt.DEFAULT_UP),this.updateMatrix(),this.target=new Rt,this.shadow=new UM}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}class NM extends dt{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){const e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}}class FM extends Ar{constructor(e){super(e)}load(e,t,i,s){const r=this,o=new Kd(r.manager);o.setPath(r.path),o.setRequestHeader(r.requestHeader),o.setWithCredentials(r.withCredentials),o.load(e,function(c){try{t(r.parse(JSON.parse(c)))}catch(a){s?s(a):console.error(a),r.manager.itemError(e)}},i,s)}parse(e){const t={},i={};function s(h,p){if(t[p]!==void 0)return t[p];const m=h.interleavedBuffers[p],g=r(h,m.buffer),y=co(m.type,g),x=new $_(y,m.stride);return x.uuid=m.uuid,t[p]=x,x}function r(h,p){if(i[p]!==void 0)return i[p];const m=h.arrayBuffers[p],g=new Uint32Array(m).buffer;return i[p]=g,g}const o=e.isInstancedBufferGeometry?new NM:new dt,c=e.data.index;if(c!==void 0){const h=co(c.type,c.array);o.setIndex(new nt(h,1))}const a=e.data.attributes;for(const h in a){const p=a[h];let v;if(p.isInterleavedBufferAttribute){const m=s(e.data,p.data);v=new da(m,p.itemSize,p.offset,p.normalized)}else{const m=co(p.type,p.array),g=p.isInstancedBufferAttribute?Zr:nt;v=new g(m,p.itemSize,p.normalized)}p.name!==void 0&&(v.name=p.name),p.usage!==void 0&&v.setUsage(p.usage),o.setAttribute(h,v)}const l=e.data.morphAttributes;if(l)for(const h in l){const p=l[h],v=[];for(let m=0,g=p.length;m<g;m++){const y=p[m];let x;if(y.isInterleavedBufferAttribute){const M=s(e.data,y.data);x=new da(M,y.itemSize,y.offset,y.normalized)}else{const M=co(y.type,y.array);x=new nt(M,y.itemSize,y.normalized)}y.name!==void 0&&(x.name=y.name),v.push(x)}o.morphAttributes[h]=v}e.data.morphTargetsRelative&&(o.morphTargetsRelative=!0);const f=e.data.groups||e.data.drawcalls||e.data.offsets;if(f!==void 0)for(let h=0,p=f.length;h!==p;++h){const v=f[h];o.addGroup(v.start,v.count,v.materialIndex)}const d=e.data.boundingSphere;if(d!==void 0){const h=new $;d.center!==void 0&&h.fromArray(d.center),o.boundingSphere=new ms(h,d.radius)}return e.name&&(o.name=e.name),e.userData&&(o.userData=e.userData),o}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Gl}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Gl);function OM(n){let e=n;const t=[{name:"high-performance",getOpts:()=>({canvas:e,antialias:!0,logarithmicDepthBuffer:!1,powerPreference:"high-performance"})},{name:"default",getOpts:()=>({canvas:e,antialias:!1,logarithmicDepthBuffer:!1,powerPreference:"default",failIfMajorPerformanceCaveat:!1})},{name:"low-power",getOpts:()=>({canvas:e,antialias:!1,depth:!0,stencil:!1,alpha:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!1})},{name:"minimal",getOpts:()=>({canvas:e})}];let i=null;for(let s=0;s<t.length;s++){const r=t[s];if(s>0){const o=e.cloneNode(!1);e.parentNode?.replaceChild(o,e),e=o}try{const o=new Wd(r.getOpts());return e.addEventListener("webglcontextlost",c=>{c.preventDefault(),console.warn("[WebGL] Context lost; prevented default"),e.dispatchEvent(new Event("fieldworkgraphicslost"))},!1),{renderer:o,canvas:e}}catch(o){i=o,console.warn(`[WebGL] Fallback attempt ${s+1} (${r.name}) failed:`,o)}}throw i||new Error("Error creating WebGL context.")}function BM(n,e,t="Coordinates",i=""){const s=n*Math.PI/180,r=111132.92-559.82*Math.cos(2*s)+1.175*Math.cos(4*s),o=111412.84*Math.cos(s)-93.5*Math.cos(3*s);return{centerLat:n,centerLon:e,mPerDegLat:r,mPerDegLon:o,name:t,street:i}}function TE(n,e,t){const i=Math.pow(2,t),r=Math.max(-85.0511,Math.min(85.0511,n))*Math.PI/180,o=Math.max(0,Math.min(i-1,Math.floor((e+180)/360*i))),c=Math.max(0,Math.min(i-1,Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*i)));return[o,c]}function Rc(n,e,t,i,s,r=4096){const o=Math.pow(2,n),c=(e+i/r)/o*360-180;return[Math.atan(Math.sinh(Math.PI*(1-2*(t+s/r)/o)))*180/Math.PI,c]}const Cc=new TextDecoder;function pt(n,e){let t=0,i=0;for(;e.i<n.length;){const s=n[e.i++];if(t+=(s&127)*Math.pow(2,i),(s&128)===0)return t;i+=7}return t}function No(n,e,t){if(t===0)pt(n,e);else if(t===1)e.i+=8;else if(t===2){const i=pt(n,e);e.i+=i}else t===5?e.i+=4:e.i=n.length}function Br(n){return n>>>1^-(n&1)}function zM(n,e,t,i,s,r){let o=0,c=0,a=0;const l=[];let u=null;for(;a<n.length;){const f=n[a++],d=f&7,h=f>>>3;if(d===1)for(let p=0;p<h&&a+1<n.length;p++)o+=Br(n[a++]),c+=Br(n[a++]),u&&u.length>0&&l.push(u),u=[[o,c]];else if(d===2){u||(u=[]);for(let p=0;p<h&&a+1<n.length;p++)o+=Br(n[a++]),c+=Br(n[a++]),u.push([o,c])}else if(d===7&&u&&u.length>=3){const p=u[0],v=u[u.length-1];(p[0]!==v[0]||p[1]!==v[1])&&u.push([p[0],p[1]])}}if(u&&u.length>0&&l.push(u),e===1){const f=[];for(const d of l)for(const[h,p]of d)f.push(Rc(t,i,s,h,p,r));return f}if(e===2){const f=[];for(const d of l){if(d.length<2)continue;const h=new Array(d.length);for(let p=0;p<d.length;p++)h[p]=Rc(t,i,s,d[p][0],d[p][1],r);f.push(h)}return f}if(e===3){const f=[];let d=null;for(const h of l){if(h.length<3)continue;let p=0;for(let g=0;g<h.length;g++){const y=h[g],x=h[(g+1)%h.length];p+=y[0]*x[1]-x[0]*y[1]}const v=h.length>3&&h[0][0]===h[h.length-1][0]&&h[0][1]===h[h.length-1][1]?h.length-1:h.length,m=new Array(v);for(let g=0;g<v;g++)m[g]=Rc(t,i,s,h[g][0],h[g][1],r);p>=0||!d?(d={outer:m,holes:[]},f.push(d)):d.holes.push(m)}return f}return[]}function RE(n,e,t,i,s){const r=n instanceof Uint8Array?n:new Uint8Array(n),o=new DataView(r.buffer,r.byteOffset,r.byteLength),c={},a={i:0};for(;a.i<r.length;){const l=pt(r,a),u=l>>>3,f=l&7;if(u===3&&f===2){const d=pt(r,a),h=a.i+d;let p="",v=4096;const m=[],g=[],y=[];for(;a.i<h;){const M=pt(r,a),w=M>>>3,_=M&7;if(w===1&&_===2){const S=pt(r,a);if(p=Cc.decode(r.subarray(a.i,a.i+S)),a.i+=S,p&&!s.has(p)){a.i=h;break}}else if(w===2&&_===2){const S=pt(r,a);y.push(a.i,a.i+S),a.i+=S}else if(w===3&&_===2){const S=pt(r,a);m.push(Cc.decode(r.subarray(a.i,a.i+S))),a.i+=S}else if(w===4&&_===2){const S=pt(r,a),E=a.i+S;let C=null;for(;a.i<E;){const b=pt(r,a),A=b>>>3,D=b&7;if(A===1&&D===2){const P=pt(r,a);C=Cc.decode(r.subarray(a.i,a.i+P)),a.i+=P}else A===2&&D===5?(C=o.getFloat32(a.i,!0),a.i+=4):A===3&&D===1?(C=o.getFloat64(a.i,!0),a.i+=8):(A===4||A===5)&&D===0?C=pt(r,a):A===6&&D===0?C=Br(pt(r,a)):A===7&&D===0?C=!!pt(r,a):No(r,a,D)}g.push(C)}else w===5&&_===0?v=pt(r,a):No(r,a,_)}if(!s.has(p)){a.i=h;continue}const x=[];for(let M=0;M<y.length;M+=2){const w={i:y[M]},_=y[M+1];let S=(M>>>1)+1,E=0;const C={},b=[];for(;w.i<_;){const A=pt(r,w),D=A>>>3,P=A&7;if(D===1&&P===0)S=pt(r,w);else if(D===2&&P===2){const T=pt(r,w),L=w.i+T;for(;w.i<L;){const R=pt(r,w),I=pt(r,w);R<m.length&&I<g.length&&(C[m[R]]=g[I])}}else if(D===3&&P===0)E=pt(r,w);else if(D===4&&P===2){const T=pt(r,w),L=w.i+T;for(;w.i<L;)b.push(pt(r,w))}else D===4&&P===0?b.push(pt(r,w)):No(r,w,P)}if(E>0&&b.length>0){const A=zM(b,E,e,t,i,v);x.push({id:S,type:E,tags:C,geom:A})}}c[p]=x}else No(r,a,f)}return c}function La(n){return n>=-180&&n<180?n:((n+180)%360+360)%360-180}function Da(n,e){return!Number.isFinite(n)||!Number.isFinite(e)||e<-180||e>180?!1:n>=17&&n<=73&&e<=-59||n>=49&&n<=57&&e>=170||n>=12&&n<=22&&e>=143&&e<=147||n>=-16&&n<=-10&&e>=-172&&e<=-168}const CE=(n,e,t)=>[La(e-t.centerLon)*t.mPerDegLon,(t.centerLat-n)*t.mPerDegLat],xr=(n,e,t)=>[t.centerLat-e/t.mPerDegLat,t.centerLon+n/t.mPerDegLon];function PE([n,e,t,i],s){const[r,o]=xr(n,e,s),[c,a]=xr(t,i,s);return[o,c,a,r]}async function GM(n,e){const t=n.trim(),i=t.match(/^\s*([-+]?\d+(?:\.\d+)?)\s*[,;\s]\s*([-+]?\d+(?:\.\d+)?)\s*$/);if(i){const[l,u]=i.slice(1).map(Number);if(Da(l,u))return[{lat:l,lon:u,name:`${l.toFixed(5)}, ${u.toFixed(5)}`}];throw new Error("Enter latitude and longitude within the U.S.")}const s=encodeURIComponent(t),r=t.match(/^([0-9]+[A-Za-z]?)\s/)?.[1]?.toLowerCase();let o=[],c=!1;const a=[[`https://photon.komoot.io/api/?q=${s}&limit=5&countrycode=US`,l=>(l.features??[]).map(({geometry:u,properties:f})=>({lon:u.coordinates[0],lat:u.coordinates[1],houseNumber:f.housenumber,name:[f.street?[f.housenumber,f.street].filter(Boolean).join(" "):f.name,f.city??f.county,f.state].filter(Boolean).join(", ")}))],[`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=us&limit=5&q=${s}`,l=>l.map(u=>({lat:+u.lat,lon:+u.lon,name:u.display_name,houseNumber:u.address?.house_number}))]];for(const[l,u]of a)try{const f=await fetch(l,{signal:AbortSignal.any([e,AbortSignal.timeout(5200)])});if(f.ok){const d=u(await f.json()).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon));if(c=!0,!r&&d.length)return d;const h=d.filter(p=>String(p.houseNumber??"").toLowerCase()===r);if(h.length)return h;o.length||(o=d.map(p=>({...p,approximate:!0})))}}catch(f){if(e.aborted)throw f}if(!c)throw new Error("Address lookup is temporarily unavailable. Try coordinates.");return o}function Ve(n,e,t){const{bounds:[i,s,r,o],heights:c,side:a}=n,l=Math.max(0,Math.min(a-1,(e-i)/(r-i)*(a-1))),u=Math.max(0,Math.min(a-1,(t-s)/(o-s)*(a-1))),f=Math.min(a-2,Math.floor(l)),d=Math.min(a-2,Math.floor(u)),h=l-f,p=u-d,v=d*a+f,m=c[v],g=c[v+1],y=c[v+a],x=c[v+a+1];return h+p<=1?m+h*(g-m)+p*(y-m):x+(1-h)*(y-x)+(1-p)*(g-x)}function Qh(n,e,t){let i=!1;for(let s=0,r=t.length-1;s<t.length;r=s++){const[o,c]=t[s],[a,l]=t[r];c>e!=l>e&&n<(a-o)*(e-c)/(l-c)+o&&(i=!i)}return i}const et=(n,e,t)=>Qh(n,e,t.outer)&&!t.holes.some(i=>Qh(n,e,i));function kt(n){const e=[1/0,1/0,-1/0,-1/0];for(const[t,i]of n)e[0]=Math.min(e[0],t),e[1]=Math.min(e[1],i),e[2]=Math.max(e[2],t),e[3]=Math.max(e[3],i);return e}const Ne=(n,e,t=0)=>n[0]<e[2]+t&&n[1]<e[3]+t&&n[2]>e[0]-t&&n[3]>e[1]-t,We=(n,e,t)=>e>=n[0]&&t>=n[1]&&e<n[2]&&t<n[3],fn=512,ir=fn/2,ml=(n,e)=>[n*fn-ir,e*fn-ir,n*fn+ir,e*fn+ir],Hn=(n,e)=>[Math.floor((n+ir)/fn),Math.floor((e+ir)/fn)],Wn=(n,e)=>`${n},${e}`,ef=3,HM=6,tf=4500;function VM(n,e,[t,i,s,r]){return Math.hypot(Math.max(t-n,0,n-s),Math.max(i-e,0,e-r))}class WM{constructor(e,t,i){this.worker=e,this.origin=t,this.callbacks=i,this.chunks=new Map,this.pending=new Map,this.revision=0,this.sequence=0,this.worker.onmessage=({data:s})=>this.receive(s),this.worker.onerror=s=>i.error(s.message||"Data worker stopped")}reset(e){for(const t of this.chunks.values())this.callbacks.drop(t);this.chunks.clear(),this.pending.clear(),this.origin=e,this.revision++,this.worker.postMessage({type:"reset"}),this.focus=null,this.lead=null,this.leadUntil=0}update(e,t,{vx:i=0,vz:s=0,forwardX:r=0,forwardZ:o=-1,priority:c=[],now:a=0}={}){const[l,u]=Hn(e,t),f=Wn(l,u),[d,h,p,v]=ml(l,u),m=Math.abs(i)<1?1/0:((i<0?d:p)-e)/i,g=Math.abs(s)<1?1/0:((s<0?h:v)-t)/s,y=Math.min(m,g);y<=HM?(this.lead=[m<=y+1.2?Math.sign(i):0,g<=y+1.2?Math.sign(s):0],this.leadUntil=a+2e3):(this.focus!==f||a>this.leadUntil||this.lead&&i*this.lead[0]+s*this.lead[1]<-1)&&(this.lead=null),this.focus=f,this.position=[e,t],this.forward=[r,o],this.priority=c,this.now=a;const x=new Map;for(let _=-1;_<=1;_++)for(let S=-1;S<=1;S++)x.set(Wn(l+S,u+_),[l+S,u+_]);this.nearby=x;const M=new Map(x);if(this.lead){const[_,S]=this.lead,E=[];for(let D=-1;D<=1;D++)for(let P=-1;P<=1;P++){const T=l+_+P,L=u+S+D,R=Wn(T,L);x.has(R)||E.push({cx:T,cz:L,key:R})}const C=(l+_)*fn,b=(u+S)*fn,A=({cx:D,cz:P})=>{const T=D*fn-C,L=P*fn-b;return Math.hypot(T,L)-.26*(T*_+L*S)};E.sort((D,P)=>A(D)-A(P));for(const{key:D,cx:P,cz:T}of E.slice(0,3))M.set(D,[P,T])}const w=[];for(const _ of this.chunks.values())if(M.has(_.key))_.keepUntil=a+tf;else if(_.keepUntil>a&&_.complete&&(_.aerialApplied||_.aerial==="unavailable")){const S=VM(e,t,_.bounds);S<=760&&w.push({item:_,distance:S})}w.sort((_,S)=>_.distance-S.distance);for(const{item:_}of w.slice(0,3))M.set(_.key,[_.cx,_.cz]);for(const[_,S]of this.chunks)S.prefetch&&x.has(_)&&(S.prefetch=!1,this.worker.postMessage({type:"refine",id:S.id}));this.wanted=M;for(const[_,S]of this.chunks)M.has(_)||(this.callbacks.drop(S),this.chunks.delete(_),this.pending.delete(S.id),this.worker.postMessage({type:"cancel",id:S.id}));this.fill()}fill(){if(this.focus==null||this.pending.size>=ef)return;const[e,t]=this.position,[i,s]=this.forward,r=[];for(const[o,[c,a]]of this.wanted){if(this.chunks.has(o))continue;const l=c*fn-e,u=a*fn-t,f=this.priority.indexOf(o),d=!this.nearby.has(o),h=o===this.focus?-1e4:f>=0?-9e3+f:Math.hypot(l,u)-(l*i+u*s)*.32+(d?350:0);r.push({cx:c,cz:a,key:o,distance:h,prefetch:d})}r.sort((o,c)=>o.distance-c.distance);for(const o of r.slice(0,ef-this.pending.size))o.id=`${this.revision}:${o.key}:${++this.sequence}`,o.bounds=ml(o.cx,o.cz),o.keepUntil=this.now+tf,this.pending.set(o.id,o),this.chunks.set(o.key,o),this.worker.postMessage({type:"load",id:o.id,bounds:o.bounds,origin:this.origin,prefetch:o.prefetch})}receive(e){if(e.type==="bytes"){e.revision===this.revision&&this.callbacks.bytes(e);return}if(!e.id.startsWith(`${this.revision}:`))return;const t=this.chunks.get(e.id.split(":")[1]);t?.id===e.id&&(e.type==="base"||e.type==="failed"?(this.pending.delete(t.id),this.callbacks[e.type==="base"?"base":"error"](e,t),this.fill()):this.callbacks[e.type]?.(e,t))}}const nf=n=>[...n.querySelectorAll("button, input, a[href], summary")].filter(e=>!e.disabled&&!e.closest("[hidden]"));function XM(n,e){const t=document.getElementById("menu"),i=document.getElementById("flight-menu-button"),s=[...t.querySelectorAll("[data-tab]")];let r=0;function o(h,p=!0){r=(h+s.length)%s.length,s.forEach((v,m)=>{const g=m===r;v.setAttribute("aria-selected",String(g)),v.tabIndex=g?0:-1,document.getElementById(v.getAttribute("aria-controls")).hidden=!g}),p&&s[r].focus()}function c(h){h&&o(s.findIndex(p=>p.dataset.tab===h),!1),t.open||(t.showModal(),i.setAttribute("aria-expanded","true"),e()),s[r].focus()}function a(){if(!t.open)return;t.close(),i.setAttribute("aria-expanded","false"),e();const h=document.getElementById("world-gate");h.hidden?n.focus({preventScroll:!0}):h.querySelector("button:not([hidden])")?.focus({preventScroll:!0})}t.addEventListener("cancel",h=>{h.preventDefault(),a()}),i.addEventListener("click",()=>c()),document.getElementById("close-menu").addEventListener("click",a),document.getElementById("gate-location").addEventListener("click",()=>c("location")),t.addEventListener("click",h=>{if(h.target!==t)return;const p=t.getBoundingClientRect();(h.clientX<p.left||h.clientX>p.right||h.clientY<p.top||h.clientY>p.bottom)&&a()}),s.forEach((h,p)=>{h.addEventListener("click",()=>o(p)),h.addEventListener("keydown",v=>{["ArrowLeft","ArrowRight","Home","End"].includes(v.key)&&(v.preventDefault(),v.key==="Home"?o(0):v.key==="End"?o(s.length-1):o(p+(v.key==="ArrowRight"?1:-1)))})});const l=document.getElementById("fullscreen");l.hidden=!document.fullscreenEnabled,l.addEventListener("click",async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.getElementById("app").requestFullscreen()}catch{l.textContent="Fullscreen unavailable"}}),document.addEventListener("fullscreenchange",()=>{l.textContent=document.fullscreenElement?"Exit fullscreen":"Enter fullscreen"});function u(){t.open?a():c()}function f(h){h&&(document.querySelector("[data-controller-focus]")?.removeAttribute("data-controller-focus"),h.dataset.controllerFocus="true",h.focus())}function d(h,p){if(h.menuPressed)return u(),!0;if(t.open&&h.backPressed)return a(),!0;if(!t.open&&p.hidden)return!1;const v=t.open?document.getElementById(s[r].getAttribute("aria-controls")):p,m=document.activeElement;if(h.navigateX&&m?.type==="range"&&v.contains(m)?(h.navigateX>0?m.stepUp():m.stepDown(),m.dispatchEvent(new Event("input",{bubbles:!0}))):h.navigateX&&t.open&&(o(r+h.navigateX,!1),f(s[r])),h.navigateY||h.navigateX&&!t.open){const g=t.open?[s[r],...nf(v),document.getElementById("close-menu")]:nf(v),y=g.indexOf(m),x=h.navigateY||h.navigateX,M=y<0?x>0?0:g.length-1:(y+x+g.length)%g.length;f(g[M])}return h.confirmPressed&&(v.contains(m)||t.open&&t.contains(m))&&m.click(),!0}return{get opened(){return t.open},open:c,close:a,toggle:u,handlePad:d}}const qM=2.6,Tn={confirm:0,back:1,sprint:4,descend:6,ascend:7,menu:9,up:12,down:13,left:14,right:15},$M=Object.freeze({connected:!1,moveX:0,moveZ:0,vertical:0,lookX:0,lookY:0,sprint:!1,menuPressed:!1,confirmPressed:!1,backPressed:!1,navigateX:0,navigateY:0}),YM=.16,jM=.19,sf=.05;function rf(n=0,e=0,t,i=1){const s=Math.hypot(n,e);if(!Number.isFinite(s)||s<=t)return[0,0];const o=((Math.min(s,1)-t)/(1-t))**i/s;return[n*o,e*o]}function of(n){const e=Math.min(1,Math.max(0,n?.value??+(n?.pressed===!0)));return Math.max(0,(e-sf)/(1-sf))}function ZM(n){return n?.pressed===!0||n?.value>=.55}function KM(n=()=>globalThis.navigator?.getGamepads?.()){let e=null,t=null,i=0;return{read(){let s;try{s=n()}catch{}const r=Array.from(s??[]).filter(m=>m?.connected&&m.mapping==="standard"),o=r.find(m=>m.index===e&&m.id===t)??r[0];if(!o)return e=null,t=null,i=0,$M;(o.index!==e||o.id!==t)&&(i=0),e=o.index,t=o.id;const{axes:c,buttons:a}=o,[l,u]=rf(c?.[0],c?.[1],YM),[f,d]=rf(c?.[2],c?.[3],jM,1.6);let h=0;for(const m of Object.values(Tn))ZM(a?.[m])&&(h|=1<<m);const p=h&~i;i=h;const v=m=>(p&1<<m)!==0;return{connected:!0,moveX:l,moveZ:u,vertical:of(a?.[Tn.ascend])-of(a?.[Tn.descend]),lookX:f,lookY:d,sprint:(h&1<<Tn.sprint)!==0,menuPressed:v(Tn.menu),confirmPressed:v(Tn.confirm),backPressed:v(Tn.back),navigateX:Number(v(Tn.right))-Number(v(Tn.left)),navigateY:Number(v(Tn.down))-Number(v(Tn.up))}}}}const af=47e3,JM=12500;function QM(n,e){const[t,...i]=n;if(!t?.complete)return t?.failed||e>=af?"failed":"building";const s=i.every(u=>u?.complete||u?.failed),r=n.every(u=>u?.failed||u?.complete&&(u.aerial==="unavailable"||u.aerial==="interpreted"&&u.aerialApplied)),o=e-t.baseReadyMs,c=e>=af||o>=JM;if((!s||!r)&&!c)return"building";const a=n.some(u=>u?.refinementBuilt&&!u.terrainWithheld)?"ready":r?n.some(u=>u?.aerial==="interpreted")?"no-features":"no-imagery":"delayed";return t.terrain&&t.terrain.missing===t.terrain.heights.length?`flat-${a}`:a}function ey(n,e){const t=e>0?Math.min(e,n.left??1/0):Math.max(e,-(n.right??1/0));return[n.x-n.dz*t,n.z+n.dx*t]}const ty=.5;function ny(n,e){const t=n.length,i=[n[0]];for(let s=1;s<t-1;s++){const r=n[s],o=n[s-1],c=n[s+1],a=Math.hypot(r[0]-o[0],r[1]-o[1]),l=Math.hypot(c[0]-r[0],c[1]-r[1]);if(a<1e-6||l<1e-6)continue;const u=[(r[0]-o[0])/a,(r[1]-o[1])/a],f=[(c[0]-r[0])/l,(c[1]-r[1])/l],d=u[0]*f[1]-u[1]*f[0],h=Math.atan2(Math.abs(d),u[0]*f[0]+u[1]*f[1]);if(h<.001||e<=0){i.push(r);continue}const p=Math.min(s===1?a*.6:a/2,s===t-2?l*.6:l/2),v=Math.min(e*Math.tan(h/2),p*.999),m=v/Math.tan(h/2),g=d>0?1:-1,y=-u[1]*g,x=u[0]*g,M=r[0]-u[0]*v,w=r[1]-u[1]*v,_=M+y*m,S=w+x*m,E=Math.atan2(w-S,M-_),C=Math.max(2,Math.ceil(m*h/ty));for(let b=0;b<=C;b++){const A=E+g*h*(b/C);i.push([_+Math.cos(A)*m,S+Math.sin(A)*m])}}return i.push(n[t-1]),i}const ep=n=>n.walk&&n.paved&&!n.bridge&&!/^(steps|bridleway)$/.test(n.kind),nu=n=>!n.walk&&n.paved&&!n.bridge,_r=n=>/concrete|paving_stones/.test(n.surface??"")||!!(n.sidewalk&&/^(paved|)$/.test(n.surface??"")),gl=n=>Math.min(.37,.16+n.width*.021),ur={whiteLanes:32768,doubleYellow:65536},tp=n=>n.paved&&!n.walk&&!n.oneway&&n.width>=6.4&&/^(primary|secondary|tertiary)$/.test(n.kind),iu=n=>!n.walk&&n.paved&&!n.bridge&&n.stations.length>=4&&(/^(motorway|trunk|primary|secondary|tertiary)$/.test(n.kind)&&n.width>=7.5||(n.lanes??0)>=2&&!/^(service|driveway)$|_link$/.test(n.kind));function mi(n){return nu(n)?.13:ep(n)?.087:n.walk?.16:.265}function np(n,e){const t=n[e],i=n[Math.max(0,e-1)],s=n[Math.min(n.length-1,e+1)],[r,o,c,a]=[t[0]-i[0],t[1]-i[1],s[0]-t[0],s[1]-t[1]],l=Math.hypot(r,o),u=Math.hypot(c,a),f=(l?-o/l:0)+(u?-a/u:0),d=(l?r/l:0)+(u?c/u:0),h=Math.hypot(f,d)||1,p=f/h,v=d/h,m=l&&u?Math.min(1.45,1/Math.max(.15,(-o*p+r*v)/l)):1;return[p,v,m]}function ci(n,e,t){const i=e===0?n.endJoins?.[0]:e===n.stations.length-1?n.endJoins?.[1]:null;if(i)return{...i,left:i.half,right:i.half};const[s,r]=n.stations[e],[o,c,a]=np(n.stations,e),[l,u]=t?.[e]??[n.width*.5,n.width*.5];return{x:s,z:r,nx:o,nz:c,miter:a,left:l,right:u,fold:n.folds?.[e]}}function Hi({x:n,z:e,nx:t,nz:i,miter:s,fold:r},o){return ey({x:n,z:e,dx:i,dz:-t,...r},o*s)}function iy(n,e){const t=new Set,i=new Set;for(const s of n){for(const r of s.endJoins??[])r&&We(e,r.x,r.z)&&t.add(`${r.x},${r.z}`);if(tp(s))for(const[r]of s.junctionClearance??[]){const[o,c]=s.stations[r];We(e,o,c)&&i.add(`${Math.round(o*20)},${Math.round(c*20)}`)}}return{joins:t.size,junctions:i.size}}const cf=new Map;function ip(n){const e=cf.get(n);if(e)return e;const t=n-1,i=[],s=[],r=(a,l,u)=>{const f=l*n+a,d=f+u,h=f+u*n,p=h+u;i.push(f,h,d,d,h,p)};for(const a of[1,2,4]){if(a>1&&(t%a||t<4*a))continue;const l=i.length,u=a===1?0:a;for(let f=u;f<t-u;f+=a)for(let d=u;d<t-u;d+=a)r(d,f,a);if(u){const f=[(d,h)=>[d,h],(d,h)=>[t-h,d],(d,h)=>[t-d,t-h],(d,h)=>[h,t-d]];for(const d of f){const h=(p,v)=>{const[m,g]=d(p,v);return g*n+m};for(let p=a;p<t-a;p+=a){const v=h(p,a),m=h(p+a,a),g=p===a?0:p,y=p+a===t-a?t:p+a;for(let x=g;x<y;x++)i.push(v,h(x+1,0),h(x,0));i.push(v,m,h(y,0))}}}s.push({start:l,count:i.length-l})}const o=n*n>65535?Uint32Array:Uint16Array,c={indices:new o(i),ranges:s};return cf.set(n,c),c}function sy(n,e){const{bounds:[t,i,s,r],side:o}=n,c=o-1,a=(s-t)/c,l=(r-i)/c,u=new Uint8Array(c*c);function f([h,p,v,m],g,y){const x=Math.max(0,Math.floor((h-t-g)/a)),M=Math.min(c-1,Math.floor((v-t+g)/a)),w=Math.max(0,Math.floor((p-i-g)/l)),_=Math.min(c-1,Math.floor((m-i+g)/l));for(let S=w;S<=_;S++)for(let E=x;E<=M;E++){const C=S*c+E;u[C]=Math.max(u[C],y)}}function d(h,p,v){if(h?.length)for(let m=1;m<h.length;m++){const[g,y]=h[m-1],[x,M]=h[m];f([Math.min(g,x),Math.min(y,M),Math.max(g,x),Math.max(y,M)],p,v)}}for(const h of e.buildings??[])!h.towerReplacement&&!(h.minHeight>.2)&&f(h.box,1,1);for(const h of[...e.parking??[],...e.courts??[],...e.landmarks??[]])if(h.profile==="deck"||h.profile==="barrier"){const p=h.points??(h.outer&&[...h.outer,h.outer[0]]);p&&d(p,Math.max(1.5,(h.width??2.5)*.5),2)}else h.outer?f(h.box,.75,2):h.point&&f(h.box,1.25,1);for(const h of e.roads??[])h.bridge||d(h.stations??h.points,(h.width??5)*.5+3.5,2);for(const h of e.water??[])for(const p of[h.outer,...h.holes??[]])d([...p,p[0]],3,2);for(const h of e.naturalGround??[])for(const p of[h.outer,...h.holes??[]])d([...p,p[0]],1,3);return u}function lf(n,e,t){const{side:i,heights:s}=n,r=i-1,o=new Int32Array(r*r),c=[],a=[t===2?.3:.72,.28,.035];function l(p,v,m){const g=s[v*i+p],y=s[v*i+p+m],x=s[(v+m)*i+p],M=s[(v+m)*i+p+m],w=(y-g+M-x)/(2*m),_=(x-g+M-y)/(2*m);let S=0,E=0,C=0;for(let A=v;A<v+m;A++)for(let D=p;D<p+m;D++)C=Math.max(C,e[A*r+D]);if(C===3)return!1;const b=a[C];for(let A=0;A<=m;A++)for(let D=0;D<=m;D++){const P=s[(v+A)*i+p+D]-(g+w*D+_*A);if(S=Math.min(S,P),E=Math.max(E,P),E-S>b)return!1}return!0}function u(p,v,m){if(m>1&&!l(p,v,m)){const y=m/2;u(p,v,y),u(p+y,v,y),u(p,v+y,y),u(p+y,v+y,y);return}const g=c.length;c.push({x:p,z:v,size:m});for(let y=v;y<v+m;y++)o.fill(g,y*r+p,y*r+p+m)}for(let p=0;p<r;p+=t)for(let v=0;v<r;v+=t)u(v,p,t);const f=[],d=(p,v)=>v*i+p,h=(p,v)=>o[v*r+p];for(const{x:p,z:v,size:m}of c){const g=d(p,v),y=d(p+m,v),x=d(p,v+m),M=d(p+m,v+m);if(m===1){f.push(g,x,y,y,x,M);continue}const w=[g];for(let _=1;_<m;_++)(!p||h(p-1,v+_-1)!==h(p-1,v+_))&&w.push(d(p,v+_));w.push(x);for(let _=1;_<m;_++)(v+m===r||h(p+_-1,v+m)!==h(p+_,v+m))&&w.push(d(p+_,v+m));w.push(M);for(let _=m-1;_>0;_--)(p+m===r||h(p+m,v+_-1)!==h(p+m,v+_))&&w.push(d(p+m,v+_));w.push(y);for(let _=m-1;_>0;_--)(!v||h(p+_-1,v-1)!==h(p+_,v-1))&&w.push(d(p+_,v));if(w.length===4)f.push(g,x,y,y,x,M);else{const _=d(p+m/2,v+m/2);for(let S=0;S<w.length;S++)f.push(_,w[S],w[(S+1)%w.length])}}return f}function ry(n,e={}){const{side:t}=n,i=t-1,s=ip(t),[r]=s.ranges;if(i<16||i%4)return{indices:s.indices.slice(0,r.count),ranges:[r]};const o=sy(n,e),c=[s.indices.subarray(0,r.count),lf(n,o,2),lf(n,o,4)],a=t*t>65535?Uint32Array:Uint16Array,l=[],u=[];let f=0;for(const h of c){const p=l.at(-1);if(p&&h.length>=p.count*.94){l.push(p);continue}const v={start:f,count:h.length};u.push({band:h,range:v}),l.push(v),f+=h.length}const d=new a(f);for(const{band:h,range:p}of u)d.set(h,p.start);return{indices:d,ranges:l}}function vl(n,e,t){const i=n.userData.terrainDetail;if(!i||i.ranges.length===1)return;const s=200*t+(i.level===0?28:0),r=395*t+(i.level===1?36:0),o=e<s?0:e<r?1:i.ranges.length-1;if(o===i.level)return;i.level=o;const{start:c,count:a}=i.ranges[o];n.geometry.setDrawRange(c,a)}const uf=([n,e])=>new De(n,e);function ki(n){const e=n.outer.map(uf),t=n.holes.map(r=>r.map(uf)),i=Ql.triangulateShape(e,t),s=[...e,...t.flat()];return i.map(r=>r.map(o=>[s[o].x,s[o].y]))}function ro(n,e){let t=n;for(const[i,s,r]of[[0,e[0],1],[0,e[2],-1],[1,e[1],1],[1,e[3],-1]]){if(!t.length)break;const o=[];let c=t.at(-1),a=(c[i]-s)*r;for(const l of t){const u=(l[i]-s)*r;if(a>=0!=u>=0){const f=a/(a-u),d=c.map((h,p)=>h+(l[p]-h)*f);d[i]=s,o.push(d)}u>=0&&o.push(l),c=l,a=u}t=o}return t}function hi(n,e,t){let i=0,s=1;for(const[r,o,c]of[[0,t[0],t[2]],[1,t[1],t[3]]]){const a=e[r]-n[r];if(Math.abs(a)<1e-6){if(n[r]<o||n[r]>=c)return null;continue}const l=(o-n[r])/a,u=(c-n[r])/a;i=Math.max(i,Math.min(l,u)),s=Math.min(s,Math.max(l,u))}return i<s?[i,s]:null}const Bs=24,hf=(n,e)=>`${n}:${e}`,ff=Object.freeze([]);function Pt(n){const e=new Map;function t([i,s,r,o],c,a){const l=Math.floor(Math.max(i-c,n[0])/Bs),u=Math.floor(Math.min(r+c,n[2])/Bs),f=Math.floor(Math.max(s-c,n[1])/Bs),d=Math.floor(Math.min(o+c,n[3])/Bs);for(let h=f;h<=d;h++)for(let p=l;p<=u;p++)a(hf(p,h))}return{add(i,s,r=0){t(s,r,o=>{const c=e.get(o);c?c.push(i):e.set(o,[i])})},at(i,s){return e.get(hf(Math.floor(i/Bs),Math.floor(s/Bs)))??ff},over(i){const s=new Set;return t(i,0,r=>{for(const o of e.get(r)??ff)s.add(o)}),s}}}const df=new Set(["lake","pond","reservoir","basin","lagoon","swimming_pool"]),oy=96,sp=n=>df.has(n.kind)||df.has(n.subtype);function rp(n,e,t){const[i,s,r,o]=e.bounds,c=Math.max(n.box[0],i),a=Math.min(n.box[2],r),l=Math.max(n.box[1],s),u=Math.min(n.box[3],o);if(c>=a||l>=u)return null;const f=[];for(let g=0;g<10;g++)for(let y=0;y<10;y++){const x=c+g*(a-c)/9,M=l+y*(u-l)/9;if(!et(x,M,n))continue;const w=t(x,M);Number.isFinite(w)&&f.push(w)}if(!f.length)return null;f.sort((g,y)=>g-y);const d=g=>f[Math.floor(f.length*g)],h=d(.28),p=d(.55),v=d(.85);return{level:(sp(n)&&f.length>=18&&p-h>.2&&p-h<=.65&&v-p<=.15?p:h)+.32,samples:f.length}}const op=n=>(e,t)=>Ve(n,e,t),ay=(n,e,t=op(e))=>rp(n,e,t)?.level??null;function cy(n){const{id:e,source:t}=n;return!t||!sp(n)||!(typeof e=="string"&&e.length>0)&&!(Number.isSafeInteger(e)&&e>0)?null:`${t}/${e}`}class ly{constructor(){this.levels=new Map}reset(){this.levels.clear()}plan(e,t){const i=new Map,s=op(t),r=t.missing!==t.heights.length,o=!t.missing;for(const c of e){const a=rp(c,t,s);if(!a)continue;const l=r?cy(c):null;let u=l&&this.levels.get(l);!u&&l&&o&&a.samples>=8&&(u={level:a.level,basis:"shared terrain estimate",key:l}),u&&(this.levels.delete(l),this.levels.size>=oy&&this.levels.delete(this.levels.keys().next().value),this.levels.set(l,u)),i.set(c,u??{level:a.level,basis:r?"local terrain estimate":"flat fallback"})}return i}}const pf={ocean:0,sea:0,lake:1,reservoir:1,lagoon:1,pond:2,basin:2,swimming_pool:2,river:3,canal:3,stream:5},hr=1e-7,zr=(n,e,t)=>[n[0]+(e[0]-n[0])*t,n[1]+(e[1]-n[1])*t],sr=(n,e,t,i)=>n*i-e*t,ap=(n,e)=>Math.hypot(n[0]-e[0],n[1]-e[1])<hr,Pc=(n,e)=>[Math.min(n[0],e[0]),Math.min(n[1],e[1]),Math.max(n[0],e[0]),Math.max(n[1],e[1])];function uy({p:n},{p:e}){const t=i=>pf[i.kind]??pf[i.subtype]??4;return t(n)-t(e)||+(e.source==="Overture")-+(n.source==="Overture")||String(n.id??"").localeCompare(String(e.id??""))||n.box[0]-e.box[0]||n.box[1]-e.box[1]||n.box[2]-e.box[2]||n.box[3]-e.box[3]}function cp(n,e,t,i=(s,r)=>Ve(e,s,r)){return n.map(s=>({p:s,level:t?t.get(s)?.level:ay(s,e,i)})).filter(({level:s})=>Number.isFinite(s)).sort(uy)}const eo=(n,e,t)=>n.find(({p:i})=>We(i.box,e,t)&&et(e,t,i));function lp(n){if(n.length<3)return 0;const[e,t]=n[0];let i=0;for(let s=1;s<n.length-1;s++){const[r,o]=n[s],[c,a]=n[s+1];i+=sr(r-e,o-t,c-e,a-t)}return i}function xl(n){const e=n.filter((i,s)=>!ap(i,n[(s+n.length-1)%n.length]));if(e.length<3)return[];const t=lp(e);return Math.abs(t)<hr?[]:t<0?e.reverse():e}function hy(n,e){const t=e[0]-n[0],i=e[1]-n[1],s=Math.hypot(t,i);return r=>{const o=sr(t,i,r[0]-n[0],r[1]-n[1])/s;return Math.abs(o)<hr?0:o}}function up(n){return n.map((e,t)=>hy(e,n[(t+1)%n.length]))}function fy(n,e){if(e.axes.some(i=>n.every(s=>i(s)<=0))||up(n).some(i=>e.ring.every(s=>i(s)<=0)))return[n];const t=[];for(const i of e.axes){const s=[],r=[];let o=n.at(-1),c=i(o);for(const l of n){const u=i(l);if(c*u<0){const f=zr(o,l,c/(c-u));s.push(f),r.push(f)}u>=0&&s.push(l),u<=0&&r.push(l),o=l,c=u}const a=xl(r);if(a.length&&t.push(a),n=xl(s),!n.length)break}return t}function dy(n,e){const t=Pt(e),i=[];for(const{p:s,level:r}of n){const o=[],c=i.some(l=>Ne(s.box,l.box));for(const l of ki(s)){if(!Ne(kt(l),e))continue;const u=xl(ro(l,e));if(!u.length)continue;const f=kt(u);let d=[u];for(const h of c?t.over(f):[])if(Ne(f,h.box)&&(d=d.flatMap(p=>fy(p,h)),!d.length))break;o.push(...d)}if(!o.length)continue;const a=[1/0,1/0,-1/0,-1/0];for(const l of o){const u=kt(l);t.add({box:u,ring:l,axes:up(l)},u),a[0]=Math.min(a[0],u[0]),a[1]=Math.min(a[1],u[1]),a[2]=Math.max(a[2],u[2]),a[3]=Math.max(a[3],u[3])}i.push({rings:o,box:a,level:r})}return i}function Ia(n,e,t,i){const s=e[0]-n[0],r=e[1]-n[1],o=i[0]-t[0],c=i[1]-t[1],a=t[0]-n[0],l=t[1]-n[1],u=Math.hypot(s,r);if(u<hr)return[];const f=sr(s,r,o,c);if(Math.abs(f)<hr*u)return Math.abs(sr(s,r,a,l))>hr*u?[]:[(a*s+l*r)/(u*u),((i[0]-n[0])*s+(i[1]-n[1])*r)/(u*u)].filter(p=>p>0&&p<1);const d=sr(a,l,s,r)/f;if(d<0||d>1)return[];const h=sr(a,l,o,c)/f;return h>=0&&h<1?[h]:[]}function py(n,e){const t=[],i=Pt(e),s=Pt(e);for(const o of n){const{p:c}=o;s.add(o,c.box);for(const[a,l]of[c.outer,...c.holes].entries()){const u=Math.sign(lp(l))*(a===0?1:-1);for(let f=0;f<l.length;f++){const d=l[f],h=l[(f+1)%l.length];if(!u||!Ne(Pc(d,h),e,.01))continue;const p=hi(d,h,e);if(!p)continue;const[v,m]=p.map(x=>zr(d,h,x));if(ap(v,m))continue;const g=Pc(v,m),y={a:v,b:m,box:g,body:o,side:u};t.push(y),i.add(y,g,.01)}}}const r=[];for(const o of t){const{a:c,b:a,box:l,body:u,side:f}=o,d=[0,1];for(const m of i.over(l))m.body===u||!Ne(l,m.box,.01)||d.push(...Ia(c,a,m.a,m.b));d.sort((m,g)=>m-g);const h=Math.hypot(a[0]-c[0],a[1]-c[1]),p=(a[1]-c[1])*f/h,v=(c[0]-a[0])*f/h;for(let m=1;m<d.length;m++){const g=(d[m]-d[m-1])*h;if(g<.001)continue;const[y,x]=zr(c,a,(d[m]+d[m-1])*.5),M=Math.min(.01,g*.2),w=p*M,_=v*M;if(eo(s.at(y+w,x+_),y+w,x+_)||eo(s.at(y-w,x-_),y-w,x-_)!==u)continue;const S=zr(c,a,d[m-1]),E=zr(c,a,d[m]);r.push({start:S,end:E,nx:p,nz:v,level:u.level,box:Pc(S,E)})}}return r}function Nn(n,e){if(!n.length)return n;const t=[];let i=n.at(-1),s=e(i);for(const r of n){const o=e(r);if(s>=0!=o>=0){const c=s/(s-o);t.push(i.map((a,l)=>a+(r[l]-a)*c))}o>=0&&t.push(r),i=r,s=o}return t}function _l(n,e,t,i,s,r=0){const[o,c,a]=e,l=(m,g)=>(m[0]-g[0])**2+(m[2]-g[2])**2,u=l(o,c),f=l(c,a),d=l(a,o);if(r===7||Math.max(u,f,d)<=3.24){n.triangle(o,c,a,e.map(([m,,g])=>t(m,g)),null,e.map(([m,,g])=>i(m,g).map(y=>y*s)));return}const h=(m,g)=>m.map((y,x)=>(y+g[x])*.5);let p,v;if(u>=f&&u>=d){const m=h(o,c);p=[o,m,a],v=[m,c,a]}else if(f>=d){const m=h(c,a);p=[o,c,m],v=[o,m,a]}else{const m=h(a,o);p=[o,c,m],v=[m,c,a]}_l(n,p,t,i,s,r+1),_l(n,v,t,i,s,r+1)}function Fo(n,e,t,i,s,r,o,c){if(n.length<3)return;const a=n.map(([p,v,m])=>{const g=e(p,v);return[p,g+(c?c(g,m):m),v]}),l=i?n.map(p=>t.clone().lerp(i,p[3])):null,u=r&&n.map(([p,v])=>r(p,v)),f=o&&n.map(([p,v])=>o(p,v)),[d,h]=n[0];for(let p=1;p<n.length-1;p++){const[v,m]=n[p],[g,y]=n[p+1],x=(m-h)*(g-d)-(v-d)*(y-h);if(Math.abs(x)<1e-8)continue;const M=Math.sign(x);if(typeof t=="function"){_l(s,[a[0],a[p],a[p+1]],t,r,M);continue}s.triangle(a[0],a[p],a[p+1],l?[l[0],l[p],l[p+1]]:t,f&&[f[0],f[p],f[p+1]],u&&[u[0],u[p],u[p+1]].map(w=>w.map(_=>_*M)))}}function Qt(n,e,t,i,s=!i,r=0,o){const{bounds:[c,a,l,u],side:f,heights:d}=n,h=f-1,p=(l-c)/h,v=(u-a)/h,m=(x,M)=>Ve(n,x,M),g=s?(x,M)=>{const w=Math.max(c,x-p*.75),_=Math.min(l,x+p*.75),S=Math.max(a,M-v*.75),E=Math.min(u,M+v*.75),C=(m(_,M)-m(w,M))/(_-w),b=(m(x,E)-m(x,S))/(E-S),A=Math.hypot(C,1,b);return[-C/A,1/A,-b/A]}:null;function y(x,M,w,_){const S=w*f+x,E=d[S],C=d[S+1]-E,b=d[S+f]-E;let A=0,D=0;for(let P=w;P<=_+1;P++)for(let T=x;T<=M+1;T++){const L=E+C*(T-x)+b*(P-w),R=d[P*f+T]-L;if(A=Math.min(A,R),D=Math.max(D,R),D-A>r)return!1}return!0}return(x,M)=>{const w=x.map(L=>L[0]),_=x.map(L=>L[1]),S=Math.min(...w),E=Math.max(...w),C=Math.min(..._),b=Math.max(..._),A=Math.max(0,Math.floor((S-c)/p)),D=Math.min(h-1,Math.floor((E-c)/p)),P=Math.max(0,Math.floor((C-a)/v)),T=Math.min(h-1,Math.floor((b-a)/v));if(!(A>D||P>T)){if(r&&y(A,D,P,T)){const R=S>=c&&E<=l&&C>=a&&b<=u?x:Nn(Nn(Nn(Nn(x,I=>I[0]-c),I=>l-I[0]),I=>I[1]-a),I=>u-I[1]);Fo(R,m,t,i,e,g,M,o);return}if(A===D&&P===T&&S>=c&&E<=l&&C>=a&&b<=u){const L=c+A*p,R=a+P*v;if(x.every(([I,U])=>(I-L)/p+(U-R)/v<=1)||x.every(([I,U])=>(I-L)/p+(U-R)/v>=1)){Fo(x,m,t,i,e,g,M,o);return}}for(let L=P;L<=T;L++)for(let R=A;R<=D;R++){const I=c+R*p,U=a+L*v,N=I+p,B=U+v,V=Nn(Nn(Nn(Nn(x,q=>q[0]-I),q=>N-q[0]),q=>q[1]-U),q=>B-q[1]),G=q=>1-(q[0]-I)/p-(q[1]-U)/v;Fo(Nn(V,G),m,t,i,e,g,M,o),Fo(Nn(V,q=>-G(q)),m,t,i,e,g,M,o)}}}}function hp(n,e,t){return n.stations.map((i,s)=>{const r=ci(n,s,e);return t(r.left,r.right).map(([o,c,a])=>[...Hi(r,o),c,a])})}function my(n,e,t,i,s,r){const o=Qt(t,n,i,s),c=mi(e),a=hp(e,r,(h,p)=>[[-h-.16,.018,.86],[-h,c,.09],[p,c,.09],[p+.16,.018,.86]]);let l=0;const u=e.sidewalk&&_r(e),f=u?()=>[-2,-2]:null,d=u?Qt(t,n,i.clone().multiplyScalar(.54)):null;for(let h=1;h<a.length;h++){const p=a[h-1],v=a[h];for(let _=1;_<v.length;_++)o([p[_-1],v[_-1],v[_],p[_]],_===2?f:null);if(!d)continue;const[m,g]=e.stations[h-1],[y,x]=e.stations[h],M=Math.hypot(y-m,x-g),w=(_,S)=>[p[_][0]+(v[_][0]-p[_][0])*S,p[_][1]+(v[_][1]-p[_][1])*S,c+.004,0];for(let _=Math.ceil((l+.03)/1.52)*1.52;_<l+M-.022;_+=1.52){const S=(_-l-.011)/M,E=(_-l+.011)/M;d([w(1,S),w(1,E),w(2,E),w(2,S)],f)}l+=M}}function gy(n,e,t,i,s,r,o,c=[]){const a=Qt(t,n,i,null,!0,.045),l=Qt(t,n,i,s,!1,.016),u=e.endJoins||e.junctionClearance?.length,f=u&&Qt(t,n,i,null,!0),d=u&&Qt(t,n,i,s,!1),h=mi(e),p=iu(e),v=gl(e),m=!e.curbSides?.includes(-1),g=!e.curbSides?.includes(1),y=hp(e,r,(S,E)=>[[-S-v,.025,.9],[-S,h,0],[E,h,0],[E+v,.025,.9]]),x=/^(service|driveway)$/.test(e.kind)?c:[],M=(S,E)=>x.some(C=>{const b=[S[0],S[3],E[0],E[3]],A=[(S[1][0]+S[2][0]+E[1][0]+E[2][0])*.25,(S[1][1]+S[2][1]+E[1][1]+E[2][1])*.25];return b.push(A),b.every(([D,P])=>We(C.box,D,P)&&et(D,P,C))}),w=[];if(e.junctionClearance?.length){const S=[24];for(let E=1;E<e.stations.length;E++){const[C,b]=e.stations[E-1],[A,D]=e.stations[E];S.push(S.at(-1)+Math.hypot(A-C,D-b))}for(const[E,C]of e.junctionClearance)w.push([S[E]-C,S[E]+C])}let _=24;for(let S=1;S<y.length;S++){const E=y[S-1],C=y[S],[b,A]=e.stations[S-1],[D,P]=e.stations[S],T=Math.hypot(D-b,P-A),L=(D-b)/(T||1),R=(P-A)/(T||1);if(M(E,C)){_+=T;continue}const I=!p&&(o||e.oneway&&e.lanes>=2)&&!w.some(([X,Y])=>_<Y&&_+T>X),U=(X,Y)=>(X-b)*L+(Y-A)*R+_,N=(X,Y)=>(Y-A)*L-(X-b)*R,B=e.oneway&&e.lanes>=2,V=I?B?(X,Y)=>{const Z=N(X,Y),te=r?.[S-1]?.[0]??e.width*.5,K=r?.[S-1]?.[1]??e.width*.5;return[(Z+te)/(te+K)*e.lanes,U(X,Y)+ur.whiteLanes]}:(X,Y)=>[N(X,Y),U(X,Y)+ur.doubleYellow]:null,G=S===1&&e.endJoins?.[0]||S===y.length-1&&e.endJoins?.[1]||w.some(([X,Y])=>_<Y+3.5&&_+T>X-3.5),q=G?f:a,z=G?d:l;q([E[1],C[1],C[2],E[2]],V),m&&z([E[0],C[0],C[1],E[1]]),g&&z([E[2],C[2],C[3],E[3]]),_+=T}}function Vi(n,e,t,i,s){const r=Qt(t,n,i);for(const o of e)r(o.map(([c,a])=>[c,a,s,0]))}const mf=.036,Lc=1.45,fp=2.1,gf=([n,e],t)=>[n,e,t].map(i=>Math.round(i*1e4)).join(":");function vy(n,e){const t=Pt(n);for(const{points:i,radius:s}of e)for(let r=1;r<i.length;r++){const o=i[r-1],c=i[r],a=kt([o,c]);Ne(a,n,s)&&t.add({a:o,b:c,radius:s},a,s)}return t}function xy(n,e,{a:t,b:i,radius:s}){const r=i[0]-t[0],o=i[1]-t[1],c=r*r+o*o;if(c<1e-8)return!1;const a=Math.max(0,Math.min(1,((n-t[0])*r+(e-t[1])*o)/c));return(n-t[0]-a*r)**2+(e-t[1]-a*o)**2<s*s}function _y(n,e,t){const i=Pt(t),s=Pt(t),r=Pt(t);for(const f of e)i.add(f,f.p.box);for(const f of[...n.buildings??[],...n.parking,...n.courts])s.add(f,f.box);const o=n.landmarks??[],c=o.filter(f=>f.profile==="deck"||["seawall","retaining_wall","breakwater"].includes(f.kind));for(const f of c)f.outer&&s.add(f,f.box);for(const f of o)f.kind==="beach"&&r.add(f,f.box),f.kind==="plaza"&&s.add(f,f.box);for(const f of n.woods??[])r.add({...f,kind:"wood"},f.box);for(const f of n.land??[])r.add({...f,kind:"park"},f.box);const a=[...(n.roads??[]).filter(f=>!f.bridge).map(f=>({points:f.stations??f.points,radius:(f.width??4)*.5+.23})),...c.filter(f=>f.points).map(f=>({points:f.points,radius:(f.width??(f.profile==="deck"?2.5:.75))*.5+.23}))],l=vy(t,a),u=(f,d,h)=>We(f.box,d,h)&&et(d,h,f);return{wet:(f,d)=>!!eo(i.at(f,d),f,d),blocked:(f,d)=>s.at(f,d).some(h=>u(h,f,d))||l.at(f,d).some(h=>xy(f,d,h)),cover:(f,d)=>r.at(f,d).find(h=>u(h,f,d))?.kind}}function My(n){const e=new Map;for(const t of n)for(const i of[t.start,t.end]){const s=gf(i,t.level),r=e.get(s);r?r.push(t):e.set(s,[t])}return(t,i)=>{const s=e.get(gf(t,i.level));if(s.length!==2)return[i.nx,i.nz,1];const[r,o]=s,c=r.nx+o.nx,a=r.nz+o.nz,l=Math.hypot(c,a),u=l*.5;return u>.36?[c/l,a/l,Math.min(1.8,1/u)]:[i.nx,i.nz,1]}}function yy({start:n,end:e,nx:t,nz:i},s){const r=Math.hypot(e[0]-n[0],e[1]-n[1]),o=hi(n,e,s);if(!o||r<.035)return[];const c=(e[0]-n[0])/r,a=(e[1]-n[1])/r,l=n[0]*c+n[1]*a,u=[o[0]*r];for(let f=Math.ceil((l+u[0]+.005)/Lc)*Lc-l;f<o[1]*r-.005;f+=Lc)u.push(f);return u.push(o[1]*r),u.map(f=>({point:[n[0]+c*f,n[1]+a*f],direction:[t,i,1],endpoint:f<.001?n:f>r-.001?e:null}))}function by(n,[e,t,i],s){const[r,o]=n,c=l=>[r+e*l,o+t*l];let a=Math.min(fp,1.65*i);for(const l of[.15,.45,1]){const u=a*l,f=c(u);(s.wet(...f)||s.blocked(...f))&&(a=Math.min(a,u*.75))}return{width:a,point:n,rows:[[r,o,1,0],[...c(a*.19),.66,.14],[...c(a*.52),.19,.69],[...c(a),0,1]]}}const Sy={beach:["#887a60","#c6b18a"],wood:["#494b37","#4e5c3b"],park:["#726d53","#607447"],grass:["#71674d","#617748"]};function wy({start:n,end:e},t,i){let s=0,r=1;for(let o=0;o<t.length;o++){const[c,a]=t[o],[l,u]=t[(o+1)%t.length],f=l-c,d=u-a,h=Math.hypot(f,d);if(h<1e-7)continue;const p=([g,y])=>i*(f*(y-a)-d*(g-c))-.001*h,v=p(n),m=p(e);if(v<=0&&m<=0||(v<=0&&(s=Math.max(s,v/(v-m))),m<=0&&(r=Math.min(r,v/(v-m))),s>=r))return!1}return r-s>1e-5}function Ey(n,e,t){let i=!1,s=!1;for(let o=0;o<e.length;o++){const[c,a]=e[o],[l,u]=e[(o+1)%e.length],[f,d]=e[(o+2)%e.length],h=(l-c)*(d-u)-(u-a)*(f-l);i||=h>1e-7,s||=h<-1e-7}if(i===s)return;const r=kt(e);for(const o of t.over(r))if(Ne(o.box,r)&&wy(o,e,i?1:-1))return;n(e)}function Ay(n,e,t,i,s,r){const o={segments:0,fittedMetres:0,drapedMetres:0};if(t.missing===t.heights.length||!s.length)return o;const c=t.bounds.map((d,h)=>d+(h<2?-3:3)),a=_y(e,i,c),l=My(s),u=Pt(c);for(const d of s)u.add(d,d.box);const f=new Map;for(const d of s){if(!Ne(d.box,t.bounds,fp))continue;const h=m=>{if(t.missing)return 0;const g=Math.max(0,d.level+.012-m-mf);return Math.max(0,Math.min(g,(.58-g)*2.4))};f.has(d.level)||f.set(d.level,new Map(Object.entries(Sy).map(([m,[g,y]])=>[m,Qt(t,n,new ie(g),new ie(y),!1,0,(x,M)=>mf+M*h(x))])));const p=f.get(d.level),v=yy(d,c).map(({point:m,direction:g,endpoint:y})=>by(m,y?l(y,d):g,a));for(let m=1;m<v.length;m++){const g=v[m-1],y=v[m];if(Math.min(g.width,y.width)<.2)continue;const x=(A,D)=>{const[P,T]=g.rows[A],[L,R]=y.rows[A];return[P+(L-P)*D,T+(R-T)*D]};if([.25,.5,.75].some(A=>[1,2,3].some(D=>{const P=x(D,A);return a.wet(...P)||a.blocked(...P)})))continue;const[M,w]=x(1,.5),_=a.cover(M,w),S=p.get(_)??p.get("grass"),E=n.positions.length;for(let A=1;A<g.rows.length;A++)Ey(S,[g.rows[A-1],y.rows[A-1],y.rows[A],g.rows[A]],u);if(n.positions.length===E)continue;o.segments++;const C=hi(g.point,y.point,t.bounds);if(!C)continue;const b=(C[1]-C[0])*Math.hypot(y.point[0]-g.point[0],y.point[1]-g.point[1]);h(r(...g.point))>.01||h(r(...y.point))>.01?o.fittedMetres+=b:o.drapedMetres+=b}}return o}const vf=new WeakMap,ga={artist:{value:new bt},procedural:{value:new bt}};function xf(n,e,t){const i=t?Math.min(30,n*e*.72):n*e,s=n*(t?1.48:1.95);return[i*.74,i*1.24,s*.84,s*1.17]}function Ty(n,e,t){const i=t?"artist":"procedural";let s=vf.get(n);s||vf.set(n,s=new Map);const r=`tree-distance-${i}-${e}`;if(s.has(r))return s.get(r);const o=n.clone();return o.customProgramCacheKey=()=>`${n.customProgramCacheKey()}-${r}`,o.onBeforeCompile=(c,a)=>{n.onBeforeCompile(c,a),c.uniforms.treeBands=ga[i];const l=["vec2(0.0,nearMix)","vec2(nearMix,middleMix)","vec2(middleMix,1.0)"][e];c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
flat varying vec2 treeCoverage; uniform vec4 treeBands;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        float treeRange=distance(cameraPosition,(modelMatrix*instanceMatrix[3]).xyz);
        float nearMix=1.0-smoothstep(treeBands.x,treeBands.y,treeRange);
        float middleMix=1.0-smoothstep(treeBands.z,treeBands.w,treeRange);
        treeCoverage=${l};`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
flat varying vec2 treeCoverage;`).replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
        if (treeCoverage.y<=treeCoverage.x) discard;
        if (treeCoverage.x>0.0 || treeCoverage.y<1.0) {
          float door=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if (door<treeCoverage.x || door>=treeCoverage.y) discard;
        }`)},s.set(r,o),o}function Ry(n,e,t){const i=!!n.qualityTiers,s=[n.canopy,n.canopyMid,n.canopyFar][e],r=[n.trunk,n.trunkMid,n.trunkFar][e],o=[n.nearLeaf,n.leaf,n.distantLeaf][e],c=n.qualityTiers?.[e]??[{geometry:r,material:e===0?n.bark:n.distantBark,tint:"bark"},{geometry:s,material:o,tint:"leaves",crown:!0}],a=new Zr(new Float32Array(t*16),16).setUsage(al);return{parts:c.map(({geometry:u,material:f,tint:d,crown:h})=>{const p=new pa(u,Ty(f,e,i),t);return p.instanceMatrix=a,p.instanceColor=new Zr(new Float32Array(t*3),3).setUsage(al),p.castShadow=e===0||i&&e===1,p.receiveShadow=!0,p.count=0,p.visible=!1,Object.assign(p.userData,{treeTier:e,treeCrowns:h,treeArt:i}),{mesh:p,tint:d}}),matrix:a,count:0,box:new rn,sphere:new ms}}function _f(n,e){n.clearUpdateRanges(),n.addUpdateRange(0,e*n.itemSize),n.needsUpdate=!0}function Cy(n,e,t){const i=new Jt,s=new Array(3),r=new Uint8Array(e.length).fill(4);Object.assign(i.userData,t,{treeCount:e.length});function o(c){let a=s[c],l=0;a?.box.makeEmpty();for(const[p,v]of e.entries())if(r[p]&1<<c){a||(a=s[c]=Ry(n,c,e.length),i.add(...a.parts.map(({mesh:m})=>m))),a.matrix.array.set(v.matrix,l*16);for(const{mesh:m,tint:g}of a.parts)m.instanceColor.array.set(v[g],l*3);a.box.union(v.bounds),l++}if(!a)return;const{parts:u,matrix:f,box:d,sphere:h}=a;a.count=l,l&&d.getBoundingSphere(h);for(const{mesh:p}of u)p.count=l,p.visible=l>0,l&&(p.boundingBox=d,p.boundingSphere=h,_f(p.instanceColor,l));l&&_f(f,l)}return o(2),i.userData.updateTreeInstances=(c,a,l)=>{const u=s[2],f=ga[n.qualityTiers?"artist":"procedural"].value,[d,h,p,v]=f,m=11;if(u.count===e.length&&u.box.distanceToPoint(c)>=v+m){let M=!1;for(const{mesh:w}of u.parts)w.visible=u.count>0&&u.box.distanceToPoint(c)<l,w.castShadow&&(w.castShadow=!1,M=!0);return M}let y=0;for(const[M,{matrix:w}]of e.entries()){const _=r[M],S=Math.hypot(c.x-w[12],c.y-w[13],c.z-w[14]),E=+(S<h+m)|(S>d-m&&S<v+m?2:0)|(S>p-m?4:0);E!==_&&(r[M]=E,y|=_^E)}for(let M=0;M<s.length;M++)y>>M&1&&o(M);let x=!!(y&(n.qualityTiers?7:1));if(n.qualityTiers){const M=u.count>0&&u.box.distanceToPoint(c)<Math.max(112,a*1.75);for(const{mesh:w}of u.parts)w.visible=u.count>0&&u.box.distanceToPoint(c)<l,w.castShadow!==M&&(w.castShadow=M,x=!0)}return x},i}function Py(n,e,t=115,i=1,s=1/0){ga.artist.value.fromArray(xf(t,i,!0)),ga.procedural.value.fromArray(xf(t,i,!1));let r=!1;return n.traverseVisible(o=>{o.userData.updateTreeInstances?.(e,t,s)&&(r=!0)}),r}function Ly(n){const e=[0,0,0],t=[0,0,0],i=[0,0,0],s=[0,0,0];let r=0,o=0;return n.traverseVisible(c=>{r+=c.userData.mappedLeafType??0,o+=c.userData.mappedTreeDimensions??0;const a=c.userData.treeTier;a!==void 0&&(c.userData.treeCrowns&&(e[a]+=c.count,c.userData.treeArt&&(s[a]+=c.count)),t[a]+=(c.geometry.index?.count??c.geometry.attributes.position.count)*c.count/3,i[a]++)}),{trees:e,triangles:t,batches:i,artistTrees:s,mappedLeafType:r,mappedTreeDimensions:o}}const Mf=8;function va(n,e,t){if(!n)return!1;const i=Math.floor((e-n.west)/Mf),s=Math.floor((t-n.north)/Mf);if(i<0||i>=n.columns||s<0||s>=n.rows)return!1;const r=s*n.columns+i;return!!(n.mask[r>>3]&1<<(r&7))}Array.from({length:12},(n,e)=>{const t=e*Math.PI/6;return{x:Math.cos(t),z:Math.sin(t),cos:Math.cos(2*t),sin:Math.sin(2*t)}});const Dy=2.5,dp="#a67b58",Iy="#bea787",su=n=>/^\s*(baseball|softball)\s*$/i.test(n.sport??""),Uy=/^(house|detached|detached_house|semidetached_house|townhouse|terrace|bungalow|cabin|residential|apartments)$/,yf=new ie("#526772"),bf=new ie("#24292a"),Dc=new ie("#4c4941"),Ic=new ie("#a39b8c"),Sf=new ie("#dedbd0"),ky=new ie("#4f5250"),wf=new ie("#465d65"),Ny={house:{bay:3.45,width:1.34,height:1.36,sill:.28,limit:4},apartment:{bay:3.15,width:1.59,height:1.49,sill:.27,limit:8},business:{bay:3.65,width:2.19,height:1.72,sill:.25,limit:8},storefront:{bay:3.35,width:2.46,height:2.55,sill:.12,limit:8}},Ua=n=>Uy.test(n.kind);function Fy(n,e,t,i){return i||n.part||n.minHeight>.2||e<45||e>620?!1:Ua(n)?!0:!n.kind&&!!t&&e>=70&&e<=280}function Oy(n,e,t){return n.part||n.minHeight>.2||e<70||e>7e3||t>38||n.outer.length>24?null:/^(apartments|hotel)$/.test(n.kind)?"apartment":/^(retail|restaurant|supermarket)$/.test(n.kind)?"storefront":/^(office|commercial|medical|government|civic|public|school|hospital)$/.test(n.kind)?"business":null}function By(n,e,t,i){if(i){const l=e*.5-i-.48;if(l<.85)return[];const u=Math.min(Math.ceil(n.limit*.5),Math.max(1,Math.round(l/n.bay))),f=l/u,d=Math.min(n.width,f*.76),h=Math.max(-.16,Math.min(.16,t))*(f-d);return Array.from({length:u*2},(p,v)=>[(v<u?.48:e*.5+i)+(v%u+.5)*f+h,d])}const s=Math.min(n.width,e*.29),r=Math.min(n.limit,Math.max(1,Math.floor((e-1.25)/n.bay))),o=e/(r+1),c=Math.max(-.21,Math.min(.21,t))*Math.min(o,s);return Array.from({length:r},(a,l)=>[o*(l+1)+c,s])}function zy(n,e,{start:t,end:i,sign:s,sill:r,height:o,floors:c,wallColor:a,spacingShift:l,ground:u=null,front:f=!1,style:d="house",detailedFloors:h=c}){const p=i[0]-t[0],v=i[1]-t[1],m=Math.hypot(p,v),g=o/c;if(m<2.7||g<1.85)return{windows:0,entry:!1};const y=p/m,x=v/m,M=s*x,w=-s*y,_=(R,I,U)=>[t[0]+y*R+M*U,I,t[1]+x*R+w*U],S=d==="storefront"||d==="business"?a.clone().lerp(ky,.78):a.clone().lerp(Sf,.72),E=S.clone().multiplyScalar(.59),C=S.clone().multiplyScalar(.83),b=.065;let A=0,D=!1,P;const T=m*.5,L=d==="house"?.49:.69;if(f&&u&&g>=2.31){const R=T-L,I=T+L,[U,,N]=_(T,0,.46),B=u(U,N),V=Math.max(r-.02,B+.08),G=V+2.07;if(V-B<=.54&&G<r+g-.07){D=!0,P=_(T,V,.082);const q=(X,Y,Z,te,K,se)=>n.quad(_(X,Z,K),_(Y,Z,K),_(Y,te,K),_(X,te,K),se);for(const[X,Y]of[[R-.068,R],[I,I+.068]])q(X,Y,V,G+.063,.094,S);q(R,I,G,G+.063,.094,S);for(const X of[R,I])n.quad(_(X,V,.026),_(X,V,.094),_(X,G,.094),_(X,G,.026),E);q(R,I,V,G,.028,d==="house"?Dc:wf),q(R,I,V,V+.18,.032,d==="house"?Dc:C),d==="house"?(q(R+.125,I-.125,G-.69,G-.17,.033,wf),q(R+.13,I-.13,G-.43,G-.387,.038,Dc)):q(T-.023,T+.023,V,G,.05,S),q(I-.17,I-.135,V+.91,V+1.075,.062,Sf);const z=Math.max(1,Math.ceil((V-B)/.18));for(let X=0;X<z;X++){const Y=V-X*(V-B)/z,Z=.03+X*.27,te=Z+.27,K=R-.1,se=I+.1;n.quad(_(K,Y,te),_(se,Y,te),_(se,Y,Z),_(K,Y,Z),Ic);const oe=V-(X+1)*(V-B)/z;n.quad(_(K,oe,te),_(se,oe,te),_(se,Y,te),_(K,Y,te),Ic);for(const W of[K,se]){const[Me,,fe]=_(W,0,te),[me,,ae]=_(W,0,Z);n.quad(_(W,Math.min(Y,u(Me,fe))-.03,te),_(W,Math.min(Y,u(me,ae))-.03,Z),_(W,Y,Z),_(W,Y,te),Ic)}}}}for(let R=0;R<h;R++){const I=d==="storefront"&&(!f||R>0)?"business":d,U=Ny[I],N=D&&R===0?L+.32:0;for(const[B,V]of By(U,m,l,N)){const G=B-V/2,q=B+V/2,z=r+g*R+Math.max(.22,g*U.sill);if(u&&[G,B,q].some(W=>{const[Me,,fe]=_(W,0,.1);return z<u(Me,fe)+.13}))continue;A++;const X=z+Math.min(U.height,g*(I==="storefront"?.73:.56)),Y=[_(G,z,.067),_(q,z,.067),_(q,X,.067),_(G,X,.067)],Z=[_(G+b,z+b,.014),_(q-b,z+b,.014),_(q-b,X-b,.014),_(G+b,X-b,.014)];for(let W=0;W<4;W++){const Me=(W+1)%4;e.quad(Y[W],Y[Me],Z[Me],Z[W],W===2?E:S)}const[te,K,se,oe]=Z;if(e.quad(te,K,se,oe,[bf,bf,yf,yf],!0),I==="storefront"||I==="business")e.quad(_(B-.025,z,.034),_(B+.025,z,.034),_(B+.025,X,.034),_(B-.025,X,.034),S);else{const W=(z+X)*.5;e.quad(_(G,W-.018,.037),_(q,W-.018,.037),_(q,W+.018,.037),_(G,W+.018,.037),S)}e.quad(_(G-.028,z,.071),_(q+.028,z,.071),_(q+.028,z-.048,.071),_(G-.028,z-.048,.071),C)}}return{windows:A,entry:D,entryPoint:P}}const Gy=/^(motorway|trunk|motorway_link|trunk_link|primary_link|secondary_link)$/,Hy=/^(residential|living_street|unclassified|tertiary|minor)$/;function Vy(n,e){const t=Pt(e),i=Pt(e);for(const r of n.roads??[]){if(r.bridge||r.paved===!1||Gy.test(r.kind)||r.kind==="driveway")continue;const o=r.points??r.stations??[];for(let c=1;c<o.length;c++){const[a,l]=o[c-1],[u,f]=o[c],d=u-a,h=f-l,p=d*d+h*h;p<.1||t.add({x:a,z:l,dx:d,dz:h,lengthSq:p,half:(r.width??4)*.5,walk:!!r.walk,local:Hy.test(r.kind)},[Math.min(a,u),Math.min(l,f),Math.max(a,u),Math.max(l,f)],35)}}for(const r of[...n.buildings,...n.water??[]])i.add(r,r.box);const s=(r,o)=>We(e,r,o)&&!i.at(r,o).some(c=>We(c.box,r,o)&&et(r,o,c));return(r,o,c,a=-1)=>{const{outer:l,box:u}=r,[f,d,h,p]=u,v=[(f+h)*.5,(d+p)*.5];let m=1/0,g=-1;for(let y=0;y<l.length;y++){const[x,M]=l[y],[w,_]=l[(y+1)%l.length],S=w-x,E=_-M,C=Math.hypot(S,E);if(C<(o==="house"?3.3:4.4))continue;const b=(x+w)*.5,A=(M+_)*.5,D=c*E/C,P=-c*S/C;if(!((b-v[0])*D+(A-v[1])*P>0)&&y!==a&&o==="house")continue;let T;for(const L of t.at(b,A)){if(o==="house"&&!L.local&&!L.walk)continue;const R=Math.min(1,Math.max(0,((b-L.x)*L.dx+(A-L.z)*L.dz)/L.lengthSq)),I=L.x+L.dx*R-b,U=L.z+L.dz*R-A,N=Math.hypot(I,U);if(N-L.half<.92||N>35||D*I+P*U<N*.56)continue;const B=N-(L.walk?3:0)-(y===a?6:0);if(!(B>=m)){if(T??=[.24,.76,1.37].every(V=>[-.68,0,.68].every(G=>s(b+D*V+S/C*G,A+P*V+E/C*G))),!T)break;[.3,.58,.84].every(V=>s(b+I*V,A+U*V))&&(m=B,g=y)}}}return g}}class Wy{positions=[];colors=[];indices=[];glazing=[];quad(e,t,i,s,r,o=!1){const c=this.positions.length/3;this.positions.push(e[0],e[1],e[2],t[0],t[1],t[2],i[0],i[1],i[2],s[0],s[1],s[2]);const a=l=>this.colors.push(Math.round(l.r*65535),Math.round(l.g*65535),Math.round(l.b*65535));if(Array.isArray(r))for(const l of r)a(l);else for(let l=0;l<4;l++)a(r);this.indices.push(c,c+1,c+2,c,c+2,c+3),o&&this.glazing.push(c,c+1,c+2,c,c+2,c+3)}mesh(e){const{positions:t,colors:i,indices:s,glazing:r}=this,o=new dt,c=t.length/3>65535?Uint32Array:Uint16Array,a=new c(s.length+r.length);a.set(s),a.set(r,s.length),o.setAttribute("position",new nt(new Float32Array(t),3)),o.setAttribute("color",new nt(new Uint16Array(i),3,!0)),o.setIndex(new nt(a.subarray(0,s.length),1)),o.computeVertexNormals(),o.setIndex(new nt(a,1)),o.setDrawRange(0,s.length),o.computeBoundingBox();const{array:l}=o.attributes.normal,u=new Int16Array(l.length);for(let d=0;d<u.length;d++)u[d]=Math.round(l[d]*32767);o.setAttribute("normal",new nt(u,3,!0));const f=new Wt(o,e);return f.userData.windowDetail={near:s.length,far:r.length,full:!0},f}}function ru(n,e,t){const i=n.userData.windowDetail,s=100+25*t+(i.full?20:0),r=n.geometry.boundingBox.distanceToPoint(e)<=s;return r===i.full?!1:(i.full=r,n.geometry.setDrawRange(r?0:i.near,r?i.near:i.far),!0)}const Ef=([n,e,t,i])=>[(n+t)*.5,(e+i)*.5],Af=n=>!n.kind||/^(building|yes)$/.test(n.kind),Tf=n=>!n.part&&!n.towerReplacement&&(n.minHeight??0)<.2&&(n.height??0)<=9&&(n.levels??0)<=2&&n.area>=68&&n.area<=500;function pp(n,e,[t,i],[s,r]){const o=s-t,c=r-i,a=Math.max(0,Math.min(1,((n-t)*o+(e-i)*c)/(o*o+c*c||1)));return[t+o*a,i+c*a]}function Xy(n,e){const t=n.outer,i=Math.sign(t.reduce((o,[c,a],l)=>{const[u,f]=t[(l+1)%t.length];return o+c*f-a*u},0));let s=-1,r=1/0;for(const[o,[c,a]]of t.entries()){const[l,u]=t[(o+1)%t.length],f=l-c,d=u-a,h=Math.hypot(f,d);if(h<4)continue;const p=(c+l)*.5,v=(a+u)*.5,[m,g]=pp(p,v,e.a,e.b),y=Math.hypot(p-m,v-g);i*(d*(m-p)-f*(g-v))/h<y*.5||y>r||(s=o,r=y)}return s}function qy(n,e){const t=Pt(e),i=Pt(e),s=Pt(e),r=n.buildings.filter(o=>Tf(o)&&!o.holes.length&&(Af(o)||Ua(o)));for(const o of r){const c=Ef(o.box);i.add({building:o,point:c},[...c,...c],65)}for(const o of n.roads??[]){const c=o.kind==="residential";if(o.bridge||!c&&!/^(primary|secondary|tertiary|trunk|motorway)$/.test(o.kind))continue;const a=o.stations??o.points??[];for(let l=1;l<a.length;l++){const u=a[l-1],f=a[l],d=[Math.min(u[0],f[0]),Math.min(u[1],f[1]),Math.max(u[0],f[0]),Math.max(u[1],f[1])];t.add({a:u,b:f,residential:c},d,42)}}for(const o of[...n.parking??[],...n.courts??[]])s.add(o,o.box,20);return o=>{if(!Af(o)||!Tf(o)||o.holes.length||o.hasParts||o.roofShape||o.outer.length>16)return null;const[c,a]=Ef(o.box);if(s.at(c,a).some(h=>Ne(h.box,o.box,5)))return null;let l=null,u=34,f=1/0;for(const h of t.at(c,a)){const[p,v]=pp(c,a,h.a,h.b),m=Math.hypot(c-p,a-v);h.residential?m<u&&(u=m,l=h):f=Math.min(f,m)}return!l||f+7<u||i.at(c,a).filter(({building:h,point:[p,v]})=>h!==o&&h.area>=o.area*.28&&h.area<=o.area*2.5&&Math.hypot(p-c,v-a)<=65).length<2?null:{frontEdge:Xy(o,l)}}}const $y=[[0,0],[-.25,0],[.25,0],[0,-.25],[0,.25],[-.5,0],[.5,0],[-.25,-.25],[-.25,.25],[.25,-.25],[.25,.25],[-.5,-.25],[-.5,.25],[.5,-.25],[.5,.25]],Yy=[1,.99,.98,.97],jy=[-1,-.75,-.5,-.25,0,.25,.5,.75,1],Rf={tennis:{length:23.77,width:10.97,maxLength:43,maxWidth:22,net:1.01},pickleball:{length:13.41,width:6.1,maxLength:25,maxWidth:14,net:.89},basketball:{length:28.65,width:15.24,maxLength:41,maxWidth:23}};function Zy(n){let e;for(let t=0;t<n.length;t++){const[i,s]=n[t],r=n[(t+1)%n.length],o=r[0]-i,c=r[1]-s,a=Math.hypot(o,c);if(a<.8)continue;const l=[o/a,c/a],u=[-l[1],l[0]];let f=1/0,d=1/0,h=-1/0,p=-1/0;for(const M of n){const w=M[0]*l[0]+M[1]*l[1],_=M[0]*u[0]+M[1]*u[1];f=Math.min(f,w),h=Math.max(h,w),d=Math.min(d,_),p=Math.max(p,_)}const v=h-f,m=p-d,g=v*m;if(e&&e.area<=g+.01)continue;const y=(f+h)*.5,x=(d+p)*.5;e={center:[y*l[0]+x*u[0],y*l[1]+x*u[1]],axis:v>=m?l:u,length:Math.max(v,m),width:Math.min(v,m),area:g}}return e}function Ni({center:n,axis:e},t,i){return[n[0]+e[0]*t-e[1]*i,n[1]+e[1]*t+e[0]*i]}function Ky(n){const e=[];for(const t of n){const{outer:i,holes:s}=t,r=typeof t.sport=="string"&&t.sport.trim().toLowerCase(),o=Object.hasOwn(Rf,r)&&Rf[r];if(!o||i.length<4||i.length>64||s.length)continue;const c=Zy(i);if(!c)continue;const a=Math.abs(i.reduce((v,[m,g],y)=>{const[x,M]=i[(y+1)%i.length];return v+m*M-x*g},0))*.5,u=r==="basketball"&&c.length<29.1?25.6:o.length,f=o.width;if(c.length<u-.26||c.width<f-.24||c.length>o.maxLength||c.width>o.maxWidth||a<c.area*.84)continue;const d=Math.min(u*.5,c.length*.5-.035),h=Math.min(f*.5,c.width*.5-.035);let p;for(const v of Yy){const m=$y.find(([g,y])=>[-1,1].every(x=>jy.every(M=>et(...Ni(c,g+x*d*v,y+M*h*v),t)&&et(...Ni(c,g+M*d*v,y+x*h*v),t))));if(m){p={center:Ni(c,...m),halfLength:d*v,halfWidth:h*v};break}}p&&e.push({...c,...p,id:t.id,sport:r,source:t.source,outline:t,netHeight:o.net,representative:!0})}return e}function ou(n,e){if(e.missing||e.side<2)return null;const[t,i,s,r]=n.outline.box??kt(n.outline.outer),[o,c,a,l]=e.bounds;if(t<=o||i<=c||s>=a||r>=l)return null;const u=(U,N)=>Ve(e,U,N),f=n.halfLength*.8,d=n.halfWidth*.8,h=(U,N)=>u(...Ni(n,U,N));let p=0,v=0;for(const U of[-1,0,1])p+=(h(f,d*U)-h(-f,d*U))/(6*f),v+=(h(f*U,d)-h(f*U,-d))/(6*d);const m=Math.hypot(p,v);if(!Number.isFinite(m)||m>.024)return null;const g=m>.012?.012/m:1,[y,x]=n.axis,[M,w]=n.center,_=(y*p-x*v)*g,S=(x*p+y*v)*g,E=(U,N)=>(U-M)*_+(N-w)*S,{side:C}=e,b=(a-o)/(C-1),A=(l-c)/(C-1);let D=-1/0,P=1/0,T=1/0;const L=(U,N)=>{const B=u(U,N),V=B-E(U,N);D=Math.max(D,V),P=Math.min(P,V),T=Math.min(T,B)};for(let U=Math.floor((i-c)/A);U<=Math.ceil((r-c)/A);U++)for(let N=Math.floor((t-o)/b);N<=Math.ceil((s-o)/b);N++){const B=o+N*b,V=c+U*A;et(B,V,n.outline)&&L(B,V)}const R=n.outline.outer;for(let U=0;U<R.length;U++){const[N,B]=R[U],[V,G]=R[(U+1)%R.length],q=(N-o)/b,z=(B-c)/A,X=(V-N)/b,Y=(G-B)/A;L(N,B);for(const[Z,te]of[[q,X],[z,Y],[q+z,X+Y]]){if(Math.abs(te)<1e-7)continue;const K=Z+te;for(let se=Math.ceil(Math.min(Z,K));se<=Math.floor(Math.max(Z,K));se++){const oe=(se-Z)/te;L(N+(V-N)*oe,B+(G-B)*oe)}}}if(!Number.isFinite(D)||D-P>.42)return null;const I=D+.045;return{height:(U,N)=>I+E(U,N),bottom:T-.08,slope:Math.hypot(_,S),maxRaise:D-P+.045}}const Ml=n=>Math.max(0,Math.min(1,n)),Lt=(n,e,t)=>n+(e-n)*t,Oo=(n,e)=>(n%e+e)%e;function rr(n,e,t){const i=Ml((t-n)/(e-n));return i*i*(3-2*i)}const Jy=Object.freeze({version:6,broadFrequency:.018,maintenanceToneGain:.45,broadGain:.26,variationGain:.26,dryLoss:.2,baseLushness:.53}),Uc=Object.freeze({lawn:.5,rough:.42,fairway:.56,green:.62});function Qy(n="lawn"){return typeof n=="string"&&Object.hasOwn(Uc,n)?Uc[n]:Uc.lawn}function Bo(n,e){const t=Oo(Oo(n,251)*67+Oo(e,241)*29,251);return Oo((t*31+17)*t,251)/251}function Rn(n,e){const t=Math.floor(n),i=Math.floor(e),s=rr(0,1,n-t),r=rr(0,1,e-i);return Lt(Lt(Bo(t,i),Bo(t+1,i),s),Lt(Bo(t,i+1),Bo(t+1,i+1),s),r)}function mp(n,e,{appearance:t=.5,maintenanceClass:i=null}={},s={}){i!==null&&(t=Qy(i));const r=n,o=e,c=Jy,a=Rn(r*c.broadFrequency+23,o*c.broadFrequency+61),l=Rn(r*.021,o*.021)*.58+Rn(r*.13,o*.13)*.42,u=rr(.57,.84,Rn(r*.054+39,o*.054+71)*.6+a*.4),f=Rn(r*.073+79,o*.073+19),d=Ml(c.baseLushness+((Number.isFinite(t)?Ml(t):.5)-.5)*c.maintenanceToneGain+(a-.5)*c.broadGain+(l-.5)*c.variationGain-u*c.dryLoss),h=Lt(.96,1.04,l)*Lt(1.04,.96,f);s.r=Lt(.1088,.0561,d)*Lt(1.035,.965,f)*h,s.g=Lt(.15,.104,d)*h,s.b=Lt(.0525,.03,d)*Lt(.96,1.04,f)*h;const p=.8*r+.6*o,v=-.6*r+.8*o,m=rr(.2,.8,Rn(p*.107+7,v*.107+91)*.72+Rn(r*.37+53,o*.37+29)*.28),g=rr(.55,.8,Rn(r*.039+11,o*.039+47)*.7+m*.3),y=Lt(.91,1.07,m);s.r*=y*Lt(1,1.17,g),s.g*=y*Lt(1,1.03,g),s.b*=y*Lt(1,.86,g);const x=Rn(r*.63+113,o*.63+17),M=rr(.57,.84,Rn(r*1.17+47,o*1.17+83)*.66+x*.34),w=Lt(.92,1.09,x);return s.r*=w*Lt(1,1.08,M),s.g*=w*Lt(1,.995,M),s.b*=w*Lt(1,.94,M),s.lushness=d,s.coolness=f,s.variation=l,s.shortVariation=x,s.thatch=M,s.heightScale=(.69+l*.58+Rn(r*.17+5,o*.17+37)*.17)*Lt(.78,1.1,x),s}const zs=(n,e)=>Math.hypot(e[0]-n[0],e[1]-n[1]),gp=(n,e,t)=>[n[0]+(e[0]-n[0])*t,n[1]+(e[1]-n[1])*t];function vp(n){const{outer:e,holes:t}=n;if(e.length!==4||t.length)return null;const s=(zs(e[0],e[1])>=zs(e[1],e[2])?0:1)+ +(n.roofOrientation==="across"),[r,o,c,a]=Array.from({length:4},(d,h)=>e[(h+s)%4]),l=zs(r,o),u=zs(o,c);return Math.min(l,u)<3||Math.max(l,u)/Math.min(l,u)>4||Math.abs((o[0]-r[0])*(c[0]-o[0])+(o[1]-r[1])*(c[1]-o[1]))/(l*u)>.18||Math.abs(zs(c,a)-l)>l*.17||Math.abs(zs(a,r)-u)>u*.17?null:{a:r,b:o,c,d:a,span:l,width:u}}function eb(n){let e;for(const[t,[i,s]]of n.entries()){const[r,o]=n[(t+1)%n.length],c=Math.hypot(r-i,o-s);if(c<2)continue;const a=(r-i)/c,l=(o-s)/c,u=n.map(([v,m])=>v*a+m*l),f=n.map(([v,m])=>-v*l+m*a),d=Math.max(...u)-Math.min(...u),h=Math.max(...f)-Math.min(...f),p=d*h;(!e||e.area>p+.001)&&(e={axis:d>=h?[-l,a]:[a,l],length:Math.max(d,h),width:Math.min(d,h),area:p})}return e}function tb(n,e,t,i){const{roofShape:s,outer:r,roofOrientation:o,roofHeight:c}=n;if(!["gabled","saltbox","skillion"].includes(s)||r.length<4||r.length>32||t<2.4||e<24)return null;const a=eb(r);if(!a||a.width<2.6||a.length>a.width*5||e<a.area*.56)return null;let[l,u]=a.axis;o==="across"&&([l,u]=[-u,l]),(l<-.001||Math.abs(l)<.001&&u<0)&&(l=-l,u=-u);const f=([_,S])=>_*l+S*u,d=r.map(f),h=Math.min(...d),p=Math.max(...d)-h,v=_=>(f(_)-h)/p,m=Math.min(p*.23,t*.39,3.9),g=Math.min(c||m,t*.63,18),y=i-g,x=s==="saltbox"?.35:s==="gabled"?.5:null,M=s==="saltbox"?.23:0;return{eaves:y,level:_=>{const S=v(_),E=x===null?S:S<=x?M+(1-M)*S/x:(1-S)/(1-x);return y+E*g},crossing:x===null?null:_=>v(_)-x}}function Qo(n,e,t){if(!e)return n;const i=[];let s=n.at(-1),r=e(s)*t;for(const o of n){const c=e(o)*t;(r>0&&c<0||r<0&&c>0)&&i.push(gp(s,o,r/(r-c))),c>=0&&i.push(o),s=o,r=c}return i}function nb(n,e,t){if(!t)return null;const i=t(n),s=t(e);return i*s<0?gp(n,e,i/(i-s)):null}function ib(n,e){const t=Math.sign(n.reduce((s,[r,o],c)=>{const[a,l]=n[(c+1)%n.length];return s+r*l-a*o},0)),i=n.map(([s,r],o)=>{const[c,a]=n[(o+1)%n.length],l=Math.hypot(c-s,a-r);return[t*(a-r)/l,-t*(c-s)/l]});return n.map(([s,r],o)=>{const[c,a]=i[(o+n.length-1)%n.length],[l,u]=i[o],f=e/Math.max(.55,1+c*l+a*u);return[s+(c+l)*f,r+(a+u)*f]})}function yl(n,e,t){let i=!1;for(let s=0,r=t.length-1;s<t.length;r=s++){const o=t[s],c=t[r];o.z>e!=c.z>e&&n<(c.x-o.x)*(e-o.z)/(c.z-o.z)+o.x&&(i=!i)}return i}function sb(n){let e=0;for(let t=0,i=n.length-1;t<n.length;i=t++)e+=n[i].x*n[t].z-n[t].x*n[i].z;return Math.abs(e/2)}const bl=(n,e,t)=>{const i=((n-e)%t+t)%t;return Math.min(i,t-i)};function rb(n){const e=[];for(let t=0;t<n.length;t++){const i=n[t],s=n[(t+1)%n.length],r=s.x-i.x,o=s.z-i.z,c=Math.hypot(r,o);if(c<1e-6)continue;let a=o/c,l=-r/c;yl((i.x+s.x)/2+a*.05,(i.z+s.z)/2+l*.05,n)&&(a=-a,l=-l),e.push({a:i,b:s,length:c,angle:(Math.atan2(o,r)%Math.PI+Math.PI)%Math.PI,nx:a,nz:l})}return e}function ob(n,{minEdge:e=2.5,tolerance:t=7*Math.PI/180}={}){const i=[];for(const s of[...n].filter(r=>r.length>=e).sort((r,o)=>o.length-r.length)){const r=s.angle%(Math.PI/2);let o=i.find(c=>bl(c.phi,r,Math.PI/2)<t);o||(o={phi:r,weight:0},i.push(o)),o.weight+=s.length}return i.filter(s=>s.weight>=e*2).sort((s,r)=>r.weight-s.weight).slice(0,4)}function ab(n,{maxParts:e=5,minWidth:t=2.4,minArea:i=7,minCoverage:s=.82,ridges:r=[]}={}){if(!Array.isArray(n)||n.length<4)return null;const o=sb(n);if(!(o>12))return null;const c=rb(n),a=ob(c);if(!a.length)return null;const l=Math.max(.6,Math.sqrt(o/2500));let u=[];{const w={x:Math.cos(a[0].phi),z:Math.sin(a[0].phi)},_={x:-w.z,z:w.x};let S=1/0,E=-1/0,C=1/0,b=-1/0;for(const A of n){const D=A.x*w.x+A.z*w.z,P=A.x*_.x+A.z*_.z;S=Math.min(S,D),E=Math.max(E,D),C=Math.min(C,P),b=Math.max(b,P)}for(let A=S+l/2;A<E;A+=l)for(let D=C+l/2;D<b;D+=l){const P=A*w.x+D*_.x,T=A*w.z+D*_.z;yl(P,T,n)&&u.push({x:P,z:T})}}if(u.length<8)return null;const f=[];for(const w of a)for(const _ of[w.phi,w.phi+Math.PI/2]){const S={x:Math.cos(_),z:Math.sin(_)},E={x:-S.z,z:S.x},C=R=>({u:R.x*S.x+R.z*S.z,v:R.x*E.x+R.z*E.z}),b=c.filter(R=>R.length>=1.2&&bl(R.angle,_%Math.PI,Math.PI)<.14).map(R=>{const I=C(R.a),U=C(R.b);return{u0:Math.min(I.u,U.u),u1:Math.max(I.u,U.u),v:(I.v+U.v)/2,side:R.nx*E.x+R.nz*E.z<0?-1:1}}),A=c.filter(R=>R.length>=1.2&&bl(R.angle,(_+Math.PI/2)%Math.PI,Math.PI)<.14).map(R=>(C(R.a).u+C(R.b).u)/2),D=(R,I)=>yl(R*S.x+I*E.x,R*S.z+I*E.z,n),P=(R,I=6)=>{let U=0,N=0;for(let B=0;B<I;B++)for(let V=0;V<I;V++)N++,D(R.u0+(R.u1-R.u0)*(B+.5)/I,R.v0+(R.v1-R.v0)*(V+.5)/I)&&U++;return U/N},T=(R,I)=>{let U=0;for(let N=0;N<5;N++)D(R,I.v0+(I.v1-I.v0)*(N+.5)/5)&&U++;return U>=5},L=(R,I=1)=>{R.u1-R.u0<t||R.v1-R.v0<t||(R.u1-R.u0)*(R.v1-R.v0)<i||P(R)<.86||f.some(U=>Math.abs(U.u.x*S.x+U.u.z*S.z)>.999&&Math.abs(U.r.u0-R.u0)<.3&&Math.abs(U.r.u1-R.u1)<.3&&Math.abs(U.r.v0-R.v0)<.3&&Math.abs(U.r.v1-R.v1)<.3)||f.push({u:S,v:E,r:R,support:I})};for(const R of b)if(R.side<0){for(const I of b)if(I.side>0&&I.v-R.v>=t&&I.v-R.v<=34){const U={u0:Math.max(R.u0,I.u0),u1:Math.min(R.u1,I.u1),v0:R.v,v1:I.v};if(U.u1-U.u0<Math.max(1.5,.35*(I.v-R.v)))continue;L(U);const N={...U};for(let B=0;B<400&&T(N.u0-l/2,N);B++)N.u0-=l;for(let B=0;B<400&&T(N.u1+l/2,N);B++)N.u1+=l;for(const B of["u0","u1"]){let V=null;for(const G of A){const q=Math.abs(G-N[B]);q<=l*1.6&&(V===null||q<Math.abs(V-N[B]))&&(V=G)}V!==null&&(N[B]=V)}(N.u0<U.u0-.2||N.u1>U.u1+.2)&&L(N,(U.u1-U.u0)/(N.u1-N.u0))}}}if(!f.length)return null;const d=(w,_)=>{const S=_.x*w.u.x+_.z*w.u.z,E=_.x*w.v.x+_.z*w.v.z;return S>=w.r.u0-1e-6&&S<=w.r.u1+1e-6&&E>=w.r.v0-1e-6&&E<=w.r.v1+1e-6};for(const w of f)w.hits=u.map(_=>d(w,_));const h=w=>r.some(_=>Math.abs(_.x*w.x+_.z*w.z)>.97),p=w=>h(w.r.u1-w.r.u0>=w.r.v1-w.r.v0?w.u:w.v),v=new Uint8Array(u.length),m=[];for(;m.length<e;){let w=null,_=0;for(const S of f){if(m.includes(S))continue;let E=0,C=0;for(let A=0;A<u.length;A++)S.hits[A]&&(v[A]?C++:E++);const b=E*(.5+.5*S.support)*(p(S)?1.25:1)-.6*C;E*l*l>=i&&b>_+1e-9&&(w=S,_=b)}if(!w)break;m.push(w);for(let S=0;S<u.length;S++)w.hits[S]&&(v[S]=1);if(v.reduce((S,E)=>S+E,0)>=u.length*.985)break}const g=v.reduce((w,_)=>w+_,0)/u.length;if(!m.length||g<s)return null;const y=m.map(({u:w,v:_,r:S})=>{const E=S.u1-S.u0,C=S.v1-S.v0,b=(S.u0+S.u1)/2,A=(S.v0+S.v1)/2,D={x:b*w.x+A*_.x,z:b*w.z+A*_.z},P=E>=C;return{center:D,t:P?w:_,n:P?_:{x:-w.x,z:-w.z},halfLength:Math.max(E,C)/2,halfWidth:Math.min(E,C)/2,area:E*C,square:Math.max(E,C)/Math.min(E,C)<1.15,frame:{u:w,v:_,r:S}}}),x=y[0],M=w=>{const _=w.t;w.t={x:-_.z,z:_.x},w.n={x:-w.t.z,z:w.t.x},[w.halfLength,w.halfWidth]=[w.halfWidth,w.halfLength]};for(const w of y)Math.max(w.halfLength,w.halfWidth)/Math.min(w.halfLength,w.halfWidth)<1.6&&!h(w.t)&&h({x:-w.t.z,z:w.t.x})&&M(w);for(const w of y.slice(1))w.square&&!h(w.t)&&Math.abs(w.t.x*x.t.x+w.t.z*x.t.z)>.7&&M(w);return{parts:y,coverage:g,step:l}}function cb(n,{cx:e,cz:t,eave:i,peak:s,minSlope:r=.2,maxSlope:o=.7,hip:c=()=>!1,pairs:a=[],inside:l,deck:u=!1,eaveBand:f=.25}){const d=w=>({x:w.x-e,z:w.z-t}),h=(w,_)=>w.x*_.x+w.z*_.z,p=n.map(w=>{const _=a.find(S=>Math.abs(h(S.t,w.t))>.97);return _?Math.min(.9,Math.max(.15,_.slope)):null}),v=n[0];let m=p[0]??Math.max(r,Math.min(o,(s-i)/v.halfWidth)),g=i+m*v.halfWidth;!u&&g>s+.05&&p[0]===null&&(m=Math.max(r,(s-i)/v.halfWidth),g=i+m*v.halfWidth);const y=u?Math.min(s,g):g,x=n.map((w,_)=>{let S=_?p[_]??m:m,E=i+S*w.halfWidth;return _&&E>y&&(S=Math.max(.12,(y-i)/w.halfWidth),E=i+S*w.halfWidth),{part:w,slope:S,ridge:Math.min(E,u?s:1/0),fullRidge:E,c:d(w.center)}}),M=[];for(const w of x){const{part:_,slope:S,c:E}=w,C=w.fullRidge,b=[{a:-S*_.n.x,b:-S*_.n.z,c:C+S*h(E,_.n)},{a:S*_.n.x,b:S*_.n.z,c:C-S*h(E,_.n)}];u&&C>s+.05&&b.push({a:0,b:0,c:s});for(const A of[1,-1]){const D={x:_.t.x*A,z:_.t.z*A},P=_.halfLength,T=I=>({x:_.center.x+D.x*(P+.7)+_.n.x*I*_.halfWidth,z:_.center.z+D.z*(P+.7)+_.n.z*I*_.halfWidth}),L=[-.6,-.2,.2,.6].map(T);if(l&&L.some(I=>l(I.x,I.z))){let I=0,U=0;for(const B of x){if(B===w)continue;const V=B.part,G=h(D,V.n);if(L.some(q=>{const z={x:q.x-V.center.x,z:q.z-V.center.z};return Math.abs(h(z,V.t))<=V.halfLength+.8&&Math.abs(h(z,V.n))<=V.halfWidth+.8})&&(U=Math.max(U,B.slope),Math.abs(G)>.25)){const q=h({x:V.center.x-_.center.x,z:V.center.z-_.center.z},V.n)/G-P;I=Math.max(I,Math.min(Math.max(_.halfWidth*.5,q),V.halfWidth*2))}}const N=Math.max(S,U,.3)*1.15;b.push({a:-N*D.x,b:-N*D.z,c:C+N*(h(E,D)+P+I)})}else if(c(_,A)){const I=Math.min(.7,Math.max(.25,S));b.push({a:-I*D.x,b:-I*D.z,c:i+I*(h(E,D)+P)})}}M.push(b)}return M.push([{a:0,b:0,c:i-f}]),{groups:M,mainSlope:m,mainRidge:Math.min(g,u?s:1/0),measuredParts:p.filter(w=>w!==null).length}}function xp(n,e,t,i){let s=-1/0;for(const r of n){let o=1/0;for(const c of r){const a=c.a*(i.x-e)+c.b*(i.z-t)+c.c;a<o&&(o=a)}o>s&&(s=o)}return s}function lb(n,e,{cx:t,cz:i,floor:s,eave:r,peak:o,minWall:c=2.2}){let a=1/0,l=-1/0,u=0,f=0;for(let d=0;d<e.length;d++){const h=e[d],p=e[(d+1)%e.length],v=Math.hypot(p.x-h.x,p.z-h.z);f+=v;for(let m=0;m<=4;m++){const g={x:h.x+(p.x-h.x)*m/4,z:h.z+(p.z-h.z)*m/4},y=xp(n,t,i,g);a=Math.min(a,y),l=Math.max(l,y),m<4&&y<r-.8&&(u+=v/4)}}return a>=s+c&&u<=f*.15&&l<=o+.35}function Sl(n,e,t){return([i,s])=>(n.a-e.a)*(i-t[0])+(n.b-e.b)*(s-t[1])+n.c-e.c}const kc=(n,e)=>Math.abs(n.a-e.a)+Math.abs(n.b-e.b)+Math.abs(n.c-e.c)<1e-7,wl=n=>n.reduce((e,[t,i],s)=>{const[r,o]=n[(s+1)%n.length];return e+t*o-i*r},0)*.5,zo=n=>n.length>=3&&Math.abs(wl(n))>1e-6;function ub(n,e,t){const i=[];for(const s of ki(n))for(const[r,o]of e.entries())for(const[c,a]of o.entries()){if(o.slice(0,c).some(f=>kc(a,f)))continue;let l=s;for(const f of o)if(f!==a&&!kc(f,a)&&(l=Qo(l,Sl(f,a,t),1),!zo(l)))break;if(!zo(l))continue;let u=[l];for(const[f,d]of e.entries())if(f!==r&&(u=u.flatMap(h=>{const p=[];for(const v of d){if(kc(v,a))return f>r?[...p,h]:p;const m=Sl(v,a,t),g=Qo(h,m,-1);if(zo(g)&&p.push(g),h=Qo(h,m,1),!zo(h))break}return p}),!u.length))break;for(const f of u)i.push(f.map(([d,h])=>[d,a.a*(d-t[0])+a.b*(h-t[1])+a.c,h]))}return i}function hb(n,e,t,i,s){const{outer:r,holes:o,box:c,part:a,hasParts:l,roofShape:u,roofHeight:f}=n;if(a||l||f&&!u||r.length<6||r.length>26||o.length||e<52||e>680||t<3.25||t>14||!["gabled","hipped",void 0,null,""].includes(u)||!u&&!s)return null;const[d,h,p,v]=c,m=[(d+p)/2,(h+v)/2],g=r.map(([P,T])=>({x:P,z:T})),y=ab(g,{maxParts:3,minCoverage:.91});if(!y||y.parts.length<2)return null;const x=i-Math.min(f||y.parts[0].halfWidth*.34,t-2.45,3.7),[M,w]=m,{groups:_}=cb(y.parts,{cx:M,cz:w,eave:x,peak:i,minSlope:.12,maxSlope:.74,hip:()=>u!=="gabled",inside:(P,T)=>et(P,T,n)});if(!lb(_,g,{cx:M,cz:w,floor:i-t,eave:x,peak:i}))return null;const S=ub(n,_,m),E=S.reduce((P,T)=>P+Math.abs(wl(T.map(([L,,R])=>[L,R]))),0),C=Math.abs(wl(r));if(Math.abs(E-C)>.006*C||!S.length)return null;const b=([P,T])=>xp(_,M,w,{x:P,z:T}),A=_.flat();function D(P,T){const L=[0,1];for(const[R,I]of A.entries())for(const U of A.slice(R+1)){const N=Sl(I,U,m),B=N(P),V=N(T);B*V<0&&L.push(B/(B-V))}return L.sort((R,I)=>R-I).filter((R,I,U)=>!I||R-U[I-1]>1e-5).map(R=>[P[0]+(T[0]-P[0])*R,P[1]+(T[1]-P[1])*R]).map(([R,I])=>[R,b([R,I]),I])}return{facets:S,eaves:x-.25,outline:D,coverage:y.coverage,parts:y.parts.length}}function fb(n,e,t,i,s,r){const o=s.clone().multiplyScalar(.75);for(const[c,a]of t.facets.entries()){const l=s.clone().multiplyScalar(1-c%3*.019),[u,...f]=a;for(let d=1;d<f.length;d++)n.triangle(u,f[d],f[d-1],l)}for(const[c,a]of i.outer.entries()){const l=t.outline(a,i.outer[(c+1)%i.outer.length]);for(let u=1;u<l.length;u++){const f=l[u-1],d=l[u],h=[f[0],f[1]-.09,f[2]],p=[d[0],d[1]-.09,d[2]];e.quad([f[0],t.eaves-.1,f[2]],[d[0],t.eaves-.1,d[2]],p,h,r),e.quad(h,p,d,f,o)}}}const Cf=new Map([["bare_rock","rock"],["rock","rock"],["scree","scree"],["shingle","scree"],["sand","sand"],["dune","sand"],["beach","sand"],["desert","desert"],["scrub","scrub"],["heath","scrub"],["shrub","scrub"]]),El={rock:"#8a8175",scree:"#a3917d",sand:"#c5b28d",desert:"#ad9270",scrub:"#817b56"};function LE(n,e={}){const t=[e.natural,n.class,n.subtype].find(i=>Cf.has(i));return t==="beach"&&["gravel","shingle","pebbles","stone"].includes(e.surface??n.surface)?"scree":Cf.get(t)??null}const au=n=>n==="rock"||n==="scree"||n==="sand";function Pf(n){return{rock:0,scree:1,sand:2,scrub:3,desert:4}[n.kind]*2+ +(n.source==="OpenFreeMap")}function cu(n,e){if(!n?.length)return()=>{};const t=Pt(e);for(const i of n.toSorted((s,r)=>Pf(s)-Pf(r)))t.add(i,i.box);return(i,s)=>t.at(i,s).find(r=>We(r.box,i,s)&&et(i,s,r))?.kind}function Lf(n){let e=0;for(let t=0,i=n.length-1;t<n.length;i=t++)e+=n[i][0]*n[t][1]-n[t][0]*n[i][1];return e/2}function db(n,e,t){let i=!1;for(let s=0,r=n.length-1;s<n.length;r=s++){const[o,c]=n[s],[a,l]=n[r];c>t!=l>t&&e<(a-o)*(t-c)/(l-c)+o&&(i=!i)}return i}function pb(n,e,t){let i=1/0;for(let s=0,r=n.length-1;s<n.length;r=s++){const[o,c]=n[r],[a,l]=n[s],u=a-o,f=l-c,d=u*u+f*f||1,h=Math.min(1,Math.max(0,((e-o)*u+(t-c)*f)/d));i=Math.min(i,Math.hypot(e-(o+u*h),t-(c+f*h)))}return i}const _p=[2.6,5.2],Go={bay:_p,angle:90,islands:!0,lamps:!0};function mb(n){return n.aisle!==void 0?n.aisle:(n.angle??90)===90?7:4.5}const Gs=.4,gb=2.2,Ho=.3,vb=7,xb=1.2;function Df(n,e={},t=[],i=n){const s={lines:[],islands:[],lamps:[],bays:[]};if(n.length<3)return s;const[r,o]=e.bay??Go.bay,c=e.angle??Go.angle,a=Math.max(3,mb(e)),l=e.islands??Go.islands,u=e.lamps??Go.lamps;if(r<1||o<2)return s;const f=c*Math.PI/180,d=Math.sin(f),h=Math.abs(Math.cos(f))<1e-9?0:Math.cos(f),p=o*d,v=r/d,m=o*h,g=_b(i),[y,x]=g.a,M=g.dx,w=g.dz,_=-w,S=M,E=(G,q)=>[y+M*G+_*q,x+w*G+S*q],C=n.map(([G,q])=>[(G-y)*M+(q-x)*w,(G-y)*_+(q-x)*S]),b=Math.min(...C.map(G=>G[1]))+Gs,A=Math.max(...C.map(G=>G[1]))-Gs;if(A-b<p+a)return s;const P=[];let T=b;for(P.push({v0:T,v1:T+p,rows:[{v0:T,v1:T+p,facing:1}]}),T+=p+a;T+2*p+a<=A+1e-6;)P.push({v0:T,v1:T+2*p,rows:[{v0:T,v1:T+p,facing:-1},{v0:T+p,v1:T+2*p,facing:1}]}),T+=2*p+a;T+p<=A+1e-6?(P.push({v0:T,v1:T+p,rows:[{v0:T,v1:T+p,facing:-1}]}),T+=p):T-=a;const L=Math.max(0,A-T)/2;for(const G of P){G.v0+=L,G.v1+=L;for(const q of G.rows)q.v0+=L,q.v1+=L}const R=t.map(G=>bb(n,G)),I=(G,q,z)=>R.some(X=>{const Y=(G-X.at[0])*X.tx+(q-X.at[1])*X.tz,Z=(G-X.at[0])*X.nx+(q-X.at[1])*X.nz;return Math.abs(Y)<vb/2+xb&&Z>-1&&Z<z}),U=p+Gs+L+1.5,N=(G,q)=>db(n,G,q)&&pb(n,G,q)>Gs-.15,B=Math.max(a,6),V=P.filter(G=>G.rows.length===2);for(const G of P){const q=yb(C,G.v0+.01,G.v1-.01);if(!q)continue;const z=q[0]+Gs+B,X=q[1]-Gs-B,Y=l?gb:0,Z=z+Y,te=X-Y-m,K=Math.floor((te-Z)/v+1e-6);if(K<2)continue;const se=Z+(te-Z-K*v)/2,oe=l?[{u0:se-Y,u1:se},{u0:se+K*v+m,u1:se+K*v+m+Y}]:[],W=u&&(V.length===0||V.indexOf(G)%2===0);for(const ae of oe){const Ie=[E(ae.u0,G.v0+Ho),E(ae.u1,G.v0+Ho),E(ae.u1,G.v1-Ho),E(ae.u0,G.v1-Ho)];if(!Ie.some(([be,F])=>!N(be,F)||I(be,F,U))&&(s.islands.push(Ie),W)){const be=E((ae.u0+ae.u1)/2,(G.v0+G.v1)/2),F=ae.u0<se?1:-1;s.lamps.push({at:be,yaw:Math.atan2(M*F,w*F)})}}if(!l&&W)for(const[ae,Ie]of[[se-.6,1],[se+K*v+m+.6,-1]]){const be=G.rows.length===2?G.rows[0].v1:G.rows[0].facing===1?G.v0+.3:G.v1-.3,F=E(ae,be);N(F[0],F[1])&&!I(F[0],F[1],U)&&s.lamps.push({at:F,yaw:Math.atan2(M*Ie,w*Ie)})}const Me=G.rows.map(ae=>{const Ie=ae.facing===1?ae.v0:ae.v1,be=ae.facing===1?ae.v1:ae.v0,F=[];for(let k=0;k<K;k++){const j=se+k*v,le=[E(j,Ie),E(j+v,Ie),E(j+v+m,be),E(j+m,be)],ue=le.every(([re,xe])=>N(re,xe))&&!le.some(([re,xe])=>I(re,xe,U))&&(!e.acceptBay||e.acceptBay(le));F.push(ue)}if(e.acceptBay){const k=F.slice();for(let j=0;j<K;j++)!k[j-1]&&!k[j+1]&&(F[j]=!1)}for(let k=0;k<K;k++){if(!F[k])continue;const j=se+k*v,le=E(j+v/2+m/2,(Ie+be)/2),ue=-(M*m+_*(be-Ie)),re=-(w*m+S*(be-Ie));s.bays.push({at:le,yaw:Math.atan2(ue,re)})}for(let k=0;k<=K;k++){if(!F[k-1]&&!F[k])continue;const j=se+k*v;s.lines.push([E(j,Ie),E(j+m,be)])}return{keep:F,vb:Ie}}),fe=Me[0].vb;let me=-1;for(let ae=0;ae<=K;ae++){const Ie=ae<K&&Me.some(be=>be.keep[ae]);Ie&&me<0&&(me=ae),!Ie&&me>=0&&(s.lines.push([E(se+me*v,fe),E(se+ae*v,fe)]),me=-1)}}return s}function _b(n){let e=0,t=-1;for(let r=0;r<n.length;r++){const o=n[r],c=n[(r+1)%n.length],a=Math.hypot(c[0]-o[0],c[1]-o[1]);a>t&&(t=a,e=r)}const i=n[e],s=n[(e+1)%n.length];return{a:i,dx:(s[0]-i[0])/t,dz:(s[1]-i[1])/t}}function Mb(n,e){const t=[];for(let s=0;s<n.length;s++){const r=n[s],o=n[(s+1)%n.length];(r[1]<=e&&o[1]>e||o[1]<=e&&r[1]>e)&&t.push(r[0]+(e-r[1])/(o[1]-r[1])*(o[0]-r[0]))}t.sort((s,r)=>s-r);let i=null;for(let s=0;s+1<t.length;s+=2)(!i||t[s+1]-t[s]>i[1]-i[0])&&(i=[t[s],t[s+1]]);return i}function yb(n,e,t){let i=-1/0,s=1/0;const r=[e,t,(e+t)/2,...n.map(o=>o[1]).filter(o=>o>e&&o<t)];for(const o of r){const c=Mb(n,o);if(!c)return null;i=Math.max(i,c[0]),s=Math.min(s,c[1])}return s>i?[i,s]:null}function bb(n,e){let t=0,i=1/0;for(let l=0;l<n.length;l++){const u=n[l],f=n[(l+1)%n.length],d=f[0]-u[0],h=f[1]-u[1],p=d*d+h*h;if(p<1e-9)continue;const v=Math.max(0,Math.min(1,((e[0]-u[0])*d+(e[1]-u[1])*h)/p)),m=Math.hypot(u[0]+d*v-e[0],u[1]+h*v-e[1]);m<i&&(i=m,t=l)}const s=n[t],r=n[(t+1)%n.length],o=Math.hypot(r[0]-s[0],r[1]-s[1])||1,c=(r[0]-s[0])/o,a=(r[1]-s[1])/o;return{at:[e[0],e[1]],tx:c,tz:a,nx:-a,nz:c}}const Mp=.1,yp="#5a5c58",If=.12,Hs=n=>n.map((e,t)=>[e,n[(t+1)%n.length]]),bp=(n,e,t)=>n.map((i,s)=>i+(e[s]-i)*t);function Vo([n,e],[t,i],[s,r]){const o=s-t,c=r-i,a=o*o+c*c||1,l=Math.max(0,Math.min(1,((n-t)*o+(e-i)*c)/a));return Math.hypot(n-t-l*o,e-i-l*c)}function Nc(n,e,t,i,s){return!Ia(n,e,t,i).length&&Math.min(Vo(n,t,i),Vo(e,t,i),Vo(t,n,e),Vo(i,n,e))>s}function Uf(n,e,t,i,s){const r=kt([n,e]);return!t.every(([o,c])=>Nc(n,e,o,c,.14))||i.some(({polygon:o,edges:c})=>Ne(r,o.box,.18)&&(et(...n,o)||c.some(([a,l])=>!Nc(n,e,a,l,.18))))?!1:s.every(({c:o,d:c,width:a,box:l})=>!Ne(r,l,a)||Nc(n,e,o,c,a))}function Sb(n,e){const t=e.flatMap(([u,f,d,h,p])=>{const v=Math.hypot(d-u,h-f),m=bp([u,f],[d,h],.5);return v<3.5||v>10.9||p<.69||!et(...m,n)?[]:[{dx:(d-u)/v,dz:(h-f)/v,length:v,center:m}]});if(t.length<8)return null;let i=[];for(const{dx:u,dz:f}of t){const d=t.filter(h=>Math.abs(h.dx*u+h.dz*f)>.993);d.length>i.length&&(i=d)}if(i.length<Math.max(8,t.length*.74))return null;const[{dx:s,dz:r,center:o}]=i,c=([u,f])=>-r*u+s*f,a=([u,f])=>s*u+r*f,l=[];for(const u of i){const f=i.reduce((d,h)=>{const p=Math.abs(c(h.center)-c(u.center));return p>=2.25&&p<=3.1&&Math.abs(a(h.center)-a(u.center))<1.1?Math.min(d,p):d},1/0);f!==1/0&&l.push(f)}return l.length<6?null:(l.sort((u,f)=>u-f),{sides:[o,[o[0]-r,o[1]+s]],bay:[l[Math.floor(l.length/2)],_p[1]]})}function wb(n,e,t,i=null){const s={lines:[],islands:[],lamps:[],imageryAligned:!1},r=n.box??kt(n.outer),[o,c,a,l]=r;if(n.outer.length<3||Math.abs(Lf(n.outer))<140||Math.max(a-o,l-c)>1600||!Ne(r,t)||/grass|grass_paver|dirt|ground|sand|gravel|unpaved|mulch/i.test(n.surface??""))return s;const u=Lf(n.outer)>0?n.outer:[...n.outer].reverse(),f=Hs(u),d=[...f,...(n.holes??[]).flatMap(Hs)],h=[...e.buildings??[],...e.water??[],...e.courts??[],...i?.islands??[]].filter(b=>Ne(b.box,r,.18)).map(b=>({polygon:b,edges:[...Hs(b.outer),...(b.holes??[]).flatMap(Hs)]})),p=[],v=[];for(const b of e.roads??[]){if(b.bridge)continue;const A=b.width*.5+.35;if(Ne(b.box,r,A))for(let D=1;D<b.points.length;D++){const P=b.points[D-1],T=b.points[D],L=kt([P,T]);if(Ne(L,r,A)&&(v.push({c:P,d:T,width:A,box:L}),!b.walk))for(const[R,I]of f)for(const U of Ia(P,T,R,I)){const N=bp(P,T,U);p.some(B=>Math.hypot(N[0]-B[0],N[1]-B[1])<1)||p.push(N)}}}const m=b=>{if(!b.every(D=>et(...D,n))||!Hs(b).every(([D,P])=>Uf(D,P,d,h,v)))return!1;const A={outer:b,holes:[],box:kt(b)};return!(n.holes??[]).some(D=>D.some(P=>et(...P,A)))&&!h.some(({polygon:D})=>Ne(A.box,D.box)&&D.outer.some(P=>et(...P,A)))&&!v.some(({c:D,d:P,box:T})=>Ne(A.box,T,.1)&&(et(...D,A)||et(...P,A)))},y=o>=t[0]&&c>=t[1]&&a<=t[2]&&l<=t[3]&&Sb(n,i?.lines??[]),x=y?Df(u,{bay:y.bay,acceptBay:m},p,y.sides):null,M=x?.bays.length>=6,w=M?x:Df(u,{acceptBay:m},p),_=w.lines.filter(([b,A])=>hi(b,A,t)).map(([b,A])=>[...b,...A]),S=w.islands.map(b=>({outer:b,holes:[],box:kt(b),finish:"turf",representative:!0})).filter(b=>Ne(b.box,t)&&b.outer.every(A=>et(...A,n))&&Hs(b.outer).every(([A,D])=>Uf(A,D,d,h,v))&&!(n.holes??[]).some(A=>A.some(D=>et(...D,b)))&&!h.some(({polygon:A})=>A.outer.some(D=>et(...D,b)))),E=(e.landmarks??[]).filter(b=>b.kind==="street_lamp"||b.kind==="floodlight"),C=w.lamps.filter(({at:b})=>We(t,...b)&&S.some(A=>et(...b,A))&&!E.some(A=>A.point&&Math.hypot(b[0]-A.point[0],b[1]-A.point[1])<9));return{lines:_,islands:S,lamps:C,imageryAligned:M}}function Sp(n,{lines:e,islands:t}){return e.some(([i,s,r,o])=>et((i+r)*.5,(s+o)*.5,n))||t.some(i=>i.outer.some(s=>et(...s,n)))}const yn=new ie;class it{constructor(e=!1){this.positions=[],this.colors=[],this.uv=e?[]:null}triangle(e,t,i,s,r,o){if(o){const[c,a,l]=o;(this.normalOverrides??=[]).push([this.positions.length,[c[0],c[1],c[2],a[0],a[1],a[2],l[0],l[1],l[2]]])}if(this.positions.push(e[0],e[1],e[2],t[0],t[1],t[2],i[0],i[1],i[2]),Array.isArray(s))for(const c of s)this.colors.push(c.r,c.g,c.b);else if(s){const{r:c,g:a,b:l}=s;this.colors.push(c,a,l,c,a,l,c,a,l)}if(this.uv)if(r){const[c,a,l]=r;this.uv.push(c[0],c[1],a[0],a[1],l[0],l[1])}else this.uv.push(-1,-1,-1,-1,-1,-1)}quad(e,t,i,s,r,o,c){this.triangle(e,t,i,r,o&&[o[0],o[1],o[2]],c&&[c[0],c[1],c[2]]),this.triangle(e,i,s,r,o&&[o[0],o[2],o[3]],c&&[c[0],c[2],c[3]])}flatPolygon(e,t,i){for(const s of ki(e)){const r=s.map(([o,c])=>[o,t(o,c),c]);this.triangle(...r.reverse(),i)}}terrainPolygon(e,t,i,s){Vi(this,ki(e),t,s,i)}draped(e,t,i,s,r=9,o){this.drapedRings(ki(e).map(c=>ro(c,t)),i,s,r,o)}drapedRings(e,t,i,s,r){const o=(l,u)=>[(l[0]+u[0])*.5,(l[1]+u[1])*.5],c=(l,u)=>Math.hypot(l[0]-u[0],l[1]-u[1]),a=(l,u,f,d)=>{const h=c(l,u),p=c(u,f),v=c(f,l);if(Math.max(h,p,v)<=s||d>=12){const m=typeof i=="function"?[i(...l),i(...f),i(...u)]:i;this.triangle([l[0],t(...l),l[1]],[f[0],t(...f),f[1]],[u[0],t(...u),u[1]],m,r&&[r(...l),r(...f),r(...u)])}else if(h>=p&&h>=v){const m=o(l,u);a(l,m,f,d+1),a(m,u,f,d+1)}else if(p>=v){const m=o(u,f);a(l,u,m,d+1),a(l,m,f,d+1)}else{const m=o(f,l);a(l,u,m,d+1),a(m,u,f,d+1)}};for(const l of e)for(let u=1;u<l.length-1;u++)a(l[0],l[u],l[u+1],0)}mesh(e){if(!this.positions.length)return null;const t=new dt;if(t.setAttribute("position",new Ke(this.positions,3)),this.colors.length&&t.setAttribute("color",new Ke(this.colors,3)),this.uv&&t.setAttribute("uv",new Ke(this.uv,2)),t.computeVertexNormals(),this.normalOverrides){const i=t.attributes.normal.array;for(const[s,r]of this.normalOverrides)i.set(r,s)}return new Wt(t,e)}}function hs(n,e){const t=Pt(e);for(const i of n)t.add(i,i.box);return(i,s)=>t.at(i,s).find(r=>We(r.box,i,s)&&et(i,s,r))}function wp(n,e,t,i){const{bounds:[s,r,o,c],side:a,heights:l}=n,u=[],f=[],d=[],h=new ie("#667c4c"),p=new ie("#63764a"),v=new ie("#4e5c3b"),m={},g=new ie,y=new Map(Object.entries(El).map(([T,L])=>[T,new ie(L)])),x=!!t.naturalGround?.length,M=Math.min(3.5,(o-s)/(a-1)*.78),w=cu(t.naturalGround,[s-M,r-M,o+M,c+M]),_=hs(t.woods,n.bounds),S=hs(t.land,n.bounds),E=[[0,0,.28],[-1,0,.12],[1,0,.12],[0,-1,.12],[0,1,.12],[-.71,-.71,.06],[.71,-.71,.06],[-.71,.71,.06],[.71,.71,.06]],C=new ie;for(let T=0;T<a;T++)for(let L=0;L<a;L++){const R=T*a+L,I=s+L*(o-s)/(a-1),U=r+T*(c-r)/(a-1);u.push(I,l[R],U);const N=_(I,U),B=!!S(I,U),{r:V,g:G,b:q}=mp(I,U,{maintenanceClass:B?"lawn":"rough"},m),z=N?v:g.copy(B?h:p).lerp(yn.setRGB(V,G,q),.69);let X=0,Y=0,Z=0;if(C.setRGB(0,0,0),x)for(const[te,K,se]of E){const oe=w(I+te*M,U+K*M),W=au(oe),Me=(!N||W)&&y.get(oe);Me&&(C.r+=Me.r*se,C.g+=Me.g*se,C.b+=Me.b*se,X+=se,Y+=W?se:0,Z+=se*(oe==="scrub"?.62:1))}f.push(C.r+z.r*(1-X),C.g+z.g*(1-X),C.b+z.b*(1-X)),d.push(Z,Y)}const b=new dt;b.setAttribute("position",new Ke(u,3)),b.setAttribute("color",new Ke(f,3)),b.setAttribute("uv",new Ke(d,2));const{indices:A,ranges:D}=i??ry(n,t);b.setIndex(new nt(A.slice(0,D[0].count),1)),b.computeVertexNormals(),b.setIndex(new nt(A,1)),b.setDrawRange(0,D[0].count);const P=new Wt(b,e);return P.userData.terrainDetail={ranges:D,level:0},P.receiveShadow=!0,P}function ce(n){const e=Math.sin(n*78.233+17.713)*43758.5453;return e-Math.floor(e)}function kf(n,e,t,i,s,r){const o=n.roofShape||(r?"gabled":s&&(ce(i+19)<.6?"gabled":"hipped"));if(t<2.8||(o?!["gabled","hipped","pyramidal"].includes(o):e>340||t<3.6||ce(i+6)<.16))return null;const c=vp(r?{...n,roofOrientation:r.orientation}:n);if(!c)return null;const{a,b:l,c:u,d:f,span:d,width:h}=c,p=Math.min(n.roofHeight||h*.24,t*.66,n.roofShape?18:2.85),v=[(a[0]+f[0])*.5,(a[1]+f[1])*.5],m=[(l[0]+u[0])*.5,(l[1]+u[1])*.5],g=o==="pyramidal"?.5:o==="hipped"?Math.min(.46,h*.42/d):0,y=v.map((M,w)=>M+(m[w]-M)*g),x=m.map((M,w)=>M+(v[w]-M)*g);return{...c,pitch:p,ridgeA:y,ridgeB:x,inset:g}}function Eb(n,e,t,i,s,r){const{eaves:o,level:c,crossing:a}=i,l=([p,v])=>[p,c([p,v]),v],u=s.clone().multiplyScalar(.94);for(const p of ki(t))for(const v of a?[1,-1]:[1]){const m=Qo(p,a,v);if(m.length<3)continue;const[g,...y]=m.map(l);for(let x=1;x<y.length;x++)n.triangle(g,y[x],y[x-1],v===1?s:u)}const f=r.clone().multiplyScalar(.76),d=o-.14,h=([p,v,m])=>[p,v-.11,m];for(const p of[t.outer,...t.holes])for(let v=0;v<p.length;v++){const m=p[v],g=p[(v+1)%p.length],y=nb(m,g,a),x=y?[m,y,g]:[m,g];for(let M=1;M<x.length;M++){const w=l(x[M-1]),_=l(x[M]),S=h(w),E=h(_);e.quad([w[0],d,w[2]],[_[0],d,_[2]],E,S,r),e.quad(S,E,_,w,f)}}}function Ab(n,e,t,i,s,r,o,c){const{a,b:l,c:u,d:f,inset:d,width:h,pitch:p}=t,v=[a,l,u,f],m=ib(v,c),g=[],y=Math.min(.17,2*p*c/h);for(let S=0;S<4;S++){const[E,C]=v[S],[b,A]=m[S];if(g.push([[E,i,C],[b,i-y,A]]),!d&&S%2===1){const D=S===1?t.ridgeB:t.ridgeA,P=m[(S+1)%4];g.push([[D[0],s,D[1]],[(b+P[0])*.5,s,(A+P[1])*.5]])}}const x=.125,M=([S,E,C])=>[S,E-x,C],w=r.clone().multiplyScalar(.67),_=o.clone().multiplyScalar(.72);for(let S=0;S<g.length;S++){const[E,C]=g[S],[b,A]=g[(S+1)%g.length];n.quad(E,b,A,C,r),e.quad(C,A,M(A),M(C),w),e.quad(M(C),M(A),M(b),M(E),_)}}function Tb(n,e,t,i,s,r,o){const{outer:c,holes:a,roofShape:l,roofHeight:u}=e;if(e.part||e.minHeight>.2||a.length||c.length<5||c.length>16||t<60||t>(o?500:410)||i<3.5||i>9.5||(l?l!=="hipped":!o&&!Ua(e)))return null;const f=c.map(([S,E],C)=>{const[b,A]=c[(C+1)%c.length];return{x:S,z:E,dx:b-S,dz:A-E,length:Math.hypot(b-S,A-E)}}).filter(S=>S.length>1e-4);if(f.length<5)return null;const d=f.reduce((S,E)=>S.length>=E.length?S:E),h=d.dx/d.length,p=d.dz/d.length,v=({dx:S,dz:E,length:C})=>Math.min(Math.abs(S*h+E*p),Math.abs(E*h-S*p))/C<.12,m=f.reduce((S,E)=>S+E.length,0),g=f.reduce((S,E)=>S+(v(E)?E.length:0),0);if(m-g>Math.min(3,m*.075))return null;const y=(S,E)=>{let C=1/0;for(const b of f){const{dx:A,dz:D,length:P}=b,T=S-b.x,L=E-b.z,R=Math.max(0,Math.min(1,(T*A+L*D)/(P*P))),I=T-A*R,U=L-D*R;C=Math.min(C,Math.max(Math.abs(I*h+U*p),Math.abs(U*h-I*p)))}return Math.max(0,C-1e-8)},x=new it;x.draped(e,e.box,y,null,1.65);let M=0;for(let S=1;S<x.positions.length;S+=3)M=Math.max(M,x.positions[S]);if(M<1.45)return null;const w=u?Math.min(u,i*.63):Math.min(2.6,i*.36,M*.46),_=s-w;for(let S=0;S<x.positions.length;S+=9){const E=C=>[x.positions[C],_+x.positions[C+1]/M*w,x.positions[C+2]];n.triangle(E(S),E(S+3),E(S+6),r)}return _}function Rb(n,e,t){const{bounds:[i,s,r,o],side:c}=t,a=c-1,l=([g,y])=>[(g-i)*a/(r-i),(y-s)*a/(o-s)],[u,f]=l(n),[d,h]=l(e),p=[0,1],v=[[u,d,a],[f,h,a],[u+f,d+h,2*a]];for(const[g,y,x]of v){const M=Math.max(0,Math.ceil(Math.min(g,y))),w=Math.min(x,Math.floor(Math.max(g,y)));if(g!==y)for(let _=M;_<=w;_++){const S=(_-g)/(y-g);S>1e-7&&S<1-1e-7&&p.push(S)}}p.sort((g,y)=>g-y);const m=p.filter((g,y)=>!y||g-p[y-1]>1e-7).map(g=>{const y=n[0]+(e[0]-n[0])*g,x=n[1]+(e[1]-n[1])*g;return{x:y,z:x,y:Ve(t,y,x),fraction:g}});return m.filter(({y:g,fraction:y},x)=>{const M=m[x-1],w=m[x+1];if(!M||!w)return!0;const _=M.y+(w.y-M.y)*(y-M.fraction)/(w.fraction-M.fraction);return Math.abs(g-_)>.01})}function Cb(n,e,t,i,s,r,o){const c=e.a.map((a,l)=>(a+e.c[l])*.5);for(const a of[e.a,e.b,e.c,e.d]){const l=Math.hypot(c[0]-a[0],c[1]-a[1]),[u,f]=a.map((m,g)=>m+(c[g]-m)*Math.min(.22,.32/l)),d=.105,h=[u-d,f-d,u+d,f+d],p=[[h[0],h[1]],[h[2],h[1]],[h[2],h[3]],[h[0],h[3]]];if(!p.every(m=>et(...m,t)))continue;const v=Math.min(...p.map(m=>s(...m)))-.08;for(const[m,[g,y]]of p.entries()){const[x,M]=p[(m+1)%p.length];n.quad([g,v,y],[x,v,M],[x,i,M],[g,i,y],r)}o.push({footprint:{outer:p,holes:[],box:h},bottom:v,top:i,eaves:i,facets:null})}}function*Pb(n,e,t,i=1/0,s=[]){const r=new it(!0),o=new it,c=new Map,a=[],l=["#d2c9b8","#c7bcab","#b09583","#a29c90","#dbd0b6","#b2b2a5"],u=["#4c4b46","#64645d","#5b6260","#4b4f48","#705f57","#7e7064"],f={brick:"#a27d6c",wood:"#bbb099",stone:"#a09a8b",concrete:"#aaa79f",plaster:"#cdc4b2",stucco:"#cbbda5"},d=[],h=new Map,p=new Map,v=new Map,m=new Map,g=[],y=new Map(s.map(P=>[P.index,P])),x=qy(n,e.bounds),M=Vy(n,e.bounds),w=(n.courts??[]).filter(P=>su(P)||/tennis|pickleball|basketball/.test(P.sport??""));let _=0,S=0,E=0,C=0;const b=(P,T)=>Ve(e,P,T);let A=performance.now()+i;for(const[P,T]of n.buildings.entries()){if(P&&performance.now()>=A&&(yield,A=performance.now()+i),T.towerReplacement)continue;const{outer:L,holes:R,box:I}=T,U=T.area??(I[2]-I[0])*(I[3]-I[1]);if(U<.25||!Number.isFinite(U))continue;const N=I[0]*.6+I[1]*1.3,B=/^(roof|shelter|pavilion)$/.test(T.kind)&&!T.part&&!T.hasParts&&(T.levels??0)<2&&U>=10&&U<=350&&!R.length?vp(T):null,V=B||/shed|barn|garage|dugout|storage/.test(T.kind)||!T.kind&&U<65&&(T.levels??0)<2&&w.some(Pe=>Ne(Pe.box,I,6)),G=V?null:x(T);let q=1/0,z=-1/0;for(const[Pe,H]of L){const de=b(Pe,H);q=Math.min(q,de),z=Math.max(z,de)}const X=(q+z)*.5,Y=Math.min(229,T.minHeight||0),Z=B?3.25+ce(N)*.75:V?2.4+ce(N)*.65:U>900?6.7:3.4+ce(N)*2.5,te=Math.max(Y+.35,Math.min(230,T.height||Y+(T.levels*3.15||Z))),K=X+te,se=Object.hasOwn(f,T.facadeMaterial)?f[T.facadeMaterial]:"",oe=yn.set(T.facadeColor||se||l[Math.floor(ce(N+2)*l.length)]).clone(),W=yn.set(T.roofColor||u[Math.floor(ce(N+5)*u.length)]).clone(),Me=o.positions.length,fe=G||Ua(T),me=kf(T,U,te-Y,N,fe),ae=y.get(P),be=ae&&!T.roofShape&&!T.roofOrientation&&!T.part&&!T.hasParts&&(ae.orientation==="along"||ae.orientation==="across")&&ae.confidence>=.8?kf(T,U,te-Y,N,fe,ae):null;be&&!T.roofHeight&&(be.pitch=me?.pitch??Math.min(be.pitch,Math.max(.35,te-Y-2.85)));const F=be??me;F&&B&&!T.roofHeight&&(F.pitch=Math.min(F.pitch,Math.max(.18,K-z-2.48)));const k=F?null:hb(T,U,te-Y,K,fe),j=F||k?null:tb(T,U,te-Y,K),le=F||j||k?null:Tb(o,T,U,te-Y,K,W,G),ue=G&&(F||k||le!==null);le!==null&&E++;const re=k?.eaves??j?.eaves??le??K-(F?.pitch??0),xe=(Pe,H)=>[Pe[0],H,Pe[1]];if(F){const{a:Pe,b:H,c:de,d:pe,inset:ve}=F,ye=xe(F.ridgeA,K),Oe=xe(F.ridgeB,K),[Ye,ct,wt,rt]=[Pe,H,de,pe].map(gt=>xe(gt,re));ve===.5?(o.triangle(Ye,ye,ct,W),o.triangle(rt,wt,ye,W)):(o.quad(Ye,ye,Oe,ct,W),o.quad(rt,wt,Oe,ye,W.clone().multiplyScalar(.92))),ve?(o.triangle(Ye,rt,ye,W),o.triangle(wt,ct,Oe,W)):(r.triangle(Ye,rt,ye,oe),r.triangle(wt,ct,Oe,oe))}else k?(fb(o,r,k,T,W,oe),C++):j?Eb(o,r,T,j,W,oe):le===null&&o.flatPolygon(T,()=>K,W);if(Me===o.positions.length)continue;let ge=0;if(F&&!T.part&&!T.hasParts&&Y<.2&&te<=13&&U<=520){const Pe=Math.min(.32,Math.max(.14,F.width*.031)),[H,de,pe,ve]=I,ye=Pe*2.6;We(e.bounds,H-ye,de-ye)&&We(e.bounds,pe+ye,ve+ye)&&!n.buildings.some(Oe=>Oe!==T&&Ne(I,Oe.box,ye))&&(ge=Pe,Ab(o,r,F,re,K,W,oe,ge))}(j||k||ge||be)&&m.set(T.id,{id:T.id,box:I,source:T.source,profile:j?T.roofShape:null,...k?{compoundRoof:{parts:k.parts,coverage:k.coverage,basis:"footprint-fitted representative roof"}}:{},roofHeight:K-re,eaveDepth:ge,...be?{ridgeEvidence:{...ae,changed:!me||me.inset!==0||ae.orientation==="across"}}:{}}),T.roofColor||p.set(P,[Me,o.positions.length]);const we=oe.clone().multiplyScalar(.66),Ue=oe.clone().multiplyScalar(.74);if(B&&re-q>=2.05&&re-z<=5.8){const Pe=re-.13;r.flatPolygon(T,()=>Pe,Ue);for(const[H,[de,pe]]of L.entries()){const[ve,ye]=L[(H+1)%L.length];r.quad([de,Pe,pe],[ve,Pe,ye],[ve,re,ye],[de,re,pe],Ue)}Cb(r,B,T,Pe,b,we,g),g.push({footprint:{outer:L,holes:R,box:I},bottom:Pe,top:K,eaves:re,facets:F||j||k||le!==null?Float32Array.from(o.positions.slice(Me,o.positions.length)):null}),m.set(T.id,{...m.get(T.id),id:T.id,box:I,source:T.source,openShelter:!0}),_++,d.push(T);continue}const He=Y>.2,he=Math.min(re-.2,X+(He?Y+.12:.44)),ot=te<=10&&(ue||Fy(T,U,F||j||k,V)),Ge=!V&&(Oy(T,U,te)??(ot?"house":null)),Be=Ge==="house"&&(!T.facadeMaterial||/^(wood|siding|vinyl)$/.test(T.facadeMaterial)),Ce=Ge?Math.sign(L.reduce((Pe,[H,de],pe)=>{const[ve,ye]=L[(pe+1)%L.length];return Pe+H*ye-de*ve},0)):0,Ae=Ce?M(T,Ge,Ce,G?.frontEdge):-1;let Fe;if(Ce){const[Pe,H,de,pe]=I,ve=`${Math.floor((Pe+de)/192)},${Math.floor((H+pe)/192)}`;Fe=c.get(ve),Fe||(Fe=new Wy,c.set(ve,Fe))}let st=0,at=!1,je;for(const Pe of[L,...R])for(let H=0;H<Pe.length;H++){const de=Pe[H],pe=Pe[(H+1)%Pe.length],[ve,ye]=de,[Oe,Ye]=pe,ct=Math.hypot(Oe-ve,Ye-ye);if(!ct)continue;if(He){const Mt=X+Y;r.quad([ve,Mt,ye],[Oe,Mt,Ye],[Oe,he,Ye],[ve,he,ye],we)}else{const Mt=Rb(de,pe,e),qi=({x:kn,y:$i,z:O})=>[kn,Math.min($i-.42,he-.04),O];for(let kn=1;kn<Mt.length;kn++){const $i=Mt[kn-1],O=Mt[kn];r.quad(qi($i),qi(O),[O.x,he,O.z],[$i.x,he,$i.z],we)}}const wt=re-.14-he,rt=Math.max(1,Math.round(ct/(U>900?4.3:2.65))),gt=Math.max(1,Math.min(T.levels||Math.round(wt/2.9),Math.floor(wt/2.2))),on=Ce&&Pe===L&&ct>=2.7,_s=on&&Ae===H,Ms=_s?Math.max(he,Math.min(re-2.05,b((ve+Oe)*.5,(ye+Ye)*.5)+.15)):he,vn=on?Math.min(gt,Ge==="house"?3:_s?2:1):0,ys=Ms+(re-.14-Ms)*vn/gt,Xi=(Mt,qi,kn)=>r.quad([ve,Mt,ye],[Oe,Mt,Ye],[Oe,qi,Ye],[ve,qi,ye],oe,kn),ao=ct>2.1&&wt>2.1&&!V;if(vn){const Mt=ys-he;Xi(he,ys,Be?[[-2,0],[-2-ct,0],[-2-ct,Mt],[-2,Mt]]:null)}if(vn<gt){const Mt=gt-vn;Xi(vn?ys:he,re-.14,ao?[[0,0],[rt,0],[rt,Mt],[0,Mt]]:null)}if(j||r.quad([ve,re-.14,ye],[Oe,re-.14,Ye],[Oe,re,Ye],[ve,re,ye],Ue),vn){const Mt=zy(r,Fe,{start:de,end:pe,sign:Ce,sill:Ms,height:re-.14-Ms,floors:gt,detailedFloors:vn,wallColor:oe,spacingShift:ce(N+H+3)-.5,ground:b,front:_s,style:Ge});st+=Mt.windows,at||=Mt.entry,je??=Mt.entryPoint}}st&&S++,(st||at)&&v.set(T.id,{style:Ge,windows:st,entryPoint:je}),ue&&h.set(T.id,{roof:F&&!F.inset?"gable":"hip",entry:at}),_++,d.push(T),g.push({footprint:{outer:L,holes:R,box:I},bottom:He?X+Y:q-.2,top:K,eaves:re,facets:F||j||k||le!==null?Float32Array.from(o.positions.slice(Me,o.positions.length)):null})}for(const P of c.values())P.glazing.length&&(performance.now()>=A&&(yield,A=performance.now()+i),a.push(P.mesh(t.windows)));const D=o.mesh(t.roofs);return{rendered:_,renderedFootprints:d,buildingContacts:g,detailedFacades:S,fittedHipRoofs:E,compoundRoofs:C,residentialForms:h,facadeDetails:v,roof:D,roofSpans:p,roofDetails:m,windowMeshes:a,meshes:[r.mesh(t.walls),D,...a].filter(Boolean)}}function Lb(n,e,t){for(const{array:i,itemSize:s}of n)for(let r=0;r<s;r++)if(Math.abs(i[e*s+r]-i[t*s+r])>1e-5)return!1;return!0}function Db(n){if(!n)return null;const{geometry:e}=n,t=e.getAttribute("position").array,i=Object.values(e.attributes),s=t.length/3,r=new Map,o=new Uint32Array(s),c=new Uint32Array(s),a=new Uint32Array(s),l=new Uint32Array(s);let u=0;for(let d=0;d<s;d++){const h=d*3,p=Math.round(t[h]*1e5),v=Math.round(t[h+1]*1e5),m=Math.round(t[h+2]*1e5),g=Math.imul(p,73856093)^Math.imul(v,19349663)^Math.imul(m,83492791),y=r.get(g)??0;let x=y;for(;x;x=a[x-1]){const M=o[x-1],w=M*3;if(Math.round(t[w]*1e5)===p&&Math.round(t[w+1]*1e5)===v&&Math.round(t[w+2]*1e5)===m&&Lb(i,d,M))break}x||(o[u]=d,x=++u,y?(a[l[y-1]-1]=x,l[y-1]=x):(r.set(g,x),l[x-1]=x)),c[d]=x-1}for(const[d,h]of Object.entries(e.attributes)){const{array:p,itemSize:v}=h,m=new Float32Array(u*v);for(let g=0;g<u;g++){const y=o[g];for(let x=0;x<v;x++)m[g*v+x]=p[y*v+x]}e.setAttribute(d,new nt(m,v))}const f=u>=65536?c:new Uint16Array(c);return e.setIndex(new nt(f,1)),n}function Ib(n,e,t,i,s){if(ep(e)){const d=_r(e);my(n,e,t,new ie(d?"#a8a59a":"#646a63"),new ie("#68784b"),i);return}const r=tp(e);if(nu(e)){const h=_r(e)?"#88877d":/^(service|driveway)$/.test(e.kind)?yp:"#575b58";gy(n,e,t,new ie(h),new ie("#68744d"),i,r,s);return}const o=mi(e),c=(d,h)=>Ve(t,d,h)+o,a=Math.max(2,Math.ceil(e.width/2)),l=e.stations.map((d,h)=>{const p=ci(e,h,i);return Array.from({length:a+1},(v,m)=>Hi(p,m/a*(p.left+p.right)-p.left))}),u=yn.set(e.walk?e.paved?"#8a8a7b":"#96845d":e.paved?"#575b58":"#997e58").clone();let f=0;for(let d=0;d<l.length-1;d++){const h=l[d],p=l[d+1],[v,m]=e.stations[d],[g,y]=e.stations[d+1],x=Math.hypot(g-v,y-m),M=(g-v)/(x||1),w=(y-m)/(x||1);for(let _=0;_<a;_++){const S=ro([h[_],p[_],p[_+1],h[_+1]],t.bounds);if(S.length<3)continue;const E=S.map(([b,A])=>[b,c(b,A),A]),C=r?S.map(([b,A])=>[(A-m)*M-(b-v)*w,(b-v)*M+(A-m)*w+f+24+ur.doubleYellow]):null;for(let b=1;b<E.length-1;b++)n.triangle(E[0],E[b],E[b+1],u,C&&[C[0],C[b],C[b+1]])}f+=x}}function Ep(n,e,t,i=null,s=[]){const r=new it(!0),o=new Map;for(const a of n){const l=i?.get(a.id);if(i&&!l)continue;const u=r.positions.length/3;Ib(r,a,e,l,s);const f=r.positions.length/3-u;f&&o.set(a.id,[u,f])}const c=Db(r.mesh(t));return c&&(c.userData.roadSpans=o),c}function Ub(n,e,t){const i=Pt(e);for(const{start:[s,r],end:[o,c],box:a}of n){const l=o-s,u=c-r,f=l*l+u*u;f>1e-4&&i.add([s,r,l,u,f,a],a,23)}return(s,r)=>{let o=529,c=s,a=r;for(const[h,p,v,m,g,[y,x,M,w]]of i.at(s,r)){if(s<y-23||r<x-23||s>M+23||r>w+23)continue;const _=Math.min(1,Math.max(0,((s-h)*v+(r-p)*m)/g)),S=h+_*v,E=p+_*m,C=(s-S)**2+(r-E)**2;C<o&&(o=C,c=S,a=E)}const l=Math.sqrt(o),u=(c-s)/(l||1),f=(a-r)/(l||1),d=l<23?Math.max(0,Math.min(1,(t(c+u*4,a+f*4)-t(c,a))/2.2)):0;return[l,u,f,d]}}function kb(n,e,t,i=null){const s=new it,r=new it,o=new it(!0),c=new it(!0),a=(g,y)=>Ve(e,g,y),l=new Set((n.courtPlans??[]).filter(g=>ou(g,e)).map(g=>g.outline));for(const g of n.parking){const y=g.surface??"",x=/concrete|paving_stones/.test(y)?"#9a9689":/gravel|dirt|ground|sand|unpaved/.test(y)?"#918575":/grass/.test(y)?"#778759":yp;Vi(o,ki(g),e,yn.set(x),Mp)}for(const g of n.courts)if(!l.has(g))if(su(g))/^(clay|dirt|sand|gravel|ground)$/i.test(g.surface??"")?r.draped(g,e.bounds,(y,x)=>a(y,x)+.115,yn.set(dp),5):/^(asphalt|concrete|paved)$/i.test(g.surface??"")&&o.draped(g,e.bounds,(y,x)=>a(y,x)+.115,yn.set("#74746b"),5);else{const y=/tennis|basketball/.test(g.sport)?"#547c73":"#879359";o.draped(g,e.bounds,(x,M)=>a(x,M)+.115,yn.set(y),5)}const u=cp(n.water,e,i,a),f=dy(u,e.bounds),d=f.map(({box:g,level:y})=>({box:g,level:y}));let h,p;if(f.length){const g=e.bounds.map((x,M)=>x+(M<2?-24:24)),y=py(u,g);p=Ub(y,g,a);for(const{rings:x,level:M}of f)c.drapedRings(x,()=>M,null,10);h=Ay(s,n,e,u,y,a)}const v=c.mesh(t.water),m=s.mesh(t.land);if(v){const{position:g,uv:y}=v.geometry.attributes,x=new Float32Array(g.count*3);for(let M=0;M<g.count;M++){const w=g.getX(M),_=g.getZ(M),[S,E,C,b]=p(w,_);y.setXY(M,S,Math.max(0,Math.min(6,g.getY(M)-a(w,_)-.25))),x.set([E,C,b],M*3)}v.geometry.setAttribute("bankData",new nt(x,3)),v.userData.waterPlanes=d}return m&&(m.userData.shoreBank=h),[m,r.mesh(t.soil),o.mesh(t.roads),v].filter(Boolean)}function Nb(n,e,t,i=!1){const s=new it,r=new ie(i?"#c6c5b4":"#dfdfd0"),o=n.flatMap(([a,l,u,f])=>{const d=u-a,h=f-l,p=Math.hypot(d,h);if(p<2.4)return[];const v=-h/p*If/2,m=d/p*If/2;return[[[a+v,l+m],[u+v,f+m],[u-v,f-m],[a-v,l-m]]]});Vi(s,o,e,r,Mp+.013);const c=s.mesh(t.courtMarkings);return c&&(c.receiveShadow=!0),c}const lu=.218;function Ap(n,e,t){const i=new it,s=new it,r=new it,o=new ie("#6e804f"),c=new ie("#ad9875"),a=new ie("#a39e90"),l=a.clone().multiplyScalar(.77),u=(f,d)=>Ve(e,f,d);for(const f of n){const d=f.finish==="turf";Vi(d?i:s,ki(f),e,d?o:c,lu);const h=f.outer,p=Math.sign(h.reduce((m,[g,y],x)=>{const[M,w]=h[(x+1)%h.length];return m+g*w-M*y},0)),v=h.map(([m,g],y)=>{const[x,M]=h.at(y-1),[w,_]=h[(y+1)%h.length],[S,E,C]=np([[x,M],[m,g],[w,_]],1);return[m+S*C*p*.13,g+E*C*p*.13]});for(let m=0;m<h.length;m++){const[g,y]=h[m],[x,M]=h[(m+1)%h.length],[w,_]=v[m],[S,E]=v[(m+1)%h.length];Vi(r,[[[g,y],[x,M],[S,E],[w,_]]],e,a,.239);const C=Math.max(1,Math.ceil(Math.hypot(x-g,M-y)/.85)),b=(A,D)=>{const P=g+(x-g)*A/C,T=y+(M-y)*A/C;return[P,u(P,T)+D,T]};for(let A=0;A<C;A++)r.quad(b(A,.081),b(A+1,.081),b(A+1,.239),b(A,.239),l)}}return[i.mesh(t.terrain),s.mesh(t.soil),r.mesh(t.landmarks)].filter(Boolean)}const Fn=new Rt,Fb=["#688344","#667e43","#57753d","#7b913f","#516638","#668445","#54683c"],Ob=["#485d39","#4b6741","#576c4e","#435b49"],Bb=["#e1d9cb","#f9f6ec","#d7c9b3","#d3c3ae"],zb=new ie("#45694e"),Gb=new ie("#89974d");function Tp(n,e){const t=[...n.buildings.filter(r=>!r.towerReplacement),...n.water,...n.parking,...n.courts,...(n.landmarks??[]).filter(r=>r.outer&&r.kind==="playground")],i=Pt(e);for(const r of n.roads)i.add(r,r.box,7);const s=Pt(e);for(const r of n.rails??[])for(let o=1;o<r.points.length;o++){const c=r.points[o-1],a=r.points[o],l=a[0]-c[0],u=a[1]-c[1],f=l*l+u*u;f>.015&&s.add([c,l,u,f],kt([c,a]),3)}return{covered:hs(t,e),nearRoad:(r,o)=>i.at(r,o).some(c=>c.box[0]-7<r&&c.box[2]+7>r&&c.box[1]-7<o&&c.box[3]+7>o&&c.stations.some(([a,l])=>(a-r)**2+(l-o)**2<(c.width*.5+1.6)**2))||s.at(r,o).some(([[c,a],l,u,f])=>{const d=Math.max(0,Math.min(1,((r-c)*l+(o-a)*u)/f));return Math.hypot(c+l*d-r,a+u*d-o)<2.8})}}function Rp(n,e,t,i=null){const s=[],{bounds:r}=e,o=r.map((x,M)=>x+(M<2?-7:7)),{canopies:c=[],clearTurf:a=null}=i??{};let l=0;const{covered:u,nearRoad:f}=Tp(n,o),d=hs(n.woods,o),h=hs(n.farmland??[],o),p=hs(n.land,o),v=cu(n.naturalGround,o),m=Pt(o);for(const x of c){const[M,w,_]=x;m.add(x,[M,w,M,w],_+1.3)}const g=(x,M)=>m.at(x,M).some(([w,_,S])=>(w-x)**2+(_-M)**2<(S+1.3)**2);for(let x=r[1]+5.5;x<r[3];x+=11)for(let M=r[0]+5.5;M<r[2];M+=11){const w=M*.13+x*.24,_=M+(ce(w+4)-.5)*8.8,S=x+(ce(w+6)-.5)*8.8,E=!!d(_,S),C=v(_,S);if(au(C)||!E&&C)continue;const b=!E&&p(_,S),A=.5+.5*Math.sin(_*.023+Math.sin(S*.034)*1.7)*Math.cos(S*.022),D=E?.79:b?.034+A*.078:n.buildings.length?.021+A*.061:0;if(!(ce(w+1)>D||u(_,S)||h(_,S)||f(_,S)||g(_,S))){if(!E&&va(a,_,S)){l++;continue}s.push({x:_,z:S,woods:E})}}for(const[x,M,w]of n.trees)u(x,M)||s.push({x,z:M,woods:!0,mapped:!0,...w});return{meshes:!i||c.length||l?Cp(s,e,t,n.woods):[],cleared:l}}function Hb(n,e,t,i=[]){const{covered:s,nearRoad:r}=Tp(n,e.bounds),o=[];for(const[c,a,l,u,,f=0,d,h,p]of i){if(!We(e.bounds,c,a)||!Number.isFinite(l)||!Number.isFinite(u)||l<=0||u<=0||s(c,a)||r(c,a))continue;const v=Number.isFinite(p)&&d>=h&&h>=2?{major:d,minor:h,heading:p}:null;o.push({x:c,z:a,radius:l,height:u,tone:f,outline:v,woods:!0})}return Cp(o,e,t,n.woods)}function Vb(n,e,t,i,s){const r=ce(s+7);if(n==="needleleaved"||n!=="broadleaved"&&r<(e?.21:.13)&&(!t||!i||i/t>3.2))return 3;const o=ce(s+10);return Math.floor(o*(t>=5.2&&o<.81?2:3))}function Cp(n,e,t,i){const[s,r]=e.bounds,o=hs(i.filter(a=>a.leafType==="needleleaved"||a.leafType==="broadleaved"),e.bounds),c=new Map;for(const a of n){const{x:l,z:u,radius:f,height:d}=a,h=l*.71+u*1.32,p=a.leafType??o(l,u)?.leafType,v=Vb(p,a.woods,f,d,h),m=Math.floor((l-s)/128),g=Math.floor((u-r)/128),y=`${m},${g},${v}`,x=c.get(y)??{asset:t[v],style:v,points:[]};x.points.push({...a,leafType:p,seed:h}),c.set(y,x)}return[...c.values()].map(({asset:a,style:l,points:u})=>{let f=0,d=0,h=0,p=0;const v=[],m=u.map(({x:g,z:y,radius:x,height:M,seed:w,woods:_,outline:S,mapped:E,leafType:C,tone:b=0})=>{const A=(_?.72:.62)+ce(w+3)*.73;!!(E&&(x||M))&&p++,(C==="broadleaved"||C==="needleleaved")&&h++;const P=x?x/a.radius:A*(.83+ce(w+2)*.27),T=M?M/a.bounds.max.y:A,[L,R]=a.crownRadii??[a.radius,a.radius],I=Ve(e,g,y);if(Fn.position.set(g,I-.12,y),S)Fn.scale.set(S.major/L,T,S.minor/R),Fn.rotation.set(0,-S.heading,0),f++;else{const Z=x?[x/L,x/R]:[P,P*(.88+ce(w+12)*.19)];Fn.scale.set(Z[0],T,Z[1]),Fn.rotation.set(0,ce(w+4)*Math.PI*2,0)}Fn.updateMatrix();const[U,N]=[Fn.scale.x,Fn.scale.z],B=Math.min(.64,Math.max(.075,a.radius*.071*Math.sqrt(U*N)));v.push({x:g,z:y,r:B,bottom:I-.12,top:I+a.height*T*.52});const V=l===3?Ob:Fb;yn.set(V[Math.floor(ce(w+8)*V.length)]),b&&(yn.lerp(b<0?zb:Gb,Math.min(.36,Math.abs(b)*.12)),d++);const G=yn.multiplyScalar(.94+ce(w+5)*.31).toArray(),q=yn.set(Bb[l]).multiplyScalar(.82+ce(w+16)*.24).toArray(),z=.63+ce(w+5)*.47,X=(ce(w+15)-.5)*.17+b*.035,Y=[z*(1+X),z,z*(1-X*1.32)];return{matrix:Fn.matrix.toArray(),bounds:(a.qualityBounds??a.bounds).clone().applyMatrix4(Fn.matrix),leaves:G,bark:q,artistLeaves:Y,kitBark:l===1?q:q.map(Z=>Z*.68)}});return Cy(a,m,{fittedCrownShapes:f,observedCrownTones:d,mappedLeafType:h,mappedTreeDimensions:p,trunkContacts:v})})}function Wb(n,e,t,i){const s=new it;for(const r of n){const o=t.get(r.id);if(!o)continue;const c=r.width*.5;for(let a=0;a<o.length-1;a++)for(let l=0;l<2;l++){if(o[a][l]===c&&o[a+1][l]===c)continue;const u=g=>l===0?g.left:g.right,f=ci(r,a),d=ci(r,a+1),h=ci(r,a+1,o),p=ci(r,a,o);if(u(f)===u(p)&&u(d)===u(h))continue;const v=g=>Hi(g,u(g)*(l===0?-1:1)),m=[f,d,h,p].map(v);Vi(s,[m],e,null,mi(r)+.04)}}return s.mesh(i)}const Cn=(n,e,t)=>n.map((i,s)=>i+(e[s]-i)*t),Xb=(n,e)=>/^(wood|wooden|wood_planks|boards|planks|timber)$/.test(n.surface??"")||!n.surface&&n.kind!=="footbridge"&&e<=4.6;function uu(n){return n.height>=.12&&n.height<=.55?n.height:.24}function Pp(n,e){const t=[];for(const o of n)(!t.length||Math.hypot(o[0]-t.at(-1)[0],o[1]-t.at(-1)[1])>=.045)&&t.push(o);if(t.length<2)return null;const i=t.slice(1).map(([o,c],a)=>{const[l,u]=t[a],f=Math.hypot(o-l,c-u);return{x:(o-l)/f,z:(c-u)/f,length:f}}),s=[];let r=0;for(const[o,c]of t.entries()){const a=i[o-1]??i[0],l=i[o]??i.at(-1),u=a.x*l.x+a.z*l.z;if(u<-.77)return null;const f=Math.sqrt(1+u),d=Math.min(e/(2*(1+u)),e*.85/(f*Math.SQRT2)),h=Math.abs(a.x*(a.z+l.z)-a.z*(a.x+l.x))*d,p=.46*Math.min(a.length,l.length),v=h>p?d*p/h:d,m=-(a.z+l.z)*v,g=(a.x+l.x)*v;s.push({point:c,left:[c[0]+m,c[1]+g],right:[c[0]-m,c[1]-g],distance:r}),r+=l.length}return s}function Nf(n,e,t,i){const s=e.every(([r,,o])=>We(t,r,o))?e:ro(e.map(([r,o,c])=>[r,c,o]),t).map(([r,o,c])=>[r,c,o]);for(let r=1;r<s.length-1;r++)n.triangle(s[0],s[r],s[r+1],i);return Math.max(0,s.length-2)}function qb(n,e,t){let i=0,s=1;for(const[r,o,c]of[[0,t[0],t[2]],[2,t[1],t[3]]]){const a=e[r]-n[r];if(Math.abs(a)<1e-8){if(n[r]<o||n[r]>=c)return null;continue}const l=(o-n[r])/a,u=(c-n[r])/a;i=Math.max(i,Math.min(l,u)),s=Math.min(s,Math.max(l,u))}return i<s?[Cn(n,e,i),Cn(n,e,s)]:null}function Wo(n,e,t,i,s,r){const o=qb(e,t,i);if(!o)return;const[c,a]=o;n.quad(c,[c[0],c[1]-r,c[2]],[a[0],a[1]-r,a[2]],a,s)}function Lp(n,e,t,i,s,r){const o=(c,a)=>Ve(n,c,a);return(c,a,l,u,f,d=t(c,a))=>{if(!We(n.bounds,c,a))return null;const h=d-s+.035,p=i(c,a);if(e.floating&&Number.isFinite(p)){const m=Math.min(h-.16,p-.27);return r("float",c,a,h,m,Math.min(.52,u*.24),f,l),"floats"}const v=Math.min(h-.11,o(c,a)-.092,Number.isFinite(p)?p-.49:1/0);return r("pile",c,a,h,v,Math.min(.17,Math.max(.065,u*.064)),f,l),"piles"}}function $b(n,e,t,{width:i,topAt:s,approach:r,tint:o,addSupport:c,waterAt:a}){const l=Pp(e.points,i);if(!l)return null;const u=uu(e),f=o.clone().multiplyScalar(.73),d=o.clone().multiplyScalar(.45),h=Xb(e,i),p=.235,v={piles:0,floats:0,timber:h},m=Lp(t,e,s,a,u,c),g=t.bounds,y=([M,w])=>[M,s(M,w),w];let x=0;for(let M=1;M<l.length;M++){const w=l[M-1],_=l[M],S=_.distance-w.distance,E=Math.ceil(S/1.65),C=Array.from({length:E+1},(T,L)=>L/E),b=(r?.hingeDistance-w.distance)/S;b>0&&b<1&&C.push(b),C.sort((T,L)=>T-L);const A=T=>{const[L,R]=Cn(w.left,_.left,T),[I,U]=Cn(w.right,_.right,T);if(!r)return[y([L,R]),y([I,U])];const N=r.levelAt(w.distance+S*T);return[[L,N,R],[I,N,U]]},D=Math.atan2(_.point[1]-w.point[1],_.point[0]-w.point[0]);for(let T=1;T<C.length;T++){const L=C[T-1],R=C[T];if(R-L<1e-7)continue;const[I,U]=A(L),[N,B]=A(R),V=(G,q,z,X=0)=>{const Y=([oe,W,Me])=>[oe,W-X,Me],Z=Cn(I,N,G),te=Cn(I,N,q),K=Cn(U,B,q),se=Cn(U,B,G);x+=Nf(n,[Z,te,K,se].map(Y),g,z)};if(h){const G=(R-L)*S,q=Math.max(1,Math.round(G/p)),z=Math.min(.055,.011*q/G);for(let X=0;X<q;X++){const Y=.84+.24*ce(w.distance+L+X*.95),Z=X/q,te=(X+1-z)/q,K=(X+1)/q;V(Z,te,o.clone().multiplyScalar(Y)),V(te,K,d,.008)}}else V(0,1,o);Nf(n,[U,B,N,I].map(([G,q,z])=>[G,q-u,z]),g,d),Wo(n,I,N,g,f,u),Wo(n,B,U,g,f,u),M===1&&T===1&&Wo(n,U,I,g,f,u),M===l.length-1&&T===C.length-1&&Wo(n,N,B,g,f,u)}const P=Math.max(1,Math.ceil(S/4.6));for(let T=0;T<P;T++){const L=(T+.5)/P,R=C.findIndex(X=>X>L),I=C[R-1],U=C[R],N=(L-I)/(U-I),B=A(U),[V,G]=A(I).map((X,Y)=>Cn(X,B[Y],N)),q=S/P,z=[];for(const X of i>=1.35?[.18,.82]:[.5]){const[Y,Z,te]=Cn(V,G,X),K=m(Y,te,D,i,Math.min(1.85,q*.62),Z);K&&(v[K]++,K==="piles"&&z.push([Y,Z,te]))}if(z.length===2&&Math.abs(z[1][1]-z[0][1])<.11){const[X,Y]=z,[Z,te,K]=Cn(X,Y,.5),se=Math.min(X[1],Y[1])-u+.033,oe=Math.atan2(Y[2]-X[2],Y[0]-X[0]);c("beam",Z,K,se,se-.13,.17,Math.hypot(Y[0]-X[0],Y[2]-X[2])+.19,oe)}}}return x?v:null}function Yb(n,e,{topAt:t,waterAt:i,addSupport:s}){const[r,o,c,a]=n.box,l={piles:0,floats:0},u=Lp(e,n,t,i,uu(n),s),f=c-r,d=a-o,h=Math.min(f,d),p=f>=d?0:Math.PI/2,v=Math.min(20,Math.max(1,Math.round(f/4.15))),m=Math.min(20,Math.max(1,Math.round(d/4.15)));for(let g=0;g<m;g++)for(let y=0;y<v;y++){const x=r+(y+.5)*f/v,M=o+(g+.5)*d/m,w=n.floating?.67:.22;if(![0,-w,w].every(S=>[0,-w,w].every(E=>et(x+S,M+E,n))))continue;const _=u(x,M,p,h,1.17);_&&l[_]++}return l}const jb=.15,Zb=.12;function Kb(n,e,t,i){if(!["dock","pier"].includes(n.kind)||!n.points||t.missing||!e.length||!Number.isFinite(i)||i<=0)return null;const s=Pp(n.points,i);if(!s)return null;const r=s.at(-1).distance;if(r<4)return null;const o=({point:P},T)=>{const L=P[0]-T.point[0],R=P[1]-T.point[1],I=Math.hypot(L,R);return[P[0]+.15*L/I,P[1]+.15*R/I]};if(s.some(({left:P,right:T})=>!We(t.bounds,...P)||!We(t.bounds,...T)))return null;const c=(P,T)=>eo(e,P,T),a=c(...o(s[0],s[1])),l=c(...o(s.at(-1),s.at(-2)));if(!!a==!!l)return null;const u=!!a,{level:f}=a??l,d=P=>u?r-P:P,h=P=>{P=Math.min(r,Math.max(0,P));const T=s.findIndex(U=>U.distance>=P&&U.distance>0),L=s[T-1],R=s[T],I=(P-L.distance)/(R.distance-L.distance);return["left","point","right"].map(U=>L[U].map((N,B)=>N+(R[U][B]-N)*I))},p=[0,r];for(let P=1;P<s.length;P++){const T=s[P-1],L=s[P];for(const{p:R}of e)for(const I of[R.outer,...R.holes])for(let U=0;U<I.length;U++)for(const N of Ia(T.point,L.point,I[U],I[(U+1)%I.length]))p.push(T.distance+(L.distance-T.distance)*N)}p.sort((P,T)=>P-T);const v=[];let m=a;for(let P=1;P<p.length;P++){if(p[P]-p[P-1]<.001)continue;const[,T]=h((p[P]+p[P-1])*.5),L=c(...T);if(L&&Math.abs(L.level-f)>.05)return null;!!L!=!!m&&v.push(p[P-1]),m=L}if(!!l!=!!m&&v.push(r),v.length!==1)return null;const g=h(d(0)),y=(P,T)=>Ve(t,P,T),x=g.map(P=>y(...P)),M=Math.max(...x)+.045;if(M-Math.min(...x)>.25)return null;const w=f+.38,_=d(v[0]),S=Math.max(.8,_+.6,Math.abs(w-M)/Zb);if(S>r-1.5)return null;const E=P=>M+(w-M)*Math.min(1,Math.max(0,d(P)/S)),C=Math.ceil(r),b=[...s.map(P=>P.distance),d(S),...Array.from({length:C+1},(P,T)=>r*T/C)];for(const P of b){const T=E(P);for(const[L,R]of h(P))if(T<y(L,R)+.025||T<(c(L,R)?.level??-1/0)+jb)return null}const A=d(S);function D(P,T){let L=1/0,R=0;for(let I=1;I<s.length;I++){const{point:[U,N],distance:B}=s[I-1],{point:[V,G]}=s[I],q=V-U,z=G-N,X=Math.max(0,Math.min(1,((P-U)*q+(T-N)*z)/(q*q+z*z))),Y=(P-U-X*q)**2+(T-N-X*z)**2;Y>=L||(L=Y,R=B+X*Math.hypot(q,z))}return E(R)}return{hinge:A/r,hingeDistance:A,levelAt:E,height:D}}const Jb=new Set(["chain_link","chainlink","metal_mesh","wire","wire_mesh"]),Qb=/^(baseball|softball|tennis|pickleball|basketball|beachvolleyball|volleyball)$/i,wi=3;function eS(n,e,[t,i],[s,r]){const o=s-t,c=r-i,a=Math.min(1,Math.max(0,((n-t)*o+(e-i)*c)/(o*o+c*c||1)));return(n-t-o*a)**2+(e-i-c*a)**2<=wi**2}function tS(n,e){if(n.kind!=="fence")return null;const t=String(n.fenceType??"").trim().toLowerCase().replace(/[ -]+/g,"_");if(t)return Jb.has(t)?"mapped":null;const i=n.points??(n.outer?.length?[...n.outer,n.outer[0]]:[]);for(const s of e){if(!Qb.test(s.sport??"")||!Ne(s.box,n.box,wi))continue;const[r,o,c,a]=s.box,l=[s.outer,...s.holes];for(let u=1;u<i.length;u++){const[f,d]=i[u-1],[h,p]=i[u];if(!Ne([Math.min(f,h),Math.min(d,p),Math.max(f,h),Math.max(d,p)],s.box,wi))continue;const v=Math.max(1,Math.ceil(Math.hypot(h-f,p-d)/wi));for(let m=0;m<=v;m++){const g=m/v,y=f+(h-f)*g,x=d+(p-d)*g;if(!(y<r-wi||y>c+wi||x<o-wi||x>a+wi)&&(et(y,x,s)||l.some(M=>M.some((w,_)=>eS(y,x,w,M[(_+1)%M.length])))))return"representative"}}}return null}const xa=new ie("#858e8f"),Xo=new ie("#697476"),_a=new ie("#969488"),kr=new ie("#dfe2d8"),nS=new ie("#a39b7d"),iS=new ie("#776247"),sS=new $(0,1,0),rS=new $(1,0,0);function On(n,e,t,i,s,r=6,o=i){const c=new $().fromArray(t).sub(new $().fromArray(e));if(c.lengthSq()<1e-8)return;c.normalize();const a=new $().crossVectors(Math.abs(c.y)>.88?rS:sS,c).normalize(),l=new $().crossVectors(c,a),u=(h,p)=>Array.from({length:r},(v,m)=>{const g=m*2*Math.PI/r,y=Math.cos(g)*p,x=Math.sin(g)*p;return[h[0]+a.x*y+l.x*x,h[1]+a.y*y+l.y*x,h[2]+a.z*y+l.z*x]}),f=u(e,i),d=u(t,o);for(let h=0;h<r;h++){const p=(h+1)%r;n.quad(f[h],f[p],d[p],d[h],s)}}function Dp([n,e],t,i){const s=Number.isFinite(i)?(i-90)*Math.PI/180:0,r=Math.cos(s),o=Math.sin(s),c=t(n,e);return{at:(a,l,u=0)=>[n+a*r-u*o,c+l,e+a*o+u*r],direction:(a,l,u)=>[a*r-u*o,l,a*o+u*r],foot:(a,l=0)=>{const u=n+a*r-l*o,f=e+a*o+l*r;return[u,t(u,f)-.08,f]}}}const Ff={"one-level":[[.83,.22]],"two-level":[[.72,.19],[.86,.16]],donau:[[.72,.22],[.87,.115]],"three-level":[[.65,.16],[.77,.17],[.89,.155]],barrel:[[.65,.145],[.77,.21],[.89,.145]],triangle:[[.65,.14],[.77,.15],[.89,.13]],flag:[[.66,.16],[.77,.16],[.88,.15]]};function oS(n,e,t,i){const s=e.kind==="power_pole",r=s||e.structure==="tubular"||e.surface==="concrete",o=e.height??(s?10.5:r?24:28),{at:c,foot:a}=Dp(t,i,e.orientation),l=(d,h,p,v=xa)=>On(n,d,h,p,v),u=r?.36:Math.max(.34,o*.027);if(r){const d=e.surface==="concrete"?_a:s&&e.surface!=="steel"?iS:xa;On(n,a(0),c(0,o),s?.23:o*.023,d,10,s?.11:o*.012)}else{const d=(e.width??o*.23)/2,h=[[0,d],[.22,d*.65],[.44,d*.37],[.64,u],[.84,u*.72],[1,u*.12]],p=[[-1,-1],[1,-1],[1,1],[-1,1]];let v=p.map(([m,g])=>a(m*d,g*d));for(const m of v)l(m,[m[0],m[1]+.31,m[2]],.27,_a);for(const[m,g]of h.slice(1)){const y=p.map(([x,M])=>c(x*g,o*m,M*g));for(let x=0;x<4;x++){const M=(x+1)%4;l(v[x],y[x],o*.0045),l(y[x],y[M],o*.0024,Xo),l(v[x],y[M],o*.0023,Xo),m<.84&&l(v[M],y[x],o*.0019,Xo)}v=y}}const f=s?[[.88,.12]]:Ff[e.design]??Ff["two-level"];for(const[d,[h,p]]of f.entries()){const v=o*h,m=e.design==="flag"?[1]:e.design==="triangle"?[d===1?-1:1]:[-1,1];for(const g of m){const y=g*p*o,x=c(y,v);l(c(0,v),x,s?.075:.12,Xo),!s&&!r&&l(c(g*u,v+o*.065),x,.08),l(x,c(y,v-(s?.19:.63)),s?.048:.11,nS)}}return{appearance:r?"Tubular support with representative details":"Lattice support with representative details",height:o,heightBasis:e.height?"mapped":"representative"}}function aS(n,e,t,i,s){const{box:r,outer:o}=e,c=e.width?Math.min(21,e.width*.5):o?Math.max(1.3,Math.min(14,Math.min(r[2]-r[0],r[3]-r[1])*.48)):5.2,a=e.height??Math.max(29,Math.min(53,20+c*2.05)),{at:l,foot:u,direction:f}=Dp(t,i,e.orientation),d=Array.from({length:33},(M,w)=>{const _=w*Math.PI/32;return[.689+.271*(1-Math.cos(_))*.5,Math.sin(_)**.83]}),h=72,p=(M,w,_)=>{const S=_*2*Math.PI/h;return l(Math.cos(S)*c*w,a*M,Math.sin(S)*c*w)},v=(M,w)=>{const _=d[Math.max(0,M-1)],S=d[Math.min(d.length-1,M+1)],E=(S[0]-_[0])*a,C=(S[1]-_[1])*c,b=w*2*Math.PI/h,A=Math.hypot(E,C);return f(Math.cos(b)*E/A,-C/A,Math.sin(b)*E/A)};for(let M=1;M<d.length;M++)for(let w=0;w<h;w++)s.quad(p(...d[M-1],w),p(...d[M],w),p(...d[M],w+1),p(...d[M-1],w+1),kr,null,[v(M-1,w),v(M,w),v(M,w+1),v(M-1,w+1)]);const m=[];function g(M,w,_){m.push({x:(M[0]+w[0])*.5,z:(M[2]+w[2])*.5,bottom:M[1],top:w[1],r:_+Math.hypot(M[0]-w[0],M[2]-w[2])*.5,kind:"water tower"})}for(let M=1;M<d.length;M++){const[w,_]=d[M-1],[S,E]=d[M];g(l(0,w*a),l(0,S*a),c*Math.max(_,E))}function y(M,w,_){const S=Math.max(1,Math.ceil((w[1]-M[1])/1.2)),E=C=>M.map((b,A)=>b+(w[A]-b)*C/S);for(let C=1;C<=S;C++)g(E(C-1),E(C),_)}if(e.structure==="tubular"||e.surface==="concrete")On(n,u(0),l(0,a*.731),c*.33,_a,24,c*.27),y(u(0),l(0,a*.731),c*.32);else{const M=Array.from({length:6},(_,S)=>{const E=S*Math.PI/3;return[Math.cos(E)*c,Math.sin(E)*c]});for(const[_,[S,E]]of M.entries()){const C=u(S*.84,E*.84),b=l(S*.71,a*.753,E*.71);On(n,C,[C[0],C[1]+.24,C[2]],c*.078,_a,10),On(n,C,b,Math.max(.14,c*.033),kr,12,Math.max(.12,c*.027)),y(C,b,Math.max(.14,c*.033));const[A,D]=M[(_+1)%M.length],P=(L,R,I)=>l(L*(.84-.173*I),a*I,R*(.84-.173*I)),T=Math.max(.032,c*.0036);for(const L of[.19,.41,.635])On(n,P(S,E,L),P(A,D,L),T*1.32,kr);for(const[L,R]of[[.19,.41],[.41,.635]])On(n,P(S,E,L),P(A,D,R),T,xa),On(n,P(S,E,R),P(A,D,L),T,xa)}const w=Math.max(.18,c*.057);On(n,u(0),l(0,a*.71),w,kr,16),y(u(0),l(0,a*.71),w)}return On(n,l(0,a*.955),l(0,a*.979),Math.max(.12,c*.033),kr,20),{appearance:"Representative elevated tank and grounded braced supports",height:a,heightBasis:e.height?"mapped":"representative",contacts:m,tankDiameter:c*2,diameterBasis:e.widthBasis??(e.width||o?"mapped width or outline":"representative")}}function cS(n,e,t,i,s=n){return e.kind==="water_tower"?aS(n,e,t,i,s):oS(n,e,t,i)}const Ip=new Set(["stop","traffic_signals","bus_stop","bicycle_parking"]);function lS(n,[e,t]){const i=[e-24,t-24,e+24,t+24],s=[];for(const r of n){if(r.bridge||!Ne(r.box,i,r.width*.5))continue;const{stations:o,width:c,walk:a}=r;for(let l=1;l<o.length;l++){const[u,f]=o[l-1],[d,h]=o[l];if(!Ne([Math.min(u,d),Math.min(f,h),Math.max(u,d),Math.max(f,h)],i,c*.5))continue;const p=Math.hypot(d-u,h-f);p<.1||s.push({a:u,b:f,length:p,dx:(d-u)/p,dz:(h-f)/p,half:c*.5,walk:a})}}return s}function Fc(n,e,t){let i;for(const s of e){const{a:r,b:o,dx:c,dz:a,length:l}=s,u=Math.min(l,Math.max(0,(n[0]-r)*c+(n[1]-o)*a)),f=r+c*u,d=o+a*u,h=Math.hypot(n[0]-f,n[1]-d);h>=t||(t=h,i={x:f,z:d,segment:s,distance:h})}return i}function uS(n,e,t,i,s){const[r,o]=n;for(const[c,a]of[[0,0],[-e,0],[e,0],[0,-e],[0,e]]){const l=r+c,u=o+a;if(!We(t,l,u)||i.some(f=>We(f.box,l,u)&&et(l,u,f)))return!1}return!s.some(({a:c,b:a,length:l,dx:u,dz:f,half:d})=>{const h=Math.min(l,Math.max(0,(r-c)*u+(o-a)*f));return Math.hypot(r-c-u*h,o-a-f*h)<d+e+.21})}const qo=(n,e)=>Math.atan2(n,-e)*180/Math.PI;function hS(n,e,t){const{point:i,kind:s,orientation:r}=n;if(!i)return null;const o=lS(e.roads??[],i),c=o.filter(M=>!M.walk),a=[...e.buildings??[],...e.water??[]].filter(M=>Ne(M.box,[i[0]-18,i[1]-18,i[0]+18,i[1]+18])),l=Fc(i,c,19),u=(M,w,_=c)=>uS(M,w,t,a,_);if(s==="bicycle_parking"){const M=Math.min(4,Math.max(1,Math.ceil((n.capacity??2)/2)));if(!u(i,.51+(M-1)*.36))return null;const w=Fc(i,o.filter(S=>S.walk),6),_=Number.isFinite(r)?r:w?qo(w.segment.dx,w.segment.dz):90;return{anchor:i,heading:_,loops:M,placement:"Mapped parking point"}}if(s==="bus_stop"){if(!u(i,.3))return null;const M=Number.isFinite(r)?r:l?qo(i[0]-l.x,i[1]-l.z):90;return{anchor:i,heading:M,placement:"Mapped bus platform point"}}if(!l||l.distance>l.segment.half+3)return null;const{segment:{dx:f,dz:d,half:h}}=l,p=s==="traffic_signals",v=p?.31:.34,m=qo(f,d);if(u(i,v,o)){const M=Math.sign((i[0]-l.x)*d-(i[1]-l.z)*f)||1;return{anchor:i,heading:m,armSide:M,reach:h,placement:"Mapped roadside point"}}const g=[],y=p?c.map(M=>Fc(i,[M],M.half+3)).filter(Boolean).sort((M,w)=>M.distance-w.distance).slice(0,12):[l];for(const M of y){const{x:w,z:_,segment:{dx:S,dz:E,half:C}}=M,b=qo(S,E);for(const A of[-2,2,-4,4,-6,6,-8,8,-11,11])for(const D of[1,-1])for(const P of p?[.64,1.17,2.1]:[.92]){const T=C+P,L=[w+S*A-E*D*T,_+E*A+S*D*T];u(L,v,p?c:o)&&g.push({anchor:L,heading:b+(A>0?180:0),armSide:A>0?D:-D,reach:T,distance:Math.hypot(i[0]-L[0],i[1]-L[1])+M.distance*.56})}}const x=g.sort((M,w)=>M.distance-w.distance)[0];return x?{...x,placement:"Roadside fit near mapped control node"}:null}const Vs="#797f7d",$o="#e3e4d8",fS=[["###","#..","###","..#","###"],["###",".#.",".#.",".#.",".#."],["###","#.#","#.#","#.#","###"],["##.","#.#","##.","#..","#.."]];function dS(n,e,t,i){const{kind:s,height:r}=n;if(s==="bicycle_parking"){for(let h=0;h<e.loops;h++){const p=(h-(e.loops-1)*.5)*.72;for(const v of[-.36,.36])i(Vs,v,p,.633,.032,.032,"pole");t("rackBend",Vs,0,.78,p,1,1,1)}return"Representative bicycle stands at the mapped parking point"}if(s==="bus_stop"){const h=Math.max(2,Math.min(4,r??2.7));i(Vs,0,0,h,.067,.057),t("box",Vs,-.051,h-.22,0,.04,.43,.306),t("box","#354f72",-.075,h-.22,0,.015,.398,.276),t("box",$o,-.086,h-.194,0,.011,.148,.175),t("box","#354f72",-.095,h-.167,0,.011,.065,.124);for(const p of[-.057,.057])t("box",$o,-.086,h-.263,p,.012,.053,.035);return"Representative transit sign at the mapped bus platform"}if(s==="stop"){const h=Math.max(1.8,Math.min(4,r??2.45));i(Vs,0,0,h+.29,.066,.056),t("octagon",Vs,-.046,h,0,.04,.376,.376),t("octagon",$o,-.068,h,0,.016,.355,.355),t("octagon","#a63a34",-.078,h,0,.012,.33,.33);const p=.039;for(const[v,m]of fS.entries())for(const[g,y]of m.entries())for(const x of y.matchAll(/#+/g)){const M=x.index+(x[0].length-1)*.5;t("placard",$o,-.087,h+(2-g)*p,(v*4+M-7)*p,1,p,x[0].length*p)}return"Representative stop sign associated with the mapped stop point"}const o=Math.max(4.75,Math.min(8,r??5.95)),c=Math.max(2.2,Math.min(9,(e.reach??3.4)+.85)),a=e.armSide*c,l="#9da4a0",u="#252923",f="#353831";i(l,0,0,o,.19,.19,"tapered"),t("pole","#7d7971",0,.15,0,.32,.29,.32),t("box",l,0,o-.11,a*.43,.132,.146,Math.abs(a)*.9),t("box",l,0,o-.094,a*.86,.084,.095,Math.abs(a)*.36);const d=c>4.1?[a*.46,a*.9]:[a*.92];for(const h of d){t("box",l,0,o-.26,h,.075,.35,.086),t("box",f,-.02,o-.57,h,.239,.89,.32),t("box",u,-.143,o-.57,h,.04,.84,.284);for(const[p,v]of["#cd4730","#5f4a23","#2c5436"].entries()){const m=o-.32-p*.248;t("axle",u,-.19,m,h,.1,.116,.116),t("axle",v,-.245,m,h,.016,.083,.083),t("box",u,-.253,m+.092,h,.15,.039,.144)}}return"Representative mast arm and signal heads fitted to a mapped traffic control"}const pS={playground:"#a99a76",beach:"#c6b18a",plaza:"#a6a69a",track:"#927972",pier:"#8c785f",dock:"#8e826e",boardwalk:"#92816c",footbridge:"#8f8c80",wall:"#898578",retaining_wall:"#837e70",seawall:"#84837b",breakwater:"#746e62",fence:"#586359",guard_rail:"#8c9492"},mS={asphalt:"#696b67",concrete:"#a7a79d",paving_stones:"#a29d90",wood:"#967b60",sand:"#c8b08a",gravel:"#a6a092",grass:"#6a824d",rubber:"#856c59",tartan:"#a46555",woodchips:"#b2a17a",metal:"#8d9290"},Al={pier:2.5,dock:2.4,boardwalk:1.9,footbridge:2.4,wall:.34,retaining_wall:.47,seawall:.75,breakwater:1.6,fence:.07,guard_rail:.12},Oc={hydrant:{yellow:"#c49c39",red:"#a94436",blue:"#4e6c86",white:"#bdc0ad",green:"#5e7865"},metal:"#595f5c",wood:"#826748",bulb:"#e1dfc6"},ka=new lM,Fi=(n,e)=>new $(n,e,0);ka.add(new Ca(Fi(-.36,-.15),Fi(-.36,0),Fi(-.21,0)));ka.add(new qd(Fi(-.21,0),Fi(.21,0)));ka.add(new Ca(Fi(.21,0),Fi(.36,0),Fi(.36,-.15)));const gS={box:new gs,pole:new si(1,1,1,8),pile:new si(1,1,1,8,1,!0),tapered:new si(.78,1,1,8),round:new si(1,1,1,32),axle:new si(1,1,1,12).rotateZ(Math.PI*.5),octagon:new si(1,1,1,8,1,!1,Math.PI/8).rotateZ(Math.PI*.5),placard:new io().rotateY(-Math.PI*.5),rackBend:new tu(ka,12,.032,8)},Xn=n=>new ie(n);function Oi(n,e,t,i,s,r,o,c,a,l=0){const{index:u,attributes:{position:f}}=gS[e],d=Math.cos(l),h=Math.sin(l),p=v=>{const m=f.getX(v)*o,g=f.getZ(v)*a;return[i+d*m-h*g,s+f.getY(v)*c,r+h*m+d*g]};for(let v=0;v<u.count;v+=3)n.triangle(p(u.getX(v)),p(u.getX(v+1)),p(u.getX(v+2)),t)}function vS(n,{at:[e,t],yaw:i},s){const r=s(e,t),o=Math.PI/2-i,c=6.6,a=Xn("#484d4e"),l=Xn("#a09d8f"),u=Xn("#c8c6b6");Oi(n,"pole",l,e,r+.21,t,.23,.42,.23),Oi(n,"tapered",a,e,r+.36+c/2,t,.086,c,.086);const f=(d,h,p,v,m,g)=>Oi(n,"box",d,e+Math.cos(o)*h,r+c+p,t+Math.sin(o)*h,v,m,g,o);f(a,.51,.29,1.05,.078,.078),f(a,1.04,.25,.46,.13,.25),f(u,1.06,.178,.34,.024,.185)}function xS(n,e,t,i,s,r){const{kind:o,box:c,outer:a}=e,l=Ip.has(o),u=l?hS(e,i,s):null;if(l&&!u)return!1;const f=u?.anchor??e.point??[(c[0]+c[2])*.5,(c[1]+c[3])*.5];if(a&&!et(...f,e))return!1;if(["water_tower","power_tower","power_pole"].includes(o))return cS(n,e,f,t,r);const[d,h]=f,p=t(d,h),v=u?.heading??e.orientation,m=Number.isFinite(v)?(v-90)*Math.PI/180:0,g=Math.cos(m),y=Math.sin(m),x=(E,C,b,A,D,P,T,L,R=0)=>Oi(n,E,Xn(C),d+b*g-D*y,p+A,h+b*y+D*g,P,T,L,m+R),M=(E,C,b,A,D,P,T="box")=>{const L=Math.min(A-.04,t(d+C*g-b*y,h+C*y+b*g)-p-.06);x(T,E,C,(L+A)/2,b,D,A-L,P)};if(u)return{anchor:f,heading:u.heading,placement:u.placement,appearance:dS(e,u,x,M)};const{metal:w,wood:_,bulb:S}=Oc;if(o==="street_lamp"){const E=e.height??6.4;x("tapered",w,0,E*.5,0,.09,E,.09),x("box",w,.39,E-.08,0,.86,.1,.1),x("box",S,.76,E-.12,0,.32,.105,.23)}else if(o==="floodlight"){const E=e.height??14,C=Math.min(3.2,Math.max(1.6,E*.16));M("#8b8a7f",0,0,.27,.44,.44,"pole"),x("tapered",w,0,E*.5,0,.153,E,.153);for(const b of[0,.7]){x("box",w,0,E-b,0,.16,.103,C+.24);for(const A of[-.36,0,.36])x("box",w,.095,E-b,A*C,.23,.42,.44),x("box","#c7c6b7",.221,E-b-.027,A*C,.039,.31,.36)}return{appearance:"Representative light rack on a mapped floodlight support",height:E,heightBasis:e.height?"mapped":"representative"}}else if(o==="bench"){const E=Math.max(1,Math.min(2.6,e.width??1.62)),C=e.surface==="metal"?w:_;for(const b of[-E*.37,E*.37]){for(const A of[-.14,.14])M(w,b,A,.45,.055,.068);x("box",w,b,.424,0,.062,.06,.39)}for(let b=-2;b<=2;b++)x("box",C,0,.462,b*.088,E,.045,.076);if(e.backrest){for(const b of[-E*.37,E*.37])x("box",w,b,.672,.184,.054,.448,.054);for(let b=0;b<3;b++)x("box",C,0,.651+b*.083,.19,E,.071,.041)}}else if(o==="fire_hydrant"){const E=Oc.hydrant[e.color]??Oc.hydrant.red;x("pole",E,0,.32,0,.13,.64,.13),x("tapered",E,0,.66,0,.17,.15,.17),x("box",E,0,.4,0,.43,.13,.13)}else if(o==="bollard"){const E=e.height??.85;x("tapered",w,0,E*.5,0,.067,E,.067)}else if(o==="bus_shelter"){for(const E of[-1.4,1.4])for(const C of[-.54,.54])x("box",w,E,1.08,C,.07,2.16,.07);x("box","#626d6a",0,2.2,0,3.08,.12,1.34),x("box",_,0,.52,.38,2.3,.14,.29)}else if(o==="waste_basket"){const E=e.height??.96;x("pole","#464e4a",0,E*.46,0,.215,E*.96,.215);for(let C=0;C<12;C++){const b=C*2*Math.PI/12;x("box",w,Math.cos(b)*.219,E*.49,Math.sin(b)*.219,.028,E*.78,.07,b)}return x("round","#555d56",0,E*.88,0,.245,.075,.245),x("pole","#282c29",0,E*.93,0,.159,.025,.159),{appearance:"Representative litter receptacle at the mapped point"}}else if(o==="drinking_water"){const E=e.height??.91;return M("#777e78",0,0,E-.085,.24,.215),x("round","#9da49e",0,E-.047,0,.19,.088,.167),x("round","#5d6765",0,E,0,.147,.018,.121),e.outlet==="bubbler"?x("pole","#b2bab3",.106,E+.045,0,.037,.09,.037):x("box","#a4ada6",.085,E+.041,0,.15,.068,.052),{appearance:"Representative drinking-water fixture at the mapped point"}}else if(o==="information_board"){for(const E of[-.53,.53])M(_,E,0,1.85,.083,.087);return x("box","#68644e",0,1.34,0,1.21,.8,.09),x("box","#b3b2a0",0,1.34,0,1.08,.65,.102),{appearance:"Representative information board at the mapped point"}}else if(o==="fountain"){const E=Math.max(.65,Math.min(4,(e.width??3.6)*.5)),C="#aaa99a";return x("round",C,0,.14,0,E,.36,E),x("round","#626f68",0,.327,0,E*.87,.037,E*.87),x("pole",C,0,.47,0,.18,.32,.18),x("round","#a5a89a",0,.66,0,.44,.075,.44),{appearance:"Representative basin at the mapped ornamental fountain point"}}return!0}function Tl(n,e,t,i,s,r=null,o=null){const{kind:c,profile:a}=e,l=e.points??[...e.outer,e.outer[0]],u=e.width??Al[c],f=a==="deck",d=c==="fence",h=c==="guard_rail",p=e.height??(d?1.4:h?.68:f?.24:.9),[v,m,g,y]=t.bounds,x=[v-u,m-u,g+u,y+u];let M=0,w=0;for(let _=1;_<l.length;_++){const S=l[_-1],E=l[_],C=Math.hypot(E[0]-S[0],E[1]-S[1]),b=w;if(w+=C,C<.04)continue;const A=hi(S,E,x);if(!A)continue;const[D,P]=A,T=o&&hi(S,E,t.bounds),L=(G,q)=>[S[0]+(E[0]-S[0])*G+(S[1]-E[1])/C*q,S[1]+(E[1]-S[1])*G+(E[0]-S[0])/C*q],R=(G,q,z,X,Y)=>{const Z=[L(G,-u*.5),L(q,-u*.5),L(q,u*.5),L(G,u*.5)],te=ro(Z,t.bounds);for(let K=1;K<te.length-1;K++){const se=([oe,W])=>[oe,i(oe,W)+X,W];n.triangle(se(te[0]),se(te[K+1]),se(te[K]),Y),M++}for(let K=0;K<4;K++){if(K===1&&q<1||K===3&&G>0)continue;const se=Z[K],oe=Z[(K+1)%4],W=hi(se,oe,t.bounds);if(!W)continue;const Me=ae=>[se[0]+(oe[0]-se[0])*ae,se[1]+(oe[1]-se[1])*ae],[fe,me]=W.map(Me);n.quad([fe[0],i(...fe)+z,fe[1]],[me[0],i(...me)+z,me[1]],[me[0],i(...me)+X,me[1]],[fe[0],i(...fe)+X,fe[1]],Y)}},I=f?2.5:3.2,U=(G,q)=>{if(We(t.bounds,G,q)){const z=u*(o?.68:1.4);Oi(n,o?"pole":"box",s,G,i(G,q)+p*.48,q,z,p,z)}},N=Math.ceil(C/I),B=Math.floor(D*N),V=Math.min(N,Math.ceil(P*N));for(let G=B;G<V;G++){const q=G/N,z=(G+1)/N;if(d||h){if(R(q,z,p-.07,p,s),d&&R(q,z,o?.052:p*.18,o?.074:p*.18+.043,s),U(...L(q,0)),o&&T){const X=Math.max(q,T[0]),Y=Math.min(z,T[1]);if(X<Y){const Z=L(X,0),te=L(Y,0),K=i(...Z),se=i(...te),oe=.057,W=p-.035,Me=.095,fe=(b+X*C)/Me,me=(b+Y*C)/Me;o.quad([Z[0],K+oe,Z[1]],[te[0],se+oe,te[1]],[te[0],se+W,te[1]],[Z[0],K+W,Z[1]],null,[[fe,oe/Me],[me,oe/Me],[me,W/Me],[fe,W/Me]])}}}else{const X=r?.hinge;if(X>q&&X<z?(R(q,X,-p,0,s),R(X,z,-p,0,s)):R(q,z,f?-p:-.12,f?0:p,s),f&&G%3===0){const[Y,Z]=L(q,0),te=i(Y,Z);We(t.bounds,Y,Z)&&Oi(n,"pole",s,Y,te-.44,Z,.13,.88,.13)}}}o&&_===l.length-1&&(E[0]!==l[0][0]||E[1]!==l[0][1])&&U(...E)}return M>0}function Of(n,e,t,i,s,r,o=!1){n.draped(e,t.bounds,(c,a)=>i(c,a)+r,s,3),o&&n.draped(e,t.bounds,i,s.clone().multiplyScalar(.48),3);for(const c of[e.outer,...e.holes])for(let a=0;a<c.length;a++){const l=c[a],u=c[(a+1)%c.length],f=hi(l,u,t.bounds);if(!f)continue;const[d,h]=f.map(m=>[l[0]+m*(u[0]-l[0]),l[1]+m*(u[1]-l[1])]),p=i(...d),v=i(...h);n.quad([d[0],p,d[1]],[h[0],v,h[1]],[h[0],v+r,h[1]],[d[0],p+r,d[1]],s)}}function Up(n,e,t,i,s){return Tl(n,{points:t,height:s,kind:"fence",width:.081},i,(o,c)=>Ve(i,o,c),Xn("#505d56"),null,e)}function _S(n,e,t,i=null,s=null,r=null){const o=new it,c=new it(!0),a=r?new it:o,l=(M,w)=>Ve(e,M,w),u=n.landmarks??[],f=u.some(M=>M.profile==="deck"||M.kind==="breakwater"||M.kind==="seawall")?cp(n.water,e,i,l):[],d=(M,w)=>eo(f,M,w)?.level,h=(M,w)=>Math.max(l(M,w)+.32,(d(M,w)??-1/0)+.38),p=[],v={},m=[];for(const M of u){if(M.point?!We(e.bounds,...M.point):!Ne(M.box,e.bounds,.01))continue;if(M.kind==="beach"){p.push({id:M.id,source:M.source,kind:M.kind,name:M.name,box:M.box,representative:!M.surface,surfaceModel:"terrain"});continue}const w=Xn(mS[M.surface]??pS[M.kind]??"#8b8573"),_=o.positions.length;let S,E,C,b;if(M.profile==="surface"&&(M.kind==="playground"?o.terrainPolygon(M,e,.095,w):o.draped(M,e.bounds,(D,P)=>l(D,P)+.095,w,5)),M.profile==="fixture"){const{box:D,point:P}=M;We(e.bounds,...P??[(D[0]+D[2])*.5,(D[1]+D[3])*.5])&&(C=xS(o,M,l,n,e.bounds,a))}if(M.profile==="deck"||M.profile==="barrier"){const D=M.kind==="breakwater"||M.kind==="seawall";M.profile==="deck"&&(S=Kb(M,f,e,M.width??Al[M.kind]));const P=M.profile==="deck"?S?.height??h:D?(R,I)=>Math.max(l(R,I)-.08,(d(R,I)??-1/0)-.44):l,T=M.height??.9,L=(R,I,U,N,B,V,G,q)=>{const z=Xn(R==="float"?"#454d4e":"#665c4b");R!=="pile"?Oi(o,"box",z,I,(B+N)*.5,U,G,N-B,V,q):Oi(o,"pile",z,I,(B+N)*.5,U,V,N-B,V)};if(M.outer&&M.profile==="deck"){const R=uu(M);Of(o,M,e,(I,U)=>P(I,U)-R,w,R,!0),o.positions.length>_&&(b=Yb(M,e,{topAt:P,waterAt:d,addSupport:L}))}else if(M.profile==="deck"){const R=M.width??Al[M.kind];b=$b(o,M,e,{width:R,approach:S,tint:w,topAt:P,waterAt:d,addSupport:L}),b||Tl(o,M,e,P,w,S)}else if(M.outer&&["wall","retaining_wall","breakwater","seawall"].includes(M.kind))Of(o,M,e,P,w,T);else{E=s?tS(M,n.courts??[]):null;const R=c.positions.length,I=E&&!M.height&&(n.courts??[]).some(U=>/tennis|pickleball/.test(U.sport??"")&&Ne(U.box,M.box,2.5));Tl(o,I?{...M,height:3}:M,e,P,w,S,E?c:null),c.positions.length===R&&(E=null)}}if(o.positions.length===_){Ip.has(M.kind)&&(v[M.kind]=(v[M.kind]??0)+1);continue}C?.contacts&&(m.push(...C.contacts),delete C.contacts);const A=M.profile==="surface"||M.type===3&&M.profile==="deck";p.push({id:M.id,source:M.source,kind:M.kind,name:M.name,box:M.box,representative:!A||!M.surface||!!(b?.piles||b?.floats),...S?{terrainFittedEntrance:!0}:{},...b?{deckDetails:b}:{},...E?{fenceFabric:E}:{},...C?.appearance?C:{},...M.orientationBasis?{orientationBasis:M.orientationBasis}:{},...M.replacesBuilding!=null?{replacesBuilding:M.replacesBuilding}:{}})}const g=o.mesh(t),y=c.mesh(s),x=r?a.mesh(r):null;return x&&(x.castShadow=!0),g&&(g.castShadow=!0,g.receiveShadow=!0),y&&(y.castShadow=!0,y.receiveShadow=!0),{mesh:g,fenceMesh:y,tankMesh:x,rendered:p,withheld:v,utilityContacts:m}}const MS={vegetation:"#738851","pale-mineral":"#baad90","warm-surface":"#98694f","painted-blue":"#527781"};function yS(n,e,t,i){const s=new it,r=Dy,o=(u,f)=>Ve(t,u,f)+.145;for(const u of n){if(u.role!=="ballfield")continue;const f=Xn(u.pale?Iy:dp);for(const d of u.polygons??[])s.draped(d,t.bounds,o,f,3.4)}const c=Map.groupBy(n.filter(u=>u.role!=="ballfield"),u=>u.featureId),a=(e.landmarks??[]).filter(u=>u.kind==="playground");for(const u of a){const f=c.get(u.id);if(!f)continue;const d=Xn("#a99a76"),h=new Map;for(const m of f){const[g,y,x,M]=m.box.map(_=>Math.round(_/r)),w=d.clone().lerp(Xn(MS[m.material]),m.confidence);for(let _=y;_<M;_++)for(let S=g;S<x;S++)h.set(`${S},${_}`,w)}const p=new Map,v=(m,g)=>{let y=p.get(g);if(y||(y=new Map,p.set(g,y)),y.has(m))return y.get(m);const x=m/r-.5,M=g/r-.5,w=Math.floor(x),_=Math.floor(M),S=(A,D)=>h.get(`${A},${D}`)??d,E=S(w,_).clone().lerp(S(w+1,_),x-w),C=S(w,_+1).clone().lerp(S(w+1,_+1),x-w),b=E.lerp(C,M-_);return y.set(m,b),b};s.terrainPolygon(u,t,.15,v)}const l=s.mesh(i);return l&&(l.receiveShadow=!0),l}function Bc(n,e){const t=e;return n==="solid-solid"?[{id:"left-solid",offset:t,broken:!1},{id:"right-solid",offset:-t,broken:!1}]:n==="solid-broken"?[{id:"left-solid",offset:t,broken:!1},{id:"right-broken",offset:-t,broken:!0}]:n==="broken-solid"?[{id:"left-broken",offset:t,broken:!0},{id:"right-solid",offset:-t,broken:!1}]:[{id:n,offset:0,broken:n==="broken"||n==="guide"}]}function bS(n,e,t,i){const s=[];for(let r=n;r<e-1e-7;r+=t+i)s.push([r,Math.min(e,r+t)]);return s}function SS(n){const e=n.filter(Boolean).map(i=>i.w).sort((i,s)=>i-s);if(e.length<4)return null;const t=e[e.length>>1];return{median:t,ok:n.map(i=>i&&i.w>t*.8&&i.w<t*1.25)}}const wS=new ie("#e0b045"),zc=new ie("#e1e0d6"),Nr=.15,ES=(n,e,t)=>n.map((i,s)=>i+t*(e[s]-i));function AS(n,e,t,i){if(!iu(e))return 0;const s=e.stations.map((h,p)=>ci(e,p,i)),r=[0];for(let h=1;h<s.length;h++)r.push(r.at(-1)+Math.hypot(s[h].x-s[h-1].x,s[h].z-s[h-1].z));const{median:o,ok:c}=SS(s.map(({left:h,right:p})=>({w:h+p}))),a=e.lanes??(e.oneway?1:2),l=Math.min(a,Math.max(1,Math.floor(o/2.6))),u=[];if(!e.oneway&&l>=2&&l%2===0)for(const h of Bc("solid-solid",Nr))u.push({...h,color:wS,fraction:.5});if(e.oneway||l>=4&&l%2===0)for(let h=1;h<l;h++)!e.oneway&&h*2===l||u.push({...Bc("broken",Nr)[0],color:zc,fraction:h/l});if(/^(motorway|trunk|primary|secondary)$/.test(e.kind)&&o>=7.5){const[h]=Bc("solid",Nr);u.push({...h,color:zc,fraction:0,offset:.28},{...h,color:zc,fraction:1,offset:-.28})}const f=(e.junctionClearance??[]).map(([h,p])=>[r[h]-p-1.6,r[h]+p+1.6]),d=n.positions.length;for(const h of u){const p=Qt(t,n,h.color),v=r.at(-1),m=12,g=s[0],y=s[1],x=r[1]||1,M=(g.x*(y.x-g.x)+g.z*(y.z-g.z))/x%m,w=h.broken?bS(-m-M,v,3.25,m-3.25):[[0,v]];let _=0;const S=({left:E,right:C})=>-E+(E+C)*h.fraction+h.offset;for(let E=1;E<s.length;E++){const C=r[E-1],b=r[E],A=s[E-1],D=s[E],P=[Math.min(A.x,D.x),Math.min(A.z,D.z),Math.max(A.x,D.x),Math.max(A.z,D.z)];if(b-C<.015||!c[E-1]||!c[E]||!Ne(P,t.bounds,e.width)||f.some(([R,I])=>C<I&&b>R))continue;for(;_<w.length&&w[_][1]<=C;)_++;const T=(R,I)=>ES(Hi(A,S(A)+Nr*.5*I),Hi(D,S(D)+Nr*.5*I),R),L=mi(e)+.029;for(let R=_;R<w.length&&w[R][0]<b;R++){const I=(Math.max(C,w[R][0])-C)/(b-C),U=(Math.min(b,w[R][1])-C)/(b-C);U-I<1e-4||p([T(I,-1),T(U,-1),T(U,1),T(I,1)].map(([N,B])=>[N,B,L,0]))}}}return(n.positions.length-d)/9}const kp=new ie("#e9e3cd"),TS=new ie("#a3a298"),RS=new ie("#87877f"),Np=/^(motorway|trunk|motorway_link|trunk_link)$/;function CS(n,e){const[t,i]=e;let s,r=3.6;for(const o of n)if(!(!o.paved||o.walk||o.bridge||Np.test(o.kind)||t<o.box[0]-r||t>o.box[2]+r||i<o.box[1]-r||i>o.box[3]+r))for(let c=0;c<o.stations.length-1;c++){const[a,l]=o.stations[c],[u,f]=o.stations[c+1],d=u-a,h=f-l,p=Math.hypot(d,h);if(p<.1)continue;const v=Math.max(0,Math.min(1,((t-a)*d+(i-l)*h)/(p*p))),m=a+d*v,g=l+h*v,y=Math.hypot(t-m,i-g);y>=r||y>o.width*.58||(r=y,s={x:m,z:g,tx:d/p,tz:h/p,road:o,i:c,along:v})}return s}function PS(n,e,t,i,s){const{x:r,z:o,tx:c,tz:a,road:l,i:u,along:f}=e,d=i?.get(l.id),h=y=>d?d[u][y]+(d[u+1][y]-d[u][y])*f:l.width*.5,p=h(0)-.18,v=h(1)-.18,m=(y,x)=>[r+c*y-a*x,o+a*y+c*x],g=(y,x,M,w)=>Vi(n,[[m(y,M),m(x,M),m(x,w),m(y,w)]],s,kp,mi(l)+.019);if(t==="lines")g(-1.24,-1.13,-p,v),g(1.13,1.24,-p,v);else{const y=(p+v)/Math.max(3,Math.ceil((p+v)/.8));for(let x=-p+y*.16;x<v;x+=y)g(-1.22,1.22,x,Math.min(v,x+y*.65))}}function LS(n,e,t,i,s,r){const o=i?.get(e.id),c=e.stations,a=mi(e),l=a+.133,u=Qt(t,n,TS);for(const f of e.curbSides??[]){const d=(h,p)=>{const v=ci(e,h,o),m=f<0?v.left:v.right;return Hi(v,f*(m+p))};for(let h=2;h<c.length-3;h++){const p=d(h,-.02),v=d(h+1,-.02),m=d(h+1,.15),g=d(h,.15),y=Math.hypot(v[0]-p[0],v[1]-p[1]);if(y<.025)continue;const x=r.filter(E=>Math.abs(E.i-h)<4),M=x.length?Math.ceil(y/.5):1,w=E=>{const[C,b]=p.map((R,I)=>R+(v[I]-R)*E),[A,D]=g.map((R,I)=>R+(m[I]-R)*E),P=x.map(({x:R,z:I,tx:U,tz:N})=>Math.abs((C-R)*U+(b-I)*N)),T=Math.max(0,Math.min(1,(Math.min(...P)-1.17)/.92)),L=a+.025+(l-a-.025)*T;return[[C,b,L,0],[A,D,L,0]]};let[_,S]=w(0);for(let E=1;E<=M;E++){const[C,b]=w(E/M);u([_,C,b,S]);const[A,D,P]=_,[T,L,R]=C;if(We(t.bounds,A,D)&&We(t.bounds,T,L)){const I=s(A,D),U=s(T,L);n.quad([A,I+a-.004,D],[T,U+a-.004,L],[T,U+R,L],[A,I+P,D],RS)}_=C,S=b}}}}function DS(n,e,t,i){const{stations:s}=n;for(let r=e,o=r+t;o>=0&&o<s.length;r=o,o+=t){const[c,a]=s[r],[l,u]=s[o],f=Math.hypot(l-c,u-a);if(!(f<.12)){if(i<=f){const d=i/f;return{point:[c+(l-c)*d,a+(u-a)*d],outward:[(l-c)/f,(u-a)/f],i:r,j:o,t:d}}i-=f}}return null}function IS(n,e,t,i){const s=new Map;for(const a of e.roads)for(const[l,u]of a.junctionClearance??[]){if(!a.paved||a.walk||a.bridge||Np.test(a.kind)||/^(service|driveway)$/.test(a.kind))continue;const f=a.stations[l],d=f.map(h=>Math.round(h*4)).join(",");s.has(d)||s.set(d,{point:f,approaches:[]}),s.get(d).approaches.push({road:a,index:l,clearance:u})}const r=new Set,o=new Set,c=[];for(const a of e.landmarks??[]){if(a.kind!=="traffic_signals"||!a.point)continue;const[l,u]=a.point;let f,d=21;for(const h of s.values()){const p=Math.hypot(l-h.point[0],u-h.point[1]);p>=d||(d=p,f=h)}if(!(!f||r.has(f))){r.add(f);for(const{road:h,index:p,clearance:v}of f.approaches)for(const m of[-1,1]){const g=m===-1?"forward":"backward";if(h.oneway&&h.onewayHeading!==g)continue;const y=DS(h,p,m,v+2.65);if(!y)continue;const[x,M]=y.point,[w,_]=y.outward,S=[Math.round(x/1.5),Math.round(M/1.5),Math.round(w*2),Math.round(_*2)].join(",");if(o.has(S))continue;const E=i?.get(h.id),C=h.width*.5,b=I=>E?E[y.i][I]*(1-y.t)+E[y.j][I]*y.t:C,A=b(m===-1?1:0),D=b(m===-1?0:1),P=h.oneway?-D+.22:.12,T=A-.23,L=(I,U)=>[x+w*I+_*U,M+_*I-w*U],R=n.positions.length;Vi(n,[[L(-.16,P),L(.16,P),L(.16,T),L(-.16,T)]],t,kp,mi(h)+.017),R!==n.positions.length&&(o.add(S),c.push({id:a.id,kind:"signal stop bar",source:a.source,point:y.point,representative:!0}))}}}return c}function Fp({terrain:n,features:e,materials:t},i=null){const s=new it,r=[],o=new Map,c=(l,u)=>Ve(n,l,u);for(const l of e.crossings??[]){const[u,f]=l.point;if(!Ne([u-14,f-14,u+14,f+14],n.bounds))continue;const d=CS(e.roads,l.point);if(!d)continue;const h=o.get(d.road)??[];h.push(d),o.set(d.road,h);const p=s.positions.length;PS(s,d,l.finish,i,n),p!==s.positions.length&&r.push({id:l.id,kind:"marked crossing",source:"Overture",point:l.point,representative:!0})}for(const l of e.roads){const u=AS(s,l,n,i?.get(l.id));if(u&&r.push({id:l.id,kind:"corridor paint",source:l.source,triangles:u,representative:!0}),!l.paved||l.walk||l.bridge||!l.curbSides?.length)continue;const f=s.positions.length;LS(s,l,n,i,c,o.get(l)??[]),f!==s.positions.length&&r.push({id:l.id,kind:"raised curb",source:l.source,representative:!0})}r.push(...IS(s,e,n,i));const a=s.mesh(t.landmarks);return a&&(a.receiveShadow=!0),{mesh:a,records:r}}const Rl=new ie("#e8e4d4"),or=new ie("#515a52"),Bf=new ie("#4a524b"),US={tennis:"#405d82",pickleball:"#506b7b",basketball:"#5f746e"},kS=new ie("#536e5e"),NS=new ie("#525550"),FS=new ie("#737060"),OS=new ie("#d3d6ca"),Gc=new ie("#a5573a");function BS(n,e,t){const{halfLength:i}=e;let s=0;for(const r of[-1,1]){const o=r*(i+.62),c=r*(i-1.22),a=r*(i-1.6);if(![-.29,.29].every(h=>[-.29,.29].every(p=>et(...Ni(e,o+h,p),e.outline))))continue;const l=t(...Ni(e,o,0)),u=(h,p,v)=>{const[m,g]=Ni(e,h,p);return[m,l+v,g]},f=(h,p,v,m,g,y,x)=>{const M=[[-1,-1],[-1,1],[1,1],[1,-1]],w=M.map(([S,E])=>u(h+S*m/2,p+E*g/2,v-y/2)),_=M.map(([S,E])=>u(h+S*m/2,p+E*g/2,v+y/2));n.quad(..._,x);for(let S=0;S<4;S++)n.quad(w[S],w[(S+1)%4],_[(S+1)%4],_[S],x)};f(o,0,.54,.24,.23,1.12,or),f(o,0,1.69,.115,.115,3.42,or),f((o+c)/2,0,3.24,Math.abs(o-c),.11,.09,or),f(c,0,3.42,.06,1.8,1.05,OS),f(c-r*.035,0,3.24,.015,.59,.038,or),f(c-r*.18,0,3.045,.3,.11,.045,Gc);const d=(h,p,v)=>u(a+p*Math.cos(h*Math.PI/10),p*Math.sin(h*Math.PI/10),v);for(let h=0;h<20;h++)n.quad(d(h,.24,3.057),d(h+1,.24,3.057),d(h+1,.222,3.057),d(h,.222,3.057),Gc),n.quad(d(h,.24,3.044),d(h+1,.24,3.044),d(h+1,.24,3.057),d(h,.24,3.057),Gc),n.quad(d(h,.225,3.044),d(h+.07,.225,3.044),d(h+1,.135,2.68),d(h+.93,.135,2.68),Rl);s++}return s}function zS({terrain:n,features:e,materials:t}){const i=new it,s=new it,r=new it,o=new it,c=[],a=new Map,l=(v,m)=>Ve(n,v,m),u=e.courtPlans??Ky(e.courts);for(const[v,m]of u.entries()){const{halfLength:g,halfWidth:y,sport:x,netHeight:M}=m,w=ou(m,n),_=w?.height??((R,I)=>l(R,I)+.146),S=(R,I)=>Ni(m,R,I),E=(R,I)=>{const[U,N]=S(R,I);return[U,_(U,N)+.006,N]},C=[S(-g,-y),S(g,-y),S(g,y),S(-g,y)],b=i.positions.length,A=new ie(US[x]),D=(R,I,U,N)=>{const B={outer:I,holes:[]},V=(G,q)=>_(G,q)+U;w?R.flatPolygon(B,V,N):R.draped(B,n.bounds,V,N,1.6)};if(w){s.flatPolygon({...m.outline,holes:[C]},w.height,kS);const R=m.outline.outer;for(let I=0;I<R.length;I++){const[U,N]=R[I],[B,V]=R[(I+1)%R.length],G=w.height(U,N),q=w.height(B,V),z=Math.max(G-.075,w.bottom),X=Math.max(q-.075,w.bottom);s.quad([U,z,N],[B,X,V],[B,q,V],[U,G,N],NS),s.quad([U,w.bottom,N],[B,w.bottom,V],[B,X,V],[U,z,N],FS)}}D(i,C,0,A);const P=(R,I,U,N,B=.06)=>{const V=Math.hypot(U-R,N-I),G=(N-I)*B*.5/V,q=(R-U)*B*.5/V;D(r,[S(R+G,I+q),S(U+G,N+q),S(U-G,N-q),S(R-G,I-q)],w?.012:.021,Rl)},T=(R,I,U,N,B,V,G)=>{const q=Array.from({length:G+1},(z,X)=>{const Y=N+(B-N)*X/G;return[R+V*U*Math.cos(Y),I+U*Math.sin(Y)]});for(let z=1;z<q.length;z++)P(...q[z-1],...q[z]);return q};for(const R of[-g,g])P(R,-y,R,y);for(const R of[-y,y])P(-g,R,g,R);if(x==="tennis"||x==="pickleball"){const R=x==="tennis"?6.4:2.13,I=x==="tennis"?Math.min(4.115,y):y;if(I<y)for(const U of[-I,I])P(-g,U,g,U);for(const U of[-R,R])P(U,-I,U,I);if(x==="tennis")P(-R,0,R,0);else for(const U of[-1,1])P(U*R,0,U*g,0)}else{P(0,-y,0,y),T(0,0,1.83,0,2*Math.PI,1,48);for(const R of[-1,1]){const I=R*(g-5.8);for(const V of[-2.45,2.45])P(R*g,V,I,V);P(I,-2.45,I,2.45),T(I,0,1.83,-Math.PI/2,Math.PI/2,-R,24);const U=6.75,N=Math.asin(Math.min(y-.9,U-.08)/U),B=T(R*(g-1.6),0,U,-N,N,-R,36);for(const[V,G]of[B[0],B.at(-1)])P(R*g,G,V,G)}}if(i.positions.length===b)continue;a.set(v,[b,i.positions.length]);const L=We(n.bounds,...m.center);if(M&&L){const R=(V,G,q)=>{const z=E(V,G);return z[1]+=q,z},I=y+(x==="tennis"?.914:.27),U=[-I,I].every(V=>et(...S(0,V),m.outline))?I:y-.04;for(const V of[-U,U])o.quad(R(-.045,V,0),R(.045,V,0),R(.045,V,M+.075),R(-.045,V,M+.075),or),o.quad(R(0,V-.045,0),R(0,V+.045,0),R(0,V+.045,M+.075),R(0,V-.045,M+.075),or);const N=V=>M-(1-Math.abs(V/U))*.075,B=Math.ceil(2*U/.24);for(let V=0;V<B;V++){const G=-U+V*2*U/B,q=-U+(V+1)*2*U/B;o.quad(R(0,G,N(G)-.042),R(0,q,N(q)-.042),R(0,q,N(q)),R(0,G,N(G)),Rl),o.quad(R(0,G,.1),R(0,G+.011,.1),R(0,G+.011,N(G)-.02),R(0,G,N(G)-.02),Bf);for(const z of[.24,.44,.64])o.quad(R(0,G,z),R(0,q,z),R(0,q,z+.009),R(0,G,z+.009),Bf)}}if(L){const R=x==="basketball"?BS(o,m,_):0;c.push({id:m.id,source:m.source,kind:x,point:m.center,outline:m.outline.box,representative:!0,hoops:R,gradeFitted:!!w,...w?{gradeSlope:w.slope,maxRaise:w.maxRaise}:{}})}}const f=s.mesh(t.court),d=i.mesh(t.court),h=r.mesh(t.courtMarkings),p=o.mesh(t.landmarks);for(const v of[f,d,h])v&&(v.receiveShadow=!0);return p&&(p.castShadow=p.receiveShadow=!0),{objects:[f,d,h,p].filter(Boolean),records:c,courtSurface:d,courtSpans:a}}const GS=new ie("#ded8c3"),Yo=new ie("#e2ded3"),HS=new ie("#b6b2a6");function VS(n,e){return e.some(t=>t.kind==="fence"&&Ne(t.box,n,1.6))}function WS(n,e,t,i=[]){const s=new it,r=new it,o=new it,c=new it(!0);let a=0,l=0;const u=(h,p)=>Ve(n,h,p)+.158;for(const{layout:h}of t){if(!h)continue;const{home:p,axis:v,other:m,spacing:g,lengths:y,backstop:x}=h,M=(P,T)=>[p[0]+v[0]*P+m[0]*T,p[1]+v[1]*P+m[1]*T],w=(P,T,L)=>{const[R,I]=M(P,T);return[R,u(R,I)+L,I]},_=P=>({outer:P.map(([T,L])=>M(T,L)),holes:[]}),S=(P,T,L,R)=>s.draped(_([[P,T],[L,T],[L,R],[P,R]]),n.bounds,u,GS,1.7);S(.21,-.05,y[0],.045),S(-.05,.21,.045,y[1]);const E=g*(g>24?.48:.44),C=.3;s.draped(_([[E-C,E-.08],[E-.08,E-C],[E+C,E+.08],[E+.08,E+C]]),n.bounds,(P,T)=>u(P,T)+.009,Yo,.5);const b=Math.SQRT1_2,A=(P,T)=>[(P+T)*b,(P-T)*b],D=[[0,0],[.216,.216],[.432,.216],[.432,-.216],[.216,-.216]];s.draped(_(D.map(([P,T])=>A(P,T))),n.bounds,(P,T)=>u(P,T)+.004,Yo,.5);for(const[P,T]of[[g,.18],[g,g],[.18,g]]){const L=N=>[[-N,-N],[N,-N],[N,N],[-N,N]],R=L(.19).map(([N,B])=>w(P+N,T+B,-.009)),I=L(.19).map(([N,B])=>w(P+N,T+B,.034)),U=L(.147).map(([N,B])=>w(P+N,T+B,.064));for(let N=0;N<4;N++){const B=(N+1)%4;r.quad(R[N],R[B],I[B],I[N],HS),r.quad(I[N],I[B],U[B],U[N],Yo)}r.quad(...U,Yo)}x?.every(P=>We(n.bounds,...P))&&!VS(kt(x),i)&&Up(o,c,x,n,g>24?4.6:3.5)&&l++,a++}const f=o.mesh(e.landmarks);f&&(f.castShadow=!0);const d=[s.mesh(e.courtMarkings),r.mesh(e.courtMarkings),f,e.fenceScreen&&c.mesh(e.fenceScreen)].filter(Boolean);for(const h of d)h.receiveShadow=!0;return{objects:d,layouts:a,backstops:l}}const DE=new Set(["swing","slide","climbingframe","seesaw","springy"]),XS=({outer:n})=>Math.abs(n.reduce((e,[t,i],s)=>{const[r,o]=n[(s+1)%n.length];return e+t*o-r*i},0))*.5,qS=([n,e,t,i])=>[(n+t)/2,(e+i)/2],Op={compact:[1.52,2.72],connected:[2.76,3.02],swing:[2.15,1.52],slide:[.91,2.21],climbingframe:[1.57,1.41],seesaw:[1.63,.53],springy:[.64,.66]};function Cl({anchor:n,axis:e},t,i){return[n[0]+e[0]*t-e[1]*i,n[1]+e[1]*t+e[0]*i]}function $S(n){let e=0,t=[1,0];for(const[i,[s,r]]of n.outer.entries()){const[o,c]=n.outer[(i+1)%n.outer.length],a=Math.hypot(o-s,c-r);if(a<=e)continue;const l=(o-s||c-r)>=0?1:-1;t=[l*(o-s)/a,l*(c-r)/a],e=a}return t}function YS(n){const[e,t]=Op[n.model];return[-1,0,1].flatMap(i=>[-1,0,1].map(s=>Cl(n,i*e,s*t)))}function jS(n,e){const{anchor:[t,i],axis:[s,r]}=n,[o,c]=Op[n.model],a=Math.hypot(o,c),l=([f,d])=>[(f-t)*s+(d-i)*r,(d-i)*s-(f-t)*r];function u([f,d],[h,p],v,m){let g=0,y=1;for(const[x,M,w]of[[f,h,v],[d,p,m]]){const _=M-x;if(Math.abs(_)<1e-8){if(Math.abs(x)>w)return!1;continue}const S=(-w-x)/_,E=(w-x)/_;g=Math.max(g,Math.min(S,E)),y=Math.min(y,Math.max(S,E))}return g<=y}for(const f of e){const d=f.width/2+.22,[h,p,v,m]=f.box,g=d+a;if(t<h-g||t>v+g||i<p-g||i>m+g)continue;const y=(f.stations??f.points).map(l);for(let x=1;x<y.length;x++)if(u(y[x-1],y[x],o+d,c+d))return!0}return!1}function ZS(n,e,t=null){const{landmarks:i=[]}=n,s=i.filter(f=>f.profile==="play-equipment"),r=i.filter(f=>f.kind==="playground"&&f.outer);if(!s.length&&!r.length)return[];const o=["water","buildings","parking","courts"].flatMap(f=>n[f]??[]),c=(n.roads??[]).filter(f=>!f.bridge&&!f.tunnel&&f.width>0),{bounds:a}=e;function l(f,d=null){if(!We(a,...f.anchor))return!1;const h=YS(f);if(jS(f,c)||h.some(([v,m])=>d&&!et(v,m,d)||!We(a,v,m)||o.some(g=>We(g.box,v,m)&&et(v,m,g))))return!1;const p=h.map(([v,m])=>Ve(e,v,m));return Math.max(...p)-Math.min(...p)<=.67}const u=[];if(t===null)for(const f of s){const{point:d,orientation:h,equipment:p}=f,v=Number.isFinite(h)?(h+180)*Math.PI/180:0,m=[Math.cos(v),Math.sin(v)],g={feature:f,anchor:d,axis:m,model:p,placement:"Mapped equipment point"};l(g)&&u.push(g)}for(const f of r){const[d,h,p,v]=f.box,m=qS(f.box);if(!We(a,...m)||(p-d)*(v-h)>15e3||s.some(_=>et(..._.point,f)))continue;const g=t?.find(_=>_.id===f.id);if(t&&!g)continue;const y=$S(f),x=g?.anchors??[{point:m}];if(!g){for(let S=1;S<8;S++)for(let E=1;E<8;E++)x.push({point:[d+(p-d)*E/8,h+(v-h)*S/8]});const _=({point:[S,E]})=>Math.hypot(S-m[0],E-m[1]);x.sort((S,E)=>_(S)-_(E))}const M=XS(f)>185?["connected","compact"]:["compact"];let w=null;for(const _ of M){for(const{point:S,confidence:E}of x){const C={feature:f,anchor:S,axis:y,model:_,placement:t?"NAIP-supported play surface":"Mapped play area",confidence:E};if(l(C,f)){w=C;break}}if(w)break}w&&u.push(w)}return u}const KS=new gs,JS=new si(1,1,1,8),QS=new $(0,1,0),ew=new ps,un=n=>new ie(n),Hc=un("#424c4d"),Fr=un("#889091"),Ws=un("#60594c"),tw=un("#b6a588"),zf=[{roof:un("#365e7e"),slide:un("#c9a14b"),panels:un("#537d78")},{roof:un("#945c44"),slide:un("#c5a466"),panels:un("#426b85")},{roof:un("#547157"),slide:un("#42848e"),panels:un("#b78e4f")}];function nw(n,e,t){const{anchor:i,model:s,feature:r}=e,o=r.profile==="surface"?.095:0,c=Ve(t,...i)+o,a=(_,S)=>Ve(t,...Cl(e,_,S))-c+o,l=Array.from(String(r.id),_=>_.charCodeAt(0)).reduce((_,S)=>_+S,0),u=zf[l%zf.length],f=(_,S,E)=>{const[C,b]=Cl(e,_,E);return[C,c+S,b]},d=new $;function h(_,S,E,C,b=ew){const{position:A}=_.attributes,{index:D}=_,P=Array.from({length:A.count},(T,L)=>(d.fromBufferAttribute(A,L).multiply(E).applyQuaternion(b).add(S),f(d.x,d.y,d.z)));for(let T=0;T<D.count;T+=3)n.triangle(P[D.getX(T)],P[D.getX(T+1)],P[D.getX(T+2)],C)}const p=(_,S,E,C,b,A,D)=>h(KS,new $(_,S,E),new $(C,b,A),D);function v(_,S,E,C=Hc){const b=new $(..._),A=new $(...S),D=A.clone().sub(b),P=D.length();P<.001||h(JS,b.addScaledVector(D,.5),new $(E,P,E),C,new ps().setFromUnitVectors(QS,D.normalize()))}const m=(_,S,E,C,b)=>n.quad(f(..._),f(...S),f(...E),f(...C),b);function g(_,S,E,C=.062){const b=a(_,S);v([_,b-.21,S],[_,E,S],C),v([_,b-.035,S],[_,b+.085,S],C*1.34,Fr),v([_,E-.024,S],[_,E+.016,S],C*1.05)}function y(_,S,E,C){const b=a(_,E)+.17;let A=[S,C];for(let D=1;D<=18;D++){const P=D/18,T=S+(E-S)*P,L=C+(b-C)*P*P*(3-2*P),[R,I]=A;m([_-.32,I,R],[_-.32,L,T],[_+.32,L,T],[_+.32,I,R],u.slide),m([_+.32,I-.065,R],[_+.32,L-.065,T],[_-.32,L-.065,T],[_-.32,I-.065,R],u.slide);for(const U of[-1,1]){const N=_+U*.32,B=_+U*.352;m([N,I-.065,R],[N,L-.065,T],[N,L+.13,T],[N,I+.13,R],u.slide),m([N,I+.13,R],[N,L+.13,T],[B,L+.13,T],[B,I+.13,R],u.slide),m([B,I+.13,R],[B,L+.13,T],[B,L-.065,T],[B,I-.065,R],u.slide)}A=[T,L]}v([_-.21,a(_-.21,E-.17)-.04,E-.17],[_-.21,b-.03,E-.17],.037),v([_+.21,a(_+.21,E-.17)-.04,E-.17],[_+.21,b-.03,E-.17],.037)}function x(_,S,E){const C=Math.max(a(_-.36,S-.45),a(_+.36,S-.45));for(const b of[-.36,.36])v([_+b,a(_+b,S-.45)-.05,S-.45],[_+b,E+.63,S+.1],.039);for(let b=C+.22;b<E-.05;b+=.22){const A=(b-C)/(E+.63-C);v([_-.36,b,S-.45+A*.55],[_+.36,b,S-.45+A*.55],.035,Fr)}}function M(_,S,E,C,b){const[A,D]=E,P=(L,R)=>[_+A+(D-A)*L,R,S+C[0]+(C[1]-C[0])*L];for(const L of[b+.12,b+.76])v(P(0,L),P(1,L),.035);const T=Math.max(2,Math.ceil(Math.hypot(D-A,C[1]-C[0])/.15));for(let L=0;L<=T;L++)v(P(L/T,b+.12),P(L/T,b+.76),.018,u.panels)}function w(_,S,E,C){for(const L of[-.71,.71])for(const R of[-.72,.72])g(_+L,S+R,E+1.55);p(_,E-.1,S,1.56,.17,1.56,Hc);for(let L=-3;L<=3;L++)p(_,E-.013,S+L*.215,1.53,.057,.208,Ws);for(const L of[-1,1])C!==L&&M(_,S,[L*.72,L*.72],[-.72,.72],E),M(_,S,[-.72,-.39],[L*.72,L*.72],E),M(_,S,[.39,.72],[L*.72,L*.72],E);const b=E+1.5,A=b+.43,D=l%2===0,P=D?1.18:.97,T=[[-P,-.95],[-P,.95],[P,.95],[P,-.95]].map(([L,R])=>[_+L,b,S+R]);for(let L=0;L<4;L++){const R=T[L],I=T[(L+1)%4],U=[_,A,S];if(D){const N=(q,z)=>q.map((X,Y)=>(X+z[Y])*.5),B=N(R,I),V=N(R,U),G=N(I,U);B[1]-=.085,V[1]-=.063,G[1]-=.063;for(const[q,z,X]of[[R,B,V],[B,I,G],[V,G,U],[B,G,V]])n.triangle(f(...q),f(...z),f(...X),u.roof);v(R,B,.013,u.roof),v(B,I,.013,u.roof)}else n.triangle(f(...R),f(...I),f(...U),u.roof);m([R[0],R[1]-.055,R[2]],[I[0],I[1]-.055,I[2]],I,R,u.roof),v(R,U,.019,u.roof)}}if(s==="connected"||s==="compact"){const _=s==="connected",S=_?-1.32:0;if(w(S,-.18,1.18,_?1:0),y(S,.58,2.58,1.18),x(S,-.96,1.18),_){w(1.32,-.18,1.04,-1);for(let E=0;E<7;E++){const C=E/6;p((C-.5)*.96,1.1+(.5-C)*.14-.018,-.18,.17,.079,.96,Ws)}for(const E of[-.64,.28]){v([-.58,1.13,E],[.58,.99,E],.055),v([-.58,1.94,E],[.58,1.8,E],.038);for(const C of[-.52,-.26,0,.26,.52])v([C,1.08-C*.13,E],[C,1.87-C*.13,E],.022,u.panels)}x(1.32,-.96,1.04),p(1.32,1.53,.53,.75,.64,.074,u.panels)}}else if(s==="swing"){const _=Math.max(1.85,Math.min(3.35,r.height??2.6)),S=Math.min(1.9,Math.max(1.48,(r.width??3.62)*.5));for(const E of[-S,S])for(const C of[-1,1])v([E,a(E,C*1.02)-.04,C*1.02],[E,_,0],.069);v([-S-.11,_,0],[S+.11,_,0],.071,u.roof);for(const E of[-.83,.83]){const C=a(E,0)+.53;for(const b of[-1,1])v([E+b*.27,_-.06,0],[E+b*.23,C,0],.014,Fr);p(E,C,0,.55,.053,.25,Ws)}}else if(s==="slide"){const _=Math.max(.78,Math.min(2.1,r.height??1.28));for(const S of[-.42,.42])for(const E of[-1.36,-.67])g(S,E,_+.65,.051);p(0,_-.035,-1.01,.94,.075,.77,Ws);for(const S of[-.42,.42])M(0,-1.01,[S,S],[-.35,.35],_-.12);x(0,-1.41,_),y(0,-.63,2.04,_)}else if(s==="climbingframe"){for(const _ of[-1.34,1.34])for(const S of[-.85,.85])g(_,S,2.15);for(const _ of[-.85,.85])v([-1.34,2.13,_],[1.34,2.13,_],.05,u.panels);for(let _=-3;_<=3;_++)v([_*.4,2.13,-.86],[_*.4,2.13,.86],.038,Fr);for(const _ of[-1.34,1.34])for(let S=1;S<=6;S++)v([_,a(_,0)+S*.27,-.85],[_,a(_,0)+S*.27,.85],.034,tw)}else if(s==="seesaw"){g(0,0,.77,.093),p(0,.78,0,2.98,.13,.135,u.roof);for(const _ of[-1.26,1.26])p(_,.875,0,.42,.074,.31,Ws),v([_*.77,.86,-.11],[_*.77,1.13,-.11],.03),v([_*.77,1.13,-.11],[_*.77,1.13,.11],.03),v([_*.77,1.13,.11],[_*.77,.86,.11],.03)}else{let _=[.12,.04,0];for(let S=1;S<=30;S++){const E=S*Math.PI/3,C=[.12*Math.cos(E),.04+.014*S,.12*Math.sin(E)];v(_,C,.029,Hc),_=C}p(0,.6,0,.87,.19,.33,u.slide),p(0,.715,0,.45,.072,.35,Ws),v([.3,.67,0],[.3,.97,0],.045),v([.3,.97,-.21],[.3,.97,.21],.031,Fr)}}function Bp({terrain:n,features:e,materials:t},i=null,s=null){const r=new Map;for(const o of ZS(e,n,i)){const{feature:c,anchor:a,model:l,placement:u,confidence:f}=o,d=s?.get(c.id)?.record;if(d?.model===l&&Math.hypot(a[0]-d.anchor[0],a[1]-d.anchor[1])<1)continue;const h=new it;nw(h,o,n);const p=h.mesh(t.landmarks);p.castShadow=p.receiveShadow=!0;const v={id:c.id,kind:c.kind,box:c.box,source:c.source,anchor:a,model:l,placement:u,representative:!0,...f==null?{}:{confidence:f}};r.set(c.id,{mesh:p,record:v})}return r}function zp(n,e){const t=n.width*.5,i=n.stations.map(()=>[t,t]);for(const[s,r,o]of e)i[s]=[r,o];return i}const iw=new ie("#575b58"),sw=new ie("#88877d"),rw=new ie("#68744d"),ea=([n,e],[t,i])=>n*i-e*t,es=([n,e],[t,i],s)=>[n+t*s,e+i*s],Ma=([n,e],[t,i])=>[n-t,e-i];function ow(n,e,t){const i=n.stations[e],s=Ma(n.stations[e+t],i),r=Math.hypot(...s);if(r<.12)return null;const o=s.map(a=>a/r);let c=r;for(let a=e+t*2;n.stations[a]&&c<16;a+=t){const l=Ma(n.stations[a],i);if(Math.abs(ea(o,l))>.16)break;c=Math.hypot(...l)}return{road:n,direction:o,run:c,start:i,angle:Math.atan2(o[1],o[0])}}function aw(n){const e=new Map;for(const t of n)if(nu(t))for(const[i]of t.junctionClearance??[]){const s=t.stations[i],r=s.map(c=>Math.round(c*20)).join(",");e.has(r)||e.set(r,{id:r,point:s,arms:[]});const{arms:o}=e.get(r);for(const c of[-1,1]){if(!t.stations[i+c])continue;const a=ow(t,i,c);a&&o.push(a)}}return e.values()}function cw(n,e){if(_r(n.road)!==_r(e.road)||n.road.curbSides?.length||e.road.curbSides?.length||[n,e].some(({road:M})=>/^(driveway|motorway|trunk)|_link$/.test(M.kind)))return null;const[t,i]=n.direction,[s,r]=e.direction,o=ea(n.direction,e.direction),c=t*s+i*r;if(o<.78||Math.abs(c)>.6)return null;const a=es(n.start,[-i,t],n.road.width*.5),l=es(e.start,[r,-s],e.road.width*.5),u=Ma(l,a),f=ea(u,e.direction)/o,d=ea(u,n.direction)/o;if(f<.3||d<.3)return null;const h=Math.min(3.2,Math.min(n.road.width,e.road.width)*.47,n.run-f-.4,e.run-d-.4);if(h<1.4)return null;const p=es(a,n.direction,f),v=Math.acos(-c),m=h/Math.tan(v/2),g=ny([es(p,n.direction,h*2),p,es(p,e.direction,h*2)],m).slice(1,-1),y=es(g[0],[-i,t],m),x=g.map((M,w)=>{const _=w/(g.length-1),S=gl(n.road)*(1-_)+gl(e.road)*_;return es(M,Ma(y,M),S/m)});return{corner:p,edge:g,outer:x}}function lw({terrain:n,features:e,materials:t}){const i=new it(!0),s=[],r=[...e.buildings??[],...e.water??[],...e.parking??[],...e.courts??[],...(e.landmarks??[]).filter(c=>c.profile==="deck"||c.profile==="barrier")];for(const{id:c,point:a,arms:l}of aw(e.roads)){if(l.length<3||l.length>4||!Ne([a[0],a[1],a[0],a[1]],n.bounds,14)||(l.sort((f,d)=>f.angle-d.angle),l.some((f,d)=>{const h=l[(d+1)%l.length];return f.direction[0]*h.direction[0]+f.direction[1]*h.direction[1]>.94})))continue;const u=[];for(const[f,d]of l.entries()){const h=l[(f+1)%l.length],p=cw(d,h);if(!p)continue;const{corner:v,edge:m,outer:g}=p,y=kt([v,...g]);if(!Ne(y,n.bounds)||r.some(b=>Ne(b.box,y,.35)))continue;const x=i.positions.length,M=mi(d.road),w=_r(d.road)?sw:iw,_=Qt(n,i,w,null,!0),S=Qt(n,i,w,rw,!1),E=([b,A])=>[b,A,M,0],C=([b,A])=>[b,A,.025,.9];for(let b=1;b<m.length;b++)_([v,m[b-1],m[b]].map(E)),S([E(m[b-1]),C(g[b-1]),C(g[b]),E(m[b])]);i.positions.length>x&&u.push({box:y,outer:[v,...g],holes:[]})}u.length&&s.push({id:`junction:${c}`,point:a,kind:"rounded junction",corners:u.length,footprints:u,source:[...new Set(l.map(({road:f})=>f.source).filter(Boolean))].join(", "),representative:!0})}const o=i.mesh(t.roads);return o&&(o.receiveShadow=!0),{mesh:o,records:s}}function uw(n,e,t,i,s,{tangentSpan:r=10,lift:o=.12,decks:c=null}={}){const a=n[e],l=n[Math.max(0,e-r)],u=n[Math.min(n.length-1,e+r)];let f=u[0]-l[0],d=u[1]-l[1];const h=Math.hypot(f,d);f/=h,d/=h;const p=Math.max(s(a[0]-f*t/2,a[1]-d*t/2),s(a[0]+f*t/2,a[1]+d*t/2))+o,v=Math.atan2(-d,f);return c&&c.push({x:a[0],z:a[1],hx:t/2,hz:i,c:Math.cos(v),s:Math.sin(v),y:p}),{x:a[0],z:a[1],y:p,len:t,rot:v,dx:f,dz:d,px:-d,pz:f}}const hw=3;function fw(n,e){const t=[];for(let a=0;a<n.length;a+=3)t.push([n[a],n[a+1],n[a+2]]);const i=[];let s=0,r=0;for(let a=1;a<t.length;a++){const l=t[a-1],u=t[a],f=Math.hypot(u[0]-l[0],u[2]-l[2]);if(f<.01)continue;const d=[(u[0]-l[0])/f,0,(u[2]-l[2])/f];for(;r<=s+f+1e-6;){const h=(r-s)/f,p=[l[0]+(u[0]-l[0])*h,l[1]+(u[1]-l[1])*h,l[2]+(u[2]-l[2])*h];i.push({p,t:d,n:[-d[2],0,d[0]],s:r,h:p[1]-e(p[0],p[2])}),r+=hw}s+=f}const o=t.at(-1),c=i.at(-1);c&&Math.hypot(o[0]-c.p[0],o[2]-c.p[2])>.05&&i.push({p:[...o],t:c.t,n:c.n,s,h:o[1]-e(o[0],o[2])});for(let a=1;a<i.length-1;a++){const l=i[a+1].p[0]-i[a-1].p[0],u=i[a+1].p[2]-i[a-1].p[2],f=Math.hypot(l,u)||1;i[a].t=[l/f,0,u/f],i[a].n=[-u/f,0,l/f]}return i}const dw=new ie("#5b5e58"),Vc=new ie("#99948a"),pw=new ie("#89867f"),mw=new ie("#787c79"),gw=new ie("#aaaca2"),vw=new ie("#655f56"),xw=new ie("#8d8d84"),_w=new ie("#54483c");function Xs(n,e,t,i,s,r,o,c,a){const l=e(t,s,o),u=e(i,s,o),f=e(i,r,o),d=e(t,r,o),h=e(t,s,c),p=e(i,s,c),v=e(i,r,c),m=e(t,r,c);n.quad(h,p,v,m,a),n.quad(l,u,p,h,a),n.quad(u,f,v,p,a),n.quad(f,d,m,v,a),n.quad(d,l,h,m,a)}function Mw(n,e,t){const i=new it,s=new Set,r=[],o=(a,l)=>Ve(e,a,l);for(const a of n){if(!a.bridge||e.missing)continue;const l=a.stations[0],u=a.stations.at(-1);if(!We(e.bounds,...l)||!We(e.bounds,...u))continue;const f=Math.hypot(u[0]-l[0],u[1]-l[1]),d=a.width*.5;if(f<7||f>180||d<.75)continue;const h=l.map((T,L)=>(T+u[L])*.5),p=uw([l,h,u],1,f,d,o,{tangentSpan:1,lift:.13}),{x:v,z:m,dx:g,dz:y,px:x,pz:M}=p;if(a.stations.some(([T,L])=>Math.abs((T-v)*x+(L-m)*M)>.55))continue;const w=o(...l)+.13,_=o(...u)+.13,S=o(...h);if(Math.abs(_-w)>f*.12||(w+_)*.5-S<1.35)continue;const E=(T,L)=>[v+g*T+x*L,m+y*T+M*L],C=T=>p.y-(p.y-w)*(1-(T/f+.5))-(p.y-_)*(T/f+.5),b=(T,L,R)=>{const[I,U]=E(T,L);return[I,C(T)+R,U]},A=f*.5,D=d+.16;Xs(i,b,-A,A,-D,D,-.54,-.07,Vc),i.quad(b(-A,-d,0),b(A,-d,0),b(A,d,0),b(-A,d,0),dw);for(const T of[-1,1]){const L=T*(d+.03);Xs(i,b,-A,A,L-.083,L+.083,-.07,.16,Vc);for(let R=-A+1;R<A-.5;R+=2.4)Xs(i,b,R,R+.084,L-.041,L+.041,.16,1.03,mw);for(const R of[.61,1.02])Xs(i,b,-A,A,L-.038,L+.038,R-.055,R,gw)}const P=Math.max(1,Math.round(f/18));for(let T=1;T<P;T++){const L=-A+T*f/P,[R,I]=E(L,0),U=o(R,I)-C(L);U>-.8||(Xs(i,b,L-.42,L+.42,-d*.5,d*.5,U-.15,-.5,pw),Xs(i,b,L-.64,L+.64,-d*.78,d*.78,-.75,-.53,Vc))}s.add(a.id),r.push({id:a.id,kind:"fitted bridge",source:a.source,point:h,span:f,representative:!0})}const c=i.mesh(t);return c&&(c.castShadow=c.receiveShadow=!0),{mesh:c,built:s,records:r}}function yw(n,e,t){const i=new it,s=[],r=(u,f)=>Ve(e,u,f),o=Qt(e,i,vw),c=Qt(e,i,xw),a=Qt(e,i,_w);for(const u of n){if(!Ne(u.box,e.bounds,3)||u.points.length<2)continue;const f=u.points.flatMap(([g,y])=>[g,r(g,y),y]),d=fw(f,r),h=(g,y,x)=>[g.p[0]+g.n[0]*y,g.p[2]+g.n[2]*y,x,0],p=(g,y,x,M,w)=>[h(g,x,w),h(y,x,w),h(y,M,w),h(g,M,w)],v=i.positions.length,m=u.gauge*.5;for(let g=1;g<d.length;g++){const y=d[g-1],x=d[g],M=x.s-y.s,w=kt([[y.p[0],y.p[2]],[x.p[0],x.p[2]]]);if(!(M<.02||!Ne(w,e.bounds,2))){o(p(y,x,-1.63,1.63,.08));for(const _ of[-m,m])c(p(y,x,_-.038,_+.038,.226));for(let _=Math.ceil(y.s/.66)*.66;_+.2<=x.s+.2&&!(_>=x.s-.003);_+=.66){const[S,E]=[-1.19,1.19].map(b=>h(y,b,.15).map((A,D)=>A+(h(x,b,.15)[D]-A)*(_-y.s)/M)),C=[y.t[0]*.12,y.t[2]*.12];a([S,E,[E[0]+C[0],E[1]+C[1],.15,0],[S[0]+C[0],S[1]+C[1],.15,0]])}}}i.positions.length>v&&s.push({id:u.id,kind:"rail track",source:u.source,representative:!u.gaugeMapped})}const l=i.mesh(t);return l&&(l.receiveShadow=!0),{mesh:l,records:s}}function Gp({features:n,terrain:e,materials:t},i=null){const s=new Map;for(const[r,o]of(n.parking??[]).entries()){if(i&&!Sp(o,i))continue;const{lines:c,islands:a,lamps:l,imageryAligned:u}=wb(o,n,e.bounds,i),f=Nb(c,e,t,!u),d=new it,h=(m,g)=>Ve(e,m,g)+lu;for(const m of l)vS(d,m,h);const p=d.mesh(t.landmarks);p&&(p.castShadow=!0);const v=[f,...Ap(a,e,t),p].filter(Boolean);for(const m of v)m.receiveShadow=!0;v.length&&s.set(r,{meshes:v,segments:c.length,islands:a.length,lamps:l.length,turf:a,imageryAligned:u})}return s}function bw(n,e){const{terrain:t,materials:i}=n,s=Gp(n,e),r=[...Ap(e.islands,t,i),...Array.from(s.values(),o=>o.meshes).flat()].filter(Boolean);for(const o of r)o.receiveShadow=!0;return{objects:r,layouts:s}}function Sw(n){const{features:e,terrain:t,materials:i}=n,s=Mw(e.roads,t,i.landmarks),r=yw(e.rails??[],t,i.landmarks),o=Ep(e.roads.filter(f=>!s.built.has(f.id)),t,i.roads,null,e.parking);o&&(o.receiveShadow=!0);const{mesh:c,records:a}=Fp(n),l=lw(n),u=Gp(n);return{objects:[o,c,l.mesh,s.mesh,r.mesh,...Array.from(u.values(),f=>f.meshes).flat()].filter(Boolean),baseRoad:o,baseStreet:c,streetDetails:[...a,...l.records,...s.records,...r.records],parkingLayouts:u}}function Hp(n,e,t,i){const s=new Jt;return n.length&&s.add(...n),{objects:n.length?[s]:[],landmarkMesh:s,renderedLandmarks:e,withheldStreetFixtures:t,utilityContacts:i}}function ww(n){const{objects:e,records:t,courtSurface:i,courtSpans:s}=zS(n);return{objects:e,courtDetails:t,courtSurface:i,courtSpans:s}}const Wc=Object.entries({terrain({terrain:n,terrainDetail:e,features:t,materials:i}){const s=wp(n,i.terrain,t,e);return{objects:[s],terrainMesh:s}},*buildings({terrain:n,features:e,materials:t}){const{meshes:i,...s}=yield*Pb(e,n,t,6);for(const r of i)r.castShadow=r.receiveShadow=!0;return{objects:i,...s}},transportation:Sw,surfaces({terrain:n,features:e,materials:t,waterPlan:i}){const s=kb(e,n,t,i);for(const r of s)r.receiveShadow=!0;return{objects:s}},recreation:ww,landmarks(n){const{terrain:e,features:t,materials:i,waterPlan:s}=n,{mesh:r,fenceMesh:o,tankMesh:c,rendered:a,withheld:l,utilityContacts:u}=_S(t,e,i.landmarks,s,i.fenceScreen,i.tankCoating);return Hp([r,o,c].filter(Boolean),a,l,u)},playgrounds(n){const e=Bp(n);return{objects:Array.from(e.values(),t=>t.mesh),basePlaygrounds:e}},vegetation({terrain:n,features:e,models:t}){const i=new Jt,{meshes:s}=Rp(e,n,t);for(const r of s)i.add(r);return{objects:[i],baseTrees:i}}});function Ew(n,e,t){if(!e.roads.length)return null;const{terrain:i,features:s,materials:r}=n,o=new Map(s.roads.map(p=>[p.id,p])),c=new Map;for(const{id:p,records:v}of e.roads){const m=o.get(p);m&&c.set(p,zp(m,v))}if(!c.size)return null;const a=s.roads.filter(p=>c.has(p.id)),l=Ep(a,i,r.roads,c,n.features.parking);if(!l)return null;const u=[...l.userData.roadSpans.keys()],f=Wb(a,i,c,t),d=n.features.crossings?.length||n.features.landmarks?.some(p=>p.kind==="traffic_signals")||n.features.roads.some(p=>p.curbSides?.length||iu(p))?Fp(n,c).mesh:null,h=[l,f,d].filter(Boolean);for(const p of h)p.receiveShadow=p!==f;return{objects:h,after:l,highlight:f,street:d,changedRoads:u}}function Aw({terrain:n,features:e,models:t},i){const{clearTurf:s,canopies:r}=i;if(!r?.length&&!s)return null;const o=r?.length?Hb(e,n,t,r):[],{meshes:c,cleared:a}=Rp(e,n,t,{clearTurf:s,canopies:o.length?r:[]});if(!o.length&&!a)return null;const l=new Jt;for(const u of[...c,...o])l.add(u);return l.userData.canopyPlacements=o.reduce((u,f)=>u+f.userData.treeCount,0),l.userData.fittedCrownShapes=o.reduce((u,f)=>u+(f.userData.fittedCrownShapes??0),0),l.userData.observedCrownTones=o.reduce((u,f)=>u+(f.userData.observedCrownTones??0),0),l.userData.cleared=a,l}function Tw(n,e,t){const i=kt(e.outer),s=t.filter(o=>Ne(i,o.outline.box)).flatMap(o=>{const c=ou(o,n);return c?[{ring:o.outline.outer,height:c.height}]:[]}),r=(o,c)=>Ve(n,o,c)+.106;return s.length?(o,c)=>{const a=r(o,c);let l=1.8,u=a;for(const f of s)for(const[d,[h,p]]of f.ring.entries()){const[v,m]=f.ring[(d+1)%f.ring.length],g=v-h,y=m-p,x=Math.max(0,Math.min(1,((o-h)*g+(c-p)*y)/(g*g+y*y||1))),M=h+g*x,w=p+y*x,_=Math.hypot(o-M,c-w);if(_>=l)continue;l=_;const S=1-_/1.8,E=f.height(M,w)-r(M,w);u=Math.max(a-.049,a+S*S*E)}return u}:r}function Rw({terrain:n,features:e,materials:t},i){if(!i.surfaces?.length&&!i.courtAprons?.length)return null;const s=new Jt;for(const[r,o]of Map.groupBy(i.surfaces??[],c=>c.role==="ballfield")){const c=yS(o,e,n,r?t.soil:t.land);if(c&&s.add(c),r){const a=WS(n,t,o,e.landmarks);for(const l of a.objects)s.add(l);s.userData.ballfieldLayouts=a.layouts,s.userData.ballfieldBackstops=a.backstops}}if(i.courtAprons?.length){const r=new it,o=new ie("#53746a");for(const a of i.courtAprons)r.draped(a,n.bounds,Tw(n,a,e.courtPlans??[]),o,1.8);const c=r.mesh(t.court);c&&(c.receiveShadow=!0,s.add(c),s.userData.courtAprons=i.courtAprons.length)}if(i.courtEndScreens?.length){const r=new it,o=new it(!0),c=(e.landmarks??[]).filter(f=>f.kind==="fence");let a=0;for(const{points:f}of i.courtEndScreens){const d=kt(f);if(c.some(v=>Ne(v.box,d,1.5)))continue;const h=d.map((v,m)=>v+(m<2?-1.25:1.25));(e.roads??[]).some(v=>Ne(v.box,d,2)&&v.stations.slice(1).some((m,g)=>hi(v.stations[g],m,h)))||Up(r,o,f,n,3.05)&&a++}const l=r.mesh(t.landmarks),u=o.mesh(t.fenceScreen);l&&(l.castShadow=l.receiveShadow=!0,s.add(l)),u&&(u.receiveShadow=!0,s.add(u)),s.userData.courtEndScreens=a}return s.children.length?s:null}function Cw(n,e){return e.map((t,i)=>{const s=n[i],r=new rn,o=t.map((c,a)=>c.map(({position:l,normal:u,uv:f,index:d},h)=>{const p=h===1,v=p?a===0?s.nearLeaf:s.leaf:a===0?s.bark:s.distantBark;if(p){const[g,y,x,M]=v.map.userData.sprayBounds;for(let w=0;w<f.length;w+=2)f[w]=.008+.484*(g+(x-g)*f[w]),f[w+1]=y+(M-y)*f[w+1]}const m=new dt().setAttribute("position",new nt(l,3)).setAttribute("normal",new nt(u,3)).setAttribute("uv",new nt(f,2)).setIndex(new nt(d,1));return m.computeBoundingBox(),r.union(m.boundingBox),{geometry:m,material:v,tint:p?"leaves":"kitBark",crown:p}}));return{index:i,tiers:o,treeBounds:r}})}function Pw(n){return new Promise((e,t)=>{const i=new Worker(new URL(""+new URL("ez-tree.worker-DjqrbaDu.js",import.meta.url).href,import.meta.url),{type:"module"}),s=setTimeout(()=>{i.terminate(),t(new Error("Tree geometry timed out"))},3500),r=()=>{clearTimeout(s),i.terminate()};i.onerror=()=>{r(),t(new Error("Tree geometry worker unavailable"))},i.onmessage=({data:{forms:o,error:c}})=>{if(r(),c){t(new Error(c));return}try{e(Cw(n,o))}catch(a){t(a)}},i.postMessage(n.map(o=>({height:o.height,radii:o.crownRadii})))})}async function Gf(n){const e=await fetch(`./quality/${n}.json`,{signal:AbortSignal.timeout(12e3)});if(!e.ok)throw new Error("Tree mesh unavailable");return e.json()}function Lw({position:n,normal:e,uv:t,index:i}){return new dt().setAttribute("position",new Ke(n,3)).setAttribute("normal",new Kg(e,3,!0)).setAttribute("uv",new Ke(t,2)).setIndex(new jl(i,1))}function Dw(n){n.computeBoundingBox();const{min:e,max:t}=n.boundingBox,i=n.attributes.position;for(let s=0;s+3<i.count;s+=4){let r=0,o=0,c=0;for(let a=s;a<s+4;a++)r+=i.getX(a)*.25,o+=i.getY(a)*.25,c+=i.getZ(a)*.25;for(let a=s;a<s+4;a++)i.setXYZ(a,mt.clamp(r+1.71*(i.getX(a)-r),e.x,t.x),mt.clamp(o+1.71*(i.getY(a)-o),e.y,t.y),mt.clamp(c+1.71*(i.getZ(a)-c),e.z,t.z))}}function Iw(n){const e=n.reduce((a,l)=>a+l.attributes.position.count,0),t=new Float32Array(e*3),i=new Int16Array(e*3),s=new Float32Array(e*2),r=new Uint16Array(n.reduce((a,l)=>a+l.index.count,0));let o=0,c=0;for(const[a,l]of n.entries()){const{attributes:u}=l,f=a===1?.5:0,d=a===2?.5:0;t.set(u.position.array,o*3),i.set(u.normal.array,o*3);for(let h=0;h<u.uv.count;h++)s[(o+h)*2]=f+.03125+mt.clamp(u.uv.getX(h),0,1)*.4375,s[(o+h)*2+1]=d+.03125+mt.clamp(u.uv.getY(h),0,1)*.4375;for(const h of l.index.array)r[c++]=o+h;o+=u.position.count}return new dt().setAttribute("position",new nt(t,3)).setAttribute("normal",new nt(i,3,!0)).setAttribute("uv",new nt(s,2)).setIndex(new nt(r,1))}async function Uw(n,e,t){const[i,s,r]=await Promise.all([Gf(`tree-${n}`),Gf(`tree-lods-${n}`),t.loadAsync(`./quality/tree-${n}-finish.webp`)]),o=new FM,c=i.map(v=>o.parse(v));c[1].computeBoundingBox();const a=c[1].boundingBox,l=Math.max(-a.min.x,a.max.x),u=Math.max(-a.min.z,a.max.z),f=[e.crownRadii[0]/l,e.bounds.max.y/a.max.y,e.crownRadii[1]/u],d=new rn;r.flipY=!1,r.colorSpace=Tt,r.anisotropy=4;const h=new us({map:r,alphaTest:.29,side:xt});h.customProgramCacheKey=()=>"authored-foliage-transmission",h.onBeforeCompile=v=>{v.fragmentShader=v.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*vec3(.079,.112,.059);`)};const p=[c,...s.map(v=>v.map(Lw))].map(v=>{Dw(v[1]);const m=Iw(v).scale(...f);return m.computeBoundingBox(),d.union(m.boundingBox),[{geometry:m,material:h,tint:"artistLeaves",crown:!0}]});return{index:n,tiers:p,treeBounds:d}}async function kw(n){const e=new Jd;return(await Promise.allSettled(n.slice(0,3).map((i,s)=>Uw(s,i,e)))).flatMap(i=>i.status==="fulfilled"?[i.value]:[])}const oi=.29,Nw=.23,Hf=new WeakMap;function Vf(n,e,t){let[i,s]=t.at(-1);for(const[r,o]of t){const c=r-i,a=o-s,l=Math.max(0,Math.min(1,((n-i)*c+(e-s)*a)/(c*c+a*a||1)));if((n-i-c*l)**2+(e-s-a*l)**2<oi**2)return!0;i=r,s=o}return!1}function Fw(n,e,t){const{facets:i,eaves:s}=n;if(!i)return s;let r=-1/0;for(let o=0;o<i.length;o+=9){const[c,a,l,u,f,d,h,p,v]=i.subarray(o,o+9),m=u-c,g=d-l,y=h-c,x=v-l,M=m*x-y*g;if(Math.abs(M)<1e-6)continue;const w=((e-c)*x-(t-l)*y)/M,_=(m*(t-l)-g*(e-c))/M;w>=-1e-4&&_>=-1e-4&&w+_<=1.0001&&(r=Math.max(r,a+w*(f-a)+_*(p-a)))}return Number.isFinite(r)?r:s}function Ow(n,e,t,i=[]){const s=Pt(t);for(const r of n??[])s.add(r,r.footprint.box,oi);for(const r of i){const{x:o,z:c,r:a}=r;s.add(r,[o-a,c-a,o+a,c+a],oi)}for(const r of e?.children??[])for(const o of r.userData.trunkContacts??[]){const{x:c,z:a,r:l}=o;s.add(o,[c-l,a-l,c+l,a+l],oi)}return s}function Bw(n,e){if(!n?.terrain||n.terrainWithheld)return null;const t=e&&n.refinedBuildings?.buildingContacts||n.buildingContacts,i=e&&n.refinedTrees||n.baseTrees,s=n.utilityContacts;if(!t&&!i&&!s)return null;const r=Hf.get(n);if(r?.buildings===t&&r?.trees===i&&r?.utilities===s)return r.index;const o=Ow(t,i,n.terrain.bounds,s);return Hf.set(n,{buildings:t,trees:i,utilities:s,index:o}),o}function zw(n,e,t,i,s,r){const o=i(n,t);if(o!=null&&e-oi<o)return"terrain";for(const c of s)for(const a of Bw(c,r)?.at(n,t)??[]){if(e+oi<=a.bottom||e-oi>=a.top)continue;if(!a.footprint){if((a.x-n)**2+(a.z-t)**2<(a.r+oi)**2)return a.kind??"tree trunk";continue}const l=a.footprint;if((et(n,t,l)||Vf(n,t,l.outer)||l.holes.some(u=>Vf(n,t,u)))&&e-oi<Fw(a,n,t))return"building"}return null}function Gw(n,e,t){const i=Math.ceil(Math.hypot(e.x,e.y,e.z)/Nw);if(!i)return null;const s=e.x/i,r=e.y/i,o=e.z/i,c=t(n.x,n.y,n.z);let a=null,l=!!c;for(let u=0;u<i;u++){const{x:f,y:d,z:h}=n,p=t(f+s,d+r,h+o);if(!p||l&&p===c){n.x+=s,n.y+=r,n.z+=o,p||(l=!1);continue}if(a=p,r&&!t(f,d+r,h)&&(n.y+=r),s&&!t(f+s,n.y,h)&&(n.x+=s),o&&!t(n.x,n.y,h+o)&&(n.z+=o),n.x===f&&n.y===d&&n.z===h)break}return a}const Hw={grass:{name:"grass-ground",meters:2.51,luma:.1223,relief:.49,strength:.81,mask:"1.0-clamp(vSurface.x,0.0,1.0)"},asphalt:{name:"asphalt",meters:2.1,luma:.0607,relief:.26,strength:.57,mask:"1.0"},soil:{name:"soil",meters:1.1,luma:.1043,relief:.27,strength:.55,mask:"1.0"},wall:{name:"siding",meters:1.57,luma:.052,relief:.31,strength:.58,mask:"step(vSurface.x,-1.5)"},roof:{name:"roof",meters:.6,luma:.0609,relief:.28,strength:.45,mask:"1.0"}},Pl=new so(new Uint8Array([128,128,230,255]),1,1);Pl.needsUpdate=!0;const ta=new Map,Ll={value:1};function Wf(n){if(ta.has(n))return ta.get(n);const e={scanAlbedo:{value:Pl},scanRelief:{value:Pl},scanReady:{value:0}};if(ta.set(n,e),typeof document>"u")return e;const t=new Jd,i=["albedo","surface"];return Promise.allSettled(i.map(s=>t.loadAsync(`./quality/${n}-${s}.webp`))).then(s=>{if(s.some(c=>c.status!=="fulfilled")){for(const c of s)c.value?.dispose();return}const[r,o]=s.map(c=>c.value);for(const c of[r,o])c.wrapS=c.wrapT=mr,c.anisotropy=4;r.colorSpace=Tt,e.scanAlbedo.value=r,e.scanRelief.value=o,e.scanReady.value=1}),e}const Vw=`
mat3 materialFrame(vec3 x,vec3 y,vec3 n,vec2 u,vec2 v) {
  vec3 right=cross(y,n),up=cross(n,x);
  vec3 t=right*u.x+up*v.x,b=right*u.y+up*v.y;
  float span=inversesqrt(max(max(dot(t,t),dot(b,b)),1e-12));
  return mat3(t*span,b*span,n);
}
`;function Ww(n){const e=Hw[n];if(!e)return null;const t=Wf(e.name),i=n==="asphalt",s=i?Wf("concrete"):null;return r=>{Object.assign(r.uniforms,t,{scanReliefEnabled:Ll}),i&&Object.assign(r.uniforms,{concreteAlbedo:s.scanAlbedo,concreteRelief:s.scanRelief,concreteReady:s.scanReady});const o=n==="wall",c=n==="roof";c&&(r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vRoofNormal;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vRoofNormal=normalize(mat3(modelMatrix)*normal);`));const a=o?"vec2(-vSurface.x-2.0,vSurface.y)":c?"vec2(dot(vGround.xz,roofAlong),-dot(vGround.xz,roofFall)/max(abs(vRoofNormal.y),.35))":"vec2(vGround.x,-vGround.z)",l=c?`
      vec2 roofFall=length(vRoofNormal.xz)>.015?normalize(vRoofNormal.xz):vec2(0.0,1.0);
      vec2 roofAlong=vec2(roofFall.y,-roofFall.x);`:"";r.fragmentShader=r.fragmentShader.replace("#include <common>",`
      #include <common>
      uniform sampler2D scanAlbedo,scanRelief;
      uniform float scanReady,scanReliefEnabled;
      ${i?"uniform sampler2D concreteAlbedo,concreteRelief; uniform float concreteReady;":""}
      #if __VERSION__ >= 300
        #define sampleFinish(tex,uv,dx,dy) textureGrad(tex,uv,dx,dy)
      #else
        #define sampleFinish(tex,uv,dx,dy) texture2D(tex,uv)
      #endif
      ${c?"varying vec3 vRoofNormal;":""}
      ${Vw}`).replace("#include <color_fragment>",`
      #include <color_fragment>
      ${l}
      ${i?"bool castConcrete=vSurface.y<-1.5;":""}
      vec2 finishUV=${a}/${i?`(castConcrete?1.8:${e.meters.toFixed(3)})`:e.meters.toFixed(3)};
      float finishFade=${e.mask};
      vec2 finishDx=dFdx(finishUV),finishDy=dFdy(finishUV);
      finishFade*=${i?"(castConcrete?concreteReady:scanReady)":"scanReady"}*(1.0-smoothstep(.15,.69,length(abs(finishDx)+abs(finishDy))));
      vec3 scannedRelief=vec3(.5,.5,1.0);
      if (finishFade>.001) {
        vec3 scannedAlbedo;
        ${i?"if (!castConcrete) {":""}
          scannedAlbedo=sampleFinish(scanAlbedo,finishUV,finishDx,finishDy).rgb/${e.luma};
          if (scanReliefEnabled>.5) scannedRelief=sampleFinish(scanRelief,finishUV,finishDx,finishDy).rgb;
        ${i?"}":""}
        ${i?`if (castConcrete) {
          scannedAlbedo=sampleFinish(concreteAlbedo,finishUV,finishDx,finishDy).rgb/.4817;
          if (scanReliefEnabled>.5) scannedRelief=sampleFinish(concreteRelief,finishUV,finishDx,finishDy).rgb;
        }`:""}
        float scanTone=dot(scannedAlbedo,vec3(.2126,.7152,.0722));
        diffuseColor.rgb*=mix(vec3(1.0),clamp(mix(vec3(scanTone),scannedAlbedo,.22),.46,1.78),
          finishFade*${e.strength});
      }
      `).replace("#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,clamp(scannedRelief.b,.62,1.0),finishFade*.56*scanReliefEnabled);
      `).replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      vec3 finishRight=-dFdx(vViewPosition),finishUp=-dFdy(vViewPosition);
      if (scanReliefEnabled>.5 && finishFade>.001) {
        vec2 finishNormal=(scannedRelief.rg*2.0-1.0)*${e.relief}*finishFade;
        normal=normalize(materialFrame(finishRight,finishUp,normal,finishDx,finishDy)*vec3(finishNormal,1.0));
      }
      `)}}function Xw(n){n>44?Ll.value=0:n<32&&(Ll.value=1)}function qw(){return[...ta].filter(([,n])=>n.scanReady.value).map(([n])=>n)}const $w=n=>n?.missing===0;function Vp(n,e){return e.some(t=>Ne(n,t.bounds,.01))}function Xf(n,e,t){let i=0,s=0;for(const r of t){const[o,c,a,l]=r.bounds,u=Math.max(o,Math.min(a,n)),f=Math.max(c,Math.min(l,e)),d=(u-n)**2+(f-e)**2,h=Ve(r,u,f);if(!d)return h;const p=1/d;s+=p,i+=h*p}return i/s}function Yw(n,e){if(!Vp(n,e))return null;const t=Math.max(...e.map(f=>f.side)),[i,s,r,o]=n,c=t-1,a=c%32===0?33:t,l={bounds:n,side:a,heights:new Float32Array(a**2)};for(let f=0;f<a;f++)for(let d=0;d<a;d++){const h=i+(r-i)*d/(a-1),p=s+(o-s)*f/(a-1);l.heights[f*a+d]=Xf(h,p,e)}const u=new Float32Array(t**2);for(let f=0;f<t;f++)for(let d=0;d<t;d++){const h=i+(r-i)*d/c,p=s+(o-s)*f/c,v=d===0||d===c||f===0||f===c;u[f*t+d]=v?Xf(h,p,e):Ve(l,h,p)}return{bounds:n,side:t,heights:u,elevation:"estimated terrain continuation",missing:u.length}}const jw=650;function Zw(n,e,t,i){const s=n.side===e.side?n.heights:Float32Array.from(e.heights,(c,a)=>Ve(n,t[a*3],t[a*3+2])),r={...e,heights:s.slice()},o={source:s,survey:e,display:r,positions:t,started:i};return Wp(o,i),o}function Wp({source:n,survey:e,display:t,positions:i,started:s},r){const o=Math.max(0,Math.min(1,(r-s)/jw)),c=o*o*(3-2*o);for(let a=0;a<n.length;a++)t.heights[a]=o===1?e.heights[a]:n[a]+(e.heights[a]-n[a])*c,i[a*3+1]=t.heights[a];return o===1}const Dl=8,Xp=["green grass","pale grass","rough grass"],qp=["warm mineral","neutral mineral","pale mineral"];function hu(n,e,t,i){if(i.fill(0),!n)return i;const{columns:s,rows:r,cells:o}=n,c=(e-n.west)/Dl,a=(t-n.north)/Dl,l=Math.floor(c),u=Math.floor(a);if(l<0||u<0||l>=s-1||u>=r-1)return i;const f=u*s+l,d=c-l,h=a-u;for(let p=0;p<=1;p++)for(let v=0;v<=1;v++){const m=o[f+p*s+v];m&&(i[(m>>6)-1]+=(m&63)/63*(v?d:1-d)*(p?h:1-h))}return i}const Kw=["#738b50","#958b53","#767b48"].map(n=>new ie(n).toArray()),$p=["#ab7b60","#89827a","#c9b99d"].map(n=>new ie(n).toArray());function Jw(n,e,t){const{geometry:i}=n,{color:s,position:r,uv:o}=i.attributes,c=[0,0,0],a=s.array.slice(),l=a.slice();for(let u=0;u<r.count;u++){const f=o?.getY(u)??0;if(!f&&o?.getX(u)>0)continue;const d=f?$p:Kw,h=f?.72*f:.81;hu(f?t:e,r.getX(u),r.getZ(u),c);const p=(c[0]+c[1]+c[2])*h;if(p)for(let v=0;v<3;v++){const m=u*3+v;l[m]=a[m]*(1-p)+h*(d[0][v]*c[0]+d[1][v]*c[1]+d[2][v]*c[2])}}return{attribute:s,base:a,refined:l,visible:!1}}function Qw(n,e){!n||n.visible===e||(n.visible=e,n.attribute.array.set(e?n.refined:n.base),n.attribute.needsUpdate=!0)}class e2 extends LM{constructor(e){super(e),this.type=Ui}parse(e){const o=function(E,C){switch(E){case 1:throw new Error("THREE.HDRLoader: Read Error: "+(C||""));case 2:throw new Error("THREE.HDRLoader: Write Error: "+(C||""));case 3:throw new Error("THREE.HDRLoader: Bad File Format: "+(C||""));default:case 4:throw new Error("THREE.HDRLoader: Memory Error: "+(C||""))}},f=function(E,C,b){C=C||1024;let D=E.pos,P=-1,T=0,L="",R=String.fromCharCode.apply(null,new Uint16Array(E.subarray(D,D+128)));for(;0>(P=R.indexOf(`
`))&&T<C&&D<E.byteLength;)L+=R,T+=R.length,D+=128,R=String.fromCharCode.apply(null,new Uint16Array(E.subarray(D,D+128)));return-1<P?(E.pos+=T+P+1,L+R.slice(0,P)):!1},d=function(E){const C=/^#\?(\S+)/,b=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,A=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,D=/^\s*FORMAT=(\S+)\s*$/,P=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,T={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0};let L,R;for((E.pos>=E.byteLength||!(L=f(E)))&&o(1,"no header found"),(R=L.match(C))||o(3,"bad initial token"),T.valid|=1,T.programtype=R[1],T.string+=L+`
`;L=f(E),L!==!1;){if(T.string+=L+`
`,L.charAt(0)==="#"){T.comments+=L+`
`;continue}if((R=L.match(b))&&(T.gamma=parseFloat(R[1])),(R=L.match(A))&&(T.exposure=parseFloat(R[1])),(R=L.match(D))&&(T.valid|=2,T.format=R[1]),(R=L.match(P))&&(T.valid|=4,T.height=parseInt(R[1],10),T.width=parseInt(R[2],10)),T.valid&2&&T.valid&4)break}return T.valid&2||o(3,"missing format specifier"),T.valid&4||o(3,"missing image size specifier"),T},h=function(E,C,b){const A=C;if(A<8||A>32767||E[0]!==2||E[1]!==2||E[2]&128)return new Uint8Array(E);A!==(E[2]<<8|E[3])&&o(3,"wrong scanline width");const D=new Uint8Array(4*C*b);D.length||o(4,"unable to allocate buffer space");let P=0,T=0;const L=4*A,R=new Uint8Array(4),I=new Uint8Array(L);let U=b;for(;U>0&&T<E.byteLength;){T+4>E.byteLength&&o(1),R[0]=E[T++],R[1]=E[T++],R[2]=E[T++],R[3]=E[T++],(R[0]!=2||R[1]!=2||(R[2]<<8|R[3])!=A)&&o(3,"bad rgbe scanline format");let N=0,B;for(;N<L&&T<E.byteLength;){B=E[T++];const G=B>128;if(G&&(B-=128),(B===0||N+B>L)&&o(3,"bad scanline data"),G){const q=E[T++];for(let z=0;z<B;z++)I[N++]=q}else I.set(E.subarray(T,T+B),N),N+=B,T+=B}const V=A;for(let G=0;G<V;G++){let q=0;D[P]=I[G+q],q+=A,D[P+1]=I[G+q],q+=A,D[P+2]=I[G+q],q+=A,D[P+3]=I[G+q],P+=4}U--}return D},p=function(E,C,b,A){const D=E[C+3],P=Math.pow(2,D-128)/255;b[A+0]=E[C+0]*P,b[A+1]=E[C+1]*P,b[A+2]=E[C+2]*P,b[A+3]=1},v=function(E,C,b,A){const D=E[C+3],P=Math.pow(2,D-128)/255;b[A+0]=_o.toHalfFloat(Math.min(E[C+0]*P,65504)),b[A+1]=_o.toHalfFloat(Math.min(E[C+1]*P,65504)),b[A+2]=_o.toHalfFloat(Math.min(E[C+2]*P,65504)),b[A+3]=_o.toHalfFloat(1)},m=new Uint8Array(e);m.pos=0;const g=d(m),y=g.width,x=g.height,M=h(m.subarray(m.pos),y,x);let w,_,S;switch(this.type){case Pn:S=M.length/4;const E=new Float32Array(S*4);for(let b=0;b<S;b++)p(M,b*4,E,b*4);w=E,_=Pn;break;case Ui:S=M.length/4;const C=new Uint16Array(S*4);for(let b=0;b<S;b++)v(M,b*4,C,b*4);w=C,_=Ui;break;default:throw new Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:y,height:x,data:w,header:g.string,gamma:g.gamma,exposure:g.exposure,type:_,colorSpace:qn,minFilter:At,magFilter:At,generateMipmaps:!1,flipY:!0}}setDataType(e){return this.type=e,this}}const gi={exposure:1.12,skyIntensity:1.24,environmentIntensity:.42,hemisphere:["#d3e4fa","#a6a08c",.92],sun:["#ffe3be",4.05],shadow:{radius:1.95,normalBias:.04,bias:-2e-4},fogNear:105},Il=Math.PI*11/12,Xc=(.571289-.5)*Math.PI,t2=.637452-.5-Il/(2*Math.PI),Bi=new $(Math.cos(Xc)*Math.cos(Il),Math.sin(Xc),Math.cos(Xc)*Math.sin(Il)),Yp=new ie("#c7d3e3"),Ul=new $(Bi.z,0,-Bi.x).normalize(),qf=new $().crossVectors(Bi,Ul).normalize(),jo=new $,jp=new so(new Uint8Array([0,0,0,255]),1,1);jp.needsUpdate=!0;const kl={skyPhoto:{value:jp},skyReady:{value:0}};function n2(n,e=t2){const{data:t,width:i,height:s}=n.image,r=(Math.round(i*e)%i+i)%i,o=t.length/(i*s),c=new t.constructor(t.length),a=i*o,l=r*o;for(let u=0;u<t.length;u+=a)c.set(t.subarray(u+l,u+a),u),c.set(t.subarray(u,u+l),u+a-l);return n.image.data=c,n}async function i2(n,e){const t=n2(await new e2().loadAsync("./quality/late-afternoon.hdr"));t.mapping=aa,t.wrapS=mr,t.needsUpdate=!0,kl.skyPhoto.value=t,kl.skyReady.value=1;const i=new ul(n);try{e.environment=i.fromEquirectangular(t).texture}finally{i.dispose()}}function s2(n,e,t,i,s){const r=s>25?230:120,o=n.shadow.camera;o.right!==r&&(Object.assign(o,{left:-r,right:r,top:r,bottom:-r}),o.updateProjectionMatrix());const c=r*2/n.shadow.mapSize.x;jo.set(e,t,i);const a=Math.round(jo.dot(Ul)/c)*c,l=Math.round(jo.dot(qf)/c)*c,u=jo.dot(Bi);n.target.position.copy(Ul).multiplyScalar(a).addScaledVector(qf,l).addScaledVector(Bi,u),n.position.copy(n.target.position).addScaledVector(Bi,800),n.target.updateMatrixWorld()}const r2=[.86,.51];function o2(n){return .5*(1-n)**.75*(.72+.28*Math.min(1,n/.25))}const Zp=`
float grassWindHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grassWindNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(grassWindHash(i),grassWindHash(i+vec2(1,0)),f.x),
    mix(grassWindHash(i+vec2(0,1)),grassWindHash(i+1.0),f.x),f.y);
}
vec2 grassAirflow(vec2 xz,float t) {
  const vec2 wind=vec2(${r2.join(",")});
  const vec2 across=vec2(-wind.y,wind.x);
  vec2 advected=xz*.18-wind*t*.41;
  vec2 warp=vec2(sin(advected.y*1.7+t*.23),sin(advected.x*1.3-t*.31))*.35;
  float noise=grassWindNoise(advected+warp)*2.0-1.0;
  float ripple=sin(dot(xz,wind)*1.62-t*2.05);
  float gust=clamp(smoothstep(-.25,.7,noise)*.8+ripple*.2+.1,0.0,1.0);
  float swirl=sin(dot(xz,across)*1.08+t*.697+noise*3.0)*.25*gust;
  return wind*(.13+gust)+across*swirl;
}`,na=.76,qc=.4,$f=27,qs=12,a2=new ie("#6d583b"),c2=new ie("#6e9142"),Yf=new ie("#799449"),l2=new ie("#b8a069");function Kp(n,e,t){if(!n)return!1;const[i,s]=n.bounds,r=Math.floor((e-i)/n.dx),o=Math.floor((t-s)/n.dz);return r>=0&&o>=0&&r<n.columns&&o<n.rows&&!!n.cells[o*n.columns+r]}function u2(n,e,t){const i=[];for(let s=Math.floor(n[1]/na);s*na<n[3];s++)for(let r=Math.floor(n[0]/qc);r*qc<n[2];r++){const o=r*13.127+s*81.73;if(ce(o)<.047)continue;const c=(r+.25+.5*ce(o+3))*qc,a=(s+.5)*na+(ce(o+7)-.5)*.04;!We(n,c,a)||!Kp(e,c,a)||i.push({x:c,z:a,y:Ve(t,c,a)+.03,seed:o})}return i}function h2(){const n=new it,e=new $(0,1,0);((s,r,o)=>{for(const[c,a]of[[1,0],[0,1]])n.quad([-c*r/2,0,-a*r/2],[c*r/2,0,a*r/2],[c*r/3,s,a*r/3],[-c*r/3,s,-a*r/3],o)})(2.05,.038,Yf);for(let s=0;s<7;s++){const r=s/6,o=4,c=s*Math.PI+Math.PI*.5+s*.08+(ce(s+7)-.5)*.6,a=new $(Math.cos(c),0,Math.sin(c)),l=new $(-a.z,0,a.x),u=new $(0,2.05*(.04+.84*r**1.15),0).addScaledVector(a,.014),f=.38+.6*Math.sin(Math.PI*(.15+.8*r)),d=.1*(.7+.3*Math.sin(Math.PI*r))*Math.sqrt(12/7),h=.5+.2*(1-r);let p;for(let v=0;v<=o;v++){const m=v/o,g=h+(1+.5*(1-r))*m**1.1,y=a.clone().multiplyScalar(Math.sin(g)).addScaledVector(e,Math.cos(g)),x=.35*m*(s%2?1:-1),M=l.clone().applyAxisAngle(y,x),w=M.clone().cross(y).normalize(),_=d*(1-m)**.7*(.5+.5*Math.min(1,m/.25)),S=Math.sin(m*22+s*1.7)*.006*Math.sin(Math.PI*m),E=[u.clone().addScaledVector(M,-_*.5).addScaledVector(w,S).toArray(),u.clone().addScaledVector(w,-_*.1).toArray(),u.clone().addScaledVector(M,_*.5).addScaledVector(w,-S).toArray()];if(p)for(const C of[0,1]){const b=c2.clone().multiplyScalar(C?.84:1.07);v===o?n.triangle(p[C],p[C+1],E[1],b):n.quad(p[C],p[C+1],E[C+1],E[C],b)}p=E,u.addScaledVector(y,f/o)}}const i=new ie("#9ea15d");for(const[s,r]of[[-1,1.03],[1,1.3]]){const o=[0,r,0],c=[.008,r+.24,s*.14],a=[-.032,r+.12,s*.092],l=[.032,r+.12,s*.092];n.triangle(o,a,l,Yf),n.triangle(a,c,l,i)}for(let s=0;s<7;s++){const r=s*2.39996,o=.055+ce(s+61)*.19,c=Math.cos(r)*o,a=Math.sin(r)*o;n.quad([-.005,1.92,0],[.006,1.92,0],[c+.005,2.19,a],[c-.004,2.19,a],l2)}return n.mesh("corn").geometry}function f2(n,e){const t=new Dn({vertexColors:!0,roughness:.88,side:xt});return t.customProgramCacheKey=()=>"corn-stalk-with-wind",t.onBeforeCompile=i=>{i.uniforms.cornClock=n,i.uniforms.cornReach=e,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
      uniform float cornClock,cornReach;
      ${Zp}`).replace("#include <begin_vertex>",`#include <begin_vertex>
      vec3 base=(modelMatrix*instanceMatrix[3]).xyz;
      float rise=1.0-smoothstep(cornReach-5.0,cornReach+3.0,distance(base,cameraPosition));
      vec2 wind=grassAirflow(base.xz,cornClock)*position.y*position.y*.041*rise;
      transformed.xz+=vec2(dot(wind,instanceMatrix[0].xz),dot(wind,instanceMatrix[2].xz));
      transformed.y*=rise;`)},t}function d2(n){const e=new Dn({color:a2,roughness:.94,side:xt});return e.customProgramCacheKey=()=>"corn-canopy-rows",e.onBeforeCompile=t=>{t.uniforms.cornReach=n,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
      uniform float cornReach; varying vec2 vCorn; varying float vCanopy,vCanopySide;`).replace("#include <begin_vertex>",`#include <begin_vertex>
      vec3 world=(modelMatrix*vec4(position,1.0)).xyz;
      vCorn=world.xz;
      vCanopySide=uv.y;
      vCanopy=smoothstep(cornReach-7.0,cornReach+5.0,distance(world,cameraPosition));
      transformed.y-=uv.x*1.50*(1.0-vCanopy);`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
      varying vec2 vCorn; varying float vCanopy,vCanopySide;`).replace("#include <color_fragment>",`#include <color_fragment>
      float row=vCorn.y/${na};
      float aliasFree=1.0-smoothstep(.24,.82,fwidth(row));
      float plants=mix(.78,1.0-smoothstep(.29,.49,abs(fract(row)-.5)),aliasFree);
      float variation=.87+.13*sin(vCorn.x*.28+sin(vCorn.y*.26));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.111,.180,.048)*variation,vCanopy*plants);
      diffuseColor.rgb*=1.0-vCanopySide*.29;`)},e}function p2(n,e,t){const i=new it(!0),[s,r]=n.bounds;for(let a=0;a<n.rows;a++)for(let l=0;l<n.columns;){if(!n.cells[a*n.columns+l]){l++;continue}let u=l+1;for(;u<n.columns&&n.cells[a*n.columns+u];)u++;const f=s+l*n.dx,d=s+u*n.dx,h=r+a*n.dz,p=h+n.dz;i.draped({outer:[[f,h],[d,h],[d,p],[f,p]],holes:[]},e.bounds,(v,m)=>Ve(e,v,m)+1.585,null,9,()=>[1,0]),l=u}const o=(a,l)=>a>=0&&l>=0&&a<n.columns&&l<n.rows&&n.cells[l*n.columns+a];for(let a=0;a<n.rows;a++)for(let l=0;l<n.columns;l++){if(!o(l,a))continue;const u=s+l*n.dx,f=u+n.dx,d=r+a*n.dz,h=d+n.dz;for(const[p,v,m,g,y]of[[u,d,f,d,o(l,a-1)],[f,d,f,h,o(l+1,a)],[f,h,u,h,o(l,a+1)],[u,h,u,d,o(l-1,a)]]){if(y)continue;const x=Ve(e,p,v)+.085,M=Ve(e,m,g)+.085;i.quad([p,x,v],[m,M,g],[m,M+1.5,g],[p,x+1.5,v],null,[[0,1],[0,1],[1,1],[1,1]])}}const c=i.mesh(t);return c&&(c.receiveShadow=!0,c.geometry.computeBoundingSphere(),c.geometry.boundingSphere.radius+=1.5),c}function m2(){const n=new Jt,e=new Map,t=new Map,i={value:0},s={value:$f},r=d2(s),o=f2(i,s),c=h2(),a=new Rt,l=new ie;let u=-1/0;const f=(h,p,v)=>{const m=h.get(p);m&&(n.remove(m),v?m.dispose():m.geometry.dispose()),h.delete(p)};function d(h,p,v,m,g,y,x){i.value=m*.001,s.value=mt.lerp(s.value,$f*mt.clamp(32/x,.64,1),.12);const M=new Map(g.filter(E=>E.complete&&E.corn&&E.group?.visible!==!1&&!E.terrainWithheld).map(E=>[E.id,E]));for(const E of e.keys())M.has(E)||f(e,E,!1);for(const[E,C]of M)if(!e.has(E)){const b=p2(C.corn,C.terrain,r);e.set(E,b),b&&n.add(b);break}const w=[];if(v<s.value+5&&M.size){const E=Math.floor(h/qs),C=Math.floor(p/qs),b=s.value+5;for(let A=C-3;A<=C+3;A++)for(let D=E-3;D<=E+3;D++){const P=D*qs,T=A*qs,L=P+qs,R=T+qs,I=Math.hypot(Math.max(P-h,0,h-L),Math.max(T-p,0,p-R));if(!(I>b))for(const U of y([P,T,L,R])){if(!M.has(U.id))continue;const N=[Math.max(P,U.bounds[0]),Math.max(T,U.bounds[1]),Math.min(L,U.bounds[2]),Math.min(R,U.bounds[3])];N[0]>=N[2]||N[1]>=N[3]||w.push({key:`${U.id}/${D}/${A}`,tile:U,bounds:N,distance:I})}}}const _=new Set(w.map(E=>E.key));for(const E of t.keys())_.has(E)||f(t,E,!0);if(m-u<76)return;let S=0;for(const{key:E,tile:C,bounds:b}of w.sort((A,D)=>A.distance-D.distance)){if(t.has(E))continue;const A=u2(b,C.corn,C.terrain);if(!A.length){if(t.set(E,null),++S>=4)break;continue}const D=new pa(c,o,A.length);for(const[P,{x:T,z:L,y:R,seed:I}]of A.entries())a.position.set(T,R,L),a.rotation.y=(ce(I+11)-.5)*1.3,a.scale.set(.79+ce(I+1)*.32,.73+ce(I+6)*.32,.79+ce(I+2)*.32),a.updateMatrix(),D.setMatrixAt(P,a.matrix),l.setScalar(.73+ce(I+9)*.39),D.setColorAt(P,l);D.receiveShadow=!0,D.computeBoundingSphere(),D.boundingSphere.radius+=.24,n.add(D),t.set(E,D),u=m;break}}return{group:n,update:d,reset(){for(const h of e.keys())f(e,h,!1);for(const h of t.keys())f(t,h,!0);u=-1/0},info(){return{chunks:e.size,stalks:[...t.values()].reduce((h,p)=>h+(p?.count??0),0)}}}}const g2=8,v2=16,x2=.5,jf=14,_2=17,$c=54,Yc=30,M2=32,jc=242,Zf=158;function Zc(n,e,t,i=n.walk?.24:.55){const s=n.width*.5,o=((e?.reduce((d,[,h,p])=>Math.max(d,h,p),s)??s)+i)*1.45+.22;if(!Ne(n.box,t,o))return[];const c=e&&zp(n,e),a=d=>{const h=ci(n,d,c);return[Hi(h,-h.left-i),Hi(h,h.right+i)]},l=[];let u,f=-1;for(let d=1;d<n.stations.length;d++){const[h,p]=n.stations[d-1],[v,m]=n.stations[d];if(!Ne([Math.min(h,v),Math.min(p,m),Math.max(h,v),Math.max(p,m)],t,o))continue;const g=f===d-1?u:a(d-1),y=a(d),x=[g[0],y[0],y[1],g[1]],M=kt(x);Ne(M,t)&&l.push({box:M,outer:x,holes:[]}),u=y,f=d}return l}function Na(n,e,t,i,s=[],r=null,o=[]){const c=g=>(g??[]).filter(y=>Ne(y.box,e,1)),a=c(n.courts),l=a.filter(g=>g.surface==="grass"||!g.surface&&su(g)),u=[...c(n.land).filter(g=>/park|grass|meadow|recreation_ground/.test(g.kind)),...l],f=(t?.surfaces??[]).flatMap(g=>g.polygons??[]),d=(t?.courtAprons??[]).map(g=>({...g,box:kt(g.outer)})),h=c([...n.buildings??[],...n.water??[],...a.filter(g=>!l.includes(g)),...f,...d,...s,...(n.landmarks??[]).filter(g=>g.profile==="surface")]),p=new Map((t?.roads??[]).map(({id:g,records:y})=>[g,y])),v=[e[0]-i,e[1]-i,e[2]+i,e[3]+i],m=[];for(const g of n.roads??[]){const y=p.get(g.id);h.push(...Zc(g,y,v)),g.paved&&!g.bridge&&(g.sidewalk||/^(residential|living_street)$/.test(g.kind))&&m.push(...Zc(g,y,v,2.65))}for(const g of n.rails??[])h.push(...Zc({...g,stations:g.points,width:3.6},null,v));return{blocked:h,planted:u,turf:l,verges:m,citygenTurf:c(o),woods:c(n.woods),parking:c(n.parking),sample:c,corn:r,natural:cu(n.naturalGround,v)}}const mn=(n,e,t)=>n.some(i=>We(i.box,e,t)&&et(e,t,i)),Kf=[[0,0],[-.31,0],[.31,0],[0,-.31],[0,.31],[-.22,-.22],[-.22,.22],[.22,-.22],[.22,.22]];function Jf(n,e,t,i=null,s=null,r=x2,o=1){const{blocked:c,planted:a,verges:l,citygenTurf:u,woods:f,parking:d,sample:h,natural:p,corn:v}=s??Na(n,t,i,0),m=[...u,...h(i?.parkingIslands).filter(w=>w.finish==="turf")];if(!a.length&&!l.length&&!m.length&&!i?.clearTurf&&!i?.groundFinish)return[];const g=o===1?Kf:Kf.map(([w,_])=>[w*o,_*o]),y=(w,_)=>m.some(S=>We(S.box,w,_)&&g.every(([E,C])=>et(w+E,_+C,S))),x=[],M=[0,0,0];for(let w=0;w<t[3]-t[1];w+=r)for(let _=0;_<t[2]-t[0];_+=r){const S=t[0]+_,E=t[1]+w,C=S*.271+E*.617,b=S+r*(.1+.8*ce(C+21)),A=E+r*(.1+.8*ce(C+92));if(!We(t,b,A)||!We(e.bounds,b,A))continue;const D=y(b,A);if(!D&&p(b,A))continue;const[P,T,L]=hu(D?null:i?.groundFinish,b,A,M);if(ce(C)>.85-.31*T-.16*L)continue;const R=Ve(e,b,A);!D&&P+T+L<.34&&!va(i?.clearTurf,b,A)&&!mn(a,b,A)&&(!mn(l,b,A)||[[.45,0],[-.45,0],[0,.45],[0,-.45]].some(([I,U])=>Math.abs(Ve(e,b+I,A+U)-R)>.27))||g.some(([I,U])=>Kp(v,b+I,A+U)||mn(c,b+I,A+U)||mn(f,b+I,A+U)||!D&&mn(d,b+I,A+U))||x.push({x:b,z:A,seed:C,green:P,pale:T,rough:L,y:R+(D?lu:0)})}return x}const y2=[0,-.44,.44].flatMap(n=>[0,-.44,.44].map(e=>[n,e])),$s=1.05;function b2(n,e,t,i=null,s=null){const{blocked:r,woods:o,turf:c,parking:a,sample:l,natural:u}=s??Na(n,t,i,.65),f=l(n.land).filter(w=>["scrub","heath","shrub"].includes(w.kind)),d=[...o,...f],h=(i?.canopies??[]).filter(([w,_,S,,E])=>Number.isFinite(S)&&S>=1.6&&E>=.68&&Ne([w-S,_-S,w+S,_+S],t,8));if(!d.length&&h.length<3)return[];const p=(n.trees??[]).filter(([w,_])=>Ne([w,_,w,_],t,1)),v=e.bounds,m=(w,_)=>p.some(([S,E])=>(S-w)**2+(E-_)**2<.6**2)||h.some(([S,E,C])=>(S-w)**2+(E-_)**2<Math.min(.84,C*.21)**2);function g(w,_){let S=!1,E=0;for(const[C,b,A]of h){const D=(C-w)**2+(b-_)**2;D<(A+5)**2&&E++,D<(A*.94)**2&&(S=!0)}return S&&E>=3}const y=[],x=Math.floor(t[0]/$s),M=Math.floor(t[1]/$s);for(let w=M;w*$s<t[3];w++)for(let _=x;_*$s<t[2];_++){const S=_*7.127+w*13.053,E=(_+.16+.68*ce(S+3))*$s,C=(w+.16+.68*ce(S+9))*$s;if(!We(t,E,C)||!We(v,E,C)||va(i?.clearTurf,E,C))continue;const b=mn(d,E,C),A=!b&&g(E,C);if(!b&&!A)continue;const D=(1+Math.sin(E*.94+Math.sin(C*.66))*Math.cos(C*.81))/2;if(ce(S+17)>(b?.16+D*.48:.08+D*.36)||m(E,C))continue;const P=y2.map(([L,R])=>[E+L,C+R]);if(P.some(([L,R])=>!We(v,L,R)||au(u(L,R))||mn(r,L,R)||mn(c,L,R)||mn(a,L,R)||va(i?.clearTurf,L,R)||(b?!mn(d,L,R):!g(L,R))))continue;const T=P.map(([L,R])=>Ve(e,L,R));Math.max(...T)-Math.min(...T)>.29||y.push({x:E,z:C,y:T[0],seed:S,basis:b?"mapped vegetation":"NAIP canopy context"})}return y}const ia=Array.from({length:8},(n,e)=>[Math.cos(e*Math.PI/4),Math.sin(e*Math.PI/4)]),Ys=1.35,Qf=n=>n==="rock"||n==="scree";function S2(n,e,t,i=null,s=null){if(!n.naturalGround?.some(u=>Qf(u.kind)&&Ne(u.box,t)))return[];const{blocked:r,turf:o,parking:c,natural:a}=s??Na(n,t,i,1),l=[];for(let u=Math.floor(t[1]/Ys);u*Ys<t[3];u++)for(let f=Math.floor(t[0]/Ys);f*Ys<t[2];f++){const d=f*17.95+u*3.127,h=(f+.14+ce(d+5)*.72)*Ys,p=(u+.14+ce(d+9)*.72)*Ys;if(!We(t,h,p))continue;const v=a(h,p);if(!Qf(v))continue;const m=.5+.5*Math.sin(h*.43+Math.sin(p*.21))*Math.cos(p*.37);if(ce(d+31)>.22+m*.48)continue;const g=ce(d+72)**2.1,y=v==="rock"?.11+g*.66:.053+g*.23,x=ia.map(([C,b])=>[h+C*y,p+b*y]);if([[h,p],...x].some(([C,b])=>!We(e.bounds,C,b)||a(C,b)!==v||mn(r,C,b)||mn(o,C,b)||mn(c,C,b)))continue;const M=Ve(e,h,p),w=x.map(([C,b])=>Ve(e,C,b)),_=(w[0]-w[4])/(y*2),S=(w[2]-w[6])/(y*2);if(Math.hypot(_,S)>.82||Math.max(...w)-Math.min(...w)>y*1.5)continue;const E=y*(v==="rock"?.18+.37*ce(d+65):.33+.64*ce(d+65));l.push({x:h,z:p,y:M,radius:y,height:E,slopeX:_,slopeZ:S,kind:v,seed:d})}return l}function ed(n){const e=[],t=[],i=[-.48,.34,.83].map((o,c)=>ia.map(([a,l],u)=>{const f=[.86,1,.59][c]*(.8+.2*ce(n+u*7.6+c*.48));return[a*f,o+(c?ce(n+u+8)*.25:0),l*f]}));function s(o,c,a,l){e.push(...o,...c,...a);for(let u=0;u<9;u++)t.push(l)}for(let o=0;o<ia.length;o++){const c=(o+1)%ia.length;for(let a=1;a<i.length;a++){const l=i[a-1],u=i[a],f=.76+ce(n+o*7+a)*.22;s(l[c],l[o],u[o],f),s(l[c],u[o],u[c],f*.94)}s(i[2][c],i[2][o],[.09,1.09,-.08],.9+ce(n+o)*.1)}const r=new dt;return r.setAttribute("position",new Ke(e,3)),r.setAttribute("color",new Ke(t,3)),r.computeVertexNormals(),r}function Zo(n=!1,e=!1,t=!1){const i=[],s=[],r=[],o=[],c=[],a=new ie(n?"#284830":"#123c1e"),l=new ie(n?"#78964d":"#4f9d63"),u=a.clone().lerp(l,.65),f=l.clone().lerp(new ie("#ac9664"),.69),d=t?9:n||e?10:15;for(let p=0;p<d;p++){const v=p*2.399963,m=v+ce(p+211)*1.8,g=Math.cos(m),y=Math.sin(m),x=(t?.39:n?.15:e?.215:.18)*Math.sqrt((p+.5)/d),M=Math.cos(v)*x,w=Math.sin(v)*x,_=([D,P,T],L,R)=>{i.push(D,P,T),s.push(L.r,L.g,L.b),r.push(M,w),c.push(Math.min(R,1))},S=(t?.112:n?.105:e?.067:.047)+(t?.119:n?.147:e?.096:.082)*ce(p+13),E=(t?.042:e?.008:.0029)+(t?.028:e?.006:.0023)*ce(p+78),C=(t?.122:n?.045:e?.037:.024)*(.55+ce(p+91)*.8),b=(D,P,T=0)=>[M+g*(C*D*D+T)+y*P,-.012+S*D,w+y*(C*D*D+T)-g*P],A=i.length/3;if(e){const D=t?u:a;_(b(0,E),D,0),_(b(0,-E),D,0),_(b(1,0),l,1),o.push(A,A+1,A+2);continue}for(const[D,P]of[[0,a],[.5,u]]){const T=2.6*E*o2(D);_(b(D,T),P,D),_(b(D,0,T*.53),P,D),_(b(D,-T),P,D)}_(b(1,0),l,1);for(const D of[0,1]){const P=A+D;o.push(P,P+1,P+3,P+1,P+4,P+3,P+3,P+4,A+6)}if(n&&p%3===0){const D=i.length/3;_(b(.86,0),u,.86),_(b(1.02,.004),f,1),_(b(1.02,-.004),f,1),_(b(1.22,0),f,1),o.push(D,D+1,D+2,D+1,D+3,D+2)}}const h=new dt;return h.setAttribute("position",new Ke(i,3)),h.setAttribute("color",new Ke(s,3)),h.setAttribute("coverRoot",new Ke(r,2)),h.setAttribute("coverBlade",new Ke(c,1)),h.setIndex(o),h.computeVertexNormals(),h}function w2(){const n=[],e=[],t=new ie("#5b6840"),i=new ie("#415b30"),s=new ie("#7b9750"),r=(c,a)=>{n.push(...c),e.push(a.r,a.g,a.b)};for(let c=0;c<5;c++){const a=c*2.399963,l=Math.cos(a),u=Math.sin(a),f=.22+.15*ce(c+70),d=.23+.13*ce(c+20),h=(p,v=0,m=0)=>[l*d*p-u*v,-.024+f*Math.sin(p*1.39)+m,u*d*p+l*v];for(let p=1;p<=8;p++){const v=(p-1)/8,m=p/8;r(h(v,-.004),t),r(h(m,-.003),t),r(h(m,.003),t),r(h(v,-.004),t),r(h(m,.003),t),r(h(v,.004),t)}for(const p of[-1,1])for(let v=1;v<=5;v++){const m=.18+v*.136,g=(.023+.048*Math.sin(m*Math.PI))*p,y=h(m),x=h(m+.085,g,.018),M=h(m+.042,g*.56,.016),w=h(m+.001,g*.42,.003),_=h(m+.095,g*.44,.009);r(y,i),r(w,s),r(M,t),r(y,i),r(M,t),r(_,s),r(M,t),r(w,s),r(x,s),r(M,t),r(x,s),r(_,s)}}const o=new dt;return o.setAttribute("position",new Ke(n,3)),o.setAttribute("color",new Ke(e,3)),o.computeVertexNormals(),o}function Or(n,e,t,i,s=null,r=null,o=!1){const c={vertexColors:!0,side:xt,envMapIntensity:gi.environmentIntensity},a=o?new us({vertexColors:!0,side:xt}):r?new Zd({...c,roughness:.5,specularIntensity:s?.18:.24}):new Dn({...c,roughness:.94});return a.customProgramCacheKey=()=>`ground-cover-${e}-${t}-${i}-${!!r}`,a.onBeforeCompile=l=>{l.uniforms.coverAltitude=n,s&&(l.uniforms.coverOuterRange=s),r&&(l.uniforms.coverClock=r.clock,l.uniforms.coverNearRange=r.range,l.uniforms.coverSun={value:Bi},l.fragmentShader=l.fragmentShader.replace("#include <common>",`#include <common>
        varying float vGrassHeight; varying vec3 vGrassWorld; uniform vec3 coverSun;`).replace("#include <color_fragment>",`#include <color_fragment>
          diffuseColor.rgb*=mix(${s?".82":".66"},1.02,smoothstep(0.0,.82,vGrassHeight));`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
          float backlight=pow(max(dot(normalize(cameraPosition-vGrassWorld),-coverSun),0.0),4.0);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.22,.29,.105)*backlight*vGrassHeight*vGrassHeight;`));const u=o?"1.0-smoothstep(coverOuterRange*.79,coverOuterRange,range)":s?"smoothstep(coverNearRange*.50,coverNearRange,range)*(1.0-smoothstep(coverOuterRange-8.0,coverOuterRange,range))":r?"1.0-smoothstep(coverNearRange*.55,coverNearRange-.5,range)":`1.0-smoothstep(${e.toFixed(1)},${t.toFixed(1)},range)`;l.vertexShader=l.vertexShader.replace("#include <common>",`#include <common>
uniform float coverAltitude;${s?`
uniform float coverOuterRange;`:""}${r?`
        uniform float coverClock,coverNearRange;
        attribute vec2 coverRoot; attribute float coverBlade;
        varying float vGrassHeight; varying vec3 vGrassWorld;
        ${Zp}`:""}`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vec2 tuft=(modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xz;
        float range=distance(tuft,cameraPosition.xz);
        float coverFade=(${u})*${o?"smoothstep(17.0,36.0,coverAltitude)*":""}
          (1.0-smoothstep(${(i*.38).toFixed(1)},${i.toFixed(1)},coverAltitude));
        ${r?`transformed.xz=mix(coverRoot,transformed.xz,coverFade);
          transformed.y=mix(-.012,transformed.y,coverFade);
          if (coverBlade>0.0 && coverFade>.005) {
            vec2 wind=grassAirflow(tuft,coverClock);
            vec2 axisX=instanceMatrix[0].xz,axisZ=instanceMatrix[2].xz;
            vec2 bend=vec2(dot(wind,axisX)/max(.001,dot(axisX,axisX)),dot(wind,axisZ)/max(.001,dot(axisZ,axisZ)));
            float tip=coverBlade*coverBlade*max(0.0,transformed.y+.012);
            transformed.xz+=bend*tip*.43;
            transformed.y-=dot(wind,wind)*tip*.072;
          }
          vGrassHeight=coverBlade*coverFade;
          vGrassWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;`:"transformed*=coverFade;"} `)},a}function E2(n,e,t,i){const[s,r,o,c]=e.bounds,a=Math.max(t-.23,s),l=Math.min(t+.23,o),u=Math.max(i-.23,r),f=Math.min(i+.23,c),d=(Ve(e,l,i)-Ve(e,a,i))/(l-a),h=(Ve(e,t,f)-Ve(e,t,u))/(f-u),p=n.elements;p[1]=p[0]*d+p[2]*h,p[9]=p[8]*d+p[10]*h}function A2(){const n=new Jt,e=new Map,t={value:0},i={value:$c},s={value:jc},r={clock:{value:0},range:{value:jf}},o=Zo(),c=Zo(!0),a=w2(),l=Or(t,6,10.5,11,null,r),u=Or(t,11,16.5,15),f=Zo(!1,!0),d=Or(t,0,$c,Yc,i,r),h=Zo(!1,!0,!0),p=Or(t,0,jc,Zf,s,r,!0),v=[ed(12),ed(37)],m=Or(t,12,17,15),g=new $(0,1,0),y=new $,x=[0,0,0],M={rock:new ie(El.rock),scree:new ie(El.scree)},w=new Rt,_=new ie,S={};let E=-1/0;function C(T,L,R){const I=L==="understory",U=L==="roughGrass",N=L==="midGrass",B=L==="aerialGrass",V=I?a:U?c:N?f:B?h:o,G=I?u:N?d:B?p:l,q=new pa(V,G,T.length);return q.userData.groundCover=U?"grass":L,U&&(q.userData.roughGrass=!0),q.userData.mappedCount=I?T.filter(z=>z.basis==="mapped vegetation").length:0,T.forEach(({x:z,y:X,z:Y,seed:Z,green:te=0,pale:K=0,rough:se=0},oe)=>{I||mp(z,Y,{appearance:.5+te*.17-K*.12-se*.08},S);const W=I?.57+.52*ce(Z+25):.83+.35*ce(Z+25);w.position.set(z,X+(I?0:.014),Y),w.rotation.set(0,ce(Z+39)*Math.PI*2,0);const Me=I?.77+ce(Z+57)*.45:U?.74+ce(Z+57)*.48:(1-.33*te+.32*K+se*(.58+ce(Z+29)*.63))*S.heightScale;w.scale.set(W,W*Me,W),w.updateMatrix(),I||E2(w.matrix,R,z,Y),q.setMatrixAt(oe,w.matrix);const fe=I?.79+ce(Z+8)*.31:.81+ce(Z+8)*.25;q.setColorAt(oe,I?_.setRGB(fe,fe*(.89+ce(Z+7)*.15),fe*.94):_.setRGB(fe*S.r/.093*(1+.36*K+.09*se),fe*S.g/.132*(1-.08*K),fe*S.b/.046*(1-.31*K-.12*se)))}),q.receiveShadow=!0,n.add(q),q}function b(T,L,R){const I=new pa(v[L],m,T.length);return I.userData.groundCover="stone",T.forEach(({x:U,y:N,z:B,radius:V,height:G,slopeX:q,slopeZ:z,kind:X,seed:Y},Z)=>{y.set(-q,1,-z).normalize(),w.position.set(U,N-.22*G,B),w.quaternion.setFromUnitVectors(g,y),w.rotateY(ce(Y+88)*Math.PI*2),w.scale.set(V,G,V*(.6+ce(Y+52)*.37)),w.updateMatrix(),I.setMatrixAt(Z,w.matrix),_.copy(M[X]),hu(R,U,B,x);const te=x.reduce((K,se)=>K+se,0);for(const[K,se]of["r","g","b"].entries())_[se]=_[se]*(1-te*.72)+.72*x.reduce((oe,W,Me)=>oe+W*$p[Me][K],0);I.setColorAt(Z,_.multiplyScalar(.76+ce(Y+53)*.43))}),I.receiveShadow=!0,n.add(I),I}function A(T){for(const L of e.get(T)?.meshes??[])n.remove(L),L.dispose();e.delete(T)}function D(){for(const T of e.keys())A(T);E=-1/0}function P(T,L,R,I,U,N,B=17){if(t.value=R,r.clock.value=I*.001,n.visible=R<Zf,!n.visible){D();return}r.range.value=mt.lerp(r.range.value,jf*mt.clamp(30/B,.59,1),.1),i.value=mt.lerp(i.value,$c*mt.clamp(34/B,.58,1),.1),s.value=mt.lerp(s.value,jc*mt.clamp(44/B,.68,1),.1);const V=[];function G(Y,Z,te){const K=Math.floor(T/Y),se=Math.floor(L/Y),oe=Math.ceil(Z/Y);for(let W=se-oe;W<=se+oe;W++)for(let Me=K-oe;Me<=K+oe;Me++){const fe=Me*Y,me=W*Y,ae=fe+Y,Ie=me+Y,be=Math.hypot(Math.max(fe-T,0,T-ae),Math.max(me-L,0,L-Ie));be>Z||V.push({key:`${Y}:${Me}/${W}`,bounds:[fe,me,ae,Ie],distance:be,tier:te})}}R<17&&G(g2,_2,"near"),R<Yc&&G(v2,i.value+2,"midGrass"),R>17&&G(M2,s.value+3,"aerialGrass");const q=new Set(V.map(Y=>Y.key));for(const Y of e.keys())q.has(Y)||A(Y);if(I-E<(R>=Yc?34:90))return;const z=Y=>Y.distance+(Y.tier==="near"?0:5);V.sort((Y,Z)=>z(Y)-z(Z));let X=0;for(const{key:Y,bounds:Z,distance:te,tier:K}of V){const se=U((Z[0]+Z[2])*.5,(Z[1]+Z[3])*.5),oe=N&&se?.aerialApplied?se.inference:null,W=N?se?.corn:null,Me=se?.activeParkingTurf,fe=e.get(Y),me=K==="near"&&(te<=r.range.value+2||!!(fe?.grass&&te<=r.range.value+4));if(fe&&fe.tile===se&&fe.aerial===oe&&fe.grass===me&&fe.corn===W&&fe.parkingTurf===Me||(fe&&A(Y),!se?.complete))continue;const{terrain:ae,data:{vectors:Ie}}=se,be=Na(Ie,Z,oe,1,se.junctionFootprints,W,Me);if(K!=="near"){const xe=K==="aerialGrass",ge=Jf(Ie,ae,Z,oe,be,xe?1.65:1,xe?1.7:1);if(e.set(Y,{meshes:ge.length?[C(ge,K,ae)]:[],tile:se,aerial:oe,grass:me,corn:W,parkingTurf:Me}),E=I,xe||++X>=3||ge.length)break;continue}const F=me?Jf(Ie,ae,Z,oe,be):[],k=b2(Ie,ae,Z,oe,be),j=[],le=[],ue=[];for(const xe of F)(ce(xe.seed+33)<xe.rough*.8+xe.pale*.42?ue:le).push(xe);le.length&&j.push(C(le,"grass",ae)),ue.length&&j.push(C(ue,"roughGrass",ae)),k.length&&j.push(C(k,"understory"));const re=[[],[]];for(const xe of S2(Ie,ae,Z,oe,be))re[+(ce(xe.seed+37)>.5)].push(xe);for(const[xe,ge]of re.entries())ge.length&&j.push(b(ge,xe,oe?.substrateFinish));if(e.set(Y,{meshes:j,tile:se,aerial:oe,grass:me,corn:W,parkingTurf:Me}),E=I,++X>=3||j.length)break}}return{group:n,update:P,reset:D}}const T2={roof:{warm:new ie("#80695d"),blue:new ie("#526b7b")},court:{blue:new ie("#526892"),red:new ie("#a26955")}};function Jp(n,e,t,i){if(!e||!i?.length)return null;const s=T2[n],r=e.geometry.getAttribute("color"),o=r.array.slice(),c=o.slice(),a=new ie;let l=0;for(const{index:u,finish:f,confidence:d}of i){const h=t.get(u),p=s[f];if(!(!h||!p||!Number.isFinite(d))){for(let v=h[0];v<h[1];v+=3)a.fromArray(o,v).lerp(p,.42+.36*Math.min(1,Math.max(0,d))),a.toArray(c,v);l++}}return l?{colors:r,base:o,refined:c,rendered:l}:null}function td(n,e){!n||n.visible===e||(n.visible=e,n.colors.array.set(e?n.refined:n.base),n.colors.needsUpdate=!0)}const R2=`
vec2 lakePacketHash(vec2 cell){
    vec3 p=fract(vec3(cell.x,cell.y,cell.x+cell.y)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+vec3(31.7,17.1,29.3));
    return fract(vec2((p.x+p.y)*p.z,(p.x+p.z)*p.y));
  }
  void lakePacketNoise(vec2 p,out vec2 value,out vec2 dx,out vec2 dz){
    vec2 cell=floor(p),f=fract(p);
    vec2 u=f*f*f*(f*(f*6.-15.)+10.);
    vec2 du=30.*f*f*(f*(f-2.)+1.);
    vec2 a=lakePacketHash(cell),b=lakePacketHash(cell+vec2(1.,0.));
    vec2 c=lakePacketHash(cell+vec2(0.,1.)),d=lakePacketHash(cell+vec2(1.,1.));
    value=mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*2.-1.;
    dx=mix(b-a,d-c,u.y)*du.x*2.;
    dz=mix(c-a,d-b,u.x)*du.y*2.;
  }
  float lakeBandFilter(float phase){
    vec2 footprint=vec2(dFdx(phase),dFdy(phase));
    float width=max(abs(footprint.x),abs(footprint.y));
    // Gaussian footprint integration, then remove the band before Nyquist.
    return exp2(-.18*dot(footprint,footprint))*(1.-smoothstep(.8,2.4,width));
  }
  vec2 lakeBandSlope(vec2 q,vec2 qdx,vec2 qdz,vec3 packet,vec2 direction,float frequency,float slope,float drift,inout float variance){
    vec2 d=normalize(direction);
    float phase=dot(q,d)*frequency+drift;
    // Derivative of height=packet.x*(slope/frequency)*sin(phase).
    vec2 gradient=vec2(dot(qdx,d),dot(qdz,d));
    float visible=lakeBandFilter(phase),height=slope/frequency;
    variance+=.5*(slope*slope*packet.x*packet.x*dot(gradient,gradient)+height*height*dot(packet.yz,packet.yz))*(1.-visible*visible);
    return (gradient*(slope*packet.x*cos(phase))+packet.yz*(height*sin(phase)))*visible;
  }

vec2 lakeRipples(vec2 p,float t,out float lakeUnresolvedVariance,out float packetAmplitude) {
  vec2 packetX=vec2(-.068,.152),packetZ=vec2(.083,.037);
  vec2 domain=vec2(dot(p,packetX),dot(p,packetZ))+vec2(t*.018,-t*.012);
  float packetWidth=max(length(dFdx(domain)),length(dFdy(domain)));
  float packetVisible=1.-smoothstep(.2,.75,packetWidth);
  vec2 noise,noiseX,noiseZ;lakePacketNoise(domain,noise,noiseX,noiseZ);
  vec2 packetDx=(noiseX*packetX.x+noiseZ*packetZ.x)*packetVisible;
  vec2 packetDz=(noiseX*packetX.y+noiseZ*packetZ.y)*packetVisible;
  noise*=packetVisible;
  vec2 q=p+noise*2.2;
  vec2 qdx=vec2(1.+packetDx.x*2.2,packetDx.y*2.2);
  vec2 qdz=vec2(packetDz.x*2.2,1.+packetDz.y*2.2);
  float packetLevel=clamp((noise.y+.55)/1.1,0.,1.);
  packetAmplitude=packetLevel*packetLevel*(3.-2.*packetLevel);
  float packetDerivative=6.*packetLevel*(1.-packetLevel)/1.1;
  vec3 packet=vec3(packetAmplitude,packetDerivative*packetDx.y,packetDerivative*packetDz.y);
  lakeUnresolvedVariance=0.;
  vec2 g=lakeBandSlope(q,qdx,qdz,packet,vec2(.91,.41),.42,.004,t*.12+2.4,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.83,.55),.78,.009,-t*.21+4.2,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.98,.18),1.31,.016,-t*.31+.7,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.78,.63),3.17,.011,-t*.52+1.8,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.98,-.12),7.11,.007,-t*.91+4.1,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.86,.51),13.7,.003,-t*1.27+5.6,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(-.36,.93),.18,.001,t*.055+2.9,lakeUnresolvedVariance);
  return g;
}
`;function C2(n){const e=new Zd({name:"Quality Kit lake water",color:1718322,metalness:0,roughness:.12,clearcoat:.2,clearcoatRoughness:.2,envMapIntensity:2.8,specularIntensity:1,side:xt}),t={time:n,reflectionMap:{value:null},reflectionMatrix:{value:new ft},reflectionHeight:{value:0},reflectionStrength:{value:0}};return e.uniforms=t,e.customProgramCacheKey=()=>"quality-kit-physical-lake",e.onBeforeCompile=i=>{Object.assign(i.uniforms,t),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
      attribute vec3 bankData;
      varying vec3 lakeWorld,lakeBank;
      varying vec2 lakeShelfData;
      varying vec4 lakeMirror;
      uniform mat4 reflectionMatrix;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
        lakeWorld=(modelMatrix*vec4(transformed,1.)).xyz;
        lakeShelfData=uv;
        lakeBank=bankData;
        lakeMirror=reflectionMatrix*vec4(lakeWorld,1.);`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 lakeWorld,lakeBank;
      varying vec2 lakeShelfData;
      varying vec4 lakeMirror;
      uniform sampler2D reflectionMap;
      uniform float time,reflectionHeight,reflectionStrength;
      ${R2}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        float variance,packet;
        vec2 g=lakeRipples(lakeWorld.xz,time,variance,packet);
        float grade=clamp(lakeBank.z,0.,1.);
        float nearBank=lakeShelfData.x;
        float shelf=mix(7.5,3.3,grade);
        float shallows=1.-smoothstep(.25,shelf,nearBank+(packet-.5)*.72);
        vec3 lakeBottom=mix(vec3(.077,.082,.035),vec3(.112,.085,.047),grade);
        diffuseColor.rgb=mix(diffuseColor.rgb,lakeBottom,(.76+.24*packet)*shallows);
        float baseAlpha=roughnessFactor*roughnessFactor;
        roughnessFactor=min(roughnessFactor+.035,pow(baseAlpha*baseAlpha+min(variance,.002),.25));
        g*=mix(.59,1.16,smoothstep(.6,10.,nearBank));
        vec3 lakeNormal=normalize(vec3(-g.x,1.,-g.y));
        normal=normalize(mat3(viewMatrix)*lakeNormal);
        vec3 eye=normalize(cameraPosition-lakeWorld);
        vec3 lakeRay=reflect(-eye,lakeNormal);
        float approach=dot(lakeRay.xz,lakeBank.xy);
        float rayHeight=(nearBank+.4)*max(.0,lakeRay.y)/max(.12,approach);
        float bankHeight=.38+3.*grade;
        float bankShade=smoothstep(.16,.84,approach)*(1.-smoothstep(.18,bankHeight+.25,rayHeight))
          *(1.-smoothstep(5.,22.,nearBank))*mix(.24,.72,grade);`).replace("#include <clearcoat_normal_fragment_maps>",`#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          clearcoatNormal=normal;
        #endif`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
        reflectedLight.indirectSpecular*=1.-bankShade;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=1.-bankShade;
        #endif
        if (reflectionStrength>.006 && lakeMirror.w>.01) {
          vec2 mirrorUv=lakeMirror.xy/lakeMirror.w*.5+.5+g*vec2(.10,.16);
          vec2 inside=min(mirrorUv,1.-mirrorUv);
          float edge=smoothstep(.008,.072,min(inside.x,inside.y));
          float plane=1.-smoothstep(.09,.34,abs(lakeWorld.y-reflectionHeight));
          float fresnel=.020+.98*pow(1.-clamp(dot(lakeNormal,eye),0.,1.),5.);
          vec3 mirrorLight=texture2D(reflectionMap,mirrorUv).rgb;
          reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,mirrorLight*fresnel,
            edge*plane*reflectionStrength);
        }`)},e}const P2=new ie("#527eae"),fu=`
float groundHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float groundNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(groundHash(i),groundHash(i+vec2(1,0)),f.x),
    mix(groundHash(i+vec2(0,1)),groundHash(i+vec2(1,1)),f.x),f.y);
}
float detailMix(vec2 coordinates) {
  return 1.0-smoothstep(.18,.85,length(fwidth(coordinates)));
}
`,L2=`
uniform sampler2D skyPhoto;
uniform float skyReady;
vec3 airColor(vec3 dir,vec3 sun,vec3 horizon,vec3 top) {
  float up=clamp(dir.y,0.0,1.0);
  // Retain the calibrated HDR projection. The same radiance feeds the sky
  // backdrop and water reflections, with lower directions replaced by haze.
  vec2 skyUv=vec2(.5+atan(dir.z,dir.x)*.15915494,.5+asin(max(.018,up))*.31830989);
  if (skyReady>0.5) {
    vec3 photo=texture2D(skyPhoto,skyUv).rgb*${gi.skyIntensity};
    return mix(horizon,photo,smoothstep(-.045,.024,dir.y));
  }
  vec3 air=mix(horizon,top,pow(up,.51));
  float sunAngle=max(0.0,dot(dir,sun));
  air+=vec3(.24,.15,.084)*pow(sunAngle,9.0);
  vec2 cloudPlane=dir.xz/(up+.18);
  vec2 domain=cloudPlane*.91+vec2(4.1,-2.9);
  float cloud=groundNoise(domain)*.56+groundNoise(domain*2.13)*.31+groundNoise(domain*5.17)*.13;
  float density=smoothstep(.49,.68,cloud)*smoothstep(.015,.23,up);
  vec3 litCloud=mix(vec3(.59,.66,.73),vec3(1.12,1.04,.92),smoothstep(.5,.83,cloud));
  return mix(air,litCloud,density*.78);
}
`;function Si(n,e=.91){const t=new Dn({color:"#ffffff",vertexColors:!0,roughness:e,side:xt,envMapIntensity:gi.environmentIntensity}),i={grass:`vec2 land=vGround.xz;
      float mineral=clamp(vSurface.x,0.0,1.0);
      // Worldgen's patchiness and root-to-tip palette apply at field scale,
      // so the landscape carries the same grass finish above the blade LOD.
      float density=groundNoise(land*.071)*.72+groundNoise(land*.31)*.28;
      float dry=smoothstep(.48,.8,groundNoise(land*.121+vec2(15.,27.)));
      vec3 fresh=mix(vec3(.042,.091,.032),vec3(.098,.182,.064),density);
      vec3 canopy=mix(fresh,fresh*vec3(1.3,1.12,.55),dry*.45);
      vec3 base=diffuseColor.rgb;
      vec2 tufts=land*1.7;
      float canopyGrain=mix(.5,groundNoise(tufts)*.64+groundNoise(tufts*2.7)*.36,detailMix(tufts));
      vec3 blade=mix(base,canopy,.75)*(.81+.30*density+.22*canopyGrain);
      vec3 substrate=base*(.89+groundNoise(land*.76)*.20);
      diffuseColor.rgb=mix(blade,substrate,mineral);`,land:"diffuseColor.rgb*=.91+groundNoise(vGround.xz*.77)*.18;",court:`vec2 grains=vGround.xz*78.0;
      float mineral=mix(.52,groundNoise(grains),detailMix(grains));
      diffuseColor.rgb *= .90+.13*mineral+.08*groundNoise(vGround.xz*.7);`,soil:`vec2 soilPos=vGround.xz;
      float packing=groundNoise(soilPos*.19)*.55+groundNoise(soilPos*1.6)*.45;
      vec2 minerals=soilPos*105.0;
      float grit=(groundNoise(minerals)-.5)*detailMix(minerals);
      float weathering=groundNoise(soilPos*.058);
      diffuseColor.rgb*=.85+.17*packing+.10*weathering+.115*grit;`,asphalt:`vec2 grit=vGround.xz*40.0;
      float aggregate=mix(.5,groundNoise(grit),detailMix(grit));
      float weathering=groundNoise(vGround.xz*.31);
      float useMarking=step(.0,vSurface.y);
      float twoWay=step(${ur.doubleYellow}.0,vSurface.y);
      float whiteLanes=step(${ur.whiteLanes}.0,vSurface.y)*(1.0-twoWay);
      float centerDistance=abs(abs(vSurface.x)-.115*twoWay);
      float centerPaint=1.0-smoothstep(.045,.045+max(fwidth(vSurface.x),.009),centerDistance);
      float stripe=abs(fract(vSurface.x+.5)-.5);
      float lanePaint=(1.0-smoothstep(.015,.015+max(.006,fwidth(vSurface.x)),stripe))*
        step(.32,vSurface.x);
      centerPaint=mix(centerPaint,lanePaint,whiteLanes);
      float cycle=mod(vSurface.y-whiteLanes*${ur.whiteLanes}.0,12.0);
      float dash=smoothstep(.18,.4,cycle)*(1.0-smoothstep(3.15,3.45,cycle));
      float markings=useMarking*centerPaint*mix(dash,1.0,twoWay)*(.74+aggregate*.26);
      diffuseColor.rgb*=.91+aggregate*.12+(weathering-.5)*.083;
      vec3 stripeColor=mix(vec3(.73,.57,.20),vec3(.67,.67,.62),whiteLanes);
      diffuseColor.rgb=mix(diffuseColor.rgb,stripeColor,markings*.81);`,wall:`float grain=groundNoise(vGround.xz*8.0+vGround.y*2.7);
      vec2 cell=fract(vSurface);
      float antiAlias=max(.024,length(fwidth(vSurface)));
      float bay=1.0-smoothstep(.27,.27+antiAlias,abs(cell.x-.5));
      float glazing=1.0-smoothstep(.24,.24+antiAlias,abs(cell.y-.53));
      float frame=bay*glazing*step(.0,vSurface.x);
      float glass=frame*smoothstep(.028,.054,.27-abs(cell.x-.5))*smoothstep(.022,.045,.24-abs(cell.y-.53));
      float mullion=1.0-smoothstep(.012,.018+antiAlias,abs(cell.x-.5));
      float variation=groundHash(floor(vSurface)+floor(vGround.xz*.017));
      float boarding=smoothstep(.10,.25,fract(vGround.y*6.2))*detailMix(vec2(vGround.y*6.2));
      vec2 siding=vec2(-vSurface.x-2.0,vSurface.y);
      vec2 boards=vec2(siding.x*.34,siding.y*5.1);
      float lap=smoothstep(.02,.18,fract(boards.y));
      float hue=groundNoise(vec2(boards.x,floor(boards.y)*.46));
      float paintedBoards=mix(.98,mix(.75,1.05,lap)+hue*.12,detailMix(boards));
      vec3 reflection=mix(vec3(.032,.054,.070),vec3(.18,.24,.28),smoothstep(.33,.76,cell.y)*(.45+variation*.55));
      diffuseColor.rgb*=mix(.86+grain*.15+boarding*.055,paintedBoards,step(vSurface.x,-1.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.63,frame*.91);
      diffuseColor.rgb=mix(diffuseColor.rgb,reflection,glass*(1.0-mullion*.8));`,window:`float grain=groundNoise(vGround.xz*8.0+vGround.y*2.7);
      float boarding=smoothstep(.10,.25,fract(vGround.y*6.2))*detailMix(vec2(vGround.y*6.2));
      diffuseColor.rgb*=.86+grain*.15+boarding*.055;`,roof:`vec2 surfaceCells=vec2(vGround.x*.82+vGround.z*.57,vGround.z*.82-vGround.x*.57);
      float grain=groundNoise(surfaceCells*9.5);
      float row=surfaceCells.y*4.6;
      float shingle=groundHash(vec2(floor(surfaceCells.x*3.1+floor(row)*.5),floor(row)));
      float lap=smoothstep(.0,.17,fract(row))*detailMix(vec2(row));
      diffuseColor.rgb*=.79+grain*.13+shingle*.19+lap*.05;`}[n],s=Ww(n);return t.customProgramCacheKey=()=>n,t.onBeforeCompile=r=>{const o="varying vec3 vGround; varying vec2 vSurface;";r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
${o}`).replace("#include <begin_vertex>",`#include <begin_vertex>
vGround=(modelMatrix*vec4(position,1.0)).xyz; vSurface=uv;`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
${o}
${fu}`).replace("#include <color_fragment>",`#include <color_fragment>
${i}`),s?.(r)},t}function D2(){const n=new di({side:tn,depthWrite:!1,uniforms:{...kl,sun:{value:Bi},horizon:{value:Yp},top:{value:P2}},vertexShader:`varying vec3 vSky;
      void main(){
        vSky=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,fragmentShader:`varying vec3 vSky; uniform vec3 sun, horizon, top;
      ${fu}
      ${L2}
      void main(){
        vec3 dir=normalize(vSky);
        float disk=smoothstep(.99980,.99994,dot(dir,sun));
        gl_FragColor=vec4(airColor(dir,sun,horizon,top)+vec3(3.0,2.42,1.66)*disk*(1.0-skyReady),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}),e=new Wt(new eu(1750,34,18),n);return e.frustumCulled=!1,e.renderOrder=10,e}function I2(){const e=new Uint8Array(16384),t=s=>Math.abs(s-Math.round(s));for(let s=0;s<64;s++)for(let r=0;r<64;r++){const o=(r+.5)/64,c=(s+.5)/64,a=Math.min(t(o+c),t(o-c)),l=255*Math.max(0,Math.min(1,(.044-a)*64));e.set([255,255,255,l],(s*64+r)*4)}const i=new so(e,64,64,pn);return i.wrapS=i.wrapT=mr,i.generateMipmaps=!0,i.minFilter=Vn,i.magFilter=At,i.needsUpdate=!0,new Dn({map:i,color:"#a8b1a9",metalness:.32,roughness:.67,alphaTest:.39,alphaToCoverage:!0,side:xt})}function U2(){const n={value:0};return{time:n,terrain:Si("grass",.83),land:Si("land",.91),soil:Si("soil",.96),landmarks:new Dn({vertexColors:!0,roughness:.83,side:xt}),fenceScreen:I2(),tankCoating:new Dn({vertexColors:!0,roughness:.66,metalness:.09}),court:Si("court",.82),courtMarkings:new Dn({vertexColors:!0,roughness:.84,side:xt,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-1}),roads:Si("asphalt"),walls:Si("wall"),windows:Si("window"),roofs:Si("roof"),water:C2(n)}}function k2(n,e,t){const s=128*(e?1:2),r=new Uint8Array(s*128*4);function o(h,p,v,m,g,y,x){const M=Math.cos(m),w=Math.sin(m);for(let _=Math.max(0,Math.floor(v-g));_<Math.min(128,v+g);_++)for(let S=Math.max(0,Math.floor(p-g));S<Math.min(128,p+g);S++){const E=S-p,C=_-v,b=(E*M+C*w)/g,A=(-E*w+C*M)/y;if(Math.abs(b)**1.65+A*A>1)continue;const D=(_*s+S+h*128)*4,P=Math.abs(A)<.13?9:0;r[D]=x+P,r[D+1]=x+P,r[D+2]=x+P,r[D+3]=255}}if(!e)for(let h=0;h<8;h++){const p=h*13.417+Number(n)*129.1,v=h%2===0?1:-1,m=h===7?1.54:1.57-v*(.52+ce(p+3)*.76),g=Math.cos(m),y=Math.sin(m),x=(.45+.11*ce(p+7))*128,M=(.11+h*.074)*128,w=(.25+ce(p+21)*.24-h*.013)*128,_=t?9:7;o(0,x+g*w*.5,M+y*w*.5,m,w*.53,n?.52:.62,158);for(let S=0;S<_;S++)for(const E of[-1,1]){const C=p+S*8.1+E*3.77,b=(S+.55+ce(C+43)*.57)/_,A=(.025+ce(C+5)*.047)*(1-b*.42)*128*E,D=x+g*w*b-y*A,P=M+y*w*b+g*A,T=m+E*(.51+ce(C+72)*.81),L=(n?.056:.044)*128*(.65+ce(C+45)*.69)*(1-b*.26),R=L*(n?.27:.37+ce(C+94)*.22),I=Math.round(163+ce(C+99)*57+21*b);o(0,D,P,T,L,R,I)}}const c=t?15:17;for(let h=0;h<c;h++)for(let p=0;p<c;p++){const v=p*13.71+h*17.22+Number(n)*51,m=(p+ce(v+2))*128/c,g=(h+ce(v+31))*128/c,y=(n?6.5+ce(v+4)*4:4.5+ce(v+4)*3)*(t?1:1.24);o(e?0:1,m,g,ce(v)*Math.PI*2,y,y*(n?.29:.57),167+Math.round(ce(v+7)*78))}let a=128,l=128,u=0,f=0;for(let h=0;h<128;h++)for(let p=0;p<s;p++){const v=(h*s+p)*4;r[v+3]?!e&&p<128&&(a=Math.min(a,p),u=Math.max(u,p+1),l=Math.min(l,h),f=Math.max(f,h+1)):r[v]=r[v+1]=r[v+2]=216}const d=new so(r,s,128,pn);if(!e){const h=v=>mt.clamp((v/s-.008)/.484,0,1);d.userData.sprayBounds=[h(a-8),Math.max(0,(l-8)/128),h(u+8),Math.min(1,(f+8)/128)]}return d.colorSpace=Tt,d.generateMipmaps=!0,d.minFilter=Vn,d.magFilter=At,d.needsUpdate=!0,d}function js(n,e=!1,t=!1){const i={color:"#f1f1e6",vertexColors:!0,map:k2(n,e,t),alphaTest:e?.35:.44,side:e?fi:xt},s=t?new Dn({...i,roughness:.91}):new us(i);return s.onBeforeCompile=r=>{r.fragmentShader=r.fragmentShader.replace("#include <normal_fragment_begin>",$e.normal_fragment_begin.replace("normal *= faceDirection;","normal *= 1.0;"))},s.customProgramCacheKey=()=>"foliage-volume",s}function N2(n,e,t){const i=t===3,s=e*[.14,-.21,.28,.08][t],r=e*[.11,.2,-.26,.034][t],o=[new $(0,-.12,0),new $(s*.14,n*.23,r*.29),new $(s*.74,n*.5,r*.83),new $(s,n*.76,r),new $(s*.82,n*(i?.99:.91),r*.76)],c=u=>{const f=o.findIndex(p=>p.y>=n*u),d=o[f],h=o[f-1];return h.clone().lerp(d,(n*u-h.y)/(d.y-h.y))},a=[],l=[14,15,13,17][t];for(let u=0;u<l;u++){const f=u+53*t,d=(u+.3)/l,h=u*2.39996+t*.58+(ce(f+7)-.5)*.74,p=Math.cos(h),v=Math.sin(h),m=[.29+d*.46,.35+d*.54,.2+d*.57,.23+d*.7][t],g=c(m),y=i?(1-d)*.95+.1:Math.sin(Math.PI*(.2+d*.73))**[.57,.93,.37][t],x=e*y*([.66,.48,.68,.75][t]+ce(f+24)*[.29,.26,.34,.21][t]),M=n*([.068,.133,.12,-.018][t]+ce(f+37)*[.094,.095,.17,.068][t]),w=(ce(f+69)-.5)*x*.61,_=g.clone().add(new $(p*x*.51-v*w,M*.46,v*x*.51+p*w)),S=g.clone().add(new $(p*x,M,v*x)),E=[-1,1].map(C=>{const b=_.clone().lerp(S,.14+ce(f+C*23)*.46),A=x*(.23+ce(f+C*15+41)*.23),D=x*(.22+ce(f+C*17)*.25),P=b.clone().add(new $(p*D-C*v*A,x*(i?.06:.29)+ce(f+C*6)*x*.16,v*D+C*p*A)),T=b.clone().lerp(P,.53);return T.y+=x*(i?-.025:.047),{fork:b,bow:T,end:P,angle:Math.atan2(P.z-b.z,P.x-b.x),side:C}});a.push({start:g,elbow:_,tip:S,twigs:E,level:d,angle:h,seed:f,reach:x})}return{stem:o,branches:a}}function F2(n,e,t,{stem:i,branches:s}){if(t===3)return[.46,.66,.84,.56,.75].map((a,l)=>{const u=s[Math.min(s.length-1,Math.floor((a-.24)/.7*s.length))],f=u.start.clone().lerp(u.tip,l<3?.16:.25);f.y=n*a;const d=e*[.92,.66,.34,.73,.46][l];return{center:f,width:d,depth:d*.88,rise:n*[.17,.15,.14,.085,.09][l],drop:n*(l<3?.14:.067),heading:u.angle+.34,seed:u.seed}});const r=new Set;return[[.56,.74,.81,.65,.7],[.58,.76,.84,.72,.9],[.48,.64,.82,.57,.72]][t].map((c,a)=>{const l=t*.56+a*2.39996;let u=-1/0,f;for(const v of s){if(r.has(v))continue;const m=v.reach/e,g=Math.cos(l-v.angle)+m*.38-Math.abs(v.tip.y/n-c)*1.4;g>u&&(u=g,f=v)}r.add(f);const d=f.tip.clone().lerp(f.start,a<3?.45:.36);d.y=d.y*.45+n*c*.55,a===2&&d.lerp(i[3],.24);const h=e*[.7,.66,.51,.46,.38][a]*[1,.81,.92][t],p=Math.min(n-d.y+e*.08,n*[.17,.19,.23,.115,.12][a]*[1,1.14,.84][t]);return{center:d,width:h,depth:h*(.86+ce(f.seed+76)*.22),rise:p,drop:n*[.19,.19,.165,.125,.11][a],heading:f.angle,seed:f.seed}})}function Kc(n,e,t,i,s,r,o){const c=r===0,a=r===2,l=[],u=[],f=[],d=[],h=[],p=new rn,v=new $,m=t===3;function g(A,D,P,T,L,R,I,U=!1){const N=l.length/3;l.push(D,P,T),U&&p.expandByPoint(v.set(D,P,T));const B=D*.34+(D-A.x)*.86,V=T*.34+(T-A.z)*.86,G=(P-A.y)*.81+(P/n-.56)*e*.72+.08,q=Math.hypot(B,G,V)||1;return u.push(B/q,G/q,V/q),f.push(a?L:U?.516+L*.468:.008+L*.484,R),d.push(I,I,I),N}function y({center:A,width:D,depth:P,rise:T,drop:L,heading:R,seed:I},U,N){const B=.7+.23*A.y/n+ce(I+15)*.12,V=g(A,A.x+D*.07,A.y+T,A.z-P*.09,.53,.46,B*1.07,!0),G=g(A,A.x-D*.08,A.y-L,A.z+P*.06,.46,.53,B*.82,!0),z=(c?[[T*.61,.73,.34],[0,1,.45],[-L*.52,.81,.34]]:a&&m?[[T*.24,.77,.39],[-L*.37,.93,.46]]:[[T*.42,.88,.39],[-L*.37,.93,.46]]).map(([Z,te,K],se)=>Array.from({length:U},(oe,W)=>{const Me=Math.PI*(2*W+(!c&&N?se:0))/U,fe=Me+R+(ce(I+W*19+se*37)-.5)*.19,me=te*(.84+ce(I+W*11+47)*.28),ae=A.y+Z+(ce(I+W*7+38)-.5)*T*.23;return g(A,A.x+Math.cos(fe)*D*me,ae,A.z+Math.sin(fe)*P*me,.5+Math.cos(Me)*K,.5+Math.sin(Me)*K,B*(.87+.17*ce(I+W*23+13))*(1+Z/n*.65),!0)})),X=(Z,te)=>a?Z:Z.map((K,se)=>{const[oe,W]=te[se],Me=K*3;return g(A,l[Me],l[Me+1],l[Me+2],oe,W,d[Me],!0)}),Y=[[.48,.99],[.98,.03],[.02,.03]];for(let Z=0;Z<U;Z++){const te=(Z+1)%U;h.push(...X([V,z[0][te],z[0][Z]],Y),...X([G,z.at(-1)[Z],z.at(-1)[te]],Y));for(let K=1;K<z.length;K++){const se=z[K-1][Z],oe=z[K-1][te],W=z[K][Z],Me=z[K][te],[fe,me,ae,Ie]=X([se,oe,W,Me],[[.02,.99],[.98,.99],[.02,.01],[.98,.01]]);h.push(fe,me,ae,me,Ie,ae)}}}const x=[[0,0],[1,0],[1,1],[0,1]],[M,w,_,S]=o??[0,0,1,1],E=[[M,w],[_,w],[_,S],[M,S]];function C(A,D,P,T,L,R){const I=Math.cos(T),U=Math.sin(T),N=1/Math.hypot(1,R),B=R*N,V=.66+.23*A.y/n+ce(L+15)*.19,G=l.length/3;h.push(G,G+1,G+2,G,G+2,G+3);function q(z,X){const Y=z*2-1,Z=X*2-1;return v.set(A.x+Y*I*D+Z*U*P*B,A.y+Z*P*N,A.z+Y*U*D-Z*I*P*B)}for(const[z,X]of x)p.expandByPoint(q(z,X));for(const[z,X]of E){const{x:Y,y:Z,z:te}=q(z,X);g(A,Y,Z,te,z,X,V*(.85+X*.15))}}for(const A of c?s:s.slice(0,3))a?y(A,3,!0):c?y({...A,width:A.width*.6,depth:A.depth*.63,rise:A.rise*.79,drop:A.drop*.78},8,!0):y({...A,width:A.width*.73,depth:A.depth*.73,rise:A.rise*.82,drop:A.drop*.8},4,!0);if(!a)for(const{elbow:A,tip:D,twigs:P,level:T,angle:L,seed:R,reach:I}of i.branches){const U=m?.21+I*.39:e*(.245+ce(R+10)*.115),N=U*(m?.73:.82+ce(R+21)*.24),B=D.clone().lerp(A,.15);B.y+=N*.25,C(B,U*(c?1:1.29),N*(c?1:1.21),L+.64,R,.46+ce(R+4)*.71);const V=c?B:P[+(ce(R+41)>.5)].bow.clone().lerp(B,.25);if(C(V,U*(c?.77:1.12),N*(c?.84:1.02),L+2.04,R+52,1.45+ce(R+34)*1.14),!!c)for(const G of P){const q=G.end.clone().lerp(G.bow,.17);q.y+=N*(m?.09:.2);const z=.66-T*.13+ce(R+G.side+93)*.26;C(q,U*z,N*z,G.angle+.42,R+G.side*90,.66+ce(R+G.side+67)*1.55),C(q,U*z*.82,N*z*.88,G.angle+1.67,R+G.side*61,1.14+ce(R+80));const X=G.bow.clone().lerp(G.end,.34);C(X,U*z*.69,N*z*.66,G.angle-1.2,R+G.side*111,.64)}}const b=new dt;return b.setAttribute("position",new Ke(l,3)),b.setAttribute("normal",new Ke(u,3)),b.setAttribute("uv",new Ke(f,2)),b.setAttribute("color",new Ke(d,3)),b.setIndex(h),b.boundingBox=p,b}function Jc(n,e,t){const i=[],s=[],r=[],o=[],c=new $,a=new $,l=new $,u=new $;function f(v,m,g,y=!1){const x=i.length/3;let M=v[0].y;for(let w=0;w<v.length;w++){const _=Math.max(0,w-1),S=Math.min(v.length-1,w+1),E=v[w];w&&(M+=E.distanceTo(v[w-1])),c.subVectors(v[S],v[_]).normalize(),w||a.set(Math.abs(c.x)<.84?1:0,0,Math.abs(c.x)<.84?0:1),a.addScaledVector(c,-a.dot(c)).normalize(),l.crossVectors(c,a);const C=(m[_]-m[S])/v[S].distanceTo(v[_]);for(let b=0;b<=g;b++){const A=b/g*Math.PI*2,D=Math.cos(A),P=Math.sin(A);u.copy(a).multiplyScalar(D).addScaledVector(l,P);const T=y&&w===0?1.05+.16*Math.cos(A*3)+.12*Math.sin(A*5):1,L=m[w]*T;if(i.push(E.x+u.x*L,E.y+u.y*L,E.z+u.z*L),u.addScaledVector(c,C).normalize(),s.push(u.x,u.y,u.z),r.push(b/g,M),w&&b<g){const R=x+(w-1)*(g+1)+b,I=R+g+1;o.push(R,R+1,I,R+1,I+1,I)}}}}const d=.16+n*.039,h=e.stem;if(t===2)f([h[0],h[1],h[2],h[4]],[1.19,.83,.57,.045].map(v=>v*d),3);else if(t===1)f(h,[1.25,.83,.57,.3,.045].map(v=>v*d),5);else{const v=h[0].clone().lerp(h[1],.17);f([h[0],v,...h.slice(1)],[1.46,1.05,.83,.57,.3,.045].map(m=>m*d),8,!0)}if(t!==2)for(const[v,{start:m,elbow:g,tip:y,twigs:x,reach:M,level:w,seed:_}]of e.branches.entries()){const S=d*(1-w*.75)*(.37+ce(_+54)*.23);if(t===1&&(v%6!==0||M<n*.38)){M>=n*.19&&f([m,y],[S*.82,.009],3);continue}if(f([m,g,y],[S,S*.61,.009],t===0?6:3),!(t!==0||M<n*.29))for(const E of x)f([E.fork,E.end],[S*.36,.006],3)}const p=new dt;return p.setAttribute("position",new Ke(i,3)),p.setAttribute("normal",new Ke(s,3)),p.setAttribute("uv",new Ke(r,2)),p.setIndex(o),p}function O2(){const n=new Dn({color:"#7a6d58",roughness:.96});return n.defines={USE_UV:""},n.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
${fu}`).replace("#include <color_fragment>",`#include <color_fragment>
        vec2 grain=vec2(vUv.x*35.0,vUv.y*2.1);
        float fracture=groundNoise(grain*.74)*.65+groundNoise(grain*2.41)*.35;
        float fissure=smoothstep(.18,.31,fracture);
        float mottling=groundNoise(vec2(vUv.x*11.0,vUv.y*.73));
        diffuseColor.rgb*=mix(.53,1.17,fissure)*(.81+.34*mottling);`)},n.customProgramCacheKey=()=>"tree-bark",n}function B2(){const n=O2(),e=new us({color:"#746754"}),t=js(!1),i=js(!0),s=js(!1,!1,!0),r=js(!0,!1,!0),o=js(!1,!0),c=js(!0,!0);return[[12.8,4.4],[15.1,3.6],[10.1,4.1],[16.4,3.45]].map(([a,l],u)=>{const f=N2(a,l,u),d=F2(a,l,u,f),h=u===3?r:s,p=u===3?i:t,v={height:a,radius:l,canopy:Kc(a,l,u,f,d,0,h.map.userData.sprayBounds),canopyMid:Kc(a,l,u,f,d,1,p.map.userData.sprayBounds),canopyFar:Kc(a,l,u,f,d,2),trunk:Jc(l,f,0),trunkMid:Jc(l,f,1),trunkFar:Jc(l,f,2),bark:n,distantBark:e,distantLeaf:u===3?c:o,leaf:p,nearLeaf:h};v.bounds=new rn;for(const g of[v.canopy,v.canopyMid,v.canopyFar,v.trunk,v.trunkMid,v.trunkFar])g.boundingBox||g.computeBoundingBox(),v.bounds.union(g.boundingBox);const m=v.canopy.boundingBox;return v.crownRadii=[Math.max(-m.min.x,m.max.x),Math.max(-m.min.z,m.max.z)],v})}function z2(n){let e=[],t=null,i,s;function r(a,l){Object.assign(a,{input:null,ready:!0,data:l})}function o(){if(!(t||!e.length)){t=e.shift();try{if(!i){const a=n();i=a,a.onmessage=({data:l})=>{i!==a||!t||(r(t,l),t=null,o())},a.onerror=l=>{i===a&&(l.preventDefault?.(),c(l.message))},a.onmessageerror=()=>{i===a&&c("Geometry worker returned an unreadable mesh")}}i.postMessage(t.input),t.input=null}catch(a){c(a.message)}}}function c(a){s=a||"Geometry worker unavailable",i?.terminate(),i=null;for(const l of[t,...e])l&&r(l,{error:s});t=null,e=[]}return{submit(a,l){const u={owner:a,input:l,ready:!1,data:null};return s?r(u,{error:s}):(e.push(u),o()),u},cancel(a){e=e.filter(l=>l.owner!==a),t?.owner===a&&(i.terminate(),i=null,t=null,o())}}}function G2(n,e){const t=n?.userData.roadSpans;if(!t)return null;const i=new Set(e),s=[...t].reduce((f,[d,[,h]])=>f+(i.has(d)?h:0),0);if(!s)return null;const{geometry:r,material:o}=n,{index:c}=r,a=c.count-s;if(a){const f=new c.array.constructor(c.count);let d=0,h=a;for(const[p,[v,m]]of t){const g=c.array.subarray(v,v+m);i.has(p)?(f.set(g,h),h+=m):(f.set(g,d),d+=m)}c.array.set(f),c.needsUpdate=!0}const l=new dt;for(const[f,d]of Object.entries(r.attributes))l.setAttribute(f,d);l.setIndex(c),l.setDrawRange(a,s);const u=new Wt(l,o);return u.receiveShadow=n.receiveShadow,r.setDrawRange(0,a),n.visible=a>0,delete n.userData.roadSpans,u}function du(n,e){return n.map(({attributes:t,index:i,material:s,receiveShadow:r,castShadow:o,drawRange:c,windowDetail:a,bounds:l,roadSpans:u,waterPlanes:f,shoreBank:d})=>{const h=new dt;for(const[v,{array:m,itemSize:g,normalized:y}]of Object.entries(t))h.setAttribute(v,new nt(m,g,y));i&&h.setIndex(new nt(i,1)),c&&h.setDrawRange(c.start,c.count),l&&(h.boundingBox=new rn(new $(...l[0]),new $(...l[1])));const p=new Wt(h,e[s]);return p.receiveShadow=r,p.castShadow=o,a&&(p.userData.windowDetail=a),u&&(p.userData.roadSpans=u),f&&(p.userData.waterPlanes=f),d&&(p.userData.shoreBank=d),p})}const nd=370,H2=158,Ko=new $(0,1,0);function V2(n,e,t){const i=n.getWorldPosition(new $),s=n.getWorldDirection(new $).reflect(Ko),r=n.getWorldQuaternion(e.quaternion);e.position.set(i.x,2*t-i.y,i.z),e.up.copy(Ko).applyQuaternion(r).reflect(Ko),e.lookAt(e.position.clone().add(s)),e.updateMatrixWorld(!0),e.projectionMatrix.copy(n.projectionMatrix);const o=new Ei(Ko.clone(),-t+.035).applyMatrix4(e.matrixWorldInverse),c=new bt(o.normal.x,o.normal.y,o.normal.z,o.constant),a=e.projectionMatrix.elements,l=new bt((Math.sign(c.x)+a[8])/a[0],(Math.sign(c.y)+a[9])/a[5],-1,(1+a[10])/a[14]),u=c.dot(l);return u<=1e-5?!1:(c.multiplyScalar(2/u),a[2]=c.x,a[6]=c.y,a[10]=c.z+1-.001,a[14]=c.w,e.projectionMatrixInverse.copy(e.projectionMatrix).invert(),!0)}function W2(n,e,t,i,s){const r=new hn,o=new Gi(256,144,{depthBuffer:!0}),c=new us({vertexColors:!0,side:xt}),a=new us({color:"#827768",side:xt}),l=new WeakMap,u=new ft,f=new Ta,d=new rn,h=new $,p=new $,v=new $,m=new $,g=new $;let y=-1/0,x=-1/0,M=null,w=0,_=!0,S,E=0,C=0;s.reflectionMap.value=o.texture;function b(P){const T=P.material;return!T.map||!T.alphaTest?P.geometry.attributes.color?c:a:(l.has(T)||l.set(T,new us({map:T.map,color:T.color,vertexColors:T.vertexColors,side:T.side,alphaTest:T.alphaTest})),l.get(T))}function A(P,T){u.multiplyMatrices(P.projectionMatrix,P.matrixWorldInverse),f.setFromProjectionMatrix(u);const{x:L,y:R,z:I}=P.position;let U=null,N=1/0;for(const B of T){if(!B.waterMesh?.visible||!B.group.visible)continue;const[V,G,q,z]=B.bounds;for(const{box:X,level:Y}of B.waterMesh.userData.waterPlanes){const Z=R-Y;if(Z<.35||Z>H2)continue;const[te,K,se,oe]=X,W=Math.max(V,te),Me=Math.max(G,K),fe=Math.min(q,se),me=Math.min(z,oe);if(W>=fe||Me>=me)continue;const ae=Math.hypot(Math.max(W-L,0,L-fe),Math.max(Me-I,0,I-me));if(ae>nd||(d.min.set(W,Y-.25,Me),d.max.set(fe,Y+.25,me),!f.intersectsBox(d)))continue;const Ie=(fe-W)*(me-Me),be=ae+Z*.16-Math.min(35,Math.sqrt(Ie)*.27)-(M!==null&&Math.abs(Y-M)<.18?14:0);be<N&&(U=Y,N=be)}}return U}function D(P,T,L,R){if(!V2(P,r,T))return!1;const I=n.getRenderTarget(),U=n.shadowMap.needsUpdate,N=n.shadowMap.enabled,B=i.visible,V=[],G=[];o.setSize(R,Math.max(96,Math.round(R/P.aspect)));const{x:q,z}=P.position;for(const X of L){if(!X.group?.visible)continue;const[Y,Z,te,K]=X.bounds,oe=Math.hypot(Math.max(Y-q,0,q-te),Math.max(Z-z,0,z-K))>nd+90?X.group:X.waterMesh;oe?.visible&&(oe.visible=!1,V.push(oe)),X.group.traverseVisible(W=>{if(W.isMesh){if(W.material.opacity<.5){W.visible=!1,V.push(W);return}G.push([W,W.material]),W.material=b(W)}})}i.visible=!1,n.shadowMap.enabled=!1,n.shadowMap.needsUpdate=!1,t.position.copy(r.position);try{n.setRenderTarget(o),n.render(e,r)}finally{n.setRenderTarget(I),t.position.copy(P.position),n.shadowMap.enabled=N,n.shadowMap.needsUpdate=U,i.visible=B;for(const X of V)X.visible=!0;for(const[X,Y]of G)X.material=Y}return s.reflectionMatrix.value.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),s.reflectionHeight.value=T,!0}return{update(P,T,{now:L,frameEstimate:R,paused:I,sceneChanged:U,busy:N=!1}){if(S)return;_=_||U,P.updateMatrixWorld(),P.getWorldDirection(v),(m.distanceToSquared(P.position)>.045||g.dot(v)<.9994)&&(x=L),m.copy(P.position),g.copy(v);const B=A(P,T),V=R>35,G=!I&&!N&&(!V||L-x>550),q=h.distanceTo(P.position),z=p.dot(v),X=B!==null&&M!==null&&Math.abs(B-M)<.18,Y=V?950:180;if(B!==null&&G&&L-y>Y&&(!X||q>.65||z<.9985||_)){try{const se=performance.now(),oe=V?256:R<23?512:384;D(P,B,T,oe)&&(E++,C=Math.max(C,performance.now()-se),h.copy(P.position),p.copy(v),M=B,X||(w=0),_=!1)}catch(se){S=se.message,s.reflectionStrength.value=0;return}y=L}const Z=h.distanceTo(P.position),te=Math.max(0,1-Z/11)*Math.max(0,Math.min(1,(p.dot(v)-.91)/.075));w=B!==null&&M!==null&&Math.abs(B-M)<.18?Math.min(1,w+.34):0,s.reflectionStrength.value=w*te},reset(){M=null,w=0,y=-1/0,_=!0,s.reflectionStrength.value=0,E=0,C=0},stats(){return{active:s.reflectionStrength.value>.02,passes:E,maxMs:C,unavailable:S}}}}function X2(n){const e=n?.split(",");if(e?.length!==6||e.some(c=>!c.trim())||!["base","refined"].includes(e[5]))return null;const[t,i,s,r,o]=e.slice(0,5).map(Number);return![t,i,s,r,o].every(Number.isFinite)||Math.abs(t)>1e7||Math.abs(i)>1e7||s<.35||s>5e3||Math.abs(o)>Math.PI/2?null:{x:t,z:i,height:s,heading:r,pitch:o,comparison:e[5]}}function Qp(n,e,t){const i=new URL(n);return i.search="",i.hash="",i.searchParams.set("at",[e.centerLat,e.centerLon].join(",")),i.searchParams.set("audit",[...[t.x,t.z,t.height].map(s=>s.toFixed(3)),t.heading.toFixed(6),t.pitch.toFixed(6),t.comparison].join(",")),i.href}function q2(n,e){if(!n)return!1;const[t,i]=xr(n.x,n.z,e);return Da(t,La(i))}const $2=[137,80,78,71,13,10,26,10],id=new TextEncoder;function Y2(n){let e=4294967295;for(const t of n){e^=t;for(let i=0;i<8;i++)e=e>>>1^(e&1?3988292384:0)}return(e^4294967295)>>>0}async function j2(n,e){const t=new Uint8Array(await n.arrayBuffer()),i=t.length-12;if(i<8||!$2.every((c,a)=>t[a]===c)||String.fromCharCode(...t.slice(i+4,i+8))!=="IEND")throw new Error("Invalid PNG capture");const s=id.encode("Fieldwork audit\0\0\0\0\0"+JSON.stringify(e)),r=new Uint8Array(s.length+12),o=new DataView(r.buffer);return o.setUint32(0,s.length),r.set(id.encode("iTXt"),4),r.set(s,8),o.setUint32(r.length-4,Y2(r.subarray(4,-4))),new Blob([t.subarray(0,i),r,t.subarray(i)],{type:"image/png"})}const Re=n=>document.getElementById(n),Mr=n=>[...document.querySelectorAll(n)],ya={zachary:{name:"Zachary Playfield",lat:45.0358835,lon:-93.4235244},plymouth:{name:"Plymouth Creek Playfield",lat:45.0228345,lon:-93.4638345},tulsa:{name:"Kendall-Whittier Park",lat:36.1538925,lon:-95.9536921}},yr=new URLSearchParams(location.search),ba=Re("viewport");let em;try{em=OM(Re("scene"))}catch(n){throw Re("gate-title").textContent="WebGL is unavailable",Re("gate-detail").textContent="Enable hardware acceleration or try another browser.",Re("gate-progress").hidden=!0,Re("gate-location").hidden=!0,Re("flight-menu-button").hidden=!0,n}const{renderer:gn,canvas:Dt}=em,tm=Math.min(devicePixelRatio,1.65);let ar=tm;gn.setPixelRatio(ar);gn.outputColorSpace=Tt;gn.toneMapping=md;gn.toneMappingExposure=gi.exposure;gn.shadowMap.enabled=!0;gn.shadowMap.type=Hl;gn.shadowMap.autoUpdate=!1;const $n=new q_;$n.fog=new Kl(Yp,gi.fogNear,965);const Te=new hn(59,1,.22,2550);Te.rotation.order="YXZ";const Fa=D2();$n.add(Fa);let Nl="Loading";i2(gn,$n).then(()=>{Nl="Active",za()}).catch(n=>{Nl=n.message});const Z2=new DM(...gi.hemisphere),Vt=new kM(...gi.sun);Vt.castShadow=!0;Vt.shadow.mapSize.set(1536,1536);Vt.shadow.camera.left=-187;Vt.shadow.camera.right=187;Vt.shadow.camera.top=187;Vt.shadow.camera.bottom=-187;Vt.shadow.camera.near=20;Vt.shadow.camera.far=1600;Object.assign(Vt.shadow,gi.shadow);$n.add(Z2,Vt,Vt.target);const fr=B2(),Yn=U2(),sd=n=>{const e=n.clone();return e.onBeforeCompile=n.onBeforeCompile,e.customProgramCacheKey=n.customProgramCacheKey,e.alphaHash=!0,e},nm=new Yl({color:"#ffc073",side:xt,polygonOffset:!0,polygonOffsetFactor:-1}),pu={...Yn,analysis:nm},Ai=z2(()=>new Worker(new URL(""+new URL("geometry.worker-CWSQcf1J.js",import.meta.url).href,import.meta.url),{type:"module"})),im=new Set(fr.flatMap(n=>[n.canopy,n.canopyMid,n.canopyFar,n.trunk,n.trunkMid,n.trunkFar]));let sm=!0;const K2=performance.now()+1400;let Fl;Pw(fr).catch(()=>kw(fr)).then(n=>{for(const{index:e,tiers:t,treeBounds:i}of n){const s=fr[e];s.qualityTiers=t,s.qualityBounds=s.bounds.clone().union(i);for(const r of t)for(const{geometry:o}of r)im.add(o)}}).finally(()=>{sm=!1});const vs=new Jt;$n.add(vs);const br=A2(),Oa=m2();$n.add(br.group,Oa.group);const mu=W2(gn,$n,Fa,br.group,Yn.water.uniforms),Zs=new $,J2=new $;let gu=null;const Gt=new Set,Bn=Re("world-gate"),Q2=KM(),sn=XM(Dt,()=>Gt.clear()),ss=[],rs=[];let Gr=!1;const xs=new Set,Wi=new Map;let Sa=!1,zi=!1,sa=[];const bn=new Map,In=new Map;let Ol="";const eE={land:[],woods:[]},rm=new ly,tE=new Worker(new URL(""+new URL("data.worker-Dydl0bmx.js",import.meta.url).href,import.meta.url),{type:"module"});let ds=performance.now(),Un,Ba="flyover",jt="refined",nn=0,en=0,to=!1,St=!1,pi=[],rd=0,Qc=0,Ut=!0,Bl=-1/0,ra,zt=17,od=0,ad=0,Ks=930,vu=!1,Ti=null,Ee,xu=0;const cd=n=>n==null?"—":`${(n/1e3).toFixed(2)} s`,nE=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KiB`:`${(n/1048576).toFixed(2)} MiB`,tt=new WM(tE,null,{base:(n,e)=>{if(e.missingTerrain=n.terrain.missing===n.terrain.heights.length,zi=!0,e.missingTerrain&&!n.vectors.sources.length){e.failed=!0,Ee.issues.add("Neither terrain nor mapped features could be loaded for a nearby chunk.");return}ss.push({item:e,data:n,step:0})},aerial:(n,e)=>{if(n.error)e.aerial="unavailable",Ee.issues.add(`NAIP: ${n.error}`);else{if(e.aerial="interpreted",e.inference=n.result,e.terrainWithheld){e.aerialApplied=!0;return}const t=n.result,i=[t.roads.length&&["aerial roads",uE],(t.canopies?.length||t.clearTurf)&&["aerial vegetation",hE],(t.groundFinish||t.substrateFinish)&&["aerial terrain finish",fE],(t.surfaces?.length||t.courtAprons?.length)&&["aerial ground",dE],t.playgrounds?.length&&["aerial playgrounds",xE],(t.parkingIslands?.length||t.parkingMarkings?.length)&&["aerial parking",pE],t.roofRidges?.length&&["aerial roof forms",mE],t.roofFinishes?.length&&["aerial roofs",gE],t.courtFinishes?.length&&["aerial court finishes",vE]].filter(Boolean);i.length?rs.push({item:e,steps:i,index:0}):e.aerialApplied=!0}},crops:({corn:n},e)=>{e.corn=n},bytes:({kind:n,bytes:e})=>{Ee.bytes[n]=(Ee.bytes[n]??0)+e},error:(n,e)=>{if(Ee.issues.add(n?.message??String(n)),e){e.failed=!0,e.missingTerrain=!0,zi=!0;return}St||Ga("failed")},drop:n=>{Wi.delete(n.key),no(n.key),In.delete(n.key),zi=!0,Ai.cancel(n.id),xs.delete(n),n.fadeMaterials?.forEach(e=>e.dispose()),n.group&&(n.group.traverse(e=>{e.geometry&&!im.has(e.geometry)&&e.geometry.dispose(),e.isInstancedMesh&&e.dispose()}),vs.remove(n.group),Ut=!0)}});function Sn(n,e){const t=Wn(...Hn(n,e)),i=Wi.get(t)??bn.get(t)?.terrain;return i?Ve(i,n,e):null}function no(n){const e=bn.get(n);e&&(vs.remove(e.mesh),e.mesh.geometry.dispose(),bn.delete(n))}function iE(n,e){const{key:t,terrain:i,terrainMesh:s}=n,r=bn.get(t)?.terrain;if(no(t),St&&r){const o=s.geometry.attributes.position,c=Zw(r,i,o.array,e);s.frustumCulled=!1,o.setUsage(al),o.needsUpdate=!0,In.set(t,{mesh:s,handoff:c}),Wi.set(t,c.display)}else Wi.set(t,i);zi=!0,!St&&t===pi[0]&&oo(Ba,!0)}function sE(n){const e=In.size>0;for(const[t,{mesh:i,handoff:s}]of In){const r=Wp(s,n);i.geometry.attributes.position.needsUpdate=!0,r&&(i.geometry.boundingSphere=null,i.frustumCulled=!0,Wi.set(t,s.survey),In.delete(t),zi=!0)}return e}function rE(){const n=St?[...tt.wanted.keys()].join("|"):"";if(zi||n!==Ol){Ol=n,zi=!1;const h=[...tt.chunks.values()],p=h.filter(y=>$w(y.terrain)&&y.terrainMesh&&!In.has(y.key)),v=p.map(y=>y.terrain),m=p.map(y=>y.id).sort().join("|");Sa||=v.length>0;const g=new Map;for(const y of h)!y.missingTerrain||!Sa||(y.terrainWithheld=!0,Wi.delete(y.key),y.group?.visible&&(y.group.visible=!1,Ut=!0),g.set(y.key,y.bounds));if(St&&v.length)for(const[y,[x,M]]of tt.wanted)!Wi.has(y)&&!g.has(y)&&g.set(y,ml(x,M));for(const[y,x]of g)Vp(x,v)||g.delete(y);for(const y of bn.keys())g.has(y)||no(y);sa=Array.from(g,([y,x])=>({key:y,bounds:x,signature:m,measured:v})).filter(({key:y})=>bn.get(y)?.signature!==m)}const{x:e,y:t,z:i}=Te.position;let s=-1,r=1/0;for(const[h,{key:p,bounds:[v,m,g,y]}]of sa.entries()){const x=Math.hypot(Math.max(v-e,0,e-g),Math.max(m-i,0,i-y));x>=r||x>200&&!tt.chunks.get(p)?.missingTerrain||(s=h,r=x)}if(s<0)return!1;const[{key:o,bounds:c,measured:a,signature:l}]=sa.splice(s,1),u=Yw(c,a);if(!u)return!1;no(o);const f=wp(u,Yn.terrain,eE,ip(u.side)),d=Math.hypot(r,Math.max(0,t-Ve(u,e,i)));return vl(f,d,.65),vs.add(f),bn.set(o,{terrain:u,mesh:f,signature:l}),!St&&o===pi[0]&&oo(Ba,!0),!0}function za(){Ut=!0}function oo(n,e=!1){Ba=n,to=!1,(e||n==="flyover")&&(Te.position.x=118,Te.position.z=146,nn=.61,en=-.45),n==="flyover"&&(Te.position.y=(Sn(Te.position.x,Te.position.z)??0)+106),n==="overhead"&&(e&&(Te.position.x=0,Te.position.z=0),Te.position.y=(Sn(Te.position.x,Te.position.z)??0)+290,nn=0,en=-Math.PI/2+.001),n==="eye"&&(to=!0,Math.abs(en)>.18&&(en=-.045));for(const t of["flyover","eye","overhead"])Re(t).setAttribute("aria-pressed",String(t===n));za()}const oE={building:["Building your location…","Preparing terrain and aerial detail."],"no-imagery":["Aerial imagery unavailable","Usable NAIP imagery could not be loaded for this starting area. You can open the map-only view."],"no-features":["No reliable aerial detail","NAIP imagery was available, but it did not reveal features we could rebuild confidently. You can open the map-only view."],delayed:["Aerial detail is still loading","You can open the map-only view now. Reconstruction will continue in the background."],failed:["This location could not be built","The starting terrain could not be loaded. Choose another location or try this one again."]};function Ga(n){const e=n.startsWith("flat-")&&tt.chunks.get(pi[0])?.terrainWithheld===!0;if(Bn.dataset.phase===n&&Bn.dataset.estimated===String(e)&&!Bn.hidden)return;Bn.hidden=!1,Bn.dataset.phase=n,Bn.dataset.estimated=String(e);const t=n.startsWith("flat-"),i=t?n.slice(5):n,[s,r]=oE[i]??[];Re("gate-title").textContent=t?"Measured elevation unavailable":s,Re("gate-detail").textContent=t?`The viewer can open with ${e?"incomplete terrain coverage":"flat ground"}. ${i==="ready"?"Aerial reconstruction is available.":r}`:r,Re("gate-progress").hidden=n!=="building",Re("open-map-only").hidden=!t&&!["no-imagery","no-features","delayed"].includes(n),Re("open-map-only").textContent=e?"Continue with estimated ground":t?"Continue on flat ground":"Open map-only view",Dt.inert=!0,n!=="building"&&!sn.opened&&Bn.querySelector("button:not([hidden])")?.focus({preventScroll:!0})}function aE(){const n=tt.chunks.get(pi[0]),e=n?.data?.vectors,t=n?.renderedLandmarks?.find(x=>x.kind==="water_tower"&&x.tankDiameter);if(!t||!e)return;const[i,s]=t.anchor??[(t.box[0]+t.box[2])*.5,(t.box[1]+t.box[3])*.5],r=(e.courtPlans??[]).map(x=>x.center).filter(([x,M])=>Math.hypot(x-i,M-s)<165);if(r.length<2)return;const o=x=>r.reduce((M,w)=>M+w[x],0)/r.length,c=o(0),a=o(1),l=Math.hypot(i-c,s-a);if(l<20)return;const u=(i-c)/l,f=(s-a)/l,d=Math.max(36,Math.min(63,t.tankDiameter*1.78)),h=i+(u+f)*Math.SQRT1_2*d,p=s+(f-u)*Math.SQRT1_2*d,v=Sn(h,p);if(v==null)return;const m=c-u*23,g=a-f*23,y=Math.max(v+46,(Sn(i,s)??v)+t.height+14);Te.position.set(h,y,p),nn=Math.atan2(h-m,p-g),en=Math.min(-.51,Math.atan2((Sn(m,g)??v)-y,Math.hypot(h-m,p-g)))}let Ri=null,li=null;function om(){if(!(St||!tt.chunks.get(pi[0])?.complete)){if(Ri){const{x:n,z:e,height:t,heading:i,pitch:s}=Ri;Te.position.set(n,(Sn(n,e)??0)+t,e),nn=i,en=s,Te.rotation.set(en,nn,0,"YXZ"),Ri=null}else yr.get("view")==="landmark"&&aE();St=!0,Ee.first=performance.now()-ds,Bn.hidden=!0,Dt.inert=!1,sn.opened||Dt.focus({preventScroll:!0}),Ut=!0}}function cE(n){if(St||Bn.dataset.phase==="failed")return;const e=QM(pi.map(t=>tt.chunks.get(t)),n-ds);e==="ready"?om():Ga(e)}Re("open-map-only").addEventListener("click",om);function Ha(n,e="",t=null){Fl=void 0,ra?.abort(),sn.close(),Re("search-status").textContent="",Re("results").hidden=!0,Re("search").querySelector("button").disabled=!1,Re("highlight").checked=!1,Un=BM(n.lat,n.lon,n.name),Ri=q2(t,Un)?t:null,li?.reject(new Error("This location changed before the capture")),li=null,jt=Ri?.comparison??"refined";for(const r of Mr("[data-layer]"))r.setAttribute("aria-pressed",String(r.dataset.layer===jt));Gt.clear(),Ti=null,ss.length=0,rs.length=0,Gr=!1,xs.clear(),ds=performance.now(),St=!1,Ee={first:null,refined:null,bytes:{vector:0,elevation:0,aerial:0},frames:[],longFrames:0,maxFrame:0,popIn:0,issues:new Set,assemblyFrames:0,assemblyTotal:0,assemblyMax:0,assemblyPeak:null,workerBuilds:0,workerMax:0,workerPeak:null,workerFallbacks:0,viewFrames:0,shadowPasses:0},Bl=-1/0,rm.reset(),mu.reset(),br.reset(),Oa.reset(),tt.reset(Un);for(const r of bn.keys())no(r);In.clear(),Ol="",Sa=!1,zi=!1,sa=[],oo("flyover",!0),Ri&&(Te.position.x=Ri.x,Te.position.z=Ri.z);const[i,s]=Hn(Te.position.x,Te.position.z);pi=[Wn(i,s),Wn(i,s-1),Wn(i-1,s)],Re("location").textContent=n.name,Re("coords").textContent=`${n.lat.toFixed(5)}, ${n.lon.toFixed(5).replace("-","−")}`,Ga("building"),Dt.inert=!0,Mr("[data-place]").forEach(r=>r.setAttribute("aria-pressed",String(r.dataset.place===e))),tt.update(Te.position.x,Te.position.z,{priority:pi,now:ds})}function _u(n){return n.visible&&(n.castShadow||n.children.some(_u))}function Hr(n,e){const t=n.meshJob.data;return n.meshJob=null,t.error?(Ee.workerFallbacks++,Ee.issues.add(`Background geometry ${e}: ${t.error}`),null):(Ee.workerBuilds++,t.elapsedMs>Ee.workerMax&&(Ee.workerMax=t.elapsedMs,Ee.workerPeak=e),t)}function Ci(n){const e=du(n.records,pu),t=Object.fromEntries(Object.entries(n.roles??{}).map(([i,s])=>[i,e[s]??null]));return{objects:e,...t}}function am(n,e){return new Map(n.map(([t,i,s])=>[t,{...s,meshes:i.map(r=>e[r])}]))}function cm(n,{terrain:e,features:t}){const i=t.landmarks.filter(r=>r.kind==="playground"||r.profile==="play-equipment"),s=r=>(t[r]??[]).filter(o=>i.some(c=>Ne(o.box,c.box,6+(o.width??0)*.5)));return{kind:n,terrain:e,features:{landmarks:i,roads:s("roads"),buildings:s("buildings"),parking:s("parking"),courts:s("courts"),water:s("water")}}}function lm(n){const e=du(n.records,pu),t=new Map(n.details.map((i,s)=>[i.id,{record:i,mesh:e[s]}]));return{objects:e,playgrounds:t}}function ld(n){const e=ss.findIndex(({item:v,meshJob:m,step:g})=>tt.chunks.get(v.key)!==v||!In.has(v.key)&&(v.terrainWithheld||(!m||m.ready)&&(Wc[g][0]!=="vegetation"||!sm||n>=K2)));if(e===-1)return!1;const t=ss[e],{item:i,data:s}=t;if(tt.chunks.get(i.key)!==i)return ss.splice(e,1),!1;const{terrain:r,vectors:o}=s;if(!i.group){i.missingTerrain&&Sa&&(i.terrainWithheld=!0),i.group=new Jt,i.terrain=r,i.data=s;const v=i.terrainWithheld?null:rm.plan(o.water,r);i.kitInput={terrain:r,terrainDetail:s.terrainDetail,features:o,materials:Yn,models:fr,waterPlan:v},vs.add(i.group),i.group.visible=!i.terrainWithheld;for(const m of[...r.errors,...o.errors])Ee.issues.add(m)}if(i.terrainWithheld)return Ai.cancel(i.id),i.complete=!0,i.baseReadyMs=performance.now()-ds,ss.splice(e,1),"withheld terrain";const[c,a]=Wc[t.step];c==="vegetation"&&(Fl??=fr.map(v=>({...v})),i.kitInput.models=Fl);let l;const u=c==="playgrounds"&&o.landmarks.some(v=>v.kind==="playground"||v.profile==="play-equipment"),f=c==="landmarks"&&o.landmarks.length>0;if(c==="terrain"){if(!t.meshJob){const{naturalGround:m,land:g,woods:y}=o;return t.meshJob=Ai.submit(i.id,{kind:c,terrain:r,terrainDetail:s.terrainDetail,features:s.terrainDetail?{naturalGround:m,land:g,woods:y}:o}),c}const v=Hr(t,c);if(v){l=Ci(v);const m=l.terrainMesh;m.userData.terrainDetail=v.details,m.geometry.setDrawRange(0,v.details.ranges[0].count)}}else if(c==="buildings"&&o.buildings.length){if(!t.meshJob){const{buildings:m,roads:g,courts:y,water:x,parking:M}=o;return t.meshJob=Ai.submit(i.id,{kind:c,terrain:r,features:{buildings:m,roads:g,courts:y,water:x,parking:M}}),c}const v=Hr(t,c);if(v){const{objects:m,roof:g}=Ci(v);l={objects:m,roof:g,windowMeshes:m.filter(y=>y.userData.windowDetail),...v.details}}}else if(c==="recreation"&&o.courtPlans.length){if(!t.meshJob)return t.meshJob=Ai.submit(i.id,{kind:c,terrain:r,features:{courtPlans:o.courtPlans}}),c;const v=Hr(t,c);v&&(l={...Ci(v),...v.details})}else if(c==="surfaces"||c==="transportation"||u||f){if(!t.meshJob){const{parking:m,courts:g,courtPlans:y,water:x,roads:M,crossings:w,buildings:_,landmarks:S}=o,E=i.kitInput.waterPlan,C=c==="surfaces"&&x.length?{buildings:_.map(({outer:A,holes:D,box:P})=>({outer:A,holes:D,box:P})),roads:M.map(({stations:A,points:D,width:P,bridge:T})=>({points:A??D,width:P,bridge:T})),landmarks:S.filter(A=>A.profile==="deck"||["seawall","retaining_wall","breakwater","beach","plaza"].includes(A.kind)),woods:o.woods,land:o.land}:{},b=c==="surfaces"?{features:{parking:m,courts:g,courtPlans:y,water:x,...C},waterPlan:E}:f?{features:{landmarks:S,water:x,roads:M,courts:g,buildings:_},waterPlan:E}:{features:{roads:M,rails:o.rails,crossings:w,buildings:_,water:x,parking:m,courts:g,landmarks:S.filter(A=>A.profile==="deck"||A.profile==="barrier"||["traffic_signals","street_lamp","floodlight"].includes(A.kind))}};return t.meshJob=Ai.submit(i.id,u?cm(c,i.kitInput):{kind:c,terrain:r,...b}),c}const v=Hr(t,c);if(v&&u){const{objects:m,playgrounds:g}=lm(v);l={objects:m,basePlaygrounds:g}}else if(v&&f){const{objects:m}=Ci(v);l=Hp(m,v.details.rendered,v.details.withheld,v.details.utilityContacts)}else if(v&&(l=Ci(v),c==="transportation")){const{streetDetails:m,layouts:g}=v.details;l.streetDetails=m,l.parkingLayouts=am(g,l.objects)}}if(l??=t.iterator??a(i.kitInput),l.next){t.iterator=l;const v=l.next();if(!v.done)return c;t.iterator=null,l=v.value}const{objects:d,...h}=l;if(d.length){const v=c==="playgrounds"?i.landmarkMesh:i.group;v!==i.group&&!v.parent&&i.group.add(v),v.add(...d)}c==="surfaces"&&(i.waterMesh=d.find(v=>v.material===Yn.water),i.shoreBank=d.find(v=>v.userData.shoreBank)?.userData.shoreBank),Object.assign(i,h),h.parkingLayouts&&(i.activeParkingTurf=[...h.parkingLayouts.values()].flatMap(v=>v.turf)),c==="buildings"&&(i.baseBuildings=d),h.streetDetails&&(i.junctionFootprints=h.streetDetails.flatMap(v=>v.footprints??[])),c==="terrain"&&iE(i,n);const p=mt.clamp(26/zt,.6,1);for(const v of h.windowMeshes??[])ru(v,Te.position,p);return h.landmarkMesh&&(h.landmarkMesh.visible=Re("show-landmarks").checked),t.step++,t.step===Wc.length&&(i.complete=!0,i.baseReadyMs=performance.now()-ds,St&&Ee.popIn++,ss.splice(e,1)),i.group.visible&&d.some(_u)&&(Ut=!0),c}function el(n){const e=rs.findIndex(({item:a,meshJob:l})=>a.failed||a.terrainWithheld||tt.chunks.get(a.key)!==a||a.complete&&(!l||l.ready));if(e===-1)return!1;const t=rs[e],{item:i}=t;if(i.failed||tt.chunks.get(i.key)!==i)return rs.splice(e,1),!1;if(i.terrainWithheld)return Ai.cancel(i.id),i.aerialApplied=!0,rs.splice(e,1),"withheld aerial detail";const[s,r]=t.steps[t.index];let o;if(s==="aerial roads"||s==="aerial parking"||s==="aerial playgrounds"||s==="aerial ground"||s==="aerial roof forms"){if(!t.meshJob){const{terrain:a,features:{roads:l,crossings:u,parking:f,landmarks:d,courtPlans:h}}=i.kitInput;let p={kind:s,terrain:a};if(s==="aerial playgrounds"){const v=new Map(Array.from(i.basePlaygrounds,([m,{record:g}])=>[m,{record:g}]));p={...cm(s,i.kitInput),evidence:i.inference.playgrounds,baseline:v}}else if(s==="aerial ground"){const{surfaces:v,courtAprons:m,courtEndScreens:g}=i.inference;p.features={courtPlans:m?.length?h:[],landmarks:d.filter(y=>y.kind==="fence"||y.kind==="playground"),roads:g?.length?l.map(({box:y,stations:x})=>({box:y,stations:x})):[]},p.evidence={surfaces:v,courtAprons:m,courtEndScreens:g}}else if(s==="aerial roof forms"){const{buildings:v,courts:m,water:g,parking:y}=i.kitInput.features;Object.assign(p,{features:{buildings:v,roads:l,courts:m,water:g,parking:y},evidence:i.inference.roofRidges})}else if(s==="aerial parking"){const{buildings:v,water:m,courts:g}=i.kitInput.features;p.features={parking:f,roads:l,buildings:v,water:m,courts:g,landmarks:d.filter(y=>y.kind==="street_lamp"||y.kind==="floodlight")},p.evidence={islands:i.inference.parkingIslands??[],lines:i.inference.parkingMarkings??[]}}else Object.assign(p,{features:{roads:l,crossings:u,parking:f,landmarks:d.filter(v=>v.kind==="traffic_signals")},evidence:i.inference.roads});return t.meshJob=Ai.submit(i.id,p),s}o=Hr(t,s)}const c=r(i,n,o);return t.index++,c&&(i.refinementBuilt=!0,Ee.refined??=performance.now()-ds,Va(i)),t.index===t.steps.length&&(rs.splice(e,1),i.aerialApplied=!0),s}function lE(n){const e=performance.now();let t;if(St)Gr&&(t=el(n),t&&(Gr=!1)),t||(t=ld(n),t?Gr=!0:Gr||(t=el(n)));else{const i=ld(n),s=el(n);t=[i,s].filter(Boolean).join(" + ")}if(t){const i=performance.now()-e;Ee.assemblyFrames++,Ee.assemblyTotal+=i,i>Ee.assemblyMax&&(Ee.assemblyMax=i,Ee.assemblyPeak=t)}for(const i of xs){const s=Math.min(1,(n-i.fadeStart)/360);i.refined.before.material.opacity=1-s,i.refined.after.material.opacity=s,!(s<1)&&um(i)}return!!t}function uE(n,e,t){let i;return t?t.roles&&(i={...Ci(t),changedRoads:t.details}):i=Ew(n.kitInput,n.inference,nm),i?(i.before=G2(n.baseRoad,i.changedRoads),i.before&&n.group.add(i.before),n.group.add(...i.objects),n.refined=i,i.before&&St&&jt==="refined"&&(n.fadeMaterials=[sd(Yn.roads),sd(Yn.roads)],[i.before.material,i.after.material]=n.fadeMaterials,n.fadeStart=e,xs.add(n)),!0):!1}function hE(n){return n.refinedTrees=Aw(n.kitInput,n.inference),n.refinedTrees?(n.group.add(n.refinedTrees),!0):!1}function fE(n){return n.terrainMesh?(n.terrainFinish=Jw(n.terrainMesh,n.inference.groundFinish,n.inference.substrateFinish),!0):!1}function dE(n,e,t){let i;return t?t.records.length&&(i=new Jt,i.add(...du(t.records,pu)),Object.assign(i.userData,t.details)):i=Rw(n.kitInput,n.inference),i?(n.refinedSurfaces=i,n.group.add(i),i.children.some(s=>s.castShadow)&&(Ut=!0),!0):!1}function pE(n,e,t){const{parkingIslands:i=[],parkingMarkings:s=[]}=n.inference,r={islands:i,lines:s},o=t?Ci(t):bw(n.kitInput,r);let c=!1;n.parkingMarkings=s.length;for(const[a,l]of n.parkingLayouts??[])l.hasEvidence=Sp(n.kitInput.features.parking[a],r),c||=l.hasEvidence;return!o.objects.length&&!c?!1:(n.refinedParkingLayouts=t?am(t.details,o.objects):o.layouts,n.refinedParking=new Jt,n.refinedParking.add(...o.objects),n.group.add(n.refinedParking),o.objects.some(_u)&&(Ut=!0),!0)}function mE(n,e,t){if(!t)return!1;const{roofDetails:i,roofSpans:s}=t.details;if(n.observedRoofRidges=[...i.values()].filter(l=>l.ridgeEvidence),!t.records.length)return!1;const{objects:r,roof:o}=Ci(t),c=r.filter(l=>l.userData.windowDetail),a=mt.clamp(26/zt,.6,1);for(const l of c)ru(l,Te.position,a);return n.refinedBuildings={objects:r,roof:o,roofSpans:s,roofDetails:i,windowMeshes:c,buildingContacts:t.details.buildingContacts},n.group.add(...r),!0}function gE(n){const{roof:e,roofSpans:t}=n.refinedBuildings??n;return n.roofFinishes=Jp("roof",e,t,n.inference.roofFinishes),!!n.roofFinishes}function vE(n){return n.courtFinishes=Jp("court",n.courtSurface,n.courtSpans,n.inference.courtFinishes),!!n.courtFinishes}function xE(n,e,t){const i=t?lm(t).playgrounds:Bp(n.kitInput,n.inference.playgrounds,n.basePlaygrounds);if(!i.size)return!1;n.refinedPlaygrounds=i,n.landmarkMesh.parent||n.group.add(n.landmarkMesh);for(const{mesh:s}of i.values())s.visible=!1,n.landmarkMesh.add(s);return!0}function um(n){xs.delete(n),n.fadeMaterials.forEach(e=>e.dispose()),n.fadeMaterials=null,n.refined.before.material=Yn.roads,n.refined.after.material=Yn.roads,Va(n)}function Va(n){const e=jt==="refined";if(Qw(n.terrainFinish,e),td(n.roofFinishes,e),n.refinedBuildings){for(const o of n.baseBuildings)o.visible===e&&o.castShadow&&(Ut=!0),o.visible=!e;for(const o of n.refinedBuildings.objects)o.visible!==e&&o.castShadow&&(Ut=!0),o.visible=e}td(n.courtFinishes,e);for(const[o,{mesh:c}]of n.refinedPlaygrounds??[]){const a=n.basePlaygrounds.get(o)?.mesh,l=c.visible!==e||a?.visible===e;c.visible=e,a&&(a.visible=!e),l&&(Ut=!0)}if(n.refinedParking&&(n.refinedParking.visible=e),n.parkingLayouts){const o=[];for(const a of n.parkingLayouts.values()){const l=!e||!a.hasEvidence;l&&o.push(...a.turf);for(const u of a.meshes)u.castShadow&&u.visible!==l&&(Ut=!0),u.visible=l}if(e)for(const a of n.refinedParkingLayouts?.values()??[])o.push(...a.turf);const c=n.activeParkingTurf;(!c||c.length!==o.length||o.some((a,l)=>a!==c[l]))&&(n.activeParkingTurf=o)}if(n.refinedTrees){const o=n.refinedTrees.visible!==e||n.baseTrees.visible===e;n.baseTrees.visible=!e,n.refinedTrees.visible=e,o&&(Ut=!0)}if(n.refinedSurfaces){const o=e&&Re("show-landmarks").checked;n.refinedSurfaces.visible!==o&&n.refinedSurfaces.children.some(c=>c.castShadow)&&(Ut=!0),n.refinedSurfaces.visible=o}if(!n.refined)return;const{before:t,after:i,highlight:s,street:r}=n.refined;r&&(r.visible=e,n.baseStreet&&(n.baseStreet.visible=!e)),t&&(t.visible=!e||xs.has(n)),i.visible=e,s&&(s.visible=e&&Re("highlight").checked)}function hm(n){const e=(i,s,r)=>{const[o,c]=Hn(i,r),a=[];for(const[l,u]of[Hn(i-.3,r-.3),Hn(i+.3,r+.3),[o,c],Hn(i-.3,r+.3),Hn(i+.3,r-.3)]){const f=tt.chunks.get(Wn(l,u));f&&!a.includes(f)&&a.push(f)}return zw(i,s,r,Sn,a,jt==="refined")},t=Gw(Te.position,n,e);t&&(gu=t)}function _E(n,e,t){const[i,s]=[Te.position.x,Te.position.z];Zs.set(0,0,0),gu=null;const r=sn.handlePad(t,Bn);if(St&&!r&&!sn.opened&&(nn-=t.lookX*2.25*n,en=mt.clamp(en-t.lookY*1.62*n,-1.564,1.4),Zs.set(t.moveX+Number(Gt.has("d")||Gt.has("arrowright"))-Number(Gt.has("a")||Gt.has("arrowleft")),t.vertical+Number(Gt.has(" "))-Number(Gt.has("shift")),t.moveZ+Number(Gt.has("s")||Gt.has("arrowdown"))-Number(Gt.has("w")||Gt.has("arrowup"))),Zs.lengthSq())){const o=Ba==="flyover"&&t.sprint,c=+Re("speed").value*(o?qM:1);Zs.clampLength(0,1).multiplyScalar(c*n).applyAxisAngle(Rt.DEFAULT_UP,nn),Zs.y&&(to=!1),hm(Zs);const[a,l]=xr(Te.position.x,Te.position.z,Un);Da(a,La(l))||(Te.position.x=i,Te.position.z=s)}Te.rotation.set(en,nn,0,"YXZ"),tt.update(Te.position.x,Te.position.z,{vx:(Te.position.x-i)/n,vz:(Te.position.z-s)/n,forwardX:-Math.sin(nn),forwardZ:-Math.cos(nn),priority:St?[]:pi,now:e})}function ME(n,e){if(n!=null){if(to){const t=(n+1.72-Te.position.y)*(1-Math.exp(-e*7.6));Math.abs(t)>.002&&hm(J2.set(0,t,0))}Te.position.y=mt.clamp(Te.position.y,n+1.67,n+850)}}function zl(n){const e=new Map(n.basePlaygrounds);if(jt==="refined")for(const[t,i]of n.refinedPlaygrounds??[])e.set(t,i);return[...n.renderedLandmarks??[],...Array.from(e.values(),t=>t.record)]}function yE(n){const e=new Map,t=new Map;let i=0;for(const s of n){for(const r of zl(s)){const o=r.id&&r.id!=="0"?r.id:r.box.map(Math.round).join(",");e.set(`${r.source}/${r.kind}/${o}`,r)}for(const[r,o]of Object.entries(s.data.vectors.unmodeledLandmarks??{}))t.set(r,(t.get(r)??0)+o);i+=Object.values(s.withheldStreetFixtures??{}).reduce((r,o)=>r+o,0)}return{rendered:e.size,types:Object.fromEntries(Object.entries(Object.groupBy([...e.values()],s=>s.kind)).map(([s,r])=>[s,r.length])),representative:[...e.values()].filter(s=>s.representative).length,withheldStreetFixtures:i,terrainFittedEntrances:[...e.values()].filter(s=>s.terrainFittedEntrance).length,detailedDecks:[...e.values()].filter(s=>s.deckDetails).length,mappedWireFences:[...e.values()].filter(s=>s.fenceFabric==="mapped").length,representativeWireFences:[...e.values()].filter(s=>s.fenceFabric==="representative").length,towerFootprints:[...e.values()].filter(s=>s.replacesBuilding!=null).length,duplicateDockLines:n.reduce((s,r)=>s+(r.data.vectors.duplicateDockLines??0),0),discoveredOnly:Object.fromEntries([...t].sort((s,r)=>r[1]-s[1]))}}function Wa(){const n=[...tt.chunks.values()].filter(a=>a.group),e=n.filter(a=>!a.terrainWithheld),t=tt.chunks.get(tt.focus),i=Object.values(Ee.bytes).reduce((a,l)=>a+l,0),s=Ee.frames.toSorted((a,l)=>a-l),r=n.filter(a=>a.complete).map(a=>iy(a.data.vectors.roads,a.bounds)),o=br.group.visible?br.group.children:[],c=e.flatMap(a=>[...Array.from(a.parkingLayouts?.values()??[]).filter(l=>l.meshes.some(u=>u.visible)),...a.refinedParking?.visible?a.refinedParkingLayouts.values():[]]);return{location:Un.name,coordinates:[Un.centerLat,Un.centerLon],activeChunks:n.length,completedChunks:n.filter(a=>a.complete).length,mapped:Object.fromEntries(["roads","parking","courts","water","woods","trees"].map(a=>[a,n.reduce((l,u)=>l+u.data.vectors[a].length,0)])),elevation:bn.has(tt.focus)?t?.missingTerrain?"estimated terrain continuation":"estimated terrain while loading":In.has(tt.focus)?"terrain resolving to survey":Wi.get(tt.focus)?.elevation??"—",elevationMissing:t?.terrain?.missing,continuationChunks:bn.size,pendingTerrainPreviews:[...bn.keys()].filter(a=>!tt.chunks.get(a)?.missingTerrain).length,terrainHandoffChunks:In.size,withheldTerrainChunks:n.length-e.length,footprintsReturned:n.reduce((a,l)=>a+l.data.vectors.returned,0),footprintsRendered:e.reduce((a,l)=>a+(l.rendered??0)+(l.renderedLandmarks??[]).filter(u=>u.replacesBuilding!=null).length,0),sources:t?.data?.vectors.sources??[],landmarks:yE(e),kits:{markedCrossings:new Set(n.flatMap(a=>(a.streetDetails??[]).filter(l=>l.kind==="marked crossing").map(l=>l.id))).size,pavementJoins:r.reduce((a,l)=>a+l.joins,0),unpaintedJunctions:r.reduce((a,l)=>a+l.junctions,0),roundedJunctions:new Set(e.flatMap(a=>(a.streetDetails??[]).filter(l=>l.kind==="rounded junction").map(l=>l.id))).size,raisedCurbSections:n.reduce((a,l)=>a+(l.streetDetails??[]).filter(u=>u.kind==="raised curb").length,0),corridorRoads:new Set(e.flatMap(a=>(a.streetDetails??[]).filter(l=>l.kind==="corridor paint").map(l=>l.id))).size,surfaceRail:new Set(e.flatMap(a=>(a.streetDetails??[]).filter(l=>l.kind==="rail track").map(l=>l.id))).size,fittedBridges:new Set(e.flatMap(a=>(a.streetDetails??[]).filter(l=>l.kind==="fitted bridge").map(l=>l.id))).size,representativeParkingSegments:c.reduce((a,l)=>a+l.segments,0),imageryAlignedParkingLots:c.filter(a=>a.imageryAligned).length,representativeParkingIslands:c.reduce((a,l)=>a+l.islands,0),representativeParkingLamps:c.reduce((a,l)=>a+l.lamps,0),equippedCourts:n.reduce((a,l)=>a+(l.courtDetails??[]).length,0),gradedCourts:n.reduce((a,l)=>a+(l.courtDetails??[]).filter(u=>u.gradeFitted).length,0),mappedPlayEquipment:n.reduce((a,l)=>a+Array.from(l.basePlaygrounds?.values()??[]).filter(({record:u})=>u.placement==="Mapped equipment point").length,0),sharedWaterBodies:new Set(n.flatMap(a=>[...a.kitInput?.waterPlan?.values()??[]].map(l=>l.key).filter(Boolean))).size,fittedShoreMetres:Math.round(n.reduce((a,l)=>a+(l.shoreBank?.fittedMetres??0),0)),drapedShoreMetres:Math.round(n.reduce((a,l)=>a+(l.shoreBank?.drapedMetres??0),0)),terrainTriangles:n.reduce((a,l)=>a+(l.group.visible&&l.terrainMesh?.geometry.drawRange.count/3||0),0),nearGrassClumps:o.reduce((a,l)=>a+(l.userData.groundCover==="grass"?l.count:0),0),midGrassClumps:o.reduce((a,l)=>a+(l.userData.groundCover==="midGrass"?l.count:0),0),aerialGrassClumps:o.reduce((a,l)=>a+(l.userData.groundCover==="aerialGrass"?l.count:0),0),corn:Oa.info(),cornClassifiedCells:n.reduce((a,l)=>a+(l.corn?.classified??0),0),cornMappedCells:n.reduce((a,l)=>a+(l.corn?.mapped??0),0),representativeCropCells:n.reduce((a,l)=>a+(l.corn?.representative??0),0),nearRoughGrassClumps:o.reduce((a,l)=>a+(l.userData.roughGrass?l.count:0),0),nearUnderstoryPlants:o.reduce((a,l)=>a+(l.userData.groundCover==="understory"?l.count:0),0),nearStones:o.reduce((a,l)=>a+(l.userData.groundCover==="stone"?l.count:0),0),mappedNaturalGround:n.reduce((a,l)=>a+(l.data.vectors.naturalGround?.length??0),0),mappedUnderstoryPlants:o.reduce((a,l)=>a+(l.userData.mappedCount??0),0),detailedFacades:n.reduce((a,l)=>a+(l.detailedFacades??0),0),activeWindowTriangles:n.reduce((a,l)=>a+(l.group.visible?(l.windowMeshes??[]).reduce((u,f)=>u+f.geometry.drawRange.count/3,0):0),0),representativeEntries:n.reduce((a,l)=>a+(l.facadeDetails?[...l.facadeDetails.values()].filter(u=>u.entryPoint).length:0),0),compoundRoofs:n.reduce((a,l)=>a+(l.compoundRoofs??0),0),fittedHipRoofs:n.reduce((a,l)=>a+(l.fittedHipRoofs??0),0),mappedRoofProfiles:n.reduce((a,l)=>a+Array.from(l.roofDetails?.values()??[]).filter(u=>u.profile).length,0),modeledRoofEaves:n.reduce((a,l)=>a+Array.from(l.roofDetails?.values()??[]).filter(u=>u.eaveDepth).length,0),representativeResidentialForms:n.reduce((a,l)=>a+(l.residentialForms?.size??0),0)},courtAprons:e.reduce((a,l)=>a+(l.refinedSurfaces?.userData.courtAprons??0),0),courtEndScreens:e.reduce((a,l)=>a+(l.refinedSurfaces?.userData.courtEndScreens??0),0),parkingMarkings:e.reduce((a,l)=>a+(l.parkingMarkings??0),0),buildingRelease:t?.data?.vectors.buildingRelease,buildingCoverage:Object.fromEntries(["overture","parts","supplemental","merged","replacedParents"].map(a=>[a,n.reduce((l,u)=>l+(u.data.vectors.coverage?.[a]??0),0)])),firstFlyableMs:Ee.first,firstRefinementMs:Ee.refined,sourceBytes:i,bytes:{...Ee.bytes},frameP95Ms:s[Math.floor((s.length-1)*.95)]??null,longFrames:Ee.longFrames,maxFrameMs:Ee.maxFrame,chunkInsertions:Ee.popIn,viewFrames:Ee.viewFrames,shadowPasses:Ee.shadowPasses,assembly:{frames:Ee.assemblyFrames,meanMs:Ee.assemblyFrames?Ee.assemblyTotal/Ee.assemblyFrames:null,maxMs:Ee.assemblyFrames?Ee.assemblyMax:null,peak:Ee.assemblyPeak},backgroundAssembly:{completed:Ee.workerBuilds,maxMs:Ee.workerMax,peak:Ee.workerPeak,fallbacks:Ee.workerFallbacks},waterReflections:mu.stats(),treeDetail:Ly(vs),surfaceScans:qw(),issues:[...Ee.issues],...bE(e)}}function bE(n){const e=n.filter(i=>i.refined).map(i=>i.inference),t=e.reduce((i,s)=>i+s.edited,0);return{refinedRoads:e.reduce((i,s)=>i+s.roads.length,0),refinedPaths:e.reduce((i,s)=>i+s.roads.filter(r=>r.walk).length,0),refinedEdges:t,meanConfidence:t?e.reduce((i,s)=>i+s.edited*s.meanConfidence,0)/t:null,meanEdgeShiftM:t?e.reduce((i,s)=>i+s.edited*s.meanAdjustment,0)/t:null,maxEdgeShiftM:Math.max(0,...e.map(i=>i.maxAdjustment)),aerialInterpreted:n.filter(i=>i.aerial==="interpreted").length,aerialApplied:n.filter(i=>i.aerial==="interpreted"&&i.aerialApplied).length,inferredCanopies:n.reduce((i,s)=>i+(s.refinedTrees?.userData.canopyPlacements??0),0),fittedCrownShapes:n.reduce((i,s)=>i+(s.refinedTrees?.userData.fittedCrownShapes??0),0),observedCrownTones:n.reduce((i,s)=>i+(s.refinedTrees?.userData.observedCrownTones??0),0),clearedRepresentativeTrees:n.reduce((i,s)=>i+(s.refinedTrees?.userData.cleared??0),0),inferredSurfaces:n.reduce((i,s)=>i+(s.refinedSurfaces?s.inference.surfaces.length:0),0),inferredGrassArea:ud(n,"groundFinish",Xp),inferredSubstrateArea:ud(n,"substrateFinish",qp),inferredParkingIslands:n.reduce((i,s)=>i+(s.refinedParking?s.inference.parkingIslands.length:0),0),inferredInfieldPatches:n.reduce((i,s)=>i+(s.refinedSurfaces?s.inference.surfaces.filter(r=>r.role==="ballfield").length:0),0),fittedBallfieldLayouts:n.reduce((i,s)=>i+(s.refinedSurfaces?.userData.ballfieldLayouts??0),0),fittedBallfieldBackstops:n.reduce((i,s)=>i+(s.refinedSurfaces?.userData.ballfieldBackstops??0),0),inferredRoofFinishes:n.reduce((i,s)=>i+(s.roofFinishes?.rendered??0),0),inferredRoofRidges:n.reduce((i,s)=>i+(s.observedRoofRidges?.length??0),0),rebuiltRoofForms:n.reduce((i,s)=>i+(s.observedRoofRidges?.filter(r=>r.ridgeEvidence.changed).length??0),0),inferredCourtFinishes:n.reduce((i,s)=>i+(s.courtFinishes?.rendered??0),0),fittedPlaygrounds:n.reduce((i,s)=>i+(s.refinedPlaygrounds?.size??0),0),aerialUnavailable:n.filter(i=>i.aerial==="unavailable").length}}function ud(n,e,t){return t.map((i,s)=>Dl**2*n.reduce((r,o)=>r+(o.terrainFinish?o.inference[e]?.counts[s]??0:0),0))}function fm(){const n=Wa();Re("refinement").textContent=jt==="base"?"Showing map-based geometry with representative detail. Aerial reconstruction continues.":n.refinedRoads||n.inferredCanopies||n.clearedRepresentativeTrees||n.inferredSurfaces||n.inferredGrassArea.some(Boolean)||n.inferredSubstrateArea.some(Boolean)||n.inferredParkingIslands||n.inferredRoofFinishes||n.inferredCourtFinishes?`${n.refinedRoads-n.refinedPaths} roads and ${n.refinedPaths} paths refined · ${n.inferredCanopies} canopy placements · ${n.clearedRepresentativeTrees} representative trees cleared · ${n.inferredSurfaces} ground patches · ${n.inferredParkingIslands} parking islands · ${n.inferredRoofFinishes} roof and ${n.inferredCourtFinishes} court finishes`:"Checking nearby aerial imagery for pavement and vegetation.",Re("highlight").disabled=jt==="base"||!n.refinedRoads;const e=Sn(Te.position.x,Te.position.z),t=[["Altitude above ground",e==null?"—":`${(Te.position.y-e).toFixed(1)} m`],["Chunks active",n.activeChunks],["Time to flyable",cd(n.firstFlyableMs)],["First image refinement",cd(n.firstRefinementMs)],["Terrain source",n.elevation],["Footprints rendered",`${n.footprintsRendered} / ${n.footprintsReturned}`],["Estimated terrain continuations",n.continuationChunks],["Estimated terrain while awaiting survey",n.pendingTerrainPreviews],["Terrain tiles blending into survey",n.terrainHandoffChunks],["Chunks with scene features withheld for missing elevation",n.withheldTerrainChunks],["Overture release",n.buildingRelease??"—"],["Buildings from Overture",n.buildingCoverage.overture],["Mapped building parts",n.buildingCoverage.parts],["Additional OpenFreeMap buildings",n.buildingCoverage.supplemental],["Mapped landmarks rendered",n.landmarks.rendered],["Building footprints rendered as water towers",n.landmarks.towerFootprints],["Marked crossings",n.kits.markedCrossings],["Raised curb sections",n.kits.raisedCurbSections],["Matched pavement joins",n.kits.pavementJoins],["Rounded junctions",n.kits.roundedJunctions],["Roads with representative lane paint",n.kits.corridorRoads],["Mapped surface rail alignments rendered",n.kits.surfaceRail],["Mapped bridge spans fitted",n.kits.fittedBridges],["Citygen parking stripes",n.kits.representativeParkingSegments],["Image-aligned Citygen layouts",n.kits.imageryAlignedParkingLots],["Parking paint observations used for fitting",n.parkingMarkings],["Representative parking islands",n.kits.representativeParkingIslands],["Representative parking lamps",n.kits.representativeParkingLamps],["Junctions with centerline clearance",n.kits.unpaintedJunctions],["Courts with representative detail",n.kits.equippedCourts],["Court pads fitted to terrain",n.kits.gradedCourts],["Equipment at mapped playground points",n.kits.mappedPlayEquipment],["Buildings with representative window geometry",n.kits.detailedFacades],["Window triangles in visible chunks",n.kits.activeWindowTriangles],["Representative entries fitted to street and terrain",n.kits.representativeEntries],["Irregular footprints with fitted hip roofs",n.kits.fittedHipRoofs],["Additional roof profiles built from mapped shapes",n.kits.mappedRoofProfiles],["Pitched roofs with representative eaves",n.kits.modeledRoofEaves],["Representative house forms guided by nearby map features",n.kits.representativeResidentialForms],["Terrain triangles",n.kits.terrainTriangles],["Close-range trees",n.treeDetail.trees[0]],["Tree triangles selected",n.treeDetail.triangles.reduce((r,o)=>r+o,0)],["Representative tree forms guided by mapped foliage type",n.treeDetail.mappedLeafType],["Trees using mapped height or crown width",n.treeDetail.mappedTreeDimensions],["Near-range grass clumps",n.kits.nearGrassClumps],["Mid-range grass clumps",n.kits.midGrassClumps],["Drone-height grass clumps",n.kits.aerialGrassClumps],["Near corn stalks",n.kits.corn.stalks],["Corn cells classified by USDA Cropland Data Layer",n.kits.cornClassifiedCells],["Corn cells supported by mapped crop tags",n.kits.cornMappedCells],["Representative corn in farmland with NAIP vegetation evidence",n.kits.representativeCropCells],["Near-range coarse grass clumps",n.kits.nearRoughGrassClumps],["Representative plants within mapped woodland or scrub",n.kits.mappedUnderstoryPlants],["Representative plants guided by NAIP canopy",n.kits.nearUnderstoryPlants-n.kits.mappedUnderstoryPlants],["Mapped natural ground records in active chunks",n.kits.mappedNaturalGround],["Near-range representative stones",n.kits.nearStones],["Standing water bodies sharing a terrain estimate",n.kits.sharedWaterBodies],["Shoreline fitted to water level, metres",n.kits.fittedShoreMetres],["Shoreline following measured ground, metres",n.kits.drapedShoreMetres],["Rendered water reflection passes",n.waterReflections.passes],["Original HDR sky loaded",Fa.material.uniforms.skyReady.value?"Yes":"Fallback"],["Quality Kit lighting and reflections",Nl],["Dock entrances fitted to terrain",n.landmarks.terrainFittedEntrances],["Mapped decks with modeled construction",n.landmarks.detailedDecks],["Mapped wire fences",n.landmarks.mappedWireFences],["Mapped sports fences with representative wire",n.landmarks.representativeWireFences],["Duplicate pier and dock lines removed",n.landmarks.duplicateDockLines],["Landmarks with estimated appearance",n.landmarks.representative],["Street fixtures without clear placement",n.landmarks.withheldStreetFixtures],["Paved alignments refined",n.refinedRoads],["Paved paths refined",n.refinedPaths],["Canopy placements",n.inferredCanopies],["Representative trees cleared on open turf",n.clearedRepresentativeTrees],["Canopy shapes fitted from NAIP",n.fittedCrownShapes],["Canopy tones guided by NAIP",n.observedCrownTones],["Recreation surfaces classified from NAIP",n.inferredSurfaces],...Xp.map((r,o)=>["NAIP "+r+" evidence, m²",n.inferredGrassArea[o]]),...qp.map((r,o)=>["NAIP "+r+" appearance evidence, m²",n.inferredSubstrateArea[o]]),["Parking islands inferred from NAIP",n.inferredParkingIslands],["Ballfields with soil geometry inferred from NAIP",n.inferredInfieldPatches],["Representative diamonds fitted to map and NAIP evidence",n.fittedBallfieldLayouts],["Representative backstops fitted behind supported diamonds",n.fittedBallfieldBackstops],["Representative court end fences supported by NAIP lines",n.courtEndScreens],["Representative roof finishes guided by NAIP",n.inferredRoofFinishes],["Roof ridge directions supported by NAIP",n.inferredRoofRidges],["Roof forms rebuilt using the supported direction",n.rebuiltRoofForms],["Court finish colors guided by NAIP",n.inferredCourtFinishes],["Representative playground placements guided by NAIP",n.fittedPlaygrounds],["NAIP crops analyzed",n.aerialInterpreted],["Data received",nE(n.sourceBytes)],["Frame time p95",n.frameP95Ms==null?"—":`${n.frameP95Ms.toFixed(1)} ms`],["Frames > 50 ms",n.longFrames],["Chunk insertions",n.chunkInsertions]];Re("stats").replaceChildren(...t.flatMap(([r,o])=>{const c=document.createElement("dt"),a=document.createElement("dd");return c.textContent=r,a.textContent=o,[c,a]}));const i=r=>Object.entries(r).map(([o,c])=>`${o.replaceAll("_"," ")} (${c})`);Re("landmark-types").textContent=i(n.landmarks.types).join(" · ")||"No additional landmarks rendered nearby.";const s=i(n.landmarks.discoveredOnly).slice(0,8);Re("landmark-pending").textContent=s.length?`Mapped observations without models include ${s.join(", ")}.`:"",Re("source-issues").textContent=n.issues.slice(0,3).join(" · ")}function Mu(){const{clientWidth:n,clientHeight:e}=ba;!n||!e||(gn.setSize(n,e,!1),Te.aspect=n/e,Te.updateProjectionMatrix())}new ResizeObserver(Mu).observe(ba);Mu();let hd=1/0,fd=1/0,dd=1/0;function SE(n,e){Xw(zt);const t=mt.clamp(26/zt,.6,1),i=mt.clamp((650+e*2.15)*t,490,1430);Ks=mt.lerp(Ks,i,.24),$n.fog.far=Ks+55,$n.fog.near=Math.min(Ks*.52,gi.fogNear+110+e*1.4);const{x:s,z:r}=Te.position,o=Ks+85;for(const{mesh:u,terrain:{bounds:[f,d,h,p]}}of bn.values()){const v=Math.max(f-s,0,s-h),m=Math.max(d-r,0,r-p);u.visible=v*v+m*m<=o*o,u.visible&&vl(u,Math.hypot(v,m,e),.65*t)}for(const u of tt.chunks.values()){const[f,d,h,p]=u.bounds,v=Math.max(f-s,0,s-h),m=Math.max(d-r,0,r-p),g=v*v+m*m<=o*o;if(!u.group)continue;const y=g&&!u.terrainWithheld;if(u.terrainMesh&&y&&vl(u.terrainMesh,Math.hypot(v,m,e),t),y){const x=jt==="refined"&&u.refinedBuildings||u;for(const M of x.windowMeshes??[])ru(M,Te.position,t)&&(Ut=!0)}u.group.visible!==y&&(u.group.visible=y,Ut=!0)}Py(vs,Te.position,80*t,.82,Ks+25)&&(Ut=!0);const c=zt>46?1024:zt<23?2048:zt<29?1536:Vt.shadow.mapSize.x;if(c!==Vt.shadow.mapSize.x&&(Vt.shadow.map?.dispose(),Vt.shadow.map=null,Vt.shadow.mapSize.set(c,c),Ut=!0),n-ad<2600||!St||sn.opened)return;ad=n;const a=zt>64?-.25:zt>29?-.14:zt<16?.12:0,l=mt.clamp(ar+a,.55,tm);Math.abs(l-ar)<.03||(ar=l,gn.setPixelRatio(ar),Mu())}function dm(n){if(vu)return;const e=Qc?n-Qc:17,t=Math.max(.001,Math.min(e/1e3,.06));Qc=n;const i=Q2.read();ba.dataset.controller!==String(i.connected)&&(ba.dataset.controller=String(i.connected)),St&&!sn.opened&&!document.hidden&&(zt=mt.lerp(zt,Math.min(e,90),.08),Ee.frames.push(e),Ee.frames.length>800&&Ee.frames.shift(),e>50&&Ee.longFrames++,Ee.maxFrame=Math.max(Ee.maxFrame,e)),_E(t,n,i);const s=sE(n),r=lE(n),o=rE();if(cE(n),St){const{x:c,z:a}=Te.position,l=Sn(c,a);ME(l,t);const u=l??0;br.update(c,a,Te.position.y-u,n,(m,g)=>{const y=tt.chunks.get(Wn(...Hn(m,g)));return y?.terrainWithheld||In.has(y?.key)?void 0:y},jt==="refined",zt),Oa.update(c,a,Te.position.y-u,n,jt==="refined"?[...tt.chunks.values()]:[],([m,g,y,x])=>{const M=new Set;for(const w of[m,y-1e-4])for(const _ of[g,x-1e-4]){const S=tt.chunks.get(Wn(...Hn(w,_)));S?.corn&&M.add(S)}return M},zt),n-od>220&&(SE(n,Te.position.y-u),od=n),Fa.position.copy(Te.position),Yn.time.value=n/1e3;const f=Math.hypot(c-hd,a-fd)>(Te.position.y-u>25?12:5)||Math.abs(u-dd)>6,d=zt>58?1100:zt>33?zt*6:0,h=n-Bl,p=r||o||s,v=(Ut||f)&&h>=d&&(!p||h>=Math.max(1300,d*2));v&&(s2(Vt,c,u,a,Te.position.y-u),hd=c,fd=a,dd=u),mu.update(Te,[...tt.chunks.values()],{now:n,frameEstimate:zt,paused:sn.opened||document.hidden,sceneChanged:p||v,busy:p||v}),v&&(gn.shadowMap.needsUpdate=!0,Bl=n,Ut=!1,Ee.shadowPasses++),gn.render($n,Te),Ee.viewFrames++,li&&wE()}sn.opened&&!Re("panel-diagnostics").hidden&&n-rd>400&&(fm(),rd=n),xu=requestAnimationFrame(dm)}function pm(){const{x:n,y:e,z:t}=Te.position;return{x:n,z:t,height:e-(Sn(n,t)??0),heading:nn,pitch:en,comparison:jt}}function mm(){return!St||vu?Promise.reject(new Error("Open a location before capturing")):li?Promise.reject(new Error("A capture is already running")):new Promise((n,e)=>{li={resolve:n,reject:e},setTimeout(()=>{li?.reject===e&&(li=null,e(new Error("The renderer did not return a frame")))},6500)})}function wE(){const{resolve:n,reject:e}=li;li=null;try{const t=pm(),i=Wa(),s=document.createElement("canvas");s.width=Dt.width,s.height=Dt.height+52;const r=s.getContext("2d");r.drawImage(Dt,0,0),r.fillStyle="#141b20",r.fillRect(0,Dt.height,s.width,52),r.fillStyle="#f1f6f4",r.font="14px system-ui, sans-serif";const[o,c]=xr(t.x,t.z,Un);r.fillText(`Fieldwork 3D   ${o.toFixed(6)}, ${La(c).toFixed(6)}   ${t.height.toFixed(1)} m AGL   ${t.comparison}`,12,Dt.height+20,s.width-24);const{nearGrassClumps:a,midGrassClumps:l,aerialGrassClumps:u,representativeParkingSegments:f,imageryAlignedParkingLots:d}=i.kits;r.fillText(`Grass clumps ${a} near / ${l} mid / ${u} aerial   ·   Citygen stripes ${f}   ·   ${d} image-aligned lots`,12,Dt.height+40,s.width-24);const h={timestamp:new Date().toISOString(),replay:Qp(location.href,Un,t),pose:t,frame:{width:Dt.width,height:Dt.height,fov:Te.fov,pixelRatio:ar},bundle:[...document.scripts].map(p=>p.src).find(p=>p.includes("/assets/index-"))??null,stats:i};s.toBlob(p=>p?j2(p,h).then(n,e):e(new Error("The rendered image could not be saved")),"image/png")}catch(t){e(t)}}Dt.addEventListener("pointerdown",n=>{n.button!==0||!St||sn.opened||(Dt.focus({preventScroll:!0}),Dt.setPointerCapture(n.pointerId),Ti={id:n.pointerId,x:n.clientX,y:n.clientY})});Dt.addEventListener("pointermove",n=>{Ti?.id===n.pointerId&&(nn-=(n.clientX-Ti.x)*.004,en=mt.clamp(en-(n.clientY-Ti.y)*.004,-1.564,1.4),Ti.x=n.clientX,Ti.y=n.clientY)});Dt.addEventListener("lostpointercapture",()=>{Ti=null});Dt.addEventListener("fieldworkgraphicslost",()=>{vu=!0,cancelAnimationFrame(xu),Ga("failed"),Re("gate-title").textContent="Graphics context lost",Re("gate-detail").textContent="Reload the viewer to restore flight.",Re("gate-location").hidden=!0});const EE=new Set(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," ","shift"]);window.addEventListener("keydown",n=>{const e=n.key.toLowerCase();if(e==="escape"&&!n.repeat){n.preventDefault(),sn.toggle();return}!St||sn.opened||n.target.closest?.("input,textarea,[contenteditable]")||e===" "&&n.target.closest?.("button,summary")||(EE.has(e)&&!n.metaKey&&!n.ctrlKey&&!n.altKey&&(n.preventDefault(),Gt.add(e)),!n.repeat&&e==="e"&&!n.metaKey&&!n.ctrlKey&&!n.altKey&&oo("eye"))});window.addEventListener("keyup",n=>Gt.delete(n.key.toLowerCase()));window.addEventListener("blur",()=>Gt.clear());for(const n of Mr("[data-move]"))n.addEventListener("pointerdown",e=>{n.setPointerCapture(e.pointerId),Gt.add(n.dataset.move)}),n.addEventListener("lostpointercapture",()=>Gt.delete(n.dataset.move));for(const n of["flyover","eye","overhead"])Re(n).onclick=()=>{oo(n),sn.close()};Re("speed").oninput=()=>{Re("speed-label").textContent=`${Re("speed").value} m/s`};let Vr;const tl=Re("pin-panel"),Qs=Re("show-pin-map");Qs.onclick=async()=>{if(!tl.hidden){Vr?.close(),Qs.setAttribute("aria-expanded","false");return}Qs.disabled=!0;try{if(!Vr){const{createPinMap:t}=await _m(async()=>{const{createPinMap:i}=await import("./pin-map-CFwsTnb8.js");return{createPinMap:i}},[],import.meta.url);Vr=t(tl,i=>{Ha(i),yu(i)})}if(!sn.opened||Re("panel-location").hidden)return;const[n,e]=xr(Te.position.x,Te.position.z,Un);Vr.open(n,e),Qs.setAttribute("aria-expanded","true"),tl.querySelector("canvas").focus()}catch{Re("search-status").textContent="The pin map could not open. You can enter an address or coordinates."}finally{Qs.disabled=!1}};Re("menu").addEventListener("close",()=>{Vr?.close(),Qs.setAttribute("aria-expanded","false")});const AE=n=>`${n.lat.toFixed(6)},${n.lon.toFixed(6)}`;function yu(n,e){const t=new URL(location.href);e?(t.searchParams.set("site",e),t.searchParams.delete("at")):(t.searchParams.set("at",AE(n)),t.searchParams.delete("site")),history.replaceState(null,"",t)}for(const n of Mr("[data-place]"))n.onclick=()=>{Ha(ya[n.dataset.place],n.dataset.place),yu(ya[n.dataset.place],n.dataset.place)};for(const n of Mr("[data-layer]"))n.onclick=()=>{jt=n.dataset.layer;for(const e of Mr("[data-layer]"))e.setAttribute("aria-pressed",String(e.dataset.layer===jt));for(const e of xs)um(e);for(const e of tt.chunks.values())Va(e);fm()};Re("show-landmarks").onchange=()=>{for(const n of tt.chunks.values())n.landmarkMesh&&(n.landmarkMesh.visible=Re("show-landmarks").checked),n.refinedSurfaces&&(n.refinedSurfaces.visible=jt==="refined"&&Re("show-landmarks").checked);za()};Re("highlight").onchange=()=>{for(const n of tt.chunks.values())Va(n)};Re("copy-stats").onclick=async()=>{const n=Re("copy-stats");try{await navigator.clipboard.writeText(JSON.stringify(Wa(),null,2)),n.textContent="Copied"}catch{n.textContent="Clipboard unavailable"}setTimeout(()=>{n.textContent="Copy diagnostics"},1400)};Re("capture-audit").onclick=async()=>{const n=Re("capture-audit");n.disabled=!0;try{const e=await mm(),t=URL.createObjectURL(e),i=document.createElement("a");i.href=t,i.download="fieldwork-audit-"+Date.now()+".png",i.click(),setTimeout(()=>URL.revokeObjectURL(t),3e4),n.textContent="Audit saved"}catch(e){n.textContent=e.message}n.disabled=!1,setTimeout(()=>{n.textContent="Save visual audit"},2200)};Re("copy-view").onclick=async()=>{const n=Re("copy-view");try{if(!St)throw new Error("Open a location first");await navigator.clipboard.writeText(Qp(location.href,Un,pm())),n.textContent="View link copied"}catch(e){n.textContent=e.message}setTimeout(()=>{n.textContent="Copy view link"},2200)};Re("search").addEventListener("submit",async n=>{n.preventDefault();const e=Re("query").value.trim();if(!e)return;ra?.abort();const t=new AbortController;ra=t;const i=n.currentTarget.querySelector("button");i.disabled=!0,Re("results").hidden=!0,Re("search-status").textContent="Searching…";try{const s=await GM(e,t.signal);if(t.signal.aborted)return;const r=c=>{Ha(c),yu(c)};if(s.length===1&&!s[0].approximate){r(s[0]);return}Re("search-status").textContent=s[0]?.approximate?"Choose an approximate match or enter coordinates.":s.length?"Select a result":"No U.S. result. Try coordinates or include the city and state.";const o=Re("results");o.replaceChildren(...s.map(c=>{const a=document.createElement("button");return a.type="button",a.textContent=c.name,a.onclick=()=>r(c),a})),o.hidden=!s.length}catch(s){t.signal.aborted||(Re("search-status").textContent=s.message)}finally{ra===t&&(i.disabled=!1)}});const Js=yr.get("at")?.split(",").map(Number),pd=Object.hasOwn(ya,yr.get("site"))?yr.get("site"):"plymouth";Ha(Js?.length===2&&Da(...Js)?{lat:Js[0],lon:Js[1],name:Js.join(", ")}:ya[pd],Js?"":pd,X2(yr.get("audit")));xu=requestAnimationFrame(dm);yr.has("qa")&&(window.fieldworkQA={snapshot:Wa,captureAudit:mm,pose:({x:n,z:e,agl:t,heading:i,pitch:s})=>{Te.position.set(n,(Sn(n,e)??0)+t,e),nn=-i*Math.PI/180,en=s*Math.PI/180,to=!1,za()},hud:n=>{Re("flight-menu-button").hidden=n},camera:()=>({x:Te.position.x,z:Te.position.z,y:Te.position.y,yaw:nn,pitch:en}),height:Sn,lastFlightContact:()=>gu,chunks:()=>[...tt.chunks.values()].map(({key:n,complete:e,aerialApplied:t,prefetch:i})=>({key:n,complete:!!e,aerialApplied:!!t,prefetch:!!i})),landmarks:()=>[...tt.chunks.values()].flatMap(zl),construction:()=>[...tt.chunks.values()].flatMap(n=>[...n.streetDetails??[],...n.courtDetails??[],...zl(n),...(jt==="refined"?n.refinedBuildings?.roofDetails:n.roofDetails)?.values()??n.roofDetails?.values()??[]]),surfacePatches:()=>[...tt.chunks.values()].flatMap(n=>n.refinedSurfaces?n.inference.surfaces:[]),nearbyBuildings:(n=60)=>[...tt.chunks.values()].flatMap(e=>(e.renderedFootprints??[]).filter(t=>{const[i,s,r,o]=t.box;return Math.hypot(Math.max(i,0,-r),Math.max(s,0,-o))<=n}).map(t=>({id:t.id,source:t.source,part:t.part,box:t.box,roofShape:t.roofShape,representativeForm:e.residentialForms?.get(t.id)}))),motionStatsReset:()=>{Ee.frames.length=0,Ee.longFrames=0,Ee.maxFrame=0,Ee.popIn=0,Ee.assemblyFrames=0,Ee.assemblyTotal=0,Ee.assemblyMax=0,Ee.assemblyPeak=null,Ee.workerBuilds=0,Ee.workerMax=0,Ee.workerPeak=null,Ee.workerFallbacks=0,Ee.viewFrames=0,Ee.shadowPasses=0},edits:()=>[...tt.chunks.values()].flatMap(n=>n.refined?n.inference.roads.flatMap(({id:e,records:t})=>{const i=n.data.vectors.roads.find(s=>s.id===e);return t.map(([s,r,o,c,a])=>({point:i.stations[s],next:i.stations[s+1],name:i.name,kind:i.kind,edgeConfidence:[c,a],shift:Math.max(Math.abs(r-i.width*.5),Math.abs(o-i.width*.5))}))}):[])});export{La as a,We as c,RE as d,kt as e,PE as g,et as i,TE as l,LE as n,Ne as o,DE as p,CE as t,Da as w};
