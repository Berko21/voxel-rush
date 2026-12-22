import './globals.css'
export const metadata={title:'Voxel Rush | Арена выживания',description:'Выживай в ночном городе один или с напарником. Улучшай оружие и побеждай боссов.',icons:{icon:'/favicon.svg'}}
export const viewport={width:'device-width',initialScale:1,maximumScale:1,userScalable:false,viewportFit:'cover',themeColor:'#101225'}
export default function Root({children}:{children:React.ReactNode}){return <html lang="ru"><body>{children}</body></html>}
