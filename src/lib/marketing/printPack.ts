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
