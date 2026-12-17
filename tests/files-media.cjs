const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../files.js'),'utf8'),code=src.slice(src.indexOf('function zoomPhoto('),src.indexOf('function nativeVideo('));
class Element{constructor(){this.children=[];this.handlers={};this.style={};this.clientWidth=280;this.clientHeight=400}append(...s){this.children.push(...s)}replaceChildren(...s){this.children=s}setAttribute(){}addEventListener(e,fn){this.handlers[e]=fn}setPointerCapture(){}getBoundingClientRect(){return {left:0,top:0,width:300,height:500}}}
const body=new Element(),document={createElement:()=>new Element()},button=(label,fn)=>{const b=new Element();b.textContent=label;b.onclick=fn;return b};let now=1000;
const ctx={document,Image:Element,button,text:(e,v)=>e.textContent=v,$:()=>body,viewGen:1,verror(){throw Error('preview error')},Date:{now:()=>now},Math,Map};
vm.runInNewContext(code+'\nzoomPhoto("blob:test","photo",1)',ctx);
const stage=body.children[0],img=stage.children[0],badge=stage.children[1];
function ev(type,id,x,y){stage.handlers[type]({target:stage,pointerId:id,clientX:x,clientY:y,pointerType:'touch',preventDefault(){}})}
ev('pointerdown',1,100,200);ev('pointerdown',2,200,200);ev('pointermove',2,300,200);assert.equal(badge.textContent,'2×');assert(img.style.transform.includes('scale(2)'));ev('pointerup',2,300,200);ev('pointerup',1,100,200);badge.onclick();assert.equal(badge.textContent,'1×');now+=100;ev('pointerdown',1,150,240);now+=60;ev('pointerup',1,150,240);now+=80;ev('pointerdown',1,150,240);now+=60;ev('pointerup',1,150,240);assert.equal(badge.textContent,'2.5×');badge.onclick();assert.equal(badge.textContent,'1×');console.log('OK: pinch 2×, double tap 2.5×, reset');
