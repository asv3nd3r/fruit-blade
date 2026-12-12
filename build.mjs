import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {copyFileSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'

const offline=process.argv.includes('--offline')
let page=readFileSync('index.html','utf8')
if(!offline){
 const url='https://asv3nd3r.github.io/fruit-blade/'
 const alt='A watermelon and an apple split in midair beneath the torii gates on Route 217.'
 copyFileSync('preview.jpg','docs/preview.jpg')
 page=page.replace('<title>',`<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="Fruit Blade · Route 217">
<meta property="og:description" content="Slice fruit on a rainy mountain pass in Japan. Defeat six guardians to bring back the dawn, then enter Nightmare. Play in your browser.">
<meta property="og:image" content="${url}preview.jpg">
<meta property="og:image:width" content="1920">
<meta property="og:image:height" content="1080">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${url}preview.jpg">
<meta name="twitter:image:alt" content="${alt}">
<title>`)
}
const assets={}
if(!offline){
 for(const file of readdirSync('docs/assets').sort()){
  const bytes=readFileSync('docs/assets/'+file)
  assets[file]=[bytes.length,createHash('sha256').update(bytes).digest('hex')]
 }
}
const src=await build({
 entryPoints:['main.js'],bundle:true,format:'iife',define:{DEV:'false',PASS_FILES:JSON.stringify(assets)},
 minify:true,write:false,legalComments:'inline'
})
const license=readFileSync('licenses/three.txt','utf8')
let scripts='/* '+license+' */\n'
if(offline){
 const data={}
 for(const f of readdirSync('docs/assets').sort()){
  const type=f.endsWith('.webp')?'image/webp':f.endsWith('.mp3')?'audio/mpeg':f.endsWith('.png')?'image/png':null
  if(type)data[f]='data:'+type+';base64,'+readFileSync('docs/assets/'+f).toString('base64')
 }
 scripts+='window._files='+JSON.stringify(data)+';\n'
}
scripts+=src.outputFiles[0].text
const dest=offline?'Route-217-Fruit-Blade.html':'docs/index.html'
writeFileSync(dest,page.replace('<script src="bundle.js"></script>',()=>'<script>'+scripts+'</script>'))
console.log('Built '+dest)
