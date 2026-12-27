import {describe,expect,it} from "bun:test";
import {advanceCircuit,circuitAllowsRequest,credentialMayBeUsed,makeDeadLetter,replayAllowed,retryDelay,shouldRetryFailure} from "./resilience";
describe("integration resilience",()=>{
 it("bounds exponential backoff and jitter",()=>{expect(retryDelay(3,{baseDelayMs:100,maxDelayMs:5000,maxAttempts:5},.2)).toBe(480);expect(retryDelay(20,{baseDelayMs:100,maxDelayMs:500,maxAttempts:5})).toBe(500);});
 it("does not retry authorization or validation failures",()=>{expect(shouldRetryFailure("transient",2,{baseDelayMs:1,maxDelayMs:2,maxAttempts:3})).toBe(true);expect(shouldRetryFailure("auth",1,{baseDelayMs:1,maxDelayMs:2,maxAttempts:3})).toBe(false);});
 it("opens, cools down and permits a half-open probe",()=>{const open=advanceCircuit({state:"closed",failures:1},100,2,1000,false);expect(open.state).toBe("open");expect(circuitAllowsRequest(open,1099).allowed).toBe(false);expect(circuitAllowsRequest(open,1100).next.state).toBe("half_open");});
 it("closes circuit on success",()=>expect(advanceCircuit({state:"half_open",failures:3},5,2,10,true)).toEqual({state:"closed",failures:0}));
 it("rejects stale or revoked credentials and duplicate replays",()=>{expect(credentialMayBeUsed({version:2},2)).toBe(true);expect(credentialMayBeUsed({version:1},2)).toBe(false);expect(credentialMayBeUsed({version:2,revokedAt:"now"},2)).toBe(false);expect(replayAllowed(["k"],"k")).toBe(false);});
 it("validates dead-letter metadata",()=>{expect(makeDeadLetter("d",{x:1},3,"timeout",new Date().toISOString(),"rk").attempts).toBe(3);expect(()=>makeDeadLetter("",{},0,"","bad","")).toThrow();});
});
