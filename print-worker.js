// Classic worker loads the same bundled Three.js as the editor.
self.window=self;
importScripts('./vendor/three.min.js');
self.onmessage=async({data:{p,mm,name,multi,n}})=>{
  try{
    const {figurine}=await import('./print.js?v=45');
    const file=await figurine(p,mm,name,multi,percent=>postMessage({percent}),n);
    postMessage({file});
  }catch(error){postMessage({error:error.message})}
};
