/** Accept only normalized same-origin application paths; reject ambiguous separators. */
export function safeLocalReturnPath(value:string|null|undefined,origin=typeof window==="undefined"?"https://www.reskonnect.org":window.location.origin):string|null{
 if(typeof value!=="string"||!value.startsWith("/")||value.startsWith("//")||value.length>2048||/[\\\u0000-\u001f\u007f]/.test(value))return null;
 try{
  const url=new URL(value,origin);
  if(url.origin!==origin)return null;
  // Nested encoding must not turn path separators into a scheme-relative URL.
  let path=url.pathname;
  for(let i=0;i<3;i++){const decoded=decodeURIComponent(path);if(decoded===path)break;path=decoded;}
  if(!path.startsWith("/")||path.startsWith("//")||/[\\\u0000-\u001f\u007f]/.test(path)||/%(?:25|2f|5c)/i.test(path))return null;
  return url.pathname+url.search+url.hash;
 }catch{return null;}
}
