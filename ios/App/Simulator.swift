#if DEBUG && targetEnvironment(simulator)
import WebKit
import UIKit

@MainActor enum SimulatorCheck {
    static func diagnostic(_ event: String) {
        let args = ProcessInfo.processInfo.arguments
        guard let index = args.firstIndex(of: "-StudioTest"), index+1 < args.count, ["create","reopen"].contains(args[index+1]) else { return }
        let path = URL.documentsDirectory.appendingPathComponent("progress-" + args[index+1] + ".txt")
        try? event.write(to: path, atomically: true, encoding: .utf8)
    }
    static func run(in web: WKWebView) {
        let args = ProcessInfo.processInfo.arguments
        guard let i = args.firstIndex(of: "-StudioTest"), i + 1 < args.count else { return }
        let mode = args[i+1]
        guard ["create","reopen"].contains(mode) else { return }
        let result = URL.documentsDirectory.appendingPathComponent("test-\(mode).txt")
        func write(_ message: String) {
            try? message.write(to: result, atomically: true, encoding: .utf8)
        }
        write("Testing \(mode)")
        diagnostic("didFinish")
        do {
            guard StudioFiles.range("bytes=-3", count: 7) == 4..<7,
                  StudioFiles.range("bytes=1-20", count: 7) == 1..<7,
                  StudioFiles.range("bytes=8-", count: 7) == nil,
                  StudioFiles.range("bytes=2-1", count: 7) == nil,
                  !StudioFiles.isPage(URL(string: "https://studio.local/index.html")),
                  let chip = StudioColor("#ac0156"), StudioColor("#12345z") == nil else {
                return write("FAIL native input checks")
            }
            let image = UIGraphicsImageRenderer(size: CGSize(width: 30, height: 30)).image { context in
                UIColor.red.setFill()
                context.fill(CGRect(x: 0, y: 0, width: 30, height: 30))
            }
            guard let cg = image.cgImage, PhotoSample.sample(cg) == ["#FF0000"] else {
                return write("FAIL photo colors")
            }
            var book = try ColorBook(file: URL.documentsDirectory.appendingPathComponent("colors.json"))
            if mode == "create" {
                try book.put(chip, keep: true)
                try book.put(chip, keep: true)
            }
            guard book.colors == [chip] else { return write("FAIL native color persistence") }
            if mode == "reopen" { try book.put(chip, keep: false) }
        } catch { return write("FAIL native \(error)") }

        diagnostic("native data checks passed")
        let script = #"""
        const $ = id => document.getElementById(id)
        const wait = async (label, fn) => {
          for (let n=0; n<400; n++) {
            if (fn()) return
            await new Promise(r=>setTimeout(r,80))
          }
          throw new Error(label + ' / ' + document.body.dataset.page + ' / ' +
            $('saved').textContent + ' / ' + $('worksWarn').textContent + ' / ' + $('shotStatus').textContent)
        }
        await wait('works', ()=>$('worksWarn').textContent)
        if ($('worksNote').classList.contains('urgent')) throw new Error('no persistent storage')
        if (mode === 'create') {
          if ((await fetch('./book.json').then(r=>r.json())).length !== 4) throw new Error('book')
          if (!await window.webkit.messageHandlers.studio.postMessage({action:'keep',value:'#C34D80'})) throw new Error('bridge')
          $('goLearn').click()
          await wait('learn', ()=>document.body.dataset.page === 'learn')
          const cards = document.querySelectorAll('.setCard')
          if (cards.length < 9) throw new Error('samples')
          cards[0].click()
          await $('setPhoto').querySelector('img').decode()
          $('setOpen').click()
        } else {
          await wait('reopen', ()=>document.querySelectorAll('.work').length === 1)
          $('resume').click()
        }
        await wait('hand', ()=>document.body.dataset.page === 'make' && $('load').hidden && $('workName').textContent)
        const canvas = document.querySelector('#viewport canvas')
        if (!canvas || canvas.width<100) throw new Error('no render')
        if (mode === 'create') {
          document.querySelector('#tabs button:nth-child(2)').click()
          const current = ()=>document.querySelector('#reflection .on').innerText
          const original = current()
          document.querySelector('#reflection button:'+(original==='弱め'?'last':'first')+'-child').click()
          if (current()===original) throw new Error('edit')
          $('undo').click()
          if (current()!==original) throw new Error('undo')
          $('redo').click()
          if (current()===original) throw new Error('redo')
          localStorage.setItem('test-reflection',current())
        } else {
          document.querySelector('#tabs button:nth-child(2)').click()
          if (document.querySelector('#reflection .on').innerText!==localStorage.getItem('test-reflection')) throw new Error('wrong color finish')
        }
        await wait('saved', ()=>$('saved').textContent==='保存済み')
        $('openShoot').click()
        document.querySelector('#frames button:nth-child(7)').click()
        document.querySelector('#tones button:last-child').click()
        await wait('shot', ()=>$('saveShot').hasAttribute('href'))
        const im=$('photograph')
        await im.decode()
        const blob=await fetch($('saveShot').href).then(r=>r.blob())
        if(im.naturalWidth!==1200||im.naturalHeight!==1500||blob.type!=='image/png'||blob.size<10000) throw new Error('photo')
        const png=await new Promise(r=>{ const f=new FileReader; f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(blob) })
        return {png,mode,draw:canvas.getContext('webgl2')?'WebGL2':'CPU',name:$('workName').textContent}
        """#
        var finished = false
        Task { @MainActor in
            for _ in 0..<20 {
                try? await Task.sleep(nanoseconds: 4_000_000_000)
                if finished { break }
                if let value = try? await web.evaluateJavaScript("['page',document.body.dataset.page,location.hash,'status',document.querySelector('#worksWarn')?.textContent, document.querySelector('#saved')?.textContent,document.querySelector('#shotStatus')?.textContent].join(' ')") as? String, !finished {
                    diagnostic(value)
                }
            }
        }
        web.callAsyncJavaScript(script, arguments: ["mode":mode], in: nil, in: .page) { outcome in
            finished = true
            switch outcome {
            case .success(let object):
                guard let dict = object as? [String:Any], let png = dict["png"] as? String,
                      let data = StudioController.checkedPNG(png) else { return write("FAIL image handoff") }
                if mode == "reopen" { web.evaluateJavaScript("document.getElementById('endShoot').click()") }
                write("PASS \(mode) \(dict["name"] ?? "") \(dict["draw"] ?? "") both hands 1200x1500 PNG \(data.count) bytes")
            case .failure(let error): write("FAIL \(mode) \((error as NSError).userInfo)")
            }
        }
    }
}
#endif
