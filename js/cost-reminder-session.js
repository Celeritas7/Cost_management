/* SEC1-B: account-bound reminder session only; no native ledger writes or queue.
 * Uses the existing Supabase session via accessToken mode, not a second Auth
 * session. All reminder requests require a live transport. */
(function(root){
  'use strict';
  if(root.CostReminderSession)return;
  const changed=()=>Error('Reminder account changed. Reopen after signing in.');
  const unavailable=()=>Error('Reminder session unavailable. Reopen online.');
  const offline=()=>Error('Reminders need a live connection. Reconnect and try again.');
  const workerError=()=>Error('Reminders need the updated Cost app. Reload online and try again.');

  function create({createClient,url,key}){
    let active=null,epoch=0,disposed=false;
    const verified=new WeakSet(),checking=new WeakMap();
    const controller=()=>root.navigator.serviceWorker?.controller||null;
    function verifyWorker(worker){
      if(!worker||verified.has(worker))return Promise.resolve();
      if(checking.has(worker))return checking.get(worker);
      const check=new Promise((resolve,reject)=>{
        if(typeof root.MessageChannel!=='function'){reject(workerError());return;}
        const channel=new root.MessageChannel();
        let finished=false,timer;
        const finish=(error)=>{
          if(finished)return;finished=true;root.clearTimeout(timer);
          channel.port1.onmessage=null;channel.port1.close();channel.port2.close();
          if(error)reject(error);else resolve();
        };
        channel.port1.onmessage=e=>{
          if(e.data?.type==='cm-reminder-network-v1'&&Number(e.data.release)>=95)finish();
          else finish(workerError());
        };
        timer=root.setTimeout(()=>finish(workerError()),1200);
        try{worker.postMessage({type:'cm-reminder-network-v1'},[channel.port2]);}
        catch{finish(workerError());}
      }).then(()=>{verified.add(worker);}).finally(()=>checking.delete(worker));
      checking.set(worker,check);return check;
    }
    function retire(){
      const old=active;active=null;++epoch;
      if(!old)return;
      old.token=null;root.clearTimeout(old.timer);
      const feed=old.feed;old.feed=null;
      try{feed?.stop();}catch{}
      for(const editor of [...old.editors])editor.dispose();
    }
    function start(state){
      if(!state.current()||state.feed||!root.AkatsukiBroadcast)return;
      try{
        state.feed=root.AkatsukiBroadcast(state.client,'cost',{owner:state.owner,isCurrent:state.current});
        state.feed.start();
      }catch{
        try{state.feed?.stop();}catch{}
        state.feed=null;
      }
    }
    function scheduleFeed(state){
      if(!state.current()||state.feed)return;
      root.clearTimeout(state.timer);
      state.timer=root.setTimeout(()=>start(state),0);
    }
    const assetReady=e=>{if(active&&/\/akatsuki-broadcast\.js(?:[?#]|$)/.test(e.target?.src||''))scheduleFeed(active);};
    root.document.addEventListener('load',assetReady,true);
    function editorFor(state){
      let closed=false,serial=0,panel=null;
      const current=()=>!closed&&state.current();
      const dropPanel=()=>{const p=panel;panel=null;try{p?.unmount();}catch{}};
      const editor={
        current,
        dispose(){if(closed)return;closed=true;++serial;state.editors.delete(editor);dropPanel();},
        async open(item){
          if(!current())return;
          const request=++serial;
          state.editors.add(editor);dropPanel();
          const latest=()=>current()&&serial===request;
          if(!item||item.id==null||item.user_id!==state.owner)throw Error('This recurring expense is not verified for the signed-in account.');
          if(!root.AkatsukiBroadcastPanel)throw Error('Reminder editor did not load. Reopen online.');
          // Do not trust the native offline/cache-backed list or stale name.
          const result=await state.client.from('cost_management_recurring').select('id,user_id,name')
            .eq('id',item.id).eq('user_id',state.owner).maybeSingle();
          if(!latest())return;
          if(result.error)throw Error(result.error.message||'Recurring expense could not be verified.');
          const row=result.data;
          if(!row||row.user_id!==state.owner||String(row.id)!==String(item.id)||typeof row.name!=='string'||!row.name.trim())
            throw Error('This recurring expense is not verified for the signed-in account.');
          panel=root.AkatsukiBroadcastPanel(state.client,{app:'cost',hideLauncher:true,isCurrent:latest}).mount();
          await panel.openTask({sourceTaskId:'recurring:'+row.id,title:('Review expense: '+row.name).slice(0,120),
            type:'check',category:'expenses',url:root.location.origin+root.location.pathname,
            body:'Review this recurring expense in Cost. Completing the reminder does not create an expense entry.'});
        }
      };
      return editor;
    }
    function accept(session){
      if(disposed)return null;
      const owner=session?.user?.id,token=session?.access_token;
      if(typeof owner!=='string'||!owner||typeof token!=='string'||!token||session?.user?.is_anonymous===true){retire();return null;}
      if(active?.owner===owner){
        active.token=token;scheduleFeed(active);return active.scope;
      }
      retire();
      const state={owner,token,epoch,feed:null,editors:new Set(),client:null,timer:null};
      state.current=()=>!disposed&&active===state&&!!state.token;
      active=state;
      const accessToken=async()=>{
        if(!state.current())throw changed();
        return state.token;
      };
      const liveFetch=async(input,init={})=>{
        if(!state.current())throw changed();
        if(root.navigator.onLine===false)throw offline();
        const worker=controller();
        await verifyWorker(worker);
        if(!state.current())throw changed();
        if(root.navigator.onLine===false)throw offline();
        if(controller()!==worker)throw workerError();
        // Existing SDK builds the Authorization header from the callback.
        // Never replace that header with another account's session.
        const response=await root.fetch(input,{...init,cache:'no-store'});
        if(!state.current())throw changed();
        if(controller()!==worker)throw workerError();
        return response;
      };
      try{
        state.client=createClient(url,key,{accessToken,
          auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
          global:{headers:{'x-akatsuki-app':'cost'},fetch:liveFetch}});
        state.scope=Object.freeze({owner,epoch:state.epoch,current:state.current,createEditor:()=>editorFor(state)});
        scheduleFeed(state);return state.scope;
      }catch{retire();return null;}
    }
    return Object.freeze({accept,dispose(){
      if(disposed)return;disposed=true;retire();
      root.document.removeEventListener('load',assetReady,true);
    }});
  }
  root.CostReminderSession=Object.freeze({create});
})(typeof window!=='undefined'?window:globalThis);
