/* External links must never send appliance or vacuum commands; launch app only after explicit configuration. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../smart-home.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+start.length));
const calls=[],storage=new Map(),feedback={};
const context=vm.createContext({URL,URLSearchParams,console,summaryOnly:false,connected:true,epoch:1,
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},location:{assign:url=>calls.push(['link',url])},window:{open:url=>calls.push(['web',url])},
 api:async(path,body)=>{calls.push(['api',path,body]);return []},
 $:id=>id==='appliance-feedback'?feedback:null,q:()=>({open:false})});
vm.runInContext(range('const applianceNames=','function installSmartIllustrations('),context);
const value=expr=>vm.runInContext(expr,context);
const id='12345678-9abc-4def-8123-456789abcdef';
assert.equal(value('readApplianceLinks().links.fridge.provider'),'smartthings');
assert.equal(value('readApplianceLinks().links.oven.provider'),'smartthings');
assert.equal(value('readApplianceLinks().links.washer.provider'),'aeg');
assert.equal(value('readApplianceLinks().links.robot.provider'),'roborock');
assert.equal(value('readApplianceLinks().links.dishwasher'),undefined);
assert.equal(value('applianceAction(readApplianceLinks().links.washer,"mobile_app_phone").pkg'),'com.electrolux.oneapp.android.aeg');
assert.equal(value('applianceAction(readApplianceLinks().links.fridge,"mobile_app_phone")'),null);
assert.equal(value('applianceAction(readApplianceLinks().links.washer,"")'),null);
value('saveApplianceLinks({links:{washer:{provider:"custom",pkg:"com.example.app"}},target:"mobile_app_phone"})');
assert.equal(value('applianceAction(readApplianceLinks().links.washer,readApplianceLinks().target).pkg'),'com.example.app');
assert.equal(value('applianceAction(readApplianceLinks().links.robot,readApplianceLinks().target).pkg'),'com.roborock.smart');
assert.equal(value('smartThingsDeviceId("'+id+'")'),id);
assert.equal(value('smartThingsDeviceId("https://my.smartthings.com/advanced/devices/'+id+'")'),id);
assert.equal(value('smartThingsDeviceId("https://example.com/advanced/devices/'+id+'")'),'');
assert.equal(value('applianceAction({provider:"smartthings",deviceId:"'+id+'"},"").url'),'scapp://launch?action=plugin_launcher&deviceid='+id);
assert.equal(value('applianceAction({provider:"smartthings",deviceId:"bad"},"mobile_app_phone")'),null);
for(const scheme of ['javascript://x','data://x','file://x','intent://x','content://x','sms://x'])assert.equal(value('applianceAppLink('+JSON.stringify(scheme)+')'),'');
assert.equal(value('appliancePackage("https://play.google.com/store/apps/details?id=com.roborock.smart")'),'com.roborock.smart');
assert.equal(value('appliancePackage("com.roborock.smart")'),'com.roborock.smart');
assert.equal(value('appliancePackage("https://example.com/store/apps/details?id=com.roborock.smart")'),'');
assert.equal(value('applianceAction({provider:"roborock"},"")'),null);
assert.equal(value('applianceAction({provider:"roborock",link:"exampleapp://device/map"},"").url'),'exampleapp://device/map');
assert.equal(value('applianceAction({provider:"roborock"},"mobile_app_phone").pkg'),'com.roborock.smart');
value('saveApplianceLinks({links:{oven:{provider:"smartthings",deviceId:"'+id+'"},robot:{provider:"roborock"}},target:"mobile_app_phone"})');
value('openApplianceLink("oven")');assert.equal(calls[0][0],'link');
value('openApplianceLink("robot")');
assert.equal(calls[1][1],'/api/services/notify/mobile_app_phone');assert.equal(calls[1][2].message,'command_launch_app');assert.equal(calls[1][2].data.package_name,'com.roborock.smart');
context.connected=false;value('openApplianceLink("robot")');assert.equal(calls.length,2);
assert.match(src,/<h3>Elettrodomestici<\/h3>/);assert.doesNotMatch(src,/id="scene-row"|id="scene-dialog"|data-scene=/);
assert.doesNotMatch(src,/data-appliance="(?:hood|dishwasher)"|<option value="(?:hood|dishwasher)">/);
for(const key of ['fridge','oven','washer'])assert.match(src,new RegExp('data-appliance="'+key+'"'));
assert.match(range('function robotPanel(','function tvNavigationPanel('),/openApplianceLink\('robot'\)/);
assert.match(range('function robotPanel(','function tvNavigationPanel('),/Lava e pulisci/);
assert.match(range('function robotPanel(','function tvNavigationPanel('),/Solo pulisci/);
assert.doesNotMatch(range('function openApplianceLink(','function installApplianceLinks('),/\/api\/services\/(vacuum|light|switch|select)/);
console.log('OK: three appliance shortcuts, provider defaults, local validation, direct SmartThings link, explicit Companion launch, robot commands preserved.');