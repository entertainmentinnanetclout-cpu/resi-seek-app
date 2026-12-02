const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = "/site";
const headers = Object.fromEntries((JSON.parse(fs.readFileSync("/vercel.json","utf8")).headers.find(h=>h.source==="/(.*)")?.headers||[]).map(h=>[h.key,h.value]));
const mime = {".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".ico":"image/x-icon",".woff2":"font/woff2"};
http.createServer((req,res)=>{
  try {
    const pathname=decodeURIComponent(new URL(req.url,"http://fixture:8080").pathname);
    if (!["GET","HEAD"].includes(req.method)||pathname.includes("\0")||pathname.split("/").some(p=>p.startsWith("."))) {res.writeHead(400);return res.end();}
    let file=path.resolve(root,"."+pathname);
    if(file!==root&&!file.startsWith(root+"/")) {res.writeHead(403);return res.end();}
    if(!fs.existsSync(file)||fs.statSync(file).isDirectory()) {
      if(path.extname(pathname)){res.writeHead(404);return res.end();}
      file=path.join(root,"index.html");
    }
    const real=fs.realpathSync(file);
    if(!real.startsWith(root+"/")||!fs.statSync(real).isFile()){res.writeHead(404);return res.end();}
    res.writeHead(200,{"Content-Type":mime[path.extname(real)]||"application/octet-stream",...headers});
    if(req.method==="HEAD")return res.end();
    const stream=fs.createReadStream(real);stream.on("error",()=>res.destroy());stream.pipe(res);
  }catch{res.writeHead(400);res.end();}
}).listen(8080,"0.0.0.0");
