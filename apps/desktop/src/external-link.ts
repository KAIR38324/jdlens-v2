/** New-window events are untrusted even when the URL is HTTPS. */
export function externalLinkRequest(confirm:(url:string)=>Promise<boolean>,open:(url:string)=>Promise<unknown>){
  let pending=false;
  return async(url:string):Promise<void>=>{
    if(pending||typeof url!=='string'||Buffer.byteLength(url)>2048)return;
    let target:URL;try{target=new URL(url);}catch{return;}
    if(target.protocol!=='https:'||target.username||target.password)return;
    pending=true;
    try{if(await confirm(target.href))await open(target.href);}catch{/* static denial: never propagate URL-bearing errors */}
    finally{pending=false;}
  };
}
