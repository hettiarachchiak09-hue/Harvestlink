const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/,'');
export function getToken(){return localStorage.getItem('hl_token');}
export function setSession(data){localStorage.setItem('hl_token',data.token);localStorage.setItem('hl_user',JSON.stringify(data.user));}
export function clearSession(){localStorage.removeItem('hl_token');localStorage.removeItem('hl_user');}
export function getUser(){try{return JSON.parse(localStorage.getItem('hl_user')||'null')}catch{return null}}
export async function api(path, options={}) {
  const headers={'Content-Type':'application/json',...(options.headers||{})};
  if(getToken()) headers.Authorization=`Bearer ${getToken()}`;
  const res=await fetch(`${API}${path}`,{...options,headers});
  const data=await res.json().catch(()=>({message:'Unexpected server response.'}));
  if(!res.ok) throw new Error(data.message||'Request failed');
  return data;
}
