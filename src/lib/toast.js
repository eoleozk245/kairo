import { whenIntroDone } from '../intro/reveal.js'

// Avisos curtos na tela ("Conquista desbloqueada!"). Quem quiser avisar chama toast("texto").
const subs = new Set()
let items = []
let seq = 0

export function toast(text, kind = 'info') {
  whenIntroDone(() => {
    // durante a animação de abertura o aviso espera, para não aparecer escondido
    const item = { id: ++seq, text, kind }
    items = [...items, item].slice(-3)
    subs.forEach((f) => f())
    setTimeout(() => {
      items = items.filter((i) => i.id !== item.id)
      subs.forEach((f) => f())
    }, 4200)
  })
}
export const subscribeToasts = (f) => (subs.add(f), () => subs.delete(f))
export const getToasts = () => items
