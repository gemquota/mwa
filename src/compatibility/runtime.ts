export type RuntimeCapability = "secure_context" | "indexed_db" | "crypto_subtle" | "broadcast_channel" | "resize_observer" | "intersection_observer" | "pointer_events" | "touch_input" | "clipboard_write" | "service_worker" | "reduced_motion";
export type RuntimeSupport = "supported" | "limited" | "unavailable";
export interface RuntimeEnvironment { isSecureContext:boolean; indexedDB:boolean; cryptoSubtle:boolean; broadcastChannel:boolean; resizeObserver:boolean; intersectionObserver:boolean; pointerEvents:boolean; touchInput:boolean; clipboardWrite:boolean; serviceWorker:boolean; reducedMotion:boolean; }
export interface RuntimeCheck { capability:RuntimeCapability; support:RuntimeSupport; required:boolean; detail:string; }
export interface RuntimeReport { target:"mwa-browser/1"; overall:"ready"|"degraded"|"blocked"; checks:RuntimeCheck[]; checkedAt:string; }
const required:RuntimeCapability[]=["secure_context","indexed_db","crypto_subtle"];
const descriptions:Record<RuntimeCapability,string>={
 secure_context:"Secure context is required for cryptographic and privileged browser APIs.",
 indexed_db:"IndexedDB is required for the local workspace cache.",
 crypto_subtle:"Web Crypto subtle API is required for browser-side cryptographic operations.",
 broadcast_channel:"Cross-tab coordination is unavailable; single-tab operation remains possible.",
 resize_observer:"Responsive container observation is unavailable; layout falls back to CSS viewport rules.",
 intersection_observer:"Visibility observation is unavailable; lazy work may run eagerly.",
 pointer_events:"Pointer Events are unavailable; some unified mouse/touch interactions may degrade.",
 touch_input:"No touch input was detected; mouse, keyboard and assistive input remain supported.",
 clipboard_write:"Clipboard writing is unavailable; copy actions must offer a manual fallback.",
 service_worker:"Service workers are unavailable; offline caching and background delivery are unavailable.",
 reduced_motion:"The operating system has not requested reduced motion."
};
export function assessRuntime(environment:RuntimeEnvironment,checkedAt=new Date().toISOString()):RuntimeReport {
 const values:Record<RuntimeCapability,boolean>={secure_context:environment.isSecureContext,indexed_db:environment.indexedDB,crypto_subtle:environment.cryptoSubtle,broadcast_channel:environment.broadcastChannel,resize_observer:environment.resizeObserver,intersection_observer:environment.intersectionObserver,pointer_events:environment.pointerEvents,touch_input:environment.touchInput,clipboard_write:environment.clipboardWrite,service_worker:environment.serviceWorker,reduced_motion:environment.reducedMotion};
 const checks=(Object.keys(values) as RuntimeCapability[]).map(capability=>{const supported=values[capability];const isRequired=required.includes(capability);return {capability,support:supported?"supported" as const:isRequired?"unavailable" as const:"limited" as const,required:isRequired,detail:descriptions[capability]};});
 const blocked=checks.some(x=>x.required&&x.support==="unavailable");
 return {target:"mwa-browser/1",overall:blocked?"blocked":checks.some(x=>x.support==="limited")?"degraded":"ready",checks,checkedAt};
}
export function detectRuntimeEnvironment(root:Window=window):RuntimeEnvironment {
 const nav=root.navigator;const css=root.CSS;
 return {isSecureContext:root.isSecureContext,indexedDB:typeof root.indexedDB!=="undefined",cryptoSubtle:typeof root.crypto?.subtle!=="undefined",broadcastChannel:typeof root.BroadcastChannel!=="undefined",resizeObserver:typeof root.ResizeObserver!=="undefined",intersectionObserver:typeof root.IntersectionObserver!=="undefined",pointerEvents:typeof root.PointerEvent!=="undefined",touchInput:(nav.maxTouchPoints??0)>0||"ontouchstart" in root,clipboardWrite:typeof nav.clipboard?.writeText==="function",serviceWorker:"serviceWorker" in nav,reducedMotion:css?.media?.("(prefers-reduced-motion: reduce)").matches??false};
}
