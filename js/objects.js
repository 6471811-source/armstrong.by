/* ОБЪЕКТЫ НА САЙТЕ
   Как добавить свой объект:
   1. Положите фото в папку img/objects/ (имя латиницей, ширина 1600 px, до 400 КБ).
   2. Скопируйте образец ниже в начало списка OBJECTS и впишите свои данные.

   { kind: 'real', title: 'Офис', city: 'Минск', area: 120, year: 2026,
     tile: 'bajkal', color: 'white', L: 12000, W: 10000,
     photos: ['img/objects/ofis-1.jpg', 'img/objects/ofis-2.jpg'] },

   tile:  scala, bajkal, retail, oasis, bioguard, dune, dune-ng
   edge:  можно не писать (Board) или 'T24', 'T15' для Retail и 'T24' для Dune
   color: white, silver, matte, ral7024, ral7016, black
   L и W: размеры комнаты в миллиметрах, с ними объект откроется в 3D
   kind:  real = ваш объект, catalog = фото производителя, render = визуализация */
export const OBJECTS = [
  { kind: 'render', title: 'Офис', tile: 'dune', color: 'black', L: 9000, W: 6000, photos: ['img/office.webp'] },
  { kind: 'catalog', title: 'Переговорная', tile: 'scala', color: 'white', L: 7000, W: 5000, photos: ['img/r-scala.jpg'] },
  { kind: 'catalog', title: 'Библиотека', tile: 'dune', color: 'white', L: 12000, W: 8000, photos: ['img/objects/dune-2.webp'] },
  { kind: 'catalog', title: 'Коридор', tile: 'bajkal', color: 'white', L: 9000, W: 2400, photos: ['img/r-bajkal.jpg'] },
  { kind: 'render', title: 'Клиника', tile: 'bioguard', color: 'white', L: 5000, W: 4000, photos: ['img/clinic.webp'] },
  { kind: 'catalog', title: 'Процедурная', tile: 'bioguard', color: 'white', L: 6000, W: 5000, photos: ['img/r-bioguard.jpg'] },
  { kind: 'render', title: 'Школа', tile: 'dune-ng', color: 'white', L: 9000, W: 6000, photos: ['img/school.webp'] },
  { kind: 'catalog', title: 'Учебный класс', tile: 'dune-ng', color: 'white', L: 10000, W: 7000, photos: ['img/r-dune-ng.jpg'] },
  { kind: 'catalog', title: 'Спортивный клуб', tile: 'dune', color: 'white', L: 14000, W: 9000, photos: ['img/r-dune.jpg'] },
  { kind: 'catalog', title: 'Комната', tile: 'bajkal', color: 'white', L: 5000, W: 4000, photos: ['img/objects/bajkal-2.webp'] },
  { kind: 'catalog', title: 'Супермаркет', tile: 'retail', color: 'white', L: 18000, W: 12000, photos: ['img/r-retail.jpg'] },
  { kind: 'render', title: 'Магазин одежды', tile: 'retail', color: 'silver', L: 12000, W: 8000, photos: ['img/retail.webp'] },
  { kind: 'catalog', title: 'Бутик', tile: 'oasis', color: 'white', L: 8000, W: 6000, photos: ['img/r-oasis.jpg'] },
  { kind: 'catalog', title: 'Ванная в клинике', tile: 'bioguard', color: 'white', L: 5000, W: 4000, photos: ['img/objects/bioguard-2.webp'] }
];
