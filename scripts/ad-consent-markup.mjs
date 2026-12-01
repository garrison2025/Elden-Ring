// One narrow, first-party loader; no vendor request until explicit user choice.
export const AD_LOADER='<script defer src="/assets/ad-consent.js"></script>';
export const AD_MARKUP='<section class="container" id="ad-preferences" aria-label="Optional advertising"><details><summary>Optional advertising</summary><p>Allow Adsterra Social Bar on this page? Its script may access browser data, including site storage, and use identifiers. Advertising is optional; calculators work without it. <a href="/privacy/">Privacy policy</a>.</p><button type="button" class="btn alt" id="ad-allow">Allow advertising on this page</button> <button type="button" class="btn alt" id="ad-decline">Continue without advertising</button><p id="ad-status" role="status">Advertising is off.</p></details></section>'+AD_LOADER;
export function injectAdConsent(html){
 if(html.includes(AD_LOADER)||html.split('</body>').length!==2)throw Error('Advertising injection precondition failed');
 return html.replace('</body>',AD_MARKUP+'</body>');
}
