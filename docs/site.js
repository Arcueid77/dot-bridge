'use strict'

const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const root = document.documentElement
const zh = () => root.lang === 'zh-CN'
const local = (en, cn) => zh() ? cn : en

const meta = one('meta[name=description]')
const englishTitle = document.title
const englishDescription = meta.content
const translations = ['aria-label', 'alt', 'href', 'src'].flatMap(attr => {
  const key = 'data-zh-' + (attr === 'aria-label' ? 'label' : attr)
  return all('[' + key + ']').map(node => ({
    node, attr, en: node.getAttribute(attr), cn: node.getAttribute(key)
  }))
})

function renderLanguage(mode) {
  document.title = local(englishTitle, 'DotBridge — 在八款聊天应用里和同一个 ChatGPT dot 对话')
  meta.content = local(englishDescription, '用开源、自托管的 DotBridge 将已有的 ChatGPT dot 接入飞书、QQ、微信、Telegram、Discord、钉钉、企业微信和 LINE，在原对话里接收回复。')
  for (const { node, attr, en, cn } of translations) {
    const value = local(en, cn)
    if (node.getAttribute(attr) !== value) node.setAttribute(attr, value)
  }
  for (const option of all('[data-lang]')) {
    option.setAttribute('aria-pressed', String(option.dataset.lang === mode))
  }
  one('#copy-result').textContent = ''
}

const locale = one('.locale')
const languages = one('#languages')
const menu = one('.hamburger')
const nav = one('#nav')

function hideMenus(restore = false) {
  for (const toggle of [menu, locale]) {
    if (toggle.getAttribute('aria-expanded') !== 'true') continue
    toggle.setAttribute('aria-expanded', 'false')
    if (restore) toggle.focus({ preventScroll: true })
  }
  languages.hidden = true
  nav.classList.remove('open')
}

for (const toggle of [locale, menu]) {
  toggle.addEventListener('click', () => {
    const opening = toggle.getAttribute('aria-expanded') === 'false'
    hideMenus()
    if (!opening) return
    toggle.setAttribute('aria-expanded', 'true')
    if (toggle === locale) languages.hidden = false
    else nav.classList.add('open')
  })
}
for (const option of all('[data-lang]')) {
  option.addEventListener('click', () => {
    const mode = option.dataset.lang
    const url = new URL(location.href)
    if (mode === 'auto') url.searchParams.delete('lang')
    else url.searchParams.set('lang', mode)
    try {
      if (mode === 'auto') localStorage.removeItem(preferenceKey)
      else localStorage.setItem(preferenceKey, mode)
    } catch { /* The URL still records the selection. */ }
    try { history.replaceState(null, '', url) } catch { /* Local file preview. */ }
    const anchor = all('section, footer').find(el => el.getBoundingClientRect().bottom > 0)
    const top = anchor?.getBoundingClientRect().top
    const lang = mode === 'auto' ? browserLanguage() : mode
    root.lang = lang === 'zh' ? 'zh-CN' : 'en'
    renderLanguage(mode)
    hideMenus(true)
    if (anchor && scrollY > 0) window.scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' })
  })
}
window.addEventListener('languagechange', () => {
  if (one('[data-lang=auto]').getAttribute('aria-pressed') === 'true') {
    root.lang = browserLanguage() === 'zh' ? 'zh-CN' : 'en'
    renderLanguage('auto')
  }
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') hideMenus(true)
})
document.addEventListener('click', event => {
  if (!event.target.closest('.languages, .hamburger')) hideMenus()
})
document.addEventListener('focusin', event => {
  if (!languages.hidden && !event.target.closest('.languages')) hideMenus()
  if (nav.classList.contains('open') && !event.target.closest('#nav, .hamburger')) hideMenus()
})
matchMedia('(max-width: 960px)').addEventListener('change', () => hideMenus())

// With JavaScript off, every panel is a normal section with its own heading.
function makeTabs(selector, vertical = false) {
  const group = one(selector)
  const tabs = [...group.querySelectorAll('button')]
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')))
  group.setAttribute('role', 'tablist')
  const stacked = matchMedia('(min-width: 961px)')
  function orient() {
    group.setAttribute('aria-orientation', vertical && stacked.matches ? 'vertical' : 'horizontal')
  }
  orient()
  stacked.addEventListener('change', orient)
  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index))
      tab.tabIndex = i === index ? 0 : -1
      panels[i].hidden = i !== index
    })
    one('#copy-result').textContent = ''
  }
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab')
    panels[index].setAttribute('role', 'tabpanel')
    panels[index].tabIndex = 0
    tab.addEventListener('click', () => select(index))
    tab.addEventListener('keydown', event => {
      const last = tabs.length - 1
      const forward = (index + 1) % tabs.length
      const back = (index + last) % tabs.length
      const target = { Home: 0, End: last, ArrowRight: forward, ArrowLeft: back,
        ArrowDown: forward, ArrowUp: back }[event.key]
      if (typeof target !== 'number') return
      event.preventDefault()
      select(target)
      tabs[target].focus()
    })
  })
  select(0)
  return { tabs, panels, select }
}

const gallery = makeTabs('.tabs', true)
makeTabs('.install')
renderLanguage(language || 'auto')
root.classList.remove('no-js')

let copiedTimer
one('.copy').addEventListener('click', async () => {
  const block = one('.method:not([hidden]) code')
  const result = one('#copy-result')
  clearTimeout(copiedTimer)
  try {
    await navigator.clipboard.writeText(block.textContent)
    result.textContent = local('Copied', '已复制')
  } catch {
    const range = document.createRange()
    range.selectNodeContents(block)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    result.textContent = local('Text selected. Copy it manually.', '已选中命令，请手动复制。')
  }
  copiedTimer = setTimeout(() => { result.textContent = '' }, 4000)
})

for (const dialog of all('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close()
  })
}
for (const button of all('[data-app]')) {
  button.addEventListener('click', () => {
    const content = document.getElementById(button.dataset.app).content
    one('#details').replaceChildren(content.cloneNode(true))
    one('#app').showModal()
  })
}

const viewer = one('#viewer')
const viewport = one('.viewport')
const large = viewport.querySelector('img')
const shots = all('.screenshot')
let slide = 0
let zoom = 1

function setZoom(next, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
  const ratio = next / zoom
  const left = (viewport.scrollLeft + x) * ratio - x
  const top = (viewport.scrollTop + y) * ratio - y
  zoom = next
  large.style.width = (zoom * 100) + '%'
  large.classList.toggle('zoomed', zoom > 1)
  viewport.scrollTo(left, top)
  one('#smaller').disabled = zoom <= 1
  one('#larger').disabled = zoom >= 4
}
function showSlide(index) {
  slide = (index + shots.length) % shots.length
  const image = shots[slide].querySelector('img')
  large.src = image.src
  large.alt = image.alt
  one('#slide').textContent = (slide + 1) + ' / ' + shots.length
  setZoom(1)
  viewport.scrollTo(0, 0)
}
shots.forEach((shot, index) => shot.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  showSlide(index)
  viewer.showModal()
}))
one('#previous').addEventListener('click', () => showSlide(slide - 1))
one('#next').addEventListener('click', () => showSlide(slide + 1))
one('#larger').addEventListener('click', () => setZoom(zoom + 1))
one('#smaller').addEventListener('click', () => setZoom(zoom - 1))
large.addEventListener('click', event => {
  const rect = viewport.getBoundingClientRect()
  setZoom(zoom > 1 ? 1 : 2, event.clientX - rect.left, event.clientY - rect.top)
})
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    if (zoom > 1 && event.target === viewport) return
    event.preventDefault()
    showSlide(slide + (event.key === 'ArrowRight' ? 1 : -1))
  }
  if (event.ctrlKey || event.metaKey) return
  if (event.key === '+' && zoom < 4) setZoom(zoom + 1)
  if (event.key === '-' && zoom > 1) setZoom(zoom - 1)
})
viewer.addEventListener('close', () => {
  gallery.select(slide)
  shots[slide].focus({ preventScroll: true })
})
