// Store-only ZIP (no third-party dependency or network upload). PNG files are already compressed.
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export async function packZip(entries:{name:string;blob:Blob}[]):Promise<Blob>{
 if(entries.length>200||entries.reduce((sum,e)=>sum+e.blob.size,0)>180*1024*1024)throw new Error("Pack exceeds 180 MB. Export individual images or a smaller set.");
 const local:BlobPart[]=[],central:BlobPart[]=[];let offset=0,centralLength=0;const names=new Set<string>();
 for(const entry of entries){
  if(!/^[a-zA-Z0-9_./-]+$/.test(entry.name)||entry.name.startsWith("/")||entry.name.includes("..")||names.has(entry.name))throw new Error("Invalid pack filename");
  names.add(entry.name);const name=new TextEncoder().encode(entry.name);const bytes=new Uint8Array(await entry.blob.arrayBuffer());let crc=0xffffffff;for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
  const lh=new ArrayBuffer(30+name.length),l=new DataView(lh);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,0x21,true);l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,name.length,true);new Uint8Array(lh,30).set(name);local.push(lh,entry.blob);
  const ch=new ArrayBuffer(46+name.length),c=new DataView(ch);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);new Uint8Array(ch,46).set(name);central.push(ch);
  offset+=lh.byteLength+bytes.length;centralLength+=ch.byteLength;
 }
 const end=new ArrayBuffer(22),e=new DataView(end);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralLength,true);e.setUint32(16,offset,true);
 return new Blob([...local,...central,end],{type:"application/zip"});
}
