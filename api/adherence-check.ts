import {createClient} from '@supabase/supabase-js';
import {authorizedJob,allRows,checked,deliverEmail,escapeHtml} from '../shared/notification-safety.js';
import {loadCoverage} from '../shared/whoop-coverage.js';
export default async function handler(req:any,res:any){
 if(!authorizedJob(req))return res.status(401).json({error:'Unauthorized'});
 if(!['GET','POST'].includes(req.method))return res.status(405).end();
 try{
  const db=createClient(process.env.VITE_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const participants=(await allRows(()=>db.from('burnout_participants').select('id,study_id,study_participant_id,full_name,email,enrollment_date').eq('status','active').not('whoop_user_id','is',null).order('id'))).filter(p=>/^RES-\d+$/.test(p.study_participant_id));
  const coverage=await loadCoverage(db,participants);
  const alerts=await allRows(()=>db.from('adherence_alerts').select('id,resident_id,notification_kind,created_at').is('invalidated_at',null).order('created_at',{ascending:false}).order('id'));
  const held=new Set((await allRows(()=>db.from('notification_outbox').select('message_key').eq('status','uncertain').order('message_key'))).map(r=>r.message_key));
  const cooldown=new Set(alerts.filter(a=>Date.parse(a.created_at)>Date.now()-7*86400000).map(a=>`${a.resident_id}:${a.notification_kind}`));
  const dryRun=req.query?.dry_run==='true';const results=[];
  const failed:string[]=[];
  for(const p of participants){
   try {
   const c=coverage.get(p.id)!;
   let action=c.state;
   if(c.state==='ready')action=c.pct!>=70?'ok':cooldown.has(p.id+':data_gap')?'cooldown':!p.email?'no_email':'data_gap_reminder';
   if(c.state==='ready' && c.pct!<70){
    if(c.recentRecorded>=5)action='recently_recovered';
    else if(c.recentRecorded===0 && alerts.some(a=>a.resident_id===p.id && a.notification_kind==='data_gap' && Date.parse(a.created_at)>Date.now()-28*86400000))action='technical_review';
   }
   if(c.state==='connection_review')action=cooldown.has(p.id+':connection')?'connection_cooldown':!p.email?'no_email':'connection_reminder';
   const lastGap=alerts.find(a=>a.resident_id===p.id&&a.notification_kind==='data_gap');
   const gapKey=`whoop-gap-${p.id}-after-${lastGap?.id||'initial'}`;
   if(action==='data_gap_reminder'&&held.has(gapKey))action='delivery_review';
   if(action==='data_gap_reminder'&&!dryRun){
    const body={from:'WHOOP Resident Study Team <info@medresearch-academy.om>',to:[p.email],subject:'OMSB Burnout Study — WHOOP data check',html:`<p>Dear ${escapeHtml(p.full_name||'Participant')},</p><p>Our research database contains WHOOP data on ${c.recorded} of ${c.expected} completed days (${c.pct}%) in the period starting ${c.start} and ending before ${c.end} (Oman time).</p><p>This measures available research data, not continuous wear time. Missing records do not establish that you were not wearing your device.</p><p>Please check that your WHOOP app is syncing. If you have been wearing it normally, let us know so we can investigate the connection. You do not need to repeat any completed assessment.</p><p>WHOOP Resident Study Team</p>`};
    await deliverEmail(body,gapKey,db);
    checked(await db.from('adherence_alerts').insert({study_id:p.study_id,resident_id:p.id,alert_type:'warning',pct_recorded:c.pct,days_with_data:c.recorded,message_sent_to:[p.email]}));
   }
   if(action==='connection_reminder'&&!dryRun){
    const previous=alerts.find(a=>a.resident_id===p.id&&a.notification_kind==='connection');
    await deliverEmail({from:'WHOOP Resident Study Team <info@medresearch-academy.om>',to:[p.email],subject:'OMSB Burnout Study — Renew your WHOOP connection',html:`<p>Dear ${escapeHtml(p.full_name||'Participant')},</p><p>The research platform cannot currently access your WHOOP data because its connection needs to be renewed. This is a connection issue, not a finding about whether you wear your device.</p><p>Please <a href="https://www.medresearch-academy.om/enroll/whoop">reconnect your WHOOP account</a> using the account originally enrolled in the study. Reconnecting preserves your original enrollment date and completed assessments.</p><p>If you have already reconnected or need help, reply to the study team. You do not need to repeat any assessment.</p>`},`whoop-connection-${p.id}-after-${previous?.id||'initial'}`,db);
    checked(await db.from('adherence_alerts').insert({study_id:p.study_id,resident_id:p.id,alert_type:'warning',notification_kind:'connection',pct_recorded:null,days_with_data:c.recorded,message_sent_to:[p.email]}));
   }
   results.push({participant:p.study_participant_id,...c,action});
   } catch {
    failed.push(p.study_participant_id);
    results.push({participant:p.study_participant_id,action:'delivery_review'});
   }
  }
  return res.status(failed.length?503:200).json({dry_run:dryRun,checked:results.length,results,failed});
 }catch(e:any){return res.status(503).json({error:e.message});}
}
