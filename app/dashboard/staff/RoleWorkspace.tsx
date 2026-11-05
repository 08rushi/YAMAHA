import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getAuthenticatedProfile } from '@/lib/auth/authorization';
import { signOutAction } from '@/app/login/actions';
import styles from './StaffDashboard.module.css';
const labels:Record<string,string>={overview:'Overview',sales:'Sales & leads',inventory:'Inventory',service:'Service / workshop',finance:'Finance',accounting:'Accounting',staff:'Staff management',reports:'Reports',settings:'Showroom settings'};
export default async function RoleWorkspace(){
 const profile=await getAuthenticatedProfile();
 if(!profile) return null;
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
 let roleLabel=profile.role.replaceAll('_',' '),permissions:string[]=[];
 if(url&&secret){const admin=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}});const {data}=await admin.from('app_roles').select('label,permissions').eq('role_key',profile.role).maybeSingle();if(data){roleLabel=data.label;permissions=data.permissions??[];}}
 return <main className={styles.page}><header className={styles.topbar}><a href="/">YAMAHA SHOWROOM PORTAL</a><div><strong>{profile.full_name||profile.email}</strong><span> · {roleLabel}</span><form action={signOutAction}><button type="submit">Sign out</button></form></div></header><section className={styles.heading}><p>ROLE WORKSPACE</p><h1>{roleLabel}</h1><p>Your access is determined by the permissions assigned by the showroom owner.</p></section><section className={styles.panel}><h2>Assigned permissions</h2>{permissions.length?<ul>{permissions.map(key=><li key={key}><strong>{labels[key]||key}</strong><span>Access granted</span></li>)}</ul>:<p>Role permissions are unavailable. Ask the owner to verify the role catalogue migration and assigned permissions.</p>}<p className={styles.helper}>This workspace currently displays assigned section permissions. Operational screens and write actions for this role must be connected before changes can be made to business records.</p></section></main>;
}
