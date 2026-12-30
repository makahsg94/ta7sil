import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await b.newPage({ viewport:{width:1500,height:1000} })
await p.goto('https://ta7sil-v2.pages.dev/mockups/?m=1&w=1440&v='+Date.now(), {waitUntil:'networkidle'})
await p.waitForTimeout(400)
const r = await p.evaluate(()=>{
  const f=document.getElementById('frame'), st=document.querySelector('.stage')
  const fb=f.getBoundingClientRect(), sb=st.getBoundingClientRect()
  return {vw:innerWidth, scrollW:document.documentElement.scrollWidth, bodyW:document.body.scrollWidth,
    frame:{x:fb.x,w:fb.width,h:fb.height}, stage:{x:sb.x,w:sb.width}, cls:f.className,
    fw:getComputedStyle(f).width, img:[...document.images].map(i=>[i.src.split('/').pop(),i.naturalWidth])}
})
console.log(JSON.stringify(r,null,1))
await b.close()
