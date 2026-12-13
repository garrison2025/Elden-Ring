import {test} from 'node:test';import assert from 'node:assert/strict';import {pageEvidence,seoEvidence} from '../scripts/seo-live-evidence.mjs';
const origin='https://example.org',html='<title>Tool</title><link rel="canonical" href="https://example.org/"><meta name="robots" content="index,follow">';
const p=pageEvidence(origin,'/',200,html,null),pages=new Map([['/',p]]),listed=new Set([origin+'/']);
test('accepted full production response',()=>{const r=seoEvidence(origin,'a','a',true,pages,listed);assert.equal(r.status,'PASS');assert.equal(r.pages[0].title,'Tool');});
test('missing revision or incomplete scope is partial',()=>{assert.equal(seoEvidence(origin,'a',null,true,pages,listed).status,'PARTIAL');assert.equal(seoEvidence(origin,'a','a',true,new Map(),listed).status,'PARTIAL');});
test('failed HTTP and unavailable sitemap are not successful evidence',()=>{const p=pageEvidence(origin,'/',404,'',null);const r=seoEvidence(origin,'a','a',false,new Map([['/',p]]),null);assert.equal(r.status,'FAIL');assert.equal(r.pages[0].http_status,404);assert.equal(r.pages[0].sitemap_listed,null);assert.equal(r.pages[0].canonical,undefined);});
