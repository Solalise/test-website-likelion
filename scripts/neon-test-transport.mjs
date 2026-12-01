// Loaded ONLY by test:deploy. Redirect the dummy Neon endpoint to local PostgreSQL.
const origin=process.env.VULNBOARD_TEST_TRANSPORT_ORIGIN;
if(!origin||new URL(origin).hostname!=='127.0.0.1'||!process.env.DATABASE_URL?.includes('test-only'))
 throw Error('This transport is restricted to the isolated deployment test.');
const originalFetch=globalThis.fetch;
globalThis.fetch=(input,options)=>{
 const url=String(input instanceof Request?input.url:input);
 if(new URL(url).hostname.endsWith('.neon.tech')) return originalFetch(origin+'/sql',options);
 return originalFetch(input,options);
};
