import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const db=new DatabaseSync(process.env.DB_PATH||'/data/players/decipher.db')
db.exec('CREATE TABLE IF NOT EXISTS players(name TEXT PRIMARY KEY COLLATE NOCASE, revision INTEGER, data TEXT)')
const files=new Map([['/','text/html'],['/game.js','text/javascript'],['/style.css','text/css']])
const assets=new Map([...files.keys()].map(path=>[path,readFileSync(path==='/'?'index.html':path.slice(1))]))
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  const send=(data,status=200)=>{
    res.writeHead(status,{'Content-Type':'application/json'})
    res.end(JSON.stringify(data))
  }
  try{
    const url=new URL(req.url,'http://localhost')
    if(req.method==='GET'&&files.has(url.pathname)){
      res.writeHead(200,{'Content-Type':files.get(url.pathname)+'; charset=utf-8'})
      return res.end(assets.get(url.pathname))
    }
    if(url.pathname!=='/players')return send(null,404)
    if(req.method==='GET'){
      const name=url.searchParams.get('name')
      if(name){
        const row=db.prepare('SELECT * FROM players WHERE name=?').get(name)
        return send(row?{...row,data:JSON.parse(row.data)}:null)
      }
      return send(db.prepare('SELECT name,data FROM players ORDER BY name').all().map(({name,data})=>({name,results:JSON.parse(data).results})))
    }
    if(req.method!=='POST'||req.headers['content-type']!=='application/json')return send(null,400)
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){
      body+=chunk
      if(body.length>500000)return send(null,413)
    }
    const {name,revision,data}=JSON.parse(body)
    if(!/^[\p{L}\p{N} _’-]{1,20}$/u.test(name)||!Array.isArray(data.games)||!Array.isArray(data.results))return send(null,400)
    const result=revision===0?
      db.prepare('INSERT OR IGNORE INTO players VALUES (?,1,?)').run(name,JSON.stringify(data)):
      db.prepare('UPDATE players SET revision=revision+1,data=? WHERE name=? AND revision=?').run(JSON.stringify(data),name,revision)
    send({},result.changes?200:409)
  }catch(err){console.error(err);send(null,500)}
}).listen(Number(process.env.PORT||8080),process.env.HOST||'0.0.0.0')
