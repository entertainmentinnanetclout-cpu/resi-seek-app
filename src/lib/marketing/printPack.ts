// Encode exact 300-DPI PNG physical density and a lossless A4 PDF.
// Raster PDF deliberately retains the approved PNG pixels; it is not vector typography.
const enc=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(data:Uint8Array){let c=0xffffffff;for(const b of data)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export async function png300Dpi(blob:Blob){
 const raw=new Uint8Array(await blob.arrayBuffer());const dv=new DataView(raw.buffer);
 if(raw.length<33||dv.getUint32(0)!==0x89504e47)throw Error("Invalid PNG");
 const chunk=new Uint8Array(21),v=new DataView(chunk.buffer);
 v.setUint32(0,9);chunk.set(enc.encode("pHYs"),4);v.setUint32(8,11811);v.setUint32(12,11811);chunk[16]=1;v.setUint32(17,crc(chunk.subarray(4,17)));
 const parts:BlobPart[]=[raw.slice(0,8)];let pos=8,inserted=false;
 while(pos+12<=raw.length){const len=dv.getUint32(pos);const end=pos+12+len;if(end>raw.length)throw Error("Truncated PNG");const type=String.fromCharCode(...raw.slice(pos+4,pos+8));
 if(type!=="pHYs")parts.push(raw.slice(pos,end));if(type==="IHDR"&&!inserted){parts.push(chunk);inserted=true;}pos=end;if(type==="IEND")break;}
 if(!inserted)throw Error("Missing PNG header");return new Blob(parts,{type:"image/png"});
}
export async function a4Pdf(canvas:HTMLCanvasElement){
 if(canvas.width!==2480||canvas.height!==3508)throw Error("Expected A4 print canvas");
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Print canvas unavailable");
 const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;const rgb=new Uint8Array(canvas.width*canvas.height*3);
 for(let i=0,j=0;i<rgba.length;i+=4,j+=3){const a=rgba[i+3]/255;rgb[j]=Math.round(rgba[i]*a+255*(1-a));rgb[j+1]=Math.round(rgba[i+1]*a+255*(1-a));rgb[j+2]=Math.round(rgba[i+2]*a+255*(1-a));}
 if(typeof CompressionStream==="undefined")throw Error("This browser cannot create the lossless PDF. Use the A4 PNG.");
 const compressed=new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
 const width=210/25.4*72,height=297/25.4*72,parts:BlobPart[]=[],offsets=[0];let offset=0;
 const push=(value:string|Uint8Array)=>{const b=typeof value==="string"?enc.encode(value):value;parts.push(b.slice().buffer);offset+=b.length;};
 const obj=(i:number,value:string)=>{offsets[i]=offset;push(i+" 0 obj\n"+value+"\nendobj\n");};
 push("%PDF-1.4\n%ResKonnect A4\n");
 obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
 obj(3,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+width.toFixed(5)+" "+height.toFixed(5)+"] /Resources << /XObject << /Poster 4 0 R >> >> /Contents 5 0 R >>");
 offsets[4]=offset;push("4 0 obj\n<< /Type /XObject /Subtype /Image /Width 2480 /Height 3508 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length "+compressed.length+" >>\nstream\n");push(compressed);push("\nendstream\nendobj\n");
 const stream="q\n"+width.toFixed(5)+" 0 0 "+height.toFixed(5)+" 0 0 cm\n/Poster Do\nQ\n";
 obj(5,"<< /Length "+enc.encode(stream).length+" >>\nstream\n"+stream+"endstream");
 const xref=offset;push("xref\n0 6\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
 return new Blob(parts,{type:"application/pdf"});
}


// TrueType CID fonts are embedded, with explicit Unicode mappings. Artwork
// and photographs remain lossless raster; text is real selectable PDF text.
type PrintLabel={value:string;x:number;y:number;size:number;weight:number;color:string;positions:number[]};
function readTrueType(base64:string){
 const bytes=Uint8Array.from(atob(base64),v=>v.charCodeAt(0)),v=new DataView(bytes.buffer);
 if(v.getUint32(0)!==0x00010000)throw Error("Expected approved TrueType font");
 const tables:Record<string,number>={};for(let i=0;i<v.getUint16(4);i++){const p=12+i*16;tables[String.fromCharCode(...bytes.slice(p,p+4))]=v.getUint32(p+8);}
 for(const t of ["head","hhea","hmtx","cmap","maxp"])if(tables[t]===undefined)throw Error("Font table missing: "+t);
 const unit=v.getUint16(tables.head+18),scale=(x:number)=>Math.round(x*1000/unit);
 const h=tables.hhea,metrics=v.getUint16(h+34),glyphCount=v.getUint16(tables.maxp+4);
 const cmap=tables.cmap;let sub4=0,sub12=0;
 for(let i=0;i<v.getUint16(cmap+2);i++){const p=cmap+4+i*8,platform=v.getUint16(p),encoding=v.getUint16(p+2),off=cmap+v.getUint32(p+4);if(platform!==0&&!(platform===3&&(encoding===1||encoding===10)))continue;const format=v.getUint16(off);if(format===4)sub4=off;if(format===12)sub12=off;}
 function glyph(cp:number){
  if(sub12){let l=0,r=v.getUint32(sub12+12)-1;while(l<=r){const m=(l+r)>>>1,p=sub12+16+m*12,start=v.getUint32(p),end=v.getUint32(p+4);if(cp<start)r=m-1;else if(cp>end)l=m+1;else return v.getUint32(p+8)+cp-start;}}
  if(sub4&&cp<=65535){const n=v.getUint16(sub4+6)/2,end=sub4+14,start=end+2*n+2,delta=start+2*n,range=delta+2*n;for(let i=0;i<n;i++){if(cp>v.getUint16(end+2*i))continue;if(cp<v.getUint16(start+2*i))break;const ro=v.getUint16(range+2*i),d=v.getInt16(delta+2*i);if(!ro)return(cp+d)&65535;const g=v.getUint16(range+2*i+ro+2*(cp-v.getUint16(start+2*i)));return g?(g+d)&65535:0;}}
  return 0;
 }
 return {bytes,glyph,glyphCount,width:(gid:number)=>scale(v.getUint16(tables.hmtx+4*Math.min(gid,metrics-1))),bbox:[36,38,40,42].map(o=>scale(v.getInt16(tables.head+o))),ascent:scale(v.getInt16(h+4)),descent:scale(v.getInt16(h+6))};
}
const hex4=(n:number)=>n.toString(16).toUpperCase().padStart(4,"0");
function unicodeHex(cp:number){return cp<=65535?hex4(cp):hex4(0xd800+((cp-0x10000)>>10))+hex4(0xdc00+((cp-0x10000)&1023));}
export async function a4VectorTextPdf(canvas:HTMLCanvasElement,labels:PrintLabel[],fonts:Record<string,string>){
 if(canvas.width!==2480||canvas.height!==3508||!labels.length)throw Error("Expected A4 artwork and measured text");
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Print canvas unavailable");
 const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data,rgb=new Uint8Array(canvas.width*canvas.height*3);
 for(let i=0,j=0;i<rgba.length;i+=4,j+=3){const a=rgba[i+3]/255;rgb[j]=Math.round(rgba[i]*a+255*(1-a));rgb[j+1]=Math.round(rgba[i+1]*a+255*(1-a));rgb[j+2]=Math.round(rgba[i+2]*a+255*(1-a));}
 if(typeof CompressionStream==="undefined")throw Error("Vector-text PDF is unavailable in this browser; use the lossless A4 PDF.");
 const compress=async(bytes:Uint8Array)=>new Uint8Array(await new Response(new Blob([bytes.slice().buffer]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
 const image=await compress(rgb),width=210/25.4*72,height=297/25.4*72,s=width/1000,sy=height/(3508/2480*1000);
 const objects:(string|{dict:string;bytes:Uint8Array})[]=["","","","",""];
 const reserve=()=>{objects.push("");return objects.length;};
 const set=(id:number,value:string|{dict:string;bytes:Uint8Array})=>{objects[id-1]=value;};
 const stream=(dict:string,bytes:Uint8Array)=>({dict,bytes});
 const resources:string[]=[],commands=["q",width.toFixed(5)+" 0 0 "+height.toFixed(5)+" 0 0 cm","/Poster Do","Q"];
 const byWeight=new Map<number,{cids:Map<number,number>;resource:string}>();
 for(const weight of [...new Set(labels.map(t=>t.weight))]){
  if(!fonts[String(weight)])throw Error("Approved print font missing");
  const font=readTrueType(fonts[String(weight)]),name="RKPackLato"+weight,resource="F"+weight;
  const codepoints=[...new Set(labels.filter(t=>t.weight===weight).flatMap(t=>Array.from(t.value,ch=>ch.codePointAt(0)!)))].sort((a,b)=>a-b);
  if(codepoints.length>65534)throw Error("Too many print glyphs");
  const cids=new Map<number,number>(),mapping=new Uint8Array((codepoints.length+1)*2),mv=new DataView(mapping.buffer),widths:number[]=[];
  codepoints.forEach((cp,i)=>{const cid=i+1,gid=font.glyph(cp);if(!gid||gid>=font.glyphCount)throw Error("Approved font has no glyph for U+"+cp.toString(16));cids.set(cp,cid);mv.setUint16(cid*2,gid);widths.push(font.width(gid));});
  const file=reserve(),descriptor=reserve(),cidMap=reserve(),cidFont=reserve(),unicode=reserve(),type0=reserve();
  set(file,stream("/Filter /FlateDecode /Length1 "+font.bytes.length,await compress(font.bytes)));
  set(descriptor,"<< /Type /FontDescriptor /FontName /"+name+" /Flags 32 /FontBBox ["+font.bbox.join(" ")+"] /ItalicAngle 0 /Ascent "+font.ascent+" /Descent "+font.descent+" /CapHeight "+font.ascent+" /StemV 80 /FontFile2 "+file+" 0 R >>");
  set(cidMap,stream("",mapping));
  set(cidFont,"<< /Type /Font /Subtype /CIDFontType2 /BaseFont /"+name+" /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor "+descriptor+" 0 R /CIDToGIDMap "+cidMap+" 0 R /W [1 ["+widths.join(" ")+"]] >>");
  const mapLines=codepoints.map((cp,i)=>"<"+hex4(i+1)+"> <"+unicodeHex(cp)+">");let cmap="/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /RKUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n";
  for(let i=0;i<mapLines.length;i+=100){const group=mapLines.slice(i,i+100);cmap+=group.length+" beginbfchar\n"+group.join("\n")+"\nendbfchar\n";}
  cmap+="endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n";
  set(unicode,stream("",enc.encode(cmap)));set(type0,"<< /Type /Font /Subtype /Type0 /BaseFont /"+name+" /Encoding /Identity-H /DescendantFonts ["+cidFont+" 0 R] /ToUnicode "+unicode+" 0 R >>");
  resources.push("/"+resource+" "+type0+" 0 R");byWeight.set(weight,{cids,resource});
 }
 const num=(n:number)=>{if(!Number.isFinite(n))throw Error("Invalid print position");return n.toFixed(5);};
 for(const t of labels){
  const font=byWeight.get(t.weight)!;let color=t.color.replace(/^#/,"");if(color.length===3)color=color.split("").map(c=>c+c).join("");if(!/^[0-9a-f]{6}$/i.test(color))throw Error("Invalid print text colour");
  commands.push([0,2,4].map(i=>num(parseInt(color.slice(i,i+2),16)/255)).join(" ")+" rg","BT","/"+font.resource+" "+num(t.size*s)+" Tf");
  const chars=Array.from(t.value);
  chars.forEach((ch,i)=>{const cid=font.cids.get(ch.codePointAt(0)!)!;commands.push("1 0 0 1 "+num((t.x+t.positions[i])*s)+" "+num(height-t.y*sy)+" Tm <"+hex4(cid)+"> Tj");});
  commands.push("ET");
 }
 set(1,"<< /Type /Catalog /Pages 2 0 R >>");set(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
 set(3,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+width.toFixed(5)+" "+height.toFixed(5)+"] /Resources << /XObject << /Poster 4 0 R >> /Font << "+resources.join(" ")+" >> >> /Contents 5 0 R >>");
 set(4,stream("/Type /XObject /Subtype /Image /Width 2480 /Height 3508 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode",image));
 set(5,stream("",enc.encode(commands.join("\n")+"\n")));
 const parts:BlobPart[]=[],offsets=[0];let offset=0;
 const push=(value:string|Uint8Array)=>{const b=typeof value==="string"?enc.encode(value):value;parts.push(b.slice().buffer);offset+=b.length;};
 push("%PDF-1.4\n%ResKonnect embedded font print\n");
 objects.forEach((o,i)=>{offsets[i+1]=offset;push((i+1)+" 0 obj\n");if(typeof o==="string")push(o+"\nendobj\n");else{push("<< "+o.dict+" /Length "+o.bytes.length+" >>\nstream\n");push(o.bytes);push("\nendstream\nendobj\n");}});
 const xref=offset;push("xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
 return new Blob(parts,{type:"application/pdf"});
}
