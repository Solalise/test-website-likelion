// Backward-compatible entry point. Initialization now lives in lazy runtime/DB modules.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','--hostname','127.0.0.1','--port','4000'],{stdio:'inherit',env:process.env,windowsHide:true});
child.on('exit',code=>process.exit(code??1));
for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>child.kill(signal));
