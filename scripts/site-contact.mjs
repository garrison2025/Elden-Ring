/**
 * Static, crawlable support address, shared by approved and research pages.
 * Build-owned injection avoids maintaining many nearly-identical footers.
 * It does not check mailbox deliverability or send any information.
 */
export const SITE_CONTACT_EMAIL='contact@eldenringcalculator.com';
export function injectContactFooter(html,{required=false}={}){
 if(typeof html!=='string')throw new TypeError('Expected HTML string');
 const pattern=/(<div class="footer-links">)([\s\S]*?)(<\/div>)/;
 const hit=html.match(pattern);
 if(!hit){
  if(required)throw new Error('Approved HTML page has no standard footer to place contact link');
  return html;
 }
 if(hit[2].includes('mailto:'+SITE_CONTACT_EMAIL))return html;
 const link='<a href="mailto:'+SITE_CONTACT_EMAIL+'">Contact</a>';
 return html.replace(pattern,(_match,start,middle,end)=>start+middle+link+end);
}
