/**
 * Public Tarnished.dev v1.17 DAMAGE result-table numbers, twice read in
 * separately launched real Chrome profiles:
 * https://github.com/garrison2025/Elden-Ring/actions/runs/41553272189
 *
 * Exact first-render source inputs: Wretch STR 15, DEX 20, others 10;
 * Uchigatana Standard +25, one-handed, no selected effects, Default, NG,
 * enemy GENERIC Physical Defense 100, Enemy Def/Neg source input id
 * "VS Slash" 150, "Slash Dmg Negation" 0.
 * The control was typed BEFORE any Show Table click. Both distinct first
 * result tables showed 294,298,389,526. A separate historical twice-read
 * source baseline at Slash100 had identical outputs (41379244818).
 *
 * IMPORTANT: These are the WEBSITE's displayed hit values, not current
 * game-client damage; do not infer the website applies the defense control
 * causally, nor assume the game's true target hits stay unchanged.
 */
export const V117_FRESH_SLASH150_SOURCE=Object.freeze({
 version:'v1.17',
 source:'Tarnished.dev public Damage table',
 sourceWorkflow:41553272189,
 independentChromeProfiles:2,
 freshFirstTable:true,
 enemyPhysicalInputId:'Physical Defense',
 enemyPhysicalDefense:100,
 enemySlashInputId:'VS Slash',
 enemySlashDefense:150,
 enemySlashNegationInputId:'Slash Dmg Negation',
 enemySlashNegation:0,
 weapon:'Uchigatana',affinity:'Standard',upgrade:25,
 strength:15,dexterity:20,otherStats:10,
 origin:'Wretch',target:'Default',ng:'NG',
 fourMoves:Object.freeze([
  Object.freeze({name:'1-Handed R1 1',displayedHit:294}),
  Object.freeze({name:'1-Handed R1 2',displayedHit:298}),
  Object.freeze({name:'1-Handed R2 1',displayedHit:389}),
  Object.freeze({name:'1-Handed Charged R2 1',displayedHit:526})
 ]),
 sourceWebsiteReactivityExplained:false,
 sourceWebsiteInternalFormulaVerified:false,
 gameClientDamageVerified:false,
 currentRegulationVerified:false,
 licenseToRepublishSourceDatasetApproved:false,
 seoIndexApproval:false
});
