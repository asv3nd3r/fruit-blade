import assert from 'node:assert/strict'
import {createHash,webcrypto} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'

// Isolated Node process. Only simulated requests, with real release bytes.
const file='valley.webp'
const bytes=readFileSync('docs/assets/'+file)
const digest=createHash('sha256').update(bytes).digest('hex')
globalThis.PASS_FILES={[file]:[bytes.length,digest]}
globalThis.window={}
globalThis.location=new URL('https://asv3nd3r.github.io/fruit-blade/')
globalThis.crypto??=webcrypto
const cache=new Map()
globalThis.caches={open:async()=>({
 match:async key=>cache.get(key)?.clone(),
 put:async(key,response)=>cache.set(key,response),
 delete:async key=>cache.delete(key)
})}
const {asset}=await import('./assets.js')
const {surfaces}=await import('./pass.js')
assert.deepEqual(Object.values(surfaces).sort(),readdirSync('docs/assets').filter(f=>f.endsWith('.webp')).sort())

const seen=[]
const corrupt=Buffer.from(bytes)
corrupt[corrupt.length-1]^=1
globalThis.fetch=async(url,opts)=>{
 const host=new URL(url,location).hostname
 seen.push(host)
 assert.equal(opts.credentials,'omit')
 assert.equal(opts.referrerPolicy,'no-referrer')
 if(seen.length===1)throw Error('Disconnected')
 return new Response(seen.length===2?corrupt:bytes)
}
const load=()=>asset(file,async blob=>Buffer.from(await blob.arrayBuffer()))
assert.deepEqual(await load(),bytes)
assert.deepEqual(seen,['asv3nd3r.github.io','raw.githubusercontent.com','asv3nd3r.github.io'])
assert.deepEqual(await load(),bytes)
assert.equal(seen.length,3)
cache.clear()
globalThis.location=new URL('https://example.org/fruit-blade/')
seen.length=0
assert.deepEqual(await load(),bytes)
assert.deepEqual(seen,['example.org','example.org','example.org'])
console.log('Texture set, interrupted downloads, SHA-256, cache reuse and fork isolation verified.')
