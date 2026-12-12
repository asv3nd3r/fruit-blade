import http from 'node:http'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const server=http.createServer(async (req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
  if(!/^(?:bundle\.js|index\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(path)){res.writeHead(404).end();return}
  const ext=path.split('.').pop()
  const result=ext==='js'?(await build({entryPoints:['main.js'],bundle:true,format:'iife',define:{DEV:'true'},write:false})).outputFiles[0].contents:readFileSync(path.startsWith('assets/')?'docs/'+path:path)
  res.setHeader('Content-Type',({js:'text/javascript',html:'text/html; charset=utf-8',png:'image/png',mp3:'audio/mpeg',webp:'image/webp'})[ext])
  res.setHeader('Cache-Control','no-cache')
  res.end(result)
 }catch(e){ console.error(e);res.writeHead(500).end('Build error') }
})
server.listen(+(process.env.PORT||4217),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port))
