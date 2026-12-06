import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseLanguage, detectLanguage, splitIntoSegments, type SegmentCandidates } from './detectLanguage';

const ENGLISH_SENTENCE = 'A young swordsman sets out to find the legendary sword that was stolen from his village.';

describe('splitIntoSegments', () => {
  it('splits a text into its sentences', () => {
    expect(splitIntoSegments('A boy finds a notebook that kills. He decides to cleanse the world of evil!')).toEqual([
      'A boy finds a notebook that kills.',
      'He decides to cleanse the world of evil!',
    ]);
  });

  it('drops the pieces that are too short to say anything', () => {
    expect(splitIntoSegments('Alternative Names: Death Note • デスノート • Light Yagami')).toEqual([]);
  });

  it('cuts at list bullets, at line breaks and at a dash between spaces', () => {
    const text = 'Un joven espadachín parte en busca de la espada\nLa legendaria espada negra del bosque • El camino del espadachín errante - Berserk';
    expect(splitIntoSegments(text)).toEqual([
      'Un joven espadachín parte en busca de la espada',
      'La legendaria espada negra del bosque',
      'El camino del espadachín errante',
    ]);
  });

  it('takes the two characters "\\r\\n" as the line break they stand for', () => {
    expect(splitIntoSegments(String.raw`First part of the description\r\nSecond part of the description`)).toEqual([
      'First part of the description',
      'Second part of the description',
    ]);
  });

  it('removes the rating stars and the markdown asterisks', () => {
    expect(splitIntoSegments('★★★✬☆ 7.2 (4631)\n\n**A boy finds a notebook that kills.**')).toEqual([
      'A boy finds a notebook that kills.',
    ]);
  });

  it('returns nothing for an empty text', () => {
    expect(splitIntoSegments('  ')).toEqual([]);
  });
});

function segment(text: string, ...candidates: [string, number][]): SegmentCandidates {
  return { text, candidates: candidates.map(([lang, accuracy]) => ({ lang, accuracy })) };
}

describe('chooseLanguage', () => {
  it('returns the language of a piece that points clearly at one', () => {
    expect(chooseLanguage([segment(ENGLISH_SENTENCE, ['en', 0.12], ['pl', 0.04])])).toBe('en');
  });

  it('returns null when there is nothing to choose from', () => {
    expect(chooseLanguage([])).toBeNull();
  });

  it('returns null when what votes is too little', () => {
    expect(chooseLanguage([segment('A short enough piece.', ['en', 1])])).toBeNull();
  });

  it('returns null when a piece scores too low to count', () => {
    expect(chooseLanguage([segment(ENGLISH_SENTENCE, ['fr', 0.05], ['tk', 0.01])])).toBeNull();
  });

  it('does not count a piece that cannot tell its first two candidates apart', () => {
    expect(chooseLanguage([segment(ENGLISH_SENTENCE, ['es', 0.1], ['pt', 0.1])])).toBeNull();
  });

  it('returns null when two languages weigh about the same', () => {
    const spanish = 'Un joven espadachín parte en busca de la legendaria espada que fue robada de su aldea.';
    expect(chooseLanguage([segment(ENGLISH_SENTENCE, ['en', 1]), segment(spanish, ['es', 1])])).toBeNull();
  });

  it('returns the language that weighs clearly more than the other', () => {
    const spanish = 'Un joven espadachín parte en busca de la legendaria espada que fue robada de su aldea.';
    const shortEnglish = 'A boy finds a notebook that kills.';
    expect(chooseLanguage([segment(shortEnglish, ['en', 1]), segment(spanish, ['es', 1])])).toBe('es');
  });

  it('weighs a fragment without a final stop (a title) less than a sentence', () => {
    // 66 characters of English titles against 54 of a Spanish sentence: by length alone the English would win.
    const titles = 'The Black Swordsman Berserk and the Legend of the Cursed Sword!!'.slice(0, -2);
    const sentence = 'Guts busca refugio de las fuerzas demoníacas que lo persiguen.';
    expect(chooseLanguage([segment(titles, ['en', 1]), segment(sentence, ['es', 1])])).toBe('es');
  });

  it('ignores the languages that are not supported', () => {
    expect(chooseLanguage([segment(ENGLISH_SENTENCE, ['fi', 1])])).toBeNull();
    expect(chooseLanguage([segment(ENGLISH_SENTENCE, ['en', 1])], ['es'])).toBeNull();
  });
});

// Synopses as the sources really give them (shortened, with their shape kept): with the rating in front, the list
// of the work's titles in other languages at the end or alone, and leftovers of the site.
describe('detectLanguage with the synopses of the sources', () => {
  it.each([
    [
      'en',
      'a rating in front and a markdown list of titles behind',
      '★★★★☆ 8.42 (4735)\n\nThere\'s a late bloomer, and then there\'s a \\*late bloomer.\\* Doyun may be half Omega, but he certainly doesn\'t look it: he\'s tall, chiseled... But the worst of it all is that he\'s a full-grown adult male who has yet to go into heat. He has no-one to turn to but his work rival, Taehan.\n\n**Alternative Names:**\n- Lover Shuttle\n- Aein Syeoteul\n- 애인셔틀\n- Движение любви',
    ],
    [
      'en',
      'a single title in Spanish and another in Korean behind',
      '★★★✬☆ 7.2 (4631)\n\nMin-jun came to Japan to study and also dreaming of a wonderful gay life. A group of black cars surrounds Min-jun as he is about to die after being scammed by his ex-lover.\n\n**Alternative Names:**\n- Cuando el yakuza se enamora\n- 야쿠자가 사랑을 한다면',
    ],
    [
      'en',
      'the leftovers of the site after the description',
      'She’s a forensic doctor in the 21st century, but she unexpectedly became a lady at the Prime Minister’s palace who is at death’s door. It is said that her medical skills are not good which caused the death of the general’s son. Author Updating Rating 100% Status Ongoing Last Update 2021-11-20 Alternatives',
    ],
    [
      'en',
      'a list of titles with a dozen languages',
      'The shepherd boy Turan has a secret that no one knows. It is the fact that he is a descendant of god, a wizard. Alternative Titles: 양치기 마법사, Shepherd Wizard, El Mago Pastor • Mokdong Mabeopsa • Ma Pháp Sư Trẻ Chăn Cừu • Le Sorcier Berger • O Mago Pastor • Penyihir Gembala • Çoban Büyücü • 羊飼いの魔法使い • 牧童魔法师 • Пастух-волшебник • الساحر الراعي • พ่อมดเลี้ยงแกะ',
    ],
    [
      'en',
      'the rating in front and a list of titles with a dozen scripts behind',
      '★★★★☆ 8.11 (88) Lu Can looked down at Chu Jin and joked: "Recently, you\'ve been following me everywhere." Chu Jin covered Lu Can\'s mouth shyly, wanting to forget the scenes: "Stop it! I just want some spiritual power! Don\'t make me seem so perverted!" Lu Can raised his eyebrows and smiled. **Alternative Names:** - Wenrou You Kuangbao De Tamen - My Husband is Out of Control Again - Their Tenderness Yet Berserkness - Wēnróu Yòu Kuángbào De Tāmen - 温柔又狂暴的他们 - 溫柔又狂暴的他們',
    ],
    [
      'en',
      'a description with no list at all',
      'Kogure Yuuya takes an embarrassing picture of Fukada Rei, but he says he will only delete it if they meet again at the same place later. What will Rei do?',
    ],
    [
      'es',
      'a label in Spanish',
      '¡Su novio la dejo por una chica en un juego online! Durante este desamor conocerá a quien probablemente sea la persona que quiera capturar su corazón, pero ¿ qué pasa? este chico es como un jefe final, frío y con una tenacidad invencible.\n\nNombres alternativos: Enamorate de Yamada-kun al nvl 999',
    ],
    [
      'es',
      'a list of titles with a dozen scripts, and a Latin one',
      'Guts, conocido como el Espadachín Negro, busca refugio de las fuerzas demoníacas que se sienten atraídas por él y su mujer debido a una marca demoníaca en el cuello. Alt name(s): เทพมรณะ · 劍風傳奇 · ברזרק · Берсерк · برزرک · 烙印勇士 · 베르세르크 · ベルセルク · Beruseruku · BERSERK · Berserk Max',
    ],
    [
      'es',
      'the list of titles in a language other than the one of the description',
      'Guts, conocido como el Espadachín Negro, busca refugio de las fuerzas demoníacas que se sienten atraídas por él y su mujer debido a una marca demoníaca. Alt names: The Black Swordsman Berserk and the Sword of the Berserker • Berserk: The Legend of the Sword and the Black Swordsman • Sword of the Berserk: Guts Rage',
    ],
    [
      'es',
      'a description with line breaks and no final stop',
      'Un joven espadachín parte en busca de la legendaria espada robada de su aldea y por el camino conoce a una aprendiz de hechicera que lo acompañará en su viaje\n\nAlternative Names:\n• Berserk Max\n• The Black Swordsman\n• Sword of the Berserk',
    ],
    [
      'es',
      'the rating at the end',
      'Un joven espadachín parte en busca de la legendaria espada robada de su aldea. Por el camino conoce a una aprendiz de hechicera que lo acompañará en su viaje. ★★★★☆ 8.11 (88)',
    ],
    [
      'en',
      'the titles first and the description after',
      'Alternative Names: Death Note • デスノート • 死亡笔记 • Тетрадь смерти. A student finds a notebook that lets him kill anyone whose name he writes in it, and decides to cleanse the world of evil.',
    ],
    [
      'fr',
      'quotes, a colon and a label in French',
      "Le héros déclare : « Je trouverai cette épée, quoi qu'il en coûte. » Il quitte alors son village natal pour affronter un long voyage plein de dangers. Autres noms : Le Sorcier Berger • El Mago Pastor • The Shepherd Wizard",
    ],
    [
      'ja',
      'a description in Japanese and titles in English',
      '若い剣士は、村から盗まれた伝説の剣を探す旅に出る。道中で出会った仲間と共に強敵に立ち向かう。 Alternative Names: Young Swordsman • The Legendary Sword Quest • Sword Hunter Chronicles',
    ],
  ])('detects %s with %s', async (code, _shape, synopsis) => {
    expect(await detectLanguage(synopsis)).toBe(code);
  });

  it.each([
    ['only a list of titles in several languages', 'Alt name(s): I\'ll Give You "Love" Ten Thousand Times · 100万回のスキをあげる · 100 Blossoms of Love · 100 Man kai no Suki o Ageru'],
    ['a label and a title in Korean', 'Alternative Names: 게임 속 2회차 광전사'],
    ['a placeholder', 'Coming soon...'],
    ['a text that is too short', 'Romance escolar'],
    ['an empty text', '   '],
    ['two languages in equal parts', `${ENGLISH_SENTENCE} Un joven espadachín parte en busca de la legendaria espada robada de su aldea.`],
  ])('decides nothing for %s', async (_shape, synopsis) => {
    expect(await detectLanguage(synopsis)).toBeNull();
  });

  it.each([
    ['en', 'A young swordsman sets out to find the legendary sword that was stolen from his village.'],
    ['es', 'Un joven espadachín parte en busca de la legendaria espada que fue robada de su aldea.'],
    ['fr', 'Un jeune épéiste part à la recherche de la légendaire épée volée dans son village.'],
    ['de', 'Ein junger Schwertkämpfer macht sich auf die Suche nach dem legendären Schwert, das aus seinem Dorf gestohlen wurde.'],
    ['pt', 'Um jovem espadachim parte em busca da lendária espada que foi roubada de sua aldeia.'],
    ['ko', '젊은 검사는 마을에서 도난당한 전설의 검을 찾아 여행을 떠난다.'],
    ['ru', 'Молодой мечник отправляется на поиски легендарного меча, украденного из его деревни.'],
    ['tr', 'Genç bir kılıç ustası, köyünden çalınan efsanevi kılıcı bulmak için yola çıkar.'],
  ])('detects %s in a plain sentence', async (code, text) => {
    expect(await detectLanguage(text)).toBe(code);
  });

  // Accepted limits of the `light` build. The first two are languages in the picker that its model doesn't have, so a
  // text in them is taken for a close one (or left undecided). The other two are texts that its model can't tell, and
  // that the `normal` build does detect: an English description full of Japanese names (the `light` build takes it for
  // Italian, even as a whole paragraph) and a Spanish phrase repeated in the titles, which it only sees as slightly
  // more Spanish than Portuguese. They are here so that it's visible they're known, not forgotten, and so that a
  // change to the `normal` build shows up as these tests failing.
  it.each([
    ['Ukrainian', 'uk', 'Молодий мечник вирушає на пошуки легендарного меча, який викрали з його села. У подорожі він зустрічає нових друзів і мусить протистояти набагато сильнішим ворогам.'],
    ['Vietnamese', 'vi', 'Một kiếm sĩ trẻ tuổi lên đường tìm kiếm thanh kiếm huyền thoại đã bị đánh cắp khỏi ngôi làng của anh. Trên hành trình, anh gặp gỡ nhiều người bạn mới và phải đối mặt với những kẻ thù mạnh hơn mình rất nhiều.'],
    [
      'English with Japanese names',
      'en',
      "Magunochi Ippo is an ordinary high school student in Japan. Since he spends most of his time away from school helping his mother run the family business, he doesn't get to enjoy his younger years like most teenagers. Always a target for bullying at school (the family fishing business grants him a distinct odor), Ippo's life is one of hardship. One of these after-school bullying sessions turns Ippo's life around for the better, as he is saved by a boxer named Takamura. He decides to follow in Takamura's footsteps and train to become a boxer, giving his life direction and purpose. Ippo's path to perfecting his pugilistic prowess is just beginning.",
    ],
    [
      'a short Spanish description repeated in the titles',
      'es',
      'Un manga sobre el típico profesor de educación física que muere al comienzo de una película de terror escolar\nAlt name(s): 『デスゲームもので真っ先に死ぬタイプの体育教師』の漫画 · Gori-sen ~The type of PE teacher to die first during a panic~ · A Manga About a Stereotypical PE Teacher Who Dies at the Start of a School Horror Movie · 校园恐怖片一开始就死掉的那种体育老师 · Gori-sen, El típico profesor de educación física que muere al comienzo de una película de terror escolar · Un manga sobre el típico de profesor de educación física que muere al comienzo de una película de terror escolar',
    ],
  ])('known limit: %s is not detected as %s', async (_name, expected, text) => {
    expect(await detectLanguage(text)).not.toBe(expected);
  });
});

describe('detectLanguage without the detector', () => {
  afterEach(() => {
    vi.doUnmock('tinyld/light');
    vi.resetModules();
  });

  it('returns null when the detector cannot be loaded', async () => {
    // Propósito: una detección que no puede cargar su librería no rompe quien la llama, que la toma como «sin propuesta».
    // Flujo:
    //  1. Se simula que cargar `tinyld/light` falla, como pasaría con la página sin conexión y el trozo sin descargar.
    //  2. Se importa una copia nueva del módulo, para que no reutilice la librería ya cargada en otros tests.
    //  3. Se detecta una sinopsis que sí tiene frases suficientes y se comprueba que devuelve null en vez de lanzar.
    vi.resetModules();
    vi.doMock('tinyld/light', () => {
      throw new Error('Failed to fetch dynamically imported module');
    });
    const { detectLanguage: detectWithoutDetector } = await import('./detectLanguage');

    expect(await detectWithoutDetector(ENGLISH_SENTENCE)).toBeNull();
  });
});
