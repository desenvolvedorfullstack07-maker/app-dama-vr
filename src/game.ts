export type Piece = 0 | 1 | 2 | -1 | -2;
export type Board = Piece[][];
export interface Move { from: [number, number]; to: [number, number]; captures: [number, number][]; }
export const sign = (p: Piece) => (p > 0 ? 1 : p < 0 ? -1 : 0);
export function initialBoard(): Board {
  const b: Board = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = -1;
  for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = 1;
  return b;
}
const inside = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const dirs = [[-1,-1],[-1,1],[1,-1],[1,1]] as const;
export function movesFor(b: Board, r: number, c: number): Move[] {
  const p = b[r][c]; if (!p) return [];
  const s = sign(p), king = Math.abs(p) === 2, caps: Move[] = [], quiet: Move[] = [];
  for (const [dr, dc] of dirs) {
    if (king) {
      let i = 1;
      while (inside(r + dr*i, c + dc*i) && b[r+dr*i][c+dc*i] === 0) { quiet.push({from:[r,c],to:[r+dr*i,c+dc*i],captures:[]}); i++; }
      if (inside(r+dr*i,c+dc*i) && sign(b[r+dr*i][c+dc*i]) === -s) {
        const er=r+dr*i, ec=c+dc*i; let j=i+1;
        while (inside(r+dr*j,c+dc*j) && b[r+dr*j][c+dc*j]===0) { caps.push({from:[r,c],to:[r+dr*j,c+dc*j],captures:[[er,ec]]}); j++; }
      }
    } else {
      if (dr === (s === 1 ? -1 : 1) && inside(r+dr,c+dc) && b[r+dr][c+dc]===0)
        quiet.push({from:[r,c],to:[r+dr,c+dc],captures:[]});
      const er=r+dr, ec=c+dc, lr=r+2*dr, lc=c+2*dc;
      if (inside(lr,lc) && sign(b[er][ec])===-s && b[lr][lc]===0)
        caps.push({from:[r,c],to:[lr,lc],captures:[[er,ec]]});
    }
  }
  return caps.length ? caps : quiet;
}
export function allMoves(b: Board, s: number): Move[] {
  let all: Move[] = [];
  for (let r=0;r<8;r++) for (let c=0;c<8;c++) if (sign(b[r][c])===s) all.push(...movesFor(b,r,c));
  const caps = all.filter(m=>m.captures.length);
  return caps.length ? caps : all;
}
export function applyMove(b: Board, m: Move): Board {
  const n = b.map(row=>[...row]) as Board;
  let p = n[m.from[0]][m.from[1]];
  n[m.from[0]][m.from[1]] = 0;
  for (const [r,c] of m.captures) n[r][c]=0;
  if (p===1 && m.to[0]===0) p=2;
  if (p===-1 && m.to[0]===7) p=-2;
  n[m.to[0]][m.to[1]]=p;
  return n;
}
export function winner(b: Board): number {
  const has=(s:number)=>b.flat().some(p=>sign(p)===s);
  if (!has(-1) || allMoves(b,-1).length===0) return 1;
  if (!has(1) || allMoves(b,1).length===0) return -1;
  return 0;
}
export function cpuMove(b: Board): Move | null {
  const ms = allMoves(b,-1); if(!ms.length) return null;
  const scored = ms.map(m=>{
    const nb=applyMove(b,m);
    let score = m.captures.length*10 + Math.random()*3;
    score += nb.flat().reduce<number>((a,p)=>a+(p===-2?5:p===-1?3:p===2?-5:p===1?-3:0),0);
    if (allMoves(nb,1).some(x=>x.captures.length)) score-=4;
    return {m,score};
  }).sort((a,b2)=>b2.score-a.score);
  return scored[0].m;
}
export const level = (wins:number)=> wins>=30?'Diamante':wins>=15?'Ouro':wins>=5?'Prata':'Bronze';
