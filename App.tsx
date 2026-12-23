import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ScrollView, useWindowDimensions, Alert, Share } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { Board, Move, initialBoard, allMoves, applyMove, cpuMove, winner, level, sign } from './src/game';

const GOLD='#FFD700', RED='#E50914', BG='#0A0A0A';
export default function App(){
  const {width}=useWindowDimensions(); const cell=Math.min((width-24)/8,64);
  const [screen,setScreen]=useState<'home'|'mesa'|'jogo'|'ranking'>('home');
  const [chips,setChips]=useState(1000); const [wins,setWins]=useState(0); const [losses,setLosses]=useState(0);
  const [bet,setBet]=useState(50); const [board,setBoard]=useState<Board>(initialBoard());
  const [sel,setSel]=useState<[number,number]|null>(null); const [turn,setTurn]=useState(1);
  const [time,setTime]=useState(30); const [chat,setChat]=useState(''); const [sound,setSound]=useState(true);
  const [result,setResult]=useState(''); const [code,setCode]=useState('');
  const busy=useRef(false);
  useEffect(()=>{(async()=>{const c=await AsyncStorage.getItem('chips'); if(c!==null)setChips(+c);
    setWins(+(await AsyncStorage.getItem('wins')||0)); setLosses(+(await AsyncStorage.getItem('losses')||0));})();},[]);
  const save=async(c:number,w=wins,l=losses)=>{setChips(c);setWins(w);setLosses(l);
    await AsyncStorage.multiSet([['chips',String(c)],['wins',String(w)],['losses',String(l)]]);};
  useEffect(()=>{ if(screen!=='jogo'||result||turn!==1) return; setTime(30);
    const t=setInterval(()=>setTime(x=>{ if(x<=1){clearInterval(t); finish(-1,'Tempo esgotado!'); return 0;} return x-1;}),1000);
    return ()=>clearInterval(t); },[screen,turn,result,board]);
  async function bonus(){ const last=+(await AsyncStorage.getItem('bonus')||0);
    if(Date.now()-last<86400000){Alert.alert('Bônus diário','Volte em 24h para ganhar mais 100 fichas grátis.');return;}
    await AsyncStorage.setItem('bonus',String(Date.now())); save(chips+100); Alert.alert('🎁 +100 fichas grátis!'); }
  function start(b:number){ if(chips<b){Alert.alert('Fichas insuficientes','Pegue o bônus diário grátis.');return;}
    setBet(b); setBoard(initialBoard()); setSel(null); setTurn(1); setResult(''); setChat(''); setScreen('jogo'); }
  function finish(w:number,msg=''){ if(result)return;
    if(w===1){save(chips+bet,wins+1,losses); setResult(`👑 VOCÊ VENCEU! +${bet} fichas 🎉`);}
    else if(w===-1){save(Math.max(0,chips-bet),wins,losses+1); setResult(`VOCÊ PERDEU! -${bet} fichas ${msg}`);} }
  function cpuTurn(b:Board){ setTurn(-1);
    setTimeout(()=>{ let cur=b;
      for(let i=0;i<6;i++){ const m=cpuMove(cur); if(!m)break; cur=applyMove(cur,m);
        const cont=m.captures.length && allMoves(cur,-1).some(x=>x.captures.length&&x.from[0]===m.to[0]&&x.from[1]===m.to[1]);
        if(!cont)break; const next=allMoves(cur,-1).filter(x=>x.captures.length&&x.from[0]===m.to[0]&&x.from[1]===m.to[1]);
        cur=applyMove(cur,next[0]); }
      setBoard(cur); const w=winner(cur); if(w)finish(w); else setTurn(1); busy.current=false;
    },700); }
  function tap(r:number,c:number){ if(turn!==1||result||busy.current)return;
    const legal=allMoves(board,1);
    if(sel){ const m=legal.find(x=>x.from[0]===sel[0]&&x.from[1]===sel[1]&&x.to[0]===r&&x.to[1]===c);
      if(m){ const nb=applyMove(board,m); setBoard(nb); setSel(null);
        const cont=m.captures.length&&allMoves(nb,1).some(x=>x.captures.length&&x.from[0]===r&&x.from[1]===c);
        if(cont){setSel([r,c]);return;}
        const w=winner(nb); if(w){finish(w);return;} busy.current=true; cpuTurn(nb); return; } }
    if(sign(board[r][c])===1 && legal.some(x=>x.from[0]===r&&x.from[1]===c)) setSel([r,c]); else setSel(null); }
  const targets=sel?allMoves(board,1).filter(m=>m.from[0]===sel[0]&&m.from[1]===sel[1]).map(m=>m.to):[];
  const Btn=({t,on,red}:any)=>(<TouchableOpacity style={[s.btn,red&&{backgroundColor:RED}]} onPress={on}><Text style={s.btnT}>{t}</Text></TouchableOpacity>);
  if(screen==='home') return (<ScrollView style={s.root} contentContainerStyle={s.pad}><StatusBar style="light"/>
    <Image source={require('./assets/logo.png')} style={{width:Math.min(width-40,340),height:Math.min(width-40,340),alignSelf:'center',borderRadius:24}}/>
    <Text style={s.title}>DAMA VR</Text><Text style={s.sub}>🪙 {chips} fichas grátis • Nível {level(wins)}</Text>
    <Text style={s.note}>Fichas virtuais para diversão. Sem dinheiro real.</Text>
    <Btn t="▶ Jogar Contra o Computador" red on={()=>setScreen('mesa')}/>
    <Btn t="🌐 Jogar Online (sala por código)" on={()=>{setCode('VR'+Math.floor(1000+Math.random()*9000));setScreen('mesa');}}/>
    <Btn t="🏆 Ranking" on={()=>setScreen('ranking')}/>
    <Btn t="🎁 Ganhar 100 fichas grátis todo dia" on={bonus}/>
    <Text style={s.note}>por Francis da Silva</Text></ScrollView>);
  if(screen==='mesa') return (<View style={[s.root,s.pad]}><StatusBar style="light"/>
    <Text style={s.title}>Escolha a mesa</Text>{code?<Text style={s.sub}>Código da sala: {code} — compartilhe com um amigo</Text>:null}
    {[10,50,100,500].map(v=><Btn key={v} t={`🪙 ${v} fichas`} red={v===50} on={()=>start(v)}/>)}
    <Btn t="Voltar" on={()=>setScreen('home')}/></View>);
  if(screen==='ranking') return (<View style={[s.root,s.pad]}><StatusBar style="light"/>
    <Text style={s.title}>🏆 Ranking</Text>
    <Text style={s.row}>1. Você — {chips} fichas • {wins} vitórias • {level(wins)}</Text>
    <Text style={s.row}>2. Computador — {losses} vitórias contra você</Text>
    <Text style={s.note}>Bronze → Prata (5) → Ouro (15) → Diamante (30 vitórias)</Text>
    <Btn t="Voltar" on={()=>setScreen('home')}/></View>);
  return (<ScrollView style={s.root} contentContainerStyle={s.pad}><StatusBar style="light"/>
    <Text style={s.title}>DAMA VR • Mesa {bet}</Text>
    <Text style={s.sub}>{result||(turn===1?`Sua vez ⏱ ${time}s`:'Computador pensando…')} • 🪙 {chips}</Text>
    {chat?<Text style={s.chat}>💬 {chat}</Text>:null}
    <View style={{alignSelf:'center',borderWidth:6,borderColor:'#8B5A2B',borderRadius:8}}>
    {board.map((row,r)=>(<View key={r} style={{flexDirection:'row'}}>{row.map((p,c)=>{
      const dark=(r+c)%2===1, target=targets.some(t=>t[0]===r&&t[1]===c), selected=sel&&sel[0]===r&&sel[1]===c;
      return (<TouchableOpacity key={c} onPress={()=>tap(r,c)} style={{width:cell,height:cell,backgroundColor:target?'#00FF88':dark?'#5C3317':'#E8C99A',alignItems:'center',justifyContent:'center',borderWidth:selected?3:0,borderColor:GOLD}}>
        {p!==0&&<View style={[s.piece,{width:cell*.78,height:cell*.78,borderRadius:cell,backgroundColor:p>0?RED:'#111',borderColor:p>0?'#FF6B6B':'#888'}]}>
          <Text style={{color:GOLD,fontSize:cell*.4,fontWeight:'900'}}>{Math.abs(p)===2?'♛':''}</Text></View>}
      </TouchableOpacity>);})}</View>))}
    </View>
    <View style={s.rowBtns}>{['Boa jogada!','Vai perder!','GG'].map(t=><TouchableOpacity key={t} style={s.chip} onPress={()=>setChat(t)}><Text style={{color:'#fff',fontWeight:'700'}}>{t}</Text></TouchableOpacity>)}</View>
    {result?<><Btn t="▶ Jogar Novamente" red on={()=>start(bet)}/><Btn t="🏠 Voltar ao Início" on={()=>setScreen('home')}/>
      <Btn t="Compartilhar resultado" on={()=>Share.share({message:result+' no DAMA VR!'})}/></>
    :<><Btn t="🏳 Desistir" on={()=>finish(-1)}/><Btn t="🤝 Pedir Empate" on={()=>Alert.alert('Empate','O computador recusou. Continue jogando!')}/>
      <Btn t={sound?'🔊 Som ligado':'🔇 Som desligado'} on={()=>setSound(!sound)}/></>}
  </ScrollView>);
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:BG},pad:{padding:16,paddingTop:36,gap:12},
title:{color:GOLD,fontSize:34,fontWeight:'900',textAlign:'center'},sub:{color:'#fff',fontSize:19,fontWeight:'800',textAlign:'center'},
note:{color:'#aaa',textAlign:'center'},chat:{color:'#00FF88',textAlign:'center',fontSize:17,fontWeight:'700'},
btn:{backgroundColor:'#1c1c1c',borderWidth:2,borderColor:GOLD,borderRadius:16,padding:17,alignItems:'center'},
btnT:{color:'#fff',fontSize:19,fontWeight:'900',textAlign:'center'},row:{color:'#fff',fontSize:19,padding:14,backgroundColor:'#1c1c1c',borderRadius:12},
piece:{alignItems:'center',justifyContent:'center',borderWidth:3,elevation:6},
rowBtns:{flexDirection:'row',gap:8,justifyContent:'center'},chip:{backgroundColor:'#222',borderRadius:20,paddingVertical:9,paddingHorizontal:14,borderWidth:1,borderColor:GOLD}});
