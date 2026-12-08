const fs=require('fs'),vm=require('vm');const ctx={console};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['dist/aqua-specs.js','dist/aqua-board.js']) vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
vm.runInContext('globalThis.S=AQUA_SPECS;globalThis.B=AQ_BOARD;',ctx);
const S=ctx.S,B=ctx.B;
for(const id of ['M06-Q03','M06-Q07','M06-Q10']){
  const st=B.create(S[id]); console.log(id,'init',JSON.stringify(B.result(st)));
  const r=B.applySolution(S[id]); console.log(id,'sol',JSON.stringify(r.result),'state',JSON.stringify({cells:r.state.cells,placed:r.state.placed,valveDir:r.state.valveDir,paths:{blue:[...r.state.paths.blue],red:[...r.state.paths.red]}}));
}
