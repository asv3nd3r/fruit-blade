const translations = {
  "Fruit Blade · Route 217": "Fruit Blade · Перевал 217",
  "Fruit Blade. First-person game.": "Fruit Blade. Игра от первого лица.",
  "Rainy pass": "Дождливый перевал",
  "Audio": "Звук",
  "Enable sound": "Включить звук",
  "Sound": "Звук",
  "Music and sound": "Музыка и звук",
  "Music": "Музыка",
  "Effects": "Эффекты",
  "Rain and forest": "Дождь и лес",
  "Preview music": "Послушать музыку",
  "Previous track": "Предыдущая тема",
  "Next track": "Следующая тема",
  "Audio · M": "Звук · M",
  "Fullscreen": "На весь экран",
  "Route": "Перевал",
  "Start game": "Начать игру",
  "Back": "Назад",
  "Sensitivity": "Чувствительность",
  "Graphics": "Графика",
  "Film grain": "Зерно плёнки",
  "Auto": "Авто",
  "Head bob": "Покачивание камеры",
  "On": "Вкл.",
  "Lightning flashes": "Вспышки молнии",
  "Controls": "Управление",
  "Leaderboard": "Рейтинг",
  "Today": "Сегодня",
  "This week": "Неделя",
  "All time": "Всё время",
  "Ranking period": "Период рейтинга",
  "Player": "Игрок",
  "Score": "Очки",
  "Distance": "Путь",
  "Public nickname": "Ник в рейтинге",
  "Post score": "В рейтинг",
  "No scores yet": "Пока нет рекордов",
  "Finish a run and post your score to take the lead.": "Заверши забег и отправь свои очки, чтобы занять первое место.",
  "Start run": "Начать забег",
  "Try again": "Повторить",
  "Refresh leaderboard": "Обновить рейтинг",
  "Settings": "Настройки",
  "Headphones recommended": "Лучше в наушниках",
  "Flashlight": "Фонарь",
  "Pause": "Пауза",
  "HEALTH": "ЗДОРОВЬЕ",
  "Move": "Движение",
  "Slice": "Взмах мечом",
  "Sakura Burst": "Удар сакуры",
  "Slow motion": "Замедление",
  "Field of view": "Угол обзора",
  "Follow bends": "Автоповорот камеры",
  "Jump": "Прыжок",
  "Crouch": "Присесть",
  "Route 217": "Перевал 217",
  "Loading the pass…": "Загружается перевал…"
}
const url = new URL(location.href)
const locale = url.searchParams.get('lang')
let ru = locale === 'ru' || (!locale && /^ru\b/i.test(navigator.language))

// Retain the original static labels, including accessibility text and the document title.
const bindings = []
const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT)
while(walker.nextNode()){
 const node = walker.currentNode
 const en = node.data.trim()
 if(Object.hasOwn(translations,en)){
  const english=node.data, russian=english.replace(en,translations[en])
  bindings.push(()=>{node.data=ru?russian:english})
 }
}
for(const elem of document.querySelectorAll('[aria-label], [title], [placeholder]')){
 for(const attr of ['aria-label','title','placeholder']){
  const en = elem.getAttribute(attr)
  if(en && Object.hasOwn(translations,en))bindings.push(()=>elem.setAttribute(attr,ru?translations[en]:en))
 }
}
export const tr=(russian,english)=>ru?russian:english
function apply(){
 document.documentElement.lang=ru?'ru':'en'
 for(const update of bindings)update()
 const button=document.getElementById('language')
 button.innerHTML=ru?'EN / <b>RU</b>':'<b>EN</b> / RU'
 button.setAttribute('aria-label',ru?'Switch to English':'Переключить на русский')
}
export function toggleLanguage(){
 ru=!ru
 apply()
 url.searchParams.set('lang',document.documentElement.lang)
 try{history.replaceState(null,'',url)}catch{}
}
apply()
