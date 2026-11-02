/** Twice observed 2026-11-02 public Tarnished.dev v1.17 Poise-only rank.
 * Two fresh Chromium sessions: actions/runs/41376492510 jobs 125057750575
 * and 125057750728. Same Wretch10, 12 zero multipliers, Poise multiplier 1,
 * default min/max, Normal roll, empty equipment. This is ONLY a reference
 * top-ten UI table, not a claim of identical candidate eligibility or rank
 * semantics in our local optimizer.
 */
export const V117_POISE_SITE_TOP10=Object.freeze([
 ['Circlet of Light','Tree Sentinel Armor',"Preceptor's Gloves",'Tree Sentinel Greaves',70,33.7],
 ['Circlet of Light','Tree Sentinel Armor','Gravebird Bracelets','Tree Sentinel Greaves',70,33.3],
 ['Circlet of Light','Tree Sentinel Armor','Vulgar Militia Gauntlets','Tree Sentinel Greaves',70,33.7],
 ['Circlet of Light','Tree Sentinel Armor','Champion Bracers','Tree Sentinel Greaves',70,33.7],
 ['Circlet of Light','Tree Sentinel Armor','Godskin Apostle Bracelets','Tree Sentinel Greaves',70,33.7],
 ['Circlet of Light','Tree Sentinel Armor','Godskin Noble Bracelets','Tree Sentinel Greaves',70,33.3],
 ['Circlet of Light','Tree Sentinel Armor',"Ansbach's Manchettes",'Tree Sentinel Greaves',70,33.3],
 ['Circlet of Light','Tree Sentinel Armor','Blue Silver Bracelets','Tree Sentinel Greaves',70,33.7],
 ['Circlet of Light','Tree Sentinel Armor','Steel Gauntlets','Divine Bird Warrior Greaves',69,33.3],
 ['Circlet of Light','Tree Sentinel Armor','Divine Bird Warrior Gauntlets','Crucible Greaves',69,33]
].map(([head,chest,arms,legs,poise,weight],i)=>Object.freeze({
 rank:i+1,head,chest,arms,legs,poise,weight,
 source:'public site actual double Chrome, not local optimizer ranking'
})));
