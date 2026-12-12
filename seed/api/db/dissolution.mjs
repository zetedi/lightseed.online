// THE DISSOLUTION REPOSITORY (2026-12-11): every statement the dissolution's hands speak to the
// soil (seed/schema/079), and nothing else. A session is one transaction as the given uid: the
// facts and the apply of one act happen inside it, the law between them is the service's
// (seed/api/dissolution.mjs).
const run=(c,sql,params)=>c.query(sql,params).then(r=>r.rows[0].result);

/** @typedef {(uid: string | null, work: (c: *) => Promise<*>) => Promise<*>} WithSession */
/** @typedef {ReturnType<typeof dissolutionRepository>} DissolutionRepository */

/** @param {WithSession} withSession */
export const dissolutionRepository=withSession=>({
  /** @template T @param {string} uid @param {(session: *) => Promise<T>} body @returns {Promise<T>} */
  session:(uid,body)=>withSession(uid,c=>body({
    context:(treeId,intoHint)=>run(c,'SELECT seed.dissolution_context($1,$2) AS result',[treeId,intoHint]),
    applyOpen:(treeId,intoId,intent,linkLid)=>run(c,'SELECT seed.apply_dissolution_open($1,$2,$3::jsonb,$4) AS result',[treeId,intoId,JSON.stringify(intent),linkLid]),
    applyConsent:(treeId,atMs)=>run(c,'SELECT seed.apply_dissolution_consent($1,$2) AS result',[treeId,atMs]),
    applyAccept:(treeId,atMs)=>run(c,'SELECT seed.apply_dissolution_accept($1,$2) AS result',[treeId,atMs]),
    applyWithdraw:treeId=>run(c,'SELECT seed.apply_dissolution_withdraw($1) AS result',[treeId]),
    applySeal:(treeId,lastRecord,carrierRecord,lastHeight,carrierHeight,linkLid)=>run(c,
      'SELECT seed.apply_dissolution_seal($1,$2::jsonb,$3::jsonb,$4,$5,$6) AS result',
      [treeId,JSON.stringify(lastRecord),carrierRecord?JSON.stringify(carrierRecord):null,lastHeight,carrierHeight,linkLid]),
    deleteContext:treeId=>run(c,'SELECT seed.tree_delete_context($1) AS result',[treeId]),
    applyDelete:treeId=>run(c,'SELECT seed.apply_tree_delete($1) AS result',[treeId]),
  })),
});
