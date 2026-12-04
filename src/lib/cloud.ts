import {doc,getDoc,setDoc,serverTimestamp} from 'firebase/firestore';
import {db} from './firebase';
export type CloudState={player?:unknown;game?:unknown;course?:unknown;ctx?:unknown;hist?:unknown;savedList?:unknown;prog?:unknown;visited?:unknown};
const ref=(uid:string)=>doc(db,'users',uid);
export async function readPlayerData(uid:string):Promise<CloudState|null>{const s=await getDoc(ref(uid));return s.exists()?(s.data().state as CloudState??{}):null;}
export async function writePlayerData(uid:string,state:CloudState,profile:{email:string;name:string;avatar:string}){await setDoc(ref(uid),{profile,state,updatedAt:serverTimestamp()},{merge:true});}
