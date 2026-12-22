const assert = require('node:assert/strict'); global.crypto=require('node:crypto').webcrypto; require('../setup-core.js'); const C=global.MyHomeSetupCore;
const cfg={project_info:{project_id:'my-home-bfc89'},client:[{client_info:{mobilesdk_app_id:'1:1234:android:abcdef123',android_client_info:{package_name:'it.nenes.amara.widget'}},api_key:[{current_key:'TESTKEY12345678901234567890'}],services:{appinvite_service:{other_platform_oauth_client:[{client_type:3,client_id:'12345-test.apps.googleusercontent.com'}]}}}]};
const payload={format:C.FORMAT,version:C.VERSION,created:'2026-12-22T22:00:00Z',settings:{},profiles:{},widgets:[]};
(async()=>{
const checked=C.widgetConfig(cfg); assert.equal(checked.client[0].oauth_client[0].client_id,'12345-test.apps.googleusercontent.com'); assert.deepEqual(C.widgetConfig(checked),checked);
assert.throws(()=>C.widgetConfig({...cfg,project_info:{project_id:'other'}})); assert.throws(()=>C.widgetConfig({...cfg,client:[]})); assert.throws(()=>C.widgetConfig({...cfg,client:[{...cfg.client[0],services:{}}]}));
assert.equal(C.validatePayload(payload).widgetConfig,undefined); assert.deepEqual(C.validatePayload({...payload,widgetConfig:cfg}).widgetConfig,checked);
const phrase='Test-only-recovery-123';const envelope=await C.seal({...payload,widgetConfig:cfg},phrase); assert(!JSON.stringify(envelope).includes('TESTKEY'));
assert.deepEqual((await C.open(envelope,phrase)).widgetConfig,checked);await assert.rejects(C.open(envelope,'Wrong-password-123'));
const old=await C.seal(payload,phrase);assert.equal((await C.open(old,phrase)).widgetConfig,undefined);
const f={name:'Widget.apk',size:1024}; assert.deepEqual(C.mergeWidgetFiles([],[f]),[f]);assert.deepEqual(C.mergeWidgetFiles([f],[]),[f]);
console.log('PASS: widget config normalization, wrong project/client rejected, encryption, backward compatibility, APK selection preservation');
})().catch(e=>{console.error(e);process.exit(1)});
