// The independent runtime consumes this compiled entry from the same pure source
// as the browser. No Firebase mirror or browser service belongs in this boundary.
export {
  judgeBlockBirth,blockRecordOf,wateringResetOf,judgeBlockSignature,
  blockSignaturePayload,blockSignaturePreimage,isBlockSignatureClaim,
} from './chain/birth';
export {computeCanonicalHash,BLOCK_HASH_VERSION,blockContent} from './chain/verify';
export {touchMemoryOf} from './unmint';
export {publicNameOf} from './publicName';
export {judgeOfferingAccept,offeringProblem} from './offering';
export {createBlock} from './chain/hash';
export {offeringTwinRecords} from './offeringTwins';
export {beingPath} from './beingLink';
export {judgeAlignmentAcceptance,alignmentTwinContent} from './alignment';
export {eventDuplicationPayload} from './eventDuplication';
export {eventDraftContent} from './eventDraft';
export {judgeEventCircle,eventCircleDraft,eventCircleMemberUids} from './eventCircle';
export {rootsABeing} from './secretTree';
// THE ORGANS (ring 2026-11-02): the light mint, the spend, the unmint, the decision seal and the
// domain proofs, as the API's own law — the same source the browser and the functions mirror.
export {judgeWitness,kindleDayKeyFromMs,releaseRay,NODE_GLOW_HOME,prismSplit,DEFAULT_GLOW_SHARE_DENOMINATOR,RAY_UNITS} from './light';
export {judgeAppreciation,judgeSpend} from './spend';
export {unmintRefusal,STAFF_OVERRIDABLE_REFUSALS,touchRestoreOf} from './unmint';
export {decisionIdentity,decisionSignaturePayload,decisionEpochSignaturePayload,DECISION_DOMAIN,DECISION_EPOCH_DOMAIN} from './decision';
export {keyStandingAt,keyStandingCounts} from './keyEpoch';
export {signingPreimage} from './signing';
export {normalizeDoor,isDoorName,doorClaimRefusal,doorChallengeId} from './doors';
export {challengeRecordName,challengeRecordValue,txtProvesChallenge,challengeIsLive,DOMAIN_CHALLENGE_TTL_MS,hostWearingOf,wearsHost} from './domainVerification';
// THE CRADLE AT A HOST (ring 2026-11-14): the origin's face-og and the node share who answers at a host.
export {chooseCradle,cradleRankOf} from './communityDoor';
export {normalizeAnchorDomain} from './interbeingMatrix';
// THE CROSSING (ring 2026-11-02): the bundle law, the merge planner and the charter check, so the
// installation's export/import (seed/api/bundle.mjs) speaks the one law the browser and tests hold.
export {TRAVEL_PLAN,travelRuleFor,collectionSignature,buildCensus,manifestHashOf,verifyBundle,verifyBundleSeal,expectedBeingsIndex,localUidCensus,docContentHash,BUNDLE_SEAL_TAG,BUNDLE_FORMAT_VERSION} from './bundle';
export {planBundleMerge,mergeSnapshotDigest} from './bundleMerge';
export {independentCharterProblem} from './independentCharter';
// THE ORIGIN LEAVES (ring 2026-11-03): the head any node's charter may sign, and how a Firestore soil
// becomes the same bundle (scripts/export-origin.mjs reads the origin by this law).
export {crossingCharterProblem} from './crossingCharter';
export {portableValue,originSnapshot,originIdentities,pruneBrokenChains,ORIGIN_GROUPS} from './originBundle';
// THE WORLD OF A COMMUNITY (ring 2026-11-03): one community leaves a node by the same bundle law.
export {communityCrossing,placeResolverOf,CIRCLE_RELS} from './communityCrossing';
// THE MEDIA CROSSES (ring 2026-11-03): the pictures the records name, beside the bundle, sealed into the head.
export {mediaReferencedBy,mediaHashesOf,mediaSidecarOf,mediaDigestOf,mediaHeadOf,mediaSidecarIssues,mediaConflictsOf} from './mediaCrossing';
// THE LAST HANDS (ring 2026-11-03): the alignment a legacy sync block names, for the keeper's match-id repair.
export {alignmentForSyncBlock} from './alignmentMatch';
// THE MAIL ORGAN (ring 2026-11-03): the voice, the letters, the audience and the sender's name, so the
// courier (seed/api/mail.mjs) writes the same letters the functions write for the origin node.
export {mailVoiceOf,dressMailText} from './mailVoice';
export {systemMailOf,systemLetterOf,reachRecipientsOf,reachThrottleIdOf,reachMayWrite,reachLetterOf,knockLetterOf,knockRecipientsOf,welcomeLetterOf,farewellLetterOf,
  newsletterFooterOf,unsubscribeUrlOf,newsletterHeadersOf,mailSettlementOf,outboxIsStale,MAIL_DAILY_LIMIT,MAIL_MAX_ATTEMPTS} from './mailLetter';
export {audienceOf,newsletterSendRefusal,normalizePlaceDomain} from './newsletter';
export {notificationOf} from './push';
export {mailFromOf,charterOwnDomains,charterOrigin,charterHosts} from './charter';
// THE AI ORGAN (ring 2026-11-03): the gate, the counters, the transcript shapes and the refusals, so the
// organ (seed/api/ai.mjs) and its rails speak the one law the browser and tests hold.
export {AI_RAIL_PROVIDERS,AI_DEFAULT_MODEL,AI_MAX_TOKENS,AI_RATE_LIMIT_RETRIES,AI_KIND_COUNTER,AI_KIND_LIMIT,aiRetryDelayMs,openingOnUser,nodeAiRefusal,aiKindOf,jsonSystemOf,
  anthropicTurnsOf,geminiContentsOf,providerStatusOf,providerKeyRejected,aiRailRefusal,credentialIdOf,keyHintOf} from './aiRequest';
// THE CLOCK (ring 2026-11-03): when the scheduled hands run, what the thirst decides for a tree and what
// a completed stay becomes, so the clock (seed/api/clock.mjs) keeps the origin's rhythm by the one law.
export {CLOCK_JOBS,CLOCK_JOB_NAMES,CLOCK_DEFAULT_TIME_ZONE,CLOCK_LEASE_MS,isTimeZone,localDateOf,nextClockDueMs} from './clock';
export {judgeThirst,waterMeText,guardiansThreadIdOf,momentMsOf} from './thirst';
export {stayLeafIsDue,bedHeadOf,stayLeafRecordOf} from './stayLeaf';
// THE FACE OF THE NODE (ring 2026-11-03): the card gate and shape, the host, the picture source, the shell swap, the sitemap, the feed.
export {lidOfDoor,isPublicBeing,publicCardOf,canonicalHostOf,cardDescriptionOf,faceSourceOf,isPublicAddress,shareCardOf,shellCardOf,sitemapXmlOf,SITEMAP_MAX_BEINGS,
  faceDoorCardOf,communityVisionOf} from './facePage';
export {facePreviewAttempts,facePreviewKeyOf,FACE_PREVIEW_MAX_BYTES} from './facePreview';
export {faceFeedOf,feedDomainOf} from './faceEvents';
// THE RELEASE OF A PICTURE (ring 2026-11-03): the seats that may be released and whether a holder still shows one.
export {pictureReleaseOf,docReferencesPicture} from './pictureRelease';
// THE ENROLLMENT AT SCALE (ring 2026-11-14): one login per person at the issuer, planned for a census (scripts/enroll-seed-identities.mjs).
export {enrollmentPlanOf,issuerAccountRepresentationOf,bindingsAfterEnrollment,normalizeEnrollmentEmail,issuerAccountWaits,adminTokenFresh} from './seedEnrollment';
// THE GROUND (ring 2026-11-17): the law the origin's functions compile, asked here by seed/api/grounding.mjs.
export {groundAskRefusal,groundAcceptRefusal,groundReleaseRefusal,groundBlocksOf,groundRefusal,visionLightOf,visionGoneGroundProse} from './grounding';
// A TREE DISSOLVES (2026-12-11): the law the origin's functions compile, asked here by seed/api/dissolution.mjs — and the
// one reading of the stored field every hand that asks whether a tree lives shares.
export {dissolvedAtMsOf,chainHeightOf,chainIsOpen,readDissolvingIntent,dissolvingIntentOf,dissolveOpenRefusal,dissolveConsentRefusal,dissolveAcceptRefusal,
  dissolveWithdrawRefusal,dissolveSealRefusal,dissolveReadyAtMs,dissolveLastBlockOf,dissolveCarryingBlockOf,dissolveProse,treeDeleteRefusal} from './dissolution';
// THE OLD TIE BECOMES A GROUND (step 4): the plan both soils read (scripts/plan-vision-grounds.mjs, the node's repair audit).
export {planGroundMigration,groundMigrationActs,migratedGroundFields,planFieldRetirement} from './groundMigration';
// THE PAID MEMBERSHIP (ring 2026-12-13): the law the origin's functions compile, asked here by seed/api/paidMembership.mjs.
export {startPaidMembership,managePaidMembership,refreshPaidMembership,takeRailEvent,endPaidMembershipsOf,isRailKey,isRailHookSecret,paidReceiverOf,
  paidPlanOf,nodePaidPlanOf,paidMembershipId,RAIL_EVENTS} from './paidMembership';
