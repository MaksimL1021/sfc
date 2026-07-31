/**
 * Варианты за 2025/26 учебный год: снято с открытого архива kompege.ru
 * (`/archive`, раздел «Варианты за 2025/26 учебный год»). Переносим только
 * подписи и адреса ссылок: сами задания живут и решаются на источнике, у нас
 * их нет.
 *
 * Разбор к этим вариантам мы не снимали, поэтому у них нет таймкодов: страница
 * варианта покажет пунктирную рамку вместо плеера (см. VariantScreen).
 *
 * Раздел «Авторские варианты» (сборная солянка разных авторов) не переносим,
 * только именные блоки. Порядок разделов и названия сохранены как в архиве.
 *
 * `id` = номер КИМа в адресе: он стабильный, по нему хранится отметка «решено»
 * и строится маршрут /learn/<курс>/variants/<id>.
 */
import type { VariantSection } from './variants-data';

export const SECTIONS_2025_26: VariantSection[] = [
  {
    title: 'Открытые пробники и реальные варианты',
    items: [
      {
        id: 'kim-25107025',
        name: 'Демоверсия',
        sourceUrl: 'https://kompege.ru/variant?kim=25107025',
      },
      {
        id: 'kim-25135392',
        name: 'ЕГКР 13.12.25',
        sourceUrl: 'https://kompege.ru/variant?kim=25135392',
      },
      {
        id: 'kim-25163454',
        name: 'Апробация 04.03.26',
        sourceUrl: 'https://kompege.ru/variant?kim=25163454',
      },
      {
        id: 'kim-25164989',
        name: 'Апробация 04.03.26 II',
        sourceUrl: 'https://kompege.ru/variant?kim=25164989',
      },
      {
        id: 'kim-25177268',
        name: 'Досрочная волна 2026',
        sourceUrl: 'https://kompege.ru/variant?kim=25177268',
      },
      {
        id: 'kim-25181217',
        name: 'ЕГКР 18.04.26',
        sourceUrl: 'https://kompege.ru/variant?kim=25181217',
      },
      {
        id: 'kim-25185395',
        name: 'Открытый вариант',
        sourceUrl: 'https://kompege.ru/variant?kim=25185395',
      },
      {
        id: 'kim-25192097',
        name: 'Апробация 14.05.26',
        sourceUrl: 'https://kompege.ru/variant?kim=25192097',
      },
      {
        id: 'kim-25203213',
        name: 'Основная волна 18.06.26',
        sourceUrl: 'https://kompege.ru/variant?kim=25203213',
      },
      {
        id: 'kim-25203290',
        name: 'Основная волна 19.06.26',
        sourceUrl: 'https://kompege.ru/variant?kim=25203290',
      },
      {
        id: 'kim-25203502',
        name: 'Резервная волна 22.06.26',
        sourceUrl: 'https://kompege.ru/variant?kim=25203502',
      },
      {
        id: 'kim-25205244',
        name: 'Пересдача 08.07.26',
        sourceUrl: 'https://kompege.ru/variant?kim=25205244',
      },
    ],
  },
  {
    title: 'Варианты от Л. Шастина и Д. Бахтиева',
    items: [
      {
        id: 'kim-25112400',
        name: 'Вариант 1',
        sourceUrl: 'https://kompege.ru/variant?kim=25112400',
      },
      {
        id: 'kim-25121225',
        name: 'Вариант 2',
        sourceUrl: 'https://kompege.ru/variant?kim=25121225',
      },
      {
        id: 'kim-25141101',
        name: 'Вариант 3',
        sourceUrl: 'https://kompege.ru/variant?kim=25141101',
      },
      {
        id: 'kim-25141693',
        name: 'Вариант 4',
        sourceUrl: 'https://kompege.ru/variant?kim=25141693',
      },
      {
        id: 'kim-25149146',
        name: 'Вариант 5',
        sourceUrl: 'https://kompege.ru/variant?kim=25149146',
      },
      {
        id: 'kim-25143017',
        name: 'Вариант 6',
        sourceUrl: 'https://kompege.ru/variant?kim=25143017',
      },
      {
        id: 'kim-25165560',
        name: 'Вариант 7',
        sourceUrl: 'https://kompege.ru/variant?kim=25165560',
      },
      {
        id: 'kim-25145224',
        name: 'Вариант 8',
        sourceUrl: 'https://kompege.ru/variant?kim=25145224',
      },
      {
        id: 'kim-25176679',
        name: 'Вариант 9',
        sourceUrl: 'https://kompege.ru/variant?kim=25176679',
      },
      {
        id: 'kim-25183809',
        name: 'Вариант 10',
        sourceUrl: 'https://kompege.ru/variant?kim=25183809',
      },
      {
        id: 'kim-25188676',
        name: 'Вариант 11',
        sourceUrl: 'https://kompege.ru/variant?kim=25188676',
      },
      {
        id: 'kim-25193685',
        name: 'Вариант 12',
        sourceUrl: 'https://kompege.ru/variant?kim=25193685',
      },
      {
        id: 'kim-25197370',
        name: 'Вариант 13',
        sourceUrl: 'https://kompege.ru/variant?kim=25197370',
      },
      {
        id: 'kim-25198084',
        name: 'Вариант 14',
        sourceUrl: 'https://kompege.ru/variant?kim=25198084',
      },
      {
        id: 'kim-25199692',
        name: 'Вариант 15',
        sourceUrl: 'https://kompege.ru/variant?kim=25199692',
      },
    ],
  },
  {
    title: 'Варианты от В. Лашина и К. Иглина',
    items: [
      {
        id: 'kim-25114534',
        name: 'Вариант 1',
        sourceUrl: 'https://kompege.ru/variant?kim=25114534',
      },
      {
        id: 'kim-25116548',
        name: 'Вариант 2',
        sourceUrl: 'https://kompege.ru/variant?kim=25116548',
      },
      {
        id: 'kim-25120738',
        name: 'Вариант 3',
        sourceUrl: 'https://kompege.ru/variant?kim=25120738',
      },
      {
        id: 'kim-25126584',
        name: 'Вариант 4',
        sourceUrl: 'https://kompege.ru/variant?kim=25126584',
      },
      {
        id: 'kim-25136078',
        name: 'Вариант 5',
        sourceUrl: 'https://kompege.ru/variant?kim=25136078',
      },
      {
        id: 'kim-25147031',
        name: 'Вариант 6',
        sourceUrl: 'https://kompege.ru/variant?kim=25147031',
      },
      {
        id: 'kim-25155916',
        name: 'Вариант 7',
        sourceUrl: 'https://kompege.ru/variant?kim=25155916',
      },
      {
        id: 'kim-25167211',
        name: 'Вариант 8',
        sourceUrl: 'https://kompege.ru/variant?kim=25167211',
      },
      {
        id: 'kim-25175418',
        name: 'Вариант 9',
        sourceUrl: 'https://kompege.ru/variant?kim=25175418',
      },
      {
        id: 'kim-25184231',
        name: 'Вариант 10',
        sourceUrl: 'https://kompege.ru/variant?kim=25184231',
      },
    ],
  },
  {
    title: 'Варианты от Д. Байта',
    items: [
      {
        id: 'kim-25109507',
        name: 'Вариант 1',
        sourceUrl: 'https://kompege.ru/variant?kim=25109507',
      },
      {
        id: 'kim-25115343',
        name: 'Вариант 2',
        sourceUrl: 'https://kompege.ru/variant?kim=25115343',
      },
      {
        id: 'kim-25124397',
        name: 'Вариант 3',
        sourceUrl: 'https://kompege.ru/variant?kim=25124397',
      },
      {
        id: 'kim-25135264',
        name: 'Вариант 4',
        sourceUrl: 'https://kompege.ru/variant?kim=25135264',
      },
      {
        id: 'kim-25143077',
        name: 'Вариант 5',
        sourceUrl: 'https://kompege.ru/variant?kim=25143077',
      },
      {
        id: 'kim-25154203',
        name: 'Вариант 6',
        sourceUrl: 'https://kompege.ru/variant?kim=25154203',
      },
      {
        id: 'kim-25167515',
        name: 'Вариант 7',
        sourceUrl: 'https://kompege.ru/variant?kim=25167515',
      },
      {
        id: 'kim-25177298',
        name: 'Вариант 8',
        sourceUrl: 'https://kompege.ru/variant?kim=25177298',
      },
      {
        id: 'kim-25189996',
        name: 'Вариант 9',
        sourceUrl: 'https://kompege.ru/variant?kim=25189996',
      },
    ],
  },
  {
    title: 'Варианты от С. Сергеева и М. Вардоева',
    items: [
      {
        id: 'kim-25122069',
        name: 'Вариант 1',
        sourceUrl: 'https://kompege.ru/variant?kim=25122069',
      },
      {
        id: 'kim-25124687',
        name: 'Вариант 2',
        sourceUrl: 'https://kompege.ru/variant?kim=25124687',
      },
      {
        id: 'kim-25134173',
        name: 'Вариант 3',
        sourceUrl: 'https://kompege.ru/variant?kim=25134173',
      },
      {
        id: 'kim-25142942',
        name: 'Вариант 4',
        sourceUrl: 'https://kompege.ru/variant?kim=25142942',
      },
      {
        id: 'kim-25151832',
        name: 'Любовные приключения',
        sourceUrl: 'https://kompege.ru/variant?kim=25151832',
      },
      {
        id: 'kim-25170061',
        name: 'Вариант 6',
        sourceUrl: 'https://kompege.ru/variant?kim=25170061',
      },
      {
        id: 'kim-25177284',
        name: 'Вариант 7',
        sourceUrl: 'https://kompege.ru/variant?kim=25177284',
      },
      {
        id: 'kim-25193609',
        name: 'Вариант 8',
        sourceUrl: 'https://kompege.ru/variant?kim=25193609',
      },
      {
        id: 'kim-25196170',
        name: 'Вариант 9',
        sourceUrl: 'https://kompege.ru/variant?kim=25196170',
      },
    ],
  },
  {
    title: 'Варианты от А. Рогова',
    items: [
      {
        id: 'kim-25138308',
        name: 'Вариант 1',
        sourceUrl: 'https://kompege.ru/variant?kim=25138308',
      },
      {
        id: 'kim-25138309',
        name: 'Вариант 2',
        sourceUrl: 'https://kompege.ru/variant?kim=25138309',
      },
      {
        id: 'kim-25138311',
        name: 'Вариант 3',
        sourceUrl: 'https://kompege.ru/variant?kim=25138311',
      },
      {
        id: 'kim-25138312',
        name: 'Вариант 4',
        sourceUrl: 'https://kompege.ru/variant?kim=25138312',
      },
      {
        id: 'kim-25138313',
        name: 'Вариант 5',
        sourceUrl: 'https://kompege.ru/variant?kim=25138313',
      },
      {
        id: 'kim-25138319',
        name: 'Вариант 6',
        sourceUrl: 'https://kompege.ru/variant?kim=25138319',
      },
      {
        id: 'kim-25140442',
        name: 'Вариант 7',
        sourceUrl: 'https://kompege.ru/variant?kim=25140442',
      },
      {
        id: 'kim-25140443',
        name: 'Вариант 8',
        sourceUrl: 'https://kompege.ru/variant?kim=25140443',
      },
      {
        id: 'kim-25140444',
        name: 'Вариант 9',
        sourceUrl: 'https://kompege.ru/variant?kim=25140444',
      },
      {
        id: 'kim-25140445',
        name: 'Вариант 10',
        sourceUrl: 'https://kompege.ru/variant?kim=25140445',
      },
    ],
  },
];
