"use client"
import {useEffect} from 'react'
const icons={
 sound:'M1 6H4V5H5V4H6V3H8V13H6V12H5V11H4V10H1ZM10 5H11V6H12V10H11V11H10ZM12 2H13V3H14V5H15V11H14V13H13V14H12V12H13V10H14V6H13V4H12Z',
 expand:'M1 1H7V3H3V7H1ZM9 1H15V7H13V3H9ZM1 9H3V13H7V15H1ZM13 9H15V15H9V13H13Z',
 play:'M3 1H5V2H7V3H9V4H11V5H13V6H15V10H13V11H11V12H9V13H7V14H5V15H3Z',
 edit:'M2 11H3V10H4V9H5V8H6V7H7V6H8V5H9V4H10V5H11V6H12V7H11V8H10V9H9V10H8V11H7V12H6V13H5V14H2ZM11 3V2H12V1H14V2H15V4H14V5H13V4H12V3Z',
 cup:'M4 1H12V2H15V7H14V8H11V9H10V10H9V12H11V13H12V15H4V13H5V12H7V10H6V9H5V8H2V7H1V2H4ZM3 4V6H4V4ZM12 4V6H13V4Z',
 gun:'M0 6H4V5H7V4H8V5H12V4H13V6H16V7H13V8H10V10H11V12H9V11H8V9H6V11H4V9H3V8H2V9H0Z',
 keys:'M0 3H16V13H0ZM2 5V6H4V5ZM5 5V6H7V5ZM8 5V6H10V5ZM11 5V6H14V5ZM2 7V8H5V7ZM6 7V8H8V7ZM9 7V8H11V7ZM12 7V8H14V7ZM4 10V11H12V10Z',
 book:'M0 2H6V3H10V2H16V14H10V15H6V14H0ZM2 4V12H6V13H7V5H6V4ZM9 5V13H10V12H14V4H10V5Z',
 share:'M11 1H15V5H11V4H10V5H8V6H6V7H5V9H6V10H8V11H10V12H11V11H15V15H11V14H9V13H7V12H5V11H3V10H1V6H3V5H5V4H7V3H9V2H11Z',
 pause:'M3 2H7V14H3ZM9 2H13V14H9Z',
 close:'M2 2H5V4H7V6H9V4H11V2H14V5H12V7H10V9H12V11H14V14H11V12H9V10H7V12H5V14H2V11H4V9H6V7H4V5H2Z'
}
function I({id}:{id:keyof typeof icons}){return <svg className={id} viewBox="0 0 16 16" aria-hidden><path fill="currentColor" fillRule="evenodd" d={icons[id]}/></svg>}
export default function Page(){
 useEffect(() => { void import('../game/main.js') }, [])
 return <main>
 <div id="lobby"><div id="embers"/>
 <section className="menu"><img className="logo" src="/logo.svg" alt="Voxel Rush" draggable="false"/>
 <div className="profile"><button id="suit" aria-label="Выбрать скин" title="Выбрать скин"><svg viewBox="0 0 24 22"><path fill="currentColor" d="M3 8L7 2H17L21 8L19 17L15 20L13 16H11L9 20L5 17ZM5 9L8 13H16L19 9Z" fillRule="evenodd"/></svg></button><label className="name"><input id="nick" maxLength={16} autoComplete="off" placeholder="Твой ник" aria-label="Твой ник" spellCheck={false}/><I id="edit"/></label></div>
 <div className="modes"><button className="orange" id="start"><I id="play"/>Соло</button><button id="duo"><svg viewBox="0 0 24 20"><path fill="currentColor" d="M4 1H10V8H4ZM14 1H20V8H14ZM1 11H12V19H1ZM14 11H23V19H14Z"/></svg>Вдвоём</button></div>
 <div className="two"><button id="ranks"><I id="cup"/>Топ-5</button><button id="armory"><I id="gun"/>Арсенал</button></div>
 </section>
 <footer><button id="help" aria-label="Управление"><I id="keys"/><span>Управление</span></button><button id="collection"><I id="book"/>Энциклопедия</button><button id="share" aria-label="Поделиться"><I id="share"/><span>Поделиться</span></button></footer>
 </div>
 <div id="tools"><button id="graphics"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 2H4V1H6V2H15V4H6V5H4V4H1ZM1 7H10V6H12V7H15V9H12V10H10V9H1ZM1 12H6V11H8V12H15V14H8V15H6V14H1Z"/></svg>Графика</button><button id="sound" aria-label="Звук"><I id="sound"/></button><button id="full" aria-label="На весь экран"><I id="expand"/></button></div>
 <div id="screen" hidden/>
 <div id="hud" hidden><div id="dialogue"/><div id="unlock" role="status" hidden/>
 <button id="helpAlly" hidden/><button id="markTarget" aria-label="Поставить метку" hidden>◎</button><div id="markers" hidden/>
 <div id="evade" hidden/><div id="partner" hidden/><div id="network" hidden/><div id="vignette"/><canvas id="radar" width="192" height="192"/><div id="bossbar"/><div id="alarm" hidden/>
 <button id="toss" aria-label="Граната" title="Бросить гранату (G)"><svg viewBox="0 0 20 22"><path fill="#e3ebf9" d="M6 1h9v2h2v3h2v6h-2V8h-2V5h-3v3H7V4h-1Z"/><path fill="#a6bf56" d="M5 7h9v2h2v9h-2v2H5v-2H3V9h2Z"/><path fill="#ffbf38" d="M3 11h13v3H3Z"/></svg><span id="amount"/><kbd>G</kbd></button><div id="health" className="hudbox"/><div id="stats" className="hudbox"/>
 <button id="pause" aria-label="Пауза"><I id="pause"/></button>
 <button id="mouseCapture" type="button" hidden>Клик для обзора мышью</button>
 <div id="aim"><i/><i/><i/><i/></div><div id="ping"/><div id="threat"/><div id="message"/>
 <button id="ammo" className="hudbox" aria-label="Сменить оружие"/>
 <div id="mobile"><div id="stick"><b/></div><button id="shoot" aria-label="Огонь">◎</button><button id="reload" aria-label="Перезарядка">⟳</button><button id="jump" aria-label="Прыжок">▲</button></div>
 </div>
 <div id="overlay" hidden><section id="panel"><button id="close" aria-label="Закрыть"><I id="close"/></button><div id="modal"/></section></div>
 <div id="notice" hidden role="status"/>
 </main>
}
