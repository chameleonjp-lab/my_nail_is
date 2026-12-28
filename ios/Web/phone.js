// Included only in the signed application resources, after the unchanged editor.
(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const send = (action, value = '') => window.webkit.messageHandlers.studio.postMessage({action, value})
  const explain = error => error?.message || '操作を完了できませんでした。'
  const color = value => /^#[\da-f]{6}$/i.test(value)
  function apply(hex) {
    if (!color(hex) || !$('mix').open) return
    $('target').value = hex
    $('target').dispatchEvent(new Event('input', {bubbles: true}))
    $('photoMsg').textContent = hex + ' を選びました'
  }
  const bind = (id, action) => {
    $(id).onclick = async () => {
      if ($(id).disabled) return
      $(id).disabled = true
      try { await action() }
      catch (e) {
        if ($('mix').open) $('photoMsg').textContent = explain(e)
        else alert(explain(e))
      } finally { $(id).disabled = false }
    }
  }
  bind('aboutApp', () => send('info'))
  bind('openPalette', () => send('colors'))
  bind('usePalette', async () => apply(await send('colors', 'pick')))
  bind('saveColor', async () => {
    const hex = $('newHex').textContent
    if (!color(hex)) return
    await send('keep', hex)
    $('photoMsg').textContent = hex + ' をマイカラーに残しました'
  })
  const row = $('suggestions')
  let ticket = 0
  function clear() {
    ++ticket
    row.replaceChildren()
    row.hidden = true
  }
  $('removePhoto').addEventListener('click', clear)
  $('mix').addEventListener('close', clear)
  bind('pickPhoto', async () => {
    const id = ++ticket
    const sample = await send('pick')
    if (!sample || id !== ticket || !$('mix').open) return
    const bytes = Uint8Array.from(atob(sample.png), c => c.charCodeAt(0))
    const picture = new File([bytes], 'sample.png', {type:'image/png'})
    // Reuse the editor's median sample, color matching, and pixel picking.
    await $('photo').onchange({target:{files:[picture]}})
    if (id !== ticket || !$('mix').open || $('shot').hidden) return
    const chips = sample.colors.filter(color).map(hex => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('aria-label', hex + ' を使う')
      b.style.backgroundColor = hex
      b.onclick = () => apply(hex)
      return b
    })
    row.replaceChildren(...chips)
    row.hidden = !chips.length
    $('photoMsg').textContent = chips.length ? '候補色か写真をタップ' : '写真をタップして色を選択'
  })

  // A message is valid only for the currently decoded photograph.
  const save = $('saveShot'), share = $('shareShot'), status = $('shotStatus')
  let writing = false
  function state() {
    const ready = !!save.getAttribute('href')
    save.setAttribute('aria-disabled', String(!ready || writing))
    share.disabled = !ready || writing
    if (share.hidden) share.hidden = false
  }
  save.textContent = '写真に保存'
  new MutationObserver(state).observe(save, {attributes:true, attributeFilter:['href']})
  new MutationObserver(state).observe(share, {attributes:true, attributeFilter:['hidden']})
  state()
  function encode(blob) {
    return new Promise((resolve,reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('写真を読み込めませんでした。'))
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.readAsDataURL(blob)
    })
  }
  function handle(action) {
    return async e => {
      e.preventDefault()
      e.stopImmediatePropagation()
      const url = save.getAttribute('href')
      const valid = () => $('shoot').open && save.getAttribute('href') === url && $('photograph').src === url
      if (writing || !url?.startsWith('blob:') || !valid()) return
      writing = true
      state()
      status.textContent = action === 'save' ? '保存中…' : '共有の準備中…'
      try {
        const data = await (await fetch(url)).blob()
        const png = await encode(data)
        if (!valid()) return
        const completed = await send(action, png)
        if (valid()) status.textContent = completed ? (action === 'save' ? '写真に保存しました' : '共有しました') : '共有を取り消しました'
      } catch (error) {
        if (valid()) status.textContent = explain(error)
      } finally {
        writing = false
        state()
      }
    }
  }
  save.addEventListener('click', handle('save'), true)
  share.addEventListener('click', handle('share'), true)
  // Preserve the original feedback on storage failure. Never silently report
  // that a temporary drawing was saved.
  const note = $('worksNote')
  function copy() {
    if (note.classList.contains('urgent')) {
      if ($('worksWarn').textContent.includes('ブラウザ')) {
        $('worksWarn').textContent = '作品を保存できません'
        $('worksWhy').textContent = '閉じると編集内容が消えます。写真に保存してください。'
        $('worksHow').textContent = ''
      }
      return
    }
    if (!$('worksWarn').textContent.includes('写真でも')) return
    $('worksWarn').textContent = '作品はこのアプリに保存されます'
    $('worksWhy').textContent = 'アプリを削除すると作品も消えます。大切な作品は写真にも残しましょう。'
    $('worksHow').textContent = 'Safariで作った作品はここには表示されません。'
  }
  new MutationObserver(copy).observe(note, {subtree:true, childList:true})
  copy()
})()
