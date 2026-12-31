import {z} from "zod";
import {groups} from "../brief/readiness";
import {decisions} from "../brief/extract";
import {mask} from "../privacy/mask";
import type {Draft,Field} from "../brief/workspace";
import type {Point} from "../review";

const point=z.object({
  category:z.enum(decisions),start:z.int().nonnegative(),end:z.int().positive(),
  quote:z.string(),reason:z.string(),subject:z.string(),unclear:z.boolean(),
  status:z.enum(["Confirmed","Unclear"])
});
const correction=z.object({replyId:z.uuid().optional(),value:z.string(),status:z.enum(["Confirmed","Unclear","Missing"])});
const edit=z.object({base:z.string(),value:z.string()});
const schema=z.object({
  title:z.string().trim().min(1).max(100),text:z.string().min(1).max(8000),
  items:z.array(point),draft:z.object({
    excluded:z.array(z.enum(groups)).max(groups.length).optional(),
    changes:z.record(z.string().regex(/^(?:\d+|gap:[a-zA-Z ]+)$/),correction),
    edits:z.object({brief:edit.optional(),checklist:edit.optional(),en:edit.optional(),
      hi:edit.optional(),enMore:edit.optional(),hiMore:edit.optional()})
  }),
  language:z.enum(["en","hi"]),expanded:z.boolean(),
  outputs:z.object({brief:z.string(),checklist:z.string(),en:z.string(),hi:z.string(),enMore:z.string(),hiMore:z.string()}),
  pending:z.array(z.string()),
  comparison:z.object({
    base:z.int().positive(),message:z.string().min(1).max(8000),
    rows:z.array(z.object({quote:z.string(),start:z.int().nonnegative(),old:z.array(z.string()),
      kind:z.enum(["Added","Covered","Changed","Unclear","Removed"]),decision:z.enum(["Accepted","Rejected","Open","Covered"])}))
  }).optional(),
  responses:z.array(z.object({id:z.uuid(),question:z.string(),answer:z.string()})).optional()
});

export type Snapshot={title:string;text:string;items:Point[];draft:Draft;language:"en"|"hi";expanded:boolean;outputs:Record<Field,string>;pending:string[];responses?:{id:string;question:string;answer:string}[];comparison?:z.infer<typeof schema>["comparison"]};
export type StorageKind="local"|"cloud";
export type Project={id:string;revision:number;kind:StorageKind;owner?:string};
export type Version={revision:number;created:string;snapshot:Snapshot;state:string};
export type ShelfEntry=Project & {title:string;updated:string};
type RecordData=ShelfEntry & {versions:Version[]};

export const conflict="This brief changed in another tab or was deleted. Your draft is intact. Reopen the latest version or save a separate copy.";
export const unavailable="Storage unavailable. Your open draft is unchanged. Check your connection or browser storage.";
export const base=process.env.NEXT_PUBLIC_BASE_PATH || "";
export function address(project:Project,revision?:number){
  return base+"/app/saved/?kind="+project.kind+"&id="+project.id+(revision?"&revision="+revision:"");
}

export function validated(data:unknown):Snapshot{
  const result=schema.safeParse(data);
  if(!result.success) throw new Error("Check the title and draft format.");
  const snapshot=result.data;
  const review=snapshot.comparison;
  if(review&&(mask(review.message).text!==review.message||review.rows.some(r=>
    !r.quote||review.message.slice(r.start,r.start+r.quote.length)!==r.quote||r.old.some(id=>!/^(brief|checklist):\d+$/.test(id))
  )))throw new Error("Invalid comparison source.");
  let cursor=0;
  for(const item of snapshot.items){
    if(item.start<cursor || item.end>snapshot.text.length || item.start>=item.end ||
        snapshot.text.slice(item.start,item.end)!==item.quote) throw new Error("Evidence mismatch.");
    cursor=item.end;
  }
  if(JSON.stringify(snapshot).length>500000) throw new Error("This draft is too large to save.");
  const fields=[snapshot.title,snapshot.text,...Object.values(snapshot.outputs),...Object.values(snapshot.draft.changes).map(c=>c.value),
    ...Object.values(snapshot.draft.edits).flatMap(e=>e?[e.value,e.base]:[])];
  if(fields.some(value=>mask(value).text!==value)) throw new Error("Remove or mask private details in the title and edits before saving.");
  return snapshot;
}

// No open call on the guest review path. A read-modify-write runs in one
// IndexedDB transaction so tabs cannot both advance the same revision.
async function transaction<T>(write:boolean,run:(store:IDBObjectStore,done:(r:T)=>void,fail:()=>void)=>void){
  return new Promise<T>((resolve,reject)=>{
    const open=indexedDB.open("defuzz-projects",1);
    open.onupgradeneeded=()=>open.result.createObjectStore("projects",{keyPath:"id"});
    open.onerror=()=>reject(new Error(unavailable));
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction("projects",write?"readwrite":"readonly");
      let result:T;
      tx.oncomplete=()=>{db.close();resolve(result)};
      tx.onabort=()=>{db.close();reject(new Error(unavailable))};
      run(tx.objectStore("projects"),value=>{result=value},()=>{
        reject(new Error(conflict));tx.abort();
      });
    };
  });
}

export function localList(){
  return transaction<ShelfEntry[]>(false,(store,done)=>{
    const request=store.getAll();
    request.onsuccess=()=>done((request.result as RecordData[]).map(({id,title,revision,updated})=>({
      id,title,revision,updated,kind:"local"
    })));
  });
}

export async function load(project:Project):Promise<RecordData>{
  const data=project.kind==="cloud"?await (await import("./cloud")).cloudLoad(project):
    await transaction<RecordData>(false,(store,done,fail)=>{
      const request=store.get(project.id);
      request.onsuccess=()=>request.result?done(request.result):fail();
    });
  return {...data,versions:data.versions.map(v=>({...v,snapshot:validated(v.snapshot)}))};
}

export async function save(project:Project,raw:Snapshot):Promise<Project>{
  const snapshot=validated(raw);
  if(project.kind==="cloud") return (await import("./cloud")).cloudSave(project,snapshot);
  return transaction<Project>(true,(store,done,fail)=>{
    const request=store.get(project.id);
    request.onsuccess=()=>{
      const previous:RecordData|undefined=request.result;
      if((previous?.revision??0)!==project.revision) return fail();
      const revision=project.revision+1;
      const next={...project,revision};
      const created=new Date().toISOString();
      const version={revision,created,snapshot,state:"draft"};
      store.put({...next,title:snapshot.title,updated:created,versions:[version,...previous?.versions??[]]});
      done(next);
    };
  });
}

export async function remove(project:Project){
  if(project.kind==="cloud") return (await import("./cloud")).cloudRemove(project);
  return transaction<void>(true,(store,done,fail)=>{
    const request=store.get(project.id);
    request.onsuccess=()=>{
      if(request.result?.revision!==project.revision) return fail();
      store.delete(project.id);
      done();
    };
  });
}
