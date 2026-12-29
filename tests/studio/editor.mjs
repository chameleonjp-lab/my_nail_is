import {webkit,chromium} from 'playwright'

export const launch=()=>process.env.CHROMIUM_PATH?
 chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader'],env:{...process.env,LP_NUM_THREADS:'2'}}):
 webkit.launch({timeout:15000})

// These checks exercise the full editor. Wait for the board before opening it.
export async function editor(p){
 await p.waitForSelector('[data-ns=A] .ns-root[aria-busy=false],body[data-ns=D]')
 if(await p.locator('body[data-ns=D]').count())return
 await p.getByRole('button',{name:'その他の操作',exact:true}).click()
 await p.getByRole('button',{name:'従来の編集画面',exact:true}).click()
 await p.waitForSelector('body[data-ns=D]')
}
