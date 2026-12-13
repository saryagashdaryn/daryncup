// Server passwords remain in Cloudflare secrets. Code login stores only a public
// verification key; the private organizer code is never bundled or persisted.
// No ChatGPT headers are trusted. A configured Cloudflare password takes priority.
const ORGANIZER_VERIFY_KEY='3qcs3AxRiLyUod2WkRusDlgKN8xPngcuydzDHOwqmes';
export const COOKIE_NAME='__Host-daryn-admin';
export const SESSION_SECONDS=8*60*60;
const encoder=new TextEncoder();
export function authConfigured(secret:unknown):secret is string{return typeof secret==='string'&&secret.length>=16&&secret.length<=256;}
export function loginConfigured(secret:unknown){return authConfigured(secret)||/^[A-Za-z0-9_-]{43}$/.test(ORGANIZER_VERIFY_KEY);}
const bytesFromBase64Url=(value:string)=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
const organizerMessage=(value:string)=>encoder.encode(`daryncup:organizer-session:ed1:${value}`);
async function organizerPublicKey(){return crypto.subtle.importKey('raw',bytesFromBase64Url(ORGANIZER_VERIFY_KEY),'Ed25519',false,['verify']);}
export async function issueOrganizerSession(code:string,now=Date.now()):Promise<string|null>{
 if(!/^DC27-[A-Za-z0-9_-]{43}$/.test(code))return null;
 try{
  const seed=bytesFromBase64Url(code.slice(5));
  if(btoa(String.fromCharCode(...seed)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')!==code.slice(5))return null;
  // RFC 8410 PKCS#8 wrapper around an Ed25519 seed, imported by Web Crypto.
  const pkcs8=new Uint8Array(48);pkcs8.set([0x30,0x2e,0x02,0x01,0x00,0x30,0x05,0x06,0x03,0x2b,0x65,0x70,0x04,0x22,0x04,0x20]);pkcs8.set(seed,16);
  const privateKey=await crypto.subtle.importKey('pkcs8',pkcs8,'Ed25519',false,['sign']);
  const value=`${Math.floor(now/1000)+SESSION_SECONDS}.${hex(crypto.getRandomValues(new Uint8Array(16)).buffer)}`;
  const signature=await crypto.subtle.sign('Ed25519',privateKey,organizerMessage(value));
  // Possession of the matching private key is the login proof. A public key,
  // another code, or a signature from another application cannot authenticate.
  if(!await crypto.subtle.verify('Ed25519',await organizerPublicKey(),signature,organizerMessage(value)))return null;
  return `ed1.${value}.${hex(signature)}`;
 }catch{return null;}
}
function hex(bytes:ArrayBuffer){return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
async function key(secret:string){return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
export async function passwordsEqual(a:string,b:string){const digests=await Promise.all([a,b].map(v=>crypto.subtle.digest('SHA-256',encoder.encode(v))));const x=new Uint8Array(digests[0]),y=new Uint8Array(digests[1]);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;}
export async function issueSession(secret:string,now=Date.now()){
 if(!authConfigured(secret))throw Error('Admin password not configured');
 const expiry=Math.floor(now/1000)+SESSION_SECONDS;
 const nonce=hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
 const value=`${expiry}.${nonce}`;
 return `${value}.${hex(await crypto.subtle.sign('HMAC',await key(secret),encoder.encode(value)))}`;
}
export async function validSession(cookieHeader:string|null,secret:unknown,now=Date.now()){
 const cookies=(cookieHeader||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(COOKIE_NAME+'='));
 if(cookies.length!==1)return false;
 const value=cookies[0].slice(COOKIE_NAME.length+1);
 if(!authConfigured(secret)){
  if(!/^ed1\.\d{10}\.[a-f0-9]{32}\.[a-f0-9]{128}$/.test(value))return false;
  const [,expiry,nonce,sig]=value.split('.'),seconds=Math.floor(now/1000);
  if(+expiry<=seconds||+expiry>seconds+SESSION_SECONDS)return false;
  try{return await crypto.subtle.verify('Ed25519',await organizerPublicKey(),Uint8Array.from(sig.match(/../g)!,v=>parseInt(v,16)),organizerMessage(`${expiry}.${nonce}`));}catch{return false;}
 }
 if(!/^\d{10}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(value))return false;
 const [expiry,nonce,sig]=value.split('.');const seconds=Math.floor(now/1000);
 if(+expiry<=seconds||+expiry>seconds+SESSION_SECONDS)return false;
 const bytes=Uint8Array.from(sig.match(/../g)!,v=>parseInt(v,16));
 return crypto.subtle.verify('HMAC',await key(secret),bytes,encoder.encode(`${expiry}.${nonce}`));
}
export function sessionCookie(value:string,maxAge=SESSION_SECONDS){return `${COOKIE_NAME}=${value}; Path=/; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Strict`;}
export function sameOrigin(request:Request){return request.headers.get('Origin')===new URL(request.url).origin;}
