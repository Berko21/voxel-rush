import {writeFileSync} from 'node:fs'
const glyph={
 V:'M0 0H3V7H5V0H8V7H7V9H6V10H2V9H1V7H0Z',
 O:'M1 0H7V1H8V9H7V10H1V9H0V1H1ZM3 2V8H5V2Z',
 X:'M0 0H3V3H5V0H8V3H7V4H6V6H7V7H8V10H5V7H3V10H0V7H1V6H2V4H1V3H0Z',
 E:'M0 0H8V2.4H3V3.9H7V6.1H3V7.6H8V10H0Z',
 L:'M0 0H3V7.5H8V10H0Z',
 R:'M0 0H7V1H8V5H7V6H6V7H7V8H8V10H5V8H4V6.5H3V10H0ZM3 2.2V4.3H5V2.2Z',
 U:'M0 0H3V7.5H5V0H8V9H7V10H1V9H0Z',
 S:'M1 0H8V2.4H3V3.8H7V4.8H8V9H7V10H0V7.6H5V6.2H1V5.2H0V1H1Z',
 H:'M0 0H3V3.7H5V0H8V10H5V6.3H3V10H0Z'
}
let defs='',body=''
for(let i=0;i<2;i++){
 let word=i?'RUSH':'VOXEL',arts=[...word].map((l,j)=>'<path transform="translate('+j*8.95+' 0)" d="'+glyph[l]+'"/>').join('')
 let grain=''
 for(let j=0;j<170;j++)grain+='<rect x="'+Math.random()*44+'" y="'+Math.random()*10+'" width="'+(.2+Math.random()*.6)+'" height=".34" fill="'+(j%2?'white':'#321c42')+'" opacity=".1"/>'
 defs+='<g id="w'+i+'">'+arts+'</g><clipPath id="c'+i+'">'+arts+'</clipPath><linearGradient id="g'+i+'" x2="0" y2="100%"><stop stop-color="'+(i?'#ffaf2d':'#fffef6')+'"/><stop offset=".53" stop-color="'+(i?'#ff8018':'#fff')+'"/><stop offset=".54" stop-color="'+(i?'#ff6813':'#e4e5ed')+'"/><stop offset="1" stop-color="'+(i?'#ff5112':'#d2d3df')+'"/></linearGradient>'
 let use='<use href="#w'+i+'" '
 body+='<g transform="translate('+(i?'1.5 12.35) scale(1.22 1.02)':'1.5 1)')+'">'+use+'y=".95" stroke="#0b0b18" stroke-width="1.55"/>'+use+'stroke="#0b0b18" stroke-width="1.35"/>'+use+'y="1.05" fill="'+(i?'#a02b12':'#727697')+'"/>'+use+'fill="url(#g'+i+')"/><g clip-path="url(#c'+i+')">'+use+'fill="none" stroke="'+(i?'#ffd456':'white')+'" stroke-width=".28"/>'+grain+'</g></g>'
}
writeFileSync('public/logo.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 47 24.8"><defs>'+defs+'</defs>'+body+'</svg>')
