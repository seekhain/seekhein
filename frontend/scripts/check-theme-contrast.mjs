import fs from 'node:fs'
const path = new URL('../src/index.css', import.meta.url)
let css = fs.readFileSync(path, 'utf8')
const luminance = hex => {
  const v = hex.slice(1).match(/../g).map(x => parseInt(x,16)/255).map(x => x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4)
  return v[0]*.2126+v[1]*.7152+v[2]*.0722
}
const contrast = (a,b) => { const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05) }
const rows=[], changes=[]
css=css.replace(/\[data-theme="([\w-]+)"\](\.dark)? \{([^}]+)\}/g,(block,name,dark,body)=>{
 const vars=Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map(m=>[m[1],m[2]]))
 const pairs=[['foreground','background'],['muted-foreground','card'],['primary-foreground','primary'],['info','background']]
 for(const [fg,bg] of pairs) {
  if(contrast(vars[fg],vars[bg])>=4.5)continue
  if(!process.argv.includes('--fix'))throw Error(`${name} ${dark?'dark':'light'} ${fg} fails AA`)
  const original=vars[fg], target=luminance(vars[bg])<.18?250:12
  for(let step=1;step<=100;step++) {
   const color='#'+original.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)+(target-parseInt(x,16))*step/100).toString(16).padStart(2,'0')).join('')
   if(contrast(color,vars[bg])>=4.5){vars[fg]=color;break}
  }
  changes.push(`| ${name} | ${dark?'dark':'light'} | ${fg} | ${original} | ${vars[fg]} |`)
  block=block.replace(`--${fg}: ${original};`,`--${fg}: ${vars[fg]};`)
  if(fg==='primary-foreground')block=block.replace(/--sidebar-primary-foreground: #[\da-f]+;/i,`--sidebar-primary-foreground: ${vars[fg]};`)
 }
 rows.push(`| ${name} | ${dark?'dark':'light'} | ${pairs.map(([a,b])=>contrast(vars[a],vars[b]).toFixed(2)+':1').join(' | ')} |`)
 return block
})
if(process.argv.includes('--fix'))fs.writeFileSync(path,css)
console.log('| Theme | Mode | Body/background | Muted/card | Button | Info/background |\n|---|---|---|---|---|---|\n'+rows.join('\n'))
if(changes.length)console.log('\n## AA adjustments\n| Theme | Mode | Token | Before | After |\n|---|---|---|---|---|\n'+changes.join('\n'))
