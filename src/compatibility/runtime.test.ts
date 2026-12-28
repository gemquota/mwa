import {describe,expect,test} from "bun:test";
import {assessRuntime,type RuntimeEnvironment} from "./runtime";
const complete:RuntimeEnvironment={isSecureContext:true,indexedDB:true,cryptoSubtle:true,broadcastChannel:true,resizeObserver:true,intersectionObserver:true,pointerEvents:true,touchInput:true,clipboardWrite:true,serviceWorker:true,reducedMotion:false};
describe("browser runtime compatibility",()=>{
 test("reports a complete runtime as ready",()=>expect(assessRuntime(complete,"2026-12-28T00:00:00.000Z").overall).toBe("ready"));
 test("blocks when a required primitive is missing",()=>{expect(assessRuntime({...complete,indexedDB:false}).overall).toBe("blocked");expect(assessRuntime({...complete,isSecureContext:false}).overall).toBe("blocked");expect(assessRuntime({...complete,cryptoSubtle:false}).overall).toBe("blocked");});
 test("degrades without optional browser features",()=>{const r=assessRuntime({...complete,broadcastChannel:false,clipboardWrite:false});expect(r.overall).toBe("degraded");expect(r.checks.find(x=>x.capability==="clipboard_write")?.support).toBe("limited");});
 test("does not treat missing touch as a blocker",()=>{const r=assessRuntime({...complete,touchInput:false});expect(r.overall).toBe("degraded");expect(r.checks.find(x=>x.capability==="touch_input")?.required).toBe(false);});
 test("reports reduced-motion as a preference, not a missing API",()=>{expect(assessRuntime(complete).overall).toBe("ready");expect(assessRuntime({...complete,reducedMotion:true}).preferences.reducedMotion).toBe(true);});
});
