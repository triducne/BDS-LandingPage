const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync('js/home-contact-jump.js','utf8');
function setup({deep=false,menu=false}={}) {
    const listeners={}, timers=[], frames=[], calls=[];
    const nav={getBoundingClientRect:()=>({bottom:70}),querySelector:s=>s.includes('collapse')&&menu?menuNode:s.includes('toggler')?toggler:null};
    const menuNode={classList:{remove:()=>calls.push('menu-closed')},addEventListener:()=>{},removeEventListener:()=>{}};
    const toggler={setAttribute:()=>calls.push('aria')};
    const heading={hasAttribute:()=>false,focus:()=>calls.push('heading-focus')};
    const contact={querySelector:()=>heading,contains:()=>false,getBoundingClientRect:()=>({top:1300})};
    const search={blur(){calls.push('blur-search');document.activeElement=null}};
    const document={readyState:'complete',activeElement:search,getElementById:id=>id==='contact'?contact:search,querySelector:()=>nav,
      addEventListener:(n,fn)=>(listeners[n]??=[]).push(fn),removeEventListener:(n,fn)=>{listeners[n]=(listeners[n]||[]).filter(x=>x!==fn)}};
    const viewport={addEventListener:()=>calls.push('viewport-watch'),removeEventListener:()=>{}};
    const window={visualViewport:viewport,scrollY:100,scrollTo:o=>calls.push(o.top),addEventListener:()=>{}};
    const location=new URL('https://triducrealty.com/'+(deep?'?du-an=arcadia-at-lavila#contact':''));
    vm.runInNewContext(code,{window,document,location,URL,getComputedStyle:()=>({visibility:'visible',display:'block'}),requestAnimationFrame:cb=>{frames.push(cb);return frames.length},cancelAnimationFrame:()=>{},setTimeout:cb=>{timers.push(cb);return timers.length},clearTimeout:()=>{}});
    const flush=()=>{while(frames.length)frames.shift()();while(timers.length)timers.shift()()};
    const tap=(href,opts={})=>{const link={href,target:'',hasAttribute:()=>false,closest:()=>menu?nav:null,blur:()=>calls.push('blur-link')};const event={target:{closest:()=>link},button:0,detail:1,pointerType:'touch',preventDefault(){this.defaultPrevented=true},...opts};for(const fn of [...(listeners.pointerdown||[])])fn(event);for(const fn of [...(listeners.click||[])])fn(event);flush();return event};
    return {calls,tap,flush,document,location};
}
let x=setup();assert(x.tap('#contact').defaultPrevented);assert(x.calls.includes('blur-search'));assert(x.calls.includes(1318));assert(x.calls.includes('viewport-watch'));
x=setup();assert(x.tap('/#contact').defaultPrevented);assert(x.calls.includes(1318));
x=setup({menu:true});assert(x.tap('/#contact').defaultPrevented);assert(x.calls.includes('menu-closed'));assert(x.calls.includes(1318));
x=setup();assert(x.tap('#contact',{detail:0,pointerType:undefined}).defaultPrevented);assert(x.calls.includes('heading-focus'));
x=setup();assert(!x.tap('https://another.example/#contact').defaultPrevented);assert(!x.tap('/#projects').defaultPrevented);assert(!x.tap('#contact',{ctrlKey:true}).defaultPrevented);assert(!x.tap('/?du-an=other#contact').defaultPrevented);
x=setup({deep:true});x.flush();assert(x.calls.includes(1318));assert.equal(x.location.hash,'#contact');assert.equal(x.location.search,'?du-an=arcadia-at-lavila');
console.log('PASS: result link, hero/nav link, mobile menu, keyboard activation, unrelated/modified clicks, and direct project-prefilled contact URL');
