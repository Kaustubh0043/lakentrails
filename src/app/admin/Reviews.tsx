import { type Run } from "./Inventory";
type Review={_id:string;name:string;rating:number;text:string;isApproved:boolean;moderationState?:string;moderationRevision?:number};
export function Reviews({disabled,rows,page,more,turn,run}:{disabled:boolean;rows:Review[];page:number;more:boolean;turn:(p:number)=>void;run:Run}){
  if(disabled)return <p className="notice">Review moderation is disconnected. No review database requests are being made by this module.</p>;
  return <>{!rows.length&&<p>No reviews to moderate.</p>}{rows.map(r=><section className="box" key={r._id}>
    <small>{r.moderationState??(r.isApproved?"Approved":"Pending")} · {r.rating}/5</small>
    <h3>{r.name}</h3><p>{r.text}</p>
    <form className="tools" onSubmit={e=>{
      e.preventDefault();
      const f=new FormData(e.currentTarget);
      void run("moderate",{id:r._id,note:f.get("note"),state:f.get("state"),revision:r.moderationRevision??0});
    }}>
      <label>Decision<select name="state" required defaultValue=""><option value="">Choose</option><option>Approved</option><option>Rejected</option><option>Pending</option></select></label>
      <label>Moderation note<input name="note" maxLength={500}/></label><button>Save decision</button>
    </form>
  </section>)}
  <div className="pager"><button disabled={page===1} onClick={()=>turn(page-1)}>Previous</button>{page}<button disabled={!more} onClick={()=>turn(page+1)}>Next</button></div></>
}
