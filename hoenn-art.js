// Normal artwork banks are built directly from the trainer's supplied images.
const hoennArt = (() => {
  const banks=new Map(), images=new Map();
  return function(id,form=0){
    if(id<252||id>386||!validForm(id,form))return Promise.reject(Error("Unknown Hoenn artwork"));
    const n=formsOf(id)[form].asset??id-252,index=n%10,bank=Math.floor(n/10);
    if(!banks.has(bank))banks.set(bank,fetch("assets/hoenn-art"+bank+".bin").then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{banks.delete(bank);throw e}));
    if(!images.has(n))images.set(n,banks.get(bank).then(bytes=>{
      const table=new DataView(bytes),start=table.getUint32(index*4,true),end=table.getUint32((index+1)*4,true);
      if(start>=end||end>bytes.byteLength)throw Error("Invalid artwork bank");
      return URL.createObjectURL(new Blob([bytes.slice(start,end)],{type:"image/webp"}));
    }).catch(e=>{images.delete(n);throw e}));
    return images.get(n);
  }
})();
